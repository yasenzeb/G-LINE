// api/_handlers/stats.js — admin dashboard numbers
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

  try {
    const db = requireDb();
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await db
      .from('gline_orders')
      .select('status,total,created_at')
      .gte('created_at', since)
      .limit(2000);
    if (error) throw error;

    const rows = data || [];
    const today = new Date().toISOString().slice(0, 10);
    const stats = {
      today_orders: 0,
      today_revenue: 0,
      pending: 0,
      week_orders: rows.length,
      week_revenue: 0,
      by_status: {},
      series: [],
    };
    const dayMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      dayMap.set(d, { day: d, orders: 0, revenue: 0 });
    }
    for (const row of rows) {
      const day = String(row.created_at).slice(0, 10);
      const counted = row.status !== 'canceled';
      stats.by_status[row.status] = (stats.by_status[row.status] || 0) + 1;
      if (row.status === 'pending') stats.pending++;
      if (counted) {
        stats.week_revenue += Number(row.total) || 0;
        if (day === today) { stats.today_orders++; stats.today_revenue += Number(row.total) || 0; }
        const bucket = dayMap.get(day);
        if (bucket) { bucket.orders++; bucket.revenue += Number(row.total) || 0; }
      } else if (day === today) {
        stats.today_orders++;
      }
    }
    stats.series = [...dayMap.values()];
    return res.status(200).json({ success: true, stats });
  } catch (err) {
    console.error('[stats]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
