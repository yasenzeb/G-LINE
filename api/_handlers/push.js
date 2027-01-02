// api/_handlers/push.js — admin: subscribe this device, test it, unsubscribe it
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';
import { addSub, removeSub, readSubs, pushAll, publicKey } from '../_lib/push.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');
  try {
    if (req.method === 'GET') {
      const subs = await readSubs();
      return res.status(200).json({ success: true, publicKey: publicKey(), devices: subs.length });
    }
    if (req.method === 'POST') {
      const action = String(req.body?.action || 'subscribe');
      if (action === 'test') {
        const result = await pushAll({
          title: 'G-LINE — تجربة إشعار',
          body: 'لو وصلك ده، يبقى الإشعارات شغالة على الجهاز ده.',
          url: '/admin.html',
        });
        return res.status(200).json({ success: true, ...result });
      }
      const count = await addSub(req.body?.subscription);
      return res.status(200).json({ success: true, devices: count });
    }
    if (req.method === 'DELETE') {
      const count = await removeSub(req.body?.endpoint || req.query?.endpoint);
      return res.status(200).json({ success: true, devices: count });
    }
    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[push]', err);
    return fail(res, 400, err.message || 'حصل خطأ.');
  }
}
