// api/_lib/customers.js — optional customer accounts.
// No new table: accounts live in gline_settings under 'customers' as
// phone -> { name, pass (scrypt$salt$hash), created_at, last_login }.
// The whole feature stays off until the owner turns it on in the settings.
import crypto from 'crypto';
import { supabase } from './supabase.js';

const KEY = 'customers';
const SESSION_DAYS = 30;

export function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  return Buffer.from(String(str).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  try {
    const [kind, salt, hash] = String(stored || '').split('$');
    if (kind !== 'scrypt' || !salt || !hash) return false;
    const candidate = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(hash, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch (e) { return false; }
}

export function createCustomerToken(phone) {
  const s = secret();
  if (!s) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_DAYS * 24 * 3600;
  const payload = b64url(JSON.stringify({ exp, scope: 'customer', phone: String(phone) }));
  const sig = b64url(crypto.createHmac('sha256', s).update(payload).digest());
  return `${payload}.${sig}`;
}

export function readCustomerToken(token) {
  const s = secret();
  if (!s || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = b64url(crypto.createHmac('sha256', s).update(payload).digest());
  const a = Buffer.from(String(sig));
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(fromB64url(payload));
    if (data.scope !== 'customer') return null;
    if (!data.exp || data.exp * 1000 < Date.now()) return null;
    return String(data.phone || '') || null;
  } catch (e) { return null; }
}

export async function readCustomers() {
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
    return (data && data.value && typeof data.value === 'object') ? data.value : {};
  } catch (e) {
    console.error('[customers] read failed', e && e.message);
    return {};
  }
}

async function writeCustomers(map) {
  const { error } = await supabase
    .from('gline_settings')
    .upsert([{ key: KEY, value: map, updated_at: new Date().toISOString() }], { onConflict: 'key' });
  if (error) throw new Error('قاعدة البيانات رفضت حفظ الحساب: ' + (error.message || 'unknown'));
}

export async function accountsEnabled() {
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', 'accounts').maybeSingle();
    return !!(data && data.value && data.value.enabled);
  } catch (e) { return false; }
}

export async function findCustomer(phone) {
  const map = await readCustomers();
  return map[phone] || null;
}

export async function createCustomer(phone, name, password) {
  const map = await readCustomers();
  if (map[phone]) throw new Error('الرقم ده عنده حساب بالفعل — سجّلي الدخول.');
  map[phone] = {
    name: String(name || '').slice(0, 60),
    pass: hashPassword(password),
    created_at: new Date().toISOString(),
    last_login: null,
  };
  await writeCustomers(map);
  return map[phone];
}

export async function touchLogin(phone) {
  const map = await readCustomers();
  if (!map[phone]) return;
  map[phone].last_login = new Date().toISOString();
  await writeCustomers(map);
}
