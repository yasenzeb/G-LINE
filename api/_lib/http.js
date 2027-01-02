// api/_lib/http.js — small helpers shared by every handler
import crypto from 'crypto';
export function setCors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-token');
  res.setHeader('Access-Control-Max-Age', '86400');
}

export function fail(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

export function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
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

export function maskAddress(address) {
  if (!address) return '';
  const s = String(address);
  return s.length <= 6 ? '•••' : `${s.slice(0, 6)}•••`;
}
