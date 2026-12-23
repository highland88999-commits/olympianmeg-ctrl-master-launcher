// tests/on-true-size.test.mjs — Ontario Layers 0–10 + Airports +
// REM + wraps gates (Dec 23 2026), same shape as BC layer tests.
import assert from 'node:assert';
import { ON_TRUE_SIZE as D } from '../lib/ontario/true-size.js';
import { ON_REGISTER, ON_REGISTER_META } from '../lib/rem/on-register.js';
import { PROVINCES } from '../lib/rem/provinces.mjs';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Layer 0 register: REM verbatim + official patches = 444.
const rem = PROVINCES.find((p) => p.slug === 'ontario').locations;
ok(ON_REGISTER_META.remCount === 48 && rem.length === 48, 'REM Ontario 48');
ok(ON_REGISTER_META.total === 444 && ON_REGISTER.length === 444, 'register 444');
ok(ON_REGISTER_META.patchCount === 396, '396 official patches');
for (const r of rem) {
  const e = ON_REGISTER.find((x) => x.name === r.name && x.type === r.type && x.remOriginal);
  ok(e, `REM verbatim ${r.name} ${r.type}`);
}
ok(new Set(ON_REGISTER.map((e) => `${e.name}|${e.corporate}`)).size === 444, 'no duplicate register entries');
for (const e of ON_REGISTER) {
  ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `coords ${e.name}`);
  ok(e.lat > 41.5 && e.lat < 57.5 && e.lon > -95.5 && e.lon < -73.5, `in Ontario bounds ${e.name}`);
  ok(e.placement && e.placement.footprintRadiusM > 0, `placement ${e.name}`);
}
// Layer 3 placement validation vs official polygons.
ok(D.placementSummary.inside + D.placementSummary.corrected
  + D.placementSummary.noGeonamesPoint >= 444 - D.placementSummary.noGeonamesPoint, 'placement accounting');
ok(D.placementSummary.inside >= 400, 'most points inside official polygon');
// Layer 1 terrain true size.
ok(D.placeByName('Toronto') && D.spawnPlace === 'Toronto', 'spawn Toronto');
ok(D.elevationLatLon(47.32, -80.75) > 600, 'Ishpatina Ridge true height');
ok(D.isProvinceLand(43.65, -79.38), 'Toronto on Ontario land');
ok(D.isWaterLatLon(47.6, -87.8), 'Lake Superior is water');
ok(D.forestZones.length >= 6, 'forest zones');
// Layer 2 water.
ok(D.water.summary.lakes >= 12 && D.water.summary.rivers >= 10, 'water counts');
ok(D.water.waterAt(43.62, -77.95)?.name.includes('Ontario'), 'HUD water Lake Ontario');
ok(D.water.waterfalls.some((w) => w.name.includes('Niagara') && w.heightM === 51), 'Niagara Falls 51 m');
// Layer 4 roads + streetlights (real NRN).
ok(D.roads.summary.routes >= 100, 'numbered routes');
ok(D.roads.summary.highwayKm > 15000, 'highway centreline km');
ok(D.roads.summary.heldStreetsMatched >= 25, 'curated streets matched');
ok(D.roads.nearestRoad(43.6532, -79.3832), 'nearest road Toronto');
ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, 'modelled streetlights');
// Layer 5 rail + stations + trains (real NRWN).
ok(D.rail.summary.stations >= 300, 'NRWN stations');
ok(D.rail.summary.trackKm > 8000, 'track km');
ok(D.rail.trainRuns().length >= 6, 'modelled trains on real paths');
ok(D.rail.nearestStation(43.645, -79.38), 'nearest station Union');
// Layers 6–10 + airports extraLayers, wraps on every marker/mover/line.
const ids = D.extraLayers.map((l) => l.id);
assert.deepStrictEqual(ids, ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']);
checks++;
const wrapIds = new Set(D.wraps.map((w) => w.id));
ok(D.wraps.length === 59, '59 wrap surfaces');
for (const layer of D.extraLayers) {
  ok(layer.markers.length > 0 && layer.labels.length > 0, `${layer.id} markers+labels`);
  for (const m of [...layer.markers, ...layer.movers])
    ok(m.wrap && wrapIds.has(m.wrap), `${layer.id} marker wrap ${m.wrap}`);
  for (const l of layer.lines)
    ok(l.wrap && wrapIds.has(l.wrap), `${layer.id} line wrap ${l.wrap}`);
}
ok(D.extraLayers[0].movers.length >= 3, 'ferry movers');
ok(D.extraLayers[4].movers.length >= 8, 'aircraft movers');
ok(D.infoLines.length >= 10, 'INFO honest labelling lines');
ok(D.infoLines.join(' ').includes('modelled'), 'modelled labelled');
console.log(`on-true-size PASS (${checks} checks) register=${D.register.length} roads=${D.roads.summary.routes} routes/${D.roads.summary.highwayKm} km rail=${D.rail.summary.trackKm} km/${D.rail.summary.stations} stations trains=${D.rail.trainRuns().length}`);
