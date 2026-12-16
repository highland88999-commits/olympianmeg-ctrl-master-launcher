-- supabase/agora-follows.sql  —  STAGED, NOT RUN.
-- AGORA follow graph: who follows whom in the town square.
-- Run this in the Supabase SQL editor (Merlin's green light first — SQL gate).
-- Until it runs, the app detects the missing table and shows follow
-- controls as an honest "coming soon" — no fake follows, no fake counts.
--
-- Identity: follower_id / following_id are auth.users.id, the same sign-in
-- agora_profiles / agora_posts already use. One login, no new auth system.
-- Idempotent: safe to re-run.

create table if not exists public.agora_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  following_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint agora_follows_no_self check (follower_id <> following_id)
);

create index if not exists agora_follows_following_idx
  on public.agora_follows (following_id, created_at desc);
create index if not exists agora_follows_follower_idx
  on public.agora_follows (follower_id, created_at desc);

alter table public.agora_follows enable row level security;

-- Follower/following counts are public, like post like counts.
drop policy if exists "agora_follows public read" on public.agora_follows;
create policy "agora_follows public read"
  on public.agora_follows for select using (true);

-- You can only create a follow FROM yourself…
drop policy if exists "agora_follows owner create" on public.agora_follows;
create policy "agora_follows owner create"
  on public.agora_follows for insert
  with check (auth.uid() = follower_id);

-- …and only remove your own follows. Nobody can unfollow on your behalf,
-- and nobody can forge followers for themselves.
drop policy if exists "agora_follows owner delete" on public.agora_follows;
create policy "agora_follows owner delete"
  on public.agora_follows for delete
  using (auth.uid() = follower_id);
