-- supabase/jupiter1-mine-claims.sql — Jupiter 1 helium offline-mining claims.
--
-- STAGED Dec 8, 2026 — NOT RUN. Needs Merlin's green light before
-- it runs in the Supabase SQL Editor (Project Settings → SQL Editor,
-- project pjslctbyigtapvblbjao), the same way mars2-mine-claims.sql
-- was staged. Cost: $0 — one small table, no new service, no
-- new plan.
--
-- What it stores: one row per user per helium mine — the mines a
-- user has claimed (keyed by plot id, the stable mine key:
-- building ids are device-local counters and are NOT stable
-- across devices), the mine's tier + crew, the unbanked helium it
-- holds, and the last-seen timestamp it was last known ticking
-- at. Nothing else. No tokens, no personal data beyond the user
-- id (which Supabase already holds). Balances stay device-local
-- in the backpack — this table never holds helium the user owns,
-- only what sits unbanked in their mines.
--
-- What it enables: offline mining per user (Merlin, Dec 6, 2026) —
-- a helium mine keeps working while its owner is away, at 1/8th
-- live speed, never past its tier cap. The credit runs in the
-- client on reopen (lib/economy/offline-mining.js); this table is
-- the cross-device anchor — claim on one device, accrue on
-- another — and the anti-double-credit record (the newest
-- last-seen wins, the same span never pays twice).
--
-- Honest limit: the server stores what the client reports — there
-- is no replay validation here (unlike Liquid Gold mining).
-- Jupiter 1 mining is trust-based and device-local, the same as
-- Mars 2; this round keeps that honesty and does not claim server
-- validation it does not have.
--
-- Before this runs: the /api/jupiter1/mines routes answer 503 with
-- a plain-English message, and Jupiter 1 keeps offline mining
-- from the device-local copy only — the game still loads, nothing
-- breaks.
--
-- RLS: authenticated users may READ their own rows. Nobody writes
-- through RLS — no INSERT/UPDATE/DELETE policies, so saves happen
-- only through the SECURITY DEFINER function below, called by the
-- API routes with the service-role key. Clients never touch this
-- table except through those routes.

create table if not exists public.jupiter1_mine_claims (
  user_id uuid not null references auth.users (id) on delete cascade,
  plot_id text not null check (plot_id ~ '^helium-[a-z0-9-]+-[0-9]+$'),
  tier smallint not null default 1 check (tier between 1 and 3),
  crew smallint not null default 0 check (crew >= 0),
  accrued double precision not null default 0 check (accrued >= 0),
  last_seen_ms bigint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, plot_id)
);

alter table public.jupiter1_mine_claims enable row level security;

-- Read your own helium mine claims.
create policy "own helium mine claims readable"
  on public.jupiter1_mine_claims for select
  to authenticated
  using (user_id = auth.uid());

-- No INSERT / UPDATE / DELETE policies: nobody writes through RLS.
-- Saves run only inside save_jupiter1_mine_claims below (SECURITY
-- DEFINER, called by the API routes with the service-role key).

-- Save (upsert) one user's helium mine claims, atomically. One row
-- per mine; a later save overwrites the earlier one for the same
-- plot, so the newest last-seen always wins. A malformed row is
-- skipped, never stored — the table CHECKs plus the exception
-- block below are the backstop behind the route's own shape check,
-- so a bad row can never poison the table or fail the whole save.
-- Returns how many claims were stored.
create or replace function public.save_jupiter1_mine_claims(p_user_id uuid, p_claims jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_claim jsonb;
begin
  if p_user_id is null then return 0; end if;
  if p_claims is null or jsonb_typeof(p_claims) <> 'array' then return 0; end if;
  for v_claim in select * from jsonb_array_elements(p_claims)
  loop
    begin
      insert into public.jupiter1_mine_claims
        (user_id, plot_id, tier, crew, accrued, last_seen_ms, updated_at)
      values
        (p_user_id, v_claim ->> 'plotId', (v_claim ->> 'tier')::int,
         (v_claim ->> 'crew')::int, (v_claim ->> 'accrued')::float8,
         (v_claim ->> 'lastSeenMs')::bigint, now())
      on conflict (user_id, plot_id) do update set
        tier = excluded.tier,
        crew = excluded.crew,
        accrued = excluded.accrued,
        last_seen_ms = excluded.last_seen_ms,
        updated_at = now();
      v_count := v_count + 1;
    exception when others then
      -- Malformed row (bad shape, bad cast, CHECK failure): skipped,
      -- never stored, and the rest of the save still lands.
      null;
    end;
  end loop;
  return v_count;
end;
$$;
