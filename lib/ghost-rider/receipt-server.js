// lib/ghost-rider/receipt-server.js
// Server-only half of the victory receipt (node:crypto — never import
// from client components). The HMAC key is derived from the service
// role key the same way the ARES internal token is (SHA-256 of a fixed
// label + the key), so no new secret needs storing.
//
// The receipt is a signed battle session: the server issues it at the
// start of a fight, the client plays on its seed, and the claim
// replays the moves against it. No table — the token is self-contained
// (bound to one user, expiring), and the claim is one-per-user, so a
// replayed token after a grant just answers "already held".
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { PLAYER_MOVES } from './battle.js';
import { BATTLE_SESSION_TTL_MS, MAX_BATTLE_MOVES, RECEIPT_VERSION, replayBattle } from './receipt.js';

const RECEIPT_LABEL = 'ghost-rider-receipt-v1';

/** The HMAC key for battle sessions, or null when the service is not configured. */
export function getReceiptSecret() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createHash('sha256').update(`${RECEIPT_LABEL}::${key}`, 'utf8').digest();
}

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

/**
 * Issue a signed battle session for a user.
 * Returns { token, battleId, seed, expiresAt } or null when the
 * service is not configured. The token is
 * base64url(payload) + '.' + hex(HMAC-SHA256(secret, payload)).
 */
export function issueBattleSession(userId) {
  const secret = getReceiptSecret();
  if (!secret) return null;
  const now = Date.now();
  const payload = {
    v: RECEIPT_VERSION,
    battleId: randomUUID(),
    userId,
    seed: randomInt(0, 0x100000000),
    issuedAt: now,
    expiresAt: now + BATTLE_SESSION_TTL_MS,
  };
  const payloadB64 = b64url(payload);
  const sig = createHmac('sha256', secret).update(payloadB64, 'utf8').digest('hex');
  return { token: `${payloadB64}.${sig}`, battleId: payload.battleId, seed: payload.seed, expiresAt: payload.expiresAt };
}

/** Verify a session token for a user: signature, owner, and expiry. */
export function verifyBattleSession(token, userId) {
  const secret = getReceiptSecret();
  if (!secret) return { ok: false, error: 'The Ghost Rider service is not connected yet.' };
  if (typeof token !== 'string' || !token) {
    return { ok: false, error: 'No battle was started — fight the Rider first.' };
  }
  const parts = token.split('.');
  if (parts.length !== 2) return { ok: false, error: 'The battle session does not check out.' };
  const [payloadB64, sigHex] = parts;
  let payload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, error: 'The battle session does not check out.' };
  }
  if (
    !payload
    || payload.v !== RECEIPT_VERSION
    || typeof payload.battleId !== 'string'
    || typeof payload.userId !== 'string'
    || typeof payload.seed !== 'number'
    || typeof payload.expiresAt !== 'number'
  ) {
    return { ok: false, error: 'The battle session does not check out.' };
  }
  if (payload.userId !== userId) return { ok: false, error: 'That battle was not yours.' };
  if (Date.now() > payload.expiresAt) {
    return { ok: false, error: 'That battle session has expired — fight him again.' };
  }
  const expected = createHmac('sha256', secret).update(payloadB64, 'utf8').digest();
  let presented;
  try {
    presented = Buffer.from(sigHex, 'hex');
  } catch {
    return { ok: false, error: 'The battle session does not check out.' };
  }
  if (presented.length !== expected.length || !timingSafeEqual(presented, expected)) {
    return { ok: false, error: 'The battle session does not check out.' };
  }
  return { ok: true, session: payload };
}

/**
 * Verify a claim's proof: a signed session for this user + a move list
 * that replays to a victory. Returns { ok: true, session } or
 * { ok: false, status: 403, error }.
 */
export function verifyClaimProof(body, userId) {
  if (!body || typeof body !== 'object') {
    return { ok: false, status: 403, error: 'No battle was played — the chain is earned by defeating the Rider.' };
  }
  const checked = verifyBattleSession(body.session, userId);
  if (!checked.ok) return { ok: false, status: 403, error: checked.error };
  const moves = body.moves;
  if (!Array.isArray(moves) || moves.length === 0 || moves.length > MAX_BATTLE_MOVES) {
    return { ok: false, status: 403, error: 'No battle was played — the chain is earned by defeating the Rider.' };
  }
  for (const moveId of moves) {
    if (typeof moveId !== 'string' || !PLAYER_MOVES[moveId]) {
      return { ok: false, status: 403, error: 'The battle record does not check out.' };
    }
  }
  const finalBattle = replayBattle(checked.session.seed, moves);
  if (finalBattle.phase !== 'won') {
    return { ok: false, status: 403, error: 'That battle was not a victory — the chain is earned by defeating the Rider.' };
  }
  return { ok: true, session: checked.session };
}
