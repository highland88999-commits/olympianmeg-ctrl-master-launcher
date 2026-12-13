// Fortress of Solitude — winter mountain-face portals (Merlin, Dec 1,
// expanded ~23:15 to thirteen portals).
//
// Verifies lib/fortress/winter-portals.js and the plutoSpires/plutoShards
// replay in lib/fortress/pluto.js — the portal seats, the snow days,
// the trigger, the landing, and the route check. The seeded spire
// positions below were computed from the ORIGINAL PlutoWorld.jsx loop
// BEFORE the refactor (verbatim mulberry32(20261128) replay) — if the
// refactor moved a spire, this test fails.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ICE_Y,
  mulberry32,
  plutoSpires,
  plutoShards,
  plutoLayout,
  PLUTO_OUTER_SPIRES,
} from '../lib/fortress/pluto.js';
import {
  WINTER_PORTALS,
  WINTER_PORTAL_VIDEOS_OWED,
  WINTER_PORTAL_TRIGGER_R_M,
  WINTER_PORTAL_COOLDOWN_S,
  isFortressSnowDay,
  winterPortalSeats,
  winterFrostSpires,
  winterFrostShards,
  winterPortalByKey,
  faceVideoForProgram,
  centerLandingYaw,
  centerLandingSpot,
  fortressExitLanding,
  normalizeYaw,
  isWithinBeamExit,
  BEAM_EXIT_R_M,
  CENTER_LANDING_DIST_M,
  BEAM_EXIT_ARM_S,
  BEAM_EXIT_LANDING_STANDOFF_M,
  isWithinPortalTrigger,
  routeReady,
  clearRouteReadyCache,
} from '../lib/fortress/winter-portals.js';

const approx = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

// The 12 SEEDED spires, verbatim from the pre-refactor loop. x/z are the
// cone centres on the ice plain; dist is the distance from the
// world centre; h/r the cone height/base radius.
const EXPECTED_SPIRES = [
  { i: 0, dist: 98.25579760828987, h: 23.812850438058376, r: 3.5273245135322213, x: 91.05998040194211, z: 36.90910094867036 },
  { i: 1, dist: 138.87556369183585, h: 35.06677485629916, r: 5.6261788490228355, x: 104.04834397584804, z: 91.98023867444985 },
  { i: 2, dist: 112.49445217428729, h: 17.638634140603244, r: 3.459913990460336, x: 31.521499697674276, z: 107.98794759973231 },
  { i: 3, dist: 120.96303812460974, h: 22.54711651802063, r: 6.706245523877442, x: -33.96409514603467, z: 116.09692861246113 },
  { i: 4, dist: 212.37534911371768, h: 40.53129535075277, r: 4.013758047949523, x: -147.40747763709314, z: 152.88663920645044 },
  { i: 5, dist: 71.67475091293454, h: 36.69624311756343, r: 3.779980501625687, x: -65.255586091628, z: 29.647569921822218 },
  { i: 6, dist: 148.9636324509047, h: 17.427804621867836, r: 8.159104880411178, x: -144.28863666784673, z: -37.02638412675949 },
  { i: 7, dist: 100.92488091206178, h: 30.196995846927166, r: 5.278718174435198, x: -66.2274096098704, z: -76.1561672058166 },
  { i: 8, dist: 122.60949085932225, h: 29.587864494882524, r: 6.195023347623646, x: -58.58112036798315, z: -107.70951483139312 },
  { i: 9, dist: 80.77265416970477, h: 30.337476945482194, r: 8.354926027357578, x: 19.403242563115494, z: -78.40749861879046 },
  { i: 10, dist: 185.24005245883018, h: 24.300279094837606, r: 8.965906765311956, x: 118.6652097595844, z: -142.2407994482033 },
  { i: 11, dist: 200.060395214241, h: 24.018730177544057, r: 7.042447068728507, x: 194.7211167470768, z: -45.911310437076295 },
];

test('plutoSpires replays the original loop exactly — no seeded spire moves', () => {
  const spires = plutoSpires(mulberry32(20261128));
  assert.equal(spires.length, 12);
  for (let i = 0; i < 12; i++) {
    const got = spires[i];
    const want = EXPECTED_SPIRES[i];
    assert.ok(approx(got.dist, want.dist), `spire ${i} dist ${got.dist} != ${want.dist}`);
    assert.ok(approx(got.h, want.h), `spire ${i} h`);
    assert.ok(approx(got.r, want.r), `spire ${i} r`);
    assert.ok(approx(got.x, want.x), `spire ${i} x ${got.x} != ${want.x}`);
    assert.ok(approx(got.z, want.z), `spire ${i} z`);
    assert.equal(got.y, ICE_Y + want.h / 2);
  }
});

test('plutoShards continues the same rand sequence after the spires', () => {
  const rand = mulberry32(20261128);
  plutoSpires(rand);
  const shards = plutoShards(rand);
  assert.equal(shards.length, 6);
  // Shard 0, pinned from the verbatim pre-refactor run.
  const s0 = shards[0];
  assert.ok(approx(s0.angle, 5.708888301426979), `shard 0 angle ${s0.angle}`);
  assert.ok(approx(s0.dist, 20.119645276572555), `shard 0 dist`);
  assert.ok(approx(s0.h, 3.558860721066594), `shard 0 h`);
  assert.ok(approx(s0.r, 1.0891998740844429), `shard 0 r`);
  assert.ok(approx(s0.rotZ, -0.02893765156622976), `shard 0 rotZ`);
  for (const s of shards) {
    assert.ok(s.dist >= 20 && s.dist <= 38, `shard dist ${s.dist} in 20..38`);
  }
});

test('plutoLayout: 21 spires — the 12 seeded never move, the 9 outer are fixed and far', () => {
  const { spires, shards } = plutoLayout();
  assert.equal(spires.length, 21);
  assert.equal(shards.length, 6);
  for (let i = 0; i < 12; i++) {
    assert.ok(approx(spires[i].x, EXPECTED_SPIRES[i].x), `layout spire ${i} x moved`);
    assert.ok(approx(spires[i].z, EXPECTED_SPIRES[i].z), `layout spire ${i} z moved`);
  }
  assert.equal(PLUTO_OUTER_SPIRES.length, 9);
  for (let j = 0; j < 9; j++) {
    const got = spires[12 + j];
    const want = PLUTO_OUTER_SPIRES[j];
    assert.equal(got.i, 12 + j);
    assert.ok(approx(got.dist, want.dist), `outer ${j} dist`);
    assert.ok(approx(got.h, want.h), `outer ${j} h`);
    assert.ok(approx(got.r, want.r), `outer ${j} r`);
    assert.ok(approx(got.rotY, want.rotY), `outer ${j} rotY`);
    assert.ok(got.dist > 220, `outer ${j} stands beyond the seeded ring (got ${got.dist})`);
    const angleDeg = ((Math.atan2(got.z, got.x) * 180) / Math.PI + 360) % 360;
    assert.ok(approx(angleDeg, want.angleDeg, 1e-6), `outer ${j} angle ${angleDeg} != ${want.angleDeg}`);
    assert.ok(approx(Math.hypot(got.x, got.z), got.dist), `outer ${j} x/z consistent`);
  }
});

test('snow falls only on Christmas Eve and Christmas Day, local date', () => {
  assert.equal(isFortressSnowDay(new Date(2026, 11, 24)), true);
  assert.equal(isFortressSnowDay(new Date(2026, 11, 25)), true);
  assert.equal(isFortressSnowDay(new Date(2026, 11, 23)), false);
  assert.equal(isFortressSnowDay(new Date(2026, 11, 26)), false);
  assert.equal(isFortressSnowDay(new Date(2027, 0, 1)), false);
  assert.equal(isFortressSnowDay(new Date(2026, 10, 27)), false);
  // Every year, not just 2026.
  assert.equal(isFortressSnowDay(new Date(2027, 11, 24)), true);
  assert.equal(isFortressSnowDay(new Date(2027, 11, 25)), true);
});

test('portal order is nearest to furthest across all thirteen', () => {
  const seats = winterPortalSeats();
  assert.equal(seats.length, 13);
  assert.deepEqual(seats.map((s) => s.key), [
    'fortress', 'snow-globe', 'krampus', 'ice-dragon', 'mall',
    'santas-workshop', 'ice-skating-rink', 'snowman-village',
    'northern-lights', 'christmas-market', 'sleigh-ride',
    'candy-cane-village', 'christmas-light-drive',
  ]);
  // The seats sit on the thirteen nearest spires, nearest first:
  // the twelve seeded in distance order, then the nearest outer.
  assert.deepEqual(seats.map((s) => s.spireIndex), [5, 9, 0, 7, 2, 3, 8, 1, 6, 10, 11, 4, 12]);
  const dists = seats.map((s) => s.spireDist);
  for (let i = 1; i < dists.length; i++) {
    assert.ok(dists[i - 1] < dists[i], `seat ${i} (${dists[i]}) is not further out than seat ${i - 1} (${dists[i - 1]})`);
  }
  assert.ok(approx(dists[0], 71.67475091293454));
  assert.ok(approx(dists[12], 235));
});

test('portal seats stand at the mountain face, on the ice plain, facing the centre', () => {
  const seats = winterPortalSeats();
  for (const seat of seats) {
    // Just outside the spire base radius, on the radial line to the centre.
    const seatDist = Math.hypot(seat.x, seat.z);
    assert.ok(approx(seatDist, seat.spireDist - seat.spireR - 0.3),
      `${seat.key} seat ${seatDist} != face ${seat.spireDist - seat.spireR - 0.3}`);
    assert.equal(seat.y, ICE_Y);
    // The seat, the spire and the centre are collinear.
    const cross = seat.x * seat.spireZ - seat.z * seat.spireX;
    assert.ok(approx(cross, 0, 1e-6), `${seat.key} seat not on the spire radial`);
    // The yaw faces the centre: rotating +Z by the yaw gives the
    // unit vector from the seat toward the centre.
    const nx = Math.sin(seat.yaw);
    const nz = Math.cos(seat.yaw);
    const tx = -seat.x / seatDist;
    const tz = -seat.z / seatDist;
    assert.ok(approx(nx, tx, 1e-9), `${seat.key} yaw x ${nx} != ${tx}`);
    assert.ok(approx(nz, tz, 1e-9), `${seat.key} yaw z ${nz} != ${tz}`);
  }
});

test('frost covers the eight furthest outer spires and the six near shards, never a portal mountain', () => {
  const frost = winterFrostSpires();
  assert.equal(frost.length, 8);
  assert.deepEqual(frost.map((s) => s.i).sort((a, b) => a - b), [13, 14, 15, 16, 17, 18, 19, 20]);
  const portalSpires = new Set(winterPortalSeats().map((s) => s.spireIndex));
  for (const s of frost) assert.ok(!portalSpires.has(s.i), `spire ${s.i} is both portal and frost`);
  const shards = winterFrostShards();
  assert.equal(shards.length, 6);
});

test('portal data: thirteen portals, four wear their videos', () => {
  assert.equal(WINTER_PORTALS.length, 13);
  assert.equal(winterPortalByKey('ice-dragon').video, '/videos/portals/ice-dragon.mp4');
  assert.equal(winterPortalByKey('ice-dragon').route, '/ice-dragon');
  assert.equal(winterPortalByKey('fortress').kind, 'center');
  assert.equal(winterPortalByKey('fortress').route, null);
  assert.equal(winterPortalByKey('fortress').video, '/videos/portals/fortress-of-solitude.mp4');
  // Snow globe + Krampus both preload /krampus — the hall IS Krampus
  // (see STATE.md open question); Krampus got its video Dec 12, 2026,
  // snow-globe still waits (no snow-globe program key).
  assert.equal(winterPortalByKey('snow-globe').route, '/krampus');
  assert.equal(winterPortalByKey('krampus').route, '/krampus');
  assert.equal(winterPortalByKey('snow-globe').video, null);
  assert.equal(winterPortalByKey('krampus').video, '/videos/portals/krampus.mp4');
  // The mall's program key is hermes, not mall.
  assert.equal(winterPortalByKey('mall').programKey, 'hermes');
  assert.equal(winterPortalByKey('mall').route, '/hermes');
  assert.equal(winterPortalByKey('christmas-light-drive').route, '/christmas-light-drive');
  assert.equal(winterPortalByKey('nope'), null);
  // The face video is the portal-menu video for the program key.
  assert.equal(faceVideoForProgram('ice-dragon'), '/videos/portals/ice-dragon.mp4');
  assert.equal(faceVideoForProgram('hermes'), '/videos/portals/hermes.mp4');
  assert.equal(faceVideoForProgram('krampus'), '/videos/portals/krampus.mp4');
  assert.equal(faceVideoForProgram('nope'), null);
  // Nine videos owed, one per portal without a video.
  assert.equal(WINTER_PORTAL_VIDEOS_OWED.length, 9);
  assert.deepEqual([...WINTER_PORTAL_VIDEOS_OWED].sort(), [
    'candy-cane-village', 'christmas-light-drive', 'christmas-market',
    'ice-skating-rink', 'northern-lights', 'santas-workshop',
    'sleigh-ride', 'snow-globe', 'snowman-village',
  ]);
});

test('centre landing faces the mountain portal just used', () => {
  const seats = winterPortalSeats();
  for (const seat of seats) {
    const yaw = centerLandingYaw(seat);
    // Walker forward is (-sin yaw, -cos yaw); it must point at the seat.
    const d = Math.hypot(seat.x, seat.z);
    assert.ok(approx(-Math.sin(yaw), seat.x / d, 1e-9), `${seat.key} landing yaw x`);
    assert.ok(approx(-Math.cos(yaw), seat.z / d, 1e-9), `${seat.key} landing yaw z`);
  }
});

// The beam exit (Merlin, Dec 2; facing flipped Dec 3): the centre landing stands 4 m out
// from the beam axis, facing the beam — outside the 1.5 m exit
// trigger, so the landing never exits itself — and walking into the
// beam lands the walker back outside at the mountain portal just
// used, clear of the portal trigger and the spire, facing AWAY from
// the ring (out toward the mountains and the sea).
test('centre landing stands clear of the beam, facing the beam', () => {
  const seats = winterPortalSeats();
  for (const seat of seats) {
    const spot = centerLandingSpot(seat);
    assert.equal(CENTER_LANDING_DIST_M, 4);
    assert.ok(approx(Math.hypot(spot.x, spot.z), CENTER_LANDING_DIST_M, 1e-9), `${seat.key} landing distance`);
    assert.equal(isWithinBeamExit(spot.x, spot.z), false, `${seat.key} landing outside the beam trigger`);
    // Walker forward (-sin yaw, -cos yaw) must point at the beam axis (the origin).
    const d = Math.hypot(spot.x, spot.z);
    assert.ok(approx(-Math.sin(spot.yaw), -spot.x / d, 1e-9), `${seat.key} landing yaw x`);
    assert.ok(approx(-Math.cos(spot.yaw), -spot.z / d, 1e-9), `${seat.key} landing yaw z`);
  }
});

test('beam exit lands outside the mountain portal, facing away from the ring', () => {
  const seats = winterPortalSeats();
  for (const seat of seats) {
    const landing = fortressExitLanding(seat);
    // 3.5 m in front of the portal face (toward the centre): clear of
    // the 1.5 m portal trigger and clear of the spire.
    const d = Math.hypot(seat.x, seat.z);
    assert.ok(approx(Math.hypot(landing.x - seat.x, landing.z - seat.z), BEAM_EXIT_LANDING_STANDOFF_M, 1e-9), `${seat.key} exit standoff`);
    assert.equal(isWithinPortalTrigger(landing.x, landing.z, seat), false, `${seat.key} exit clear of the portal trigger`);
    assert.ok(Math.hypot(landing.x, landing.z) < d, `${seat.key} exit closer to the centre than the seat`);
    // Walker forward must point AWAY from the seat (out toward the
    // mountains and the sea) — the Dec 3 flip: the exit used to face
    // the ring just stepped out of.
    assert.ok(approx(-Math.sin(landing.yaw), -seat.x / d, 1e-9), `${seat.key} exit yaw x`);
    assert.ok(approx(-Math.cos(landing.yaw), -seat.z / d, 1e-9), `${seat.key} exit yaw z`);
    // And the flipped yaw is the old yaw + π (normalized).
    assert.ok(approx(landing.yaw, normalizeYaw(seat.yaw + Math.PI), 1e-9), `${seat.key} exit yaw is seat yaw + π`);
  }
});

test('beam exit trigger is radial around the axis, 1.5 m, armed after 3 s', () => {
  assert.equal(BEAM_EXIT_R_M, 1.5);
  assert.equal(BEAM_EXIT_ARM_S, 3);
  assert.equal(isWithinBeamExit(0, 0), true);
  assert.equal(isWithinBeamExit(BEAM_EXIT_R_M, 0), true);
  assert.equal(isWithinBeamExit(BEAM_EXIT_R_M + 0.01, 0), false);
  // The centre landing (4 m out) never triggers; the beam axis does.
  assert.equal(isWithinBeamExit(CENTER_LANDING_DIST_M, 0), false);
});

test('trigger is radial around the seat, 1.5 m', () => {
  const seat = winterPortalSeats()[0];
  assert.equal(isWithinPortalTrigger(seat.x, seat.z, seat), true);
  assert.equal(isWithinPortalTrigger(seat.x + WINTER_PORTAL_TRIGGER_R_M, seat.z, seat), true);
  assert.equal(isWithinPortalTrigger(seat.x + WINTER_PORTAL_TRIGGER_R_M + 0.01, seat.z, seat), false);
  assert.equal(WINTER_PORTAL_COOLDOWN_S, 5);
});

test('routeReady: 200 is ready, 404 is not, a failure is not, success sticks', async () => {
  clearRouteReadyCache();
  let calls = 0;
  const okFetch = async () => { calls++; return { ok: true, status: 200 }; };
  const noFetch = async () => { calls++; return { ok: false, status: 404 }; };
  const badFetch = async () => { calls++; throw new Error('no network'); };
  assert.equal(await routeReady('/ice-dragon', okFetch), true);
  assert.equal(await routeReady('/ice-dragon', noFetch), true, 'a ready route stays ready without refetching');
  assert.equal(calls, 1);
  assert.equal(await routeReady('/krampus', noFetch), false);
  assert.equal(await routeReady('/krampus', badFetch), false);
  assert.equal(calls, 3, 'a not-ready route is re-checked, never stuck false');
  clearRouteReadyCache();
});
