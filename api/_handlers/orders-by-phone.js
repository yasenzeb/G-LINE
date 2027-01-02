// api/_handlers/orders-by-phone.js — public: a customer's own orders (address masked)
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, clientIp, maskAddress, STATUS_LABELS } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';

const PHONE_RE = /^01[0125][0-9]{8}$/;

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  if (isRateLimited(`byphone:${ip}`, 20, 10 * 60 * 1000)) return fail(res, 429, 'محاولات كتير — استنى شوية.');

  try {
    const phone = String(req.query?.phone || '').replace(/[\s-]/g, '');
    if (!PHONE_RE.test(phone)) return fail(res, 400, 'اكتبي رقم موبايل صحيح.');

    const db = requireDb();
    const { data, error } = await db
      .from('gline_orders')
      .select('code,status,items,subtotal,shipping,total,governorate,address,payment_method,eta,created_at')
      .eq('phone', phone)
      .order('created_at', { ascending: false })
      .limit(30);
    if (error) throw error;

    return res.status(200).json({
      success: true,
      orders: (data || []).map(o => ({
        code: o.code,
        status: o.status,
        status_label: STATUS_LABELS[o.status] || o.status,
        items: o.items,
        subtotal: o.subtotal,
        shipping: o.shipping,
        total: o.total,
        governorate: o.governorate,
        address_masked: maskAddress(o.address),
        payment_method: o.payment_method,
        eta: o.eta,
        created_at: o.created_at,
      })),
    });
  } catch (err) {
    console.error('[orders-by-phone]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
