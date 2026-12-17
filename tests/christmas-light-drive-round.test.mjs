import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  driveInput, stepCar, chaseCamera, applyDriveDrag, renderedDirection,
  carForward, speedKmh, DRIVE_TUNING,
} from '../lib/christmas-light-drive/controls.js';
import { DRIVE_WRAPS, driveWrap } from '../lib/christmas-light-drive/wraps.js';

// TRUE direction (Merlin Dec 16): right goes right, left goes left,
// up is up, down is down — joystick, keyboard AND camera, at every
// heading. Rendered direction is what Merlin sees on screen.
for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7, -2.3]) {
  // Joystick push right while moving forward: nose swings screen-right.
  const carR = { x: 0, z: 0, heading, speed: 8 };
  const beforeR = carForward(heading);
  stepCar(carR, driveInput(null, { x: 1, y: 0 }), 0.1);
  const turnR = renderedDirection(heading, {
    x: carForward(carR.heading).x - beforeR.x,
    z: carForward(carR.heading).z - beforeR.z,
  });
  assert.ok(turnR.right > 0, `joy right -> screen right @${heading}`);
  // Joystick push left: nose swings screen-left.
  const carL = { x: 0, z: 0, heading, speed: 8 };
  stepCar(carL, driveInput(null, { x: -1, y: 0 }), 0.1);
  const turnL = renderedDirection(heading, {
    x: carForward(carL.heading).x - beforeR.x,
    z: carForward(carL.heading).z - beforeR.z,
  });
  assert.ok(turnL.right < 0, `joy left -> screen left @${heading}`);
  // Keyboard D/right and A/left speak the same signs.
  assert.equal(driveInput({ fwd: 0, strafe: 1 }, null).strafe, 1);
  assert.equal(driveInput({ fwd: 0, strafe: -1 }, null).strafe, -1);
  // Joystick up / W: car travels away from camera (up-screen).
  const carU = { x: 0, z: 0, heading, speed: 0 };
  stepCar(carU, driveInput({ fwd: 1, strafe: 0 }, null), 0.5);
  assert.ok(renderedDirection(heading, carU).forward > 0, `up -> forward @${heading}`);
  // Joystick down / S from rest: slow reverse toward camera (down-screen).
  const carD = { x: 0, z: 0, heading, speed: 0 };
  stepCar(carD, driveInput(null, { x: 0, y: -1 }), 0.5);
  assert.ok(renderedDirection(heading, carD).forward < 0, `down -> reverse @${heading}`);
  // Reverse + steer right: car travels toward screen-right.
  const carRev = { x: 0, z: 0, heading, speed: -3 };
  stepCar(carRev, driveInput(null, { x: 1, y: -1 }), 0.4);
  assert.ok(renderedDirection(heading, carRev).right > 0, `reverse right -> screen right @${heading}`);
  // Camera sits behind the car looking along forward.
  const cam = chaseCamera({ x: 10, z: -5, heading, speed: 0 }, { yaw: 0, pitch: 0 });
  const toCam = renderedDirection(heading, { x: cam.position.x - 10, z: cam.position.z + 5 });
  assert.ok(toCam.forward < 0 && Math.abs(toCam.right) < 1e-9, `camera behind @${heading}`);
  const look = renderedDirection(heading, { x: cam.lookAt.x - 10, z: cam.lookAt.z + 5 });
  assert.ok(look.forward > 0 && Math.abs(look.right) < 1e-9, `camera looks forward @${heading}`);
}
// Drag-look: drag right looks right, drag down looks down.
{
  const off = { yaw: 0, pitch: 0 };
  applyDriveDrag(off, 100, 0);
  const cam = chaseCamera({ x: 0, z: 0, heading: Math.PI, speed: 0 }, off);
  assert.ok(renderedDirection(Math.PI, cam.lookAt).right > 0, 'drag right -> look right');
  const off2 = { yaw: 0, pitch: 0 };
  applyDriveDrag(off2, -100, 0);
  const cam2 = chaseCamera({ x: 0, z: 0, heading: Math.PI, speed: 0 }, off2);
  assert.ok(renderedDirection(Math.PI, cam2.lookAt).right < 0, 'drag left -> look left');
  const off3 = { yaw: 0, pitch: 0 };
  applyDriveDrag(off3, 0, 100);
  assert.ok(off3.pitch < 0, 'drag down -> look down');
  const off4 = { yaw: 0, pitch: 0 };
  applyDriveDrag(off4, 0, -100);
  assert.ok(off4.pitch > 0, 'drag up -> look up');
}
// Street caps + honest speed digits.
{
  const car = { x: 0, z: 0, heading: Math.PI, speed: 0 };
  for (let i = 0; i < 600; i++) stepCar(car, { fwd: 1, strafe: 0 }, 1 / 60);
  assert.equal(car.speed, DRIVE_TUNING.maxSpeed);
  assert.equal(speedKmh(car), 58);
  const rev = { x: 0, z: 0, heading: Math.PI, speed: 0 };
  for (let i = 0; i < 600; i++) stepCar(rev, { fwd: -1, strafe: 0 }, 1 / 60);
  assert.equal(speedKmh(rev), 14); // quarter-speed reverse
}

// Wraps: world + things, 16 rows, bundle paths.
assert.equal(DRIVE_WRAPS.length, 16);
for (const id of ['house-wall', 'house-window-lit', 'tree-bauble', 'tree-tinsel-gold',
  'tree-tinsel-silver', 'tree-star', 'driver-seat', 'steering-wheel', 'driver-coat', 'speed-orb']) {
  assert.ok(driveWrap(id), `wrap ${id}`);
  assert.equal(driveWrap(id).path, `/textures/christmas-light-drive/${id}.jpg`);
}

// Source guards: dressed trees, lit houses, seated driver hands on
// wheel, chosen hub character, circle orbs, selection off, digits.
const world = readFileSync(new URL('../components/christmas-light-drive/ChristmasLightDriveWorld.jsx', import.meta.url), 'utf8');
assert.match(world, /baubleGeo/);
assert.match(world, /tinselGoldMat/);
assert.match(world, /tinselSilverMat/);
assert.match(world, /topperMat/);
assert.match(world, /makeHouse/);
assert.match(world, /houseWindowMat.*emissiveIntensity: 2\.4/s);
assert.match(world, /wireNew\(m, 'house-wall'\)/);
const page = readFileSync(new URL('../app/christmas-light-drive/page.jsx', import.meta.url), 'utf8');
assert.match(page, /from '@\/lib\/christmas-light-drive\/controls'/);
assert.match(page, /stepCar\(car, input, dt\)/);
assert.match(page, /chaseCamera\(car, lookOffsetRef\.current\)/);
assert.match(page, /applyDriveDrag\(lookOffsetRef\.current, dx, dy\)/);
assert.match(page, /olympus\.profileCharacterId/);
assert.match(page, /LANDING_CHARACTER_KEY/);
assert.match(page, /seatBack/);
assert.match(page, /hands ON the rim/);
assert.match(page, /wheelGroup\.add\(hand\)/);
assert.match(page, /wheelRef\.current\.rotation\.z = steerRef\.current/);
assert.match(page, /borderRadius: '50%'/);
assert.match(page, /tabular-nums/);
assert.match(page, /rounded-full border border-\[#ffe066\] bg-black\/85/);
assert.match(page, /userSelect: 'none'/);
assert.match(page, /WebkitTouchCallout: 'none'/);
assert.doesNotMatch(page, /rounded-2xl/);
assert.doesNotMatch(page, /hint="Joystick/);
console.log('christmas-light-drive-round: all assertions passed');
