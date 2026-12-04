// lib/enyo/matchmaking.js — PvP matchmaking + win-mode rules (Merlin, Dec 4, 2026).
//
// Pure, node-safe: no DOM, no three.js, no network. The three.js front-end
// (app/enyo/page.jsx) owns the lobby UI and the engine, and calls these
// helpers; the numbers are pinned by tests/enyo-pvp.test.mjs.
//
// Matchmaking: the player picks a battle type + win mode, taps FIND MATCH,
// and a lobby runs with a 2:00 countdown — the MAXIMUM wait. Bots fill the
// empty slots on a schedule (one every 15 s), so the roster visibly fills;
// the match starts as soon as the lobby is full, or at 0:00 at the latest,
// with bots filling every remaining slot — a match ALWAYS starts. Real
// players cannot join a lobby today: Olympus has no realtime infra
// (presence is DB polling), so real-player matching needs the lobby table
// designed in supabase/enyo-lobbies.sql (NOT run — needs Merlin's word).
//
// Win modes: TIMED — the clock ends the match, most kills/points wins.
// POINTS — first to the target ends it, the clock never does. The two end
// conditions are mutually exclusive (the old game applied both at once).

export const MATCHMAKING_MAX_SECONDS = 120; // 2:00 — the maximum wait
export const BOT_JOIN_INTERVAL_SECONDS = 15; // one bot joins every 15 s
export const MATCH_FOUND_BEAT_SECONDS = 1.2; // "MATCH FOUND" pause before deploy
export const LOBBY_BOT_COUNT = 5; // you + 5 bots = 6 combatants, both modes

// Win-mode defaults (Merlin's word owed — see the round's end-list).
export const TIMED_MATCH_SECONDS = 300; // 5:00
export const POINT_TARGET = 25; // first to 25

export const WIN_MODES = {
  timed: {
    key: 'timed',
    name: 'Timed',
    desc: '5:00 on the clock — most kills when it hits 0:00 wins.',
    short: '5:00',
  },
  points: {
    key: 'points',
    name: 'Point play',
    desc: 'First to 25 kills — the clock never ends it.',
    short: 'First to 25',
  },
};

export const WIN_MODE_KEYS = Object.keys(WIN_MODES);

export function winModeByKey(key) {
  return WIN_MODES[key] || WIN_MODES.timed;
}

// ---------------------------------------------------------------------------
// Lobby — the matchmaking wait. Pure state machine; the page ticks it once
// a second and renders the roster + countdown from it.
// ---------------------------------------------------------------------------

export function createLobby({ mode = 'ffa', winMode = 'timed', mapKey = 'plaza', diffKey = 'regular' } = {}) {
  return {
    mode,
    winMode: winModeByKey(winMode).key,
    mapKey,
    diffKey,
    secsLeft: MATCHMAKING_MAX_SECONDS,
    elapsed: 0,
    botsJoined: [], // bot ids, in join order (0..4)
    status: 'searching', // searching | found | expired
  };
}

// One tick (dt seconds, default 1). Returns a NEW lobby object.
// Bots join one per BOT_JOIN_INTERVAL_SECONDS of elapsed time; the lobby is
// 'found' the moment all 5 bots have joined, 'expired' when the timer hits
// 0:00. 'found' and 'expired' are terminal — further ticks change nothing.
export function lobbyTick(lobby, dt = 1) {
  if (!lobby || lobby.status !== 'searching') return lobby;
  const elapsed = lobby.elapsed + dt;
  const secsLeft = Math.max(0, lobby.secsLeft - dt);
  const joined = Math.min(
    LOBBY_BOT_COUNT,
    Math.floor(elapsed / BOT_JOIN_INTERVAL_SECONDS)
  );
  const botsJoined = [];
  for (let i = 0; i < joined; i++) botsJoined.push(i);
  let status = 'searching';
  if (botsJoined.length >= LOBBY_BOT_COUNT) status = 'found';
  else if (secsLeft <= 0) status = 'expired';
  return { ...lobby, elapsed, secsLeft, botsJoined, status };
}

// The lobby starts the match when it is full ('found') or the timer ran out
// ('expired'). START NOW is a UI action, not a rule — the page calls
// deploy directly for it.
export function lobbyShouldStart(lobby) {
  return !!lobby && (lobby.status === 'found' || lobby.status === 'expired');
}

// Roster slots for display. FFA: one list of 6 (You + 5). TDM: two teams
// (BLUE: You + 2 allies; RED: 3 enemies). A slot is { kind: 'player' } |
// { kind: 'bot', id } | { kind: 'searching' }.
export function lobbySlots(lobby) {
  const joined = new Set(lobby?.botsJoined || []);
  const slot = (botId) => (joined.has(botId) ? { kind: 'bot', id: botId } : { kind: 'searching', id: botId });
  if (lobby?.mode === 'tdm') {
    return {
      blue: [{ kind: 'player' }, slot(0), slot(1)],
      red: [slot(2), slot(3), slot(4)],
    };
  }
  return {
    all: [{ kind: 'player' }, slot(0), slot(1), slot(2), slot(3), slot(4)],
  };
}

// ---------------------------------------------------------------------------
// Match end — the single rule for both win modes. Returns null while the
// match runs, or { won, reason } when it ends.
//   winMode: 'timed' | 'points'
//   battleMode: 'tdm' | 'ffa'
//   playerKills / blueScore / redScore / leaderKills: current scores
//   timeLeft: seconds on the clock (timed only)
// Timed: ONLY the clock ends it (the target is ignored). Points: ONLY the
// target ends it (the clock is ignored). A tie on time goes to the player
// (the house rule — the old game did the same).
// ---------------------------------------------------------------------------

export function matchEndFor({
  winMode = 'timed',
  pointTarget = POINT_TARGET,
  battleMode = 'ffa',
  playerKills = 0,
  blueScore = 0,
  redScore = 0,
  leaderKills = 0,
  timeLeft = Infinity,
} = {}) {
  if (winMode === 'points') {
    if (battleMode === 'tdm') {
      if (blueScore >= pointTarget) return { won: true, reason: `Victory — first to ${pointTarget}` };
      if (redScore >= pointTarget) return { won: false, reason: `Defeat — enemy reached ${pointTarget}` };
    } else {
      if (playerKills >= pointTarget) return { won: true, reason: `Victory — first to ${pointTarget} kills` };
      if (leaderKills >= pointTarget) return { won: false, reason: `A rival reached ${pointTarget} kills` };
    }
    return null;
  }
  // Timed: the clock is the only end.
  if (timeLeft > 0) return null;
  if (battleMode === 'tdm') {
    return blueScore >= redScore
      ? { won: true, reason: 'Time up — your team led' }
      : { won: false, reason: 'Time up — the enemy led' };
  }
  return playerKills >= leaderKills
    ? { won: true, reason: 'Time up — you led' }
    : { won: false, reason: 'Time up — a rival led' };
}
