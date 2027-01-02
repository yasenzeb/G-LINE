// api/_handlers/promo-check.js — public: does this code work on this subtotal?
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');

  if (isRateLimited(`promo:${clientIp(req)}`, 40, 10 * 60 * 1000)) {
    return fail(res, 429, 'محاولات كتير — استني شوية.');
  }

  try {
    const code = String(req.query?.code || '').trim().toUpperCase();
    const subtotal = Math.max(0, parseInt(req.query?.subtotal, 10) || 0);
    if (!code) return fail(res, 400, 'اكتبي الكود الأول.');

    const db = requireDb();
    const { data: promo, error } = await db.from('gline_promocodes').select('*').eq('code', code).maybeSingle();
    if (error) throw error;
    if (!promo || !promo.is_active) return res.status(200).json({ success: true, valid: false, reason: 'الكود غير صحيح أو مش مفعّل.' });
    const { data: expiryRow } = await db.from('gline_settings').select('value').eq('key', 'promo_expiry').maybeSingle();
    const until = expiryRow && expiryRow.value ? expiryRow.value[promo.code] : null;
    if (until && Date.parse(until) <= Date.now()) {
      return res.status(200).json({ success: true, valid: false, reason: 'الكود ده انتهت صلاحيته.', expired: true });
    }
    const { data: limitRow } = await db.from('gline_settings').select('value').eq('key', 'promo_limits').maybeSingle();
    const maxUses = Number((limitRow && limitRow.value && limitRow.value[promo.code]) || 0);
    if (maxUses > 0 && Number(promo.used_count || 0) >= maxUses) {
      return res.status(200).json({ success: true, valid: false, reason: 'الكود ده خلص — استخدم حد أقصى ' + maxUses + ' مرة.' });
    }
    if (subtotal < Number(promo.min_spend || 0)) {
      return res.status(200).json({
        success: true,
        valid: false,
        reason: `الكود بيتفعّل من ${promo.min_spend} ج.م.`,
        min_spend: Number(promo.min_spend || 0),
      });
    }

    const discount = promo.discount_type === 'fixed'
      ? Math.min(subtotal, Math.round(Number(promo.discount_value) || 0))
      : Math.min(subtotal, Math.round((subtotal * Number(promo.discount_value || 0)) / 100));

    return res.status(200).json({
      success: true,
      valid: true,
      code: promo.code,
      discount_type: promo.discount_type,
      discount_value: Number(promo.discount_value || 0),
      discount,
    });
  } catch (err) {
    console.error('[promo-check]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
