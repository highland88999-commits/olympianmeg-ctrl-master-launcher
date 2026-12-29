-- ============================================================================
-- MEDUSA STATUES PERSIST — RAN Dec 28, 2026.
-- Written Dec 28, 2026; run the same day on Merlin's green
-- light and verified (nullable victim, creature_kind,
-- heading, crumbled_at/crumbled_by, RLS public-read, standing
-- index, creature-kind constraint). Kept as the record;
-- idempotent if ever re-run.
--
-- Merlin, Dec 28: statues happen but aren't persistent; they
-- should be. Only any player attacking one and making a
-- direct hit makes it crumble into pieces, stay on the
-- ground 3 seconds, then the pieces disappear.
--
-- What exists: supabase/medusa.sql (RAN Nov 15) —
-- medusa_statues with victim_user_id NOT NULL, so only
-- account victims (Hades head/gaze) could ever stand. An NPC
-- (Skyscraper Demogorgon) has no account and no row.
--
-- This migration, minimal and idempotent:
--   · victim_user_id becomes nullable (creature victims).
--   · creature_kind names the NPC model ('demogorgon', ...);
--     null for the existing player/shade rows.
--   · heading keeps the statue facing where it fell.
--   · crumbled_at / crumbled_by record the direct-hit
--     crumble instead of deleting the row, so a crumbled
--     statue stays gone across sessions and the record of
--     who crumbled it survives. (The Hades bow crumble keeps
--     its own delete+reward path, untouched.)
--   · RLS preserved: public read, service-role writes only —
--     no insert/update/delete policy for anon/authenticated.
-- Safe to re-run: every step is if-not-exists / idempotent.
-- ============================================================================

alter table public.medusa_statues
  alter column victim_user_id drop not null;

alter table public.medusa_statues
  add column if not exists creature_kind text,
  add column if not exists heading double precision,
  add column if not exists crumbled_at timestamptz,
  add column if not exists crumbled_by uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'medusa_statues_creature_kind_shape'
      and conrelid = 'public.medusa_statues'::regclass
  ) then
    alter table public.medusa_statues
      add constraint medusa_statues_creature_kind_shape
      check (creature_kind is null
        or creature_kind ~ '^[a-z0-9][a-z0-9-]{0,39}$');
  end if;
end $$;

-- Standing statues per realm, newest first — the load query.
create index if not exists medusa_statues_realm_standing_idx
  on public.medusa_statues (realm, created_at desc)
  where crumbled_at is null;

-- RLS preserved exactly as medusa.sql left it: statues are
-- public monuments, everyone reads; only the service role
-- (the /api/medusa/* routes) writes.
alter table public.medusa_statues enable row level security;

drop policy if exists "medusa_statues public read" on public.medusa_statues;
create policy "medusa_statues public read"
  on public.medusa_statues
  for select
  using (true);

comment on column public.medusa_statues.creature_kind is
  'NPC model kind for creature statues (null = account victim). Dec 28 2026.';
comment on column public.medusa_statues.crumbled_at is
  'When a player direct hit crumbled the statue; null = still standing. Pieces show 3 s client-side, then gone. Dec 28 2026.';
