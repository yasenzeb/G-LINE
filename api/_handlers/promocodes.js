// api/_handlers/promocodes.js — real CRUD; checkout validates against this table
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = requireDb();

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_promocodes').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json({ success: true, promocodes: data || [] });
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
      const { data, error } = await db.from('gline_promocodes').upsert([row], { onConflict: 'code' }).select().single();
      if (error) throw error;
      return res.status(200).json({ success: true, promocode: data });
    }

    if (req.method === 'DELETE') {
      const code = String(req.query?.code || req.body?.code || '').trim().toUpperCase();
      if (!code) return fail(res, 400, 'محتاجين الكود.');
      const { error } = await db.from('gline_promocodes').delete().eq('code', code);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[promocodes]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
