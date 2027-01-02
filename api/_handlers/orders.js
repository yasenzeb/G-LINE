// api/_handlers/orders.js — admin: list, update status, delete
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, STATUSES } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

async function withReceiptUrls(db, orders) {
  const paths = orders.map(o => o.receipt_path).filter(Boolean);
  if (!paths.length) return orders;
  const { data, error } = await db.storage.from(RECEIPTS_BUCKET).createSignedUrls(paths, 60 * 60);
  if (error) return orders;
  const map = new Map((data || []).filter(d => d.signedUrl).map(d => [d.path, d.signedUrl]));
  return orders.map(o => ({ ...o, receipt_url: o.receipt_path ? map.get(o.receipt_path) || null : null }));
}

export default async function handler(req, res, ctx) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

  try {
    const db = requireDb();

    if (req.method === 'GET') {
      const status = String(req.query?.status || '').trim();
      const q = String(req.query?.q || '').trim();
      const limit = Math.min(200, Math.max(1, parseInt(req.query?.limit, 10) || 100));

      let query = db.from('gline_orders').select('*').order('created_at', { ascending: false }).limit(limit);
      if (status && STATUSES.includes(status)) query = query.eq('status', status);
      if (q) {
        const safe = q.replace(/[%,]/g, ' ').trim();
        query = query.or(`code.ilike.%${safe}%,customer_name.ilike.%${safe}%,phone.ilike.%${safe}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json({ success: true, orders: await withReceiptUrls(db, data || []) });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = ctx.id;
      if (!id) return fail(res, 400, 'محتاجين رقم الطلب.');
      const updates = { updated_at: new Date().toISOString() };
      if (req.body?.status !== undefined) {
        if (!STATUSES.includes(req.body.status)) return fail(res, 400, 'حالة غير معروفة.');
        updates.status = req.body.status;
      }
      if (req.body?.admin_note !== undefined) updates.admin_note = String(req.body.admin_note || '').slice(0, 1000) || null;
      const { data, error } = await db.from('gline_orders').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json({ success: true, order: data });
    }

    if (req.method === 'DELETE') {
      const id = ctx.id;
      if (!id) return fail(res, 400, 'محتاجين رقم الطلب.');
      const { data: row } = await db.from('gline_orders').select('receipt_path').eq('id', id).single();
      const { error } = await db.from('gline_orders').delete().eq('id', id);
      if (error) throw error;
      if (row?.receipt_path) {
        await db.storage.from(RECEIPTS_BUCKET).remove([row.receipt_path]).catch(() => {});
      }
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[orders]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
