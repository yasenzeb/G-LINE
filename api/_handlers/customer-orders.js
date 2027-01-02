// api/_handlers/customer-orders.js — a logged-in customer's own orders
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, STATUS_LABELS } from '../_lib/http.js';
import { accountsEnabled, readCustomerToken } from '../_lib/customers.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');
  try {
    if (!(await accountsEnabled())) return fail(res, 403, 'حسابات العملاء مش مفعّلة دلوقتي.');
    const header = req.headers['x-customer-token'] || String(req.headers.authorization || '').replace(/^Bearer /, '');
    const phone = readCustomerToken(header);
    if (!phone) return fail(res, 401, 'سجّلي الدخول الأول.');

    const db = requireDb();
    const { data, error } = await db
      .from('gline_orders')
      .select('code,status,items,subtotal,shipping,total,governorate,payment_method,eta,created_at')
      .eq('phone', phone)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;

    return res.status(200).json({
      success: true,
      orders: (data || []).map(o => ({ ...o, status_label: STATUS_LABELS[o.status] || o.status })),
    });
  } catch (err) {
    console.error('[customer-orders]', err && err.message);
    return fail(res, 400, (err && err.message) || 'حصل خطأ.');
  }
}
