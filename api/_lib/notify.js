// api/_lib/notify.js — order notifications with no paid service:
// SMTP email to the shop owner (the same mailbox the Codo site uses) and a
// WhatsApp-ready text for the customer. Nothing here may break an order.
import nodemailer from 'nodemailer';
import { supabase } from './supabase.js';

const CACHE_MS = 60 * 1000;
let cache = { at: 0, value: null };
let transport = null;

async function notifySettings() {
  if (Date.now() - cache.at < CACHE_MS) return cache.value;
  let value = {};
  try {
    const { data } = await supabase.from('gline_settings').select('value').eq('key', 'notify').maybeSingle();
    if (data && data.value && typeof data.value === 'object') value = data.value;
  } catch (e) {
    value = {};
  }
  value.email_to = process.env.NOTIFY_EMAIL_TO || value.email_to || '';
  cache = { at: Date.now(), value };
  return value;
}

function mailer() {
  /* Google shows app passwords in groups of four with spaces — the SMTP login
     must use them without spaces, and a trailing newline breaks the command */
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!user || !pass) return null;
  if (!transport) {
    transport = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user, pass },
    });
  }
  return transport;
}

/** Email the owner about something that happened in the shop. Never throws. */
export async function notifyOwner(subject, text) {
  try {
    const t = mailer();
    if (!t) return false;
    const cfg = await notifySettings();
    const to = cfg.email_to || process.env.SMTP_USER;
    if (!to) return false;
    await t.sendMail({
      from: `"G-LINE" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
    });
    return true;
  } catch (err) {
    console.error('[notify] email failed', err && err.message);
    return false;
  }
}

/** The text the owner sends the customer on WhatsApp once the order lands. */
export function customerMessage(order) {
  const lines = [
    `أهلاً ${order.customer_name || ''}،`,
    'استلمنا طلبك من G-LINE ✅',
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
    '',
    customerMessage(order),
  ].filter(Boolean).join('\n');
}

/** the hook checkout.js calls after an order is stored */
export async function notifyNewOrder(order) {
  await notifyOwner(`🛍️ أوردر جديد ${order.code} — ${order.total} ج.م`, ownerMessage(order));
}

/** admin diagnostic: same path as a real alert, but it reports the failure text */
export async function sendTestEmail() {
  const t = mailer();
  if (!t) return { ok: false, error: 'SMTP_USER / SMTP_APP_PASSWORD مش متظبطين' };
  try {
    await t.sendMail({
      from: `"G-LINE" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL_TO || process.env.SMTP_USER,
      subject: 'اختبار إشعار G-LINE',
      text: 'دي رسالة تجريبية للتأكد إن إشعارات الأوردر شغالة.',
    });
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: String((err && (err.response || err.message)) || err).slice(0, 300) };
  }
}
