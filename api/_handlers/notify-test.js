// api/_handlers/notify-test.js — admin: send a test notification and report exactly what happened
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';
import { notifyOwner } from '../_lib/notify.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');
  const configured = Boolean(process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD);
  const sent = await notifyOwner('اختبار إشعار G-LINE', 'دي رسالة تجريبية للتأكد إن إشعارات الأوردر شغالة.');
  return res.status(200).json({ success: true, smtp_configured: configured, sent, to: process.env.NOTIFY_EMAIL_TO || null, user: process.env.SMTP_USER ? 'set' : 'missing' });
}
