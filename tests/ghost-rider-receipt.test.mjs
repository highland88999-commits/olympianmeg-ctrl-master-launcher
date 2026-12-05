// tests/ghost-rider-receipt.test.mjs — THE VICTORY RECEIPT (Merlin, Dec 4, 2026):
// the chain is earned ONLY by defeating the Rider. The claim endpoint
// must refuse any unproven claim (403, no row, no chain); a proven
// victory grants it; a replayed receipt after the grant answers
// "already held" and writes nothing new.
// Run: node --test tests/ghost-rider-receipt.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHmac } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createSeededRng, parseBattleSession, replayBattle } from '../lib/ghost-rider/receipt.js';
import {
  getReceiptSecret,
  issueBattleSession,
  verifyBattleSession,
  verifyClaimProof,
} from '../lib/ghost-rider/receipt-server.js';
import { createBattle, takeTurn } from '../lib/ghost-rider/battle.js';
import {
  __resetServiceClientForTests,
  __setServiceClientForTests,
} from '../lib/economy/supabase.js';

// Test-only secret for the receipt HMAC (the server derives it from the
// service role key; here it is a throwaway value, never a real key).
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-receipt-secret-do-not-use';
// Keep the ARES ban lookup offline in this process (fail-open → not banned).
delete process.env.NEXT_PUBLIC_SUPABASE_URL;

// The routes import '@/lib/...' — node has no alias support, so this
// test-only loader maps '@/' to the repo root for the dynamic imports below.
register('./alias-loader.mjs', import.meta.url);
const { POST: claimPOST } = await import('../app/api/ghost-rider/chains/route.js');
const { POST: startPOST } = await import('../app/api/ghost-rider/battle/start/route.js');

const USER_ID = 'user-1';
const OTHER_USER_ID = 'user-2';

const STRATEGIES = [
  ['penance-stare'],
  ['hellfire'],
  ['chain-lash'],
  ['penance-stare', 'hellfire', 'chain-lash'],
];

// Play a battle with a fixed strategy under a seed, the way the page
// plays it (one seeded RNG, one move per turn). Returns the moves
// actually played and the final battle.
function playTranscript(seed, strategy) {
  const rng = createSeededRng(seed);
  let battle = createBattle();
  const moves = [];
  while (battle.phase === 'player' && moves.length < 20) {
    const moveId = strategy[moves.length % strategy.length];
    moves.push(moveId);
    battle = takeTurn(battle, moveId, rng);
  }
  return { battle, moves };
}

// The moves that end a seed's fight in the wanted phase, trying each
// strategy in turn — or null when no tried strategy ends that way.
// Every transcript below is computed for the session's OWN seed, so a
// replay can never pass or fail by luck from another seed.
function movesFor(seed, wantPhase) {
  for (const strategy of STRATEGIES) {
    const { battle, moves } = playTranscript(seed, strategy);
    if (battle.phase === wantPhase) return moves;
  }
  return null;
}
const winningMovesFor = (seed) => movesFor(seed, 'won');
const losingMovesFor = (seed) => movesFor(seed, 'lost');

// A session whose seed is winnable under a tried strategy (a random
// seed is winnable under some strategy almost always; retry a few).
function winnableSession(userId = USER_ID) {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const issued = issueBattleSession(userId);
    const moves = winningMovesFor(issued.seed);
    if (moves) return { issued, moves };
  }
  throw new Error('no winnable session found in 25 attempts');
}

test('the seeded RNG is deterministic and seed-sensitive', () => {
  const a = createSeededRng(42);
  const b = createSeededRng(42);
  const first = Array.from({ length: 10 }, () => a());
  const second = Array.from({ length: 10 }, () => b());
  assert.deepEqual(first, second, 'same seed → same rolls');
  assert.ok(first.every((v) => v >= 0 && v < 1), 'rolls stay in [0, 1)');
  const c = createSeededRng(43);
  assert.notDeepEqual(Array.from({ length: 10 }, () => c()), first, 'another seed → another fight');
});

test('the replay agrees with live play, turn for turn', () => {
  const { issued, moves } = winnableSession();
  const replayed = replayBattle(issued.seed, moves);
  const { battle } = playTranscript(issued.seed, STRATEGIES[0]);
  assert.equal(replayed.phase, 'won', 'the winning transcript replays to a win');
  const short = replayBattle(issued.seed, moves.slice(0, 1));
  assert.equal(short.phase, 'player', 'one turn is not a victory');
  // A losing transcript for the same seed replays to a loss.
  const losing = losingMovesFor(issued.seed);
  if (losing) {
    assert.equal(replayBattle(issued.seed, losing).phase, 'lost');
  }
});

test('a battle session issues, parses, and verifies for its owner only', () => {
  const issued = issueBattleSession(USER_ID);
  assert.ok(issued && typeof issued.token === 'string', 'a token is issued');
  assert.equal(typeof issued.seed, 'number');
  const parsed = parseBattleSession(issued.token);
  assert.ok(parsed, 'the payload parses back');
  assert.equal(parsed.userId, USER_ID);
  assert.equal(parsed.seed, issued.seed);
  assert.equal(parsed.battleId, issued.battleId);
  assert.ok(verifyBattleSession(issued.token, USER_ID).ok, 'the owner verifies');
  assert.equal(verifyBattleSession(issued.token, OTHER_USER_ID).ok, false, 'another user does not');
  assert.equal(verifyBattleSession('not-a-token', USER_ID).ok, false, 'garbage does not');
  assert.equal(verifyBattleSession('', USER_ID).ok, false, 'nothing does not');
});

test('a tampered session and an expired session both fail', () => {
  const issued = issueBattleSession(USER_ID);
  const [payloadB64, sig] = issued.token.split('.');
  const tamperedPayload = (payloadB64[0] === 'A' ? 'B' : 'A') + payloadB64.slice(1);
  assert.equal(
    verifyBattleSession(`${tamperedPayload}.${sig}`, USER_ID).ok,
    false,
    'a flipped payload byte breaks the signature'
  );
  assert.equal(
    verifyBattleSession(`${payloadB64}.${'0'.repeat(sig.length)}`, USER_ID).ok,
    false,
    'a forged signature fails'
  );
  // An expired session, signed correctly with the test secret.
  const secret = getReceiptSecret();
  assert.ok(secret, 'the test secret derives');
  const now = Date.now();
  const expiredPayload = {
    v: 1, battleId: 'expired-battle', userId: USER_ID, seed: 7,
    issuedAt: now - 3600 * 1000, expiresAt: now - 1000,
  };
  const expiredB64 = Buffer.from(JSON.stringify(expiredPayload), 'utf8').toString('base64url');
  const expiredSig = createHmac('sha256', secret).update(expiredB64, 'utf8').digest('hex');
  const expired = verifyBattleSession(`${expiredB64}.${expiredSig}`, USER_ID);
  assert.equal(expired.ok, false, 'an expired session fails');
  assert.match(expired.error, /expired/i);
});

test('verifyClaimProof: only a winning transcript for a live session passes', () => {
  const { issued, moves } = winnableSession();
  assert.equal(verifyClaimProof({ session: issued.token, moves }, USER_ID).ok, true, 'a real win proves');
  assert.equal(
    verifyClaimProof({ session: issued.token, moves: moves.slice(0, 1) }, USER_ID).ok,
    false,
    'a partial fight is no proof'
  );
  assert.equal(verifyClaimProof({ session: issued.token, moves: [] }, USER_ID).ok, false, 'no moves is no proof');
  assert.equal(
    verifyClaimProof({ session: issued.token, moves: ['not-a-move'] }, USER_ID).ok,
    false,
    'a fake move is no proof'
  );
  assert.equal(verifyClaimProof({}, USER_ID).ok, false, 'a bare claim is no proof');
  const losing = losingMovesFor(issued.seed);
  if (losing) {
    assert.equal(verifyClaimProof({ session: issued.token, moves: losing }, USER_ID).ok, false, 'a loss is no proof');
  }
});

// ── The claim endpoint, end to end, against a fake Supabase ──────────────
function fakeChainsAdmin({ existing = null } = {}) {
  let row = existing;
  let inserts = 0;
  const admin = {
    auth: {
      getUser: async () => ({ data: { user: { id: USER_ID } }, error: null }),
    },
    from: (table) => {
      assert.equal(table, 'ghost_rider_chains', 'the claim touches only the chains table');
      return {
        select: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }),
        }),
        insert: (values) => {
          inserts += 1;
          row = {
            user_id: values.user_id,
            earned_at: '2026-12-05T00:00:00.000Z',
            upgrade_level: values.upgrade_level ?? 0,
          };
          return { select: () => ({ single: async () => ({ data: row, error: null }) }) };
        },
      };
    },
  };
  return { admin, inserts: () => inserts, row: () => row };
}

function claimRequest(body) {
  return new Request('http://localhost/api/ghost-rider/chains', {
    method: 'POST',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readRes(res) {
  const body = typeof res.json === 'function' ? await res.json() : res.body;
  return { status: res.status, body };
}

test('the start route issues a session for a signed-in user', async () => {
  const { admin } = fakeChainsAdmin();
  __setServiceClientForTests(admin);
  try {
    const res = await startPOST(new Request('http://localhost/api/ghost-rider/battle/start', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token' },
    }));
    const { status, body } = await readRes(res);
    assert.equal(status, 200);
    assert.equal(body.ok, true);
    assert.equal(typeof body.session, 'string');
    assert.equal(typeof body.seed, 'number');
    assert.equal(parseBattleSession(body.session).userId, USER_ID);
  } finally {
    __resetServiceClientForTests();
  }
});

test('the claim route: a bare POST is refused and writes nothing', async () => {
  const { admin, inserts } = fakeChainsAdmin();
  __setServiceClientForTests(admin);
  try {
    const { status, body } = await readRes(await claimPOST(claimRequest(undefined)));
    assert.equal(status, 403, 'a bare POST is refused');
    assert.equal(body.ok, false);
    assert.equal(inserts(), 0, 'no row is written');
  } finally {
    __resetServiceClientForTests();
  }
});

test('the claim route: a losing transcript is refused and writes nothing', async () => {
  const { admin, inserts } = fakeChainsAdmin();
  __setServiceClientForTests(admin);
  try {
    const { issued, moves } = winnableSession();
    const losing = losingMovesFor(issued.seed) || ['chain-lash'];
    const { status, body } = await readRes(await claimPOST(claimRequest({
      session: issued.token,
      moves: losing,
    })));
    assert.equal(status, 403, 'a loss is refused');
    assert.equal(body.ok, false);
    assert.equal(inserts(), 0, 'no row is written');
  } finally {
    __resetServiceClientForTests();
  }
});

test('the claim route: a proven victory grants the chain, once', async () => {
  const { admin, inserts } = fakeChainsAdmin();
  __setServiceClientForTests(admin);
  try {
    const { issued, moves } = winnableSession();
    const first = await readRes(await claimPOST(claimRequest({ session: issued.token, moves })));
    assert.equal(first.status, 200, 'a proven win grants');
    assert.equal(first.body.ok, true);
    assert.equal(first.body.owned, true);
    assert.equal(inserts(), 1, 'exactly one row is written');
    // A replayed receipt after the grant answers "already held" —
    // and writes nothing new.
    const second = await readRes(await claimPOST(claimRequest({ session: issued.token, moves })));
    assert.equal(second.status, 200);
    assert.equal(second.body.alreadyHeld, true);
    assert.equal(inserts(), 1, 'no second row is written');
  } finally {
    __resetServiceClientForTests();
  }
});

test('the claim route: a session for another user, and a tampered one, are refused', async () => {
  const { admin, inserts } = fakeChainsAdmin();
  __setServiceClientForTests(admin);
  try {
    const { issued, moves } = winnableSession(OTHER_USER_ID);
    const foreign = await readRes(await claimPOST(claimRequest({
      session: issued.token,
      moves,
    })));
    assert.equal(foreign.status, 403, 'another user’s session is refused');
    const own = winnableSession();
    const [payloadB64, sig] = own.issued.token.split('.');
    const tampered = `${(payloadB64[0] === 'A' ? 'B' : 'A') + payloadB64.slice(1)}.${sig}`;
    const forged = await readRes(await claimPOST(claimRequest({ session: tampered, moves: own.moves })));
    assert.equal(forged.status, 403, 'a tampered session is refused');
    assert.equal(inserts(), 0, 'no row is written by either');
  } finally {
    __resetServiceClientForTests();
  }
});

// ── Static wiring: the route checks the proof before writing ────────────
test('the claim route verifies the receipt before any row is read or written', () => {
  const src = readFileSync(new URL('../app/api/ghost-rider/chains/route.js', import.meta.url), 'utf8');
  assert.ok(src.includes('verifyClaimProof(claimBody'), 'the route checks the receipt');
  assert.ok(src.indexOf('verifyClaimProof(claimBody') < src.indexOf('.insert('), 'the proof precedes the insert');
  assert.ok(src.includes('status: proof.status || 403'), 'an unproven claim is refused with 403');
  assert.ok(existsSync(new URL('../app/api/ghost-rider/battle/start/route.js', import.meta.url)), 'the battle-start route exists');
});

// ── Static wiring: the page plays on the session seed and grants after proof ─
test('the page starts the battle through the server session and plays on its seed', () => {
  const page = readFileSync(new URL('../app/ghost-rider/page.jsx', import.meta.url), 'utf8');
  assert.ok(page.includes("fetch('/api/ghost-rider/battle/start'"), 'the battle start requests a server session');
  assert.ok(page.includes('createSeededRng('), 'the seeded RNG is used');
  assert.ok(page.includes('takeTurn(b, moveId, battleRngRef.current'), 'turns play through the seeded RNG');
  assert.ok(page.includes('battleMovesRef.current.push(moveId)'), 'moves are recorded for the receipt');
});

test('the win grants the chain only after the proof claim succeeds', () => {
  const page = readFileSync(new URL('../app/ghost-rider/page.jsx', import.meta.url), 'utf8');
  const wonAt = page.indexOf("if (battle.phase === 'won')");
  assert.ok(wonAt > -1, 'the win branch exists');
  const effect = page.slice(wonAt, wonAt + 1600);
  assert.ok(effect.includes('await claimChain()'), 'the win awaits the proof claim');
  assert.ok(
    effect.indexOf('await claimChain()') < effect.indexOf('addFlamingChainItem'),
    'no local grant happens before the proof'
  );
  assert.ok(effect.includes("verdict === 'denied'"), 'a denied claim leaves no chain');
  assert.ok(!/^ *claimChain\(\);$/m.test(effect), 'the old fire-and-forget claim is gone');
});
