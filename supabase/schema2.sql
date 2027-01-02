-- G-LINE backend, part 2: everything the Codo (Vexis-style) panel needs.
-- Run once in the Supabase SQL editor.

-- ───────────────────────────── categories ─────────────────────────────
create table if not exists public.gline_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text unique not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.gline_products
  add column if not exists category text not null default 'bags';

-- ──────────────────────────── promo codes ─────────────────────────────
create table if not exists public.gline_promocodes (
  code           text primary key,
  discount_type  text not null default 'percent',   -- percent | fixed
  discount_value numeric not null default 0,
  min_spend      integer not null default 0,
  is_active      boolean not null default true,
  used_count     integer not null default 0,
  created_at     timestamptz not null default now()
);

alter table public.gline_orders
  add column if not exists promo_code text,
  add column if not exists discount   integer not null default 0;

-- ────────────────────────────── reviews ───────────────────────────────
create table if not exists public.gline_reviews (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  text       text not null,
  rating     integer not null default 5,
  color      text,
  city       text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- ─────────────────────────── file library ─────────────────────────────
create table if not exists public.gline_files (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  path       text not null,
  url        text not null,
  mime       text,
  size       integer,
  created_at timestamptz not null default now()
);

alter table public.gline_categories enable row level security;
alter table public.gline_promocodes enable row level security;
alter table public.gline_reviews    enable row level security;
alter table public.gline_files      enable row level security;

-- ─────────────────────────────── seed ─────────────────────────────────
insert into public.gline_categories (name, slug, sort_order)
values ('شنط', 'bags', 1)
on conflict (slug) do nothing;

update public.gline_products set category = 'bags' where category is null or category = '';

select
  (select count(*) from public.gline_categories) as categories,
  (select count(*) from public.gline_promocodes) as promocodes,
  (select count(*) from public.gline_reviews)    as reviews;
