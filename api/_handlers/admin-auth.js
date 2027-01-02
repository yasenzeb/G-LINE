// api/_handlers/admin-auth.js — password → signed session token
import { setCors, fail, clientIp } from '../_lib/http.js';
import { passwordMatches, createToken, isRateLimited, SESSION_TTL_SECONDS } from '../_lib/auth.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');

  const ip = clientIp(req);
  if (isRateLimited(`login:${ip}`, 10, 15 * 60 * 1000)) {
    return fail(res, 429, 'محاولات دخول كتير. حاول بعد 15 دقيقة.');
  }
  // slow down brute force even when the limit is not hit yet
  await new Promise(r => setTimeout(r, 450));

  try {
    const password = req.body?.password;
    if (!passwordMatches(password)) {
      await new Promise(r => setTimeout(r, 350));
      return fail(res, 401, 'كلمة المرور غلط.');
    }
    const token = createToken();
    if (!token) return fail(res, 500, 'SESSION_SECRET مش مضبوط على السيرفر.');
    return res.status(200).json({ success: true, token, token_type: 'Bearer', expires_in: SESSION_TTL_SECONDS });
  } catch (err) {
    console.error('[admin-auth]', err);
    return fail(res, 500, err.message || 'حصل خطأ.');
  }
}
