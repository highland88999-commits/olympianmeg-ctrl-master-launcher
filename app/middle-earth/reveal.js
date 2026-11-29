/* MIDDLE-EARTH — THE RING CHEST REVEAL.
 *
 * Merlin, Nov 28: when a user opens a ring chest, the ring rises
 * to eye level, rotates once and glows, then flows into the
 * backpack where the user activates it (Wear).
 *
 * Pure state machine + pose math (no THREE import): the chest
 * builder (gondor.js) owns the mesh; this owns the timing.
 * Stages, unhurried: RISE 1.6 s, ROTATE 2.2 s (exactly one full
 * turn), FLOW 1.2 s — about 5 s from lid-open to backpack.
 *
 * 'Flow' reads two ways and the build covers both: the ring GLOWS
 * (emissive pulse) while it rotates, then FLOWS — it flies toward
 * the walker and shrinks into the backpack.
 *
 * Skippable-safe: if the walker leaves the chest behind mid-reveal
 * (more than REVEAL_NEAR_M away at a stage boundary), the reveal
 * fast-forwards to done and the claim still lands — the ring is
 * never lost, never left floating. */

export const REVEAL_RISE_S = 1.6;
export const REVEAL_ROTATE_S = 2.2;
export const REVEAL_FLOW_S = 1.2;
export const REVEAL_TOTAL_S = REVEAL_RISE_S + REVEAL_ROTATE_S + REVEAL_FLOW_S;
/** The walker must stay within this of the chest, or the reveal
 *  fast-forwards to the claim. */
export const REVEAL_NEAR_M = 10;

export function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
export function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
export function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
export function lerp(a, b, t) { return a + (b - a) * t; }

/** A fresh reveal: idle until the lid finishes, then rising. */
export function createReveal() {
  return { stage: 'idle', t: 0 };
}

/**
 * Step the machine one frame. opts: { near } — false when the
 * walker has left the chest behind; the reveal then jumps to done
 * so the claim still lands. Returns { state, done }.
 */
export function revealStep(state, dt, opts) {
  const s = { stage: state.stage, t: state.t };
  if (s.stage === 'done') return { state: s, done: true };
  if (s.stage === 'idle') s.stage = 'rising';
  if (opts && opts.near === false) {
    s.stage = 'done'; s.t = 0;
    return { state: s, done: true };
  }
  const d = Math.max(0, dt);
  s.t += d;
  const dur = s.stage === 'rising' ? REVEAL_RISE_S
    : s.stage === 'rotating' ? REVEAL_ROTATE_S : REVEAL_FLOW_S;
  if (s.t >= dur) {
    s.t = 0;
    s.stage = s.stage === 'rising' ? 'rotating'
      : s.stage === 'rotating' ? 'flowing' : 'done';
  }
  return { state: s, done: s.stage === 'done' };
}

/**
 * The ring's pose for a reveal state. from/eye/walkerEye are
 * chest-local {x,y,z}: from = where the ring leaves the chest,
 * eye = eye level in front of the walker, walkerEye = the walker's
 * live eye point (the flow's target).
 * Returns { pos, rotY, scale, glow } — glow multiplies the ring's
 * base emissiveIntensity. rotY turns exactly 2π once, during the
 * rotating stage only.
 */
export function revealPose(state, from, eye, walkerEye) {
  const p = state.stage === 'rising' ? clamp01(state.t / REVEAL_RISE_S)
    : state.stage === 'rotating' ? clamp01(state.t / REVEAL_ROTATE_S)
    : state.stage === 'flowing' ? clamp01(state.t / REVEAL_FLOW_S) : 1;
  if (state.stage === 'rising' || state.stage === 'idle') {
    const e = easeOutCubic(p);
    return {
      pos: { x: lerp(from.x, eye.x, e), y: lerp(from.y, eye.y, e), z: lerp(from.z, eye.z, e) },
      rotY: 0, scale: 1, glow: 1 + 0.4 * e,
    };
  }
  if (state.stage === 'rotating') {
    return {
      pos: { x: eye.x, y: eye.y, z: eye.z },
      rotY: p * Math.PI * 2,
      scale: 1,
      glow: 1.4 + 0.9 * Math.sin(p * Math.PI),
    };
  }
  if (state.stage === 'flowing') {
    const e = easeInOut(p);
    return {
      pos: { x: lerp(eye.x, walkerEye.x, e), y: lerp(eye.y, walkerEye.y, e), z: lerp(eye.z, walkerEye.z, e) },
      rotY: Math.PI * 2,
      scale: 1 - 0.95 * e,
      glow: Math.max(0.2, 1.4 * (1 - e)),
    };
  }
  return { pos: { x: walkerEye.x, y: walkerEye.y, z: walkerEye.z }, rotY: Math.PI * 2, scale: 0.05, glow: 0.2 };
}

/**
 * The eye-level target for a chest, in world coords: halfway
 * between the walker and the chest, at the walker's eye height —
 * in front of them, at eye level, never behind them.
 */
export function chestEyeTarget(walker, chest, eyeY) {
  return { x: (walker.x + chest.x) / 2, y: eyeY, z: (walker.z + chest.z) / 2 };
}
