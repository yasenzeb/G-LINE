// api/_handlers/push.js — admin: subscribe this device, check it, test it, unsubscribe it
import { setCors, fail } from '../_lib/http.js';
import { requireAdmin } from '../_lib/auth.js';
import { addSub, removeSub, readSubs, subsInfo, isRegistered, pushAll, publicKey, logEvent } from '../_lib/push.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!requireAdmin(req)) return fail(res, 401, 'غير مصرح.');
  try {
    if (req.method === 'GET') {
      const subs = await readSubs();
      return res.status(200).json({
        success: true,
        publicKey: publicKey(),
        devices: subs.length,
        subs: await subsInfo(),
        vapid: !!publicKey(),
      });
    }
    if (req.method === 'POST') {
      const action = String(req.body?.action || 'subscribe');

      if (action === 'status') {
        const endpoint = String(req.body?.endpoint || '');
        const registered = await isRegistered(endpoint);
        const subs = await readSubs();
        return res.status(200).json({ success: true, registered, devices: subs.length });
      }

      if (action === 'test') {
        const result = await pushAll({
          title: 'G-LINE — تجربة إشعار',
          body: 'لو وصلك ده، يبقى الإشعارات شغالة على الجهاز ده.',
          url: '/admin.html',
        });
        const first = (result.errors && result.errors[0]) || null;
        return res.status(200).json({
          success: true,
          ...result,
          message: result.sent > 0
            ? `اتبعت لـ${result.sent} جهاز.`
            : result.reason === 'no-subscribers'
              ? 'مفيش أي جهاز متسجل على السيرفر — فعّل الإشعارات الأول.'
              : result.reason === 'vapid-missing'
                ? 'مفاتيح الـVAPID مش متظبطة على السيرفر.'
                : `فشل الإرسال${first ? ` — ${first.status} ${first.body}` : ''}`,
        });
      }

      const count = await addSub({ ...req.body?.subscription, ua: req.body?.ua });
      await logEvent({ event: 'subscribe', ok: true, devices: count, ua: String(req.body?.ua || '').slice(0, 120) });
      return res.status(200).json({ success: true, devices: count });
    }
    if (req.method === 'DELETE') {
      const count = await removeSub(req.body?.endpoint || req.query?.endpoint);
      await logEvent({ event: 'unsubscribe', ok: true, devices: count });
      return res.status(200).json({ success: true, devices: count });
    }
    return fail(res, 405, 'Method not allowed');
  } catch (err) {
    console.error('[push]', err && err.message);
    await logEvent({ event: 'error', ok: false, error: String((err && err.message) || err).slice(0, 200) });
    return fail(res, 400, (err && err.message) || 'حصل خطأ.');
  }
}
