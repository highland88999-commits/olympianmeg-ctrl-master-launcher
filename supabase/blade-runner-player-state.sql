-- supabase/blade-runner-player-state.sql — Blade Runner saved state.
--
-- GREEN-LIT Dec 7, 2026 ~02:55 (Merlin: "when you've written the sql,
-- I trust your judgement, so green light it"). Run verbatim, one paste,
-- in the Supabase SQL Editor, project pjslctbyigtapvblbjao — the
-- established route (browser task, signed in as olympiannexus@gmail.com).
-- Cost: $0 — two small tables, no new service, no new plan.
--
-- What it stores: where the user left last (city + position + heading)
-- and where they left their vehicles (the spinner's parked spot — the
-- "car memory"). One row per user for the player; one row per user per
-- vehicle. Nothing else. No tokens, no personal data beyond the user id
-- (which Supabase already holds).
--
-- What it enables: resume where you left off, on any device (Addition 1
-- of the interiors brief, Merlin Dec 7 ~01:33–01:36) — the client saves
-- throttled while open + on hide/unload with keepalive, and fetches on
-- reopen; newest updated_at wins. Signed out or table missing, the game
-- keeps the device-local copy only — nothing breaks.
--
-- Before this runs: /api/blade-runner/state answers 503 with a
-- plain-English message ("Player state is not set up yet..."), and
-- Blade Runner keeps the device-local copy only.
--
-- RLS: own rows only, all operations (auth.uid() = user_id). Writes go
-- through the API routes with the service-role key (direct upserts on
-- the keys below — no RPC function, unlike Mars 2's claims, which save
-- only through a SECURITY DEFINER function). Clients never touch these
-- tables except through the routes.
--
-- Idempotent: safe to run twice (create table if not exists; drop
-- policy if exists before create policy).

create table if not exists public.br_player_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  city text not null check (city in ('teal-city', 'gold-city', 'orange-city')),
  pos_x double precision not null default 0,
  pos_y double precision not null default 0,
  pos_z double precision not null default 0,
  heading double precision not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.br_vehicle_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  vehicle_id text not null,
  city text not null check (city in ('teal-city', 'gold-city', 'orange-city')),
  pos_x double precision not null,
  pos_y double precision not null,
  pos_z double precision not null,
  heading double precision not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, vehicle_id)
);

alter table public.br_player_state enable row level security;
alter table public.br_vehicle_state enable row level security;

drop policy if exists "own player state" on public.br_player_state;
create policy "own player state" on public.br_player_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own vehicle state" on public.br_vehicle_state;
create policy "own vehicle state" on public.br_vehicle_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Verification (run after, in the same editor):
--   select to_regclass('public.br_player_state'), to_regclass('public.br_vehicle_state');
--   select policyname, tablename from pg_policies where tablename in ('br_player_state', 'br_vehicle_state');
-- Expected: both tables exist, two policies ("own player state",
-- "own vehicle state"), 0 rows each on a fresh table.
