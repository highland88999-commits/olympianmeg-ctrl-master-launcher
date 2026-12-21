// Thanos snap law (Merlin Dec 20 2026 night): half the world,
// 40 kills / 10 minutes soul-heat cap obeyed, excess protected,
// zero allowance fizzles, 40th kill trips Omega Fury.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isThanosCharacter, snapPlan, SNAP_COOLDOWN_MS,
} from '../lib/combat/thanos-snap.js';
import { FURY_THRESHOLD, FURY_WINDOW_MS } from '../lib/soul-control/constants.js';

const NOW = 1_800_000_000_000;
const chars = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, name: `Char ${i}` }));
const kills = (n, at = NOW - 60_000) => Array.from({ length: n }, () => at);

test('Thanos detection by roster id and name', () => {
  assert.equal(isThanosCharacter('q036-thanos'), true);
  assert.equal(isThanosCharacter(null, 'Thanos'), true);
  assert.equal(isThanosCharacter('q035-wolverine', 'Wolverine'), false);
});

test('half the world, never more: 10 -> 5, 3 -> 1, Thanos excluded', () => {
  const p = snapPlan({ characters: chars(10), now: NOW, seed: 7 });
  assert.equal(p.ok, true);
  assert.equal(p.chosen, 5);
  assert.equal(p.killIds.length, 5);
  assert.equal(p.survivorIds.length, 5);
  assert.equal(p.protectedIds.length, 0);
  const p3 = snapPlan({ characters: chars(3), now: NOW, seed: 7 });
  assert.equal(p3.killIds.length, 1);
  const withThanos = snapPlan({
    characters: [{ id: 'q036-thanos', name: 'Thanos' }, ...chars(4)],
    now: NOW, seed: 7,
  });
  assert.equal(withThanos.total, 4);
  assert.ok(!withThanos.killIds.includes('q036-thanos'));
});

test('choice is deterministic for a seed, all ids accounted once', () => {
  const a = snapPlan({ characters: chars(20), now: NOW, seed: 42 });
  const b = snapPlan({ characters: chars(20), now: NOW, seed: 42 });
  assert.deepEqual(a.killIds, b.killIds);
  const all = [...a.killIds, ...a.protectedIds, ...a.survivorIds];
  assert.equal(new Set(all).size, 20);
});

test('soul-heat cap: excess chosen are protected, exact counts', () => {
  // 38 kills in window -> allowance 2; half of 10 chosen = 5,
  // so 2 dust, 3 protected, and the 40th kill trips Fury.
  const p = snapPlan({ characters: chars(10), killTimes: kills(38), now: NOW, seed: 7 });
  assert.equal(p.allowance, 2);
  assert.equal(p.killIds.length, 2);
  assert.equal(p.protectedIds.length, 3);
  assert.equal(p.furyWillTrip, true);
  assert.match(p.message, /2 of 10 turn to dust/);
  assert.match(p.message, /protects 3/);
  assert.match(p.message, /OMEGA FURY/);
});

test('under the cap no Fury: 30 in window + 5 snap = 35/40', () => {
  const p = snapPlan({ characters: chars(10), killTimes: kills(30), now: NOW, seed: 7 });
  assert.equal(p.killIds.length, 5);
  assert.equal(p.furyWillTrip, false);
  assert.match(p.message, /35\/40/);
});

test('zero allowance: snap fizzles, nobody dies, exact reason', () => {
  const p = snapPlan({
    characters: chars(10), killTimes: kills(FURY_THRESHOLD, NOW - 120_000),
    now: NOW, seed: 7,
  });
  assert.equal(p.ok, false);
  assert.equal(p.fizzle, true);
  assert.equal(p.reason, 'soul-heat-cap');
  assert.equal(p.killIds.length, 0);
  assert.equal(p.allowanceReturnsAt, NOW - 120_000 + FURY_WINDOW_MS);
  assert.match(p.message, /40\/40/);
  assert.match(p.message, /0 taken/);
});

test('old kills outside the window do not eat allowance', () => {
  const p = snapPlan({
    characters: chars(10),
    killTimes: kills(40, NOW - FURY_WINDOW_MS - 1000),
    now: NOW, seed: 7,
  });
  assert.equal(p.windowKills, 0);
  assert.equal(p.killIds.length, 5);
});

test('empty world and half-of-one fizzle honestly', () => {
  assert.equal(snapPlan({ characters: [], now: NOW }).reason, 'empty-world');
  const one = snapPlan({ characters: chars(1), now: NOW });
  assert.equal(one.reason, 'half-of-one');
  assert.equal(one.killIds.length, 0);
});

test('gauntlet cooldown blocks, then clears', () => {
  const hot = snapPlan({ characters: chars(10), lastSnapAt: NOW - 1000, now: NOW });
  assert.equal(hot.reason, 'cooldown');
  assert.equal(hot.killIds.length, 0);
  const ready = snapPlan({
    characters: chars(10), lastSnapAt: NOW - SNAP_COOLDOWN_MS - 1, now: NOW, seed: 7,
  });
  assert.equal(ready.ok, true);
  assert.equal(ready.killIds.length, 5);
});
