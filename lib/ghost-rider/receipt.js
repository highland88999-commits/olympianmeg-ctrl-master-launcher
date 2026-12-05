// lib/ghost-rider/receipt.js
// THE VICTORY RECEIPT — the proof the chain was earned (Merlin, Dec 4, 2026).
//
// The chain is earned ONLY by defeating the Rider. The battle plays in
// your browser, but the rolls come from a seed the SERVER issues at the
// start of the fight — and the claim replays your moves against that
// seed. A bare POST with no session, a forged session, or a transcript
// that does not end in victory is refused (403, no row, no chain).
//
// This module is pure — no DOM, no three.js, no Supabase, no node:crypto
// — so the page, the API routes, and plain node tests can all import it.
// The signing half lives in receipt-server.js (node:crypto, server only).

import { PLAYER_MOVES, createBattle, takeTurn } from './battle.js';
import { mulberry32 } from './world.js';

export const RECEIPT_VERSION = 1;
// A battle lasts 4–7 turns — an hour is generous, and it bounds how
// long a session stays usable.
export const BATTLE_SESSION_TTL_MS = 60 * 60 * 1000;
export const MAX_BATTLE_MOVES = 20;

/** A seeded RNG for one battle: same seed → same rolls, on any machine. */
export function createSeededRng(seed) {
  return mulberry32(seed);
}

/**
 * Replay a battle from a seed + the moves played, in order. Returns the
 * final battle — the server checks it ended 'won'. The replay uses the
 * same takeTurn the page plays through, so a real fight and its replay
 * agree turn for turn.
 */
export function replayBattle(seed, moves) {
  const rng = createSeededRng(seed);
  let battle = createBattle();
  for (const moveId of moves || []) {
    battle = takeTurn(battle, moveId, rng);
    if (battle.phase !== 'player') break;
  }
  return battle;
}

/**
 * Decode a battle-session token's payload (NO verification — the server
 * verifies; this is only so the client and tests can read the seed and
 * expiry back out of a token they hold).
 */
export function parseBattleSession(token) {
  try {
    if (typeof token !== 'string') return null;
    const [payloadB64] = token.split('.');
    if (!payloadB64) return null;
    let b64 = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const payload = JSON.parse(atob(b64));
    if (!payload || typeof payload !== 'object') return null;
    return payload;
  } catch {
    return null;
  }
}

// Re-exported for callers that check the move list shape.
export { PLAYER_MOVES };
