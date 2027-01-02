// api/_handlers/checkout.js — public: creates a real order
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, parseDataUrl, newOrderCode, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';
import { notifyNewOrder } from '../_lib/notify.js';

const PHONE_RE = /^01[0125][0-9]{8}$/;

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  if (isRateLimited(`checkout:${ip}`, 12, 10 * 60 * 1000)) {
    return fail(res, 429, 'محاولات كتير من نفس الجهاز. جرّبي تاني بعد شوية.');
  }

  try {
    const db = requireDb();
    const body = req.body || {};

    const name = String(body.name || '').trim();
    const phone = String(body.phone || '').replace(/[\s-]/g, '');
    const address = String(body.address || '').trim();
    const notes = String(body.notes || '').trim().slice(0, 500);
    const governorateId = String(body.governorateId || '').trim();
    const rawMethod = String(body.paymentMethod || 'cod').trim().toLowerCase();
    const paymentMethod = ['cod', 'full'].includes(rawMethod) ? rawMethod : 'cod';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (name.length < 3) return fail(res, 400, 'اكتبي الاسم بالكامل.');
    if (!PHONE_RE.test(phone)) return fail(res, 400, 'رقم الموبايل لازم يكون رقم مصري صحيح (01xxxxxxxxx).');
    if (address.length < 8) return fail(res, 400, 'اكتبي العنوان بالتفصيل.');
    if (!rawItems.length) return fail(res, 400, 'الحقيبة فاضية.');

    // ── prices and shipping come from the database, never from the browser ──
    const wanted = rawItems
      .map(i => ({ id: String(i.id || ''), qty: Math.max(1, Math.min(20, parseInt(i.qty, 10) || 1)) }))
      .filter(i => i.id);

    const { data: productRows, error: prodErr } = await db
      .from('gline_products')
      .select('id,slug,name_ar,price,is_active,stock_qty,main_image,studio_image')
      .in('slug', wanted.map(i => i.id));
    if (prodErr) throw prodErr;

    const bySlug = new Map((productRows || []).map(p => [p.slug, p]));
    const items = [];
    for (const want of wanted) {
      const product = bySlug.get(want.id);
      if (!product || !product.is_active) return fail(res, 400, `اللون "${want.id}" مش متاح دلوقتي.`);
      items.push({
        id: product.slug,
        name: product.name_ar,
        qty: want.qty,
        price: Number(product.price) || 0,
        image: product.main_image || product.studio_image || null,
        product_id: product.id,
      });
    }
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

    // ── promo code (validated on the server, never trusted from the browser) ──
    let discount = 0;
    let promoCode = null;
    const promoWanted = String(body.promoCode || '').trim().toUpperCase();
    if (promoWanted) {
      const { data: promo } = await db.from('gline_promocodes').select('*').eq('code', promoWanted).maybeSingle();
      if (promo && promo.is_active && subtotal >= Number(promo.min_spend || 0)) {
        discount = promo.discount_type === 'fixed'
          ? Math.min(subtotal, Math.round(Number(promo.discount_value) || 0))
          : Math.min(subtotal, Math.round((subtotal * Number(promo.discount_value || 0)) / 100));
        promoCode = promo.code;
      } else if (promo) {
        return fail(res, 400, 'كود الخصم مش متاح على الطلب ده.');
      } else {
        return fail(res, 400, 'كود الخصم غير صحيح.');
      }
    }

    const { data: settingsRows } = await db.from('gline_settings').select('key,value').eq('key', 'shipping');
    const shippingTable = settingsRows?.[0]?.value || [];
    const gov = Array.isArray(shippingTable)
      ? shippingTable.find(g => String(g.id) === governorateId) || shippingTable[0]
      : null;
    const shipping = gov ? Number(gov.fee) || 0 : 0;
    const total = Math.max(0, subtotal - discount) + shipping;

    // ── receipt image → private bucket ──
    let receiptPath = null;
    if (body.receiptDataUrl) {
      const { buffer, mime } = parseDataUrl(body.receiptDataUrl, 6 * 1024 * 1024);
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await db.storage.from(RECEIPTS_BUCKET).upload(path, buffer, { contentType: mime, upsert: false });
      if (upErr) throw upErr;
      receiptPath = path;
    }

    // ── insert (retry once if the random code collides) ──
    let order = null;
    for (let attempt = 0; attempt < 3 && !order; attempt++) {
      const payload = {
        code: newOrderCode(),
        customer_name: name,
        phone,
        governorate_id: gov ? gov.id : governorateId || null,
        governorate: gov ? gov.name : null,
        address,
        notes: notes || null,
        payment_method: paymentMethod,
        items,
        subtotal,
        discount,
        promo_code: promoCode,
        shipping,
        total,
        eta: gov ? gov.eta : null,
        receipt_path: receiptPath,
        status: 'pending',
      };
      const { data, error } = await db.from('gline_orders').insert([payload]).select().single();
      if (!error) { order = data; break; }
      if (error.code !== '23505') throw error;
    }
    if (!order) return fail(res, 500, 'مقدرناش نسجل الطلب. جرّبي تاني.');

    if (promoCode) {
      try {
        const { data: current } = await db.from('gline_promocodes').select('used_count').eq('code', promoCode).maybeSingle();
        await db.from('gline_promocodes').update({ used_count: Number(current?.used_count || 0) + 1 }).eq('code', promoCode);
      } catch (e) { console.error('[promo count]', e.message); }
    }

    notifyNewOrder(order).catch(() => {});

    return res.status(201).json({
      success: true,
      order: {
        code: order.code,
        status: order.status,
        subtotal,
        discount,
        promo_code: promoCode,
        shipping,
        total,
        eta: order.eta,
        created_at: order.created_at,
      },
    });
  } catch (err) {
    console.error('[checkout]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ في تسجيل الطلب.');
  }
}
