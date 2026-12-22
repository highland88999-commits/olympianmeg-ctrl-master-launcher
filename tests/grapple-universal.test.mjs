// Universal grapple (Merlin Dec 21 2026): 200 m, dual tethers,
// persistent orb placement, no overlaps at phone sizes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAPPLE_RANGE_M, GRAPPLE_ORB, grappleOrbTap, grappleNextThrow,
  grappleStateAfter, grappleRangeDecision, grappleDistanceLabel,
} from '../lib/world/grapple.js';
import { hudRects, rectsOverlap } from '../lib/world/hud-layout.js';

test('reach is exactly 200 m', () => {
  assert.equal(GRAPPLE_RANGE_M, 200);
  assert.equal(grappleRangeDecision(200), 'hit');
  assert.equal(grappleRangeDecision(200.01), 'too-far');
  assert.equal(grappleDistanceLabel(150), '150 m / 200 m');
});
test('orb tap: arm, disarm, release, cooldown', () => {
  assert.equal(grappleOrbTap({}), 'arm');
  assert.equal(grappleOrbTap({ armed: true }), 'disarm');
  assert.equal(grappleOrbTap({ flying: true }), 'release');
  assert.equal(grappleOrbTap({ pulling: true }), 'release');
  assert.equal(grappleOrbTap({ cooling: true }), 'cooldown');
  assert.deepEqual(grappleStateAfter({}, 'arm').armed, true);
  assert.equal(grappleStateAfter({ pulling: true }, 'release').cooling, true);
});
test('dual tethers alternate while pulling', () => {
  assert.equal(grappleNextThrow({}), 'main');
  assert.equal(grappleNextThrow({ pulling: true }), 'alt');
  assert.equal(grappleNextThrow({ pulling: true, altFlying: true }), 'release');
});
test('GRAPPLE orb overlaps nothing at phone sizes', () => {
  for (const [w, h] of [[390, 844], [390, 660]]) {
    const r = hudRects(w, h);
    assert.equal(r.grapple.w, GRAPPLE_ORB.size);
    for (const [name, rect] of Object.entries(r)) {
      if (name === 'grapple') continue;
      assert.equal(rectsOverlap(r.grapple, rect), false, `grapple overlaps ${name} at ${w}x${h}`);
    }
  }
});
