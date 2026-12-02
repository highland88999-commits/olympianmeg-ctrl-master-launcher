-- supabase/krampus-self-globes-claim.sql
-- STATUS: WRITTEN Dec 2 ~01:31 — NOT RUN YET. Merlin's green light
-- to RUN it given Dec 2 ~02:09 (his words: "If you need a green
-- light on sql, you have it if you wanna run it?"); the run goes
-- through the Supabase SQL Editor (project pjslctbyigtapvblbjao) by
-- the parent, same path as the first Krampus SQL. Do NOT run this
-- from the VM.
--
-- KRAMPUS GLOBE CLAIM (Dec 2, 2026) — a user taps an empty globe in a
-- hall and claims THAT globe for their photo. The live table
-- (public.krampus_self_globes, RUN Dec 2 ~00:45) ties a globe to a
-- user_id but records no slot — this migration adds the slot, so one
-- row = that globe belongs to that user:
--
--   * slot text — the empty globe claimed, e.g. 'empty-haters:5'
--     (hall + index: the globe's stable key in the world). NULL for
--     globes added the old way, through the ADD orb (no slot claimed).
--   * UNIQUE INDEX on (hall, slot) — two users cannot claim the same
--     empty globe. Postgres unique indexes skip NULL rows, so the
--     slot-less ADD-orb globes are untouched by it.
--   * CHECK on the slot format — empty-(friends|haters):<number>.
--   * user_id stays the PRIMARY KEY (one globe per user — the register
--     route still refuses a second globe with 409, and the unique
--     index is the backstop for two users racing for one slot: the
--     loser's insert fails with a unique violation and gets 409).
--
-- What it does NOT touch: no RLS/policy change (the 3 table policies
-- from the first SQL cover the new column — public read, owner insert,
-- owner delete); no bucket change; no existing rows (the table holds
-- 0 rows at write time — the world is not pushed yet).
--
-- The register route (app/api/krampus/self-globe/register/route.js)
-- accepts the slot, refuses a taken slot (409) and a slot outside the
-- hall's current empty window (400), and inserts it. The render shows
-- a claimed globe as that user's globe — in the hall where it was
-- claimed AND on that user's shelf (My Shelf, bottom of /profile).
--
-- Verify after the run (SQL Editor):
--   select column_name, data_type from information_schema.columns
--     where table_name = 'krampus_self_globes' and column_name = 'slot';
--       -- one row: slot | text
--   select indexname from pg_indexes
--     where tablename = 'krampus_self_globes'
--       and indexname = 'krampus_self_globes_hall_slot_key';
--       -- one row
--   select conname from pg_constraint
--     where conname = 'krampus_self_globes_slot_format';
--       -- one row

-- The slot: which empty globe this user claimed (NULL for ADD-orb globes).
alter table public.krampus_self_globes
  add column if not exists slot text;

-- One globe, one owner: the slot can be claimed by one user only.
create unique index if not exists krampus_self_globes_hall_slot_key
  on public.krampus_self_globes (hall, slot);

-- The slot is always an empty globe's key: empty-<hall>:<index>.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'krampus_self_globes_slot_format'
  ) then
    alter table public.krampus_self_globes
      add constraint krampus_self_globes_slot_format
      check (slot is null or slot ~ '^empty-(friends|haters):[0-9]+$');
  end if;
end $$;
