-- supabase/blade-runner-player-state.sql — Blade Runner location
-- memory / state persistence (Merlin Dec 27 2026: "Use supabase
-- for location memory inside of /blade-runner ... state
-- persistence pretty please").
-- DO NOT RUN without Merlin's green light (SQL gate). Parent runs
-- this in the Supabase browser; until then Blade Runner keeps the
-- device-local copy only and the picker says so honestly.
-- The client + API route (app/api/blade-runner/state) have been
-- wired to these two tables since the entry/loading brief, but
-- the tables themselves were never defined, so every server save
-- answered 503 and only localStorage remembered the spot. This
-- file is the missing half.
-- Per-user: every row is owned by one auth user, RLS keeps it
-- theirs alone. br_player_state = where the player left last
-- (city + position + heading + the building they were inside, if
-- any — resume lands at that building's street door). 
-- br_vehicle_state = where they left their spinner (car memory).

create table if not exists public.br_player_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  city text not null check (city in ('teal-city', 'gold-city', 'orange-city')),
  pos_x double precision not null,
  pos_y double precision not null default 0,
  pos_z double precision not null,
  heading double precision not null default 0,
  building_id text check (building_id is null or char_length(building_id) between 1 and 80),
  mode text not null default 'walk'
    check (mode in ('walk', 'train', 'fly', 'orb')),
  updated_at timestamptz not null default now()
);

-- Idempotent widening if an earlier partial table exists.
alter table public.br_player_state
  add column if not exists pos_y double precision not null default 0;
alter table public.br_player_state
  add column if not exists building_id text;
alter table public.br_player_state
  add column if not exists mode text not null default 'walk';

create table if not exists public.br_vehicle_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  vehicle_id text not null check (vehicle_id in ('spinner')),
  city text not null check (city in ('teal-city', 'gold-city', 'orange-city')),
  pos_x double precision not null,
  pos_y double precision not null default 0,
  pos_z double precision not null,
  heading double precision not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, vehicle_id)
);

alter table public.br_vehicle_state
  add column if not exists pos_y double precision not null default 0;

alter table public.br_player_state enable row level security;
alter table public.br_vehicle_state enable row level security;

drop policy if exists "own br player state read" on public.br_player_state;
create policy "own br player state read" on public.br_player_state
  for select using (auth.uid() = user_id);
drop policy if exists "own br player state write" on public.br_player_state;
create policy "own br player state write" on public.br_player_state
  for insert with check (auth.uid() = user_id);
drop policy if exists "own br player state update" on public.br_player_state;
create policy "own br player state update" on public.br_player_state
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "own br player state delete" on public.br_player_state;
create policy "own br player state delete" on public.br_player_state
  for delete using (auth.uid() = user_id);

drop policy if exists "own br vehicle state read" on public.br_vehicle_state;
create policy "own br vehicle state read" on public.br_vehicle_state
  for select using (auth.uid() = user_id);
drop policy if exists "own br vehicle state write" on public.br_vehicle_state;
create policy "own br vehicle state write" on public.br_vehicle_state
  for insert with check (auth.uid() = user_id);
drop policy if exists "own br vehicle state update" on public.br_vehicle_state;
create policy "own br vehicle state update" on public.br_vehicle_state
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "own br vehicle state delete" on public.br_vehicle_state;
create policy "own br vehicle state delete" on public.br_vehicle_state
  for delete using (auth.uid() = user_id);
