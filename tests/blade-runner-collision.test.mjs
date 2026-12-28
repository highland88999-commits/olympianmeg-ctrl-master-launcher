// tests/blade-runner-collision.test.mjs — BLADE RUNNER buildings solid
// (Merlin, Dec 6, 2026 — camera+light round: the spinner flew INTO a
// building ~60 s into his video, camera inside the wall ~1 s, flat
// pale-yellow plane fills the frame, 85→44 km/h).
//
// The fix is 3D-aware: collideBuildings3D is the walk AABB push-out
// gated on the craft's BOTTOM being below the building's roof — above
// the roof the craft flies free. spinnerStep / orbStep take an
// optional `buildings` argument (the rig + OrbRig pass the city
// fabric); without it the pure functions stay free, as before. The
// fly chase camera collides as a point at its own height, so the
// camera never goes inside a wall even though it trails 9 m behind
// the spinner. Walk collision is untouched. Ruins are untouched.
// The live feel — fly at a building, stop/slide, camera stays out —
// is the headless probe's job (~/workspace/blade-runner/br-probe.mjs).
// Run: node --test tests/blade-runner-collision.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  collideBuildings,
  collideBuildings3D,
  yawToHeadingDeg,
} from '../lib/blade-runner/world.js';
import { spinnerStep } from '../lib/blade-runner/spinner.js';
import { orbStep, ORB_RADIUS_M } from '../lib/blade-runner/orb.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const orbCraftSrc = readFileSync('app/blade-runner/OrbCraft.jsx', 'utf8');

// One building, centred on the origin: 20 x 20 m, 100 m tall.
const B = [{ x: 0, z: 0, w: 20, d: 20, h: 100 }];
const FACE = 10; // east face x

// ── 1. yawToHeadingDeg: north is -Z, clockwise ───────────────────────

test('yawToHeadingDeg: yaw 0 faces north (-Z), +yaw turns left', () => {
  assert.equal(yawToHeadingDeg(0), 0, 'yaw 0 is north');
  assert.equal(yawToHeadingDeg(Math.PI / 2), 270, 'yaw PI/2 faces west');
  assert.equal(yawToHeadingDeg(-Math.PI / 2), 90, 'yaw -PI/2 faces east');
  assert.equal(yawToHeadingDeg(Math.PI), 180, 'yaw PI faces south');
  assert.equal(yawToHeadingDeg(Math.PI / 4), 315, 'yaw PI/4 faces north-west');
  assert.equal(yawToHeadingDeg(3 * Math.PI), 180, 'wraps past 2 PI');
});

// ── 2. collideBuildings3D: the roof gate ─────────────────────────────

test('collideBuildings3D: above the roof the craft flies free', () => {
  // Dead centre of the footprint, 1 m above the roof: untouched.
  assert.deepEqual(collideBuildings3D(0, 101, 0, B), { x: 0, z: 0 });
  // Exactly at roof height: free (the roof is a floor, not a wall).
  assert.deepEqual(collideBuildings3D(0, 100, 0, B), { x: 0, z: 0 });
});

test('collideBuildings3D: below the roof, inside the footprint, pushed to the nearest face', () => {
  assert.deepEqual(collideBuildings3D(0, 3, 0, B, 0.4), { x: 0, z: 10.4 }, 'centre: ox/oz tie, the strict ox<oz test sends ties out +z (same as walk)');
  assert.deepEqual(collideBuildings3D(9, 3, 0, B, 0.4), { x: 10.4, z: 0 }, 'near the east face: out east');
  assert.deepEqual(collideBuildings3D(-9, 3, 0, B, 0.4), { x: -10.4, z: 0 }, 'near the west face: out west');
  assert.deepEqual(collideBuildings3D(0, 3, 9, B, 0.4), { x: 0, z: 10.4 }, 'near the south face: out south');
  assert.deepEqual(collideBuildings3D(0, 3, -9, B, 0.4), { x: 0, z: -10.4 }, 'near the north face: out north');
});

test('collideBuildings3D: below the roof but outside the footprint, untouched', () => {
  assert.deepEqual(collideBuildings3D(40, 3, 0, B, 0.4), { x: 40, z: 0 });
  assert.deepEqual(collideBuildings3D(0, 3, 40, B, 0.4), { x: 0, z: 40 });
});

test('collideBuildings3D: bodyR keeps the whole craft out, not just its centre', () => {
  assert.deepEqual(collideBuildings3D(12, 3, 0, B, 2.3), { x: 12.3, z: 0 }, 'centre 2 m past the face with a 2.3 m body: pushed to face + bodyR');
  assert.deepEqual(collideBuildings3D(12.3, 3, 0, B, 2.3), { x: 12.3, z: 0 }, 'exactly at face + bodyR: free');
});

test('collideBuildings3D: no buildings, or a point at the camera height, behaves', () => {
  assert.deepEqual(collideBuildings3D(5, 3, 5, [], 0.5), { x: 5, z: 5 });
  // The chase camera 9 m behind a face-pinned spinner is outside.
  assert.deepEqual(collideBuildings3D(21.3, 6.2, 0, B, 0.5), { x: 21.3, z: 0 });
  // A camera point deliberately inside a volume is pushed out.
  assert.deepEqual(collideBuildings3D(9, 6.2, 0, B, 0.5), { x: 10.5, z: 0 });
});

test('collideBuildings3D: matches the 2D walk collision at street level', () => {
  for (const [x, z] of [[0, 0], [9, 0], [-9, 0], [0, 9], [40, 0], [0, 40]]) {
    assert.deepEqual(
      collideBuildings3D(x, 0, z, B, 0.4),
      collideBuildings(x, z, B, 0.4),
      `(${x}, ${z}) agrees with walk collision`,
    );
  }
});

// ── 3. spinnerStep with buildings: stops at the face ─────────────────

test('spinnerStep with buildings: flying into a building stops at face + bodyR, never enters', () => {
  // Facing west (yaw PI/2) from 40 m east of the face, 3 m up.
  let s = { mode: 'flying', x: 40, y: 3, z: 0, yaw: Math.PI / 2, vx: 0, vz: 0, vy: 0, speed: 0 };
  let minX = Infinity;
  for (let i = 0; i < 200; i++) {
    s = spinnerStep(s, { fwd: 1, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: false }, 0.05, B);
    minX = Math.min(minX, s.x);
  }
  assert.ok(minX >= FACE + 2.3 - 1e-9, `spinner never crossed into the volume (min x ${minX})`);
  assert.ok(Math.abs(s.x - (FACE + 2.3)) < 0.01, `spinner pinned at the face (final x ${s.x})`);
  assert.equal(s.y, 3, 'altitude untouched by the sideways push-out');
  assert.ok(s.speed > 1, 'the craft keeps pushing (velocity not zeroed) — it slides, it does not stick');
});

test('spinnerStep with buildings: above the roof it flies straight over', () => {
  let s = { mode: 'flying', x: 40, y: 150, z: 0, yaw: Math.PI / 2, vx: 0, vz: 0, vy: 0, speed: 0 };
  for (let i = 0; i < 200; i++) {
    s = spinnerStep(s, { fwd: 1, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: false }, 0.05, B);
  }
  assert.ok(s.x < 0, `150 m up it crossed the building (final x ${s.x})`);
});

test('spinnerStep without buildings: unchanged — the pure function stays free', () => {
  let s = { mode: 'flying', x: 40, y: 3, z: 0, yaw: Math.PI / 2, vx: 0, vz: 0, vy: 0, speed: 0 };
  for (let i = 0; i < 200; i++) {
    s = spinnerStep(s, { fwd: 1, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: false }, 0.05);
  }
  assert.ok(s.x < 0, 'no buildings arg: flies through, as before');
});

// ── 4. orbStep with buildings: the whole bubble stays out ────────────

test('orbStep with buildings: flying into a building stops at face + radius, never enters', () => {
  let o = {
    mode: 'flying', x: 40, y: 3, z: 0, yaw: Math.PI / 2,
    vx: 0, vz: 0, vy: 0, speed: 0, summoned: true, landing: false, landed: false,
  };
  let minX = Infinity;
  for (let i = 0; i < 300; i++) {
    o = orbStep(o, { fwd: 1, turn: 0, up: false, down: false, liftOff: false, land: false }, 0.05, B);
    minX = Math.min(minX, o.x);
  }
  assert.ok(minX >= FACE + ORB_RADIUS_M - 1e-9, `orb never crossed into the volume (min x ${minX})`);
  assert.ok(Math.abs(o.x - (FACE + ORB_RADIUS_M)) < 0.01, `orb pinned at the face (final x ${o.x})`);
});

test('orbStep with buildings: shell below the roofline still collides, centre above the roof flies free', () => {
  // Centre 1 m above the roof: the shell (2.5 m radius) dips 1.5 m
  // below the roofline, so the bubble still collides.
  let o = {
    mode: 'flying', x: 40, y: 101, z: 0, yaw: Math.PI / 2,
    vx: 0, vz: 0, vy: 0, speed: 0, summoned: true, landing: false, landed: false,
  };
  for (let i = 0; i < 300; i++) {
    o = orbStep(o, { fwd: 1, turn: 0, up: false, down: false, liftOff: false, land: false }, 0.05, B);
  }
  assert.ok(o.x >= FACE + ORB_RADIUS_M - 1e-9, `shell dipping below the roof still stops (final x ${o.x})`);
  // Centre one radius above the roof: the shell clears it.
  o = {
    mode: 'flying', x: 40, y: 102.5, z: 0, yaw: Math.PI / 2,
    vx: 0, vz: 0, vy: 0, speed: 0, summoned: true, landing: false, landed: false,
  };
  for (let i = 0; i < 300; i++) {
    o = orbStep(o, { fwd: 1, turn: 0, up: false, down: false, liftOff: false, land: false }, 0.05, B);
  }
  assert.ok(o.x < 0, `shell clearing the roof flies over (final x ${o.x})`);
});

test('orbStep without buildings: unchanged — the pure function stays free', () => {
  let o = {
    mode: 'flying', x: 40, y: 3, z: 0, yaw: Math.PI / 2,
    vx: 0, vz: 0, vy: 0, speed: 0, summoned: true, landing: false, landed: false,
  };
  for (let i = 0; i < 300; i++) {
    o = orbStep(o, { fwd: 1, turn: 0, up: false, down: false, liftOff: false, land: false }, 0.05);
  }
  assert.ok(o.x < 0, 'no buildings arg: flies through, as before');
});

// ── 5. wiring: the rig + OrbRig actually pass the fabric ─────────────

test('wiring: the fly branch passes the city fabric to spinnerStep', () => {
  // Dec 7, 2026 — roofs round: the fly branch passes the collision set
  // (seeded + megastructures) plus the roof ground, so the spinner
  // lands on roofs instead of only the street.
  assert.ok(sceneSrc.includes('}, clampedDt, collisionBuildings, (x, z, y) => roofHeightAt(x, z, allBuildings, y));'), 'spinnerStep gets collisionBuildings + roofHeightAt in the fly branch');
});

test('wiring: the chase camera is pushed out of building volumes', () => {
  assert.ok(sceneSrc.includes('collideBuildings3D('), 'world3d.js calls collideBuildings3D');
  assert.ok(sceneSrc.includes('The camera point collides too'), 'the chase-camera collision is labelled');
});

test('wiring: OrbRig passes the city fabric to orbStep', () => {
  assert.ok(orbCraftSrc.includes('}, dt, buildings);'), 'orbStep gets buildings in OrbRig');
  assert.ok(sceneSrc.includes('buildings={collisionBuildings}'), 'Dec 28: scene passes collisionBuildings (fabric + megastructures) into OrbRig');
});

test('wiring: the walk branch uses the 3D collision (roofs round)', () => {
  // Dec 7, 2026 — roofs round: the walk branch is 3D-aware against the
  // feet height, so a walker on a roof stands over their own building
  // (no push) while a street walker is pushed out exactly as before.
  assert.ok(sceneSrc.includes('collideBuildings3D(nx, playerRef.current.y ?? 0, nz, collisionBuildings)'), 'walk uses collideBuildings3D at the feet height');
});
