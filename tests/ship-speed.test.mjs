// tests/ship-speed.test.mjs — long-range ship speed law (Merlin Dec 9,
// 2026: "long range ships should move at triple the speed as the solar
// sail when outside the boundary of any solar system"). Run:
// node --test tests/ship-speed.test.mjs (from the repo root). Node only,
// no browser: the speed constants, the long-range ship set, the
// boundary helpers (hub + user systems), and the cruise-speed law
// itself. The solar sail is the hub glider: GLIDER_TUNING.maxSpeed.

import test from 'node:test';
import assert from 'node:assert/strict';

import { GLIDER_TUNING } from '../lib/hub-glider-flight.js';
import {
  SOLAR_SAIL_SPEED, LONG_RANGE_OUTSIDE_MULTIPLIER,
  LONG_RANGE_OUTSIDE_SPEED, isLongRangeShip, shipCruiseSpeed,
} from '../lib/ships/speed.js';
import {
  HUB_BOUNDARY_RADIUS, EDGE_PARK_CLEARANCE, createSystem,
  systemBoundaryRadius, distanceFromSystem, isInsideSystemBoundary,
  isOutsideEverySystemBoundary,
} from '../lib/solar/systems.js';

test('the solar sail baseline is the glider cruise: 110 units/s', () => {
  assert.equal(GLIDER_TUNING.maxSpeed, 110);
  assert.equal(SOLAR_SAIL_SPEED, 110);
  assert.equal(LONG_RANGE_OUTSIDE_MULTIPLIER, 3);
  assert.equal(LONG_RANGE_OUTSIDE_SPEED, 330);
});

test('long-range ships are Astraeus + Ixion-long; the rest are not', () => {
  assert.equal(isLongRangeShip('astraeus'), true);
  assert.equal(isLongRangeShip('ixion-long'), true);
  assert.equal(isLongRangeShip('ixion-small'), false);
  assert.equal(isLongRangeShip('placeus'), false);
  assert.equal(isLongRangeShip('no-such-ship'), false);
  assert.equal(isLongRangeShip(null), false);
});

test('a user system boundary radius is outermost orbit + planet radius + 200', () => {
  const sys = {
    coordinates: { x: 3000, y: 0, z: 0 },
    planets: [
      { distance: 120, radius: 10 },
      { distance: 300, radius: 20 },
    ],
  };
  // max(120+10, 300+20) = 320, + 200 clearance = 520.
  assert.equal(systemBoundaryRadius(sys), 520);
  assert.equal(systemBoundaryRadius({ coordinates: { x: 0, y: 0, z: 0 }, planets: [] }), EDGE_PARK_CLEARANCE);
});

test('inside/outside a user system boundary, centre is its birth coordinates', () => {
  const sys = {
    coordinates: { x: 3000, y: 0, z: 0 },
    planets: [{ distance: 120, radius: 10 }], // radius 130 + 200 = 330
  };
  assert.equal(distanceFromSystem({ x: 3000, y: 0, z: 0 }, sys), 0);
  assert.equal(isInsideSystemBoundary({ x: 3000, y: 0, z: 0 }, sys), true);
  assert.equal(isInsideSystemBoundary({ x: 3330, y: 0, z: 0 }, sys), true); // on the line counts as inside
  assert.equal(isInsideSystemBoundary({ x: 3331, y: 0, z: 0 }, sys), false);
  assert.equal(isInsideSystemBoundary({ x: 3000, y: 0, z: 0 }, null), false);
});

test('outside every boundary means outside the hub AND outside all user systems', () => {
  const sys = {
    coordinates: { x: 3000, y: 0, z: 0 },
    planets: [{ distance: 120, radius: 10 }], // boundary radius 330
  };
  // Inside the hub boundary: never outside, whatever the systems say.
  assert.equal(isOutsideEverySystemBoundary({ x: 0, y: 0, z: 0 }, [sys]), false);
  assert.equal(isOutsideEverySystemBoundary({ x: HUB_BOUNDARY_RADIUS, y: 0, z: 0 }, [sys]), false); // on the hub line
  // Outside the hub, no systems: interstellar space.
  assert.equal(isOutsideEverySystemBoundary({ x: 2000, y: 0, z: 0 }, []), true);
  assert.equal(isOutsideEverySystemBoundary({ x: 2000, y: 0, z: 0 }, null), true);
  assert.equal(isOutsideEverySystemBoundary({ x: 2000, y: 0, z: 0 }, { systems: [] }), true);
  // Outside the hub but inside the user system: not outside.
  assert.equal(isOutsideEverySystemBoundary({ x: 3100, y: 0, z: 0 }, [sys]), false);
  assert.equal(isOutsideEverySystemBoundary({ x: 3100, y: 0, z: 0 }, { systems: [sys] }), false);
  // Outside the hub and outside the user system: interstellar space.
  assert.equal(isOutsideEverySystemBoundary({ x: 3400, y: 0, z: 0 }, [sys]), true);
  // A missing position is never outside — the triple speed needs a real position.
  assert.equal(isOutsideEverySystemBoundary(null, [sys]), false);
});

test('a real born system works with the boundary check', () => {
  const { system } = createSystem({
    position: { x: 3000, y: 0, z: 0 },
    starType: 'yellow',
    baseInterior: 'mars-outpost',
  });
  assert.ok(system);
  assert.equal(isInsideSystemBoundary({ x: 3000, y: 0, z: 0 }, system), true);
  assert.equal(isOutsideEverySystemBoundary({ x: 3000, y: 0, z: 0 }, [system]), false);
  assert.equal(isOutsideEverySystemBoundary({ x: 2000, y: 0, z: 0 }, [system]), true);
});

test('long-range ships: 330 outside every boundary, 110 inside any boundary', () => {
  const sys = {
    coordinates: { x: 3000, y: 0, z: 0 },
    planets: [{ distance: 120, radius: 10 }], // boundary radius 330
  };
  for (const id of ['astraeus', 'ixion-long']) {
    assert.equal(shipCruiseSpeed(id, { x: 0, y: 0, z: 0 }, [sys]), 110); // hub centre
    assert.equal(shipCruiseSpeed(id, { x: 1500, y: 0, z: 0 }, [sys]), 110); // on the hub line
    assert.equal(shipCruiseSpeed(id, { x: 2000, y: 0, z: 0 }, [sys]), 330); // past the hub, no system there
    assert.equal(shipCruiseSpeed(id, { x: 3100, y: 0, z: 0 }, [sys]), 110); // inside the user system
    assert.equal(shipCruiseSpeed(id, { x: 3400, y: 0, z: 0 }, [sys]), 330); // outside every boundary
    assert.equal(shipCruiseSpeed(id, { x: 2000, y: 0, z: 0 }, null), 330); // hub only: the current case
    assert.equal(shipCruiseSpeed(id, null, [sys]), 110); // no position: normal speed, never triple
  }
});

test('in-system ships and unknown ships: this law sets no speed', () => {
  for (const id of ['ixion-small', 'placeus', 'no-such-ship', null]) {
    assert.equal(shipCruiseSpeed(id, { x: 5000, y: 0, z: 0 }, []), null);
    assert.equal(shipCruiseSpeed(id, { x: 0, y: 0, z: 0 }, []), null);
  }
});
