// api/_handlers/notify-test.js — admin: send a test notification and report exactly what happened
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';
import { notifyNewOrder } from '../_lib/notify.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');
  const result = await notifyNewOrder({ code: 'TEST-000', total: 0 });
  return res.status(200).json({ success: true, channel: 'web-push', result });
}
