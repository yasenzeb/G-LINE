// api/_handlers/order-lookup.js — public: one order by its code (invoice page)
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, clientIp, maskPhone, maskAddress, maskName, STATUS_LABELS } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  if (isRateLimited(`lookup:${ip}`, 20, 10 * 60 * 1000)) return fail(res, 429, 'محاولات كتير — استنى شوية.');

  try {
    const code = String(req.query?.code || '').trim().toUpperCase();
    const phone = String(req.query?.phone || '').replace(/[\s-]/g, '');
    if (!code) return fail(res, 400, 'محتاجين رقم الطلب.');
    const db = requireDb();
    const { data, error } = await db
      .from('gline_orders')
      .select('code,status,customer_name,phone,governorate,address,payment_method,items,subtotal,discount,promo_code,shipping,total,eta,created_at,receipt_path,admin_note')
      .eq('code', code)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ success: false, error: 'مفيش طلب بالرقم ده.' });
    // the code alone must not expose the customer's phone or full address
    const unlocked = Boolean(phone) && String(data.phone || '') === phone;
    const safe = {
      ...data,
      customer_name: unlocked ? data.customer_name : maskName(data.customer_name),
      phone: unlocked ? data.phone : maskPhone(data.phone),
      address: unlocked ? data.address : maskAddress(data.address),
      unlocked,
      receipt_uploaded: Boolean(data.receipt_path),
      receipt_state: String(data.admin_note || '').startsWith('RECEIPT_REJECTED:')
        ? 'rejected'
        : (['confirmed', 'shipped', 'delivered'].includes(data.status) ? 'approved' : (data.receipt_path ? 'waiting' : 'none')),
      receipt_reason: String(data.admin_note || '').startsWith('RECEIPT_REJECTED:')
        ? String(data.admin_note).slice('RECEIPT_REJECTED:'.length).trim()
        : null,
      admin_note: undefined,
      receipt_path: undefined,
      status_label: STATUS_LABELS[data.status] || data.status,
    };
    return res.status(200).json({ success: true, order: safe });
  } catch (err) {
    console.error('[order-lookup]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
