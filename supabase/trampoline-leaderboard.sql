-- supabase/trampoline-leaderboard.sql — Trampoline global leaderboard.
-- STAGED Dec 16 2026: run ONLY on Merlin's green light (SQL gate).
-- Idempotent, safe twice. Until run: /api/trampoline/leaderboard
-- answers 503 offline and the page shows its on-device board
-- honestly labelled — global scores are never faked.
create table if not exists public.trampoline_leaderboard (
  id         uuid        primary key default gen_random_uuid(),
  username   text        not null check (char_length(username) between 1 and 24),
  score      integer     not null check (score >= 0 and score <= 10000),
  peak       integer     not null default 0 check (peak >= 0 and peak <= 265),
  stars      integer     not null default 0 check (stars >= 0 and stars <= 80),
  bounces    integer     not null default 0 check (bounces >= 0 and bounces <= 3000),
  created_at timestamptz not null default now()
);
create index if not exists trampoline_leaderboard_score_idx
  on public.trampoline_leaderboard (score desc, created_at asc);
alter table public.trampoline_leaderboard enable row level security;
drop policy if exists trampoline_leaderboard_public_read on public.trampoline_leaderboard;
create policy trampoline_leaderboard_public_read
  on public.trampoline_leaderboard for select using (true);
-- Writes go through the API route (service role) after validation;
-- no public insert policy.
