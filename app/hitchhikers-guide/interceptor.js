// interceptor.js — the Dart Interceptor, evolved into the Guide
// (Merlin, Dec 25 2026: "evolve this program to match the
// interceptor"). The Interceptor is the Dart — "fastest thing in
// the sky", green #00ff88 (components/argo/VehicleArchetypes.jsx).
// Pure logic, no DOM: it patrols the singularity, locks the body
// in most danger of being consumed, dives on it at interceptor
// speed, and deflects it into a safe orbit instead of letting
// the hole take it. Numbers builder-derived, Merlin to ratify.

export const INTERCEPTOR_GREEN = '#00ff88';
export const INTERCEPTOR_NAME = 'Dart Interceptor';
export const INTERCEPTOR_TAGLINE = 'Interceptor — fastest thing in the sky';
export const INTERCEPTOR_MAX_SPEED = 520; // px/s, faster than any body (cap 260)
export const INTERCEPTOR_ACCEL = 900; // px/s^2 steering
export const INTERCEPTOR_CAPTURE_PAD = 14; // px beyond body radius
export const INTERCEPTOR_COOLDOWN_S = 1.2; // between intercepts
export const INTERCEPTOR_SAFE_ORBIT_SPEED = 150; // tangential rescue kick

export function createInterceptor(width, height) {
  return {
    active: false,
    x: width / 2,
    y: height * 0.16,
    vx: 0,
    vy: 0,
    heading: 0, // radians, for the 3D hull
    speed: 0,
    target: null, // body reference while locked
    rescued: 0,
    cooldown: 0,
    patrolAngle: 0,
  };
}

// The body in most danger: closest to the horizon relative to its
// size, skipping bodies already rescued into a safe orbit.
export function pickTarget(world) {
  // Reverse gravity: nothing is falling in, so nothing needs
  // intercepting — the Dart just patrols until gravity is restored.
  if (world.gravitySign < 0) return null;
  let best = null;
  let bestScore = Infinity;
  for (const b of world.bodies) {
    if (b.rescued) continue;
    const d = Math.hypot(b.x - world.hole.x, b.y - world.hole.y);
    const score = d - b.radius;
    if (score < bestScore) {
      bestScore = score;
      best = b;
    }
  }
  return best;
}

function steer(ship, tx, ty, dt, maxSpeed) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Desired velocity: full speed far away, easing in close so the
  // Dart arrives on the body instead of orbiting it forever.
  const desired = Math.min(maxSpeed, 120 + dist * 2.2);
  const dvx = (dx / dist) * desired - ship.vx;
  const dvy = (dy / dist) * desired - ship.vy;
  const dv = Math.hypot(dvx, dvy);
  const maxDv = INTERCEPTOR_ACCEL * dt;
  const k = dv > maxDv ? maxDv / dv : 1;
  ship.vx += dvx * k;
  ship.vy += dvy * k;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.speed = Math.hypot(ship.vx, ship.vy);
  if (ship.speed > 4) ship.heading = Math.atan2(ship.vy, ship.vx);
  return dist;
}

// Advance the Interceptor one step. Returns 'rescued' on the step
// it deflects a body, otherwise null.
export function stepInterceptor(world, ship, dt) {
  if (!ship || !ship.active || !(dt > 0)) return null;
  const step = Math.min(dt, 0.05);
  if (ship.cooldown > 0) ship.cooldown -= step;

  // Drop a stale lock (body consumed or already rescued), and
  // stand down the moment gravity reverses.
  if (world.gravitySign < 0) ship.target = null;
  if (ship.target && !world.bodies.includes(ship.target)) ship.target = null;
  if (ship.target && ship.target.rescued) ship.target = null;
  if (!ship.target && ship.cooldown <= 0) ship.target = pickTarget(world);

  if (ship.target) {
    const b = ship.target;
    // Lead the target slightly — an interceptor aims where the
    // body will be, not where it was.
    const distNow = Math.hypot(b.x - ship.x, b.y - ship.y);
    const lead = Math.min(0.35, distNow / INTERCEPTOR_MAX_SPEED);
    const dist = steer(ship, b.x + b.vx * lead, b.y + b.vy * lead, step, INTERCEPTOR_MAX_SPEED);
    if (dist < b.radius + INTERCEPTOR_CAPTURE_PAD) {
      // Deflect: tangential kick away from the hole into a safe
      // orbit. The body is marked rescued so it is never farmed.
      const dx = b.x - world.hole.x;
      const dy = b.y - world.hole.y;
      const d = Math.hypot(dx, dy) || 1;
      const tx = -dy / d;
      const ty = dx / d;
      const dir = (b.vx * tx + b.vy * ty) >= 0 ? 1 : -1;
      b.vx = tx * dir * INTERCEPTOR_SAFE_ORBIT_SPEED + (dx / d) * 40;
      b.vy = ty * dir * INTERCEPTOR_SAFE_ORBIT_SPEED + (dy / d) * 40;
      b.rescued = true;
      world.flashes.push({ x: b.x, y: b.y, age: 0, color: INTERCEPTOR_GREEN });
      ship.rescued += 1;
      ship.target = null;
      ship.cooldown = INTERCEPTOR_COOLDOWN_S;
      return 'rescued';
    }
    return null;
  }

  // No target: patrol a wide ring around the hole, nose tangential.
  ship.patrolAngle += step * 0.45;
  const ring = Math.min(world.width, world.height) * 0.34;
  steer(
    ship,
    world.hole.x + Math.cos(ship.patrolAngle) * ring,
    world.hole.y + Math.sin(ship.patrolAngle) * ring,
    step,
    INTERCEPTOR_MAX_SPEED * 0.55
  );
  return null;
}

// Warp-streak intensity 0..1 for the view layer: the field streaks
// hardest when the Interceptor is at full dive, matching the
// radial speed lines in Merlin's footage.
export function warpIntensity(ship) {
  if (!ship || !ship.active) return 0.25;
  return Math.min(1, 0.35 + (ship.speed / INTERCEPTOR_MAX_SPEED) * 0.65);
}
