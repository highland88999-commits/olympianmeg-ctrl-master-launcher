-- supabase/greeting-globes.sql — Greeting Globes data (Merlin, Dec 2, 2026).
--
-- STATUS: STAGED Dec 2, 2026 — NOT RUN. Running it needs Merlin's green
-- light, through the Supabase SQL Editor (project pjslctbyigtapvblbjao),
-- same path as the Krampus SQL. Do NOT run this from the VM.
--
-- What it does:
--   - public.greeting_globes: one row per purchased globe. The buyer
--     signs in to buy; the globe is $1.00 (price_cents = 100, flat in
--     every category — no grief premium, no upsell tiers). The friend
--     opens it FREE with just the share link (share_token) — no sign-in.
--   - The globe's customization rides on its own row (the Krampus
--     custom-columns shape): parchment note (blank by default — nothing
--     pre-filled), alignment, font, size, parchment background + optional
--     faint image, globe backdrop + optional image, 1 video (8 MB, 30 s,
--     720x720), 1 song (5 MB, 3 min, the buyer's own recording only),
--     plus the condolences controls (lightning_count 0–3, lightning
--     intensity) and the hosting choice (hosted flag + the category hall
--     it sits in, chosen at creation).
--   - public.greeting_globe_shelf: a link-only visitor who signs in/up
--     can add a shared globe to their shelf (received globes on the
--     shelf). One row per (user, globe).
--   - public.greeting_globe_reports: the Phase 5 report/takedown path
--     (a report flags a globe for review; nothing is auto-deleted).
--   - The 'greeting-globes' storage bucket (public): globe media
--     (video- / song- / image- / photo- under greeting-globes/<user_id>/).
--     Uploads NEVER go through a client policy: the API route mints a
--     service-role signed upload URL and the phone PUTs straight to
--     Storage. The service role bypasses storage RLS by design; clients
--     get read-only on the bucket.
--
-- What it does NOT touch: no Krampus tables, no Fortress tables, no
-- existing rows. The API routes fall back gracefully while this SQL has
-- not run (empty globe lists, 503 naming this file on writes).
--
-- Verify after running (SQL Editor):
--   select * from public.greeting_globes limit 1;              -- table exists
--   select * from public.greeting_globe_shelf limit 1;         -- table exists
--   select * from public.greeting_globe_reports limit 1;       -- table exists
--   select id, public from storage.buckets
--     where id = 'greeting-globes';                             -- bucket, public
--   select policyname from pg_policies
--     where tablename = 'greeting_globes';                      -- 3 table policies
--   select policyname from pg_policies
--     where tablename = 'objects' and policyname like 'greeting-globes%';
--                                                              -- 2 storage policies

create table if not exists public.greeting_globes (
  id uuid primary key default gen_random_uuid(),
  buyer_id text not null,
  recipient_name text not null default '',
  category text not null,
  variant smallint not null default 0 check (variant in (0, 1)),
  hosted boolean not null default false,
  hall text not null,
  note_text text,
  note_align text not null default 'center' check (note_align in ('left', 'center', 'right')),
  note_font text not null default 'krampus' check (note_font in ('krampus', 'handwritten', 'serif', 'sans')),
  note_size text not null default 'm' check (note_size in ('s', 'm', 'l')),
  note_bg text not null default 'cream',
  note_bg_image_path text,
  note_bg_image_url text,
  globe_bg text,
  globe_bg_image_path text,
  globe_bg_image_url text,
  photo_path text,
  photo_url text,
  video_path text,
  video_url text,
  song_path text,
  song_url text,
  lightning_count smallint not null default 0 check (lightning_count between 0 and 3),
  lightning_intensity text not null default 'soft' check (lightning_intensity in ('soft', 'strong', 'fierce')),
  price_cents integer not null default 100 check (price_cents = 100),
  stripe_session_id text,
  paid_at timestamptz,
  share_token text unique,
  reported boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists greeting_globes_buyer_idx
  on public.greeting_globes (buyer_id, created_at);
create index if not exists greeting_globes_hosted_idx
  on public.greeting_globes (hall, created_at)
  where hosted = true and paid_at is not null;
create index if not exists greeting_globes_share_idx
  on public.greeting_globes (share_token)
  where share_token is not null;

alter table public.greeting_globes enable row level security;

-- Anyone can read a PAID globe (it hangs in a public hall or opens from
-- a share link). Unpaid globes stay invisible to everyone but the buyer.
drop policy if exists "greeting_globes: public read paid" on public.greeting_globes;
create policy "greeting_globes: public read paid"
  on public.greeting_globes
  for select to public
  using (paid_at is not null);

-- The buyer reads their own globes, paid or not (their shelf, their drafts).
drop policy if exists "greeting_globes: owner read" on public.greeting_globes;
create policy "greeting_globes: owner read"
  on public.greeting_globes
  for select to authenticated
  using (buyer_id = auth.uid()::text);

-- Owners insert/update only their own rows. The $1.00 price is a column
-- check (price_cents = 100), not a client claim — the checkout route sets
-- it, and the webhook marks paid_at + issues the share token.
drop policy if exists "greeting_globes: owner write" on public.greeting_globes;
create policy "greeting_globes: owner write"
  on public.greeting_globes
  for all to authenticated
  using (buyer_id = auth.uid()::text)
  with check (buyer_id = auth.uid()::text);

-- The shelf-save: a signed-in visitor adds a shared globe to their shelf.
create table if not exists public.greeting_globe_shelf (
  user_id text not null,
  globe_id uuid not null references public.greeting_globes (id) on delete cascade,
  saved_at timestamptz not null default now(),
  primary key (user_id, globe_id)
);

create index if not exists greeting_globe_shelf_user_idx
  on public.greeting_globe_shelf (user_id, saved_at);

alter table public.greeting_globe_shelf enable row level security;

drop policy if exists "greeting_globe_shelf: owner all" on public.greeting_globe_shelf;
create policy "greeting_globe_shelf: owner all"
  on public.greeting_globe_shelf
  for all to authenticated
  using (user_id = auth.uid()::text)
  with check (user_id = auth.uid()::text);

-- The report/takedown path (Phase 5): anyone can file a report; only the
-- service role reads them (no select policy — the service role bypasses
-- RLS). A report never auto-deletes a globe; it flags it for review.
create table if not exists public.greeting_globe_reports (
  id uuid primary key default gen_random_uuid(),
  globe_id uuid not null references public.greeting_globes (id) on delete cascade,
  reporter_id text,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'removed')),
  created_at timestamptz not null default now()
);

create index if not exists greeting_globe_reports_globe_idx
  on public.greeting_globe_reports (globe_id, created_at);

alter table public.greeting_globe_reports enable row level security;

drop policy if exists "greeting_globe_reports: anyone may report" on public.greeting_globe_reports;
create policy "greeting_globe_reports: anyone may report"
  on public.greeting_globe_reports
  for insert to public
  with check (true);

-- The globe-media bucket: public, so a globe's video/song/photo loads
-- for anyone opening the share link.
insert into storage.buckets (id, name, public)
values ('greeting-globes', 'greeting-globes', true)
on conflict (id) do nothing;

-- Public read on the bucket's objects.
drop policy if exists "greeting-globes: public read" on storage.objects;
create policy "greeting-globes: public read"
  on storage.objects
  for select to public
  using (bucket_id = 'greeting-globes');

-- Intent made visible: no client ever writes to this bucket directly.
-- Uploads arrive only through service-role signed URLs (the API route);
-- a permissive policy with USING (false) grants no rows to anyone, and
-- the service role bypasses storage RLS entirely and is unaffected.
drop policy if exists "greeting-globes: no client writes" on storage.objects;
create policy "greeting-globes: no client writes"
  on storage.objects
  for insert to public
  with check (false);
drop policy if exists "greeting-globes: no client updates" on storage.objects;
create policy "greeting-globes: no client updates"
  on storage.objects
  for update to public
  using (false);
drop policy if exists "greeting-globes: no client deletes" on storage.objects;
create policy "greeting-globes: no client deletes"
  on storage.objects
  for delete to public
  using (false);
