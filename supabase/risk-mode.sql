-- supabase/risk-mode.sql — Olympus Risk Mode (Merlin, Dec 27 2026)
-- DO NOT RUN without Merlin's green light (SQL gate). Parent
-- runs this in the Supabase browser; until then Risk Mode plays
-- local vs AI/agent seats and says so honestly in the lobby.
-- PvP + AI/both: seats are human, ai, or agent (Supabase agent
-- seats are driven through the same rules engine by the host
-- client and recorded in risk_moves like every other move).
-- Spectators read by lobby code/link; only seated players write.

create table if not exists public.risk_lobbies (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references auth.users (id) on delete cascade,
  scope jsonb not null default '{}'::jsonb,       -- {kind, continent|country, label}
  status text not null default 'lobby'
    check (status in ('lobby', 'playing', 'ended')),
  timer_seconds int not null default 60 check (timer_seconds between 0 and 3600),
  starts_at timestamptz,                          -- lobby timer deadline
  created_at timestamptz not null default now()
);

create table if not exists public.risk_players (
  lobby_id uuid not null references public.risk_lobbies (id) on delete cascade,
  seat int not null check (seat between 0 and 5),
  user_id uuid references auth.users (id) on delete set null, -- null = AI/agent seat
  kind text not null default 'human' check (kind in ('human', 'ai', 'agent')),
  name text not null,
  flag_country text,                              -- random country side
  flag text,                                      -- its actual flag graphic
  is_spectator boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (lobby_id, seat)
);

create table if not exists public.risk_games (
  lobby_id uuid primary key references public.risk_lobbies (id) on delete cascade,
  state jsonb not null,                           -- engine state, serializable
  version int not null default 1,                 -- optimistic turn guard
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.risk_moves (
  id bigint generated always as identity primary key,
  lobby_id uuid not null references public.risk_lobbies (id) on delete cascade,
  version int not null,
  seat int,
  kind text not null,                             -- trade/place/attack/fortify/end/ai/agent
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists risk_moves_lobby_idx
  on public.risk_moves (lobby_id, version);

alter table public.risk_lobbies enable row level security;
alter table public.risk_players enable row level security;
alter table public.risk_games enable row level security;
alter table public.risk_moves enable row level security;

-- Read: any signed-in Olympus user with the code/link can watch
-- (spectator link) — lobbies carry no private data.
drop policy if exists risk_lobbies_read on public.risk_lobbies;
create policy risk_lobbies_read on public.risk_lobbies
  for select to authenticated using (true);
drop policy if exists risk_players_read on public.risk_players;
create policy risk_players_read on public.risk_players
  for select to authenticated using (true);
drop policy if exists risk_games_read on public.risk_games;
create policy risk_games_read on public.risk_games
  for select to authenticated using (true);
drop policy if exists risk_moves_read on public.risk_moves;
create policy risk_moves_read on public.risk_moves
  for select to authenticated using (true);

-- Write: host owns the lobby row; seated humans write their own
-- seat; the host writes AI/agent seats and drives their turns.
drop policy if exists risk_lobbies_host on public.risk_lobbies;
create policy risk_lobbies_host on public.risk_lobbies
  for all to authenticated
  using (host_id = auth.uid()) with check (host_id = auth.uid());
drop policy if exists risk_players_write on public.risk_players;
create policy risk_players_write on public.risk_players
  for all to authenticated
  using (user_id = auth.uid()
    or exists (select 1 from public.risk_lobbies l
               where l.id = lobby_id and l.host_id = auth.uid()))
  with check (user_id = auth.uid()
    or exists (select 1 from public.risk_lobbies l
               where l.id = lobby_id and l.host_id = auth.uid()));
-- Game state: any seated player (or the host for AI/agent
-- seats) may advance it; the client guards by version so a
-- stale tab cannot overwrite a newer turn.
drop policy if exists risk_games_write on public.risk_games;
create policy risk_games_write on public.risk_games
  for all to authenticated
  using (exists (select 1 from public.risk_players p
                 where p.lobby_id = risk_games.lobby_id
                   and (p.user_id = auth.uid() and not p.is_spectator)))
  with check (exists (select 1 from public.risk_players p
                 where p.lobby_id = risk_games.lobby_id
                   and (p.user_id = auth.uid() and not p.is_spectator)));
drop policy if exists risk_moves_write on public.risk_moves;
create policy risk_moves_write on public.risk_moves
  for insert to authenticated
  with check (exists (select 1 from public.risk_players p
                 where p.lobby_id = risk_moves.lobby_id
                   and (p.user_id = auth.uid() and not p.is_spectator)));

-- Realtime turns + lobby timer for players and spectators.
do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime'
                   and schemaname = 'public' and tablename = 'risk_games') then
    alter publication supabase_realtime add table public.risk_games;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime'
                   and schemaname = 'public' and tablename = 'risk_lobbies') then
    alter publication supabase_realtime add table public.risk_lobbies;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime'
                   and schemaname = 'public' and tablename = 'risk_players') then
    alter publication supabase_realtime add table public.risk_players;
  end if;
end $$;
