// api/_handlers/order-receipt.js — public: the customer uploads the shipping-transfer receipt
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';
import { decodeReceipt, shrinkReceipt } from '../_lib/image.js';
import { pushAll } from '../_lib/push.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  if (isRateLimited(`receipt:${ip}`, 5, 10 * 60 * 1000)) {
    return fail(res, 429, 'محاولات رفع كتير من نفس الجهاز — استني 10 دقايق وجرّبي تاني.');
  }

  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return fail(res, 400, 'محتاجين كود الطلب.');
    const phone = String(req.body?.phone || '').replace(/[\s-]/g, '');
    if (!/^01[0125][0-9]{8}$/.test(phone)) {
      return fail(res, 400, 'لازم رقم الموبايل اللي طلبتي بيه عشان نتحقق من الطلب.');
    }
    if (isRateLimited(`receiptcode:${code}`, 5, 10 * 60 * 1000)) {
      return fail(res, 429, 'الطلب ده اترفع له إيصال كتير — كلّمينا على واتساب لو محتاجة تغيير.');
    }

    const db = requireDb();
    const { data: order, error } = await db
      .from('gline_orders')
      .select('id,code,status,receipt_path,phone')
      .eq('code', code)
      .maybeSingle();
    if (error) throw error;
    // the code alone is not enough: the phone on the order must match
    if (!order || String(order.phone || '') !== phone) return fail(res, 404, 'مفيش طلب بالكود والرقم دول.');

    /* the browser sends a data URL; we decode it, check the real bytes, then shrink it */
    let decoded;
    try {
      decoded = decodeReceipt(req.body?.dataUrl || req.body?.data);
    } catch (imgErr) {
      return fail(res, 400, imgErr.message);
    }
    let shrunk;
    try {
      shrunk = await shrinkReceipt(decoded.buffer, decoded.declaredMime || decoded.mime || '');
    } catch (imgErr) {
      return fail(res, imgErr.statusCode || 400, imgErr.message);
    }
    const path = `${new Date().toISOString().slice(0, 10)}/${code}-${Date.now()}.jpg`;

    const { error: upErr } = await db.storage.from(RECEIPTS_BUCKET).upload(path, shrunk.buffer, { contentType: shrunk.mime, upsert: false });
    if (upErr) throw upErr;

    if (order.receipt_path) {
      await db.storage.from(RECEIPTS_BUCKET).remove([order.receipt_path]).catch(() => {});
    }

    const { data, error: updErr } = await db
      .from('gline_orders')
      .update({ receipt_path: path, updated_at: new Date().toISOString() })
      .eq('id', order.id)
      .select('code,status,receipt_path')
      .single();
    if (updErr) throw updErr;

    /* the owner hears about the receipt before the response goes out */
    await Promise.race([
      pushAll({
        order: code,
        title: `G-LINE — إيصال مرفوع ${data.code}`,
        body: 'في إيصال جديد مستني المراجعة.',
        url: `/admin.html?order=${encodeURIComponent(String(code || req.query?.code || ''))}`,
      }).catch(() => {}),
      new Promise(resolve => setTimeout(resolve, 2500)),
    ]);

    return res.status(200).json({
      success: true,
      order: data,
      image: { width: shrunk.width, bytes: shrunk.bytes, quality: shrunk.quality },
    });
  } catch (err) {
    console.error('[order-receipt]', err);
    return fail(res, err.statusCode || 400, err.message || 'الرفع فشل.');
  }
}
