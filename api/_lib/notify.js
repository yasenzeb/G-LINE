// api/_lib/notify.js — order notifications with no paid service:
// a Telegram bot for the shop owner, and a WhatsApp-ready text for the customer.
import { supabase } from './supabase.js';

const CACHE_MS = 60 * 1000;
let cache = { at: 0, value: null };

async function notifySettings() {
  if (Date.now() - cache.at < CACHE_MS) return cache.value;
  let value = {};
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', 'notify').maybeSingle();
    if (data && data.value && typeof data.value === 'object') value = data.value;
  } catch (e) {
    value = {};
  }
  value.telegram_token = process.env.TELEGRAM_BOT_TOKEN || value.telegram_token || '';
  value.telegram_chat_id = process.env.TELEGRAM_CHAT_ID || value.telegram_chat_id || '';
  cache = { at: Date.now(), value };
  return value;
}

/** Telegram message to the owner. Never throws: a notification must not break an order. */
export async function notifyOwner(text) {
  try {
    const cfg = await notifySettings();
    if (!cfg.telegram_token || !cfg.telegram_chat_id) return false;
    const res = await fetch(`https://api.telegram.org/bot${cfg.telegram_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.telegram_chat_id, text, disable_web_page_preview: true }),
    });
    return res.ok;
  } catch (err) {
    console.error('[notify] telegram failed', err && err.message);
    return false;
  }
}

/** The text the owner sends the customer on WhatsApp once the order lands. */
export function customerMessage(order) {
  const lines = [
    `أهلاً ${order.customer_name || ''}،`,
    `استلمنا طلبك من G-LINE ✅`,
    `كود الطلب: ${order.code}`,
    ...(Array.isArray(order.items) ? order.items.map(i => `• ${i.name} × ${i.qty} — ${i.price * i.qty} ج.م`) : []),
    `الشحن: ${order.shipping} ج.م · الإجمالي: ${order.total} ج.م`,
    order.eta ? `التوصيل المتوقع: ${order.eta}` : '',
    `تتابعي الطلب من: https://g-line-eta.vercel.app/track.html?code=${order.code}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function ownerMessage(order) {
  const items = Array.isArray(order.items) ? order.items.map(i => `${i.name}×${i.qty}`).join(' · ') : '';
  return [
    `🛍️ أوردر جديد ${order.code}`,
    `${order.customer_name || ''} — ${order.phone || ''}`,
    `${order.governorate || ''} · ${order.address || ''}`,
    items,
    `الإجمالي ${order.total} ج.م (${order.payment_method === 'cod' ? 'دفع عند الاستلام' : 'دفع كامل'})`,
  ].filter(Boolean).join('\n');
}

/** the hook checkout.js calls after an order is stored */
export async function notifyNewOrder(order) {
  await notifyOwner(ownerMessage(order));
}
