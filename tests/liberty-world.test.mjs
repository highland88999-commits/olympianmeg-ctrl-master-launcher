// Liberty Harbor world (Merlin Dec 20 2026): NYC across the water,
// our ferry, amusement park shore, spawn at Liberty, minimap POIs,
// plus/GLB only inside INFO. Pure logic + static page contract.
// Run: node --test tests/liberty-world.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SPAWN, LAND, DOCKS, POIS, PARK, STATUE_POS,
  onLand, landAt, nycTowers, allColliders, resolveCollisions,
  walkerStep, nearestDock, createBoatState, boatStep, toMinimap,
  headingAngle,
} from '../lib/liberty/world.js';

const here = dirname(fileURLToPath(import.meta.url));
const pageSrc = readFileSync(join(here, '..', 'app', 'statue-of-liberty', 'page.jsx'), 'utf8');
const sceneSrc = readFileSync(join(here, '..', 'components', 'liberty', 'LibertyWorldScene.jsx'), 'utf8');

test('spawn is on Liberty Island facing the statue', () => {
  assert.equal(landAt(SPAWN.x, SPAWN.z).id, 'liberty-island');
  assert.ok(SPAWN.z > STATUE_POS.z, 'spawn south of her, facing north');
  assert.equal(SPAWN.yaw, 0);
});

test('three shores: Liberty, New York, amusement park', () => {
  assert.deepEqual(LAND.map((l) => l.id), ['liberty-island', 'new-york', 'coney-island']);
  assert.ok(onLand(0, -380), 'NYC shore is land');
  assert.ok(onLand(PARK.centre.x, PARK.centre.z), 'park shore is land');
  assert.ok(!onLand(120, -120), 'harbor between is water');
});

test('minimap POIs cover liberty, boat docks, NYC, park', () => {
  const ids = POIS.map((p) => p.id);
  for (const id of ['liberty', 'liberty-dock', 'nyc', 'nyc-dock', 'park', 'park-dock']) {
    assert.ok(ids.includes(id), `missing POI ${id}`);
  }
  for (const poi of POIS) {
    const m = toMinimap(poi.x, poi.z);
    assert.ok(m.u >= 0 && m.u <= 1 && m.v >= 0 && m.v <= 1, `${poi.id} on map`);
  }
  assert.equal(headingAngle(0), 0, 'north is up');
});

test('NYC skyline is real, deterministic, solid', () => {
  const a = nycTowers();
  const b = nycTowers();
  assert.deepEqual(a, b);
  assert.ok(a.length > 40, `skyline towers: ${a.length}`);
  assert.ok(a.some((t) => t.landmark === 'spire'));
  assert.ok(a.every((t) => t.h > 25 && onLand(t.x, t.z, 4)));
  // Walker cannot pass through a tower.
  const t = a[0];
  const out = resolveCollisions(t.x, t.z, 0.45, allColliders());
  assert.ok(Math.abs(out.x - t.x) > t.hw || Math.abs(out.z - t.z) > t.hd);
});

test('statue is solid; walker slides, never enters water', () => {
  const colliders = allColliders();
  const out = resolveCollisions(STATUE_POS.x, STATUE_POS.z + 5, 0.45, colliders);
  assert.ok(Math.hypot(out.x - STATUE_POS.x, out.z - STATUE_POS.z) >= 17);
  // Walk east off Liberty Island: shore stops you, no swimming.
  let pos = { x: 60, z: -10 };
  for (let i = 0; i < 200; i++) pos = walkerStep(pos, 0.5, 0, 0.45, colliders);
  assert.ok(onLand(pos.x, pos.z, 0.5) || nearestDock(pos.x, pos.z, 14), 'still ashore/dock');
  assert.ok(pos.x < 90, `stopped at shore x=${pos.x}`);
});

test('ferry starts at Liberty Dock and crosses to New York', () => {
  let boat = createBoatState();
  assert.equal(boat.dockedAt, 'liberty-dock');
  // Sail the real route: east into open harbor, then north-west
  // to the NYC dock (cutting the island corner grounds her).
  const waypoints = [{ x: 150, z: 10 }, { x: 60, z: -160 }, { x: -40, z: -228 }];
  for (let i = 0; i < 120 * 20 && boat.z > -215; i++) {
    while (waypoints.length > 1
      && Math.hypot(waypoints[0].x - boat.x, waypoints[0].z - boat.z) < 28) waypoints.shift();
    const wp = waypoints[0];
    const targetYaw = Math.atan2(-(wp.x - boat.x), -(wp.z - boat.z));
    let dy = targetYaw - boat.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    boat = boatStep(boat, Math.max(-1, Math.min(1, -dy * 2)), 1, 0.05);
  }
  assert.ok(boat.z <= -200, `crossed the harbor z=${boat.z}`);
  assert.ok(nearestDock(boat.x, boat.z, 30), 'reached New York dock waters');
});

test('ferry grounds at shore instead of sailing through land', () => {
  let boat = { x: 0, z: 90, yaw: Math.PI, speed: 0, dockedAt: null }; // south of island, heading north into it
  for (let i = 0; i < 60 * 20; i++) boat = boatStep(boat, 0, 1, 0.05);
  assert.ok(!onLand(boat.x, boat.z, 4), 'hull never on dry land');
});

test('plus markers and GLB download only inside INFO', () => {
  assert.ok(/infoOpen && HOTSPOTS\.map/.test(pageSrc), 'plus markers gated by INFO');
  const infoSection = pageSrc.indexOf('Liberty information');
  const glbButton = pageSrc.indexOf('Download the monument');
  assert.ok(infoSection > -1 && glbButton > infoSection, 'GLB button inside INFO panel');
  assert.ok(!/TIMELINE\.map[\s\S]{0,200}bottom:/.test(pageSrc), 'no timeline bar outside INFO');
  assert.ok(/state\.infoOpen/.test(sceneSrc), 'tap-a-part gated by INFO in scene');
});

test('page: minimap, ferry orbs, rides, horse, clean world first', () => {
  assert.ok(/Harbor minimap/.test(pageSrc));
  assert.ok(/POIS\.map/.test(pageSrc), 'POIs on minimap');
  assert.ok(/BOARD/.test(pageSrc) && /ASHORE/.test(pageSrc));
  assert.ok(/\/attractions-complex/.test(pageSrc), 'rides enter the Attractions Complex (single source, Dec 26 2026)');
  assert.ok(/HorseOrbs/.test(pageSrc) && /useHorseMount/.test(pageSrc));
  assert.ok(/useState\(false\)/.test(pageSrc), 'INFO starts closed — clean world');
  assert.ok(/7000/.test(pageSrc), 'INFO 7 s fade');
});

test('scene: NYC, park, ferry, solid colliders, day/night law, horse', () => {
  assert.ok(/nycTowers\(\)/.test(sceneSrc), 'skyline built');
  assert.ok(/NEW YORK/.test(sceneSrc) && /ATTRACTIONS/.test(sceneSrc));
  assert.ok(/OLYMPUS FERRY/.test(sceneSrc), 'our boat');
  assert.ok(/allColliders\(\)/.test(sceneSrc) && /walkerStep\(/.test(sceneSrc));
  assert.ok(/boatStep\(/.test(sceneSrc));
  assert.ok(/dayNightFor\(/.test(sceneSrc) && /applyDayNightRig\(/.test(sceneSrc));
  assert.ok(/buildHorseFigure/.test(sceneSrc), 'Middle-earth horse figure');
  assert.ok(/applyLibertyWraps/.test(sceneSrc), 'statue wears her wraps');
  assert.ok(!/OrbitControls/.test(sceneSrc), 'walkable world, not orbit exhibit');
});
