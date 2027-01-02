# G-LINE backend

The shop is now a static site + a small API on Vercel, with the data in Supabase.
Nothing about the storefront's look changed; what changed is where the products,
orders and settings come from.

```
G-LINE/
  index.html, product.html, cart.html, checkout.html, my-orders.html, invoice.html
  store.js            ← shared data layer (catalogue, cart, live data from /api)
  admin.html/.js/.css ← the admin panel (login, orders, products, settings)
  api/router.js       ← one serverless function, routes /api/<name>
  api/_handlers/*.js  ← products, orders, checkout, settings, stats, upload, auth
  api/_lib/*.js       ← supabase client, auth (HMAC token), http helpers, notify
  supabase/schema.sql ← tables + seed (run once in the SQL editor)
```

## Supabase

- Project: `g-line`, org `yasen`, region eu-west-1 (Ireland).
- URL: `https://vbwnmeypnpgylwtombdd.supabase.co`
- Tables: `gline_products`, `gline_orders`, `gline_settings` — all with RLS on and
  no public policies, so the browser can never reach them directly. Only the API
  (service-role key) reads and writes.
- Storage buckets: `gline-products` (public, product shots), `gline-receipts`
  (private — the admin sees them through short-lived signed URLs).
- The database password is in Yassin's vault as **G-LINE Supabase database**.

## Vercel

- Project `g-line` on the account `simonebut7-5596`, production:
  https://g-line-eta.vercel.app
- Environment variables (Production):

  | name | what it is |
  | --- | --- |
  | `SUPABASE_URL` | project URL above |
  | `SUPABASE_SERVICE_ROLE_KEY` | server key — never ship it to the browser |
  | `ADMIN_PASSWORD` | the admin panel password (also in the vault: **G-LINE admin panel**) |
  | `SESSION_SECRET` | signs the 12-hour admin session token |
  | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | optional: ping on a new order |

- Deploy: `vercel deploy --prod` from the repo root, or push to GitHub once the
  repo is connected.

## API

| route | who | what |
| --- | --- | --- |
| `GET /api/products` | public | active products (all products when an admin token is sent) |
| `POST /api/products`, `PUT/DELETE /api/products/:id` | admin | catalogue CRUD |
| `POST /api/upload` | admin | product image → `gline-products`, returns the public URL |
| `POST /api/checkout` | public | creates an order. Prices and shipping are recomputed **on the server** from the database, never taken from the browser. Receipt goes to the private bucket. |
| `GET /api/order?code=GL-XXXXXX` | public | one order (invoice page) |
| `GET /api/orders-by-phone?phone=01…` | public | a customer's orders, address masked |
| `GET /api/orders`, `PUT/DELETE /api/orders/:id` | admin | order list, status, notes, delete (also deletes the receipt file) |
| `GET /api/settings`, `PUT /api/settings` | public read / admin write | shipping table, payment handles, contact channels |
| `GET /api/stats` | admin | today/week numbers for the dashboard |
| `POST /api/admin-auth` | public | password → 12-hour token (`x-admin-token` header) |

Statuses: `pending` (قيد المراجعة), `confirmed`, `shipped`, `delivered`, `canceled`.

## Storefront behaviour

- On Vercel the pages load the catalogue and settings from `/api/*`; if that fails
  they fall back to the built-in copy in `store.js`, so the site never renders empty.
- On GitHub Pages (`*.github.io`) there is no backend, so the pages keep using the
  built-in catalogue and localStorage orders, exactly as before.

## Keys

Supabase's dashboard says the legacy JWT keys retire in early 2027. The API is
running on the legacy `service_role` key today. When that changes, create a new
**secret key** in Supabase → Project Settings → API Keys, and update
`SUPABASE_SERVICE_ROLE_KEY` on Vercel; nothing in the code needs to change.

## The panel

`admin.html` is the Vexis admin panel, verbatim in markup and CSS, with Codo's
identity (codo logo, `--gold:#3D63C9`, `--gold-dim:#1F3F88`) and every tab wired
to this API: لوحة التحكم، إضافة منتج، إدارة المنتجات، إدارة الملفات، الطلبات،
أكواد الخصم، إدارة الفئات، إدارة الآراء، الإعدادات.

The first panel built for this shop (lighter, G-LINE branded) is kept at
`admin-legacy.html` — it still works against the same API, but the Codo panel is
the one to use.

Extra endpoints the panel uses: `categories` (CRUD), `promocodes` (CRUD, applied
in checkout), `reviews` (CRUD, shown on the store), `files` (image library on
Supabase storage), `promo-check` (public validation for the checkout page).
