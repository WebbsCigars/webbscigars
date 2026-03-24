-- ============================================
-- All tables needed for Stripe checkout flow
-- Run this in Supabase SQL Editor
-- ============================================

create extension if not exists pgcrypto;

-- 1. Pending Checkouts
create table if not exists public.ecom_pending_checkouts (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pending',
  stripe_payment_intent_id text unique,
  stripe_customer_id text,
  order_id uuid,
  email text not null,
  customer_name text,
  phone text,
  currency text not null default 'usd',
  subtotal integer not null default 0,
  shipping integer not null default 0,
  tax integer not null default 0,
  total integer not null default 0,
  cart_items jsonb not null default '[]'::jsonb,
  shipping_address jsonb not null default '{}'::jsonb,
  discount jsonb,
  rewards jsonb,
  gift_card jsonb,
  member_discount jsonb,
  metadata jsonb,
  result jsonb,
  last_error text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ecom_pending_checkouts_status_check check (
    status in ('pending','payment_required','processing','completed','failed','no_payment_required')
  )
);

create index if not exists ecom_pending_checkouts_email_idx on public.ecom_pending_checkouts (email);
create index if not exists ecom_pending_checkouts_status_idx on public.ecom_pending_checkouts (status);
create index if not exists ecom_pending_checkouts_created_at_idx on public.ecom_pending_checkouts (created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists set_ecom_pending_checkouts_updated_at on public.ecom_pending_checkouts;
create trigger set_ecom_pending_checkouts_updated_at
before update on public.ecom_pending_checkouts
for each row execute function public.set_updated_at();

-- 2. Customers
create table if not exists public.ecom_customers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_ecom_customers_updated_at on public.ecom_customers;
create trigger set_ecom_customers_updated_at
before update on public.ecom_customers
for each row execute function public.set_updated_at();

-- 3. Orders
create table if not exists public.ecom_orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.ecom_customers(id),
  status text not null default 'pending',
  subtotal integer not null default 0,
  tax integer not null default 0,
  shipping integer not null default 0,
  total integer not null default 0,
  shipping_address jsonb,
  stripe_payment_intent_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ecom_orders_customer_id_idx on public.ecom_orders (customer_id);
create index if not exists ecom_orders_status_idx on public.ecom_orders (status);

drop trigger if exists set_ecom_orders_updated_at on public.ecom_orders;
create trigger set_ecom_orders_updated_at
before update on public.ecom_orders
for each row execute function public.set_updated_at();

-- 4. Order Items
create table if not exists public.ecom_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.ecom_orders(id) on delete cascade,
  product_id text not null,
  variant_id text,
  product_name text not null,
  variant_title text,
  sku text,
  quantity integer not null default 1,
  unit_price integer not null default 0,
  total integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists ecom_order_items_order_id_idx on public.ecom_order_items (order_id);

-- 5. Discount Codes
create table if not exists public.ecom_discount_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  type text not null default 'percentage',
  value integer not null default 0,
  uses_count integer not null default 0,
  max_uses integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_ecom_discount_codes_updated_at on public.ecom_discount_codes;
create trigger set_ecom_discount_codes_updated_at
before update on public.ecom_discount_codes
for each row execute function public.set_updated_at();

-- 6. Collections (for homepage/navigation)
create table if not exists public.ecom_collections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  handle text unique not null,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. VIP Events & RSVPs (used by checkout for event items)
create table if not exists public.vip_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  rsvp_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.vip_event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.vip_events(id),
  name text,
  email text,
  phone text,
  guests integer not null default 1,
  status text not null default 'confirmed',
  stripe_payment_intent_id text,
  amount_paid integer not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

-- ============================================
-- Row Level Security - allow service_role full access
-- ============================================
alter table public.ecom_pending_checkouts enable row level security;
alter table public.ecom_customers enable row level security;
alter table public.ecom_orders enable row level security;
alter table public.ecom_order_items enable row level security;
alter table public.ecom_discount_codes enable row level security;
alter table public.ecom_collections enable row level security;
alter table public.vip_events enable row level security;
alter table public.vip_event_rsvps enable row level security;

-- Policies for service_role (Edge Functions use service_role key)
-- service_role bypasses RLS by default, so no policies needed for it.

-- 8. Products
create table if not exists public.ecom_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text unique not null,
  description text,
  price integer not null default 0,
  compare_at_price integer,
  sku text,
  product_type text not null default 'Cigars',
  status text not null default 'draft',
  images jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  inventory_qty integer,
  has_variants boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ecom_products_status_check check (
    status in ('active','draft','archived')
  )
);

create index if not exists ecom_products_handle_idx on public.ecom_products (handle);
create index if not exists ecom_products_status_idx on public.ecom_products (status);
create index if not exists ecom_products_product_type_idx on public.ecom_products (product_type);

drop trigger if exists set_ecom_products_updated_at on public.ecom_products;
create trigger set_ecom_products_updated_at
before update on public.ecom_products
for each row execute function public.set_updated_at();

-- 9. Product Variants
create table if not exists public.ecom_product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.ecom_products(id) on delete cascade,
  title text not null,
  sku text,
  price integer not null default 0,
  inventory_qty integer,
  position integer not null default 0,
  option1 text,
  option2 text,
  option3 text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ecom_product_variants_product_id_idx on public.ecom_product_variants (product_id);

drop trigger if exists set_ecom_product_variants_updated_at on public.ecom_product_variants;
create trigger set_ecom_product_variants_updated_at
before update on public.ecom_product_variants
for each row execute function public.set_updated_at();

-- ── RLS for new tables ──
alter table public.ecom_products enable row level security;
alter table public.ecom_product_variants enable row level security;

-- Allow anon read access to collections (for frontend)
drop policy if exists "Allow anon read ecom_collections" on public.ecom_collections;
create policy "Allow anon read ecom_collections" on public.ecom_collections
  for select to anon using (true);

-- Allow anon read access to active products and their variants (for frontend)
drop policy if exists "Allow anon read active ecom_products" on public.ecom_products;
create policy "Allow anon read active ecom_products" on public.ecom_products
  for select to anon using (status = 'active');

drop policy if exists "Allow anon read ecom_product_variants" on public.ecom_product_variants;
create policy "Allow anon read ecom_product_variants" on public.ecom_product_variants
  for select to anon using (true);
