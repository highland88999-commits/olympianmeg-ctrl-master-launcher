// tests/dk-hero-leaderboard.test.mjs
// DK Hero global leaderboard (Merlin Dec 24 2026: "Add a global
// leaderboard please"): pure board law, API route + Supabase table
// wiring, honest offline fallback, page panels + save-score flow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { topEntries, validateScore, BOARD_LIMIT } from '../lib/dk-hero/board.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('board ranks by score, then level, then earliest run, capped at top 10', () => {
  const rows = [
    { username: 'B', score: 500, level: 2, created_at: '2026-12-24T02:00:00Z' },
    { username: 'A', score: 900, level: 1, created_at: '2026-12-24T03:00:00Z' },
    { username: 'C', score: 500, level: 4, created_at: '2026-12-24T04:00:00Z' },
    { username: 'D', score: 500, level: 4, created_at: '2026-12-24T01:00:00Z' },
    { username: '', score: 99999, level: 9 },
    { username: 'E', score: -5, level: 1 },
    null,
  ];
  const top = topEntries(rows);
  assert.deepEqual(top.map((e) => e.username), ['A', 'D', 'C', 'B']);
  assert.equal(BOARD_LIMIT, 10);
  const many = Array.from({ length: 25 }, (_, i) => ({ username: `H${i}`, score: i, level: 1 }));
  assert.equal(topEntries(many).length, 10);
  assert.equal(topEntries(many)[0].score, 24);
});

test('validateScore accepts a real run and refuses junk', () => {
  assert.deepEqual(validateScore({ username: ' Merlin ', score: 1250, level: 3 }), {
    ok: true, username: 'Merlin', score: 1250, level: 3,
  });
  assert.equal(validateScore({ username: '', score: 10, level: 1 }).ok, false);
  assert.equal(validateScore({ username: 'x'.repeat(25), score: 10, level: 1 }).ok, false);
  assert.equal(validateScore({ username: 'A', score: -1, level: 1 }).ok, false);
  assert.equal(validateScore({ username: 'A', score: 10.5, level: 1 }).ok, false);
  assert.equal(validateScore({ username: 'A', score: 10, level: 0 }).ok, false);
  assert.equal(validateScore(null).ok, false);
});

test('API route serves the Supabase table with honest offline state', () => {
  const route = read('app/api/dk-hero/leaderboard/route.js');
  assert.match(route, /from\('dk_hero_leaderboard'\)/);
  assert.match(route, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(route, /offline: true/);
  assert.match(route, /status: 503/);
  assert.match(route, /export const GET = apiGuard/);
  assert.match(route, /export const POST = apiGuard/);
  // Route modules export handlers/config only — no stray consts.
  const stray = route.match(/^export const (?!GET|POST|dynamic|revalidate|runtime|fetchCache|preferredRegion|maxDuration)\w+/gm);
  assert.equal(stray, null);
});

test('SQL creates the table idempotently with RLS deny-all', () => {
  const sql = read('supabase/dk-hero-leaderboard.sql');
  assert.match(sql, /create table if not exists public\.dk_hero_leaderboard/);
  assert.match(sql, /enable row level security/);
  assert.doesNotMatch(sql, /create policy/i);
  assert.match(sql, /dk_hero_leaderboard_rank_idx/);
});

test('client tries global first, queues offline, never fakes global', () => {
  const client = read('lib/dk-hero/leaderboard.js');
  assert.match(client, /\/api\/dk-hero\/leaderboard/);
  assert.match(client, /dk_hero_pending_scores/);
  assert.match(client, /source: 'local', entries, offline: true/);
  assert.match(client, /source: 'global', entries, offline: false/);
});

test('page shows the board on title and game over, saves the run once', () => {
  const page = read('app/dk-hero/page.jsx');
  assert.match(page, /from '@\/lib\/dk-hero\/leaderboard'/);
  assert.equal((page.match(/<LeaderboardPanel board=\{board\} \/>/g) || []).length, 2);
  assert.match(page, /Global leaderboard/);
  assert.match(page, /Save score/);
  assert.match(page, /submitScore\(\{ username: clean, score: hud\.score, level: hud\.levelNum \}\)/);
  assert.match(page, /submittedRef\.current = true/);
  // Name typing must not drive the hero.
  assert.match(page, /e\.target\.tagName === 'INPUT'/);
  assert.ok(existsSync(new URL('../lib/dk-hero/board.js', import.meta.url)));
});
