// tests/dec28-land-dead-entry.test.mjs — Land of the Dead entry
// kicked Merlin home (Dec 28, 2026 footage, entered via the
// Portals menu). Root cause: leaving through the floor return
// portal saves the walker's pose ON the portal (pose persistence
// saves on unregister); the next entry restores that pose inside
// the portal's walk-onto trigger, and the old
// fire-on-first-inside-frame check returned him instantly — with
// no drop origin (Portals-menu entry) that is the Portals/home
// fallback (/?concourse=1&portals3d=1). The Hell portal wore the
// same shape. Fix: arm-on-exit portal entry guard (only a genuine
// walk-in fires) on both portals + a restore landing inside
// either trigger starts at the Arrival Field spawn.
// Run: node tests/dec28-land-dead-entry.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FLOOR_DROP_RETURN_TRIGGER_RADIUS,
  PORTAL_ENTRY_GRACE_MS,
  createPortalEntryGuard,
  isInReturnPortalTrigger,
  portalEntryGuardShouldFire,
  returnRouteForOrigin,
} from '../lib/world/floor-drop.js';

const RETURN_POS = { x: 0, z: -10 }; // RETURN_PORTAL_POS, lib/land-of-the-dead/world.js
const SPAWN = { x: 0, z: 0 };

test('the kick-home chain: no origin returns to Portals/home', () => {
  assert.equal(returnRouteForOrigin(null), '/?concourse=1&portals3d=1');
});

test('trigger geometry: spawn is outside, portal centre is inside', () => {
  assert.equal(isInReturnPortalTrigger(SPAWN.x, SPAWN.z, RETURN_POS), false);
  assert.equal(isInReturnPortalTrigger(0, -10, RETURN_POS), true);
  assert.equal(
    isInReturnPortalTrigger(0, -10 + FLOOR_DROP_RETURN_TRIGGER_RADIUS - 0.01, RETURN_POS),
    true);
  assert.equal(
    isInReturnPortalTrigger(0, -10 + FLOOR_DROP_RETURN_TRIGGER_RADIUS + 0.01, RETURN_POS),
    false);
  assert.equal(isInReturnPortalTrigger(NaN, 0, RETURN_POS), false);
  assert.equal(isInReturnPortalTrigger(0, 0, null), false);
});

test('arriving inside never fires (the footage bug)', () => {
  const g = createPortalEntryGuard();
  // Restored on the portal: inside from the first frame, forever.
  for (let t = 0; t <= 10000; t += 16) {
    assert.equal(portalEntryGuardShouldFire(g, true, t), false, `t=${t}`);
  }
});

test('restore landing a frame after an outside observation never fires', () => {
  const g = createPortalEntryGuard();
  assert.equal(portalEntryGuardShouldFire(g, false, 0), false); // spawn frame arms
  // Saved pose lands inside within the entry grace: disarmed, no kick.
  assert.equal(portalEntryGuardShouldFire(g, true, 100), false);
  for (let t = 116; t <= 5000; t += 16) {
    assert.equal(portalEntryGuardShouldFire(g, true, t), false, `t=${t}`);
  }
});

test('a genuine walk-in fires once, then needs exit + re-entry', () => {
  const g = createPortalEntryGuard();
  assert.equal(portalEntryGuardShouldFire(g, false, 0), false);
  // Spawn (0,0) to trigger edge (z=-7) at 6 m/s = 1.17 s > grace.
  assert.ok(PORTAL_ENTRY_GRACE_MS < 1170, 'grace inside the spawn walk');
  assert.equal(portalEntryGuardShouldFire(g, true, 1200), true);
  assert.equal(portalEntryGuardShouldFire(g, true, 1216), false); // once only
  assert.equal(portalEntryGuardShouldFire(g, false, 2000), false); // step out: re-arm
  assert.equal(portalEntryGuardShouldFire(g, true, 2600), true); // walk back in
});

test('standing on the portal after entry, then out and back, works', () => {
  const g = createPortalEntryGuard();
  assert.equal(portalEntryGuardShouldFire(g, true, 0), false); // restored inside
  assert.equal(portalEntryGuardShouldFire(g, false, 3000), false); // walks off
  assert.equal(portalEntryGuardShouldFire(g, true, 4000), true); // returns on purpose
});

test('missing guard never fires', () => {
  assert.equal(portalEntryGuardShouldFire(null, true, 99999), false);
});

test('source pins: both portals use the guard, restore sanitizes', () => {
  const floorDrop = readFileSync(
    new URL('../components/world/FloorDrop.jsx', import.meta.url), 'utf8');
  assert.match(floorDrop, /createPortalEntryGuard/);
  assert.match(floorDrop, /portalEntryGuardShouldFire/);
  assert.match(floorDrop, /isInReturnPortalTrigger\(p\.x, p\.z, pos\)/);
  assert.doesNotMatch(floorDrop, /returnedRef/);
  // Explicit tap return untouched.
  assert.match(floorDrop, /onClick=\{onReturn\}/);

  const world3d = readFileSync(
    new URL('../app/land-of-the-dead/world3d.js', import.meta.url), 'utf8');
  assert.match(world3d, /createPortalEntryGuard/);
  assert.match(world3d, /isInHellPortal\(p\.x, p\.z\)/);
  assert.doesNotMatch(world3d, /firedRef/);
  // Restore-on-portal starts at spawn; BASE return untouched.
  assert.match(world3d, /meta\.source === 'restore'/);
  assert.match(world3d, /isInReturnPortalTrigger\(pose\.x, pose\.z, RETURN_PORTAL_POS\)/);
  assert.match(world3d, /isInHellPortal\(pose\.x, pose\.z\)/);
});
