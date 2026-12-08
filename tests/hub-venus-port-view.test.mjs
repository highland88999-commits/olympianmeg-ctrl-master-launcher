// tests/hub-venus-port-view.test.mjs
// Headless tests for lib/hub-venus-port-view.js — the Venus Port
// direct-link view spot (Merlin, Dec 8, 2026): the PORT orb on Mars 2 /
// Jupiter 1 goes to /?to=venus-port, and the hub camera lands facing
// the Venus Port platform — and, if the user owns ships, facing their
// docked ships too. The dock positions are built with the real
// dockLayout (lib/ships/dock.js), so the test uses the real dock math.
// Run: node --test tests/hub-venus-port-view.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VENUS_PORT_VIEW_BASE_DISTANCE,
  VENUS_PORT_VIEW_FOV,
  VENUS_PORT_VIEW_LIFT,
  VENUS_PORT_VIEW_MAX_DISTANCE,
  venusPortViewSpot,
} from '../lib/hub-venus-port-view.js';
import { dockLayout } from '../lib/ships/dock.js';

// Venus (lib/god-orbits.js): centre (-390, 20, 300), radius 34.
// The platform sits at the end of the 70-unit arm, along the
// direction from the origin to Venus's centre (arm length 70,
// components/ships/VenusPort.jsx): centre + normalize(centre) * 104.
const VENUS_CENTER = { x: -390, y: 20, z: 300 };
const PLATFORM = (() => {
  const len = Math.hypot(VENUS_CENTER.x, VENUS_CENTER.y, VENUS_CENTER.z);
  const f = (34 + 70) / len;
  return {
    x: VENUS_CENTER.x + VENUS_CENTER.x * f,
    y: VENUS_CENTER.y + VENUS_CENTER.y * f,
    z: VENUS_CENTER.z + VENUS_CENTER.z * f,
  };
})();

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('venusPortViewSpot', () => {
  it('no ships: the camera lands the base distance beyond the platform, looking at the platform', () => {
    const spot = venusPortViewSpot(PLATFORM, VENUS_CENTER, []);
    assert.ok(spot, 'a spot is returned');
    assert.equal(spot.fov, VENUS_PORT_VIEW_FOV);
    assert.deepEqual(spot.lookAt, [PLATFORM.x, PLATFORM.y, PLATFORM.z]);
    // The camera is further from Venus than the platform is, on the
    // same outward line; the distance is the base distance plus the
    // lift (the lift is vertical while the outward line tilts up a
    // little, so the raw distance is a touch over the base).
    const outward = {
      x: (PLATFORM.x - VENUS_CENTER.x) / 104,
      y: (PLATFORM.y - VENUS_CENTER.y) / 104,
      z: (PLATFORM.z - VENUS_CENTER.z) / 104,
    };
    const along = (spot.position[0] - PLATFORM.x) * outward.x
      + (spot.position[1] - PLATFORM.y) * outward.y
      + (spot.position[2] - PLATFORM.z) * outward.z;
    assert.ok(along > VENUS_PORT_VIEW_BASE_DISTANCE, `camera sits ${along} along the outward line, past the base ${VENUS_PORT_VIEW_BASE_DISTANCE}`);
    assert.ok(dist(spot.position, spot.lookAt) < VENUS_PORT_VIEW_BASE_DISTANCE + VENUS_PORT_VIEW_LIFT + 5, 'camera is within the lift of the base distance');
    assert.ok(Math.abs(spot.position[1] - (PLATFORM.y + outward.y * VENUS_PORT_VIEW_BASE_DISTANCE + VENUS_PORT_VIEW_LIFT)) < 1, 'camera y is the outward rise plus the lift above the platform');
  });

  it('owned ships: the camera pulls back for the dock and looks at the platform + ships centroid', () => {
    const layout = dockLayout(PLATFORM, VENUS_CENTER, [
      { id: 'astraeus', lateral: -90 },
      { id: 'ixion', lateral: 0 },
      { id: 'placeus', lateral: 90 },
      { id: 'ixion-long', lateral: 180 },
    ]);
    const dockPositions = layout.map((d) => d.position);
    const spot = venusPortViewSpot(PLATFORM, VENUS_CENTER, dockPositions);
    assert.ok(spot, 'a spot is returned');
    const points = [PLATFORM, ...dockPositions];
    const anchor = [
      points.reduce((s, p) => s + p.x, 0) / points.length,
      points.reduce((s, p) => s + p.y, 0) / points.length,
      points.reduce((s, p) => s + p.z, 0) / points.length,
    ];
    assert.deepEqual(spot.lookAt, anchor);
    const d = dist(spot.position, anchor);
    assert.ok(d > VENUS_PORT_VIEW_BASE_DISTANCE, `camera pulls back for the dock (${d} > ${VENUS_PORT_VIEW_BASE_DISTANCE})`);
    assert.ok(d <= Math.hypot(VENUS_PORT_VIEW_MAX_DISTANCE, VENUS_PORT_VIEW_LIFT) + 1, `camera stays within the clamp (${d})`);
    // The camera is beyond the furthest dock ship, away from Venus.
    const camFromVenus = dist(spot.position, [VENUS_CENTER.x, VENUS_CENTER.y, VENUS_CENTER.z]);
    for (const p of points) {
      assert.ok(camFromVenus > dist([p.x, p.y, p.z], [VENUS_CENTER.x, VENUS_CENTER.y, VENUS_CENTER.z]), 'camera is further from Venus than every dock point');
    }
  });

  it('one ship at lateral 0: the distance stays the base distance', () => {
    const layout = dockLayout(PLATFORM, VENUS_CENTER, [{ id: 'ixion', lateral: 0 }]);
    const spot = venusPortViewSpot(PLATFORM, VENUS_CENTER, layout.map((d) => d.position));
    assert.ok(spot, 'a spot is returned');
    const d = dist(spot.position, spot.lookAt);
    assert.ok(d < VENUS_PORT_VIEW_BASE_DISTANCE + VENUS_PORT_VIEW_LIFT + 5, `distance is the base distance plus the lift, not pulled back (${d})`);
    assert.ok(d > VENUS_PORT_VIEW_BASE_DISTANCE, `distance is past the base distance (${d})`);
  });

  it('unusable inputs return null, so the caller keeps the default landing spot', () => {
    assert.equal(venusPortViewSpot(null, VENUS_CENTER, []), null);
    assert.equal(venusPortViewSpot(PLATFORM, null, []), null);
    assert.equal(venusPortViewSpot({ x: 'a', y: 0, z: 0 }, VENUS_CENTER, []), null);
    assert.equal(venusPortViewSpot(VENUS_CENTER, VENUS_CENTER, []), null);
  });
});
