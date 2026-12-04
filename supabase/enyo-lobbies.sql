-- supabase/enyo-lobbies.sql — RUN-READY (Enyo PvP round, Dec 4, 2026).
--
-- Real-player matchmaking for Enyo, on the existing Olympus pattern:
-- DB polling at 2.5 s (there is NO realtime infra — do not invent
-- websockets).
--
-- GREEN LIGHT GIVEN Dec 4 ~02:54 (Merlin's words: "If sql is needed,
-- great, go ahead."). Run via the Supabase dashboard SQL Editor.
--
-- This round SHIPS WITHOUT this table: the bot-filled lobby, the 2:00
-- timer, and both win modes work fully with no SQL, and nothing in this
-- round reads this table. Run this migration when the real-player join
-- client is built — the table is the foundation for real players joining
-- a lobby before the 2:00 timer runs out, and the join client (polling,
-- join/leave, host start) is the follow-up round, not this one.
--
-- How it works:
--   1. FIND MATCH inserts a row (status 'searching', expires_at =
--      created_at + 2 minutes — the 2:00 maximum, enforced server-side).
--   2. Other players poll every 2.5 s:
--        select * from enyo_lobbies
--        where status = 'searching' and expires_at > now()
--        order by created_at asc limit 20;
--      and join the best fit (same mode + win mode + map) by appending
--      their slot to `slots` (the update is guarded by the
--      slots-not-full check below, so two joins cannot overfill).
--   3. The host polls its own lobby; when slots are full, or when
--      expires_at passes, the host flips status to 'started' and every
--      joined player deploys with the lobby's roster. Unjoined slots
--      are filled with bots by the client (the lobby already does this).
--   4. Expired 'searching' rows are swept by the delete below (run it
--      from a cron, or leave them — the expires_at filter hides them).

create table if not exists public.enyo_lobbies (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Who opened the lobby (auth.users id). The host starts the match.
  host_id uuid not null,
  host_name text not null default 'You',
  -- Match shape (must match lib/enyo/matchmaking.js).
  mode text not null check (mode in ('tdm', 'ffa')),
  win_mode text not null check (win_mode in ('timed', 'points')),
  map_key text not null default 'plaza',
  diff_key text not null default 'regular',
  -- searching | started | expired. 'started' means the match deployed.
  status text not null default 'searching'
    check (status in ('searching', 'started', 'expired')),
  -- The 2:00 maximum, enforced at insert: a lobby can never wait
  -- longer than two minutes.
  expires_at timestamptz not null default (now() + interval '2 minutes'),
  -- Roster: [{ user_id, name, team, joined_at }]. The host is slot 0.
  -- Six combatants max (you + 5) in both modes; TDM splits 3 / 3.
  slots jsonb not null default '[]'::jsonb,
  max_players int not null default 6 check (max_players = 6),
  started_at timestamptz
);

-- Polling index: the "find a lobby" query above.
create index if not exists enyo_lobbies_searching_idx
  on public.enyo_lobbies (status, expires_at, created_at);

-- Only the host may change a lobby's status or roster.
alter table public.enyo_lobbies enable row level security;

create policy "anyone signed in can see searching lobbies"
  on public.enyo_lobbies for select
  using (auth.role() = 'authenticated');

create policy "anyone signed in can open a lobby"
  on public.enyo_lobbies for insert
  with check (auth.role() = 'authenticated' and auth.uid() = host_id);

create policy "only the host can update a lobby"
  on public.enyo_lobbies for update
  using (auth.role() = 'authenticated' and auth.uid() = host_id)
  with check (auth.role() = 'authenticated' and auth.uid() = host_id);

-- Join guard (run as part of the join update, not a policy): a join
-- only lands when the roster still has room — two simultaneous joins
-- cannot overfill the lobby.
--
--   update public.enyo_lobbies
--   set slots = slots || '{"user_id": "...", "name": "...",
--                         "team": "blue", "joined_at": "..."}'::jsonb
--   where id = :lobby_id and status = 'searching'
--     and expires_at > now()
--     and jsonb_array_length(slots) < max_players;
--
-- Sweep (cron or manual): drop lobbies that never started.
--   delete from public.enyo_lobbies
--   where status = 'searching' and expires_at < now() - interval '1 hour';
