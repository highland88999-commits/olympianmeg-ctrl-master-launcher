// tests/land-of-the-dead-growth.test.mjs — THE ENDLESS LAW
// (Merlin, Dec 5, 2026, from the phone video: "Make sure the land
// of the dead has a floor, is walkable, is an infinite landscape").
//
// This file REPLACES the old growth rule (Nov 16 ~04:17: "EXPAND IT
// ACCORDING TO NEED" — the world grew +5 m of sphere radius per +24
// souls). The sphere is retired: the world is a flat endless plain
// now, so there is nothing to grow — the fields hold every soul,
// the ground streams on without end, and the radius/capacity law
// is GONE (not kept as dead code). What this file pins instead:
//   - the sphere-growth exports do not exist any more;
//   - the scene streams the shared endless ground and never clamps;
//   - the moon + sky dome follow the walker anywhere;
//   - the ledger souls render as figures in the world;
//   - the copy says endless, never sphere;
//   - the GROUNDED placebar and the hint pill never overlap.
// Run: node tests/land-of-the-dead-growth.test.mjs (repo root).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as world from '../lib/land-of-the-dead/world.js';

test('the sphere-growth law is gone: no radius, no capacity, no lap', () => {
  for (const name of ['LOTD_RADIUS', 'LOTD_PLANET', 'LOTD_BASE_CAPACITY', 'LOTD_GROWTH_UNIT_SOULS', 'LOTD_GROWTH_RADIUS_STEP_M', 'capacityFor', 'growthStepsFor', 'radiusFor', 'growthFor', 'lotdLandingState', 'lotdSpawnFeet', 'lotdWalkerHeight', 'LOTD_LANDING_FEET', 'LOTD_SPAWN_FEET', 'PALE_GATE_DIR']) {
    assert.ok(!(name in world), `${name} must not exist — the sphere retired with it`);
  }
  assert.equal(world.WORLD_RADIUS, 380, 'the home radius is 380 m, a region — not a boundary');
});

test('the world never fills: stepping past the home rim always lands', () => {
  for (const [x, z] of [[370, 100], [5000, 100], [-5000, -5000], [0, 100000]]) {
    const next = world.stepPosition(x, z, 30, 0);
    assert.equal(next.blocked, false, `step at (${x}, ${z}) must never block`);
    assert.equal(next.x, x + 30);
  }
});

test('the scene streams the shared endless ground, never a sphere', () => {
  const scene = readFileSync('app/land-of-the-dead/world3d.js', 'utf8');
  assert.ok(scene.includes('StreamingGround'), 'scene renders the shared streaming ground');
  assert.ok(scene.includes('<Ground playerRef={playerRef}'), 'ground follows the walker');
  assert.ok(scene.includes('<RealmSkyDome realmKey="land-of-the-dead" followRef={playerRef}'), 'sky dome follows the walker');
  assert.ok(scene.includes('MoonFollower'), 'the moon follows the walker');
  assert.ok(!scene.includes('sphereGeometry args={[radius'), 'no sphere ground left');
  assert.ok(!scene.includes('stepSphereWalker'), 'no sphere walker left');
  assert.ok(!scene.includes('sphereTangentBasis'), 'no sphere tangent basis left');
  assert.ok(!scene.includes('circleGeometry args={[400, 64]}'), 'no fixed disc left');
  assert.ok(!scene.includes('clampPosition'), 'no clamp in the scene');
  assert.ok(!scene.includes('radiusFor'), 'no grown radius in the scene');
  assert.ok(!scene.includes('LOTD_RADIUS'), 'no sphere radius in the scene');
});

test('the scene renders the drift shades and the ledger souls as figures', () => {
  const scene = readFileSync('app/land-of-the-dead/world3d.js', 'utf8');
  assert.ok(scene.includes('<DriftShades shades={world.shades}'), 'the 18 drift shades render');
  assert.ok(scene.includes('<SoulFigures souls={souls}'), 'the ledger souls render as figures');
  assert.ok(scene.includes('makeGhostAuraMaterial'), 'soul figures wear the ghost-aura wrap');
  assert.ok(scene.includes('soulPlacementFor'), 'soul figures stand on deterministic anchors');
  assert.ok(scene.includes('SOUL_FIGURE_CAP'), 'the figure count is capped for phones');
  assert.ok(scene.includes('<LandOfTheDeadReturn'), 'floor portal mounted in the scene');
  assert.ok(scene.includes('anchor={{ x: RETURN_PORTAL_POS.x, y: 0, z: RETURN_PORTAL_POS.z }}'), 'portal sits on the flat floor, 10 m north of spawn');
});

test('the page reads the server ledger and hands the souls to the scene', () => {
  const page = readFileSync('app/land-of-the-dead/page.jsx', 'utf8');
  assert.ok(page.includes('fetchServerSouls()'), 'page reads the server soul ledger');
  assert.ok(page.includes('readSoulArrivals()'), 'page still reads the device-local arrivals as fallback');
  // Dec 12 spirit hunt: the scene gets the STANDING souls of
  // this copy (taken spirits dissipate until they re-form).
  assert.ok(page.includes('souls={standing}'), 'page passes the standing souls into the scene');
  assert.ok(!page.includes('growthFor'), 'no growth law in the page');
  assert.ok(!page.includes('arrivals={arrivals}'), 'the scene takes souls, not an arrivals count');
  assert.ok(page.includes('THE NETHER FIELDS'), 'kicker names the fields (no god menu — floor drop only)');
  const route = readFileSync('app/api/afterlife/soul-arrivals/route.js', 'utf8');
  assert.ok(route.includes('export const GET'), 'the ledger has a GET to read it back');
});

test('the copy says endless, never sphere', () => {
  const page = readFileSync('app/land-of-the-dead/page.jsx', 'utf8');
  assert.ok(!page.includes('the world is a sphere'), 'the sphere line is gone from the intro');
  assert.ok(!page.includes('Ashen sphere'), 'the sphere line is gone from the vitals');
  assert.ok(!page.includes('ONE LAP'), 'there is no lap on an endless plain');
  assert.ok(page.includes('the land runs on without end'), 'intro names the endless land');
  assert.ok(page.includes('NO WALLS, NO EDGES — WALK AS FAR AS YOU LIKE'), 'vitals name the endless walk');
  assert.ok(page.includes('THE FIELDS HOLD THEM ALL'), 'vitals name the endless capacity');
  assert.ok(page.includes('Ashen fields · endless'), 'biome names the endless fields');
});

test('the GROUNDED placebar and the hint pill never overlap (Dec 5 video)', () => {
  const page = readFileSync('app/land-of-the-dead/page.jsx', 'utf8');
  // The placebar is three short lines now (region + HEIGHT +
  // SOULS ACQUIRED, Dec 12 spirit hunt), and the core's top
  // controls drop below it.
  assert.ok(page.includes('<span className="placebar-sub">'), 'HEIGHT/GROUNDED rides its own line under the region');
  assert.ok(page.includes('topOffsetPx={104}'), 'hint pill + FULL orb drop below the three-line placebar');
  assert.ok(page.includes('hint="Drag to look · FIRE takes souls"'), 'short hint pill, clear of the FULL orb at 390 px');
  assert.ok(page.includes('top-28'), 'INFO restore button sits below the dropped hint pill');
});
