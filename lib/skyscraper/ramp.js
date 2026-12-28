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
    // Dec 28 08:52 footage (tunnel STILL blocked): the rescue
    // window also claimed walkers UNDER the elevated tube and
    // beside the ground-level shell. Under an elevated deck
    // (axis >24 m up, walker >4 m below it) he is on the city /
    // underworld floor passing underneath — the band law owns
    // him, he can walk out sideways, and the deck must not
    // hijack his ground, camera or stuck-escape.
    if (vertical < -4 && axis[1] > 24) continue;
    const edgeDrop = Math.max(0, Math.abs(lateral) - DECK_HALF_WIDTH) * 0.35;
    // The early curve dips the axis ~1.5 m below the mouth and
    // the edge drop took deck ground ~3 m under the city floor
    // beside the shell: the walker sank behind the floor sheet
    // at the tube wall and read as blocked/frozen. Deck ground
    // never sits below mouth level (ramp law already floors
    // this way); elevated deck is unaffected.
    const deckY = Math.max(t.origin[1] - 0.6,
      t.origin[1] + axis[1] - 0.6 - edgeDrop);
    if (!best || deckY > best.deckY) {
      best = { tunnel: t.id, u: bu, lateral, vertical, deckY,
        axisY: axis[1], tangent };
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
// Near the shell at all (inside, beside it, or in a mouth
// funnel) — arms the never-trap escape even when the walker
// is OUTSIDE the deck window pushing into the visual wall,
// which is where the Dec 28 08:52 footage froze: onDeck was
// false there, so the old escape could never fire.
export function tunnelNearShell(x, y, z) {
  if (tunnelDeckAt(x, y, z)) return true;
  for (const t of TUNNELS) {
    const lx = x - t.origin[0], ly = y - t.origin[1], lz = z - t.origin[2];
    if (lx < -60 || lx > 660 || lz < -160 || lz > 510 || ly < -60 || ly > 360) continue;
    for (let i = 0; i <= 80; i++) {
      const p = tunnelPoint(i / 80);
      const d2 = (p[0] - lx) ** 2 + (p[1] - ly) ** 2 + (p[2] - lz) ** 2;
      if (d2 <= 24 * 24) return true; // shell r16 + approach margin
    }
    // Mouth funnels: just outside either mouth on the lane.
    if (Math.abs(lx) <= 18 && lz >= -52 && lz <= 4 && Math.abs(ly) <= 8) return true;
    const e = tunnelPoint(1);
    if (Math.hypot(lx - e[0], lz - e[2]) <= 24 && Math.abs(ly) <= 8) return true;
  }
  return false;
}
export function tunnelEscapePoint(x, y, z) {
  const hit = tunnelDeckAt(x, y, z);
  // Beside/outside the shell there is no deck hit; escape via
  // the nearest tunnel mouth by XZ distance to the two mouths.
  let tunnelId = hit && hit.tunnel, u = hit ? (hit.u <= 0.5 ? 0 : 1) : null;
  if (!hit) {
    if (!tunnelNearShell(x, y, z)) return null;
    let bd = Infinity;
    for (const t of TUNNELS) {
      for (const uu of [0, 1]) {
        const p = tunnelPoint(uu);
        const d = Math.hypot(x - (t.origin[0] + p[0]), z - (t.origin[2] + p[2]));
        if (d < bd) { bd = d; tunnelId = t.id; u = uu; }
      }
    }
  }
  const t = TUNNELS.find((tt) => tt.id === tunnelId);
  const p = tunnelPoint(u);
  const tan = tunnelTangent(u);
  // Land OUTSIDE the mouth on the funnel lane, facing out —
  // the old landing sat ON the mouth centreline inside the
  // deck window, so pushing forward re-entered the same trap
  // and the escape looped in place. Start mouth faces -Z out;
  // far mouth faces along its exit tangent (XZ).
  const out = u === 0 ? [0, -1]
    : (() => { const l = Math.hypot(tan[0], tan[2]) || 1; return [tan[0] / l, tan[2] / l]; })();
  return {
    tunnel: t.id, u,
    x: t.origin[0] + p[0] + out[0] * 14,
    y: t.origin[1] + 1.0,
    z: t.origin[2] + p[2] + out[1] * 14,
    heading: Math.atan2(-out[0], -out[1]),
  };
}
// Pure stuck detector: pushing (inputMag > 0.35) near a tube
// for over 1.2 s while moving under 1.0 m total = stuck.
// A pushed stick walks >=4.5 m/s, so <1 m in 1.2 s is a wall,
// not a slow walk; the old 0.5 m anchor reset let a creep
// along the shell wall reset forever and never escape.
// Any real movement or releasing the stick resets it.
export function stepStuckDetector(state, { inputMag, x, z, dt, nearTunnel }) {
  const s = state || { t: 0, x, z };
  if (!nearTunnel || !(inputMag > 0.35)) return { state: { t: 0, x, z }, escape: false };
  const moved = Math.hypot(x - s.x, z - s.z);
  if (moved > 1.0) return { state: { t: 0, x, z }, escape: false };
  const t = s.t + dt;
  if (t > 1.2) return { state: { t: 0, x, z }, escape: true };
  return { state: { t, x: s.x, z: s.z }, escape: false };
}
// Keep the camera inside the shell ONLY while the player is
// truly on the inside deck, mid-tube. Dec 28 08:52 root: the
// old clamp keyed on the over-broad deck window (mouth
// funnel, beside the shell, under the deck) and pulled the
// camera onto a 13.5 m sphere around the AXIS POINT —
// tangent offset included — teleporting it up to ~11 m
// forward into the tube before the mouth, across the deck
// from the avatar at the wall, or under the floor sheet.
// The avatar shrank/lost and the tunnel read as frozen.
// Now: no clamp in the funnels (u<0.02 / u>0.98), none off
// the deck lane, radial component only (tangent preserved),
// and never a clamp that moves the camera farther from the
// player than the orbit pose already is.
export function tunnelCameraClamp(cam, player) {
  const hit = tunnelDeckAt(player[0], player[1], player[2]);
  if (!hit) return null;
  if (hit.u < 0.02 || hit.u > 0.98) return null;
  if (Math.abs(hit.lateral) > 10.5 || hit.vertical < -2 || hit.vertical > 6) return null;
  const t = TUNNELS.find((tt) => tt.id === hit.tunnel);
  const axis = tunnelPoint(hit.u);
  const ax = t.origin[0] + axis[0], ay = t.origin[1] + axis[1], az = t.origin[2] + axis[2];
  const tan = tunnelTangent(hit.u);
  const rel = [cam[0] - ax, cam[1] - ay, cam[2] - az];
  const along = rel[0] * tan[0] + rel[1] * tan[1] + rel[2] * tan[2];
  const radial = [rel[0] - tan[0] * along, rel[1] - tan[1] * along, rel[2] - tan[2] * along];
  const d = Math.hypot(radial[0], radial[1], radial[2]);
  const maxR = 13; // shell radius 16: stay 3 m off the wall
  if (d <= maxR || d === 0) return null;
  const s = maxR / d;
  const clamped = [
    ax + tan[0] * along + radial[0] * s,
    ay + tan[1] * along + radial[1] * s,
    az + tan[2] * along + radial[2] * s,
  ];
  const before = Math.hypot(cam[0] - player[0], cam[1] - player[1], cam[2] - player[2]);
  const after = Math.hypot(clamped[0] - player[0], clamped[1] - player[1], clamped[2] - player[2]);
  return after <= before + 0.01 ? clamped : null;
}
