// api/_handlers/products.js — catalogue CRUD
import { supabase, requireDb } from '../_lib/supabase.js';
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const TEXT_FIELDS = ['slug', 'name_ar', 'name_en', 'hex', 'pantone', 'stock_label', 'description', 'main_image', 'studio_image', 'alt_image'];
const NUMBER_FIELDS = ['price', 'cost_price', 'stock_qty', 'sort_order'];

function cleanImage(value) {
  if (value === undefined || value === null || value === '') return null;
  const url = String(value).trim();
  if (url.startsWith('./') || url.startsWith('/')) return url;
  if (/^https:\/\/[^\s]+$/i.test(url)) return url;
  throw new Error('رابط الصورة لازم يبدأ بـ https أو يكون مسار داخلي زي ./gl-bag-black.webp');
}

function cleanViews(views) {
  if (views === undefined) return undefined;
  if (!Array.isArray(views)) return [];
  return views
    .filter(v => v && (v.src || '').toString().trim())
    .map((v, i) => ({
      key: String(v.key || `view${i + 1}`).slice(0, 24),
      label: String(v.label || '').slice(0, 40),
      src: cleanImage(v.src),
      mode: v.mode === 'contain' ? 'contain' : 'cover',
    }));
}

function buildPayload(body, { partial = false } = {}) {
  const out = {};
  for (const key of TEXT_FIELDS) {
    if (body[key] !== undefined) out[key] = body[key] === '' ? null : String(body[key]).trim();
  }
  for (const key of NUMBER_FIELDS) {
    if (body[key] !== undefined && body[key] !== '') {
      const n = parseInt(body[key], 10);
      if (Number.isNaN(n) || n < 0) throw new Error(`القيمة ${key} غير صالحة.`);
      out[key] = n;
    }
  }
  if (body.main_image !== undefined) out.main_image = cleanImage(body.main_image);
  if (body.studio_image !== undefined) out.studio_image = cleanImage(body.studio_image);
  if (body.alt_image !== undefined) out.alt_image = cleanImage(body.alt_image);
  const views = cleanViews(body.views);
  if (views !== undefined) out.views = views;
  if (body.is_active !== undefined) out.is_active = Boolean(body.is_active);

  if (!partial) {
    if (!out.slug) throw new Error('الكود (slug) مطلوب.');
    if (!out.name_ar) throw new Error('الاسم بالعربي مطلوب.');
    if (!out.price || out.price <= 0) throw new Error('السعر مطلوب.');
    if (!/^[a-z0-9-]+$/.test(out.slug)) throw new Error('الكود لازم حروف إنجليزي صغيرة وأرقام وشرطات بس.');
  }
  return out;
}

export default async function handler(req, res, ctx) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  const db = requireDb();
  const isAdmin = requireAdmin(req);

  try {
    if (req.method === 'GET') {
      let query = db.from('gline_products').select('*').order('sort_order', { ascending: true });
      if (!isAdmin) query = query.eq('is_active', true);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json({ success: true, products: data || [] });
    }

    if (!isAdmin) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const payload = buildPayload(req.body || {});
      payload.updated_at = new Date().toISOString();
      const { data, error } = await db.from('gline_products').insert([payload]).select().single();
      if (error) {
        if (error.code === '23505') return fail(res, 409, 'الكود مستخدم بالفعل — اختار كود تاني.');
        throw error;
      }
      return res.status(201).json({ success: true, product: data });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = ctx.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم المنتج.');
      const payload = buildPayload(req.body || {}, { partial: true });
      payload.updated_at = new Date().toISOString();
      const { data, error } = await db.from('gline_products').update(payload).eq('id', id).select().single();
      if (error) {
        if (error.code === '23505') return fail(res, 409, 'الكود مستخدم بالفعل — اختار كود تاني.');
        throw error;
      }
      return res.status(200).json({ success: true, product: data });
    }

    if (req.method === 'DELETE') {
      const id = ctx.id || req.query?.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم المنتج.');
      const { error } = await db.from('gline_products').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[products]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
