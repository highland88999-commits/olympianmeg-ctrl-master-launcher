// tests/qc-true-size.test.mjs — Quebec Layers 0–10 + Airports +
// REM + wraps gates (Dec 23 2026), same shape as BC/ON tests.
import assert from 'node:assert';
import { QC_TRUE_SIZE as D } from '../lib/quebec/true-size.js';
import { QC_REGISTER, QC_REGISTER_META } from '../lib/rem/qc-register.js';
import { PROVINCES } from '../lib/rem/provinces.mjs';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Layer 0 register: REM verbatim + official patches = 1,123.
const rem = PROVINCES.find((p) => p.slug === 'quebec').locations;
ok(QC_REGISTER_META.remCount === 34 && rem.length === 34, 'REM Quebec 34');
ok(QC_REGISTER_META.total === 1123 && QC_REGISTER.length === 1123, 'register 1123');
ok(QC_REGISTER_META.patchCount === 1089, '1089 official patches');
for (const r of rem) {
  const e = QC_REGISTER.find((x) => x.name === r.name && x.type === r.type && x.remOriginal);
  ok(e, `REM verbatim ${r.name} ${r.type}`);
}
// Quebec really has duplicate municipal names in different MRCs
// (Sainte-Monique x2, L'Ange-Gardien x2...) and ville/canton twins
// (Bedford, Valcourt...) — distinct official municipalities, so
// uniqueness is name+corporate+region, not name alone.
ok(new Set(QC_REGISTER.map((e) => `${e.name}|${e.corporate}|${e.region}`)).size === 1123, 'no duplicate register entries');
for (const e of QC_REGISTER) {
  ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `coords ${e.name}`);
  ok(e.lat > 44.8 && e.lat < 62.8 && e.lon > -80.0 && e.lon < -56.8, `in Quebec bounds ${e.name}`);
  ok(e.placement && e.placement.footprintRadiusM > 0, `placement ${e.name}`);
}
// Layer 3 placement validation vs official polygons.
ok(D.placementSummary.inside >= 1000, 'most points inside official polygon');
// Layer 1 terrain true size.
ok(D.placeByName('Montréal') && D.spawnPlace === 'Montréal', 'spawn Montréal');
ok(D.elevationLatLon(58.885, -63.71) > 1400, 'Mont d\u2019Iberville true height');
ok(D.isProvinceLand(45.5019, -73.5674), 'Montréal on Quebec land');
ok(D.isWaterLatLon(48.3, -60.8), 'Gulf of St. Lawrence is water');
ok(D.forestZones.length >= 6, 'forest zones');
// Layer 2 water.
ok(D.water.summary.lakes >= 10 && D.water.summary.rivers >= 10, 'water counts');
ok(D.water.waterfalls.some((w) => w.name.includes('Montmorency') && w.heightM === 83), 'Chute Montmorency 83 m');
// Layer 4 roads + streetlights (real NRN).
ok(D.roads.summary.routes >= 80, 'numbered routes');
ok(D.roads.summary.highwayKm > 10000, 'highway centreline km');
ok(D.roads.summary.heldStreetsMatched >= 15, 'curated streets matched');
ok(D.roads.nearestRoad(45.5019, -73.5674), 'nearest road Montréal');
ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, 'modelled streetlights');
// Layer 5 rail + stations + trains (real NRWN).
ok(D.rail.summary.stations >= 200, 'NRWN stations');
ok(D.rail.summary.trackKm > 5000, 'track km');
ok(D.rail.trainRuns().length >= 5, 'modelled trains on real paths');
ok(D.rail.nearestStation(45.5, -73.57), 'nearest station Gare Centrale');
// Layers 6–10 + airports extraLayers, wraps on every marker/mover/line.
const ids = D.extraLayers.map((l) => l.id);
assert.deepStrictEqual(ids, ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']);
checks++;
const wrapIds = new Set(D.wraps.map((w) => w.id));
ok(D.wraps.length === 60, '60 wrap surfaces');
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
console.log(`qc-true-size PASS (${checks} checks) register=${D.register.length} roads=${D.roads.summary.routes} routes/${D.roads.summary.highwayKm} km rail=${D.rail.summary.trackKm} km/${D.rail.summary.stations} stations trains=${D.rail.trainRuns().length}`);
