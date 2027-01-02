// api/_lib/push.js — Web Push to the installed admin app.
// Subscriptions live in gline_settings under 'push_subs' (no schema change).
import webpush from 'web-push';
import { supabase } from './supabase.js';

const KEY = 'push_subs';
let configured = false;

function setup() {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails('mailto:y2776970@gmail.com', pub, priv);
  configured = true;
  return true;
}

export function publicKey() {
  return process.env.VAPID_PUBLIC_KEY || '';
}

export async function readSubs() {
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', KEY).maybeSingle();
    return Array.isArray(data && data.value) ? data.value : [];
  } catch (e) {
    return [];
  }
}

async function writeSubs(list) {
  await supabase.from('gline_settings').upsert([{ key: KEY, value: list, updated_at: new Date().toISOString() }], { onConflict: 'key' });
}

export async function addSub(sub) {
  if (!sub || !sub.endpoint) throw new Error('اشتراك غير صالح.');
  const list = await readSubs();
  const rest = list.filter(s => s.endpoint !== sub.endpoint);
  rest.push({ endpoint: sub.endpoint, keys: sub.keys || {}, at: new Date().toISOString() });
  await writeSubs(rest.slice(-20));
  return rest.length;
}

export async function removeSub(endpoint) {
  const list = await readSubs();
  const rest = list.filter(s => s.endpoint !== endpoint);
  await writeSubs(rest);
  return rest.length;
}

/** Send one notification to every subscribed device. Dead endpoints are pruned. */
export async function pushAll(payload) {
  if (!setup()) return { sent: 0, failed: 0, reason: 'vapid-missing' };
  const list = await readSubs();
  if (!list.length) return { sent: 0, failed: 0, reason: 'no-subscribers' };
  let sent = 0;
  let failed = 0;
  const dead = [];
  await Promise.all(list.map(async sub => {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload));
      sent++;
    } catch (err) {
      failed++;
      if (err && (err.statusCode === 404 || err.statusCode === 410)) dead.push(sub.endpoint);
      else console.error('[push] send failed', err && err.statusCode, err && err.message);
    }
  }));
  if (dead.length) await writeSubs(list.filter(s => !dead.includes(s.endpoint)));
  return { sent, failed, pruned: dead.length };
}
