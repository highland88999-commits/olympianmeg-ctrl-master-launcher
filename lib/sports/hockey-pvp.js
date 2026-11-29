// lib/sports/hockey-pvp.js — pure PvP helpers for hockey (Hockey Round 2,
// order 8). No Supabase, no DOM: the transport lives in
// app/hockey/pvp-sync.js (OASIS rooms + Supabase Realtime broadcast, the
// Flying Dutchman pattern). These helpers are node-tested.
//
// Roles: the host is Blue's center ('you'), the guest is Red's center
// ('red-c'). The host's engine is authoritative: it steps with a
// humanInputs map { you: hostInput, 'red-c': guestInput } and broadcasts
// state snapshots ~10 Hz; the guest sends its input ~10 Hz and renders
// from the snapshots.
//
// Disconnects (the graceful part): if the guest goes silent for more
// than GUEST_SILENCE_MS, the host flips the guest's skater to AI and
// plays on (takeover). If the guest hears no state for more than
// HOST_SILENCE_MS, it promotes itself to host from the last snapshot
// and the host's skater becomes AI (promoteGuestToHost). Either way the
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
    period: state.period,
    clock: state.clock,
    score: { ...state.score },
    puck: { ...state.puck },
    players: state.players.map((p) => ({
      id: p.id, team: p.team, role: p.role, number: p.number,
      x: p.x, z: p.z, vx: p.vx, vz: p.vz,
      penalty: p.penalty, penaltyType: p.penaltyType,
      benched: !!p.benched, isHuman: !!p.isHuman,
    })),
    shootout: state.shootout
      ? { ...state.shootout, attempts: [...(state.shootout.attempts || [])], shotBy: [...(state.shootout.shotBy || [])] }
      : null,
    penaltyShot: state.penaltyShot ? { ...state.penaltyShot } : null,
    winner: state.winner ?? null,
    events: (events || []).map((e) => ({ ...e })),
  };
}

/** The guest applies a host snapshot to its local state (in place). */
export function applySnapshot(state, snap) {
  if (!snap) return state;
  state.status = snap.status;
  state.period = snap.period;
  state.clock = snap.clock;
  state.score = { ...snap.score };
  state.puck = { ...snap.puck };
  for (const sp of snap.players || []) {
    const p = state.players.find((q) => q.id === sp.id);
    if (p) Object.assign(p, sp);
  }
  state.shootout = snap.shootout
    ? { ...snap.shootout, attempts: [...(snap.shootout.attempts || [])], shotBy: [...(snap.shootout.shotBy || [])] }
    : state.shootout;
  state.penaltyShot = snap.penaltyShot ? { ...snap.penaltyShot } : null;
  state.winner = snap.winner ?? null;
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
  if (hostInput) map.you = hostInput;
  if (guestInput) map['red-c'] = guestInput;
  return map;
}

/**
 * A human left: their skater becomes AI and play goes on.
 * Returns the banner to show.
 */
export function takeover(state, leavingPlayerId) {
  const p = state.players.find((q) => q.id === leavingPlayerId);
  if (p) p.isHuman = false;
  const label = leavingPlayerId === 'red-c' ? 'Red' : 'Blue';
  return `Your friend left — AI took over ${label}.`;
}

/**
 * The host left: the guest becomes the host from the last snapshot and
 * the host's skater becomes AI. Returns the banner to show.
 */
export function promoteGuestToHost(state) {
  const host = state.players.find((q) => q.id === 'you');
  if (host) host.isHuman = false;
  return 'Host left — you are the host now, AI took over Blue.';
}
