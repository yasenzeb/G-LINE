// api/_handlers/checkout.js — public: creates a real order
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, newOrderCode, clientIp, cleanText } from '../_lib/http.js';
import { decodeReceipt, shrinkReceipt } from '../_lib/image.js';
import { isRateLimited } from '../_lib/auth.js';
import { notifyNewOrder } from '../_lib/notify.js';
import { pushAll } from '../_lib/push.js';
import { decrementStock } from '../_lib/stock.js';

const PHONE_RE = /^01[0125][0-9]{8}$/;
const PAYMENT_METHODS = ['cod', 'instapay', 'vfcash', 'full'];
const MAX_QTY = 20;
const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const isInt = v => typeof v === 'number' && Number.isInteger(v);

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  // 3 orders per hour per device — real customers order once, not twenty times
  if (isRateLimited(`checkout:${ip}`, 3, 60 * 60 * 1000)) {
    return fail(res, 429, 'محاولات كتير من نفس الجهاز. جرّبي تاني بعد ساعة.');
  }

  try {
    const db = requireDb();
    const body = req.body || {};

    if (!isPlainObject(body)) return fail(res, 400, 'البيانات المرسلة غير صحيحة.');
    if (typeof body.name !== 'string') return fail(res, 400, 'اكتبي الاسم بالكامل.');
    if (typeof body.phone !== 'string') return fail(res, 400, 'رقم الموبايل لازم يكون أرقام.');
    if (body.address !== undefined && typeof body.address !== 'string') return fail(res, 400, 'العنوان غير صحيح.');
    if (body.notes !== undefined && body.notes !== null && typeof body.notes !== 'string') return fail(res, 400, 'الملاحظات غير صحيحة.');
    if (body.promoCode !== undefined && body.promoCode !== null && typeof body.promoCode !== 'string') return fail(res, 400, 'كود الخصم غير صحيح.');
    if (body.governorateId !== undefined && typeof body.governorateId !== 'string') return fail(res, 400, 'المحافظة غير صحيحة.');

    const name = cleanText(body.name, 80);
    const phone = body.phone.replace(/[\s-]/g, '').slice(0, 20);
    const address = cleanText(body.address, 300);
    const notes = cleanText(body.notes, 500);
    const governorateId = cleanText(body.governorateId, 40);

    const rawMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim().toLowerCase() : 'cod';
    if (!PAYMENT_METHODS.includes(rawMethod)) return fail(res, 400, 'طريقة الدفع غير متاحة.');
    const paymentMethod = rawMethod;

    if (!Array.isArray(body.items) || !body.items.length) return fail(res, 400, 'الحقيبة فاضية.');
    if (body.items.length > 20) return fail(res, 400, 'عدد الألوان في الطلب كبير.');
    if (name.length < 3) return fail(res, 400, 'اكتبي الاسم بالكامل.');
    if (!PHONE_RE.test(phone)) return fail(res, 400, 'رقم الموبايل لازم يكون رقم مصري صحيح (01xxxxxxxxx).');
    if (address.length < 8) return fail(res, 400, 'اكتبي العنوان بالتفصيل.');

    // every line has to be a real object with a code and a whole number of pieces
    for (const item of body.items) {
      if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id.trim()) {
        return fail(res, 400, 'في مشكلة في اختيار اللون — حدّثي الصفحة وجرّبي تاني.');
      }
      if (!isInt(item.qty) || item.qty < 1) return fail(res, 400, 'الكمية لازم تكون رقم صحيح أكبر من صفر.');
      if (item.qty > MAX_QTY) return fail(res, 400, `أقصى كمية للّون الواحد ${MAX_QTY}.`);
    }

    // honeypot: a field no customer ever sees; only bots fill it in
    if (String(body.coWebsite || '').trim()) {
      return fail(res, 400, 'مش قادرين نسجل الطلب ده. جرّبي تاني أو كلّمينا على واتساب.');
    }

    // the same phone cannot flood the shop with orders either
    if (isRateLimited(`checkoutphone:${phone}`, 3, 60 * 60 * 1000)) {
      return fail(res, 429, 'الرقم ده عمل طلبات كتير في وقت قصير. كلّمينا على واتساب.');
    }

    const wanted = body.items.map(i => ({ id: i.id.trim(), qty: i.qty }));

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
      const stock = product.stock_qty === null || product.stock_qty === undefined ? null : Number(product.stock_qty);
      if (stock !== null && Number.isFinite(stock)) {
        if (stock <= 0) return fail(res, 400, `اللون "${product.name_ar}" خلص من المخزون.`);
        if (want.qty > stock) return fail(res, 400, `الكمية المطلوبة من "${product.name_ar}" أكبر من المتاح (${stock}).`);
      }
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
      const { data: expiryRow } = await db.from('gline_settings').select('value').eq('key', 'promo_expiry').maybeSingle();
      const until = expiryRow && expiryRow.value ? expiryRow.value[promoWanted] : null;
      const { data: limitRow } = await db.from('gline_settings').select('value').eq('key', 'promo_limits').maybeSingle();
      const maxUses = Number((limitRow && limitRow.value && limitRow.value[promoWanted]) || 0);
      const usedUp = maxUses > 0 && Number(promo && promo.used_count || 0) >= maxUses;
      const promoLive = promo && promo.is_active && !(until && Date.parse(until) <= Date.now()) && !usedUp;
      if (promoLive && subtotal >= Number(promo.min_spend || 0)) {
        discount = promo.discount_type === 'fixed'
          ? Math.min(subtotal, Math.round(Number(promo.discount_value) || 0))
          : Math.min(subtotal, Math.round((subtotal * Number(promo.discount_value || 0)) / 100));
        promoCode = promo.code;
      } else if (promo && usedUp) {
        return fail(res, 400, 'الكود ده خلص — استخدم حد أقصى ' + maxUses + ' مرة.');
      } else if (promo) {
        return fail(res, 400, 'كود الخصم مش متاح على الطلب ده.');
      } else {
        return fail(res, 400, 'كود الخصم غير صحيح.');
      }
    }

    /* first-order offer: a phone that never ordered before gets it, once */
    let firstOrder = false;
    try {
      const { data: offersRow } = await db.from('gline_settings').select('value').eq('key', 'offers').maybeSingle();
      const firstPct = Math.max(0, Math.min(90, Number((offersRow && offersRow.value && offersRow.value.first_order_percent) || 0)));
      if (firstPct > 0 && !promoCode) {
        const { data: prev } = await db.from('gline_orders').select('id').eq('phone', phone).limit(1);
        if (!prev || !prev.length) {
          const firstDisc = Math.min(subtotal, Math.round((subtotal * firstPct) / 100));
          if (firstDisc > discount) { discount = firstDisc; firstOrder = true; }
        }
      }
    } catch (e) { console.error('[first-order]', e && e.message); }

    const { data: settingsRows } = await db.from('gline_settings').select('key,value').eq('key', 'shipping');
    const shippingTable = settingsRows?.[0]?.value || [];
    if (!Array.isArray(shippingTable) || !shippingTable.length) {
      return fail(res, 400, 'جدول المحافظات مش متاح دلوقتي. جرّبي تاني بعد شوية.');
    }
    const gov = shippingTable.find(g => String(g.id) === governorateId);
    if (!gov) return fail(res, 400, 'اختاري المحافظة من القائمة.');

    /* COD fee and free shipping both live in the public 'pay' settings block.
       Free shipping stays off until the owner types a threshold. */
    const { data: payRow } = await db.from('gline_settings').select('value').eq('key', 'pay').maybeSingle();
    const payCfg = (payRow && payRow.value) || {};
    const afterDiscount = Math.max(0, subtotal - discount);
    const codFee = paymentMethod === 'cod' ? Math.max(0, Math.round(Number(payCfg.cod_fee) || 0)) : 0;
    const freeMin = Math.max(0, Math.round(Number(payCfg.free_ship_min) || 0));
    const freeGovs = Array.isArray(payCfg.free_ship_govs) ? payCfg.free_ship_govs.map(String) : [];
    const govEligible = !freeGovs.length || freeGovs.includes(String(gov.id));
    const freeShipping = freeMin > 0 && govEligible && afterDiscount >= freeMin;
    const shipping = freeShipping ? 0 : (Number(gov.fee) || 0);
    const total = afterDiscount + shipping + codFee;

    // ── receipt image → private bucket ──
    let receiptPath = null;
    if (body.receiptDataUrl) {
      let decoded;
      try {
        decoded = decodeReceipt(body.receiptDataUrl);
      } catch (imgErr) {
        return fail(res, 400, imgErr.message);
      }
      let shrunk;
      try {
        shrunk = await shrinkReceipt(decoded.buffer, decoded.declaredMime || decoded.mime || '');
      } catch (imgErr) {
        return fail(res, imgErr.statusCode || 400, imgErr.message);
      }
      const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error: upErr } = await db.storage.from(RECEIPTS_BUCKET).upload(path, shrunk.buffer, { contentType: shrunk.mime, upsert: false });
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
        governorate_id: gov.id,
        governorate: gov.name,
        address,
        notes: notes || null,
        payment_method: paymentMethod,
        items,
        subtotal,
        discount,
        promo_code: promoCode,
        shipping,
        total,
        eta: gov.eta || null,
        receipt_path: receiptPath,
        status: 'pending',
      };
      const { data, error } = await db.from('gline_orders').insert([payload]).select().single();
      if (!error) { order = data; break; }
      if (error.code !== '23505') throw error;
    }
    if (!order) return fail(res, 500, 'مقدرناش نسجل الطلب. جرّبي تاني.');

    /* the order is stored: now the units actually leave the stock.
       awaited — a serverless function freezes as soon as it answers */
    try { await decrementStock(items, bySlug); } catch (e) { console.error('[stock]', e && e.message); }

    if (promoCode) {
      try {
        const { data: current } = await db.from('gline_promocodes').select('used_count').eq('code', promoCode).maybeSingle();
        await db.from('gline_promocodes').update({ used_count: Number(current?.used_count || 0) + 1 }).eq('code', promoCode);
      } catch (e) { console.error('[promo count]', e.message); }
    }

    /* notifications are Web Push now; the hook stays so the order path is one
       line away from it and an order is never held up by a failed alert */
    /* the alert must go out before the response: a serverless function freezes
       once it answers, and the owner should not have to refresh anything */
    await Promise.race([
      pushAll({
        order: order.code,
        title: `G-LINE — أوردر جديد ${order.code}`,
        body: `${order.customer_name || ''} · ${order.governorate || ''} · ${order.total} ج.م`,
        url: `/admin.html?order=${encodeURIComponent(order.code)}`,
      }).catch(() => {}),
      new Promise(resolve => setTimeout(resolve, 3000)),
    ]);
    notifyNewOrder(order).catch(() => {});

    return res.status(201).json({
      success: true,
      cod_fee: codFee,
      free_shipping: freeShipping,
      first_order: firstOrder,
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
