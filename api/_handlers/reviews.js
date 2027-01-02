// api/_handlers/reviews.js — real CRUD; the storefront shows the visible ones
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = requireDb();

    if (req.method === 'GET') {
      let query = db.from('gline_reviews').select('*').order('created_at', { ascending: false });
      if (!requireAdmin(req)) query = query.eq('is_visible', true);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json({ success: true, reviews: data || [] });
    }

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const name = String(req.body?.name || '').trim();
      const text = String(req.body?.text || '').trim();
      const rating = Math.min(5, Math.max(1, parseInt(req.body?.rating, 10) || 5));
      if (!name) return fail(res, 400, 'الاسم مطلوب.');
      if (!text) return fail(res, 400, 'نص الرأي مطلوب.');
      const row = {
        name,
        text,
        rating,
        color: req.body?.color ? String(req.body.color).slice(0, 40) : null,
        city: req.body?.city ? String(req.body.city).slice(0, 40) : null,
        is_visible: req.body?.is_visible !== false,
      };
      const { data, error } = await db.from('gline_reviews').insert([row]).select().single();
      if (error) throw error;
      return res.status(201).json({ success: true, review: data });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم الرأي.');
      const { error } = await db.from('gline_reviews').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[reviews]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
