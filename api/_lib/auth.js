// api/_lib/auth.js — admin password check + signed session token
import crypto from 'crypto';

const TTL_SECONDS = 60 * 24 * 60 * 60; // 60 days — the owner should not retype the password
const rateBuckets = new Map();

function b64url(input) {
  return Buffer.from(input).toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  return Buffer.from(String(str).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

export function isRateLimited(key, max, windowMs) {
  const now = Date.now();
  const entry = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + windowMs; }
  entry.count++;
  rateBuckets.set(key, entry);
  return entry.count > max;
}

export function adminPassword() {
  return process.env.ADMIN_PASSWORD || process.env.APIADMIN_PASSWORD || '';
}

export function passwordMatches(candidate) {
  const expected = adminPassword();
  if (!expected || typeof candidate !== 'string') return false;
  const a = Buffer.from(String(candidate));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || process.env.APIADMIN_PASSWORD || '';
}

export function createToken() {
  const s = secret();
  if (!s) return null;
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = b64url(JSON.stringify({ exp, scope: 'admin' }));
  const sig = b64url(crypto.createHmac('sha256', s).update(payload).digest());
  return `${payload}.${sig}`;
}

export function tokenIsValid(token) {
  const s = secret();
  if (!s || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  const expected = b64url(crypto.createHmac('sha256', s).update(payload).digest());
  const a = Buffer.from(String(sig));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(fromB64url(payload));
    return Number(data.exp) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function requireAdmin(req) {
  const token = req.headers['x-admin-token'] || req.headers['x-admin-password'] || '';
  return tokenIsValid(token);
}

export const SESSION_TTL_SECONDS = TTL_SECONDS;
