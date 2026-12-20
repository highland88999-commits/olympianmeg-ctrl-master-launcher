-- supabase/account-sync.sql — ACCOUNT SYNC: one JSON bundle per user
-- per app (notepad, calendar, business-services, education, housing,
-- job-board), served by /api/account-sync.
--
-- Merlin green-lit Dec 20: run via the Supabase dashboard SQL editor.
-- Idempotent — safe to run more than once.
--
-- Until this runs, /api/account-sync answers
-- 503 { ok: false, setupRequired: true } and every page keeps its
-- device copy only — nothing is ever fake-saved or claimed synced.
--
-- Privacy design
--   - RLS on user_sync_state, owner-only: a signed-in user can only
--     ever read, insert, update, or delete their own rows
--     (auth.uid() = user_id). The API additionally scopes every query
--     with an explicit user_id filter and an app_key allowlist
--     (defence in depth — the service client bypasses RLS, the
--     scoping does not).
--   - data is capped at 512KB of JSON by the API before it lands here.

create table if not exists public.user_sync_state (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  app_key    text        not null,
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, app_key)
);

comment on table public.user_sync_state is
  'ACCOUNT SYNC bundles: one jsonb bundle per user per app_key (notepad/calendar/business-services/education/housing/job-board). Owner-only via RLS plus explicit user_id scoping and an app_key allowlist in /api/account-sync.';

create index if not exists user_sync_state_user_idx
  on public.user_sync_state (user_id);

alter table public.user_sync_state enable row level security;

-- Owner-only policies: you can read/write your own bundles, nothing else.
drop policy if exists "user_sync_state: owner can read" on public.user_sync_state;
create policy "user_sync_state: owner can read"
  on public.user_sync_state for select
  using (auth.uid() = user_id);

drop policy if exists "user_sync_state: owner can insert" on public.user_sync_state;
create policy "user_sync_state: owner can insert"
  on public.user_sync_state for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_sync_state: owner can update" on public.user_sync_state;
create policy "user_sync_state: owner can update"
  on public.user_sync_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_sync_state: owner can delete" on public.user_sync_state;
create policy "user_sync_state: owner can delete"
  on public.user_sync_state for delete
  using (auth.uid() = user_id);
