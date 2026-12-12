// tests/blade-runner-roofs.test.mjs — BLADE RUNNER roofs round
// (Merlin, Dec 7, 2026 — roofs solid + landable, roof entrance portals,
// beacons above the walkable buildings, compass markers for the big 3,
// city-change reload flash).
//
// Pure, node-safe: the scene and the tests share the roof math
// (lib/blade-runner/world.js), the spinner ground (lib/blade-runner/
// spinner.js), the roof portals + beacons (lib/blade-runner/
// interiors.js) and the compass targets (lib/blade-runner/
// compass-targets.js). The live feel — landing on a roof, walking on
// it, entering from the roof, spotting the beacon, switching cities
// with no white flash — is the headless probe's job + Merlin's phone.
// Run: node --test tests/blade-runner-roofs.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CITIES,
  makeCityBuildings,
  makeWorld,
  megastructureCollisionBoxes,
  roofHeightAt,
  tyrellTierTops,
} from '../lib/blade-runner/world.js';
import { spinnerSpawn, spinnerStep } from '../lib/blade-runner/spinner.js';
import {
  buildingBeacons,
  roofPortalCrossing,
  roofPortalFor,
} from '../lib/blade-runner/interiors.js';
import {
  bladeRunnerBuildingTargets,
  bladeRunnerCompassTargets,
  brCompassMarkerColor,
  brCompassMarkerShape,
} from '../lib/blade-runner/compass-targets.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const stripSrc = readFileSync('components/blade-runner/BladeRunnerCompass.jsx', 'utf8');
const layoutSrc = readFileSync('app/layout.jsx', 'utf8');

const world = makeWorld();
const allBuildings = world.cities.flatMap((c) => c.buildings);
const groundAt = (x, z, y) => roofHeightAt(x, z, allBuildings, y);
const bradbury = makeCityBuildings(CITIES[0]).find((b) => b.id === 'teal-city-b100');

// ── 1. roofHeightAt: street 0, seeded roofs, stepped pyramid, Wallace ──

test('roofHeightAt: the street and the wasteland are 0', () => {
  assert.equal(roofHeightAt(0, 0, allBuildings), 0, 'wasteland centre');
  assert.equal(roofHeightAt(-536.72, 400, allBuildings), 0, 'Tyrell ground-portal approach is street');
});

test('roofHeightAt: the Bradbury roof is its 143 m top', () => {
  assert.equal(bradbury.h, 143, 'the Bradbury is 143 m');
  assert.equal(roofHeightAt(bradbury.x, bradbury.z, allBuildings), 143);
  assert.equal(roofHeightAt(bradbury.x + 5, bradbury.z - 5, allBuildings), 143, 'inside the footprint');
  assert.equal(roofHeightAt(bradbury.x + 20, bradbury.z, allBuildings), 0, 'outside the footprint');
});

test('roofHeightAt: the Tyrell tiers step up to the 126 m summit', () => {
  assert.deepEqual(tyrellTierTops(), [26, 50, 72, 92, 110, 126], 'cumulative tier tops');
  // Empty seeded list isolates the tier math (seeded teal-city-b111,
  // 88 m, overlaps the third tier — the combined max is pinned below).
  assert.equal(roofHeightAt(-541, 400, []), 26, 'base-tier roof ring');
  assert.equal(roofHeightAt(-560, 380, []), 72, 'third tier roof');
  assert.equal(roofHeightAt(-565, 380, []), 92, 'fourth tier roof');
  assert.equal(roofHeightAt(-580, 380, []), 126.8, 'summit pad top');
  assert.equal(roofHeightAt(-580 + 12, 380, []), 110, 'fifth tier beside the summit pad');
  assert.equal(roofHeightAt(-700, 380, []), 72, 'the far pyramid steps too');
  assert.equal(roofHeightAt(-541, 400, allBuildings), 26, 'the ring, with the city around it');
  assert.equal(roofHeightAt(-560, 380, allBuildings), 88, 'a taller seeded neighbour wins the max');
});

test('roofHeightAt: Wallace slab 140 m, roof cap 146 m', () => {
  assert.equal(roofHeightAt(650, 420, allBuildings), 146, 'cap top at the centre');
  assert.equal(roofHeightAt(681, 420, allBuildings), 146, 'cap overhang ring');
  assert.equal(roofHeightAt(650, 420, allBuildings, 140), 140, 'a walker on the slab roof does not see the cap above them');
  assert.equal(roofHeightAt(650, 420, allBuildings, 0), 0, 'a street walker sees no roof');
  assert.equal(roofHeightAt(650, 420, allBuildings, 150), 146, 'a spinner above the cap sees it');
});

test('roofHeightAt: a roof above the feet never counts as the ground', () => {
  assert.equal(roofHeightAt(-541, 400, allBuildings, 26), 26, 'standing on the ring');
  assert.equal(roofHeightAt(-560, 380, allBuildings, 26), 26, 'only roofs at or below the feet count as the ground');
  assert.equal(roofHeightAt(bradbury.x, bradbury.z, allBuildings, 100), 0, 'flying below the Bradbury roof');
});

// ── 2. megastructure collision boxes ─────────────────────────────────────

test('megastructureCollisionBoxes: 12 Tyrell tier boxes + Wallace + Vegas', () => {
  const boxes = megastructureCollisionBoxes();
  assert.equal(boxes.length, 14, '12 tiers + Wallace slab + Vegas torso');
  const near = boxes.filter((b) => b.x === -580 && b.z === 380);
  assert.equal(near.length, 6, 'six tiers on the near pyramid');
  assert.deepEqual(near.map((b) => b.h), [26, 50, 72, 92, 110, 126], 'tier tops rise');
  assert.deepEqual(near.map((b) => b.w), [86, 70, 54, 40, 28, 18], 'tiers narrow');
  const wallace = boxes.find((b) => b.x === 650 && b.z === 420);
  assert.equal(wallace.h, 140, 'Wallace slab top');
  assert.equal(wallace.w, 58, 'Wallace slab width');
  // No cap box: it overhangs the slab at y 142..146, and a 0..h box
  // would wrongly block the street under the overhang.
  assert.equal(boxes.filter((b) => b.x === 650 && b.w === 66).length, 0, 'no cap collision box');
});

// ── 3. spinner: grounded and landing on roofs ───────────────────────────

test('spinnerStep: a spinner grounded on the Bradbury roof stays at 143 m', () => {
  const s = spinnerSpawn(bradbury.x, bradbury.z);
  s.y = 143;
  const next = spinnerStep(s, {}, 0.016, allBuildings, groundAt);
  assert.equal(next.mode, 'grounded', 'still grounded');
  assert.equal(next.y, 143, 'rests on the roof, not the street');
});

test('spinnerStep: LAND on the Bradbury roof grounds the spinner at 143 m', () => {
  let s = { ...spinnerSpawn(bradbury.x, bradbury.z), mode: 'flying', y: 150, vy: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 200 && s.mode !== 'grounded'; i++) {
    s = spinnerStep(s, { land: true, down: true }, 0.05, allBuildings, groundAt);
  }
  assert.equal(s.mode, 'grounded', 'landed');
  assert.equal(s.y, 143, 'on the roof, no fall-through, no sinking');
});

test('spinnerStep: LAND on the Tyrell base ring grounds at 26 m', () => {
  let s = { ...spinnerSpawn(-541, 400), mode: 'flying', y: 40, vy: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 200 && s.mode !== 'grounded'; i++) {
    s = spinnerStep(s, { land: true, down: true }, 0.05, allBuildings, groundAt);
  }
  assert.equal(s.mode, 'grounded', 'landed');
  assert.equal(s.y, 26, 'on the base-tier roof ring');
});

test('spinnerStep: sinking onto a roof without LAND rests on it, still flying', () => {
  let s = { ...spinnerSpawn(bradbury.x, bradbury.z), mode: 'flying', y: 144, vy: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 100; i++) {
    s = spinnerStep(s, { down: true }, 0.05, allBuildings, groundAt);
  }
  assert.equal(s.y, 143, 'rests on the roof');
  assert.equal(s.mode, 'flying', 'not grounded without LAND');
});

test('spinnerStep: without groundAt the ground is still 0 (old behaviour)', () => {
  let s = { ...spinnerSpawn(0, 0), mode: 'flying', y: 10, vy: 0, vx: 0, vz: 0 };
  for (let i = 0; i < 200 && s.mode !== 'grounded'; i++) {
    s = spinnerStep(s, { land: true, down: true }, 0.05, allBuildings);
  }
  assert.equal(s.mode, 'grounded', 'landed');
  assert.equal(s.y, 0, 'street level, as before');
});

// ── 4. roof portals ──────────────────────────────────────────────────────

test('roofPortalFor: Tyrell roof frame on the base-tier ring', () => {
  const p = roofPortalFor('tyrell-hq');
  assert.equal(p.x, -539, '2 m inside the +x roof edge');
  assert.equal(p.z, 400, 'the ground portal\'s along-face offset');
  assert.equal(p.y, 26, 'on the base-tier roof');
  assert.equal(p.face, 3, 'the +x face');
  assert.equal(p.width, 3, '3 m wide, like the ground portal');
  assert.equal(p.height, 4, '4 m tall, like the ground portal');
  assert.equal(p.entryYaw, Math.PI / 2, 'entry faces into the pyramid');
  assert.equal(p.exitYaw, -Math.PI / 2, 'exit faces out at the sky');
  assert.equal(p.roof, true, 'marked as a roof portal');
});

test('roofPortalFor: Bradbury roof frame near the -z edge', () => {
  const p = roofPortalFor('teal-city-b100');
  assert.ok(Math.abs(p.x - bradbury.x) < 1e-9, 'centred on the building');
  assert.ok(Math.abs(p.z - (bradbury.z - bradbury.d / 2 + 2)) < 1e-9, '2 m inside the -z roof edge');
  assert.equal(p.y, 143, 'on the roof');
  assert.equal(p.face, 0, 'the -z face (its sign face)');
  assert.equal(p.entryYaw, Math.PI, 'entry faces into the building');
  assert.equal(p.exitYaw, 0, 'exit faces out at the sky');
});

test('roofPortalFor: unknown buildings have no roof portal', () => {
  // gold-city-b49 was the unknown building here until Phase 3 gave it
  // the LAPD HQ 2099 interior (Dec 8, 2026) — gold-city-b50 is still
  // an ordinary seeded block with no interior.
  assert.equal(roofPortalFor('gold-city-b50'), null, 'no interior, no roof portal');
});

test('roofPortalCrossing: only a walker standing on the roof can trip it', () => {
  const tyrell = roofPortalFor('tyrell-hq');
  assert.equal(
    roofPortalCrossing({ x: -537, z: 400 }, { x: -541, z: 400 }, 26, tyrell),
    'enter', 'walking west across the frame on the roof',
  );
  assert.equal(
    roofPortalCrossing({ x: -537, z: 400 }, { x: -541, z: 400 }, 0, tyrell),
    null, 'a street walker never trips the roof portal',
  );
  assert.equal(
    roofPortalCrossing({ x: -537, z: 400 }, { x: -541, z: 400 }, 31, tyrell),
    null, 'flying above the roof window does not trip it',
  );
  assert.equal(
    roofPortalCrossing({ x: -541, z: 400 }, { x: -537, z: 400 }, 26, tyrell),
    null, 'walking the wrong way through does not enter',
  );
  const bradburyPortal = roofPortalFor('teal-city-b100');
  assert.equal(
    roofPortalCrossing({ x: bradbury.x, z: 439 }, { x: bradbury.x, z: 443 }, 143, bradburyPortal),
    'enter', 'walking south across the Bradbury roof frame',
  );
});

// ── 5. beacons ───────────────────────────────────────────────────────────

test('buildingBeacons: one beam above each walkable building', () => {
  const beacons = buildingBeacons();
  // Phase 2 adds Wallace HQ + K's apartment (Dec 7, 2026).
  // Phase 3 adds LAPD HQ 2099 + the Las Vegas casino hotel (Dec 8, 2026).
  // Phase 4 adds one ruin-amber beacon over each of the 96 ruins.
  assert.equal(beacons.length, 113, '6 buildings + 96 ruins + the Vault + 10 named');
  const tyrell = beacons.find((b) => b.buildingId === 'tyrell-hq');
  const brad = beacons.find((b) => b.buildingId === 'teal-city-b100');
  assert.equal(tyrell.x, -580, 'Tyrell beacon over the near pyramid');
  assert.equal(tyrell.z, 380, 'Tyrell beacon over the near pyramid');
  assert.equal(tyrell.baseY, 126, 'rises from the summit');
  assert.equal(tyrell.color, '#d4af37', 'gold, Tyrell\'s colour');
  assert.equal(brad.x, bradbury.x, 'Bradbury beacon over the building');
  assert.equal(brad.z, bradbury.z, 'Bradbury beacon over the building');
  assert.equal(brad.baseY, 143, 'rises from the roof');
  assert.equal(brad.color, '#00e5ff', 'teal, the Bradbury\'s city colour');
  const wallace = beacons.find((b) => b.buildingId === 'wallace-hq');
  const k = beacons.find((b) => b.buildingId === 'gold-city-b99');
  assert.equal(wallace.x, 650, 'Wallace beacon over the Gold City tower');
  assert.equal(wallace.z, 420, 'Wallace beacon over the Gold City tower');
  assert.equal(wallace.baseY, 140, 'rises from the tower top');
  assert.equal(wallace.color, '#ff8c1a', 'orange, Gold City neon');
  assert.ok(Math.abs(k.x - 722.37) < 0.05, 'K beacon over gold-city-b99');
  assert.ok(Math.abs(k.z - 423.47) < 0.05, 'K beacon over gold-city-b99');
  assert.equal(k.baseY, 38, 'rises from the block roof');
  assert.equal(k.color, '#ff8c1a', 'orange, the flat\'s seeded neon');
  const lapd = beacons.find((b) => b.buildingId === 'gold-city-b49');
  const vegas = beacons.find((b) => b.buildingId === 'orange-city-b63');
  assert.ok(Math.abs(lapd.x - 579.40) < 0.05, 'LAPD beacon over gold-city-b49');
  assert.ok(Math.abs(lapd.z - 386.43) < 0.05, 'LAPD beacon over gold-city-b49');
  assert.equal(lapd.baseY, 143, 'rises from the block roof');
  assert.equal(lapd.color, '#ff8c1a', 'orange, the block\'s seeded neon');
  assert.ok(Math.abs(vegas.x - -31.60) < 0.05, 'Vegas beacon over orange-city-b63');
  assert.ok(Math.abs(vegas.z - -642.15) < 0.05, 'Vegas beacon over orange-city-b63');
  assert.equal(vegas.baseY, 51, 'rises from the ruin roof');
  assert.equal(vegas.color, '#ffe9a8', 'pale gold, the casino\'s seeded neon');
  // Phase 4: one ruin-amber beacon over every ruin, at its own height.
  const ruinBeacons = beacons.filter((b) => b.buildingId.startsWith('ruin-'));
  assert.equal(ruinBeacons.length, 96, 'one beacon per ruin');
  assert.ok(ruinBeacons.every((b) => b.color === '#ffb347'), 'ruin-amber, every ruin');
  const r0 = ruinBeacons.find((b) => b.buildingId === 'ruin-0');
  assert.ok(Math.abs(r0.x - 293.2) < 0.5, 'ruin-0 beacon over the collapsed tower');
  assert.ok(Math.abs(r0.z - -249.8) < 0.5, 'ruin-0 beacon over the collapsed tower');
  assert.equal(r0.baseY, 42, 'rises from the ruin top');
});

test('roofPortalFor: box ruins have one at y = ruin h, cone ruins have none', () => {
  // ruin-0 is a collapsed tower (box, h 42); ruin-4 is a rubble mound (cone).
  const tower = roofPortalFor('ruin-0');
  assert.ok(tower, 'box ruin roof portal');
  assert.equal(tower.y, 42, 'at the ruin top');
  assert.equal(tower.buildingId, 'ruin-0');
  assert.equal(roofPortalFor('ruin-4'), null, 'cone apex is a point — no roof portal');
  assert.equal(roofPortalFor('ruin-6'), null, 'ash dune cone — no roof portal');
});

// ── 6. compass: the big 3, round pins, never the city diamonds ──────────

test('bladeRunnerBuildingTargets: Tyrell HQ, the Bradbury, Wallace Tower', () => {
  const buildings = bladeRunnerBuildingTargets();
  assert.equal(buildings.length, 3, 'the big 3');
  assert.deepEqual(buildings.map((b) => b.id), ['building-tyrell-hq', 'building-bradbury', 'building-wallace-tower']);
  assert.deepEqual(buildings.map((b) => b.name), ['TYRELL', 'BRADBURY', 'WALLACE']);
  assert.ok(buildings.every((b) => b.kind === 'building'), 'kind building, not a city kind');
  const tyrell = buildings[0];
  assert.equal(tyrell.x, -580, 'Tyrell HQ is the near pyramid');
  assert.equal(tyrell.z, 380, 'Tyrell HQ is the near pyramid');
  const brad = buildings[1];
  assert.equal(brad.x, bradbury.x, 'the Bradbury is teal-city-b100');
  assert.equal(brad.z, bradbury.z, 'the Bradbury is teal-city-b100');
  const wallace = buildings[2];
  assert.equal(wallace.x, 650, 'Wallace Tower is the Gold City centre');
  assert.equal(wallace.z, 420, 'Wallace Tower is the Gold City centre');
});

test('bladeRunnerCompassTargets: three cities first, then the three buildings', () => {
  const targets = bladeRunnerCompassTargets();
  assert.equal(targets.length, 6, '3 cities + 3 buildings');
  assert.deepEqual(targets.slice(0, 3).map((t) => t.kind), ['teal-city', 'gold-city', 'orange-city']);
  assert.deepEqual(targets.slice(3).map((t) => t.kind), ['building', 'building', 'building']);
});

test('brCompassMarkerColor/shape: buildings wear their city colour as round pins', () => {
  const buildings = bladeRunnerBuildingTargets();
  assert.equal(brCompassMarkerColor(buildings[0]), '#00e5ff', 'Tyrell wears teal');
  assert.equal(brCompassMarkerColor(buildings[1]), '#00e5ff', 'the Bradbury wears teal');
  assert.equal(brCompassMarkerColor(buildings[2]), '#d4af37', 'Wallace wears gold');
  assert.equal(brCompassMarkerShape(buildings[0]), 'circle', 'buildings are round pins');
  const cities = bladeRunnerCompassTargets().slice(0, 3);
  assert.equal(brCompassMarkerShape(cities[0]), 'diamond', 'cities stay diamonds');
  assert.equal(brCompassMarkerColor(cities[1]), '#d4af37', 'Gold City stays gold');
});

// ── 7. wiring: scene, page, compass strip, document background ──────────

test('wiring: the scene mounts roof portals + beacons with their city', () => {
  assert.ok(sceneSrc.includes('roof-portal-'), 'roof portal frames mount per building');
  assert.ok(sceneSrc.includes('BuildingBeacon'), 'beacon component mounts per building');
  assert.ok(sceneSrc.includes('collisionBuildings'), 'walker/spinner collide with the megastructures too');
  assert.ok(sceneSrc.includes('roofHeightAt'), 'the rig reads roof tops');
  assert.ok(sceneSrc.includes('roofPortalCrossing'), 'roof entries use the gated crossing test');
});

test('wiring: the strip renders building markers as round pins', () => {
  assert.ok(stripSrc.includes('brCompassMarkerColor'), 'marker colours come from the helper');
  assert.ok(stripSrc.includes("borderRadius: isBuilding ? '50%' : 0"), 'buildings are circles, cities diamonds');
  assert.ok(stripSrc.includes('building-tyrell-hq'), 'Tyrell HQ has its overlay label');
  assert.ok(stripSrc.includes('building-wallace-tower'), 'Wallace Tower has its overlay label');
});

test('wiring: the page re-opens the picker over the live canvas', () => {
  assert.ok(pageSrc.includes('pickerOpen'), 'picker-open state exists');
  assert.ok(pageSrc.includes('Change city'), 'CITIES orb opens the picker');
  assert.ok(pageSrc.includes('Back to the world'), 'the re-opened picker can close without picking');
  assert.ok(pageSrc.includes(') : null}'), 'the canvas is not unmounted by the picker');
  assert.ok(pageSrc.includes('parked.y = playerRef.current.y'), 'the spinner parks at the walker\'s height');
});

test('wiring: the document background is inline, before the CSS arrives', () => {
  assert.ok(layoutSrc.includes("style={{ background: '#050505' }}"), 'html/body carry the dark background inline');
});
