// lib/sports/hockey-round7.js — Hockey Round 7 pure helpers (Merlin's
// verdict, delegated Dec 20: best user experience). Facing, head swivel,
// puck-anchored camera, off-frame indicator geometry, and AI pass choice.
// Pure logic, node-tested; the page owns THREE + DOM.

export const HEAD_SWIVEL_MAX = Math.PI / 3; // ±60°
export const BODY_TURN_RATE = 7; // rad/s exponential approach

/** Shortest signed angle from a to b, in (-pi, pi]. */
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Smoothly turn `current` toward `target` (frame-rate independent). */
export function lerpAngle(current, target, dt, rate = BODY_TURN_RATE) {
  const k = 1 - Math.exp(-rate * Math.max(0, dt || 0));
  return current + angleDelta(current, target) * k;
}

/** Yaw that faces a world direction (model forward is +z). */
export function yawToward(fromX, fromZ, toX, toZ) {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

/**
 * Body yaw for one frame: skaters face their velocity heading when moving
 * (no more sideways/backwards gliding); at low speed they face the puck so
 * they read ready; the goalie always tracks the puck. Smooth-lerped.
 */
export function bodyYaw({ current = 0, vx = 0, vz = 0, x = 0, z = 0, puck = null, isGoalie = false, dt = 0.016 }) {
  const speed = Math.hypot(vx, vz);
  let target = current;
  if (isGoalie && puck) target = yawToward(x, z, puck.x, puck.z);
  else if (speed > 0.8) target = Math.atan2(vx, vz);
  else if (puck) target = yawToward(x, z, puck.x, puck.z);
  return lerpAngle(current, target, dt, isGoalie ? 10 : BODY_TURN_RATE);
}

/**
 * Head swivel relative to the body: look toward the puck (or movement when
 * carrying), clamped to ±60° so heads never spin owl-style. Returns the
 * smoothed swivel for this frame.
 */
export function headSwivel({ current = 0, bodyYaw: yaw = 0, x = 0, z = 0, puck = null, vx = 0, vz = 0, carrying = false, dt = 0.016 }) {
  let target = 0;
  if (carrying && Math.hypot(vx, vz) > 0.8) target = angleDelta(yaw, Math.atan2(vx, vz));
  else if (puck) target = angleDelta(yaw, yawToward(x, z, puck.x, puck.z));
  target = Math.max(-HEAD_SWIVEL_MAX, Math.min(HEAD_SWIVEL_MAX, target));
  const k = 1 - Math.exp(-9 * Math.max(0, dt || 0));
  const next = current + (target - current) * k;
  return Math.max(-HEAD_SWIVEL_MAX, Math.min(HEAD_SWIVEL_MAX, next));
}

/**
 * Camera anchor during gameplay: anchored on the puck, biased so the human
 * stays framed when reasonably close. Far apart, the puck wins outright
 * (the red edge indicator then points back to the human). `spread` lets
 * the page widen the rig a little as the two separate.
 */
export function hockeyCameraAnchor(puck, you) {
  if (!puck) return { x: you ? you.x : 0, z: you ? you.z : 0, spread: 0 };
  if (!you) return { x: puck.x, z: puck.z, spread: 0 };
  const dist = Math.hypot(you.x - puck.x, you.z - puck.z);
  if (dist > 16) return { x: puck.x, z: puck.z, spread: dist };
  const w = 0.68; // puck weight
  return {
    x: puck.x * w + you.x * (1 - w),
    z: puck.z * w + you.z * (1 - w),
    spread: dist,
  };
}

/**
 * Off-frame indicator geometry. `pt` is the human projected to screen px
 * ({x, y, behind}); returns null when comfortably on screen, else the
 * clamped edge position + arrow angle (deg, 0 = pointing up) + distance
 * cue in metres from the puck. Bottom corners are kept clear of the
 * joystick (left) and the PASS/CHECK/SHOOT orbs (right).
 */
export function offFrameIndicator(pt, width, height, distM = 0) {
  if (!pt || !width || !height) return null;
  let { x, y } = pt;
  if (pt.behind) { x = width - x; y = height + 40; }
  const margin = 34;
  const onScreen = !pt.behind && x >= margin && x <= width - margin && y >= 64 && y <= height - margin;
  if (onScreen) return null;
  const cx = width / 2;
  const cy = height / 2;
  const angle = Math.atan2(x - cx, -(y - cy)) * 180 / Math.PI;
  let ex = Math.max(30, Math.min(width - 30, x));
  let ey = Math.max(72, Math.min(height - 44, y));
  // Keep clear of the control orbs in the bottom corners.
  if (ey > height - 250 && (ex < 175 || ex > width - 195)) ey = height - 250;
  return { x: Math.round(ex), y: Math.round(ey), angle: Math.round(angle), dist: Math.max(0, Math.round(distM)) };
}

// ---- AI passing -------------------------------------------------------

function nearestOpponentDist(state, p) {
  let best = Infinity;
  for (const q of state.players) {
    if (q.team === p.team || q.role === 'G' || q.penalty > 0 || q.benched) continue;
    best = Math.min(best, Math.hypot(q.x - p.x, q.z - p.z));
  }
  return best;
}

/** How good a pass option a teammate is: open, up-ice, reachable, clear lane. */
export function passOptionScore(state, carrier, mate) {
  const att = carrier.team === 'blue' ? -1 : 1; // blue attacks -z
  const upIce = (mate.z - carrier.z) * att;
  const dist = Math.hypot(mate.x - carrier.x, mate.z - carrier.z);
  const openness = Math.min(10, nearestOpponentDist(state, mate));
  // Lane clearance: nearest opponent to the pass segment.
  let lane = Infinity;
  for (const q of state.players) {
    if (q.team === carrier.team || q.role === 'G' || q.penalty > 0 || q.benched) continue;
    const dx = mate.x - carrier.x;
    const dz = mate.z - carrier.z;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((q.x - carrier.x) * dx + (q.z - carrier.z) * dz) / len2));
    lane = Math.min(lane, Math.hypot(q.x - (carrier.x + dx * t), q.z - (carrier.z + dz * t)));
  }
  return openness * 1.6 + upIce * 0.55 - dist * 0.22 + Math.min(4, lane) * 0.8;
}

/** The best-placed teammate to pass to (never the goalie / boxed / benched). */
export function bestPassMate(state, carrier) {
  let best = null;
  let bestScore = -Infinity;
  for (const q of state.players) {
    if (q.team !== carrier.team || q.id === carrier.id || q.role === 'G' || q.penalty > 0 || q.benched) continue;
    const s = passOptionScore(state, carrier, q);
    if (s > bestScore) { bestScore = s; best = q; }
  }
  return best ? { mate: best, score: bestScore } : null;
}

/**
 * Should the AI carrier pass this step? Yes when pressured, or when a
 * teammate is clearly better placed (more open and not giving up ice).
 * Rates are per-second so frame rate never changes how often they pass.
 * Returns the mate to pass to, or null to keep carrying.
 */
export function aiPassDecision(state, carrier, rng = Math.random, dt = 1 / 60) {
  if ((carrier.passCd || 0) > 0) return null;
  const found = bestPassMate(state, carrier);
  if (!found) return null;
  const pressure = nearestOpponentDist(state, carrier);
  const mateOpen = nearestOpponentDist(state, found.mate);
  const att = carrier.team === 'blue' ? -1 : 1;
  const upIce = (found.mate.z - carrier.z) * att;
  const pressured = pressure < 3.5;
  const betterPlaced = mateOpen > pressure + 2.5 && upIce > -3;
  if (!pressured && !betterPlaced) return null;
  const rate = pressured ? 3.2 : 1.1; // passes per second of opportunity
  const p = 1 - Math.exp(-rate * Math.max(0, dt || 0));
  return rng() < p ? found.mate : null;
}
