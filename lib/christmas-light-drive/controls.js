// lib/christmas-light-drive/controls.js — TRUE-DIRECTION driving
// (Merlin, Dec 16 2026: right goes right, left goes left, up is up,
// down is down — in the camera AND on the joystick).
//
// Pure module: no DOM, no three.js. The page feeds it the shared
// joystick (WalkJoystick: push right = x +1, push up = y +1) and
// the keyboard state (walk-input: D/right = strafe +1, W/up =
// fwd +1); everything direction-shaped lives here so the tests can
// pin the RENDERED direction — what Merlin sees on screen — at
// every heading, not just the raw world sign.
//
// Conventions (unchanged from the Dec 1 build, now proven):
//   car heading h: forward = (sin h, cos h) in (x, z); h = PI
//     faces -z down the start straight. The chase camera sits
//     BEHIND the car looking along forward. Steering right
//     DECREASES h (below), and d(forward)/d(-h) = (-cos h, sin h);
//     at h = PI that is (+1, 0) = +x, which is screen-right when
//     facing -z. So screen-right carRight = (-cos h, sin h).
//   joystick x +1 (push right) = steer right: the nose swings
//     toward screen-right going forward, and in reverse the car
//     travels toward screen-right (wheel-right reversing, like a
//     real car) — both read as "right goes right" on screen.
//   joystick y +1 (push up) = throttle; y -1 (push down) = brake,
//     then slow reverse. Up is up, down is down.
//   drag right = look right (chase camera orbits left, view pans
//     right — the house applyLook sign); drag down = look down.
//     On release the offset recenters behind the car (shared
//     recenterLookOffset, consumed by the page).

/** Street caps (Merlin, Dec 16): the registry jet tuning hit
 *  972 km/h; the drive is a Christmas street, cap 16 m/s = 58 km/h. */
export const DRIVE_TUNING = Object.freeze({
  maxSpeed: 16, accel: 9, turnRate: 1.9, brakeRate: 14,
});
/** Reverse is capped at a quarter of top speed — reverse slowly. */
export const REVERSE_FRACTION = 0.25;
/** Gentle coast drag, as a fraction of accel, no pedal pressed. */
export const COAST_FRACTION = 0.25;
/** Chase camera: this far behind the car, this high above it. */
export const CHASE_DIST = 11;
export const CHASE_HEIGHT = 4.6;
/** Drag-look sensitivity (the shared walker LOOK_SENS). */
export const DRIVE_LOOK_SENS = 0.0032;
export const DRIVE_PITCH_LIMIT = 0.6;

export const clamp01 = (v) => Math.max(-1, Math.min(1, v));

/** Merge joystick + keyboard into one input. Both speak the same
 *  signs (right/up positive), so they simply add and clamp. */
export function driveInput(keys, joy) {
  return {
    fwd: clamp01(((keys && keys.fwd) || 0) + ((joy && joy.y) || 0)),
    strafe: clamp01(((keys && keys.strafe) || 0) + ((joy && joy.x) || 0)),
  };
}

/** The way the nose points, in world (x, z). */
export function carForward(heading) {
  return { x: Math.sin(heading), z: Math.cos(heading) };
}

/** Screen-right for a chase camera behind the car (see header). */
export function carRight(heading) {
  return { x: -Math.cos(heading), z: Math.sin(heading) };
}

/**
 * One driving step. Mutates and returns car {x, z, heading, speed}.
 * input: { fwd, strafe } each -1..1 (joystick signs above).
 * Turn rate scales with speed and flips in reverse, so the car
 * never turns on the spot and reverse steering reads true.
 */
export function stepCar(car, input, dt, tuning = DRIVE_TUNING) {
  const fwd = clamp01((input && input.fwd) || 0);
  const strafe = clamp01((input && input.strafe) || 0);
  if (fwd > 0) {
    car.speed += tuning.accel * fwd * dt;
  } else if (fwd < 0) {
    if (car.speed > 0) car.speed += fwd * tuning.brakeRate * dt;
    else car.speed += fwd * tuning.accel * 0.4 * dt;
  } else if (car.speed !== 0) {
    const drag = tuning.accel * COAST_FRACTION * dt;
    car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), drag);
  }
  const reverseCap = tuning.maxSpeed * REVERSE_FRACTION;
  car.speed = Math.max(-reverseCap, Math.min(tuning.maxSpeed, car.speed));
  const speedFactor = Math.min(1, Math.abs(car.speed) / tuning.maxSpeed);
  const steerSign = car.speed === 0 ? 0 : Math.sign(car.speed);
  // Steer right (strafe +1) swings the nose toward carRight.
  car.heading -= strafe * tuning.turnRate * speedFactor * steerSign * dt;
  const f = carForward(car.heading);
  car.x += f.x * car.speed * dt;
  car.z += f.z * car.speed * dt;
  return car;
}

/** Speed readout: honest km/h from m/s (cap 16 m/s = 58 km/h). */
export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 3.6);
}

/**
 * Chase camera placement for car + drag-look offset {yaw, pitch}.
 * Returns { position, lookAt } in world space. With offset zero
 * the camera is dead behind the car looking along forward;
 * yaw + (drag left) swings the view to screen-left, yaw -
 * (drag right, see applyDriveDrag) to screen-right.
 */
export function chaseCamera(car, offset) {
  const off = offset || { yaw: 0, pitch: 0 };
  const camAngle = car.heading + off.yaw;
  const f = { x: Math.sin(camAngle), z: Math.cos(camAngle) };
  return {
    position: {
      x: car.x - f.x * CHASE_DIST,
      y: CHASE_HEIGHT,
      z: car.z - f.z * CHASE_DIST,
    },
    lookAt: {
      x: car.x + f.x * 10,
      y: 1.4 + off.pitch * 6,
      z: car.z + f.z * 10,
    },
  };
}

/**
 * Drag-look while driving: drag right (dx +) looks right, drag
 * down (dy +) looks down. Mutates and returns offset {yaw, pitch}.
 * (Same signs as the shared walker's applyLook, so walking and
 * driving drags feel identical.)
 */
export function applyDriveDrag(offset, dx, dy, sens = DRIVE_LOOK_SENS) {
  offset.yaw -= dx * sens;
  offset.pitch -= dy * sens;
  if (offset.pitch > DRIVE_PITCH_LIMIT) offset.pitch = DRIVE_PITCH_LIMIT;
  if (offset.pitch < -DRIVE_PITCH_LIMIT) offset.pitch = -DRIVE_PITCH_LIMIT;
  return offset;
}

/**
 * Where a world-space direction lands on screen for the chase
 * camera: { right, forward } components — right +1 is dead
 * screen-right, forward +1 is away from the camera (up-screen).
 * Tests assert on this: it is the direction Merlin sees.
 */
export function renderedDirection(heading, dir) {
  const f = carForward(heading);
  const r = carRight(heading);
  return {
    right: dir.x * r.x + dir.z * r.z,
    forward: dir.x * f.x + dir.z * f.z,
  };
}
