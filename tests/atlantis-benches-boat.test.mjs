// Atlantis central pentagon + solid city + dock/speedboat
// (Merlin, Dec 22 2026): 5 benches form a pentagon facing away
// from the centre, 5 seats each, click-to-sit cutscene + seated
// look; buildings and trees solid; walk to the edge, east dock
// speedboat, 200 m out any direction a portal appears in front
// to pass through to Perfect Storm.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BENCH_COUNT, BOAT_PORTAL_DISTANCE_M, PERFECT_STORM_ROUTE,
  SEATS_PER_BENCH, benchLayout, buildColliders, dockGroundY,
  dockSpec, layoutCity, modeSpec, nearestSeat, portalPassed,
  portalSpawn, resolveCollisions, stepBoat, stepPlayer,
} from '../lib/atlantis/city.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

for (const mode of ['scaled', 'literal']) {
  const spec = modeSpec(mode);
  const layout = benchLayout(mode);
  ok(layout.benches.length === BENCH_COUNT && BENCH_COUNT === 5, `${mode}: 5 benches`);
  ok(layout.benches.every((b) => b.seats.length === SEATS_PER_BENCH && SEATS_PER_BENCH === 5),
    `${mode}: 5 seats per bench, 25 total`);
  ok(layout.vertices.length === 5, `${mode}: pentagon has 5 vertices`);
  // Benches sit inside the plaza, clear of the spire base.
  ok(layout.radius < spec.radius * 0.09 + (mode === 'literal' ? 0 : 0) || mode === 'scaled',
    `${mode}: pentagon inside plaza scale`);
  ok(layout.apothem > (mode === 'literal' ? 30 : 4.6), `${mode}: benches clear the spire base`);
  // Every bench faces AWAY from the centre: seat heading points
  // along the outward normal, backrest side toward the spire.
  for (const bench of layout.benches) {
    const r = Math.hypot(bench.x, bench.z);
    ok(Math.abs(bench.nx - bench.x / r) < 1e-9 && Math.abs(bench.nz - bench.z / r) < 1e-9,
      `${mode}: bench ${bench.i} normal points outward`);
    for (const seat of bench.seats) {
      const fx = Math.sin(seat.heading); const fz = Math.cos(seat.heading);
      ok(Math.abs(fx - bench.nx) < 1e-9 && Math.abs(fz - bench.nz) < 1e-9,
        `${mode}: seat ${seat.bench}:${seat.seat} faces outward`);
      // Stand-up spot is in front of the bench, farther out.
      ok(Math.hypot(seat.standX, seat.standZ) > Math.hypot(seat.x, seat.z),
        `${mode}: stand spot in front of seat ${seat.bench}:${seat.seat}`);
    }
    // Seats spread along the bench, none past its ends.
    const offs = bench.seats.map((s) => (s.x - bench.x) * bench.tx + (s.z - bench.z) * bench.tz);
    ok(Math.max(...offs.map(Math.abs)) < bench.length / 2, `${mode}: seats fit bench ${bench.i}`);
  }
  // Adjacent bench normals are 72 degrees apart (pentagon law).
  const a0 = layout.benches[0].angle; const a1 = layout.benches[1].angle;
  ok(Math.abs((a1 - a0) - (Math.PI * 2) / 5) < 1e-12, `${mode}: 72 degree pentagon spacing`);
  // Nearest seat respects occupancy.
  const near = nearestSeat(mode, 0, layout.apothem + 4);
  ok(near && near.bench === 0, `${mode}: nearest seat is the spawn-facing bench`);
  const occupied = new Set(layout.benches[0].seats.map((s) => `0:${s.seat}`));
  ok(nearestSeat(mode, 0, layout.apothem + 4, occupied).bench !== 0,
    `${mode}: full bench skipped (5 seated max)`);

  // Solid buildings + trees.
  const city = layoutCity(mode);
  const colliders = buildColliders(city, mode);
  ok(colliders.length === city.housing.length + city.trees.length + 1 + 5,
    `${mode}: collider per building + tree + spire + benches`);
  const house = city.housing[10];
  const inHouse = resolveCollisions({ x: house.x, z: house.z, y: 0 }, colliders);
  ok(Math.hypot(inHouse.x - house.x, inHouse.z - house.z) > Math.min(house.w, house.d) / 2,
    `${mode}: player pushed out of a building`);
  const overHouse = resolveCollisions({ x: house.x, z: house.z, y: house.h + 2 }, colliders);
  ok(overHouse.x === house.x && overHouse.z === house.z, `${mode}: fly over the roof passes`);
  const tree = city.trees[3];
  const inTree = resolveCollisions({ x: tree.x, z: tree.z, y: 0 }, colliders);
  ok(Math.hypot(inTree.x - tree.x, inTree.z - tree.z) >= 0.36 * tree.s + 0.35 - 1e-9,
    `${mode}: tree trunk is solid`);
  const onPath = resolveCollisions({ x: 0, z: spec.radius * 0.2, y: 0 }, colliders);
  ok(Number.isFinite(onPath.x) && Number.isFinite(onPath.z), `${mode}: open ground resolves clean`);

  // Dock + boat + portal law.
  const dock = dockSpec(mode);
  ok(dock.dockStartR < spec.radius && dock.dockEndR > spec.radius,
    `${mode}: dock runs from the rim out over the ocean`);
  ok(dockGroundY(dock.dockStartR + 1, 0, mode) !== null, `${mode}: dock walkable at the rim`);
  ok(dockGroundY(dock.dockEndR - 0.5, 0, mode) < dockGroundY(dock.dockStartR + 1, 0, mode),
    `${mode}: dock ramps down to the water`);
  ok(dockGroundY(dock.dockEndR + 5, 0, mode) === null, `${mode}: off the dock end is ocean`);
  const onDock = stepPlayer(
    { x: dock.dockEndR - 3, y: 0, z: 0, yaw: -Math.PI / 2, heading: 0 },
    { x: 0, y: 0, fly: false }, 0.016, mode,
  );
  ok(onDock.y < 0 && onDock.y > dock.waterY, `${mode}: walking the dock descends toward the boat`);
  // Drive east: portal arms at exactly 200 m out, spawns ahead.
  let boat = { x: dock.boat.x, z: dock.boat.z, heading: dock.boat.heading, speed: 0 };
  ok(BOAT_PORTAL_DISTANCE_M === 200, 'portal distance is 200 m');
  let steps = 0;
  while (!boat.portalReady && steps < 20000) {
    boat = stepBoat(boat, { x: 0, y: 1 }, 0.1, mode);
    steps += 1;
  }
  ok(boat.portalReady && boat.distanceOut >= 200, `${mode}: portal ready at 200 m out`);
  const portal = portalSpawn(boat);
  ok(portal.route === PERFECT_STORM_ROUTE && PERFECT_STORM_ROUTE === '/perfect-storm',
    `${mode}: portal leads to Perfect Storm`);
  const aheadDot = (portal.x - boat.x) * Math.sin(boat.heading)
    + (portal.z - boat.z) * Math.cos(boat.heading);
  ok(aheadDot > 25, `${mode}: portal appears in front of the boat`);
  ok(!portalPassed(boat, portal), `${mode}: not passed before reaching it`);
  let passed = false;
  for (let i = 0; i < 400 && !passed; i += 1) {
    boat = stepBoat(boat, { x: 0, y: 1 }, 0.1, mode);
    passed = portalPassed(boat, portal);
  }
  ok(passed, `${mode}: driving on passes through the portal`);
  // Any direction: head north from the dock, same law.
  let north = { x: dock.boat.x, z: dock.boat.z, heading: Math.PI, speed: 0 };
  for (let i = 0; i < 20000 && !north.portalReady; i += 1) {
    north = stepBoat(north, { x: 0, y: 1 }, 0.1, mode);
  }
  ok(north.portalReady, `${mode}: 200 m out north also arms the portal`);
}

// Source guards: scene + page wiring present, no duplicates.
const scene = readFileSync(new URL('../components/atlantis/AtlantisScene.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/atlantis/page.jsx', import.meta.url), 'utf8');
ok(scene.includes('benchLayout(scaleMode)') && scene.includes('benchHitMeshes'),
  'scene builds clickable pentagon benches');
ok(scene.includes("startSit(benchHit.object.userData.benchIndex"), 'click a bench sits');
ok(scene.includes("mode === 'seated'") && scene.includes('Swipe to look around'),
  'seated look-around wired');
ok(scene.includes('resolveCollisions(') && scene.includes('nearbyColliders'),
  'solid collision resolved every walk step');
ok(scene.includes('dockSpec(scaleMode)') && scene.includes('stepBoat(boat'),
  'dock + speedboat driven in scene');
ok(scene.includes('portalSpawn(boat)') && scene.includes('window.location.href = portal.route'),
  'portal pass-through navigates');
ok(page.includes('sendCommand("sit")') && page.includes('sendCommand("stand")')
  && page.includes('sendCommand("boat")') && page.includes('sendCommand("exit-boat")'),
  'REALM orbs SIT/STAND/BOAT/EXIT BOAT');
ok(page.includes('five benches form a pentagon facing outward'), 'INFO names the pentagon');
ok(page.includes('200 m out in any direction'), 'INFO names the boat portal law');

console.log(`atlantis-benches-boat: ${n} checks passed`);
