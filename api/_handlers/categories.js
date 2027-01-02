// api/_handlers/categories.js — real CRUD, Vexis field names (id / name / slug)
import { requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = requireDb();

    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_categories').select('*').order('sort_order', { ascending: true });
      if (error) throw error;
      return res.status(200).json({ success: true, categories: data || [] });
    }

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const name = String(req.body?.name || '').trim();
      const slug = String(req.body?.slug || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      if (!name) return fail(res, 400, 'اسم الفئة مطلوب.');
      if (!slug) return fail(res, 400, 'معرف الفئة مطلوب (حروف إنجليزي).');
      const { data, error } = await db.from('gline_categories').insert([{ name, slug }]).select().single();
      if (error) {
        if (error.code === '23505') return fail(res, 409, 'هذا المعرف موجود بالفعل.');
        throw error;
      }
      return res.status(201).json({ success: true, category: data });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم الفئة.');
      const { data: cat } = await db.from('gline_categories').select('slug').eq('id', id).maybeSingle();
      if (cat && cat.slug === 'bags') {
        const { count } = await db.from('gline_products').select('id', { count: 'exact', head: true }).eq('category', 'bags');
        if ((count || 0) > 0) return fail(res, 400, 'مش ممكن نحذف فئة فيها منتجات.');
      }
      const { error } = await db.from('gline_categories').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[categories]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
