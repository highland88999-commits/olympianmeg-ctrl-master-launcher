-- supabase/friends-presence.sql — friend presence heartbeat (Dec 16).
-- STAGED: run in Supabase SQL editor ONLY after Merlin green light.
-- Idempotent, safe twice. Until run: friends show offline honestly.
create table if not exists public.user_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen timestamptz not null default now(),
  realm text,
  check (realm is null or char_length(realm) <= 60)
);
create index if not exists user_presence_last_seen_idx on public.user_presence (last_seen desc);
alter table public.user_presence enable row level security;
drop policy if exists "presence own write" on public.user_presence;
create policy "presence own write" on public.user_presence
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- No public read policy: presence is served only to accepted friends
-- through /api/friends (service role), never world-readable.
