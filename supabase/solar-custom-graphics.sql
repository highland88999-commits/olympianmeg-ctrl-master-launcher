-- supabase/solar-custom-graphics.sql — Solar Suite Round 7
-- custom graphics (plan §6 moderation guard, §13 Round 7).
--
-- NOT GREEN-LIT YET (Dec 13, 2026): this migration is written
-- and waiting for Merlin's word. It has NOT been run. To make
-- it live: Supabase dashboard -> project pjslctbyigtapvblbjao
-- -> SQL Editor -> paste this file verbatim -> Run. Then run
-- the commented verification selects at the bottom. Cost: $0 —
-- two small tables and one private bucket, no new service.
--
-- What it stores: one row per user-supplied graphic (owner,
-- name, declared type, size, private storage path, status:
-- uploading / ready / hidden / removed) and one row per report
-- against a graphic. The picture itself lives in the PRIVATE
-- 'solar-custom-graphics' bucket under <owner_id>/<id>.<ext>.
--
-- The guard (plan §6): JPEG/PNG/WebP only, 8 MB cap (bucket
-- file_size_limit + allowed_mime_types as a second belt; the
-- API confirm step verifies the actual magic bytes server-side
-- before a graphic becomes 'ready'), private by default (the
-- bucket is not public, there is no public list, a graphic is
-- served only as a short-lived signed URL to someone holding
-- its id from visiting the owner's system, and only while
-- 'ready'), report hides at once (takedown first), house
-- review restores or removes.
--
-- Before this runs: /api/solar-custom-graphics answers 503
-- with a plain-English pending message and the texture picker
-- says so plainly. Catalog wraps work as always. No fake
-- success anywhere.
--
-- RLS: clients never touch these tables directly — every read
-- and write goes through the API route with the service-role
-- key, which re-checks ownership server-side in the same
-- request. The policies below are the belt behind that: the
-- owner may read their own graphic rows; nobody else may read
-- anything; reports have no client policies at all.
--
-- FOOLPROOF (Merlin Dec 10 rule): idempotent, safe to run
-- twice. create table/index if not exists; drop policy if
-- exists before create policy; bucket insert on conflict do
-- nothing. No destructive statements, no data-loss path:
-- nothing is dropped, deleted, truncated, or altered in a way
-- that can lose rows or pictures. Running it again after
-- graphics exist changes nothing.
--
-- Verification selects are at the bottom, commented out — run
-- them after the paste to confirm the landing.

create table if not exists public.solar_custom_graphics (
  id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null default 'Your graphic',
  content_type text not null
    check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 8388608),
  storage_path text not null,
  status text not null default 'uploading'
    check (status in ('uploading', 'ready', 'hidden', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists solar_custom_graphics_owner_idx
  on public.solar_custom_graphics (owner_id, created_at desc);
create index if not exists solar_custom_graphics_status_idx
  on public.solar_custom_graphics (status);

alter table public.solar_custom_graphics enable row level security;

drop policy if exists solar_custom_graphics_read_own on public.solar_custom_graphics;
create policy solar_custom_graphics_read_own
  on public.solar_custom_graphics for select
  using (auth.uid() = owner_id);

-- No insert/update/delete policies: writes go through the API
-- route with the service-role key only.

create table if not exists public.solar_custom_graphic_reports (
  id uuid primary key default gen_random_uuid(),
  graphic_id uuid not null
    references public.solar_custom_graphics (id) on delete cascade,
  reporter_id uuid,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists solar_custom_graphic_reports_graphic_idx
  on public.solar_custom_graphic_reports (graphic_id, created_at desc);

alter table public.solar_custom_graphic_reports enable row level security;

-- No client policies on reports at all: the API route (service
-- role) records them and hides the graphic in the same request.

-- The picture bucket: PRIVATE. Uploads go through a signed URL
-- minted by the API route; reads go through a short-lived
-- signed URL minted only while the graphic is 'ready'. The
-- 8 MB limit and mime list are enforced by storage itself as a
-- second belt behind the API's magic-byte check.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'solar-custom-graphics',
  'solar-custom-graphics',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Verification (run after, expect: both tables present, RLS on,
-- 1 policy on solar_custom_graphics, 0 on reports, bucket
-- private with the 8 MB limit):
-- select count(*) as graphics from public.solar_custom_graphics;
-- select count(*) as reports from public.solar_custom_graphic_reports;
-- select relname, relrowsecurity from pg_class
--   where relname in ('solar_custom_graphics', 'solar_custom_graphic_reports');
-- select tablename, policyname, cmd from pg_policies
--   where tablename like 'solar_custom_graphic%' order by tablename, policyname;
-- select id, public, file_size_limit, allowed_mime_types
--   from storage.buckets where id = 'solar-custom-graphics';
