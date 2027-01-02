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


/* the settings blob is written by the panel, so it must be typed on the way in:
   a string where a number belongs would quietly break checkout maths */
function cleanMoney(v, max = 1000000, label = 'المبلغ') {
  if (v === null || v === undefined || v === '') return 0;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(label + ' لازم يكون رقم صحيح أكبر من أو يساوي صفر.');
  if (n > max) throw new Error(label + ' أكبر من الحد المسموح (' + max + ').');
  return Math.round(n);
}
function cleanPay(input, current) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('بيانات الدفع لازم تكون كائن.');
  const out = { ...(current || {}) };
  for (const key of ['instapay', 'vfcash']) {
    if (input[key] === undefined) continue;
    const src = input[key];
    if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('بيانات ' + key + ' غير صحيحة.');
    out[key] = {
      ...(current && current[key] ? current[key] : {}),
      ...(typeof src.label === 'string' ? { label: src.label.slice(0, 40) } : {}),
      ...(typeof src.hint === 'string' ? { hint: src.hint.slice(0, 160) } : {}),
      ...(src.value !== undefined ? { value: String(src.value).slice(0, 60) } : {}),
    };
  }
  if (input.cod_fee !== undefined) out.cod_fee = cleanMoney(input.cod_fee, 1000, 'رسوم الدفع عند الاستلام');
  if (input.free_ship_min !== undefined) out.free_ship_min = cleanMoney(input.free_ship_min, 100000, 'حد الشحن المجاني');
  if (input.free_ship_govs !== undefined) {
    if (!Array.isArray(input.free_ship_govs)) throw new Error('قائمة محافظات الشحن المجاني غير صحيحة.');
    out.free_ship_govs = input.free_ship_govs.map(g => String(g).slice(0, 40)).slice(0, 40);
  }
  return out;
}
function cleanOffers(input, current) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('إعدادات العروض غير صحيحة.');
  const out = { ...(current || {}) };
  if (input.first_order_percent !== undefined) {
    const n = Number(input.first_order_percent);
    if (!Number.isFinite(n) || n < 0 || n > 90) throw new Error('خصم أول أوردر لازم يكون بين 0 و90%.');
    out.first_order_percent = Math.round(n);
  }
  return out;
}
function cleanAccounts(input, current) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('إعدادات الحسابات غير صحيحة.');
  const out = { ...(current || {}) };
  if (input.enabled !== undefined) {
    if (typeof input.enabled !== 'boolean') throw new Error('حالة الحسابات لازم تكون true أو false.');
    out.enabled = input.enabled;
  }
  return out;
}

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
        } else if (key === 'pay' || key === 'offers' || key === 'accounts') {
          const { data: currentRow } = await db.from('gline_settings').select('value').eq('key', key).maybeSingle();
          const current = (currentRow && currentRow.value) || {};
          const value = key === 'pay' ? cleanPay(body.pay, current)
            : key === 'offers' ? cleanOffers(body.offers, current)
            : cleanAccounts(body.accounts, current);
          rows.push({ key, value, updated_at: new Date().toISOString() });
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
