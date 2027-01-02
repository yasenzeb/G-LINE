// api/_handlers/admin-logo.js — brand logo upload (multipart from the CMS page, or a JSON data URL)
import sharp from 'sharp';
import { requireDb, PRODUCTS_BUCKET } from '../_lib/supabase.js';
import { setCors, fail, parseDataUrl } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';

const ALLOWED = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp' };
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_EDGE = 512;

async function readRaw(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string' && req.body.length) return Buffer.from(req.body, 'binary');
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks);
}

/* a deliberately small multipart reader: the only field we accept is "logo" */
function parseMultipart(buf, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(String(contentType || ''));
  if (!m) return null;
  const boundary = `--${(m[1] || m[2]).trim()}`;
  const parts = [];
  let idx = buf.indexOf(boundary);
  while (idx !== -1) {
    const start = idx + boundary.length;
    const next = buf.indexOf(boundary, start);
    if (next === -1) break;
    let chunk = buf.subarray(start, next);
    if (chunk[0] === 13 && chunk[1] === 10) chunk = chunk.subarray(2);
    if (chunk.length > 1 && chunk[chunk.length - 2] === 13 && chunk[chunk.length - 1] === 10) {
      chunk = chunk.subarray(0, chunk.length - 2);
    }
    const sep = chunk.indexOf('\r\n\r\n');
    if (sep !== -1) {
      const head = chunk.subarray(0, sep).toString('utf8');
      const data = chunk.subarray(sep + 4);
      const nameM = /name="([^"]+)"/i.exec(head);
      const typeM = /content-type:\s*([^\r\n]+)/i.exec(head);
      parts.push({
        name: nameM ? nameM[1] : '',
        type: typeM ? typeM[1].trim().toLowerCase() : '',
        data,
      });
    }
    idx = next;
  }
  return parts;
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');

  try {
    const db = requireDb();
    let buffer = null;
    let mime = '';

    const contentType = String(req.headers['content-type'] || '');
    if (contentType.includes('multipart/form-data')) {
      const raw = await readRaw(req);
      if (!raw || !raw.length) return fail(res, 400, 'مفيش صورة وصلت.');
      const parts = parseMultipart(raw, contentType) || [];
      const file = parts.find(p => p.name === 'logo' && p.data && p.data.length);
      if (!file) return fail(res, 400, 'ارفعي صورة اللوجو في الحقل logo.');
      buffer = file.data;
      mime = file.type;
    } else {
      const body = req.body || {};
      const dataUrl = body.dataUrl || body.data;
      const parsed = parseDataUrl(dataUrl, MAX_BYTES);
      buffer = parsed.buffer;
      mime = parsed.mime;
    }

    if (!ALLOWED[mime]) return fail(res, 400, 'صيغة اللوجو لازم تكون PNG أو JPG أو WEBP.');
    if (buffer.length > MAX_BYTES) return fail(res, 400, 'اللوجو كبير — الحد الأقصى 5 ميجا.');

    const shrunk = await sharp(buffer)
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 90 })
      .toBuffer();

    const path = `brand/logo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
    const { error } = await db.storage.from(PRODUCTS_BUCKET).upload(path, shrunk, { contentType: 'image/webp', upsert: false });
    if (error) throw error;

    const { data } = db.storage.from(PRODUCTS_BUCKET).getPublicUrl(path);
    /* the filename is unique per upload; the version query keeps any CDN honest */
    return res.status(200).json({ success: true, logo_url: `${data.publicUrl}?v=${Date.now()}`, path });
  } catch (err) {
    console.error('[admin-logo]', err);
    return fail(res, err.statusCode || 400, err.message || 'رفع اللوجو فشل.');
  }
}
