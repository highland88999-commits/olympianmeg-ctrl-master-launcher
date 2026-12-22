-- supabase/atlantis-roll-pods.sql — STAGED, NOT RUN.
-- Atlantis roll pods (Merlin, Dec 22 2026): one assigned gyro
-- pod per registered user; pods appear in the rim racks as
-- users register. Clicking ROLL writes one shared roll event;
-- every client on Atlantis polls it and musters to its own pod
-- on the same timeline (lib/atlantis/city.js ROLL_PHASES).
--
-- Run in the Supabase SQL editor on Merlin's word (SQL gate).
-- Until it runs, /api/atlantis/* answers an honest 503 and the
-- scene runs a clearly-labelled LOCAL roll simulation with one
-- unregistered pod — no fake registrations, no fake counts.
-- Identity: auth.users.id, the same sign-in as everywhere else.
-- Idempotent: safe to re-run.

create table if not exists public.atlantis_pods (
  user_id uuid primary key references auth.users(id) on delete cascade,
  -- Server-assigned pod slot, one per user, never reused while
  -- the row lives. Pod index in the scene = slot - 1.
  slot bigint generated always as identity unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists atlantis_pods_seen_idx
  on public.atlantis_pods (last_seen_at desc);

create table if not exists public.atlantis_roll_events (
  id uuid primary key default gen_random_uuid(),
  started_by uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now()
);

create index if not exists atlantis_roll_events_started_idx
  on public.atlantis_roll_events (started_at desc);

alter table public.atlantis_pods enable row level security;
alter table public.atlantis_roll_events enable row level security;

-- Pods: you can see, claim and heartbeat ONLY your own pod.
-- The server route (service role) reads the total count and
-- presence; other users' ids/slots are never exposed to clients.
drop policy if exists "atlantis_pods own read" on public.atlantis_pods;
create policy "atlantis_pods own read"
  on public.atlantis_pods for select
  using (auth.uid() = user_id);

drop policy if exists "atlantis_pods own claim" on public.atlantis_pods;
create policy "atlantis_pods own claim"
  on public.atlantis_pods for insert
  with check (auth.uid() = user_id);

drop policy if exists "atlantis_pods own heartbeat" on public.atlantis_pods;
create policy "atlantis_pods own heartbeat"
  on public.atlantis_pods for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Roll events: any signed-in user can see the shared event
-- (that is how everyone musters together) and start one in
-- their own name. Nobody can edit or delete an event.
drop policy if exists "atlantis_roll_events signed-in read" on public.atlantis_roll_events;
create policy "atlantis_roll_events signed-in read"
  on public.atlantis_roll_events for select
  using (auth.uid() is not null);

drop policy if exists "atlantis_roll_events own start" on public.atlantis_roll_events;
create policy "atlantis_roll_events own start"
  on public.atlantis_roll_events for insert
  with check (auth.uid() = started_by);
