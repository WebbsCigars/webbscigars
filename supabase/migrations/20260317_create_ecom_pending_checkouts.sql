create extension if not exists pgcrypto;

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
    status in (
      'pending',
      'payment_required',
      'processing',
      'completed',
      'failed',
      'no_payment_required'
    )
  )
);

create index if not exists ecom_pending_checkouts_email_idx
  on public.ecom_pending_checkouts (email);

create index if not exists ecom_pending_checkouts_status_idx
  on public.ecom_pending_checkouts (status);

create index if not exists ecom_pending_checkouts_created_at_idx
  on public.ecom_pending_checkouts (created_at desc);

create or replace function public.set_ecom_pending_checkouts_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_ecom_pending_checkouts_updated_at
  on public.ecom_pending_checkouts;

create trigger set_ecom_pending_checkouts_updated_at
before update on public.ecom_pending_checkouts
for each row
execute function public.set_ecom_pending_checkouts_updated_at();

alter table public.ecom_pending_checkouts enable row level security;
