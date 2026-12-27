-- supabase/master-world-bookmarks.sql — Master World bookmarks
-- + persistent overlay prefs (Merlin Dec 27 2026).
-- DO NOT RUN without Merlin's green light (SQL gate). Parent
-- runs this in the Supabase browser; until then bookmarks and
-- overlay prefs live on the device and the UI says so honestly.
-- Per-user: every row is owned by one auth user, RLS keeps it
-- theirs alone. Saved = places the user bookmarked; Travelled
-- = places they actually went (recorded on travel). Overlay
-- prefs remember minimized/tab/travel mode so a minimized
-- overlay never loads open again on the next visit.

create table if not exists public.master_world_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('saved', 'travelled')),
  name text not null check (char_length(name) between 1 and 120),
  lat double precision not null check (lat between -90 and 90),
  lon double precision not null check (lon between -180 and 180),
  span_lon double precision not null default 60
    check (span_lon between 1 and 360),
  view_mode text not null default 'world'
    check (view_mode in ('world', 'canada', 'usa', 'country', 'street')),
  travel_mode text not null default 'navigation'
    check (travel_mode in ('free-roam', 'navigation')),
  route text,                    -- true-size world route, when built
  flag text,                     -- actual flag graphic for the carousel
  created_at timestamptz not null default now()
);

create index if not exists master_world_bookmarks_user_idx
  on public.master_world_bookmarks (user_id, kind, created_at desc);

create table if not exists public.master_world_overlay_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minimized boolean not null default false,
  tab text not null default 'saved'
    check (tab in ('saved', 'travelled')),
  travel_mode text check (travel_mode in ('free-roam', 'navigation')),
  updated_at timestamptz not null default now()
);

alter table public.master_world_bookmarks enable row level security;
alter table public.master_world_overlay_prefs enable row level security;

drop policy if exists "own bookmarks read" on public.master_world_bookmarks;
create policy "own bookmarks read" on public.master_world_bookmarks
  for select using (auth.uid() = user_id);
drop policy if exists "own bookmarks write" on public.master_world_bookmarks;
create policy "own bookmarks write" on public.master_world_bookmarks
  for insert with check (auth.uid() = user_id);
drop policy if exists "own bookmarks delete" on public.master_world_bookmarks;
create policy "own bookmarks delete" on public.master_world_bookmarks
  for delete using (auth.uid() = user_id);

drop policy if exists "own overlay prefs read" on public.master_world_overlay_prefs;
create policy "own overlay prefs read" on public.master_world_overlay_prefs
  for select using (auth.uid() = user_id);
drop policy if exists "own overlay prefs write" on public.master_world_overlay_prefs;
create policy "own overlay prefs write" on public.master_world_overlay_prefs
  for insert with check (auth.uid() = user_id);
drop policy if exists "own overlay prefs update" on public.master_world_overlay_prefs;
create policy "own overlay prefs update" on public.master_world_overlay_prefs
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
