-- supabase/solar-systems.sql — Solar Suite Round 3 server storage.
--
-- GREEN-LIT Dec 13, 2026 ~02:06 CST (Merlin: "Continue" on Round 3,
-- after being told Round 3 needs his SQL green light; treated as
-- green light for this migration specifically).
-- Run verbatim, one paste, in the Supabase SQL Editor, project
-- pjslctbyigtapvblbjao. Cost: $0 — one small table, no new service.
--
-- What it stores: one row per user-created solar system — its id
-- (sys-<x,y,z>), its owner, its coordinates, and the whole system
-- definition (stars, rings, planets, base interior, pricing record)
-- as JSON. Nothing else. No tokens, no personal data beyond the
-- owner id Supabase already holds.
--
-- What it enables: systems live on the server, so share links
-- (/systems/<id>?at=<x,y,z>) resolve for anyone on any device,
-- visiting works, and the warp prompt's nearest-free-space search
-- reads the real registry. The device keeps a copy as a cache;
-- bookmarks stay device-local.
--
-- Before this runs: /api/solar-systems answers 503 with a
-- plain-English pending message, and the suite keeps working
-- exactly as Rounds 1-2 (device-local only). No fake success.
--
-- RLS: anyone may READ (visiting needs it); only the owner may
-- write (auth.uid() = owner_id). Writes go through the API route
-- with the service-role key, which re-checks ownership server-side
-- in the same request. Clients never touch this table directly.
--
-- FOOLPROOF (Merlin Dec 10 rule): idempotent, safe to run twice.
-- create table/index if not exists; drop policy if exists before
-- create policy. No destructive statements, no data-loss path:
-- nothing is dropped, deleted, truncated, or altered in a way that
-- can lose rows. Running it again after systems exist changes
-- nothing.
--
-- Verification selects are at the bottom, commented out — run them
-- after the paste to confirm the landing.

create table if not exists public.solar_systems (
  id text primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  coord_x double precision not null,
  coord_y double precision not null,
  coord_z double precision not null,
  boundary_radius double precision not null default 0,
  definition jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists solar_systems_owner_idx
  on public.solar_systems (owner_id);

create index if not exists solar_systems_updated_idx
  on public.solar_systems (updated_at desc);

alter table public.solar_systems enable row level security;

drop policy if exists solar_systems_read_anyone on public.solar_systems;
create policy solar_systems_read_anyone
  on public.solar_systems for select
  using (true);

drop policy if exists solar_systems_insert_own on public.solar_systems;
create policy solar_systems_insert_own
  on public.solar_systems for insert
  with check (auth.uid() = owner_id);

drop policy if exists solar_systems_update_own on public.solar_systems;
create policy solar_systems_update_own
  on public.solar_systems for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists solar_systems_delete_own on public.solar_systems;
create policy solar_systems_delete_own
  on public.solar_systems for delete
  using (auth.uid() = owner_id);

-- Verification (run after, expect: table present, RLS on, 4 policies):
-- select count(*) as systems from public.solar_systems;
-- select relrowsecurity from pg_class where relname = 'solar_systems';
-- select policyname, cmd from pg_policies
--   where tablename = 'solar_systems' order by policyname;
