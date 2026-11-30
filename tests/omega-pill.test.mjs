// tests/omega-pill.test.mjs — Soccer Round: portal name pills must never
// cover the header. omegaPillScale (lib/sports/omega.js) shrinks the
// billboarded name pill + Ω glyph as the walker closes in: full size at
// 9 m and beyond, down to a 0.22 floor up close.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { omegaPillScale, OMEGA_PILL_FULL_DIST, OMEGA_PILL_MIN_SCALE } from '../lib/sports/omega.js';

describe('omegaPillScale', () => {
  it('is full size at and beyond the full distance', () => {
    assert.equal(omegaPillScale(OMEGA_PILL_FULL_DIST), 1);
    assert.equal(omegaPillScale(20), 1);
    assert.equal(omegaPillScale(100), 1);
  });
  it('shrinks linearly as the walker closes in', () => {
    assert.ok(Math.abs(omegaPillScale(4.5) - 0.5) < 1e-9, `half distance should be half scale, got ${omegaPillScale(4.5)}`);
    assert.ok(omegaPillScale(6) > omegaPillScale(3));
  });
  it('never goes below the floor, even pressed against the portal', () => {
    // d=2 is 2/9 = 0.222, just above the floor; d<=1 clamps to the floor.
    assert.ok(omegaPillScale(2) >= OMEGA_PILL_MIN_SCALE && omegaPillScale(2) < 0.23,
      `d=2 should sit just above the floor, got ${omegaPillScale(2)}`);
    assert.equal(omegaPillScale(1), OMEGA_PILL_MIN_SCALE);
    assert.equal(omegaPillScale(0), OMEGA_PILL_MIN_SCALE);
    assert.equal(omegaPillScale(-5), OMEGA_PILL_MIN_SCALE);
  });
  it('handles a missing distance without blowing up', () => {
    assert.equal(omegaPillScale(undefined), OMEGA_PILL_MIN_SCALE);
    assert.equal(omegaPillScale(NaN), OMEGA_PILL_MIN_SCALE);
  });
});
