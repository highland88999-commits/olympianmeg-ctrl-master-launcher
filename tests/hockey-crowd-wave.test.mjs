// tests/hockey-crowd-wave.test.mjs — Hockey Round 2, order 10: the stadium
// wave. Sections of the crowd jump in sequence around the arena after a
// goal; the wave math is pure (crowdWaveLift) and the crowd builder
// exposes startWave.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crowdWaveLift } from '../lib/sports/cgi.js';

test('no lift before the wave starts or after the lap ends', () => {
  assert.equal(crowdWaveLift(0, 5, null), 0, 'never started');
  assert.equal(crowdWaveLift(0, 5, 10), 0, 'not started yet');
  assert.equal(crowdWaveLift(0, 12.6, 10), 0, 'lap over (2.5 s)');
  assert.equal(crowdWaveLift(Math.PI, 12.4, 10), 0, 'lap over even at the far side');
});

test('the wavefront travels around the arena, one lap in 2.5 s', () => {
  const start = 10;
  // At the start the front is at angle 0: the +x seats jump, the far side sits.
  assert.ok(crowdWaveLift(0, start, start) > 0.4, 'front seats jump at the start');
  assert.equal(crowdWaveLift(Math.PI, start, start), 0, 'far side sits at the start');
  // Half a lap later (1.25 s) the front is at angle π: the far side jumps.
  assert.equal(crowdWaveLift(0, start + 1.25, start), 0, 'start side sits at half a lap');
  assert.ok(crowdWaveLift(Math.PI, start + 1.25, start) > 0.4, 'far side jumps at half a lap');
  // A quarter lap: the front is at π/2 (the +z end).
  assert.ok(crowdWaveLift(Math.PI / 2, start + 0.625, start) > 0.4, '+z end jumps at a quarter lap');
  assert.equal(crowdWaveLift(-Math.PI / 2, start + 0.625, start), 0, '-z end sits at a quarter lap');
});

test('the lift peaks at the front and fades to the band edge', () => {
  const start = 0;
  const peak = crowdWaveLift(0, start, start);
  assert.ok(peak > 0.4 && peak <= 0.45, `peak lift is the full 0.45 m, got ${peak}`);
  const halfBand = crowdWaveLift(Math.PI / 12, start, start); // 15° off the front
  assert.ok(halfBand > 0 && halfBand < peak, 'lift fades off the front');
  assert.equal(crowdWaveLift(Math.PI / 3, start, start), 0, 'outside the ~30° band, no lift');
});
