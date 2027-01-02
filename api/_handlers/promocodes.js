// api/_handlers/promocodes.js — real CRUD; checkout validates against this table
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const EXPIRY_KEY = 'promo_expiry';
  const LIMIT_KEY = 'promo_limits';
  const readMap = async (db, key) => {
    const { data } = await db.from('gline_settings').select('value').eq('key', key).maybeSingle();
    return (data && data.value && typeof data.value === 'object') ? data.value : {};
  };
  const writeMap = async (db, key, code, value) => {
    const map = await readMap(db, key);
    if (value) map[code] = value; else delete map[code];
    await db.from('gline_settings').upsert([{ key, value: map, updated_at: new Date().toISOString() }], { onConflict: 'key' });
  };
  const readExpiry = async (db) => {
    const { data } = await db.from('gline_settings').select('value').eq('key', EXPIRY_KEY).maybeSingle();
    return (data && data.value && typeof data.value === 'object') ? data.value : {};
  };
  const writeExpiry = async (db, code, value) => {
    const map = await readExpiry(db);
    if (value) map[code] = value; else delete map[code];
    await db.from('gline_settings').upsert([{ key: EXPIRY_KEY, value: map, updated_at: new Date().toISOString() }], { onConflict: 'key' });
  };

  try {
    const db = requireDb();

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_promocodes').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const expiry = await readExpiry(db);
      const limits = await readMap(db, LIMIT_KEY);
      const now = Date.now();
      const rows = (data || []).map(row => {
        const until = expiry[row.code] || null;
        const maxUses = Number(limits[row.code]) || 0;
        const used = Number(row.used_count) || 0;
        return {
          ...row,
          expires_at: until,
          is_expired: !!(until && Date.parse(until) <= now),
          max_uses: maxUses,
          uses_left: maxUses > 0 ? Math.max(0, maxUses - used) : null,
          is_used_up: !!(maxUses > 0 && used >= maxUses),
        };
      });
      return res.status(200).json({ success: true, promocodes: rows });
    }

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    // the panel creates codes with PUT (upsert)
    if (req.method === 'PUT' || req.method === 'POST') {
      const code = String(req.body?.code || '').trim().toUpperCase();
      const type = req.body?.discount_type === 'fixed' ? 'fixed' : 'percent';
      const value = Number(req.body?.discount_value || 0);
      const minSpend = Math.max(0, parseInt(req.body?.min_spend, 10) || 0);
      if (!code) return fail(res, 400, 'الكود مطلوب.');
      if (!(value > 0)) return fail(res, 400, 'قيمة الخصم غير صحيحة.');
      if (type === 'percent' && value > 90) return fail(res, 400, 'نسبة الخصم كبيرة جدًا.');

      const row = {
        code,
        discount_type: type,
        discount_value: value,
        min_spend: minSpend,
        is_active: req.body?.is_active !== false,
      };
      const expiresAt = req.body?.expires_at === undefined ? undefined : String(req.body.expires_at || '').trim();
      if (expiresAt && Number.isNaN(Date.parse(expiresAt))) return fail(res, 400, 'تاريخ الانتهاء غير صالح.');
      const { data, error } = await db.from('gline_promocodes').upsert([row], { onConflict: 'code' }).select().single();
      if (error) throw error;
      if (expiresAt !== undefined) await writeExpiry(db, code, expiresAt || null);
      const maxUses = Math.max(0, parseInt(req.body?.max_uses, 10) || 0);
      if (req.body?.max_uses !== undefined) await writeMap(db, LIMIT_KEY, code, maxUses > 0 ? maxUses : null);
      const expiry = await readExpiry(db);
      return res.status(200).json({ success: true, promocode: { ...data, expires_at: expiry[code] || null } });
    }

    if (req.method === 'DELETE') {
      const code = String(req.query?.code || req.body?.code || '').trim().toUpperCase();
      if (!code) return fail(res, 400, 'محتاجين الكود.');
      const { error } = await db.from('gline_promocodes').delete().eq('code', code);
      if (error) throw error;
      await writeExpiry(db, code, null);
      await writeMap(db, LIMIT_KEY, code, null);
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[promocodes]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
