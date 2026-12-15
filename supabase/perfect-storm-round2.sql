-- ============================================================================
-- Perfect Storm round 2 (Merlin green light, Dec 14 2026 21:51 CST:
-- "If this needs sql, write it, run it and push it when you're ready")
--
-- Idempotent, safe to run twice, nothing destructive:
--   1. public.presence — multiplayer presence (sector 'perfect-storm'
--      plus every other realm already using lib/presence.js). The
--      draft in supabase/presence.sql was never confirmed run; this
--      creates it only if missing and (re)creates its policies.
--   2. public.perfect_storm_town — one-row town totals: fish
--      delivered to the town by all sailors, deliveries count.
--      Public read; writes only through the capped RPC below.
--   3. public.perfect_storm_deliver_fish(amount) — increments the
--      town total, amount clamped 0..200, returns the new total.
-- ============================================================================

create table if not exists public.presence (
  id uuid primary key,
  user_label text not null default 'Rider'
    check (char_length(user_label) <= 32),
  sector text not null,
  pos jsonb not null default '{"x":0,"y":0,"z":0}'::jsonb,
  vehicle text not null default 'wisp',
  color text not null default '#22d3ee'
    check (color ~ '^#[0-9a-fA-F]{6}$'),
  character_id text
    check (character_id is null or character_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  updated_at timestamptz not null default now()
);

create index if not exists presence_sector_fresh_idx
  on public.presence (sector, updated_at desc);

alter table public.presence enable row level security;

-- Policy names match supabase/presence.sql so re-running either file
-- replaces rather than duplicates. Guests: ephemeral self-service;
-- signed-in: strictly their own row (id = auth.uid()).
drop policy if exists "presence recent readable" on public.presence;
create policy "presence recent readable" on public.presence
  for select using (updated_at > now() - interval '30 seconds');

drop policy if exists "presence owner insert" on public.presence;
create policy "presence owner insert" on public.presence
  for insert with check (auth.uid() = id);

drop policy if exists "presence owner update" on public.presence;
create policy "presence owner update" on public.presence
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "presence owner delete" on public.presence;
create policy "presence owner delete" on public.presence
  for delete using (auth.uid() = id);

drop policy if exists "presence guest insert" on public.presence;
create policy "presence guest insert" on public.presence
  for insert to anon with check (true);

drop policy if exists "presence guest update" on public.presence;
create policy "presence guest update" on public.presence
  for update to anon using (true) with check (true);

drop policy if exists "presence guest delete" on public.presence;
create policy "presence guest delete" on public.presence
  for delete to anon using (true);

create table if not exists public.perfect_storm_town (
  id int primary key check (id = 1),
  fish_delivered_total bigint not null default 0,
  deliveries bigint not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.perfect_storm_town (id) values (1)
on conflict (id) do nothing;

alter table public.perfect_storm_town enable row level security;

drop policy if exists perfect_storm_town_read on public.perfect_storm_town;
create policy perfect_storm_town_read on public.perfect_storm_town
  for select using (true);

create or replace function public.perfect_storm_deliver_fish(amount int)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  capped int := greatest(0, least(200, coalesce(amount, 0)));
  total bigint;
begin
  update public.perfect_storm_town
     set fish_delivered_total = fish_delivered_total + capped,
         deliveries = deliveries + (case when capped > 0 then 1 else 0 end),
         updated_at = now()
   where id = 1
   returning fish_delivered_total into total;
  return coalesce(total, 0);
end;
$$;

revoke all on function public.perfect_storm_deliver_fish(int) from public;
grant execute on function public.perfect_storm_deliver_fish(int) to anon, authenticated;

-- Verification (run after, expect: presence table, town row id=1):
--   select * from public.perfect_storm_town;
--   select count(*) from public.presence where sector = 'perfect-storm';
