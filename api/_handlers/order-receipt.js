// api/_handlers/order-receipt.js — public: the customer uploads the shipping-transfer receipt
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, parseDataUrl, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

  if (isRateLimited(`receipt:${clientIp(req)}`, 20, 10 * 60 * 1000)) {
    return fail(res, 429, 'محاولات كتير — استني شوية.');
  }

  try {
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return fail(res, 400, 'محتاجين كود الطلب.');
    const phone = String(req.body?.phone || '').replace(/[\s-]/g, '');
    if (!/^01[0125][0-9]{8}$/.test(phone)) {
      return fail(res, 400, 'لازم رقم الموبايل اللي طلبتي بيه عشان نتحقق من الطلب.');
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

    const { buffer, mime } = parseDataUrl(req.body?.dataUrl || req.body?.data, 3 * 1024 * 1024);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
      return fail(res, 400, 'الإيصال لازم يكون صورة JPG أو PNG أو WEBP.');
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const path = `${new Date().toISOString().slice(0, 10)}/${code}-${Date.now()}.${ext}`;

    const { error: upErr } = await db.storage.from(RECEIPTS_BUCKET).upload(path, buffer, { contentType: mime, upsert: false });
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

    return res.status(200).json({ success: true, order: data });
  } catch (err) {
    console.error('[order-receipt]', err);
    return fail(res, err.statusCode || 400, err.message || 'الرفع فشل.');
  }
}
