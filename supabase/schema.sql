-- G-LINE store backend schema
-- Run this in the Supabase SQL editor (one time).
-- Every table is locked down: no public policies, all access goes through
-- the Vercel API which uses the service-role key.

create extension if not exists pgcrypto;

-- ───────────────────────────── products ─────────────────────────────
create table if not exists public.gline_products (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name_ar     text not null,
  name_en     text,
  hex         text default '#2F2F2D',
  pantone     text,
  price       integer not null default 700,
  cost_price  integer not null default 0,
  stock_qty   integer not null default 0,
  stock_label text,
  description text,
  main_image  text,
  studio_image text,
  alt_image   text,
  views       jsonb not null default '[]'::jsonb,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ────────────────────────────── orders ──────────────────────────────
create table if not exists public.gline_orders (
  id             uuid primary key default gen_random_uuid(),
  code           text unique not null,
  customer_name  text not null,
  phone          text not null,
  governorate_id text,
  governorate    text,
  address        text,
  notes          text,
  payment_method text,
  items          jsonb not null default '[]'::jsonb,
  subtotal       integer not null default 0,
  shipping       integer not null default 0,
  total          integer not null default 0,
  eta            text,
  receipt_path   text,
  status         text not null default 'pending',
  admin_note     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists gline_orders_created_idx on public.gline_orders (created_at desc);
create index if not exists gline_orders_phone_idx   on public.gline_orders (phone);
create index if not exists gline_orders_status_idx  on public.gline_orders (status);

-- ───────────────────────────── settings ─────────────────────────────
create table if not exists public.gline_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- ───────────────────────────── lockdown ─────────────────────────────
alter table public.gline_products enable row level security;
alter table public.gline_orders   enable row level security;
alter table public.gline_settings enable row level security;
-- no policies on purpose: anon/authenticated get nothing, the API uses service_role

-- ───────────────────────── seed: the six colours ─────────────────────────
insert into public.gline_products
  (slug, name_ar, name_en, hex, pantone, price, stock_qty, stock_label, description,
   main_image, studio_image, alt_image, views, sort_order)
values
  ('merlot', 'برغندي', 'Merlot', '#6B1F2A', '19-1534 TCX', 700, 9, 'متوفر — 9 قطع',
   'درجة عميقة وراقية، بتليق على خروجات المساء واللبس الكلاسيكي.',
   './gl-bag-merlot.webp', './gl-studio-merlot.webp', './gl-merlot-angle.webp',
   '[{"key":"front","label":"قدام","src":"./gl-merlot-front.webp","mode":"contain"},
     {"key":"angle","label":"من الجنب","src":"./gl-merlot-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-merlot-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-merlot-detail.webp","mode":"cover"}]'::jsonb, 1),
  ('yellow', 'أصفر زبدي', 'Mellow Yellow', '#EBD69F', '12-0720 TCX', 700, 6, 'متوفر — 6 قطع',
   'لون هادي وفرش، بيضيف لمسة صيفية لطيفة على أي أوتفيت.',
   './gl-bag-yellow.webp', './gl-studio-yellow.webp', './gl-side-yellow.webp',
   '[{"key":"front","label":"قدام","src":"./gl-yellow-front.webp","mode":"cover"},
     {"key":"angle","label":"من الجنب","src":"./gl-yellow-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-yellow-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-yellow-detail.webp","mode":"cover"}]'::jsonb, 2),
  ('olive', 'زيتي', 'Olive Branch', '#5A5A42', '18-0627 TCX', 700, 12, 'الأكثر مبيعاً',
   'درجة ترابية ترند جداً، وبتليق مع البيج والأسود والجينز.',
   './gl-bag-olive.webp', './gl-studio-olive.webp', './gl-side-olive.webp',
   '[{"key":"front","label":"قدام","src":"./gl-olive-front.webp","mode":"cover"},
     {"key":"angle","label":"من الجنب","src":"./gl-olive-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-olive-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-olive-detail.webp","mode":"cover"}]'::jsonb, 3),
  ('chocolate', 'بني شيكولاتة', 'Chocolate', '#4F3C35', 'Classic Tone', 700, 7, 'متوفر — 7 قطع',
   'دافي وفخم، بديل شيك جداً للأسود في الإطلالات اليومية.',
   './gl-bag-chocolate.webp', './gl-studio-chocolate.webp', './gl-side-chocolate.webp',
   '[{"key":"front","label":"قدام","src":"./gl-chocolate-front.webp","mode":"cover"},
     {"key":"angle","label":"من الجنب","src":"./gl-chocolate-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-chocolate-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-chocolate-detail.webp","mode":"cover"}]'::jsonb, 4),
  ('cream', 'بيتش كريمي', 'Cream / Beige', '#D3BFA6', 'Neutral Tone', 700, 11, 'متوفر — 11 قطعة',
   'القطعة الأساسية اللي بتمشي مع كل الألوان في دولابك.',
   './gl-bag-cream.webp', './gl-studio-cream.webp', './gl-side-cream.webp',
   '[{"key":"front","label":"قدام","src":"./gl-cream-front.webp","mode":"cover"},
     {"key":"angle","label":"من الجنب","src":"./gl-cream-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-cream-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-cream-detail.webp","mode":"cover"}]'::jsonb, 5),
  ('black', 'أسود', 'Black', '#2F2F2D', 'Timeless', 700, 14, 'متوفر — 14 قطعة',
   'الكلاسيك اللي مينفعش يغيب، عملي لكل يوم وكل مناسبة.',
   './gl-bag-black.webp', './gl-studio-black.webp', './gl-side-black.webp',
   '[{"key":"front","label":"قدام","src":"./gl-black-front.webp","mode":"cover"},
     {"key":"angle","label":"من الجنب","src":"./gl-black-angle.webp","mode":"cover"},
     {"key":"open","label":"من فوق","src":"./gl-black-open.webp","mode":"cover"},
     {"key":"detail","label":"تفاصيل","src":"./gl-black-detail.webp","mode":"cover"}]'::jsonb, 6)
on conflict (slug) do nothing;

-- ─────────────────── seed: shipping + payment settings ───────────────────
insert into public.gline_settings (key, value) values
  ('shipping', '[
    {"id":"cairo","name":"القاهرة","fee":60,"eta":"1–2 يوم عمل"},
    {"id":"giza","name":"الجيزة","fee":60,"eta":"1–2 يوم عمل"},
    {"id":"alex","name":"الإسكندرية","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"qalyubia","name":"القليوبية","fee":65,"eta":"2–3 أيام عمل"},
    {"id":"sharqia","name":"الشرقية","fee":70,"eta":"2–3 أيام عمل"},
    {"id":"dakahlia","name":"الدقهلية","fee":70,"eta":"2–3 أيام عمل"},
    {"id":"gharbia","name":"الغربية","fee":70,"eta":"2–3 أيام عمل"},
    {"id":"monufia","name":"المنوفية","fee":70,"eta":"2–3 أيام عمل"},
    {"id":"beheira","name":"البحيرة","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"kafr","name":"كفر الشيخ","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"damietta","name":"دمياط","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"portsaid","name":"بورسعيد","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"ismailia","name":"الإسماعيلية","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"suez","name":"السويس","fee":75,"eta":"2–3 أيام عمل"},
    {"id":"fayoum","name":"الفيوم","fee":80,"eta":"3–4 أيام عمل"},
    {"id":"benisuef","name":"بني سويف","fee":80,"eta":"3–4 أيام عمل"},
    {"id":"minya","name":"المنيا","fee":85,"eta":"3–4 أيام عمل"},
    {"id":"asyut","name":"أسيوط","fee":85,"eta":"3–4 أيام عمل"},
    {"id":"sohag","name":"سوهاج","fee":90,"eta":"3–4 أيام عمل"},
    {"id":"qena","name":"قنا","fee":90,"eta":"3–4 أيام عمل"},
    {"id":"luxor","name":"الأقصر","fee":95,"eta":"3–5 أيام عمل"},
    {"id":"aswan","name":"أسوان","fee":95,"eta":"3–5 أيام عمل"},
    {"id":"redsea","name":"البحر الأحمر","fee":100,"eta":"3–5 أيام عمل"},
    {"id":"matrouh","name":"مطروح","fee":100,"eta":"3–5 أيام عمل"},
    {"id":"northsinai","name":"شمال سيناء","fee":110,"eta":"4–6 أيام عمل"},
    {"id":"southsinai","name":"جنوب سيناء","fee":110,"eta":"4–6 أيام عمل"},
    {"id":"newvalley","name":"الوادي الجديد","fee":110,"eta":"4–6 أيام عمل"}
  ]'::jsonb),
  ('pay', '{
    "instapay": {"label":"إنستاباي","value":"gline.eg@instapay","hint":"حوّلي الإجمالي على عنوان إنستاباي ده وارفعي صورة الإيصال:"},
    "vfcash":   {"label":"فودافون كاش","value":"0100 123 4567","hint":"حوّلي الإجمالي على محفظة فودافون كاش وارفعي صورة الإيصال:"}
  }'::jsonb),
  ('site', '{"whatsapp":"","email":"","instagram":"https://www.instagram.com/gs2315312/","tiktok":"https://www.tiktok.com/@g_line1110"}'::jsonb)
on conflict (key) do nothing;
