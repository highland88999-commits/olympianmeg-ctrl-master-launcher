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
import { TUNNELS, tunnelPoint, tunnelTangent, tunnelLength } from './tunnel.js';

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

// ── Inside-deck ground, the WHOLE tube (Merlin Dec 21 2026:
// "This tunnel won't let me go up it.") The ramp law above
// only covered the entrance funnel (local z <= 24); past it
// the walk ground fell back to the flat base level while the
// deck climbs at up to 43 degrees — on foot you walked UNDER
// the rising deck and it walled you off. This law finds the
// nearest point on the tube curve and, when the walker is
// actually ON the inside deck (lateral within the 18 m deck,
// height near the deck — never passing underneath the
// elevated tube, never on the outside shell), returns the
// deck surface world Y so walk + camera climb the steep lane
// both tunnels, both directions.
export const DECK_HALF_WIDTH = 9.5;
export const DECK_RESCUE_HALF_WIDTH = 15.5; // tube radius 16: edge/under-deck walkers climb out, never trapped
export function tunnelDeckAt(x, y, z) {
  let best = null;
  for (const t of TUNNELS) {
    const lx = x - t.origin[0], ly = y - t.origin[1], lz = z - t.origin[2];
    // Cheap reject: curve spans local x 0..600, z -100..450,
    // y 0..300 — far walkers/cameras never pay the 200-sample
    // scan (called up to 4x/frame; phone freeze contributor).
    if (lx < -60 || lx > 660 || lz < -160 || lz > 510 || ly < -60 || ly > 360) continue;
    // Coarse nearest sample, then refine around it.
    let bu = 0, bd = Infinity;
    for (let i = 0; i <= 160; i++) {
      const p = tunnelPoint(i / 160);
      const d = (p[0] - lx) ** 2 + (p[1] - ly) ** 2 + (p[2] - lz) ** 2;
      if (d < bd) { bd = d; bu = i / 160; }
    }
    for (let i = -20; i <= 20; i++) {
      const u = Math.max(0, Math.min(1, bu + i / 3200));
      const p = tunnelPoint(u);
      const d = (p[0] - lx) ** 2 + (p[1] - ly) ** 2 + (p[2] - lz) ** 2;
      if (d < bd) { bd = d; bu = u; }
    }
    const axis = tunnelPoint(bu);
    const tangent = tunnelTangent(bu);
    // side = tangent x worldUp; radial = side x tangent (~up).
    let side = [-tangent[2], 0, tangent[0]];
    const sl = Math.hypot(side[0], side[1], side[2]);
    side = sl < 0.05 ? [1, 0, 0] : [side[0] / sl, 0, side[2] / sl];
    const radial = [
      side[1] * tangent[2] - side[2] * tangent[1],
      side[2] * tangent[0] - side[0] * tangent[2],
      side[0] * tangent[1] - side[1] * tangent[0],
    ];
    const rel = [lx - axis[0], ly - axis[1], lz - axis[2]];
    const lateral = rel[0] * side[0] + rel[1] * side[1] + rel[2] * side[2];
    const vertical = rel[0] * radial[0] + rel[1] * radial[1] + rel[2] * radial[2];
    // Deck surface sits 0.6 below the axis (tunnelFrame inside).
    // Walker origin rides ~1.6 above the deck (vertical ~1.0).
    // Window: a little below (lagging on the steep climb at
    // Super Speed) to well above (jump arc) — but never the
    // shell top (+16.6) and never underneath (-10 and beyond).
    if (Math.abs(lateral) > DECK_RESCUE_HALF_WIDTH) continue;
    // Dec 22 footage: Yoda slipped to the deck edge/under the
    // red deck and could not climb/run out. Inside the tube
    // (vertical above the shell bottom, below shell top) the
    // deck is always reachable ground; the edge slopes down
    // toward the wall so running inward climbs back on. Far
    // below an elevated tube remains null (passing underneath).
    if (vertical < -16 || vertical > 9) continue;
    const edgeDrop = Math.max(0, Math.abs(lateral) - DECK_HALF_WIDTH) * 0.35;
    const deckY = t.origin[1] + axis[1] - 0.6 - edgeDrop;
    if (!best || deckY > best.deckY) {
      best = { tunnel: t.id, u: bu, lateral, vertical, deckY };
    }
  }
  return best;
}
export function tunnelDeckGroundY(x, y, z) {
  const hit = tunnelDeckAt(x, y, z);
  return hit ? hit.deckY : null;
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

// ── Walk ground target, tunnel-aware (Merlin Dec 28 footage:
// tunnel under the city still blocked him). The old law took
// max(band, deck+1.6): the deck could only LIFT the walker.
// Climbing the underworld deck past y=-500 the band jumped to
// city level (-478.3) and yanked him ~20 m up off the deck
// (then the deck window was lost and he walked on air at city
// level inside the tube); descending to the mouth he never
// came back down. The surface deck crossing y=-200 snapped
// him 200 m to cloud level. On the deck (or the entrance ramp,
// when actually at ramp height — never a city walker crossing
// the underworld funnel XZ 70 m overhead) the tunnel surface
// IS the ground, up and down, both tunnels, both directions.
export function rampGroundYAt(x, y, z) {
  const rampY = rampGroundY(x, z);
  if (rampY == null) return null;
  return Math.abs(y - (rampY + 1.6)) <= 14 ? rampY : null;
}
export function walkGroundY(x, y, z, isGhostMode) {
  const deckY = tunnelDeckGroundY(x, y, z);
  if (deckY != null) return { targetY: deckY + 1.6, onDeck: true };
  const rampY = rampGroundYAt(x, y, z);
  if (rampY != null) return { targetY: rampY + 1.6, onDeck: false };
  return { targetY: walkGroundTargetY(y, isGhostMode), onDeck: false };
}

// ── Tunnel freeze escape + camera clamp (Merlin Dec 28
// footage: "it wants to, but then it freezes" — view split
// half sky / half tunnel interior, joystick moved, scene
// didn't). Never-trap law: if the walker pushes the stick
// near/inside a tube and barely moves, he is placed on the
// deck centreline at the NEAREST mouth, facing out. And
// while the player is on the deck, the orbit camera is kept
// INSIDE the shell so it never half-clips through the wall.
export function tunnelEscapePoint(x, y, z) {
  const hit = tunnelDeckAt(x, y, z);
  if (!hit) return null;
  const t = TUNNELS.find((tt) => tt.id === hit.tunnel);
  const u = hit.u <= 0.5 ? 0 : 1;
  const p = tunnelPoint(u);
  return {
    tunnel: t.id, u,
    x: t.origin[0] + p[0],
    y: t.origin[1] + p[1] - 0.6 + 1.6,
    z: t.origin[2] + p[2],
  };
}
// Pure stuck detector: pushing (inputMag > 0.35) near a tube
// for over 1.2 s while moving under 0.5 m total = stuck.
// Any real movement or releasing the stick resets it.
export function stepStuckDetector(state, { inputMag, x, z, dt, nearTunnel }) {
  const s = state || { t: 0, x, z };
  if (!nearTunnel || !(inputMag > 0.35)) return { state: { t: 0, x, z }, escape: false };
  const moved = Math.hypot(x - s.x, z - s.z);
  if (moved > 0.5) return { state: { t: 0, x, z }, escape: false };
  const t = s.t + dt;
  if (t > 1.2) return { state: { t: 0, x, z }, escape: true };
  return { state: { t, x: s.x, z: s.z }, escape: false };
}
// Keep the camera inside the shell while the player rides
// the deck: if the camera sits outside radius-2 of the axis
// at the player's u, pull it radially in to radius-2.5.
// Returns clamped [x,y,z] or null when already inside /
// player not on a deck.
export function tunnelCameraClamp(cam, player) {
  const hit = tunnelDeckAt(player[0], player[1], player[2]);
  if (!hit) return null;
  const t = TUNNELS.find((tt) => tt.id === hit.tunnel);
  const axis = tunnelPoint(hit.u);
  const ax = t.origin[0] + axis[0], ay = t.origin[1] + axis[1], az = t.origin[2] + axis[2];
  const dx = cam[0] - ax, dy = cam[1] - ay, dz = cam[2] - az;
  const d = Math.hypot(dx, dy, dz);
  const maxR = 13.5; // shell radius 16: stay 2.5 m off the wall
  if (d <= maxR || d === 0) return null;
  const s = maxR / d;
  return [ax + dx * s, ay + dy * s, az + dz * s];
}
