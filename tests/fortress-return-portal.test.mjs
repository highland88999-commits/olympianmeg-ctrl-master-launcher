// Fortress of Solitude — the way back (Merlin, Dec 2, 2026): every
// world reached through a Fortress mountain-face portal carries a
// visible, labeled return portal — the Fortress's own door language
// (cyan ring + glow disc + gold foot ring + FORTRESS name plate),
// standing in the world where the walker arrives, walked through to
// travel back. Verifies lib/fortress/return-portal.js, the Northern
// Lights lookout facts in lib/fortress/northern-lights.js, and the
// beam-exit geometry in lib/fortress/winter-portals.js (the full
// walk — centre landing, into the beam, out at the mountain portal —
// is simulated end to end here with the real stepWalker).
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  RETURN_PORTAL_TRIGGER_R_M,
  RETURN_PORTAL_ARCH_R_M,
  RETURN_PORTAL_DISC_R_M,
  RETURN_PORTAL_GROUND_RING_R_M,
  RETURN_PORTAL_HUE,
  RETURN_PORTAL_LABEL,
  isWithinReturnPortal,
  yawFacing,
} from '../lib/fortress/return-portal.js';
import {
  DECK_TOP_Y,
  DECK_HALF_W,
  DECK_Z_MIN,
  DECK_Z_MAX,
  northernLightsGroundHeight,
  TELESCOPE_TILT,
  TELESCOPE_POSITIONS,
  RETURN_PORTAL_POS,
  AURORA_RIBBON_SPECS,
} from '../lib/fortress/northern-lights.js';
import {
  winterPortalSeats,
  centerLandingSpot,
  fortressExitLanding,
  isWithinBeamExit,
  BEAM_EXIT_R_M,
  CENTER_LANDING_DIST_M,
  isWithinPortalTrigger,
} from '../lib/fortress/winter-portals.js';
import { createWalker, stepWalker } from '../lib/world/walk-controls.js';

const approx = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('return portal: trigger is radial around the portal, 1.5 m', () => {
  const portal = { x: 14, z: 4 };
  assert.equal(RETURN_PORTAL_TRIGGER_R_M, 1.5);
  assert.equal(isWithinReturnPortal(14, 4, portal), true);
  assert.equal(isWithinReturnPortal(14 + RETURN_PORTAL_TRIGGER_R_M, 4, portal), true);
  assert.equal(isWithinReturnPortal(14 + RETURN_PORTAL_TRIGGER_R_M + 0.01, 4, portal), false);
  assert.equal(isWithinReturnPortal(0, 8, portal), false);
});

test('return portal: a walker fits under the arch and the face fills it', () => {
  // The arch clears a standing walker (eye 1.7 m); the glow disc
  // fills the arch; the foot ring marks the gate on the ground.
  assert.ok(RETURN_PORTAL_ARCH_R_M > 1.7, 'arch clears the walker');
  assert.equal(RETURN_PORTAL_DISC_R_M, RETURN_PORTAL_ARCH_R_M - 0.2);
  assert.ok(RETURN_PORTAL_GROUND_RING_R_M > RETURN_PORTAL_ARCH_R_M, 'foot ring outside the arch');
  assert.equal(RETURN_PORTAL_HUE, '#00f2ff');
  assert.equal(RETURN_PORTAL_LABEL, 'FORTRESS');
});

test('return portal: yawFacing turns the portal object toward the target', () => {
  // A THREE group with rotation.y = yaw carries its local +z axis to
  // world (sin yaw, 0, cos yaw) — so facing (0, 8) from (14, 4) must
  // point the group's +z at (0, 8). (NOT the walker convention:
  // a walker faces (-sin yaw, -cos yaw). Using the walker yaw on a
  // portal turns its name plate away from the approach, so the label
  // reads mirrored — as the Fortress's own winter portals do today.)
  const yaw = yawFacing(14, 4, 0, 8);
  const d = Math.hypot(0 - 14, 8 - 4);
  assert.ok(approx(Math.sin(yaw), (0 - 14) / d, 1e-9), 'yaw x');
  assert.ok(approx(Math.cos(yaw), (8 - 4) / d, 1e-9), 'yaw z');
});

test('northern lights: the deck top clears the snow, the walker stands on it', () => {
  // The torn brown/white strips in Merlin's Dec 2 video were the deck
  // top and the snow ground exactly coplanar at y=0. The deck top
  // now sits 6 cm above the snow — never coplanar, never z-fighting.
  assert.equal(DECK_TOP_Y, 0.06);
  assert.ok(DECK_TOP_Y > 0, 'deck above the ground');
  assert.equal(northernLightsGroundHeight(0, 8), DECK_TOP_Y, 'on the deck');
  assert.equal(northernLightsGroundHeight(0, 4), DECK_TOP_Y, 'deck centre');
  assert.equal(northernLightsGroundHeight(8, 10), DECK_TOP_Y, 'deck corner still deck');
  assert.equal(northernLightsGroundHeight(8.01, 10), 0, 'just off the deck is snow');
  assert.equal(northernLightsGroundHeight(0, 10.01), 0, 'just south of the deck is snow');
  assert.equal(northernLightsGroundHeight(14, 4), 0, 'the return portal stands on snow');
  assert.equal(DECK_HALF_W, 8);
  assert.equal(DECK_Z_MIN, -2);
  assert.equal(DECK_Z_MAX, 10);
});

test('northern lights: the aurora covers north, overhead, east and west', () => {
  assert.equal(AURORA_RIBBON_SPECS.length, 6, 'six ribbons, not three');
  const dirs = { north: 0, overhead: 0, east: 0, west: 0 };
  for (const r of AURORA_RIBBON_SPECS) {
    if (r.y >= 120) dirs.overhead += 1;
    else if ((r.x || 0) >= 100) dirs.east += 1;
    else if ((r.x || 0) <= -100) dirs.west += 1;
    else if (r.z <= -90) dirs.north += 1;
  }
  assert.equal(dirs.north, 3, 'the three north ribbons stay');
  assert.equal(dirs.overhead, 1, 'one high overhead');
  assert.equal(dirs.east, 1, 'one east');
  assert.equal(dirs.west, 1, 'one west');
  const texes = new Set(AURORA_RIBBON_SPECS.map((r) => r.tex));
  assert.ok(texes.has('green'), 'green/teal/violet curtain');
  assert.ok(texes.has('violet'), 'violet-dominant curtain');
});

test('northern lights: the telescopes aim up and north, and the return portal faces spawn', () => {
  assert.equal(TELESCOPE_POSITIONS.length, 2);
  // The eyepiece aim (0, sin tilt, -cos tilt) points up and north.
  const aim = { x: 0, y: Math.sin(TELESCOPE_TILT), z: -Math.cos(TELESCOPE_TILT) };
  assert.ok(aim.y > 0.5, 'aimed up at the aurora');
  assert.ok(aim.z < -0.8, 'aimed north');
  // The return portal stands on the snow north of the deck, in the
  // first view from spawn (0, 8), facing the walker. Nearly straight
  // ahead of spawn: a portrait phone's horizontal half-FOV is only
  // ~18°, so a portal further to the side is out of frame on arrival.
  assert.ok(RETURN_PORTAL_POS.z < DECK_Z_MIN, 'north of the deck');
  assert.equal(northernLightsGroundHeight(RETURN_PORTAL_POS.x, RETURN_PORTAL_POS.z), 0, 'on the snow');
  const yaw = yawFacing(RETURN_PORTAL_POS.x, RETURN_PORTAL_POS.z, 0, 8);
  const d = Math.hypot(0 - RETURN_PORTAL_POS.x, 8 - RETURN_PORTAL_POS.z);
  // The portal's +z (sin yaw, cos yaw) must point at the spawn, so
  // its FORTRESS plate reads correctly on arrival, not mirrored.
  assert.ok(approx(Math.sin(yaw), (0 - RETURN_PORTAL_POS.x) / d, 1e-9), 'portal faces spawn x');
  assert.ok(approx(Math.cos(yaw), (8 - RETURN_PORTAL_POS.z) / d, 1e-9), 'portal faces spawn z');
  // And it sits nearly straight ahead of spawn (<= 15 deg off-axis).
  const offAxis = (Math.atan2(Math.abs(RETURN_PORTAL_POS.x - 0), Math.abs(8 - RETURN_PORTAL_POS.z)) * 180) / Math.PI;
  assert.ok(offAxis <= 15, `portal off-axis ${offAxis.toFixed(1)} deg`);
});

// The beam exit, end to end (Merlin, Dec 2; facing flipped Dec 3): walk in through the
// mountain FORTRESS portal, land in the middle of the crystals, walk
// into the beam of light, and land back outside at the mountainside
// portal — facing AWAY from the ring (out toward the mountains and
// the sea), clear of the portal trigger and the spire. Simulated with
// the real stepWalker.
test('beam exit, end to end: centre landing → walk into the beam → outside at the portal', () => {
  const seats = winterPortalSeats();
  const seat = seats.find((s) => s.kind === 'center');
  assert.ok(seat, 'the fortress centre portal exists');

  // Step 1: the mountain portal fires; the walker lands in the centre.
  const spot = centerLandingSpot(seat);
  const walker = createWalker({ x: spot.x, z: spot.z, yaw: spot.yaw, pitch: 0 });
  assert.equal(isWithinBeamExit(walker.pos.x, walker.pos.z), false, 'landing outside the beam trigger');

  // Step 2: walk forward into the beam — the landing faces the beam,
  // so forward is straight at it. stepWalker moves the walker; the
  // beam trigger fires once inside 1.5 m of the axis.
  let entered = false;
  for (let i = 0; i < 600 && !entered; i++) {
    stepWalker(walker, { fwd: 1, strafe: 0, sprint: false, jump: false }, 1 / 60, {
      groundHeight: () => 0,
      colliders: [],
    });
    entered = isWithinBeamExit(walker.pos.x, walker.pos.z);
  }
  assert.equal(entered, true, 'walking forward from the centre landing reaches the beam');
  assert.ok(Math.hypot(walker.pos.x, walker.pos.z) <= BEAM_EXIT_R_M, 'inside the beam radius');

  // Step 3: the beam exit lands the walker outside at the mountain portal.
  const landing = fortressExitLanding(seat);
  const out = createWalker({ x: landing.x, z: landing.z, yaw: landing.yaw, pitch: 0 });
  assert.equal(isWithinPortalTrigger(out.pos.x, out.pos.z, seat), false, 'exit clear of the portal trigger');
  assert.equal(isWithinBeamExit(out.pos.x, out.pos.z), false, 'exit clear of the beam');
  // Facing AWAY from the ring just stepped out of — out toward the
  // mountains and the sea (the Dec 3 flip).
  const d = Math.hypot(seat.x, seat.z);
  assert.ok(approx(-Math.sin(out.yaw), -seat.x / d, 1e-9), 'exit yaw x');
  assert.ok(approx(-Math.cos(out.yaw), -seat.z / d, 1e-9), 'exit yaw z');
  // The exit landing is 3.5 m in front of the portal face (toward the
  // centre) — far enough to stand clear, close enough to see the ring.
  assert.ok(approx(Math.hypot(landing.x - seat.x, landing.z - seat.z), 3.5, 1e-9), 'exit standoff');
  // And walking forward from the exit landing walks AWAY from the
  // portal — the distance to the ring grows and the walker never
  // re-enters the portal trigger while walking forward (the trip is
  // still reversible, but by turning around, not by walking on).
  const startDist = Math.hypot(out.pos.x - seat.x, out.pos.z - seat.z);
  let backIn = false;
  for (let i = 0; i < 600 && !backIn; i++) {
    stepWalker(out, { fwd: 1, strafe: 0, sprint: false, jump: false }, 1 / 60, {
      groundHeight: () => 0,
      colliders: [],
    });
    backIn = isWithinPortalTrigger(out.pos.x, out.pos.z, seat);
  }
  assert.equal(backIn, false, 'walking forward from the exit landing never re-enters the portal ring');
  const endDist = Math.hypot(out.pos.x - seat.x, out.pos.z - seat.z);
  assert.ok(endDist > startDist + 10, `walking forward leaves the ring behind (${startDist.toFixed(1)} m → ${endDist.toFixed(1)} m)`);
});
