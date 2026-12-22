// lib/skyscraper/eternal-flame-cutscene.js — ETERNAL FLAME
// CUTSCENE (Merlin Dec 21 2026): click the gyro orb/ring ->
// character walks to the flame, a sorcerer gestures, the orb
// rises, then it sucks the user in — black-hole transport to
// the hub. SKIP orb always on screen; both hearths (ground
// plaza + Floor 99 crown); FAILSAFE: the sequence is hard-
// capped and every path (finish, skip, stall, error) ends in
// transport — the user can never be trapped in the cutscene.
//
// Pure timeline math: the engine renders it, the page owns
// SKIP + the failsafe timer, node tests pin the phases.

/** Hard cap: transport fires by this many ms, whatever happens. */
export const FLAME_CUTSCENE_MAX_MS = 9000;
/** Page failsafe timer (ms): assigns the hub route outright. */
export const FLAME_CUTSCENE_FAILSAFE_MS = 9500;

export const FLAME_HEARTHS = Object.freeze({
  // Ground plaza hearth (Exterior): flame at z120, player eye
  // line y -478.3; stand south of it facing the flame (-Z).
  ground: Object.freeze({
    flame: [0, -479.9, 120], scale: 1,
    stand: [0, -478.3, 128.5], heading: 0,
    sorcerer: [4.6, -479.9, 124.5],
  }),
  // Floor 99 crown hearth (TowerHall): flame [0,0,-8] scale
  // 1.35, hall floor y0; stand south facing the flame (-Z).
  crown: Object.freeze({
    flame: [0, 0, -8], scale: 1.35,
    stand: [0, 0, 1.8], heading: 0,
    sorcerer: [4.2, 0, -4.6],
  }),
});
export function hearthFor(hearth) {
  return FLAME_HEARTHS[hearth] || FLAME_HEARTHS.ground;
}

/** Orb centre (world) for a hearth at a rise amount 0..1. */
export function flameOrbCentre(hearth, riseT = 0) {
  const h = hearthFor(hearth);
  const r = Math.max(0, Math.min(1, riseT));
  return [
    h.flame[0],
    h.flame[1] + (6 + r * 7.5) * h.scale,
    h.flame[2],
  ];
}

const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
const ease = (t) => { const x = clamp01(t); return x * x * (3 - 2 * x); };

/**
 * Phase boundaries (ms) for a walk of `walkDistM` metres.
 * Walk is distance-scaled but capped so a far click never
 * becomes a long hike; total always under the hard cap.
 */
export function flameCutsceneTimeline(walkDistM = 8) {
  const walkMs = Math.round(Math.max(900, Math.min(3200, (walkDistM / 7) * 1000)));
  const gestureMs = 1600;
  const riseMs = 1500;
  const suckMs = 1700;
  const totalMs = walkMs + gestureMs + riseMs + suckMs;
  return { walkMs, gestureMs, riseMs, suckMs, totalMs: Math.min(totalMs, FLAME_CUTSCENE_MAX_MS) };
}

/**
 * Cutscene state at `elapsedMs`. `from` = player position when
 * the flame was clicked. skip=true jumps straight to the suck
 * (transport still plays, briefly — never a hard cut, never a
 * trap). Returns everything the renderer needs:
 *  phase: 'walk'|'gesture'|'rise'|'suck'|'transport'
 *  player: [x,y,z], heading, playerScale, walking
 *  orbRise 0..1, vortex 0..1 (black-hole strength), gestureT
 *  sorcererArm: radians of gesture swing, done (transport now)
 */
export function flameCutsceneAt(elapsedMs, { hearth = 'ground', from = null, skip = false } = {}) {
  const h = hearthFor(hearth);
  const start = from && from.length === 3 ? from : h.stand;
  const walkDist = Math.hypot(h.stand[0] - start[0], h.stand[2] - start[2]);
  const tl = flameCutsceneTimeline(walkDist);
  let t = Math.max(0, Number(elapsedMs) || 0);
  if (skip) t = Math.max(t, tl.walkMs + tl.gestureMs + tl.riseMs);
  if (t >= tl.totalMs || t >= FLAME_CUTSCENE_MAX_MS) {
    const c = flameOrbCentre(hearth, 1);
    return {
      phase: 'transport', done: true, player: c, heading: h.heading,
      playerScale: 0.02, walking: false, orbRise: 1, vortex: 1,
      gestureT: 1, sorcererArm: 0, timeline: tl,
    };
  }
  const walkEnd = tl.walkMs;
  const gestureEnd = walkEnd + tl.gestureMs;
  const riseEnd = gestureEnd + tl.riseMs;
  if (t < walkEnd) {
    const k = ease(t / walkEnd);
    const dx = h.stand[0] - start[0], dz = h.stand[2] - start[2];
    return {
      phase: 'walk', done: false,
      player: [start[0] + dx * k, start[1] + (h.stand[1] - start[1]) * k, start[2] + dz * k],
      heading: walkDist > 0.5 ? Math.atan2(-dx, -dz) : h.heading,
      playerScale: 1, walking: walkDist > 0.5, orbRise: 0, vortex: 0,
      gestureT: 0, sorcererArm: 0, timeline: tl,
    };
  }
  if (t < gestureEnd) {
    const g = (t - walkEnd) / tl.gestureMs;
    return {
      phase: 'gesture', done: false, player: [...h.stand], heading: h.heading,
      playerScale: 1, walking: false, orbRise: ease(g) * 0.25, vortex: g * 0.3,
      gestureT: g,
      // Both arms sweep up and circle — the summoning gesture.
      sorcererArm: -2.4 * ease(g) + Math.sin(g * Math.PI * 4) * 0.35 * g,
      timeline: tl,
    };
  }
  if (t < riseEnd) {
    const r = (t - gestureEnd) / tl.riseMs;
    return {
      phase: 'rise', done: false, player: [...h.stand], heading: h.heading,
      playerScale: 1, walking: false, orbRise: 0.25 + ease(r) * 0.75,
      vortex: 0.3 + r * 0.5, gestureT: 1,
      sorcererArm: -2.4 + Math.sin(r * Math.PI * 6) * 0.3,
      timeline: tl,
    };
  }
  // Suck: spiral from the stand point into the risen orb centre,
  // shrinking as the black hole takes them.
  const s = clamp01((t - riseEnd) / tl.suckMs);
  const k = ease(s);
  const c = flameOrbCentre(hearth, 1);
  const ang = s * Math.PI * 5;
  const rad = (1 - k) * Math.hypot(h.stand[0] - c[0], h.stand[2] - c[2]);
  const baseAng = Math.atan2(h.stand[2] - c[2], h.stand[0] - c[0]);
  return {
    phase: 'suck', done: false,
    player: [
      c[0] + Math.cos(baseAng + ang) * rad,
      h.stand[1] + (c[1] - h.stand[1]) * k,
      c[2] + Math.sin(baseAng + ang) * rad,
    ],
    heading: h.heading + ang, playerScale: Math.max(0.02, 1 - k * 0.98),
    walking: false, orbRise: 1, vortex: 0.8 + s * 0.2, gestureT: 1,
    sorcererArm: -2.4 + Math.sin(s * Math.PI * 8) * 0.25, timeline: tl,
  };
}
