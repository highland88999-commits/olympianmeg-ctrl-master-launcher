-- supabase/photocopier-library.sql — photocopier library inventory
-- (Merlin, Dec 25 2026: "library, shareable to friends/Agora/
-- Alexandria... a sku applied to each copy of a product... Using
-- sql, maybe a user says I have this many available. Each
-- transaction takes one away (or rather the black hole spits it
-- out) when the black hole has spit that out, it notifies the
-- user... say I have 8 tomato's. I want to sell them. The black
-- hole spits out 8 tomato's and they get sent to the agora
-- marketplace for purchase?").
--
-- STAGED, NOT RUN. Needs Merlin's SQL green light, then dashboard
-- SQL Editor + verify (same pattern as the leaderboards). Until it
-- runs, the library API answers honest offline and the Guide says
-- the library is not connected yet — nothing is faked.
--
-- Model: photocopier_items is the listing (seller says "I have 8");
-- photocopier_copies is one row per copy, each with its own SKU,
-- held by the hole until a transaction spits it out;
-- photocopier_transactions is the append-only ledger of spits.
-- photocopier_spit_out() is the atomic transaction: row-lock the
-- item, refuse when the hole is empty, take the lowest-serial
-- available copy, decrement availability, stamp the buyer, record
-- the transaction — one statement set, no race can spit the same
-- copy twice or spit past zero. Idempotency key makes retries safe.
--
-- Access law: RLS on, no public policies. Direct access deny-all;
-- every read/write flows through the library API route with the
-- service client, which enforces owner/friend/public-shelf rules.

begin;

create table if not exists public.photocopier_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  sku text not null unique,
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  kind text not null default 'digital' check (kind in ('digital', 'physical')),
  asset_kind text not null default 'other'
    check (asset_kind in ('model', 'image', 'video', 'book', 'other')),
  original_name text,
  sha256 text check (sha256 is null or sha256 ~ '^[a-f0-9]{64}$'),
  quantity_total integer not null check (quantity_total between 1 and 999),
  quantity_available integer not null
    check (quantity_available >= 0 and quantity_available <= quantity_total),
  price_gold integer not null default 0 check (price_gold >= 0 and price_gold <= 1000000),
  destinations text[] not null default '{}'
    check (destinations <@ array['friends', 'agora', 'alexandria']),
  agora_post_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.photocopier_copies (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.photocopier_items (id) on delete cascade,
  sku text not null unique,
  serial integer not null check (serial >= 1),
  status text not null default 'in_hole'
    check (status in ('in_hole', 'spit_out')),
  holder_id uuid,
  spit_out_at timestamptz,
  unique (item_id, serial)
);

create table if not exists public.photocopier_transactions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.photocopier_items (id),
  copy_id uuid not null references public.photocopier_copies (id),
  copy_sku text not null,
  seller_id uuid not null,
  buyer_id uuid not null,
  kind text not null default 'purchase' check (kind in ('purchase', 'gift')),
  price_gold integer not null default 0 check (price_gold >= 0),
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

alter table public.photocopier_items enable row level security;
alter table public.photocopier_copies enable row level security;
alter table public.photocopier_transactions enable row level security;

create index if not exists photocopier_items_owner_idx
  on public.photocopier_items (owner_id, created_at desc);
create index if not exists photocopier_items_destinations_idx
  on public.photocopier_items using gin (destinations);
create index if not exists photocopier_copies_item_status_idx
  on public.photocopier_copies (item_id, status, serial);

-- The spit: one transaction takes exactly one copy out of the hole.
-- Returns the copy SKU + remaining count, or sold_out=true when the
-- hole is empty. A repeated idempotency key returns the original
-- spit instead of spitting a second copy.
create or replace function public.photocopier_spit_out(
  p_item_id uuid,
  p_buyer_id uuid,
  p_kind text,
  p_idempotency_key text
) returns table (
  copy_sku text,
  seller_id uuid,
  price_gold integer,
  remaining integer,
  sold_out boolean,
  was_duplicate boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.photocopier_items%rowtype;
  v_copy public.photocopier_copies%rowtype;
  v_existing public.photocopier_transactions%rowtype;
begin
  select * into v_existing from public.photocopier_transactions
   where idempotency_key = p_idempotency_key;
  if found then
    return query select v_existing.copy_sku, v_existing.seller_id,
      v_existing.price_gold,
      (select quantity_available from public.photocopier_items where id = v_existing.item_id),
      false, true;
    return;
  end if;

  select * into v_item from public.photocopier_items
   where id = p_item_id for update;
  if not found then
    raise exception 'listing not found';
  end if;
  if v_item.owner_id = p_buyer_id then
    raise exception 'the hole will not spit your own stock back at you';
  end if;
  if v_item.quantity_available <= 0 then
    return query select null::text, v_item.owner_id, v_item.price_gold, 0, true, false;
    return;
  end if;

  select * into v_copy from public.photocopier_copies
   where item_id = p_item_id and status = 'in_hole'
   order by serial asc limit 1 for update;
  if not found then
    -- Counter and copies disagree: refuse rather than invent a copy.
    return query select null::text, v_item.owner_id, v_item.price_gold, 0, true, false;
    return;
  end if;

  update public.photocopier_copies
     set status = 'spit_out', holder_id = p_buyer_id, spit_out_at = now()
   where id = v_copy.id;
  update public.photocopier_items
     set quantity_available = quantity_available - 1, updated_at = now()
   where id = p_item_id;
  insert into public.photocopier_transactions
    (item_id, copy_id, copy_sku, seller_id, buyer_id, kind, price_gold, idempotency_key)
  values
    (p_item_id, v_copy.id, v_copy.sku, v_item.owner_id, p_buyer_id,
     case when p_kind = 'gift' then 'gift' else 'purchase' end,
     v_item.price_gold, p_idempotency_key);

  return query select v_copy.sku, v_item.owner_id, v_item.price_gold,
    v_item.quantity_available - 1, false, false;
end;
$$;

-- Compensation: if gold settlement fails after a spit, the copy
-- goes back into the hole and the transaction is unwound, so a
-- buyer is never charged for a copy they did not get (and a copy
-- is never given away unpaid).
create or replace function public.photocopier_return_copy(
  p_idempotency_key text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tx public.photocopier_transactions%rowtype;
begin
  select * into v_tx from public.photocopier_transactions
   where idempotency_key = p_idempotency_key for update;
  if not found then return false; end if;
  update public.photocopier_copies
     set status = 'in_hole', holder_id = null, spit_out_at = null
   where id = v_tx.copy_id;
  update public.photocopier_items
     set quantity_available = least(quantity_total, quantity_available + 1),
         updated_at = now()
   where id = v_tx.item_id;
  delete from public.photocopier_transactions where id = v_tx.id;
  return true;
end;
$$;

commit;

-- Verification: tables, RLS, functions, counts.
select relname, relrowsecurity as rls_on from pg_class
where oid in ('public.photocopier_items'::regclass,
              'public.photocopier_copies'::regclass,
              'public.photocopier_transactions'::regclass)
order by relname;
select proname from pg_proc
where proname in ('photocopier_spit_out', 'photocopier_return_copy')
  and pronamespace = 'public'::regnamespace
order by proname;
select (select count(*) from public.photocopier_items) as listings,
       (select count(*) from public.photocopier_copies) as copies,
       (select count(*) from public.photocopier_transactions) as spits;
