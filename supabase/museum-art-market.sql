-- supabase/museum-art-market.sql — Museum art market (Merlin, Dec 26 2026:
-- page 2 users upload art and earn the portion of the $1-per-10 download
-- dollar relative to how many of the 10 are theirs; page 3 non-AI art,
-- artist picks the price, Olympus 3% / artist 97%, no $1.00 fee, no
-- minimum, every piece gets a share link).
--
-- STAGED, NOT RUN. Needs Merlin's SQL green light, then dashboard SQL
-- Editor + verify (same pattern as the photocopier library). Until it
-- runs, the art API answers honest offline and the museum pages say the
-- market is not connected yet — nothing is faked.
--
-- Model: museum_art_pieces is one uploaded piece on one wing
-- ('credits' = page 2, 'nonai' = page 3). The file itself lives in the
-- private museum-art storage bucket under museum-art/<owner_id>/… and
-- is only ever served through short-lived signed URLs after a credit
-- is spent or a sale settles. museum_art_sales is the append-only
-- ledger: one row per credit download (artist share = 10 cents, their
-- 1/10 of the dollar) and per page-3 sale (artist 97%, Olympus 3%,
-- platform fee 0). Idempotency keys make retries and webhook
-- redelivery safe — nobody is paid twice, nobody pays twice.
--
-- Access law: RLS on, no public policies. Direct access deny-all;
-- every read/write flows through the museum art API routes with the
-- service client, which enforces owner/buyer rules. The storage bucket
-- is private with no public policies for the same reason; previews are
-- served through signed URLs minted by the API.

begin;

create table if not exists public.museum_art_pieces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  wing text not null check (wing in ('credits', 'nonai')),
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  storage_path text not null,
  content_type text not null
    check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  -- Page 3 only: the artist's own price. No minimum — 0 is free.
  price_cents integer check (price_cents is null or price_cents >= 0),
  non_ai_attested boolean not null default false,
  downloads integer not null default 0 check (downloads >= 0),
  created_at timestamptz not null default now(),
  check ((wing = 'nonai') = (price_cents is not null)),
  check (wing <> 'nonai' or non_ai_attested)
);

create table if not exists public.museum_art_sales (
  id uuid primary key default gen_random_uuid(),
  piece_id uuid not null references public.museum_art_pieces (id),
  seller_id uuid not null,
  buyer_id uuid not null,
  kind text not null check (kind in ('credit_download', 'nonai_sale', 'nonai_free')),
  gross_cents integer not null default 0 check (gross_cents >= 0),
  artist_cents integer not null default 0 check (artist_cents >= 0),
  olympus_cents integer not null default 0 check (olympus_cents >= 0),
  platform_fee_cents integer not null default 0 check (platform_fee_cents = 0),
  stripe_session_id text,
  idempotency_key text not null unique,
  created_at timestamptz not null default now()
);

alter table public.museum_art_pieces enable row level security;
alter table public.museum_art_sales enable row level security;

create index if not exists museum_art_pieces_wing_idx
  on public.museum_art_pieces (wing, created_at desc);
create index if not exists museum_art_pieces_owner_idx
  on public.museum_art_pieces (owner_id, created_at desc);
create index if not exists museum_art_sales_seller_idx
  on public.museum_art_sales (seller_id, created_at desc);
create index if not exists museum_art_sales_piece_idx
  on public.museum_art_sales (piece_id, created_at desc);

-- Private bucket for the art files. No public policies: the API mints
-- signed upload/download URLs with the service client only.
insert into storage.buckets (id, name, public)
values ('museum-art', 'museum-art', false)
on conflict (id) do nothing;

commit;

-- Verification: tables, RLS, bucket, counts.
select relname, relrowsecurity as rls_on from pg_class
where oid in ('public.museum_art_pieces'::regclass,
              'public.museum_art_sales'::regclass)
order by relname;
select id, public from storage.buckets where id = 'museum-art';
select (select count(*) from public.museum_art_pieces) as pieces,
       (select count(*) from public.museum_art_sales) as sales;
