// api/_handlers/customer-auth.js — optional customer login (phone + password)
import { setCors, fail, clientIp } from '../_lib/http.js';
import { isRateLimited } from '../_lib/auth.js';
import { accountsEnabled, createCustomer, findCustomer, touchLogin, verifyPassword, createCustomerToken, readCustomerToken } from '../_lib/customers.js';

const PHONE_RE = /^01[0125][0-9]{8}$/;

function tokenFrom(req) {
  const header = req.headers['x-customer-token'];
  if (header) return String(header);
  const auth = String(req.headers.authorization || '');
  if (auth.startsWith('Bearer ')) return auth.slice(7);
  return '';
}

export default async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const enabled = await accountsEnabled();

    if (req.method === 'GET') {
      const phone = readCustomerToken(tokenFrom(req));
      if (!enabled) return res.status(200).json({ success: true, enabled: false, customer: null });
      if (!phone) return res.status(200).json({ success: true, enabled: true, customer: null });
      const record = await findCustomer(phone);
      return res.status(200).json({
        success: true,
        enabled: true,
        customer: record ? { phone, name: record.name || '' } : null,
      });
    }

    if (req.method !== 'POST') return fail(res, 405, 'Method not allowed');
    if (!enabled) return fail(res, 403, 'حسابات العملاء مش مفعّلة دلوقتي.');

    const ip = clientIp(req);
    if (isRateLimited(`cust:${ip}`, 20, 10 * 60 * 1000)) return fail(res, 429, 'محاولات كتير — استني شوية.');

    const action = String(req.body?.action || 'login');
    if (action === 'logout') return res.status(200).json({ success: true });

    const phone = String(req.body?.phone || '').replace(/[\s-]/g, '');
    const password = String(req.body?.password || '');
    if (!PHONE_RE.test(phone)) return fail(res, 400, 'اكتبي رقم موبايل صحيح (01xxxxxxxxx).');
    if (password.length < 6) return fail(res, 400, 'كلمة السر لازم 6 حروف أو أرقام على الأقل.');

    if (action === 'register') {
      const name = String(req.body?.name || '').trim().slice(0, 60);
      if (name.length < 3) return fail(res, 400, 'اكتبي اسمك.');
      const record = await createCustomer(phone, name, password);
      const token = createCustomerToken(phone);
      return res.status(200).json({ success: true, token, customer: { phone, name: record.name } });
    }

    if (action === 'login') {
      const record = await findCustomer(phone);
      if (!record || !verifyPassword(password, record.pass)) {
        return fail(res, 401, 'الرقم أو كلمة السر غلط.');
      }
      await touchLogin(phone);
      const token = createCustomerToken(phone);
      return res.status(200).json({ success: true, token, customer: { phone, name: record.name || '' } });
    }

    return fail(res, 400, 'إجراء غير معروف.');
  } catch (err) {
    console.error('[customer-auth]', err && err.message);
    return fail(res, 400, (err && err.message) || 'حصل خطأ.');
  }
}
