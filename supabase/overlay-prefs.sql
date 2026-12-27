-- supabase/overlay-prefs.sql — per-user overlay minimize prefs
-- (Merlin Dec 27 2026: "minimize button, once minimized it
-- won't load again per user").
-- DO NOT RUN without Merlin's green light (SQL gate). Until
-- then overlay choices live on the device and the UI says so.
--
-- Why a new table instead of reusing master_world_overlay_prefs
-- (already run + verified)? That table holds ONE minimized flag
-- per user and it belongs to the Master World bookmark overlay.
-- Reusing it would couple the overlays — minimizing the realm
-- INFO overlay would minimize the bookmarks too. This table is
-- keyed (user_id, overlay_key) so each overlay ('realm-info'
-- today) keeps its own choice, per user, RLS own-rows only.

create table if not exists public.overlay_prefs (
  user_id uuid not null references auth.users (id) on delete cascade,
  overlay_key text not null
    check (char_length(overlay_key) between 1 and 64),
  minimized boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, overlay_key)
);

alter table public.overlay_prefs enable row level security;

drop policy if exists "own overlay prefs read" on public.overlay_prefs;
create policy "own overlay prefs read" on public.overlay_prefs
  for select using (auth.uid() = user_id);
drop policy if exists "own overlay prefs write" on public.overlay_prefs;
create policy "own overlay prefs write" on public.overlay_prefs
  for insert with check (auth.uid() = user_id);
drop policy if exists "own overlay prefs update" on public.overlay_prefs;
create policy "own overlay prefs update" on public.overlay_prefs
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
