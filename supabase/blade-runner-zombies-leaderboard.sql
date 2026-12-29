-- Global zombies leaderboard (Merlin Dec 29). Best run per account.
create table if not exists public.br_zombies_leaderboard (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Runner' check (char_length(display_name) <= 40),
  points integer not null default 0 check (points >= 0),
  kills integer not null default 0 check (kills >= 0),
  wave integer not null default 1 check (wave >= 1),
  deaths integer not null default 0 check (deaths >= 0),
  diamonds integer not null default 0 check (diamonds >= 0),
  games integer not null default 0 check (games >= 0),
  updated_at timestamptz not null default now()
);
create index if not exists br_zombies_leaderboard_points_idx
  on public.br_zombies_leaderboard (points desc);
alter table public.br_zombies_leaderboard enable row level security;
drop policy if exists "zombies leaderboard public read" on public.br_zombies_leaderboard;
create policy "zombies leaderboard public read" on public.br_zombies_leaderboard
  for select using (true);
drop policy if exists "zombies leaderboard own write" on public.br_zombies_leaderboard;
create policy "zombies leaderboard own write" on public.br_zombies_leaderboard
  for insert with check (auth.uid() = user_id);
drop policy if exists "zombies leaderboard own update" on public.br_zombies_leaderboard;
create policy "zombies leaderboard own update" on public.br_zombies_leaderboard
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
