// lib/skyscraper/ramp.js — tunnel entrance ramp ground law
// (Merlin Dec 21 2026: "Ramp underground still blocked red
// wedge: ground height/collision walk+bike+super speed both
// ways, camera.") The underworld tunnel is red; its entrance
// deck sat above the walk ground with no ramp law, the deck
// mesh was IGNORE_-named so the bike ground ray fell through
// it, and the tower collision box applied underground. This
// pure law gives walk + bike + camera one ground truth: the
// entrance ramp rises from ground level at the funnel mouth
// to the tunnel deck slope, both tunnels, both directions.
import { TUNNELS, tunnelPoint, tunnelLength } from './tunnel.js';

export const RAMP_FUNNEL_Z_MIN = -48; // local z, before the mouth
export const RAMP_FUNNEL_Z_MAX = 24;  // local z, inside the tube
export const RAMP_HALF_WIDTH = 15;

// Deck height (local y) at a local z along the early curve:
// sample the same Catmull-Rom the tube draws, find y where the
// curve crosses that z. Early curve z is monotonic.
export function deckYAtZ(z) {
  if (z <= 0) return 0;
  let prev = tunnelPoint(0);
  for (let i = 1; i <= 400; i++) {
    const p = tunnelPoint(i / 400);
    if (p[2] >= z) {
      const span = (p[2] - prev[2]) || 1;
      const t = (z - prev[2]) / span;
      return prev[1] + (p[1] - prev[1]) * t;
    }
    prev = p;
  }
  return prev[1];
}

// Ramp surface local y at local (x, z), or null outside the
// ramp lane. Flat ground before the funnel, then easing up to
// deck height at the mouth and following the deck slope in.
export function rampLocalY(x, z) {
  if (Math.abs(x) > RAMP_HALF_WIDTH) return null;
  if (z < RAMP_FUNNEL_Z_MIN || z > RAMP_FUNNEL_Z_MAX) return null;
  if (z <= 0) {
    // Approach apron: gentle rise from -0.0 at the funnel start
    // to deck level (0) at the mouth — never a step/wedge lip.
    const t = (z - RAMP_FUNNEL_Z_MIN) / (0 - RAMP_FUNNEL_Z_MIN);
    return -0.6 * (1 - t) * (1 - t);
  }
  return Math.max(0, deckYAtZ(z) - 0.6); // deck dips early: never a lip/drop at the mouth
}

// World ground Y from the ramp at (x, z), or null when no ramp
// is underfoot. Caller takes max(baseGround, ramp) so the ramp
// only ever lifts, never drops the walker/bike through floor.
export function rampGroundY(x, z) {
  let best = null;
  for (const t of TUNNELS) {
    const localY = rampLocalY(x - t.origin[0], z - t.origin[2]);
    if (localY == null) continue;
    const y = t.origin[1] + localY;
    if (best == null || y > best) best = y;
  }
  return best;
}

// Tower collision box applies at city level only — underground
// (y < -500) the box footprint must never block the ramp,
// the riding area, or the camera.
export function collisionAppliesAtY(y) {
  return y > -500;
}

// Walk ground target: underground walkers stay underground
// (the old law snapped non-ghost underground walkers back to
// city level, so Super Speed on foot underground was broken).
export function walkGroundTargetY(y, isGhostMode) {
  if (isGhostMode) return -548.3;
  if (y < -500) return -548.3;
  if (y > -200) return 1.7;
  return -478.3;
}

export { tunnelLength };
