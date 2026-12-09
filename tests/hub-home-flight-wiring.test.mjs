// Hub home flight wiring (Merlin, Dec 9, 2026): the home orb must actually
// fly the camera back to the spawn point. This wiring was dropped once by
// two later pushes (82b52963, 83ca8c33) that shipped a stale pre-home-button
// HomeScene.jsx — the orb stayed in app/page.jsx but nothing read the ref,
// so the tap did nothing. These assertions exist so the next clobber fails
// the suite instead of shipping a dead home orb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  hubHomeTarget,
  angleViewStep,
  angleViewEaseFactor,
  angleViewYawPitch,
  ANGLE_VIEW_BASE_SPEED,
  ANGLE_VIEW_SPEED_MULT,
} from '../lib/hub-angle-view.js';

const scene = readFileSync('components/HomeScene.jsx', 'utf8');

test('home flight: hubHomeTarget is imported', () => {
  assert.ok(
    scene.includes("hubHomeTarget } from '../lib/hub-angle-view'"),
    'hubHomeTarget import missing from HomeScene.jsx',
  );
});

test('home flight: SequenceController accepts homeFlightRef', () => {
  assert.ok(
    scene.includes('angleViewRef, homeFlightRef, sunExit }) {'),
    'homeFlightRef param missing from the SequenceController signature',
  );
});

test('home flight: requests made inside a ship interior are cleared', () => {
  assert.ok(
    scene.includes('if (homeFlightRef && homeFlightRef.current) homeFlightRef.current.requested = false;'),
    'home-flight clear line missing from the ship-interior block',
  );
});

test('home flight: the flight block exists and gates the look-drag', () => {
  assert.ok(
    scene.includes('const homeRef = homeFlightRef && homeFlightRef.current;'),
    'HUB HOME FLIGHT block missing from useFrame',
  );
  assert.ok(
    scene.includes('if (!angleFlying && !homeFlying && (controls.current.lookDeltaX !== 0'),
    'look-drag guard does not stand down while the home flight is flying',
  );
});

test('home flight: HomeScene receives homeFlightRef and passes it down', () => {
  assert.ok(
    scene.includes('  homeFlightRef,\n'),
    'homeFlightRef missing from the HomeScene props destructure',
  );
  assert.ok(
    scene.includes('homeFlightRef={homeFlightRef}'),
    'homeFlightRef is not passed to SequenceController',
  );
});

// Flight math, simulated with the same step/ease the useFrame block uses:
// from a far-out pose the flight must arrive EXACTLY on the spawn pose
// (position) and look at the spawn lookAt with the target yaw/pitch.
test('home flight: simulated flight lands exactly on the spawn pose', () => {
  const target = hubHomeTarget();
  let pos = [1200, 400, -1500]; // far out, past ring 3
  const legTotal = Math.hypot(
    target.position[0] - pos[0],
    target.position[1] - pos[1],
    target.position[2] - pos[2],
  );
  let arrived = false;
  let steps = 0;
  while (!arrived && steps < 10000) {
    const remaining = Math.hypot(
      target.position[0] - pos[0],
      target.position[1] - pos[1],
      target.position[2] - pos[2],
    );
    const progress = legTotal > 0 ? Math.min(1, Math.max(0, 1 - remaining / legTotal)) : 1;
    const speed = ANGLE_VIEW_BASE_SPEED * ANGLE_VIEW_SPEED_MULT * angleViewEaseFactor(progress);
    const stepped = angleViewStep({ from: pos, to: target.position, speed, delta: 1 / 60 });
    pos = stepped.pos;
    arrived = stepped.arrived;
    steps += 1;
  }
  assert.ok(arrived, `flight never arrived after ${steps} steps`);
  assert.deepEqual(pos, target.position, 'flight did not land exactly on the spawn position');
  const yp = angleViewYawPitch({ from: pos, lookAt: target.lookAt });
  assert.ok(Math.abs(yp.yaw - target.yaw) < 1e-9, 'landing yaw does not match the spawn pose');
  assert.ok(Math.abs(yp.pitch - target.pitch) < 1e-9, 'landing pitch does not match the spawn pose');
});
