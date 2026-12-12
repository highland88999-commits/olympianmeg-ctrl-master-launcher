-- supabase/world-persistence-zombies.sql
-- Merlin green-lit Dec 11, 2026: persistence + Blade Runner zombies.
-- Foolproof/idempotent: safe to run twice; creates only missing objects,
-- adds only missing columns, replaces only this feature's policies/function.
-- No destructive table/column/data statements. Policy drops below are
-- immediately recreated with the same names so reruns converge.
--
-- Persistence itself rides the existing account_state.preferences.world_state
-- JSONB key through /api/ui-state (no new persistence table needed).
-- Zombies multiplayer trigger rides public.presence sector
-- 'blade-runner:zombies' (vehicle encodes the trigger; see
-- lib/blade-runner/zombies.js). Until this runs, presence no-ops and
-- zombies are single-player/local only — the client says so honestly.

create table if not exists public.presence (
  id uuid primary key,
  user_label text not null default 'Rider'
    check (char_length(user_label) <= 32),
  sector text not null,
  pos jsonb not null default '{"x":0,"y":0,"z":0}'::jsonb,
  vehicle text not null default 'wisp',
  color text not null default '#22d3ee'
    check (color ~ '^#[0-9a-fA-F]{6}$'),
  character_id text,
  updated_at timestamptz not null default now()
);

-- If an older presence table exists without later columns, add only what's missing.
alter table public.presence add column if not exists user_label text not null default 'Rider';
alter table public.presence add column if not exists sector text;
alter table public.presence add column if not exists pos jsonb not null default '{"x":0,"y":0,"z":0}'::jsonb;
alter table public.presence add column if not exists vehicle text not null default 'wisp';
alter table public.presence add column if not exists color text not null default '#22d3ee';
alter table public.presence add column if not exists character_id text;
alter table public.presence add column if not exists updated_at timestamptz not null default now();

create index if not exists presence_sector_fresh_idx
  on public.presence (sector, updated_at desc);

alter table public.presence enable row level security;

drop policy if exists "presence recent readable" on public.presence;
create policy "presence recent readable"
  on public.presence
  for select
  using (updated_at > now() - interval '30 seconds');

drop policy if exists "presence owner insert" on public.presence;
create policy "presence owner insert"
  on public.presence
  for insert
  with check (auth.uid() = id);

drop policy if exists "presence owner update" on public.presence;
create policy "presence owner update"
  on public.presence
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "presence owner delete" on public.presence;
create policy "presence owner delete"
  on public.presence
  for delete
  using (auth.uid() = id);

-- Guests: ephemeral rows only, readable for 30s, self-healing by purge.
drop policy if exists "presence guest insert" on public.presence;
create policy "presence guest insert"
  on public.presence
  for insert
  to anon
  with check (true);

drop policy if exists "presence guest update" on public.presence;
create policy "presence guest update"
  on public.presence
  for update
  to anon
  using (true)
  with check (true);

drop policy if exists "presence guest delete" on public.presence;
create policy "presence guest delete"
  on public.presence
  for delete
  to anon
  using (true);

create or replace function public.purge_stale_presence()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  delete from public.presence
  where updated_at < now() - interval '60 seconds';
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Verification (read-only; run after the above):
-- select to_regclass('public.presence') as presence_table;
-- select column_name from information_schema.columns
--  where table_schema='public' and table_name='presence' order by ordinal_position;
-- select policyname from pg_policies
--  where schemaname='public' and tablename='presence' order by policyname;
