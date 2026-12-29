-- supabase/hitchhiker-seed-gallery.sql — Hitchhiker's Guide
-- cross-device seed gallery (Merlin, Dec 29 2026: "Create the
-- seed gallery and get it finished").
--
-- One row per saved world per account: seed (the world),
-- optional name, saved_at. RLS own-rows only — no account ever
-- reads, writes or deletes another account's worlds.
-- Idempotent: safe to run twice.
--
-- Until this runs, /api/hitchhiker/seeds answers
-- 503 seed_table_missing and the Guide keeps the gallery on
-- the device and says so honestly.

create table if not exists public.hitchhiker_seed_gallery (
  user_id uuid not null references auth.users (id) on delete cascade,
  seed text not null check (char_length(seed) between 1 and 64),
  name text not null default '' check (char_length(name) <= 80),
  saved_at timestamptz not null default now(),
  primary key (user_id, seed)
);

create index if not exists hitchhiker_seed_gallery_user_saved_idx
  on public.hitchhiker_seed_gallery (user_id, saved_at desc);

alter table public.hitchhiker_seed_gallery enable row level security;

drop policy if exists "own seed gallery read" on public.hitchhiker_seed_gallery;
create policy "own seed gallery read" on public.hitchhiker_seed_gallery
  for select using (auth.uid() = user_id);
drop policy if exists "own seed gallery write" on public.hitchhiker_seed_gallery;
create policy "own seed gallery write" on public.hitchhiker_seed_gallery
  for insert with check (auth.uid() = user_id);
drop policy if exists "own seed gallery update" on public.hitchhiker_seed_gallery;
create policy "own seed gallery update" on public.hitchhiker_seed_gallery
  for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
drop policy if exists "own seed gallery delete" on public.hitchhiker_seed_gallery;
create policy "own seed gallery delete" on public.hitchhiker_seed_gallery
  for delete using (auth.uid() = user_id);
