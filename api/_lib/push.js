// api/_lib/push.js — Web Push to the installed admin app.
// Subscriptions live in gline_settings under 'push_subs' (no schema change).
// Every send result is written to 'push_log' so a failed notification can be
// diagnosed after the fact instead of disappearing.
import webpush from 'web-push';
import { supabase } from './supabase.js';

const KEY = 'push_subs';
const LOG_KEY = 'push_log';
let configured = false;

function setup() {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  const subject = process.env.VAPID_SUBJECT || 'https://g-line-eta.vercel.app';
  webpush.setVapidDetails(subject, pub, priv);
  configured = true;
  return true;
}

export function publicKey() {
  return process.env.VAPID_PUBLIC_KEY || '';
}

function host(endpoint) {
  try { return new URL(endpoint).host; } catch (e) { return String(endpoint || '').slice(0, 40); }
}

export async function readSubs() {
  try {
    const { data, error } = await supabase.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
    if (error) {
      console.error('[push] read subs failed', error.message);
      return [];
    }
    return Array.isArray(data && data.value) ? data.value : [];
  } catch (e) {
    console.error('[push] read subs threw', e && e.message);
    return [];
  }
}

async function writeSubs(list) {
  const { error } = await supabase
    .from('gline_settings')
    .upsert([{ key: KEY, value: list, updated_at: new Date().toISOString() }], { onConflict: 'key' });
  if (error) throw new Error('قاعدة البيانات رفضت حفظ الاشتراك: ' + (error.message || 'unknown'));
}

/** Append one line to the push log (best effort — never blocks the caller). */
export async function logEvent(entry) {
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', LOG_KEY).maybeSingle();
    const list = Array.isArray(data && data.value) ? data.value : [];
    list.push({ at: new Date().toISOString(), ...entry });
    await supabase
      .from('gline_settings')
      .upsert([{ key: LOG_KEY, value: list.slice(-40), updated_at: new Date().toISOString() }], { onConflict: 'key' });
  } catch (e) {
    console.error('[push] log failed', e && e.message);
  }
}

export async function readLog() {
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', LOG_KEY).maybeSingle();
    return Array.isArray(data && data.value) ? data.value : [];
  } catch (e) {
    return [];
  }
}

export async function addSub(sub) {
  if (!sub || !sub.endpoint) throw new Error('الاشتراك وصل من غير endpoint.');
  if (!sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
    throw new Error('الاشتراك وصل ناقص مفاتيح التشفير (p256dh / auth).');
  }
  const list = await readSubs();
  const rest = list.filter(s => s.endpoint !== sub.endpoint);
  rest.push({
    endpoint: sub.endpoint,
    keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    at: new Date().toISOString(),
    ua: String(sub.ua || '').slice(0, 180),
  });
  const next = rest.slice(-20);
  await writeSubs(next);
  return next.length;
}

export async function removeSub(endpoint) {
  if (!endpoint) throw new Error('مفيش endpoint.');
  const list = await readSubs();
  const rest = list.filter(s => s.endpoint !== endpoint);
  await writeSubs(rest);
  return rest.length;
}

export async function isRegistered(endpoint) {
  if (!endpoint) return false;
  const list = await readSubs();
  return list.some(s => s.endpoint === endpoint);
}

export async function subsInfo() {
  const list = await readSubs();
  return list.map(s => ({ host: host(s.endpoint), at: s.at || null }));
}

/** Send one notification to every subscribed device. Dead endpoints are pruned. */
export async function pushAll(payload) {
  if (!setup()) {
    await logEvent({ event: 'send', ok: false, reason: 'vapid-missing' });
    return { sent: 0, failed: 0, reason: 'vapid-missing', errors: [] };
  }
  const list = await readSubs();
  if (!list.length) {
    await logEvent({ event: 'send', ok: false, reason: 'no-subscribers' });
    return { sent: 0, failed: 0, reason: 'no-subscribers', errors: [] };
  }
  let sent = 0;
  let failed = 0;
  const dead = [];
  const errors = [];
  await Promise.all(list.map(async sub => {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload));
      sent++;
    } catch (err) {
      failed++;
      const status = (err && err.statusCode) || 0;
      const body = String((err && err.body) || (err && err.message) || 'unknown').slice(0, 200);
      if (status === 404 || status === 410) dead.push(sub.endpoint);
      errors.push({ host: host(sub.endpoint), status, body });
      console.error('[push] send failed', host(sub.endpoint), status, body);
    }
  }));
  if (dead.length) await writeSubs(list.filter(s => !dead.includes(s.endpoint)));
  await logEvent({
    event: 'send',
    ok: sent > 0,
    sent,
    failed,
    pruned: dead.length,
    errors: errors.slice(0, 3),
    title: payload && payload.title,
  });
  return { sent, failed, pruned: dead.length, errors };
}
