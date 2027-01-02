// api/_handlers/captcha.js — public: hands the checkout page a signed sum to answer
import { setCors, fail, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';
import { makeCaptcha } from '../_lib/captcha.js';

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'Method not allowed');
  if (isRateLimited(`captcha:${clientIp(req)}`, 60, 10 * 60 * 1000)) return fail(res, 429, 'محاولات كتير — استنى شوية.');
  const c = makeCaptcha();
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ success: true, question: c.question, token: c.token });
}
