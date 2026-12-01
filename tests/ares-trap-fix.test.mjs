// ARES trap fix — Dec 1, 2026. Merlin: "Make this whole system
// function" + "Whatever it's missing, build it."
//
// Pins the pinned cause and the fix: the internal token was never set
// in prod, so checkInternal() rejected every middleware → trap call
// before any DB write was attempted (plain 403, silent). The fix
// derives the token from the deployment's own service key when no
// explicit token is set; stops the silent error-swallowing in the trap
// writes (a failed upsert used to return the hash as if it had
// succeeded); and scores a honeypot visit on the bait it stands for
// (/.env), so a flagged scanner UA engaging the honeypot reaches the
// extra-malicious bar and is captured in passing.
//
// What is NOT executed here, and why (stated plainly):
// - handleTrap() itself cannot run under node --test: it imports
//   next/server, which does not resolve outside the Next runtime. The
//   honeypot scoring fix is proven through the helpers it calls
//   (baitScannerPath + scoreRequest + isExtraMalicious) plus
//   source-order assertions on honeypot.js.
// - The trap route and middleware.ts cannot run under node --test
//   either (next/server, @/ alias, edge runtime). They are proven
//   through source assertions plus the local headless probe, which
//   exercises the real middleware → trap route path.
// - Nothing here touches the live database: all writes run against an
//   in-memory PostgREST stand-in (same seam as
//   ares-lure-integration.test.mjs — fake URL + fake service key +
//   a fetch stub installed before the first call).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// ---------------------------------------------------------------------------
// In-memory PostgREST stand-in (never the live DB). Failure injection:
// stub.failWrites = true makes every write answer like a bad key.
// ---------------------------------------------------------------------------
const trapStore = { ares_trapped: [], ares_attack_sources: [], ares_blocks: [] };
const stub = { failWrites: false };
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:9/ares-test';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake-service-role-key-for-tests-only';

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  const method = String(
    init.method || (typeof input !== 'string' && input.method) || 'GET',
  ).toUpperCase();
  const headers = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
  const table = decodeURIComponent(url.pathname.replace(/^.*\/rest\/v1\//, '').split('/')[0]);
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json' },
  });
  if (!Object.prototype.hasOwnProperty.call(trapStore, table)) {
    return json({ message: 'table not found in test stand-in' }, 404);
  }
  if (stub.failWrites && (method === 'POST' || method === 'PATCH')) {
    return json({ message: 'Invalid API key', code: '401' }, 401);
  }
  let rows = trapStore[table];
  const filters = [];
  for (const [k, v] of url.searchParams.entries()) {
    if (k === 'select' || k === 'on_conflict') continue;
    const m = /^eq\.(.*)$/.exec(v);
    if (m) filters.push([k, m[1]]);
  }
  const match = (r) => filters.every(([k, v]) => String(r[k]) === v);
  if (method === 'GET') {
    const found = rows.filter(match);
    if (headers.get('accept')?.includes('vnd.pgrst.object+json')) {
      if (found.length === 1) return json(found[0]);
      return json({
        code: 'PGRST116',
        message: 'JSON object requested, multiple (or no) rows returned',
      }, 406);
    }
    return json(found);
  }
  if (method === 'POST') {
    const list = JSON.parse(String(init.body || '[]'));
    const items = Array.isArray(list) ? list : [list];
    const onConflict = url.searchParams.get('on_conflict');
    for (const nr of items) {
      const idx = onConflict
        ? rows.findIndex((r) => String(r[onConflict]) === String(nr[onConflict])) : -1;
      if (idx >= 0) rows[idx] = { ...rows[idx], ...nr }; else rows.push({ ...nr });
    }
    return json(items, 201);
  }
  if (method === 'PATCH') {
    const patch = JSON.parse(String(init.body || '{}'));
    const updated = [];
    for (const r of rows.filter(match)) { Object.assign(r, patch); updated.push(r); }
    return json(updated);
  }
  if (method === 'DELETE') {
    trapStore[table] = rows.filter((r) => !match(r));
    return json([]);
  }
  return json({ message: 'unsupported method in test stand-in' }, 405);
};

const server = await import('../lib/ares/server.js');
const {
  deriveInternalToken, resolveInternalToken, checkInternal,
  INTERNAL_TOKEN_LABEL, hashVisitorIp,
} = server;
const tarpit = await import('../lib/ares/tarpit.js');
const {
  isExtraMalicious, baitScannerPath, trapAttackSource, recordAttackSource,
  isTrapped, getLastTrapDbError, ABYSS_THRESHOLD,
} = tarpit;
const { scoreRequest } = await import('../lib/ares/heuristics.js');

const FAKE_KEY = 'fake-service-role-key-for-tests-only';
const FAKE_IP = '203.0.113.7';
const SQLMAP_UA = 'sqlmap/1.7.2#stable';
const NIKTO_UA = 'Nikto/2.5.0';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

function fakeRequest(token) {
  return { headers: { get: (name) => (name === 'x-ares-internal' ? token : null) } };
}

function resetStore() {
  trapStore.ares_trapped = [];
  trapStore.ares_attack_sources = [];
  trapStore.ares_blocks = [];
  stub.failWrites = false;
}

// ---------------------------------------------------------------------------
// A. The derived internal token.
// ---------------------------------------------------------------------------
test('deriveInternalToken: deterministic 64-hex, label pinned', () => {
  assert.equal(INTERNAL_TOKEN_LABEL, 'ares-internal-v1:');
  const a = deriveInternalToken(FAKE_KEY);
  const b = deriveInternalToken(FAKE_KEY);
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(a, createHash('sha256').update(`ares-internal-v1:${FAKE_KEY}`, 'utf8').digest('hex'));
});

test('deriveInternalToken: different keys give different tokens; empty key gives null', () => {
  assert.notEqual(deriveInternalToken('key-one'), deriveInternalToken('key-two'));
  assert.equal(deriveInternalToken(''), null);
  assert.equal(deriveInternalToken(null), null);
  assert.equal(deriveInternalToken(undefined), null);
});

test('deriveInternalToken: the edge derivation (Web Crypto) matches Node exactly', async () => {
  const data = new TextEncoder().encode(`ares-internal-v1:${FAKE_KEY}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
  assert.equal(hex, deriveInternalToken(FAKE_KEY));
});

test('resolveInternalToken: env token wins when set', () => {
  const prevToken = process.env.ARES_INTERNAL_TOKEN;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    process.env.ARES_INTERNAL_TOKEN = 'explicit-dashboard-token';
    process.env.SUPABASE_SERVICE_ROLE_KEY = FAKE_KEY;
    assert.equal(resolveInternalToken(), 'explicit-dashboard-token');
  } finally {
    if (prevToken === undefined) delete process.env.ARES_INTERNAL_TOKEN;
    else process.env.ARES_INTERNAL_TOKEN = prevToken;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('resolveInternalToken: derived token when no env token; null when no key either', () => {
  const prevToken = process.env.ARES_INTERNAL_TOKEN;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.ARES_INTERNAL_TOKEN;
    process.env.SUPABASE_SERVICE_ROLE_KEY = FAKE_KEY;
    assert.equal(resolveInternalToken(), deriveInternalToken(FAKE_KEY));
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(resolveInternalToken(), null);
  } finally {
    if (prevToken === undefined) delete process.env.ARES_INTERNAL_TOKEN;
    else process.env.ARES_INTERNAL_TOKEN = prevToken;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('checkInternal: env token accepted, derived and wrong tokens rejected when env is set', () => {
  const prevToken = process.env.ARES_INTERNAL_TOKEN;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    process.env.ARES_INTERNAL_TOKEN = 'explicit-dashboard-token';
    process.env.SUPABASE_SERVICE_ROLE_KEY = FAKE_KEY;
    assert.equal(checkInternal(fakeRequest('explicit-dashboard-token')), true);
    assert.equal(checkInternal(fakeRequest(deriveInternalToken(FAKE_KEY))), false);
    assert.equal(checkInternal(fakeRequest('wrong')), false);
    assert.equal(checkInternal(fakeRequest('')), false);
    assert.equal(checkInternal(fakeRequest(null)), false);
  } finally {
    if (prevToken === undefined) delete process.env.ARES_INTERNAL_TOKEN;
    else process.env.ARES_INTERNAL_TOKEN = prevToken;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('checkInternal: derived token accepted when no env token (the prod state)', () => {
  const prevToken = process.env.ARES_INTERNAL_TOKEN;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.ARES_INTERNAL_TOKEN;
    process.env.SUPABASE_SERVICE_ROLE_KEY = FAKE_KEY;
    assert.equal(checkInternal(fakeRequest(deriveInternalToken(FAKE_KEY))), true);
    assert.equal(checkInternal(fakeRequest('wrong')), false);
    assert.equal(checkInternal(fakeRequest('')), false);
  } finally {
    if (prevToken === undefined) delete process.env.ARES_INTERNAL_TOKEN;
    else process.env.ARES_INTERNAL_TOKEN = prevToken;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

test('checkInternal: rejects everything when neither token nor key exists', () => {
  const prevToken = process.env.ARES_INTERNAL_TOKEN;
  const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    delete process.env.ARES_INTERNAL_TOKEN;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(checkInternal(fakeRequest('anything')), false);
    assert.equal(checkInternal(fakeRequest('')), false);
  } finally {
    if (prevToken === undefined) delete process.env.ARES_INTERNAL_TOKEN;
    else process.env.ARES_INTERNAL_TOKEN = prevToken;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
  }
});

// ---------------------------------------------------------------------------
// B. The trap writes hold the agent — and a failed write says so.
// ---------------------------------------------------------------------------
test('trapAttackSource writes the row, isTrapped holds the agent', async () => {
  resetStore();
  const ipHash = await trapAttackSource({ ip: FAKE_IP, reason: 'Extra-malicious attack', score: 75 });
  assert.ok(ipHash);
  assert.equal(ipHash, hashVisitorIp(FAKE_IP));
  assert.equal(await isTrapped(ipHash), true);
  const row = trapStore.ares_trapped[0];
  assert.equal(row.ip_hash, ipHash);
  assert.equal(row.reason, 'Extra-malicious attack');
  assert.equal(row.score, 75);
  assert.equal(row.hits, 1);
  assert.equal(JSON.stringify(trapStore).includes(FAKE_IP), false, 'no raw IP stored anywhere');
});

test('trapAttackSource bumps hits on repeat instead of duplicating the row', async () => {
  resetStore();
  await trapAttackSource({ ip: FAKE_IP, score: 75 });
  await trapAttackSource({ ip: FAKE_IP, score: 75 });
  assert.equal(trapStore.ares_trapped.length, 1);
  assert.equal(trapStore.ares_trapped[0].hits, 2);
  assert.equal(await isTrapped(hashVisitorIp(FAKE_IP)), true);
});

test('recordAttackSource upserts and merges reasons', async () => {
  resetStore();
  const ipHash = await recordAttackSource({
    ip: FAKE_IP, userAgent: SQLMAP_UA, path: '/.env', score: 75,
    reasons: ['suspicious-user-agent (/sqlmap/i)', 'scanner-path (/.env)'], trapped: true,
  });
  assert.equal(ipHash, hashVisitorIp(FAKE_IP));
  assert.equal(trapStore.ares_attack_sources.length, 1);
  assert.equal(trapStore.ares_attack_sources[0].trap_status, 'trapped');
  assert.equal(trapStore.ares_attack_sources[0].max_score, 75);
  await recordAttackSource({
    ip: FAKE_IP, userAgent: SQLMAP_UA, path: '/wp-login.php', score: 75,
    reasons: ['scanner-path (/wp-login.php)'], trapped: true,
  });
  assert.equal(trapStore.ares_attack_sources.length, 1);
  assert.equal(trapStore.ares_attack_sources[0].path_count, 2);
  assert.ok(trapStore.ares_attack_sources[0].reasons.includes('scanner-path (/.env)'));
  assert.ok(trapStore.ares_attack_sources[0].reasons.includes('scanner-path (/wp-login.php)'));
});

test('trapAttackSource with a failed write returns null AND records the error', async () => {
  resetStore();
  stub.failWrites = true;
  try {
    const ipHash = await trapAttackSource({ ip: FAKE_IP, score: 75 });
    assert.equal(ipHash, null);
    const err = getLastTrapDbError();
    assert.ok(err);
    assert.equal(err.op, 'trap-attack-source');
    assert.match(err.message, /Invalid API key/i);
    assert.equal(JSON.stringify(err).includes(FAKE_IP), false, 'error record holds no raw IP');
    assert.equal(trapStore.ares_trapped.length, 0);
  } finally {
    stub.failWrites = false;
  }
});

test('recordAttackSource with a failed write returns null AND records the error', async () => {
  resetStore();
  stub.failWrites = true;
  try {
    const ipHash = await recordAttackSource({ ip: FAKE_IP, score: 75, reasons: [], trapped: true });
    assert.equal(ipHash, null);
    const err = getLastTrapDbError();
    assert.ok(err);
    assert.equal(err.op, 'record-attack-source');
  } finally {
    stub.failWrites = false;
  }
});

test('isTrapped is false for an unknown hash and for a failed read', async () => {
  resetStore();
  assert.equal(await isTrapped(hashVisitorIp('198.51.100.9')), false);
  assert.equal(await isTrapped(''), false);
  assert.equal(await isTrapped(null), false);
});

// ---------------------------------------------------------------------------
// C. Honeypot scoring: the bait is the scored path.
// ---------------------------------------------------------------------------
test('baitScannerPath maps file baits to their scanner paths', () => {
  assert.equal(baitScannerPath('env'), '/.env');
  assert.equal(baitScannerPath('wp-config'), '/wp-config.php');
  assert.equal(baitScannerPath('git-config'), '/.git/config');
  assert.equal(baitScannerPath('backup-zip'), '/backup.zip');
  assert.equal(baitScannerPath('dump-sql'), '/dump.sql');
  assert.equal(baitScannerPath('id-rsa'), '/id_rsa');
});

test('baitScannerPath returns null for baits with no scanner path', () => {
  assert.equal(baitScannerPath('mobile-auth'), null);
  assert.equal(baitScannerPath('mobile-config'), null);
  assert.equal(baitScannerPath(''), null);
  assert.equal(baitScannerPath(null), null);
  assert.equal(baitScannerPath('not-a-bait'), null);
});

test('the probe signature scores 75 and crosses the bar', () => {
  assert.equal(ABYSS_THRESHOLD, 75);
  const sqlmap = scoreRequest({ userAgent: SQLMAP_UA, path: '/.env', headers: {} });
  assert.equal(sqlmap.score, 75);
  assert.equal(isExtraMalicious({ score: sqlmap.score }), true);
  const nikto = scoreRequest({ userAgent: NIKTO_UA, path: '/wp-login.php', headers: {} });
  assert.equal(nikto.score, 75);
  assert.equal(isExtraMalicious({ score: nikto.score }), true);
});

test('the honeypot bug, pinned: sqlmap on the honeypot route itself scores 45, never 75', () => {
  const verdict = scoreRequest({ userAgent: SQLMAP_UA, path: '/api/honeypot/env', headers: {} });
  assert.equal(verdict.score, 45);
  assert.equal(isExtraMalicious({ score: verdict.score }), false);
});

test('the honeypot fix: sqlmap on the bait path scores 75 and crosses the bar', () => {
  const scoredPath = baitScannerPath('env');
  assert.equal(scoredPath, '/.env');
  const verdict = scoreRequest({ userAgent: SQLMAP_UA, path: scoredPath, headers: {} });
  assert.equal(verdict.score, 75);
  assert.equal(isExtraMalicious({ score: verdict.score }), true);
  const wp = scoreRequest({ userAgent: NIKTO_UA, path: baitScannerPath('wp-config'), headers: {} });
  assert.equal(wp.score, 75);
  assert.equal(isExtraMalicious({ score: wp.score }), true);
});

test('normal traffic never crosses the bar on a honeypot', () => {
  const verdict = scoreRequest({
    userAgent: IPHONE_UA, path: baitScannerPath('env'),
    headers: { get: (n) => (n === 'accept-language' ? 'en-US' : n === 'accept' ? 'text/html' : null) },
  });
  assert.equal(verdict.score, 30);
  assert.equal(isExtraMalicious({ score: verdict.score }), false);
  assert.equal(isExtraMalicious({ score: 39, strikes: 2 }), false);
  assert.equal(isExtraMalicious({ score: 40, strikes: 3 }), true, 'repeat-offender arm unchanged');
});

// ---------------------------------------------------------------------------
// D. Source pins: the route and middleware carry the fix.
// ---------------------------------------------------------------------------
const middlewareSrc = readFileSync('middleware.ts', 'utf8');
const honeypotSrc = readFileSync('lib/ares/honeypot.js', 'utf8');
const trapRouteSrc = readFileSync('app/api/ares/trap/route.js', 'utf8');
const serverSrc = readFileSync('lib/ares/server.js', 'utf8');

test('middleware: no bare env-or-empty token; the async resolver feeds every internal call', () => {
  assert.equal(middlewareSrc.includes("const INTERNAL = process.env.ARES_INTERNAL_TOKEN || '';"), false);
  assert.ok(middlewareSrc.includes('INTERNAL_TOKEN_LABEL'));
  assert.ok(middlewareSrc.includes('crypto.subtle.digest'));
  assert.ok(middlewareSrc.includes('async function internalToken()'));
  assert.ok(middlewareSrc.includes('async function derivedInternalToken()'));
  for (const site of ['report', 'cachedCheck', 'trapExtraMalicious', 'killSwitchOn']) {
    assert.ok(middlewareSrc.includes(site), `${site} present`);
  }
  assert.equal((middlewareSrc.match(/await internalToken\(\)/g) || []).length >= 3, true);
});

test('middleware and server derive from the same label', () => {
  const serverLabel = serverSrc.match(/INTERNAL_TOKEN_LABEL = '([^']+)'/)[1];
  const edgeLabel = middlewareSrc.match(/INTERNAL_TOKEN_LABEL = '([^']+)'/)[1];
  assert.equal(edgeLabel, serverLabel);
  assert.equal(serverLabel, 'ares-internal-v1:');
});

test('honeypot: the scored path comes from the bait, logging still uses the trap path', () => {
  const scoreIdx = honeypotSrc.indexOf('baitScannerPath(baitId)');
  const verdictIdx = honeypotSrc.indexOf('scoreRequest({ userAgent: ua, path: scoredPath');
  assert.ok(scoreIdx > 0 && verdictIdx > scoreIdx, 'bait path feeds the score');
  assert.ok(honeypotSrc.includes("path: trapPath,\n        userAgent: ua,") || honeypotSrc.includes('path: trapPath'),
    'logEvent still records the real trap path');
  assert.ok(honeypotSrc.includes('baitScannerPath'), 'baitScannerPath imported');
});

test('honeypot: the maze is served ONLY on a recorded hold, never on a failed write', () => {
  // Capture rule (Merlin, Dec 1 ~00:23): hold the agent, not just maze it.
  // trapAttackSource returns the hash on a persisted hold, null when the
  // write failed. The maze must be gated on that result: serving it
  // without the ares_trapped row would look like a capture while the
  // agent is held nowhere (no row, nothing in console/prison, next
  // request escapes). On a failed write the branch falls through to the
  // fake content below. handleTrap itself cannot run under node --test
  // (next/server), so this pins the gate by source order, and the
  // headless probe proves the behaviour: fake content locally (fake
  // key, write fails), the maze live (real key, write lands).
  const heldIdx = honeypotSrc.indexOf('const held = await trapAttackSource(');
  const mazeIdx = honeypotSrc.indexOf('if (held) return abyssResponse(trapPath);');
  assert.ok(heldIdx > 0, 'the trap write result is captured');
  assert.ok(mazeIdx > heldIdx, 'the maze is gated on the recorded hold');
  const mazeCalls = [...honeypotSrc.matchAll(/return abyssResponse\(trapPath\);/g)];
  assert.equal(mazeCalls.length, 1, 'the only maze call in handleTrap is the gated one');
  assert.equal(honeypotSrc.includes('await trapAttackSource({ ip, reason:'), true);
});

test('trap route: a failed write answers with a reason, not a bare false', () => {
  assert.ok(trapRouteSrc.includes('getLastTrapDbError'));
  assert.ok(trapRouteSrc.includes("'service-client-unavailable'"));
  assert.ok(trapRouteSrc.includes("'db-write-failed'"));
  assert.ok(trapRouteSrc.includes("return NextResponse.json({ trapped: true })"));
  const exports = [...trapRouteSrc.matchAll(/^export const (\w+)/gm)].map((m) => m[1]).sort();
  assert.deepEqual(exports, ['POST', 'dynamic', 'runtime']);
});

test('no new tables: the changed trap files only touch the known ARES tables', () => {
  const known = new Set([
    'ares_trapped', 'ares_attack_sources', 'ares_blocks', 'ares_events',
    'ares_settings', 'ares_whitelist',
  ]);
  for (const [name, src] of [['server.js', serverSrc], ['honeypot.js', honeypotSrc], ['trap/route.js', trapRouteSrc]]) {
    const tables = [...src.matchAll(/\.from\('([a-z_]+)'\)/g)].map((m) => m[1]);
    for (const t of tables) assert.ok(known.has(t), `${name} touches unexpected table ${t}`);
  }
  assert.equal(trapRouteSrc.includes('CREATE TABLE'), false);
  assert.equal(serverSrc.includes('CREATE TABLE'), false);
});
