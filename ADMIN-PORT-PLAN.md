# Codo admin panel = Vexis panel, verbatim

`admin-codo.html` is a byte-for-byte copy of `vexis/admin.html` with only two
things changed so far:

1. identity: VEXIS → codo (logo `codo-mark.webp`), subtitle "G-LINE · لوحة الإدارة"
2. palette: `--gold:#3D63C9; --gold-dim:#1F3F88` (Codo blue) on the same black

Everything else (markup, CSS, spacing, buttons, sidebar, tables, modals, mobile
behaviour, Alpine + Font Awesome) is untouched.

## What still has to change — data layer only

The JS block (bottom of the file) talks to the Vexis API. Point it at the G-LINE
API and map the fields; keep every function name, renderer and DOM id as it is.

| Vexis call | G-LINE call | field mapping |
| --- | --- | --- |
| `POST /api/admin-auth` {password} → {token} | same | same |
| `GET /api/products` → `products[]` | same | `name`→`name_ar`, `type`→`"bags"`, `image_url`→`main_image`, `gallery`→`views[].src`, `sizes`→ignored, `colors`→`[{name:name_ar, hex}]`, `cost_price`/`price`/`description`/`is_out_of_stock`→`!is_active` |
| `POST/PUT /api/products` | same | inverse of the above; `slug` from `name_en` |
| `GET /api/orders` | same | `id`→`code`, `customer_name`→`customer_name`, `total`, `status`→map `pending/confirmed/shipped/delivered/canceled` onto the Vexis statuses, `receipt_url` for the receipt image instead of the old payment proof |
| `PUT /api/orders/:id` {status} | same | status map |
| `GET/POST /api/categories` | **drop the panel** — G-LINE has one category ("شنط") | — |
| `GET/POST /api/promocodes` | **drop the panel** unless he wants promo codes on the bags shop | — |
| `GET /api/reviews` | **drop the panel** — G-LINE reviews are not stored yet | — |

Panels to hide (same markup, just remove the nav item + section): أكواد الخصم،
إدارة الفئات، إدارة الآراء. Shipping/governorates and the InstaPay/Vodafone
handles live in `settings.html` (separate page), not in the panel.

## Acceptance

- Side-by-side screenshot: Vexis panel vs Codo panel at 1280×720 and at 390×844.
- Login with the same admin password, orders list, order modal, product add/edit,
  image upload, status change — all working against the G-LINE Supabase.
- Then `admin-codo.html` → `admin.html`.
