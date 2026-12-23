// Alberta / Saskatchewan / Manitoba exact mirrors (Merlin,
// Dec 22 2026): same researched depth as British Columbia —
// true relative positions, every system layer present, streets +
// addresses all six types, picnic counts researched-or-estimate
// never fake exact, compass/portals/directory wiring, shared
// ProvinceScene/Page engine, BC rides it too.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALBERTA } from '../lib/alberta/geography.js';
import { SASKATCHEWAN } from '../lib/saskatchewan/geography.js';
import { MANITOBA } from '../lib/manitoba/geography.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const PROVS = [ALBERTA, SASKATCHEWAN, MANITOBA];

for (const D of PROVS) {
  const s = D.summary();
  assert.ok(s.places >= 28, `${D.name} places ${s.places}`);
  assert.ok(s.roads >= 9, `${D.name} roads`);
  assert.ok(s.railways >= 6, `${D.name} railways`);
  assert.ok(s.rivers >= 9, `${D.name} rivers`);
  assert.ok(s.lakes >= 12, `${D.name} lakes`);
  assert.ok(s.mountains >= 6, `${D.name} peaks/high points`);
  assert.ok(s.forestZones >= 5, `${D.name} vegetation zones`);
  assert.ok(s.bridges >= 10, `${D.name} bridges`);
  assert.ok(s.dams >= 7, `${D.name} dams/power`);
  assert.ok(s.powerLines >= 3, `${D.name} power lines`);
  assert.ok(s.ports >= 4, `${D.name} ports/terminals`);
  assert.ok(s.parks >= 12, `${D.name} parks`);
  assert.ok(s.farms >= 6, `${D.name} farm regions`);
  assert.ok(s.landmarks >= 8, `${D.name} landmarks`);
  assert.ok(s.tunnels >= 4, `${D.name} tunnels`);
  assert.ok(s.waterSystems >= 8, `${D.name} water/sewer`);
  assert.ok(s.caves >= 4, `${D.name} caves/natural`);
  assert.ok(s.ferries >= 4, `${D.name} ferries`);
  assert.ok(s.ferryTerminals >= 6, `${D.name} ferry terminals`);
  assert.ok(s.trainStations >= 20, `${D.name} train stations`);
  assert.ok(s.picnicSites >= 16, `${D.name} picnic sites`);
  assert.ok(s.streets >= 55, `${D.name} streets ${s.streets}`);
  assert.ok(s.streetCities >= 7, `${D.name} street cities`);
  assert.equal(s.compassSights, 16, `${D.name} compass 16`);
  assert.ok(D.placeByName(D.spawnPlace), `${D.name} spawn exists`);
  // North = -z, east = +x, round-trip projection.
  const rt = D.unproject(...Object.values(D.project(52.5, -110)));
  assert.ok(Math.abs(rt.lat - 52.5) < 1e-9 && Math.abs(rt.lon + 110) < 1e-9,
    `${D.name} projection round-trip`);
  const north = D.places.reduce((a, b) => (b.lat > a.lat ? b : a));
  const south = D.places.reduce((a, b) => (b.lat < a.lat ? b : a));
  assert.ok(north.z < south.z, `${D.name} north is -z`);
  // Streets: real cities, all six types, blocks rise, plaques odd/even.
  const types = new Set(D.streets.map((st) => st.type));
  for (const t of ['road', 'street', 'avenue', 'crescent', 'drive', 'boulevard'])
    assert.ok(types.has(t), `${D.name} street type ${t}`);
  for (const st of D.streets) {
    assert.ok(D.placeByName(st.city), `${D.name} street city ${st.city} is a place`);
    assert.ok(st.blocks[0] < st.blocks[1] && st.blocks[1] < st.blocks[2],
      `${D.name} ${st.city} ${st.label} blocks rise`);
    assert.ok(D.streetPoints(st).length >= 2, `${D.name} street points`);
  }
  assert.equal(D.addressPlaques.length, D.streets.length * 6, `${D.name} plaques`);
  for (const p of D.addressPlaques)
    assert.equal(p.number % 2 === 1, p.side < 0, `${D.name} odd/even side ${p.address}`);
  // Picnic honesty: exact has source, estimate is a range with basis.
  for (const p of D.picnicSites) {
    if (p.exact) {
      assert.ok(p.tables > 0 && p.source, `${D.name} exact picnic sourced ${p.name}`);
      assert.ok(p.label.includes('(researched)'), `${D.name} exact label`);
    } else {
      assert.ok(p.tablesMax > p.tablesMin && p.basis, `${D.name} estimate range ${p.name}`);
      assert.ok(p.label.includes('(estimate)'), `${D.name} estimate label`);
    }
  }
  // Vegetation classifier always returns a real zone; elevation sane.
  const zoneIds = new Set(D.forestZones.map((z) => z.id));
  for (let lat = D.bounds.latMin; lat <= D.bounds.latMax; lat += 1.3)
    for (let lon = D.bounds.lonMin; lon <= D.bounds.lonMax; lon += 1.7) {
      const elev = D.elevationLatLon(lat, lon);
      assert.ok(Number.isFinite(elev), `${D.name} elevation finite`);
      assert.ok(zoneIds.has(D.forestZoneAt(lat, lon, Math.max(0, elev))),
        `${D.name} zone at ${lat},${lon}`);
    }
  for (const p of D.places) {
    const elev = D.elevationLatLon(p.lat, p.lon);
    assert.ok(Math.abs(elev - p.elevM) < 260, `${D.name} ${p.name} elevation ${elev} vs ${p.elevM}`);
  }
  const peak = D.mountains.reduce((a, b) => (b.elevM > a.elevM ? b : a));
  assert.ok(D.elevationLatLon(peak.lat, peak.lon) > peak.elevM * 0.8,
    `${D.name} highest peak rises`);
  // Portals + directory + page wiring.
  assert.ok(D.portals.some((p) => p.route === '/skyscraper'), `${D.name} elevator portal`);
  const page = read(`app/${D.slug}/page.jsx`);
  assert.ok(page.includes('ProvincePage'), `${D.name} page rides ProvincePage`);
  assert.ok(fs.existsSync(path.join(root, `app/${D.slug}/layout.jsx`)), `${D.name} layout`);
}

// Province-specific anchors (true relative positions).
assert.ok(ALBERTA.placeByName('Calgary').z > ALBERTA.placeByName('Edmonton').z,
  'Calgary south of Edmonton');
assert.ok(ALBERTA.placeByName('Redwater'), 'Redwater in Alberta');
assert.ok(ALBERTA.placeByName('Fort McMurray').z < ALBERTA.placeByName('Edmonton').z,
  'Fort McMurray north');
assert.ok(SASKATCHEWAN.placeByName('Regina').z > SASKATCHEWAN.placeByName('Saskatoon').z,
  'Regina south of Saskatoon');
assert.ok(SASKATCHEWAN.placeByName('Prince Albert').z < SASKATCHEWAN.placeByName('Saskatoon').z,
  'Prince Albert north');
assert.ok(MANITOBA.placeByName('Churchill').z < MANITOBA.placeByName('Winnipeg').z,
  'Churchill far north');
assert.ok(MANITOBA.placeByName('Brandon').x < MANITOBA.placeByName('Winnipeg').x,
  'Brandon west of Winnipeg');
assert.ok(MANITOBA.isWaterLatLon(59, -92), 'Hudson Bay is water');
assert.ok(!MANITOBA.isWaterLatLon(49.9, -97.14), 'Winnipeg is land');

// True-size scale derivation (WGS84 + Google Web-Mercator formula).
for (const D of PROVS) {
  assert.ok(Math.abs(D.scale.metresPerUnit - 868.7) < 1, `${D.name} m/unit`);
  assert.ok(D.scale.googleZoomEquivalent > 6.4 && D.scale.googleZoomEquivalent < 7,
    `${D.name} google zoom equivalent ${D.scale.googleZoomEquivalent}`);
  assert.ok(D.scale.trueHeightKm > 1100, `${D.name} true height km`);
  assert.ok(Math.abs(D.scale.eastWestRatioAt(49) - 1) < 0.16, `${D.name} EW ratio south`);
}
assert.ok(Math.abs(ALBERTA.distanceKm(ALBERTA.placeByName('Edmonton'),
  ALBERTA.placeByName('Calgary')) - 281) < 8, 'Edmonton-Calgary true 281 km');
assert.ok(Math.abs(SASKATCHEWAN.distanceKm(SASKATCHEWAN.placeByName('Regina'),
  SASKATCHEWAN.placeByName('Saskatoon')) - 236) < 8, 'Regina-Saskatoon true km');
assert.ok(Math.abs(MANITOBA.distanceKm(MANITOBA.placeByName('Winnipeg'),
  MANITOBA.placeByName('Brandon')) - 198) < 8, 'Winnipeg-Brandon true km');

// Shared engine + BC wrapper + directory + fullscreen routes.
const scene = read('components/provinces/ProvinceScene.jsx');
assert.ok(scene.includes('MirroredRepeatWrapping'), 'wraps mirrored');
assert.ok(!scene.includes('MeshBasicMaterial'), 'no bare unlit materials');
assert.ok(scene.includes('UNDERGROUND') || scene.includes('underground'), 'underground layer');
const bcWrapper = read('components/british-columbia/BritishColumbiaScene.jsx');
assert.ok(bcWrapper.includes('ProvinceScene'), 'BC rides shared engine');
const dir = read('lib/skyscraper/tower-directory.js');
for (const route of ['/alberta', '/saskatchewan', '/manitoba', '/british-columbia'])
  assert.ok(dir.includes(`route: '${route}'`), `directory ${route}`);
const uni = read('lib/world/universal-controls.js');
for (const route of ['/alberta', '/saskatchewan', '/manitoba', '/british-columbia'])
  assert.ok(uni.includes(`'${route}'`), `fullscreen realm ${route}`);

console.log('provinces PASS',
  PROVS.map((D) => `${D.name} ${JSON.stringify(D.summary())}`).join(' '));
