-- supabase/sentinels-wall.sql — STAGED, NOT RUN. Needs Merlin's green light.
-- Server public wall + cross-user poacher dispatch for the Sentinels
-- final design. Until this runs, the wall/hunt/kill cam are honest
-- device-local + labelled simulation (lib/sentinels/hunt.js).
create table if not exists public.sentinel_wall (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('patrol','report','dispatch','kill-cam','fury','lake')),
  realm text,
  body text not null check (char_length(body) <= 500),
  simulated boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.sentinel_wall enable row level security;
-- Public wall: anyone may read. Writes: own rows only, never simulated
-- rows from clients (simulated seeds are service-role only).
drop policy if exists "sentinel wall public read" on public.sentinel_wall;
create policy "sentinel wall public read" on public.sentinel_wall
  for select using (true);
drop policy if exists "sentinel wall own write" on public.sentinel_wall;
create policy "sentinel wall own write" on public.sentinel_wall
  for insert with check (auth.uid() = user_id and simulated = false);
create index if not exists sentinel_wall_created_idx
  on public.sentinel_wall (created_at desc);
