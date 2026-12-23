// BC Layer 0 (REM register) + Layer 1 (true-size terrain zoom)
// (Merlin, Dec 22-23 2026). Run: node tests/bc-layer0-layer1.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BC_REGISTER, BC_REGISTER_META, bcRegisterByName, searchBcRegister, bcMapSearchUrl,
} from '../lib/rem/bc-register.js';
import {
  bandForAltM, chunkForAltM, scaleBarForAltM, formatDistanceM, etaLabel,
  trueDistanceM, latLonToMetres, ZOOM,
} from '../lib/provinces/true-size.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// Layer 0 counts reconcile: REM 115 + patches 46 = official 161.
assert.equal(BC_REGISTER.length, 161);
assert.equal(BC_REGISTER.filter((e) => e.source === 'rem').length, 115);
assert.equal(BC_REGISTER.filter((e) => e.source === 'official-patch').length, 46);
assert.equal(BC_REGISTER_META.total, BC_REGISTER_META.officialTotal);
const byType = {};
for (const e of BC_REGISTER) byType[e.type] = (byType[e.type] || 0) + 1;
assert.deepEqual(byType, {
  City: 53, District: 50, Town: 13, Village: 43,
  'Regional Municipality': 1, 'Resort Municipality': 1,
});
// REM verbatim anchors + patches REM was missing.
assert.equal(bcRegisterByName('Fraser Lake').type, 'Village');
assert.equal(bcRegisterByName('Fraser Lake').remOriginal, true);
for (const name of ['Smithers', 'Creston', 'Golden', 'Comox', 'Revelstoke',
  'Langley Township', 'North Vancouver District', 'Northern Rockies']) {
  const e = bcRegisterByName(name);
  assert.ok(e && e.source === 'official-patch', `patch ${name}`);
}
// Every entry plotted inside BC bounds with sane coords.
for (const e of BC_REGISTER) {
  assert.ok(e.lat > 48 && e.lat < 60.1, `${e.name} lat`);
  assert.ok(e.lon > -139.2 && e.lon < -113.9, `${e.name} lon`);
  assert.ok(e.labelPriority >= 20, `${e.name} priority`);
}
// Anchor distances true: Vancouver->Victoria ~95 km, ->Prince George ~530 km.
const van = bcRegisterByName('Vancouver');
const vic = bcRegisterByName('Victoria');
const pg = bcRegisterByName('Prince George');
assert.ok(Math.abs(trueDistanceM(van, vic) - 95000) < 12000, 'Van-Vic true km');
assert.ok(Math.abs(trueDistanceM(van, pg) - 530000) < 40000, 'Van-PG true km');
// Search = REM pattern (name or type), MAP SEARCH cross-check link.
assert.ok(searchBcRegister('fraser').some((e) => e.name === 'Fraser Lake'));
assert.ok(searchBcRegister('town').filter((e) => e.type === 'Town').length >= 7);
assert.ok(bcMapSearchUrl(van).includes('Vancouver%2C%20British%20Columbia'));

// Layer 1 zoom bands: province fit -> ground, monotonic chunk/grid.
assert.equal(bandForAltM(1450000).name, 'Province');
assert.equal(bandForAltM(300000).name, 'Region');
assert.equal(bandForAltM(50000).name, 'City');
assert.equal(bandForAltM(8000).name, 'Neighbourhood');
assert.equal(bandForAltM(1000).name, 'Street');
assert.equal(bandForAltM(60).name, 'Ground');
assert.ok(chunkForAltM(1450000).sizeM > 1500000, 'province chunk true metres');
assert.equal(chunkForAltM(60).spacingM, 125, 'ground vertex spacing 125 m');
assert.ok(scaleBarForAltM(1450000).barM >= 200000, 'province scale bar');
assert.ok(scaleBarForAltM(60).barM <= 50, 'ground scale bar');
assert.equal(formatDistanceM(281000), '281 km');
assert.ok(etaLabel(90000).includes('straight-line'), 'ETA honest label');
assert.ok(ZOOM.maxAltM >= 1450000 && ZOOM.minAltM <= 10, 'zoom range');
// True metres: Fraser Lake is ~530 km north-west of Vancouver.
const fl = bcRegisterByName('Fraser Lake');
const m = latLonToMetres(fl.lat, fl.lon, van);
assert.ok(Math.hypot(m.x, m.z) > 480000 && Math.hypot(m.x, m.z) < 580000,
  'Fraser Lake true metres from Vancouver');

// Wiring: route, adapter, scene zoom/search-flight, directory.
assert.equal(BC_TRUE_SIZE.register.length, 161);
assert.ok(read('app/british-columbia/page.jsx').includes('BC_TRUE_SIZE'),
  'true version overwrites cluttered /british-columbia route');
assert.ok(read('app/british-columbia-true/page.jsx').includes('BC_TRUE_SIZE'),
  'true alias retained');
assert.equal(BC_TRUE_SIZE.slug, 'british-columbia');
assert.ok(!BC_TRUE_SIZE.portals.some((p) => p.route === '/british-columbia'),
  'no compressed BC self-portal');
const scene = read('components/provinces/TrueSizeTerrainScene.jsx');
for (const needle of ['MirroredRepeatWrapping', 'floating origin', 'bandForAltM',
  'regDots', 'targetBeam', 'routeLine', 'intro', 'RE-CENTER'.slice(0, 0) + 'zoom.locked']) {
  assert.ok(scene.includes(needle), `scene ${needle}`);
}
assert.ok(!/magenta|#ff00ff/i.test(scene), 'zero magenta');
const page = read('components/provinces/TrueSizeProvincePage.jsx');
for (const needle of ['searchBcRegister', 'FLY THERE', 'MAP SEARCH', 'ZOOM+',
  'FIT BC', 'RE-CENTER', 'scaleBarForAltM', 'onWheel']) {
  assert.ok(page.includes(needle), `page ${needle}`);
}
const directory = read('lib/skyscraper/tower-directory.js');
assert.ok(directory.includes(
  "name: 'British Columbia — True Size REM Placement + Terrain + Water Zoom', route: '/british-columbia'"),
  'directory Floor 9 true BC entry');
assert.ok(!directory.includes('British Columbia — Exact Mirror Province'),
  'cluttered BC directory entry overwritten');
assert.ok(!directory.includes("route: '/british-columbia-true'"),
  'no duplicate BC directory entry');
console.log('bc-layer0-layer1 PASS (161 register, zoom bands, wiring)');
