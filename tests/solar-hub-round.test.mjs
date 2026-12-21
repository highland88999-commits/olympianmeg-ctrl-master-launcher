import test from 'node:test';
import assert from 'node:assert/strict';
import { HUB_SPAWN_POS, HUB_SPAWN_LOOKAT, SPAWN_PORT_INDEX, rotateAboutHub, hubNormalStick, orbitLockBrokenBy, nearestPortWithin } from '../lib/hub-spawn-orbit.js';
import { ORBIT_CENTER } from '../lib/god-orbits.js';
import { flightAxisMove, bikeAxisInput } from '../lib/flight-axis.js';
import { dockLayout, DOCK_SHIPS } from '../lib/ships/dock.js';
import { spacePortAnchor, spacePortPlatformPosition, visibleDockShipIds } from '../lib/ships/venus-port.js';

test('spawn at old lever spot (Merlin Dec 20 night), facing centre', () => {
  assert.equal(SPAWN_PORT_INDEX, 0);
  assert.deepEqual(HUB_SPAWN_POS, [30, 128, -776]); // where lock button appeared
  assert.ok(HUB_SPAWN_POS[2] < ORBIT_CENTER.z - 400);
  assert.deepEqual(HUB_SPAWN_LOOKAT, [ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z]);
  const port = spacePortPlatformPosition(0);
  assert.ok(Math.abs(port.x - ORBIT_CENTER.x) < 1e-6); // Port 1 radial line
  assert.ok(port.z < HUB_SPAWN_POS[2]); // port further out same side
});

test('orbit rotation keeps radius, moves angle', () => {
  const p = { x: HUB_SPAWN_POS[0], y: HUB_SPAWN_POS[1], z: HUB_SPAWN_POS[2] };
  const r0 = Math.hypot(p.x - ORBIT_CENTER.x, p.z - ORBIT_CENTER.z);
  const q = rotateAboutHub(p, 0.5);
  assert.ok(Math.abs(Math.hypot(q.x - ORBIT_CENTER.x, q.z - ORBIT_CENTER.z) - r0) < 1e-9);
  assert.notEqual(q.x, p.x);
});

test('normal stick true, ship/bike signs unchanged', () => {
  // Merlin Dec 20 night: hub directions all inverted — the old
  // both-channels flip WAS the inversion. Raw channels are true.
  assert.deepEqual(hubNormalStick(1, -1), { moveX: 1, moveY: -1 });
  assert.deepEqual(hubNormalStick(-1, 1), { moveX: -1, moveY: 1 });
  // ship interior mapping untouched
  assert.deepEqual(flightAxisMove({ moveX: 1, moveY: -1, axis: 'horizontal' }), { forward: 1, strafe: 1, climb: 0 });
  assert.equal(bikeAxisInput({ moveX: 1, moveY: -1 }).steer, 1);
  assert.equal(bikeAxisInput({ moveX: 1, moveY: -1 }).throttle, 1);
});

test('first input breaks lock, idle does not', () => {
  assert.equal(orbitLockBrokenBy({}), false);
  assert.equal(orbitLockBrokenBy({ moveX: 0.05 }), false);
  assert.equal(orbitLockBrokenBy({ moveY: -0.5 }), true);
  assert.equal(orbitLockBrokenBy({ keyW: 1 }), true);
});

test('re-lock nearest port in range', () => {
  const plats = [0,1,2,3].map((i) => spacePortPlatformPosition(i));
  assert.equal(nearestPortWithin(plats[2], plats).index, 2);
  assert.equal(nearestPortWithin({ x: 0, y: 35, z: -80 }, plats), null);
});

test('ships dock at every port, all classes visible', () => {
  for (let i = 0; i < 4; i++) {
    const anchor = spacePortAnchor(i);
    const layout = dockLayout(spacePortPlatformPosition(i), anchor.position, null);
    assert.equal(layout.length, DOCK_SHIPS.length);
    assert.deepEqual(layout.map((e) => e.shipId), DOCK_SHIPS.map((s) => s.shipId));
  }
  // owned filter still exact for portals
  assert.deepEqual(visibleDockShipIds({ ships: [{ shipId: 'astraeus' }] }, null), ['astraeus']);
});
