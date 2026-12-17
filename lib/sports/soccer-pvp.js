// lib/sports/soccer-pvp.js — pure PvP helpers for soccer (Soccer Round 2).
// No Supabase, no DOM: the transport lives in app/soccer/pvp-sync.js
// (OASIS rooms + Supabase Realtime broadcast, the Flying Dutchman
// pattern, same as hockey). These helpers are node-tested. Mirrors
// lib/sports/hockey-pvp.js.
//
// Roles: the host is Blue's striker ('blue-f1'), the guest is Red's
// striker ('red-f1'). The host's engine is authoritative: it steps with
// a humanInputs map { 'blue-f1': hostInput, 'red-f1': guestInput } and
// broadcasts state snapshots ~10 Hz; the guest sends its input ~10 Hz
// and renders from the snapshots.
//
// Disconnects (the graceful part): if the guest goes silent for more
// than GUEST_SILENCE_MS, the host flips the guest's striker to AI and
// plays on (takeover). If the guest hears no state for more than
// HOST_SILENCE_MS, it promotes itself to host from the last snapshot
// and the host's striker becomes AI (promoteGuestToHost). Either way the
// game continues and the banner says so plainly.

export const GUEST_SILENCE_MS = 4000;
export const HOST_SILENCE_MS = 4000;

// Room codes are 6 chars from the OASIS alphabet (no ambiguous glyphs).
export function isValidRoomCode(code) {
  return typeof code === 'string' && /^[A-HJ-NP-Z2-9]{6}$/.test(code.trim().toUpperCase());
}

/** The host's snapshot: everything the guest needs to render + react. */
export function serializeSnapshot(state, events = []) {
  return {
    at: Date.now(),
    status: state.status,
    half: state.half,
    clock: state.clock,
    score: { ...state.score },
    sides: { ...state.sides },
    ball: { ...state.ball },
    players: state.players.map((p) => ({
      id: p.id, team: p.team, role: p.role, number: p.number,
      x: p.x, z: p.z,
      isHuman: !!p.isHuman, off: !!p.off, yellow: !!p.yellow,
    })),
    winner: state.winner ?? null,
    restartGraceT: state.restartGraceT || 0,
    events: (events || []).map((e) => ({ ...e })),
  };
}

/** The guest applies a host snapshot to its local state (in place). */
export function applySnapshot(state, snap) {
  if (!snap) return state;
  state.status = snap.status;
  state.half = snap.half;
  state.clock = snap.clock;
  state.score = { ...snap.score };
  state.sides = { ...snap.sides };
  state.ball = { ...snap.ball };
  for (const sp of snap.players || []) {
    const p = state.players.find((q) => q.id === sp.id);
    if (p) Object.assign(p, sp);
  }
  state.winner = snap.winner ?? null;
  state.restartGraceT = snap.restartGraceT || 0;
  state.events = (snap.events || []).map((e) => ({ ...e }));
  return state;
}

/** True when the last message from the other side is too old. */
export function isStale(lastAt, now, ms = GUEST_SILENCE_MS) {
  return now - lastAt > ms;
}

/** Build the engine's humanInputs map from the two clients' inputs. */
export function mergeInputs(hostInput, guestInput) {
  const map = {};
  if (hostInput) map['blue-f1'] = hostInput;
  if (guestInput) map['red-f1'] = guestInput;
  return map;
}

/**
 * A human left: their striker becomes AI and play goes on.
 * Returns the banner to show.
 */
export function takeover(state, leavingPlayerId) {
  const p = state.players.find((q) => q.id === leavingPlayerId);
  if (p) p.isHuman = false;
  const label = leavingPlayerId === 'red-f1' ? 'Red' : 'Blue';
  return `Friend left — AI took over ${label}.`;
}

/**
 * The host left: the guest becomes the host from the last snapshot and
 * the host's striker becomes AI. Returns the banner to show.
 */
export function promoteGuestToHost(state) {
  const host = state.players.find((q) => q.id === 'blue-f1');
  if (host) host.isHuman = false;
  return 'Host left — you are the host now, AI took over Blue.';
}
