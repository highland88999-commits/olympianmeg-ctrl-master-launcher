// lib/lit-roads/model.js — Light Particle Road System, Merlin's design
// clarified 20 Dec 2026: "the lights are the lines on the roads and in
// the winter this light would shine through the snow. They light up
// ahead using built-in sensors with a clear thick coating that covers
// the roads that are already built, which will also seal the concrete
// so no more potholes" + "Barriers too."
//
// Pure logic, no rendering: how bright a line segment is given where it
// sits relative to the vehicle the road's sensors have detected.

/** Sensor wake: lines light this far ahead of the vehicle (~200 ft). */
export const WAKE_AHEAD_M = 61;
/** Gentle trail: lines fade out this far behind the vehicle. */
export const TRAIL_BEHIND_M = 25;
/** Ambient floor — nothing fully dark (glow law). */
export const AMBIENT_FLOOR = 0.12;

/**
 * Brightness 0..1 for a line segment `distAheadM` metres ahead of the
 * vehicle (negative = behind). Full inside the wake, easing to the
 * ambient floor at the wake edge and through the trail behind.
 */
export function lineBrightness(distAheadM) {
  const d = Number(distAheadM);
  if (!Number.isFinite(d)) return AMBIENT_FLOOR;
  if (d >= 0) {
    if (d <= WAKE_AHEAD_M * 0.55) return 1;
    if (d >= WAKE_AHEAD_M) return AMBIENT_FLOOR;
    const t = (d - WAKE_AHEAD_M * 0.55) / (WAKE_AHEAD_M * 0.45);
    return 1 - (1 - AMBIENT_FLOOR) * smooth(t);
  }
  const behind = -d;
  if (behind >= TRAIL_BEHIND_M) return AMBIENT_FLOOR;
  return 1 - (1 - AMBIENT_FLOOR) * smooth(behind / TRAIL_BEHIND_M);
}

/** Barrier/guardrail light lines wake with the road lines. */
export function barrierBrightness(distAheadM) {
  return lineBrightness(distAheadM);
}

/** Hazard pulse 0..1 — red warning breathing in the lines ahead. */
export function hazardPulse(timeSec) {
  const t = Number(timeSec) || 0;
  return 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 0.9);
}

/**
 * Snow glow-through: snow dims the line core but spreads a halo, so the
 * line stays readable through the snow layer instead of disappearing.
 * Returns { core, halo } multipliers for a given snow depth 0..1.
 */
export function snowGlow(brightness, snowDepth) {
  const b = clamp01(brightness);
  const s = clamp01(snowDepth);
  return {
    core: b * (1 - 0.45 * s),
    halo: b * (0.25 + 1.6 * s),
  };
}

/**
 * Clear thick coating over existing concrete: sealed sheen factor for
 * the surface highlight. Sealed = no water in, no freeze-thaw, no
 * potholes; the sheen is how the coating reads visually.
 */
export function coatingSheen(viewAngle01) {
  return 0.08 + 0.3 * clamp01(viewAngle01);
}

function smooth(t) {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}
function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}
