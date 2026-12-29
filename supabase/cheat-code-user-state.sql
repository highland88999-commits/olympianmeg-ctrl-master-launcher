-- supabase/cheat-code-user-state.sql — Social Media Cheat Code
-- "where you left off" per account (Merlin, Dec 28 2026:
-- "user state persistence for that program using supabase sql
-- so that whenever they load back in from any computer, it
-- loads back to the page and settings they left off").
--
-- DO NOT RUN without Merlin's green light (SQL gate). Written
-- and staged only. Until it runs, /api/cheat-code/state answers
-- 503 state_table_missing and the room honestly keeps the
-- place on the device (localStorage) and says so; the checks
-- already persist per account via /api/ui-state either way.
--
-- One row per user: mode, country, platform, piece (the page),
-- view + gatekeeper (the settings). RLS own-rows only — no
-- account ever reads or overwrites another account's place.

create table if not exists public.cheat_code_user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  mode text not null default 'canada'
    check (mode in ('canada', 'international')),
  country_iso text not null default 'US'
    check (country_iso ~ '^[A-Z]{2}$'),
  platform_id text not null default 'facebook'
    check (platform_id in ('facebook', 'tiktok', 'instagram', 'youtube')),
  piece_index integer not null default 0
    check (piece_index >= 0),
  view text not null default 'third'
    check (view in ('third', 'first')),
  gatekeeper_id text
    check (gatekeeper_id is null or char_length(gatekeeper_id) between 1 and 64),
  updated_at timestamptz not null default now()
);

alter table public.cheat_code_user_state enable row level security;

drop policy if exists "own cheat code state read" on public.cheat_code_user_state;
create policy "own cheat code state read" on public.cheat_code_user_state
  for select using (auth.uid() = user_id);
drop policy if exists "own cheat code state write" on public.cheat_code_user_state;
create policy "own cheat code state write" on public.cheat_code_user_state
  for insert with check (auth.uid() = user_id);
drop policy if exists "own cheat code state update" on public.cheat_code_user_state;
create policy "own cheat code state update" on public.cheat_code_user_state
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
