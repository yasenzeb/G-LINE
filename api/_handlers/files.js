// api/_handlers/files.js — the panel's image library (Supabase storage + a row per file)
import { requireDb, PRODUCTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, parseDataUrl } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const db = requireDb();

    if (req.method === 'GET') {
      const { data, error } = await db.from('gline_files').select('*').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      return res.status(200).json({ success: true, files: data || [] });
    }

    if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

    if (req.method === 'POST') {
      const body = req.body || {};
      const dataUrl = body.dataUrl || body.data;
      if (!dataUrl) return fail(res, 400, 'مفيش صورة.');
      const { buffer, mime } = parseDataUrl(dataUrl, 8 * 1024 * 1024);
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const name = String(body.fileName || body.name || `image.${ext}`).slice(0, 120);
      const path = `library/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await db.storage.from(PRODUCTS_BUCKET).upload(path, buffer, { contentType: mime, upsert: false });
      if (upErr) throw upErr;
      const { data: pub } = db.storage.from(PRODUCTS_BUCKET).getPublicUrl(path);

      const { data, error } = await db.from('gline_files').insert([{
        name, path, url: pub.publicUrl, mime, size: buffer.length,
      }]).select().single();
      if (error) throw error;
      return res.status(201).json({ success: true, file: data, url: pub.publicUrl });
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id || req.body?.id;
      const path = req.query?.path || req.body?.path;
      if (!id && !path) return fail(res, 400, 'محتاجين الملف.');
      let storedPath = path;
      if (!storedPath && id) {
        const { data: row } = await db.from('gline_files').select('path').eq('id', id).maybeSingle();
        storedPath = row?.path;
      }
      if (storedPath) await db.storage.from(PRODUCTS_BUCKET).remove([storedPath]).catch(() => {});
      if (id) await db.from('gline_files').delete().eq('id', id);
      return res.status(200).json({ success: true });
    }

    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[files]', err);
    return fail(res, err.statusCode || 400, err.message || 'حصل خطأ.');
  }
}
