// api/_handlers/products.js — catalogue CRUD
import { supabase, requireDb } from '../_lib/supabase.js';
import { setCors, fail, cleanText } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const TEXT_FIELDS = ['slug', 'name_ar', 'name_en', 'hex', 'pantone', 'stock_label', 'description', 'main_image', 'studio_image', 'alt_image', 'category'];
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

// The Codo panel is a verbatim copy of the Vexis panel, so it speaks the Vexis
// field names (name / type / image_url / gallery / is_out_of_stock). Translate
// them here instead of touching the panel.
function fromVexis(body, { partial = false } = {}) {
  const b = { ...body };
  if (b.name !== undefined && b.name_ar === undefined) b.name_ar = b.name;
  if (b.type !== undefined && b.category === undefined) b.category = String(b.type || 'bags').trim() || 'bags';
  if (b.image_url !== undefined && b.main_image === undefined) b.main_image = b.image_url;
  if (b.gallery !== undefined && b.views === undefined) {
    b.views = (Array.isArray(b.gallery) ? b.gallery : [])
      .filter(Boolean)
      .map((src, i) => ({ key: `g${i + 1}`, label: '', src, mode: 'cover' }));
  }
  if (b.is_out_of_stock !== undefined && b.is_active === undefined) b.is_active = !b.is_out_of_stock;
  if (b.colors !== undefined && b.hex === undefined) {
    const first = Array.isArray(b.colors) ? b.colors.find(c => c && c.hex) : null;
    if (first) b.hex = first.hex;
    if (first && first.name && !b.name_ar) b.name_ar = first.name;
  }
  /* only invent a slug on create: a partial edit that carries no slug used to
     rename the product (e.g. a stock-only update) */
  if (!b.slug && !partial) {
    const base = (b.name_en || b.name || '').toString().trim().toLowerCase();
    const cleaned = base.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    b.slug = cleaned || `color-${Date.now().toString(36)}`;
  }
  return b;
}

// …and the panel renders the Vexis shape, so send it back too.
function toVexis(row) {
  if (!row) return row;
  const views = Array.isArray(row.views) ? row.views : [];
  return {
    ...row,
    name: row.name_ar,
    type: row.category || 'bags',
    image_url: row.main_image,
    gallery: views.map(v => v && v.src).filter(Boolean),
    main_image_index: 0,
    hover_image_index: null,
    sizes: [],
    colors: [{ name: row.name_ar, hex: row.hex || '#2F2F2D' }],
    is_out_of_stock: !row.is_active,
    discount_type: 'none',
    discount_value: 0,
  };
}

function buildPayload(body, { partial = false } = {}) {
  const out = {};
  const FREE_TEXT = { name_ar: 80, name_en: 80, stock_label: 60, description: 1200, pantone: 40, hex: 20, category: 40 };
  for (const key of TEXT_FIELDS) {
    if (body[key] === undefined) continue;
    if (body[key] === '') { out[key] = null; continue; }
    out[key] = FREE_TEXT[key] ? cleanText(body[key], FREE_TEXT[key]) : String(body[key]).trim();
  }
  /* an explicit null on stock_qty means "no stock limit" (the admin never typed a
     count) — the order API treats null as unlimited, while 0 still means sold out */
  if (body.stock_qty === null) out.stock_qty = null;
  for (const key of NUMBER_FIELDS) {
    if (body.stock_qty === null && key === 'stock_qty') continue;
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
      const rows = (data || []).map(toVexis);
      if (isAdmin) return res.status(200).json({ success: true, products: rows });
      // the storefront never sees cost price or internal notes; it does need the
      // real stock so a sold-out colour cannot be added to the cart
      const PUBLIC_FIELDS = ['id', 'slug', 'name', 'name_ar', 'name_en', 'type', 'category', 'price', 'hex', 'pantone',
        'stock_label', 'stock_qty', 'description', 'image_url', 'main_image', 'studio_image', 'alt_image', 'gallery', 'views',
        'main_image_index', 'hover_image_index', 'sizes', 'colors', 'is_out_of_stock', 'sort_order'];
      const pub = rows.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => PUBLIC_FIELDS.includes(k))));
      return res.status(200).json({ success: true, products: pub });
    }

    if (!isAdmin) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const payload = buildPayload(fromVexis(req.body || {}));
      payload.updated_at = new Date().toISOString();
      const { data, error } = await db.from('gline_products').insert([payload]).select().single();
      if (error) {
        if (error.code === '23505') return fail(res, 409, 'الكود مستخدم بالفعل — اختار كود تاني.');
        throw error;
      }
      return res.status(201).json({ success: true, product: toVexis(data) });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const id = ctx.id || req.query?.id || req.body?.id;
      if (!id) return fail(res, 400, 'محتاجين رقم المنتج.');
      const payload = buildPayload(fromVexis(req.body || {}, { partial: true }), { partial: true });
      payload.updated_at = new Date().toISOString();
      const { data, error } = await db.from('gline_products').update(payload).eq('id', id).select().single();
      if (error) {
        if (error.code === '23505') return fail(res, 409, 'الكود مستخدم بالفعل — اختار كود تاني.');
        throw error;
      }
      return res.status(200).json({ success: true, product: toVexis(data) });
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
