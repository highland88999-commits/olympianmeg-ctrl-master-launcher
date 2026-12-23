// BC Layer 2 water (Merlin, Dec 23 2026: "Next layer").
// Run: node tests/bc-layer2-water.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BC_WATER, BC_WATER_LAKES, BC_WATER_RIVERS, BC_WATERFALLS,
  BC_SEA_ANCHORS, bcWaterAt, distanceToRiverM,
} from '../lib/british-columbia/water.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';
import { bcRegisterByName } from '../lib/rem/bc-register.js';
import { trueDistanceM } from '../lib/provinces/true-size.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Counts: 15 held lakes + 5 added, 11 held rivers + 4 added.
assert.equal(BC_WATER_LAKES.length, 20);
assert.equal(BC_WATER_RIVERS.length, 15);
assert.equal(BC_WATERFALLS.length, 5);
assert.ok(BC_SEA_ANCHORS.length >= 7);
assert.equal(BC_WATER.summary.lakes, 20);
assert.ok(BC_WATER.summary.reservoirs >= 7, 'reservoirs named');
assert.equal(BC_TRUE_SIZE.water, BC_WATER, 'adapter carries Layer 2');

// Researched surface elevations / lengths / heights.
const lake = (n) => BC_WATER_LAKES.find((l) => l.name === n);
assert.equal(lake('Okanagan Lake').elevM, 342);
assert.equal(lake('Kootenay Lake').elevM, 532);
assert.equal(lake('Williston Lake').kind, 'reservoir');
assert.ok(lake('Williston Lake').areaKm2 > 1700, 'Williston largest');
assert.equal(lake('Atlin Lake').elevM, 668);
assert.equal(lake('Revelstoke Lake').kind, 'reservoir');
assert.equal(lake('Lake Koocanusa').elevM, 750);
const river = (n) => BC_WATER_RIVERS.find((r) => r.name === n);
assert.equal(river('Fraser River').lengthKm, 1370);
assert.equal(river('Columbia River').lengthKm, 801);
assert.equal(river('Skeena River').lengthKm, 579);
assert.equal(river('Liard River').lengthKm, 1115);
for (const r of BC_WATER_RIVERS) {
  assert.ok(r.points.length >= 3, `${r.name} polyline`);
  assert.ok(r.widthM >= 100 && r.widthM <= 900, `${r.name} representative width`);
  assert.ok(r.outlet, `${r.name} outlet named`);
}
const falls = (n) => BC_WATERFALLS.find((f) => f.name === n);
assert.equal(falls('Della Falls').heightM, 440);
assert.equal(falls('Shannon Falls').heightM, 335);
assert.equal(falls('Helmcken Falls').heightM, 141);
assert.ok(falls('Hunlen Falls').note.includes('260'), 'Hunlen disagreement named');

// Classification anchors at register places / known shores.
assert.equal(bcWaterAt(49.45, -124.15).name, 'Strait of Georgia');
assert.equal(bcWaterAt(49.45, -124.15).surfaceElevM, 0);
assert.equal(bcWaterAt(49.83, -119.55).name, 'Okanagan Lake');
assert.equal(bcWaterAt(49.83, -119.55).surfaceElevM, 342);
assert.equal(bcWaterAt(54.02, -125.72).name, 'Francois Lake');
assert.equal(bcWaterAt(55.85, -124.3).kind, 'reservoir');
assert.equal(bcWaterAt(49.28, -123.12), null, 'Vancouver land is not water');
// Fraser shore by Prince George register place: river within 3 km.
const pg = bcRegisterByName('Prince George');
assert.ok(distanceToRiverM(pg.lat, pg.lon, river('Fraser River')) < 3000,
  'Fraser at Prince George');
assert.ok(distanceToRiverM(pg.lat, pg.lon, river('Nechako River')) < 5000,
  'Nechako confluence at Prince George');
// Francois Lake shore near Fraser Lake Village (REM original).
const fl = bcRegisterByName('Fraser Lake');
const francois = lake('Francois Lake');
assert.equal(bcWaterAt(54.04, -125.0).name, 'Francois Lake', 'east shore by Fraser Lake village');
assert.ok(trueDistanceM(fl, francois) < 60000, 'Francois Lake by Fraser Lake');
// Skeena by Terrace, Columbia by Revelstoke.
const terrace = bcRegisterByName('Terrace');
assert.ok(distanceToRiverM(terrace.lat, terrace.lon, river('Skeena River')) < 6000,
  'Skeena at Terrace');
const rev = bcRegisterByName('Revelstoke');
assert.ok(distanceToRiverM(rev.lat, rev.lon, river('Columbia River')) < 8000,
  'Columbia at Revelstoke');

// Wiring: scene surfaces/labels/HUD, page INFO honesty, directory.
const scene = read('components/provinces/TrueSizeTerrainScene.jsx');
for (const needle of ['waterTexture', 'MirroredRepeatWrapping', 'seaPolygons',
  'waterLabels', 'riverLines', 'waterfalls', 'waterAt', 'Layer 2 water']) {
  assert.ok(scene.includes(needle), `scene ${needle}`);
}
assert.ok(!/magenta|#ff00ff/i.test(scene), 'zero magenta');
const page = read('components/provinces/TrueSizeProvincePage.jsx');
for (const needle of ['Layer 2 water', 'Freshwater Atlas extraction yet',
  'operating levels', 'centreline symbol', 'hud.water']) {
  assert.ok(page.includes(needle), `page ${needle}`);
}
assert.ok(!page.includes('Not built yet (next layers):</strong> water'),
  'water no longer listed unbuilt');
const directory = read('lib/skyscraper/tower-directory.js');
assert.ok(directory.includes(
  "name: 'British Columbia — True Size REM Placement + Terrain + Water Zoom', route: '/british-columbia'"),
  'directory Floor 9 Layer 2 entry');
console.log('bc-layer2-water PASS (20 lakes, 15 rivers, 5 falls, anchors, wiring)');
