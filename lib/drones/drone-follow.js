// lib/drones/drone-follow.js — screen-space follow formation for the
// streaming drones (Merlin, Dec 22 2026: "the streaming drones
// follow user everywhere they go as long as it's within a 3d
// world").
//
// The hub swarm (drone-agent.js) flies in world space above the
// walker. Every other 3D realm renders through ControlsCore, which
// has no access to the host scene's camera or character position —
// so the universal overlay flies the same 4 drones in SCREEN space:
// a formation around screen centre, where the user character sits
// in third person (and where the view centres in first person).
// Slots stay in the upper third, off to the sides: never over the
// centre character, never over the top-left stats, the top-right
// INFO/REALM orbs, or the side orb columns.
//
// Follow feel: the formation anchor lags behind pointer/look
// movement (a small clamped sway impulse that decays back to
// centre) and each drone eases onto its slot with frame-rate
// independent damping, plus a gentle hover bob. Pure module — the
// overlay component only renders what this computes.

/** The 4 screen slots, NDC-style: x/y in [-1, 1], y up. */
export const DRONE_SCREEN_SLOTS = Object.freeze([
  Object.freeze({ id: 'close-left', x: -0.52, y: 0.4, scale: 1 }),
  Object.freeze({ id: 'close-right', x: 0.52, y: 0.4, scale: 1 }),
  Object.freeze({ id: 'high-left', x: -0.3, y: 0.66, scale: 0.8 }),
  Object.freeze({ id: 'high-right', x: 0.3, y: 0.66, scale: 0.8 }),
]);

/** Centre keep-out: no slot may sit this close to screen centre. */
export const DRONE_CENTRE_KEEP_OUT_X = 0.28;
/** Orb-column keep-out: slots stay inside this |x| (columns hug edges). */
export const DRONE_EDGE_KEEP_OUT_X = 0.68;
/** Stats/orb-row keep-out: slots stay below this y (top row owns it). */
export const DRONE_TOP_KEEP_OUT_Y = 0.78;

/** Hover bob: amplitude in NDC units, speed rad/s (gentle). */
export const DRONE_BOB_AMPLITUDE = 0.012;
export const DRONE_BOB_SPEED = 1.2;

/** Ease rate (1/s) for a drone settling onto its slot — the lag. */
export const DRONE_EASE_RATE = 3.2;
/** Sway: max anchor offset (NDC) and how fast it decays to centre. */
export const DRONE_SWAY_MAX = 0.06;
export const DRONE_SWAY_DECAY_RATE = 1.6;
/** Pointer-drag pixels -> sway impulse gain (opposite the drag). */
export const DRONE_SWAY_GAIN = 0.00045;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Frame-rate independent exponential damping factor for dt seconds. */
export function dampFactor(rate, dt) {
  if (!(dt > 0)) return 0;
  return 1 - Math.exp(-rate * dt);
}

/** Hover bob offset for drone i at time t (0 under reduced motion). */
export function bobOffset(t, i, reducedMotion = false) {
  if (reducedMotion) return 0;
  return Math.sin(t * DRONE_BOB_SPEED + i * 1.7) * DRONE_BOB_AMPLITUDE;
}

/**
 * Fresh follow state: each drone starts ON its slot (no fly-in
 * across the character on realm entry), anchor centred.
 */
export function spawnFollowState() {
  return {
    anchor: { x: 0, y: 0 },
    drones: DRONE_SCREEN_SLOTS.map((s) => ({ id: s.id, x: s.x, y: s.y, scale: s.scale })),
  };
}

/**
 * Add a pointer-drag impulse to the anchor sway: the formation
 * trails opposite the drag, clamped so it can never drift over
 * the centre character or into the orb columns.
 */
export function swayImpulse(state, dxPx, dyPx) {
  state.anchor.x = clamp(state.anchor.x - dxPx * DRONE_SWAY_GAIN, -DRONE_SWAY_MAX, DRONE_SWAY_MAX);
  state.anchor.y = clamp(state.anchor.y + dyPx * DRONE_SWAY_GAIN, -DRONE_SWAY_MAX, DRONE_SWAY_MAX);
  return state;
}

/**
 * Advance the formation one frame. Mutates and returns state.
 * input: { t (s), dt (s), reducedMotion } — reduced motion pins
 * the static formation (no bob, no sway, drones on their slots).
 */
export function stepFollow(state, { t = 0, dt = 0, reducedMotion = false } = {}) {
  if (reducedMotion) {
    state.anchor.x = 0;
    state.anchor.y = 0;
    state.drones.forEach((d, i) => {
      d.x = DRONE_SCREEN_SLOTS[i].x;
      d.y = DRONE_SCREEN_SLOTS[i].y;
    });
    return state;
  }
  const decay = dampFactor(DRONE_SWAY_DECAY_RATE, dt);
  state.anchor.x += (0 - state.anchor.x) * decay;
  state.anchor.y += (0 - state.anchor.y) * decay;
  const ease = dampFactor(DRONE_EASE_RATE, dt);
  state.drones.forEach((d, i) => {
    const slot = DRONE_SCREEN_SLOTS[i];
    const tx = slot.x + state.anchor.x;
    const ty = slot.y + state.anchor.y + bobOffset(t, i, false);
    d.x += (tx - d.x) * ease;
    d.y += (ty - d.y) * ease;
  });
  return state;
}

/** NDC slot -> overlay-canvas world position for a viewport w x h. */
export function slotToWorld(ndc, viewportWidth, viewportHeight) {
  return { x: (ndc.x * viewportWidth) / 2, y: (ndc.y * viewportHeight) / 2 };
}
