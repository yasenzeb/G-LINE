// api/_handlers/settings.js — shipping table, payment handles, contact channels
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const PUBLIC_KEYS = ['shipping', 'pay', 'site', 'cms', 'offers', 'accounts'];
const DEFAULTS = {
  shipping: [],
  pay: {},
  site: {},
  cms: null,
  offers: {},
  accounts: { enabled: false },
};

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  const db = requireDb();

  try {
    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_settings').select('key,value').in('key', PUBLIC_KEYS);
      if (error) throw error;
      const out = { ...DEFAULTS };
      for (const row of data || []) out[row.key] = row.value;
      return res.status(200).json({ success: true, settings: out });
    }

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = req.body || {};
      const rows = [];
      for (const key of PUBLIC_KEYS) {
        if (body[key] === undefined) continue;
        if (key === 'shipping') {
          if (!Array.isArray(body.shipping)) return fail(res, 400, 'جدول الشحن لازم يكون قائمة.');
          rows.push({
            key,
            value: body.shipping
              .filter(g => g && String(g.name || '').trim())
              .map((g, i) => ({
                id: String(g.id || `gov${i + 1}`).toLowerCase().replace(/[^a-z0-9-]/g, '') || `gov${i + 1}`,
                name: String(g.name).trim(),
                fee: Math.max(0, parseInt(g.fee, 10) || 0),
                eta: String(g.eta || '').trim(),
              })),
            updated_at: new Date().toISOString(),
          });
        } else {
          rows.push({ key, value: body[key], updated_at: new Date().toISOString() });
        }
      }
      if (!rows.length) return fail(res, 400, 'مفيش حاجة تتحدث.');
      const { error } = await db.from('gline_settings').upsert(rows, { onConflict: 'key' });
      if (error) throw error;
      return res.status(200).json({ success: true, updated: rows.map(r => r.key) });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[settings]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
