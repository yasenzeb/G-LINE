// api/_handlers/upload.js — admin image upload (product shots) to the public bucket
import { requireDb, PRODUCTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, parseDataUrl } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

  try {
    const db = requireDb();
    const body = req.body || {};
    const dataUrl = body.dataUrl || body.data;
    const folder = body.folder;
    const { buffer, mime } = parseDataUrl(dataUrl, 8 * 1024 * 1024);
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const safeFolder = String(folder || 'products').toLowerCase().replace(/[^a-z0-9-]/g, '') || 'products';
    const path = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await db.storage.from(PRODUCTS_BUCKET).upload(path, buffer, { contentType: mime, upsert: false });
    if (error) throw error;

    const { data } = db.storage.from(PRODUCTS_BUCKET).getPublicUrl(path);
    return res.status(200).json({ success: true, url: data.publicUrl, path });
  } catch (err) {
    console.error('[upload]', err);
    return fail(res, 400, err.message || 'الرفع فشل.');
  }
}
