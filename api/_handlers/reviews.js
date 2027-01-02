// api/_handlers/reviews.js — real CRUD; the storefront shows the visible ones
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail, clientIp, cleanText } from '../_lib/http.js';
import { requireAdmin, isRateLimited } from '../_lib/auth.js';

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

    const isAdmin = requireAdmin(req);

    if (req.method === 'POST' && !isAdmin) {
      // customer-submitted reviews are always moderated (hidden until an admin shows them)
      const ip = clientIp(req);
      if (isRateLimited(`review:${ip}`, 5, 60 * 60 * 1000)) {
        return fail(res, 429, 'محاولات كتير — جرّبي بعد شوية.');
      }
      const name = cleanText(req.body?.name, 60);
      const text = cleanText(req.body?.text, 600);
      if (name.length < 2) return fail(res, 400, 'اكتبي اسمك.');
      if (text.length < 5) return fail(res, 400, 'اكتبي رأيك بالتفصيل.');
      const row = {
        name,
        text,
        rating: Math.min(5, Math.max(1, parseInt(req.body?.rating, 10) || 5)),
        color: req.body?.color ? cleanText(req.body.color, 40) : null,
        city: req.body?.city ? cleanText(req.body.city, 40) : null,
        is_visible: false,
      };
      const { error } = await db.from('gline_reviews').insert([row]);
      if (error) throw error;
      return res.status(201).json({ success: true, moderated: true });
    }

    if (!isAdmin) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const name = cleanText(req.body?.name, 60);
      const text = cleanText(req.body?.text, 600);
      const rating = Math.min(5, Math.max(1, parseInt(req.body?.rating, 10) || 5));
      if (!name) return fail(res, 400, 'الاسم مطلوب.');
      if (!text) return fail(res, 400, 'نص الرأي مطلوب.');
      const row = {
        name,
        text,
        rating,
        color: req.body?.color ? cleanText(req.body.color, 40) : null,
        city: req.body?.city ? cleanText(req.body.city, 40) : null,
        is_visible: req.body?.is_visible !== false,
      };
      const { data, error } = await db.from('gline_reviews').insert([row]).select().single();
      if (error) throw error;
      return res.status(201).json({ success: true, review: data });
    }

    if (req.method === 'PATCH' || req.method === 'PUT') {
      const id = req.query?.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم الرأي.');
      if (req.body?.is_visible === undefined) return fail(res, 400, 'محتاجين حالة الظهور.');
      const { data, error } = await db.from('gline_reviews').update({ is_visible: !!req.body.is_visible }).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json({ success: true, review: data });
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
