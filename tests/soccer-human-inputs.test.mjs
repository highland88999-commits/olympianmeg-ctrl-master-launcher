// tests/soccer-human-inputs.test.mjs — Soccer Round 2: the engine's
// PvP humanInputs map + shirt numbers. The solo path is unchanged; the
// map path drives every isHuman player from its own input.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSoccer, stepSoccer } from '../lib/sports/soccer.js';

test('shirt numbers: the human striker wears 9, keepers wear 1', () => {
  const s = createSoccer();
  const num = (id) => s.players.find((p) => p.id === id).number;
  assert.equal(num('blue-gk'), 1);
  assert.equal(num('red-gk'), 1);
  assert.equal(num('blue-f1'), 9, 'the human striker is #9');
  assert.equal(num('blue-f2'), 10);
  assert.equal(num('red-f1'), 10);
  assert.equal(num('red-f2'), 9);
  // Every number on a team is unique.
  for (const team of ['blue', 'red']) {
    const ns = s.players.filter((p) => p.team === team).map((p) => p.number);
    assert.equal(new Set(ns).size, ns.length, `${team} numbers are unique`);
  }
});

test('humanInputs map drives both humans; solo path is untouched', () => {
  const s = createSoccer();
  s.status = 'play';
  const blueF1 = s.players.find((p) => p.id === 'blue-f1');
  const redF1 = s.players.find((p) => p.id === 'red-f1');
  redF1.isHuman = true; // the guest's striker
  const bx0 = blueF1.x;
  const rx0 = redF1.x;
  // Blue runs +x, red runs -x, for one step each.
  stepSoccer(s, 0.1, null, () => 0.5, {
    'blue-f1': { mx: 1, mz: 0, act: false },
    'red-f1': { mx: -1, mz: 0, act: false },
  });
  assert.ok(blueF1.x > bx0, 'host striker moved +x');
  assert.ok(redF1.x < rx0, 'guest striker moved -x');
  // A missing entry in the map means that human stands still.
  const s2 = createSoccer();
  s2.status = 'play';
  const r2 = s2.players.find((p) => p.id === 'red-f1');
  r2.isHuman = true;
  const rx20 = r2.x;
  stepSoccer(s2, 0.1, null, () => 0.5, { 'blue-f1': { mx: 1, mz: 0, act: false } });
  assert.equal(r2.x, rx20, 'no input for red-f1 — stands still');
});

test('solo path still drives the single human from the third argument', () => {
  const s = createSoccer();
  s.status = 'play';
  const you = s.players.find((p) => p.id === 'blue-f1');
  const x0 = you.x;
  stepSoccer(s, 0.1, { mx: 1, mz: 0, act: false }, () => 0.5);
  assert.ok(you.x > x0, 'solo input still moves the striker');
});
