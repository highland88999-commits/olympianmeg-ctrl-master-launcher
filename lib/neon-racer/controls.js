// lib/neon-racer/controls.js — true-direction steering (Merlin,
// Dec 16 2026: "right goes right, left goes left, up is up and
// down is down").
//
// ROOT CAUSE of the inversion: the chase camera sits at z=-60
// looking toward +z (render.js), so world +x renders on the LEFT
// of the screen. The old input mapped screen-right to world +x,
// so the ship flew left when Merlin steered right. Every input
// path (joystick, drag, keyboard) now goes through here, and the
// tests pin the RENDERED direction, not the raw world sign.
//
// Pure module: no DOM — node tests pin every direction.

export const JOYSTICK_RADIUS_PX = 48;
export const JOYSTICK_SPEED = 34; // world units / second at full tilt
export const JOYSTICK_DEADZONE = 0.12;

/** Screen-space joystick vector from a pixel drag offset.
 *  x: +right / -left. y: +down / -up (screen convention).
 *  Clamped to the unit circle, deadzone applied. */
export function joystickFromDelta(dxPx, dyPx, radiusPx = JOYSTICK_RADIUS_PX) {
  const r = Math.max(1, radiusPx);
  let x = dxPx / r;
  let y = dyPx / r;
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  if (Math.hypot(x, y) < JOYSTICK_DEADZONE) return { x: 0, y: 0 };
  return { x, y };
}

/** World-space ship-target delta for one frame of joystick tilt.
 *  World x is negated (camera mirror, see header); world y is
 *  negated because screen y grows downward and world y is up. */
export function shipDeltaFromJoystick(joy, dt, speed = JOYSTICK_SPEED) {
  return { dx: -joy.x * speed * dt, dy: -joy.y * speed * dt };
}

/** Where a world delta lands on screen: +x right, +y up.
 *  This is the direction Merlin sees — tests assert on this. */
export function renderedDelta(worldDelta) {
  return { x: -worldDelta.dx, y: worldDelta.dy };
}

/** Keyboard steering as a joystick vector (arrows / WASD). */
export function joystickFromKeys(keys) {
  const has = (k) => keys.has(k);
  return {
    x: (has('arrowright') || has('d') ? 1 : 0) - (has('arrowleft') || has('a') ? 1 : 0),
    y: (has('arrowdown') || has('s') ? 1 : 0) - (has('arrowup') || has('w') ? 1 : 0),
  };
}

/** Drag-to-steer: screen point -> ship target in world coords.
 *  Right half of the screen targets the ship's rendered right. */
export function screenPointToShipTarget(px, py, rect, unit) {
  return {
    x: -(px - rect.left - rect.width / 2) / unit,
    y: (rect.height / 2 - (py - rect.top)) / unit,
  };
}
