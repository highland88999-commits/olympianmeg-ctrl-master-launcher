// Orb-spaceship camera rule (Merlin, Dec 7 ~06:09–06:11): the
// joystick in a direction moves the orb that way AND the camera
// auto-corrects to face the direction of motion. After the
// auto-correction the user may look around freely while flying —
// the camera stays where they leave it until they turn it back,
// or until the direction of motion changes and it auto-corrects
// again. After landing the camera frees up and look STAYS where
// left. While gliding after the stick is released, the camera
// stays facing the direction of motion until touchdown — no snap.
//
// These tests pin the pure rule in lib/mars2/spaceship.js
// (createShipCamera / updateShipCamera / shipCameraHeadingDiff)
// plus the scene wiring by reading the rig files as text. No
// browser, no WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createShipCamera,
  updateShipCamera,
  shipCameraHeadingDiff,
  SHIP_CAMERA_RECENTER_RAD,
  SHIP_CAMERA_MOVING_MPS,
} from '../lib/mars2/spaceship.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('createShipCamera: starts on the given heading, not moving, offset 0', () => {
  assert.deepEqual(createShipCamera(1.2), { facingHeading: 1.2, moving: false, offset: 0 });
  assert.deepEqual(createShipCamera(Number.NaN).facingHeading, 0);
});

test('shipCameraHeadingDiff: 0 for equal headings, π for opposite, wraps at ±π', () => {
  assert.equal(shipCameraHeadingDiff(0.5, 0.5), 0);
  assert.ok(Math.abs(shipCameraHeadingDiff(0, Math.PI) - Math.PI) < 1e-9);
  assert.ok(shipCameraHeadingDiff(Math.PI, -Math.PI) < 1e-9);
  assert.ok(Math.abs(shipCameraHeadingDiff(0.1, -0.1) - 0.2) < 1e-9);
});

test('motion starting re-centres the camera on the direction of motion', () => {
  const cam = { facingHeading: 0, moving: false, offset: 0.9 };
  const next = updateShipCamera(cam, { heading: 0, speed: 5, landing: false, landed: false }, 0.9);
  assert.equal(next.offset, 0);
  assert.equal(next.facingHeading, 0);
  assert.equal(next.moving, true);
});

test('a turn past ~15° re-centres the camera on the new heading', () => {
  assert.ok(SHIP_CAMERA_RECENTER_RAD > 0.2 && SHIP_CAMERA_RECENTER_RAD < 0.3);
  const cam = { facingHeading: 0, moving: true, offset: 0.7 };
  const next = updateShipCamera(cam, { heading: 0.5, speed: 10, landing: false, landed: false }, 0.7);
  assert.equal(next.offset, 0);
  assert.equal(next.facingHeading, 0.5);
});

test('a small turn keeps the user’s free look', () => {
  const cam = { facingHeading: 0, moving: true, offset: 0.7 };
  const next = updateShipCamera(cam, { heading: 0.1, speed: 10, landing: false, landed: false }, 0.7);
  assert.equal(next.offset, 0.7);
  assert.equal(next.facingHeading, 0);
});

test('free look is preserved while flying straight', () => {
  const cam = { facingHeading: 0.5, moving: true, offset: -0.8 };
  const next = updateShipCamera(cam, { heading: 0.5, speed: 10, landing: false, landed: false }, -0.8);
  assert.equal(next.offset, -0.8);
  assert.equal(next.facingHeading, 0.5);
});

test('gliding after stick release: no snap, the facing is kept', () => {
  const cam = { facingHeading: 0.5, moving: true, offset: 0 };
  const next = updateShipCamera(cam, { heading: 0.5, speed: 8, landing: false, landed: false }, 0);
  assert.equal(next.offset, 0);
  assert.equal(next.facingHeading, 0.5);
});

test('hovering (and climbing, which changes no heading) never re-centres', () => {
  const cam = { facingHeading: 0, moving: false, offset: 0.5 };
  const next = updateShipCamera(cam, { heading: 0, speed: 0, landing: false, landed: false }, 0.5);
  assert.equal(next.offset, 0.5);
  assert.equal(next.moving, false);
});

test('landing and landed never correct: the glide keeps its facing, the look stays where left', () => {
  const cam = { facingHeading: 0.5, moving: true, offset: 0.6 };
  const landing = updateShipCamera(cam, { heading: 1.2, speed: 2, landing: true, landed: false }, 0.6);
  assert.equal(landing.offset, 0.6);
  assert.equal(landing.facingHeading, 0.5);
  const landed = updateShipCamera(cam, { heading: 1.2, speed: 0, landing: false, landed: true }, 0.6);
  assert.equal(landed.offset, 0.6);
  assert.equal(landed.facingHeading, 0.5);
});

test('a non-finite user offset is treated as 0; a missing state starts from the ship heading', () => {
  const next = updateShipCamera(null, { heading: 2.0, speed: 0, landing: false, landed: false }, Number.NaN);
  assert.equal(next.offset, 0);
  assert.equal(next.facingHeading, 2.0);
});

test('the moving threshold is the touchdown speed (0.5 m/s)', () => {
  assert.equal(SHIP_CAMERA_MOVING_MPS, 0.5);
});

test('scene wiring: ShipRig runs the rule and carries the look out on touchdown', () => {
  const rig = read('components/mars2/Mars2Space.jsx');
  assert.ok(rig.includes('updateShipCamera(camRef.current, ship, lookYawTarget.current)'));
  assert.ok(rig.includes('createShipCamera(ship.heading)'));
  assert.ok(rig.includes('yawRef.current = spot.heading + lookYaw.current;'));
  assert.ok(rig.includes('pitchRef.current = lookPitch.current;'));
});

test('scene wiring: the page dismount carries the flight look too', () => {
  const scene = read('components/mars2/Mars2Scene.jsx');
  assert.ok(scene.includes('yawRef.current = spot.heading + flyYaw;'));
  assert.ok(scene.includes('pitchRef.current = flyPitch;'));
  assert.ok(scene.includes('spaceFRef.current.lookYaw'));
});
