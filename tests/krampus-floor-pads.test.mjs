// tests/krampus-floor-pads.test.mjs — the three floor portals at the
// centre of the Krampus world (Merlin, Dec 1 ~23:21 — correction:
// "Walking ON these drops you into that realm"). Floor pads you walk
// onto, NOT standing walk-through portals.
// Run: node --test tests/krampus-floor-pads.test.mjs (from the repo root).
// Pure module only (lib/krampus/floor-pads.js): no browser, no live
// database. The page wires the guard to the router; the probe covers it.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FLOOR_PADS,
  FLOOR_PAD_R,
  FLOOR_PAD_RING,
  PLAZA_R,
  PLAZA_BACK_M,
  FLOOR_PAD_GUARD_REARM_MS,
  plazaClearances,
  floorPadByKey,
  isOnFloorPad,
  floorPadAt,
  createFloorPadGuard,
  floorPadGuardShouldFire,
} from '../lib/krampus/floor-pads.js';

test('three pads, one per destination realm', () => {
  assert.equal(FLOOR_PADS.length, 3);
  const routes = FLOOR_PADS.map((p) => p.route).sort();
  assert.deepEqual(routes, ['/fortress-of-solitude', '/hell', '/middle-earth']);
  for (const p of FLOOR_PADS) {
    assert.equal(p.r, FLOOR_PAD_R);
    assert.equal(typeof p.name, 'string');
    assert.ok(p.name.length > 0);
  }
});

test('the pads sit in a triangle below the W, far apart enough not to clash', () => {
  // Merlin's sketch: three circles in a triangle below the W.
  // Hell on the far (north) side, Middle-earth SW, Fortress SE.
  // Ring 5 (was 6 — Merlin, Dec 2 ~00:51: leave wide lanes around
  // the pads so users can walk around them and reach both canyons).
  // The podium sits PLAZA_BACK_M back from the halls (Merlin,
  // Dec 2 ~16:51), so every pad's z is its base + PLAZA_BACK_M.
  const hell = floorPadByKey('hell');
  const me = floorPadByKey('middle-earth');
  const fort = floorPadByKey('fortress');
  assert.equal(FLOOR_PAD_RING, 5);
  assert.equal(PLAZA_BACK_M, 4);
  assert.equal(hell.x, 0);
  assert.equal(hell.z, -5 + PLAZA_BACK_M);
  assert.ok(Math.abs(me.x - (-5 * Math.sqrt(3)) / 2) < 1e-9, `me.x ${me.x}`);
  assert.equal(me.z, 2.5 + PLAZA_BACK_M);
  assert.ok(Math.abs(fort.x - (5 * Math.sqrt(3)) / 2) < 1e-9, `fort.x ${fort.x}`);
  assert.equal(fort.z, 2.5 + PLAZA_BACK_M);
  assert.ok(me.x < 0 && fort.x > 0);
  for (const [a, b] of [[hell, me], [hell, fort], [me, fort]]) {
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    assert.ok(d > 2 * FLOOR_PAD_R + 4, `${a.key}/${b.key} only ${d}m apart`);
  }
});

test('plaza clearance: wide lanes around every pad, clear paths to both canyons', () => {
  // Merlin, Dec 2 ~00:51: nobody squeezes past a pad or a rim to
  // reach a canyon. The inter-pad lanes are the paths from spawn to
  // the canyon mouths (4.26 m); the outer lane and the clear centre
  // are 2.8 m each.
  assert.equal(PLAZA_R, 10);
  const c = plazaClearances();
  assert.equal(c.ring, FLOOR_PAD_RING);
  assert.ok(Math.abs(c.chord - 5 * Math.sqrt(3)) < 1e-9, `chord ${c.chord}`);
  assert.ok(Math.abs(c.rimGap - (5 * Math.sqrt(3) - 2 * FLOOR_PAD_R)) < 1e-9, `rim gap ${c.rimGap}`);
  assert.ok(c.rimGap > 4, `inter-pad lane ${c.rimGap}m is not wide`);
  assert.ok(Math.abs(c.outerLane - (PLAZA_R - (FLOOR_PAD_RING + FLOOR_PAD_R))) < 1e-9);
  assert.ok(c.outerLane >= 2.5, `outer lane ${c.outerLane}m is tight`);
  assert.ok(Math.abs(c.centreClear - (FLOOR_PAD_RING - FLOOR_PAD_R)) < 1e-9);
  assert.ok(c.centreClear >= 2.5, `centre clear ${c.centreClear}m is tight`);
});

test('isOnFloorPad: centre in, rim out, outside out, bad args false', () => {
  const hell = floorPadByKey('hell');
  assert.equal(isOnFloorPad(hell.x, hell.z, hell), true);
  assert.equal(isOnFloorPad(hell.x, hell.z + FLOOR_PAD_R, hell), false);
  assert.equal(isOnFloorPad(0, 3, hell), false);
  assert.equal(isOnFloorPad(NaN, hell.z, hell), false);
  assert.equal(isOnFloorPad(hell.x, hell.z, null), false);
  assert.equal(isOnFloorPad(hell.x, hell.z, { x: hell.x, z: hell.z }), false);
});

test('floorPadAt returns the pad under the walker, or null', () => {
  const hell = floorPadByKey('hell');
  const me = floorPadByKey('middle-earth');
  const fort = floorPadByKey('fortress');
  assert.equal(floorPadAt(hell.x, hell.z).key, 'hell');
  assert.equal(floorPadAt(me.x, me.z).key, 'middle-earth');
  assert.equal(floorPadAt(fort.x, fort.z).key, 'fortress');
  assert.equal(floorPadAt(0, 18), null);
});

test('guard fires once per entry, then re-arms after stepping out + 1500 ms', () => {
  const guard = createFloorPadGuard();
  assert.equal(floorPadGuardShouldFire(guard, 0, -1, 2000).key, 'hell');
  // Standing on it: silent.
  assert.equal(floorPadGuardShouldFire(guard, 0, -1, 2100), null);
  // Step out, step straight back in inside the re-arm window: silent.
  assert.equal(floorPadGuardShouldFire(guard, 0, 18, 2600), null);
  assert.equal(floorPadGuardShouldFire(guard, 0, -1, 2700), null);
  // After the re-arm window: fires again.
  assert.equal(floorPadGuardShouldFire(guard, 0, 18, 2800), null);
  assert.equal(floorPadGuardShouldFire(guard, 0, -1, 3600).key, 'hell');
  // Bad clock: never fires.
  const guard2 = createFloorPadGuard();
  assert.equal(floorPadGuardShouldFire(guard2, 0, -1, NaN), null);
});

test('video faces: every pad wears its portal-menu video', () => {
  // Merlin's standing rule: the same video the portal menu uses for
  // that program. All three exist now (video round, Dec 2, 2026).
  assert.equal(floorPadByKey('middle-earth').video, '/videos/portals/middle-earth.mp4');
  assert.equal(floorPadByKey('middle-earth').videoOwed, false);
  assert.equal(floorPadByKey('hell').video, '/videos/portals/hell.mp4');
  assert.equal(floorPadByKey('hell').videoOwed, false);
  assert.equal(floorPadByKey('fortress').video, '/videos/portals/fortress-of-solitude.mp4');
  assert.equal(floorPadByKey('fortress').videoOwed, false);
});
