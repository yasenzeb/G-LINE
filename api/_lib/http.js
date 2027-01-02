// api/_lib/http.js — small helpers shared by every handler
import crypto from 'crypto';
const OWN_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://g-line-eta.vercel.app,https://yasenzeb.github.io')
  .split(',').map(o => o.trim()).filter(Boolean);

function originAllowed(origin) {
  if (!origin) return true; // same-origin / server-to-server calls send no Origin
  if (OWN_ORIGINS.includes(origin)) return true;
  // preview + branch deployments of this project
  return /^https:\/\/g-line[a-z0-9-]*\.vercel\.app$/i.test(origin);
}

export function setCors(req, res) {
  const origin = req.headers.origin || '';
  const allowed = originAllowed(origin);
  res.setHeader('Access-Control-Allow-Origin', allowed ? (origin || OWN_ORIGINS[0]) : OWN_ORIGINS[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-token');
  res.setHeader('Access-Control-Max-Age', '86400');
}

export function fail(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

export function clientIp(req) {
  // the platform's own headers first; a client-supplied X-Forwarded-For must not
  // be trusted (its first entry is whatever the caller typed)
  const real = String(req.headers['x-real-ip'] || '').trim();
  if (real) return real;
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map(s => s.trim()).filter(Boolean);
  if (chain.length) return chain[chain.length - 1];
  return 'unknown';
}

/** Accepts a data URL (data:image/jpeg;base64,....) and returns {buffer, mime}. */
export function parseDataUrl(dataUrl, maxBytes = 6 * 1024 * 1024) {
  if (typeof dataUrl !== 'string') throw new Error('الصورة غير صالحة.');
  const m = /^data:(image\/(?:jpeg|jpg|png|webp|heic|heif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
  if (!m) throw new Error('صيغة الصورة غير مدعومة (JPG أو PNG أو WEBP).');
  const buffer = Buffer.from(m[2].replace(/\s/g, ''), 'base64');
  if (!buffer.length) throw new Error('الصورة فاضية.');
  if (buffer.length > maxBytes) throw new Error('الصورة كبيرة — الحد الأقصى 6 ميجا.');
  return { buffer, mime: m[1].toLowerCase().replace('image/jpg', 'image/jpeg') };
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newOrderCode() {
  let out = '';
  const bytes = crypto.randomBytes(6);
  for (const b of bytes) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `GL-${out}`;
}

export const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'canceled'];
export const STATUS_LABELS = {
  pending: 'قيد المراجعة',
  confirmed: 'مؤكد',
  shipped: 'تم الشحن',
  delivered: 'تم التسليم',
  canceled: 'ملغي',
};

export function money(n) {
  return Number(n || 0);
}

export function maskPhone(phone) {
  const s = String(phone || '').replace(/\D/g, '');
  if (s.length < 6) return '•••';
  return `${s.slice(0, 3)}••••${s.slice(-2)}`;
}

export function maskAddress(address) {
  if (!address) return '';
  const s = String(address);
  return s.length <= 6 ? '•••' : `${s.slice(0, 6)}•••`;
}


/* Strip markup and control characters from anything a customer types.
   Defence in depth: the pages escape on output too, this keeps the stored row clean. */
export function maskName(value) {
  const str = String(value == null ? '' : value).trim();
  if (!str) return '';
  return `${str.slice(0, 1)}•••`;
}

export function cleanText(value, max = 200) {
  return String(value == null ? '' : value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}
