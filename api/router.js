// api/router.js — single serverless entry point, /api/<route> → handler
import adminAuth from './_handlers/admin-auth.js';
import products from './_handlers/products.js';
import orders from './_handlers/orders.js';
import orderLookup from './_handlers/order-lookup.js';
import ordersByPhone from './_handlers/orders-by-phone.js';
import checkout from './_handlers/checkout.js';
import settings from './_handlers/settings.js';
import upload from './_handlers/upload.js';
import stats from './_handlers/stats.js';
import categories from './_handlers/categories.js';
import promocodes from './_handlers/promocodes.js';
import reviews from './_handlers/reviews.js';
import files from './_handlers/files.js';
import promoCheck from './_handlers/promo-check.js';
import orderReceipt from './_handlers/order-receipt.js';
import adminSettings from './_handlers/admin-settings.js';
import adminLogo from './_handlers/admin-logo.js';
import notifyTest from './_handlers/notify-test.js';
import push from './_handlers/push.js';
import customerAuth from './_handlers/customer-auth.js';
import customerOrders from './_handlers/customer-orders.js';

export default async function handler(req, res) {
  if (!req.query) req.query = {};
  try {
    const parsed = new URL(req.url, 'http://localhost');
    for (const [key, val] of parsed.searchParams.entries()) {
      if (key !== '__path' && req.query[key] === undefined) req.query[key] = val;
    }
  } catch {}

  let path = req.query.__path;
  if (!path) {
    try {
      path = new URL(req.url, 'http://localhost').pathname.replace(/^\/api\//, '');
    } catch { path = ''; }
  }
  path = String(path || '').replace(/^\/+|\/+$/g, '');
  delete req.query.__path;

  const [head, ...rest] = path.split('/');
  const ctx = { id: rest[0] || null };

  const routes = {
    'admin-auth': adminAuth,
    products,
    orders,
    order: orderLookup,
    'orders-by-phone': ordersByPhone,
    checkout,
    settings,
    upload,
    stats,
    categories,
    promocodes,
    reviews,
    files,
    'promo-check': promoCheck,
    'order-receipt': orderReceipt,
    'customer-auth': customerAuth,
    'customer-orders': customerOrders,
  };

  /* the CMS page talks to /api/admin/<sub> */
  if (head === 'admin') {
    if (rest[0] === 'settings') return adminSettings(req, res, ctx);
    if (rest[0] === 'logo') return adminLogo(req, res, ctx);
    if (rest[0] === 'notify-test') return notifyTest(req, res, ctx);
    if (rest[0] === 'push') return push(req, res, ctx);
    return res.status(404).json({ success: false, error: `Route /api/${path} not found` });
  }

  const target = routes[head];
  if (!target) {
    return res.status(404).json({ success: false, error: `Route /api/${path} not found` });
  }
  return target(req, res, ctx);
}
