// api/_lib/captcha.js — tiny stateless captcha: an easy sum, signed so it cannot be edited
import crypto from 'crypto';

const TTL_MS = 20 * 60 * 1000;

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.APIADMIN_PASSWORD || 'g-line-captcha';
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function sign(payload) {
  return b64url(crypto.createHmac('sha256', secret()).update(payload).digest());
}

export function makeCaptcha() {
  const a = 2 + Math.floor(Math.random() * 8);
  const b = 1 + Math.floor(Math.random() * 8);
  const ts = Date.now();
  const payload = b64url(JSON.stringify({ a, b, ts }));
  return { question: `${a} + ${b}`, token: `${payload}.${sign(payload)}` };
}

export function verifyCaptcha(token, answer) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = sign(payload);
  const a = Buffer.from(String(sig));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  let data;
  try { data = JSON.parse(Buffer.from(String(payload).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); }
  catch { return false; }
  if (!data || !Number.isFinite(data.a) || !Number.isFinite(data.b) || !Number.isFinite(data.ts)) return false;
  if (Date.now() - Number(data.ts) > TTL_MS) return false;
  const given = Number(String(answer == null ? '' : answer).trim());
  if (!Number.isFinite(given)) return false;
  return given === Number(data.a) + Number(data.b);
}
