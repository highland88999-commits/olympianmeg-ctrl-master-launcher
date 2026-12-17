/* Trampoline credit + leaderboard + upgrade wraps (Dec 16 2026).
 * Run: node --test tests/trampoline-credit.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  trampolineGoldFor,
  trampolineScore,
  trampolineRunPlausible,
  TRAMPOLINE_REWARD_FLAGGED,
} from '../lib/trampoline/reward.js';
import { validateTrampolineScore, topTrampolineEntries } from '../lib/trampoline/leaderboard.js';
import { TRAMPOLINE_WRAPS } from '../lib/trampoline/wraps.js';
import { END_WRAPS, endActionFace } from '../lib/games/end-wraps.js';

test('gold derived from score, capped, flagged', () => {
  assert.equal(trampolineScore({ peak: 240, stars: 10 }), 490);
  assert.equal(trampolineGoldFor({ peak: 240, stars: 10 }), 122);
  assert.equal(trampolineGoldFor({ peak: 265, stars: 80 }), TRAMPOLINE_REWARD_FLAGGED.capPerRun);
  assert.equal(trampolineGoldFor({ peak: 0, stars: 0 }), 0);
  assert.equal(TRAMPOLINE_REWARD_FLAGGED.flagged, true);
});

test('plausibility: victory needs the gate, claims bounded', () => {
  assert.equal(trampolineRunPlausible({ peak: 240, stars: 5, bounces: 60, seconds: 90, victory: true }), true);
  assert.equal(trampolineRunPlausible({ peak: 120, stars: 5, bounces: 60, seconds: 90, victory: true }), false);
  assert.equal(trampolineRunPlausible({ peak: 240, stars: 5, bounces: 2, seconds: 90, victory: true }), false);
  assert.equal(trampolineRunPlausible({ peak: 999, stars: 5, bounces: 60, seconds: 90 }), false);
  assert.equal(trampolineRunPlausible({ peak: 50, stars: 3, bounces: 20, seconds: 40 }), true);
});

test('leaderboard validation recomputes score server-side', () => {
  const v = validateTrampolineScore({ username: ' Merlin ', peak: 240, stars: 10, bounces: 60, seconds: 90, victory: true, score: 999999 });
  assert.equal(v.ok, true);
  assert.equal(v.entry.score, 490);
  assert.equal(v.entry.username, 'Merlin');
  assert.equal(validateTrampolineScore({ username: '', peak: 10, stars: 0, bounces: 5, seconds: 20 }).ok, false);
  assert.deepEqual(topTrampolineEntries([{ username: 'A', score: 5, peak: 5 }, { username: 'B', score: 9, peak: 9 }]).map((e) => e.username), ['B', 'A']);
});

test('upgrade wraps registered: trampoline sections + EndScreen', () => {
  for (const id of ['tramp-sky-sunset', 'tramp-cloud-edge', 'tramp-platform-gold', 'tramp-letter-wrap', 'tramp-hud-pill', 'tramp-orb-share', 'tramp-board-panel']) {
    assert.ok(TRAMPOLINE_WRAPS[id], id);
    assert.match(TRAMPOLINE_WRAPS[id].path, /^\/textures\/trampoline\//);
  }
  for (const id of ['end-stat-card', 'end-reward-card', 'end-letter-wrap', 'end-orb-share']) {
    assert.ok(END_WRAPS[id], id);
  }
  assert.equal(endActionFace('share'), 'end-orb-share');
});

test('page wires credit + share, no coming-soon share, compact info', () => {
  const page = readFileSync(new URL('../app/trampoline/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /\/api\/trampoline\/complete/);
  assert.match(page, /navigator\.share/);
  assert.match(page, /id: 'share', label: 'Share run', onSelect: true/);
  assert.doesNotMatch(page, /no handler yet/);
  assert.match(page, /fontVariantNumeric: 'tabular-nums'/);
  assert.match(page, /Steer with the orbs · grab stars/);
  const sql = readFileSync(new URL('../supabase/trampoline-leaderboard.sql', import.meta.url), 'utf8');
  assert.match(sql, /STAGED/);
  assert.match(sql, /create table if not exists public\.trampoline_leaderboard/);
});
