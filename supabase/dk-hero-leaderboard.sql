-- supabase/dk-hero-leaderboard.sql — Merlin order Dec 24 2026
-- ("Add a global leaderboard please" for /dk-hero).
--
-- Global top-10 board for DK Hero, ranked by score with level
-- reached breaking ties. Idempotent: running it again changes
-- nothing.
--
-- Access law: RLS on, no public policies. Direct access is
-- deny-all; every read and write flows through the DK Hero
-- leaderboard API route with the service client.

begin;

create table if not exists public.dk_hero_leaderboard (
  id uuid primary key default gen_random_uuid(),
  username text not null check (char_length(username) between 1 and 24),
  score integer not null check (score >= 0 and score <= 10000000),
  level integer not null default 1 check (level >= 1 and level <= 1000),
  created_at timestamptz not null default now()
);

alter table public.dk_hero_leaderboard enable row level security;

create index if not exists dk_hero_leaderboard_rank_idx
  on public.dk_hero_leaderboard (score desc, level desc, created_at asc);

commit;

-- Verification: table shape, RLS state, entry count.
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'dk_hero_leaderboard'
order by ordinal_position;
select relrowsecurity as rls_on from pg_class
where oid = 'public.dk_hero_leaderboard'::regclass;
select count(*) as scores_logged from public.dk_hero_leaderboard;
