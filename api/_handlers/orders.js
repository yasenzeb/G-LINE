// api/_handlers/orders.js — admin: list, update status, delete
import { requireDb, RECEIPTS_BUCKET } from '../_lib/supabase.js';
import { restoreStock } from '../_lib/stock.js';
import { setCors, fail, STATUSES } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const STATUS_ALIASES = { cancelled: 'canceled', canceled: 'canceled' };
function normaliseStatus(value) {
  const raw = String(value || '').trim().toLowerCase();
  return STATUS_ALIASES[raw] || raw;
}

// The panel is the Vexis panel: it renders these names and updates by `id`.
function toVexis(order) {
  return {
    ...order,
    id: order.code,
    order_number: order.code,
    uuid: order.id,
    shipping_cost: order.shipping,
    payment_proof_url: order.receipt_url || null,
    items: (Array.isArray(order.items) ? order.items : []).map(i => ({
      ...i,
      qty: i.qty,
      quantity: i.qty,
      name: i.name,
    })),
  };
}

async function resolveId(db, rawId) {
  const value = String(rawId || '').trim();
  if (!value) return null;
  if (/^GL-/i.test(value)) {
    const { data } = await db.from('gline_orders').select('id').eq('code', value.toUpperCase()).maybeSingle();
    return data ? data.id : null;
  }
  return value;
}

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
      const withUrls = await withReceiptUrls(db, data || []);
      return res.status(200).json({ success: true, orders: withUrls.map(toVexis) });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = await resolveId(db, ctx.id || req.query?.id || req.body?.id);
      if (!id) return fail(res, 400, 'محتاجين رقم الطلب.');
      const updates = { updated_at: new Date().toISOString() };
      if (req.body?.status !== undefined) {
        const status = normaliseStatus(req.body.status);
        if (!STATUSES.includes(status)) return fail(res, 400, 'حالة غير معروفة.');
        updates.status = status;
      }
      if (req.body?.admin_note !== undefined) updates.admin_note = String(req.body.admin_note || '').slice(0, 1000) || null;

      /* receipt review: the customer sees this state on the tracking page, so it
         rides on status + a marked note (no schema change needed) */
      if (req.body?.receipt_decision !== undefined) {
        const decision = String(req.body.receipt_decision || '').trim();
        if (decision === 'approve') {
          updates.status = 'confirmed';
          updates.admin_note = null;
        } else if (decision === 'reject') {
          const reason = String(req.body.reason || '').trim().slice(0, 300);
          if (reason.length < 4) return fail(res, 400, 'اكتبي سبب الرفض (4 حروف على الأقل) — العميل هيشوفه.');
          updates.status = 'canceled';
          updates.admin_note = `RECEIPT_REJECTED: ${reason}`;
        } else {
          return fail(res, 400, 'قرار غير معروف.');
        }
      }
      /* read the old row first: a cancellation has to put the stock back,
         and only once per order */
      const { data: before } = await db.from('gline_orders').select('id,code,status,items').eq('id', id).maybeSingle();
      const { data, error } = await db.from('gline_orders').update(updates).eq('id', id).select().single();
      if (error) throw error;
      if (before && updates.status === 'canceled' && before.status !== 'canceled') {
        await restoreStock(before);
      }
      return res.status(200).json({ success: true, order: toVexis(data) });
    }

    if (req.method === 'DELETE') {
      const id = await resolveId(db, ctx.id || req.query?.id || req.body?.id);
      if (!id) return fail(res, 400, 'محتاجين رقم الطلب.');
      const { data: row } = await db.from('gline_orders').select('receipt_path,code,status,items').eq('id', id).single();
      const { error } = await db.from('gline_orders').delete().eq('id', id);
      if (error) throw error;
      if (row && row.status !== 'canceled') await restoreStock(row);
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
