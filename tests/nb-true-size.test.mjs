// tests/nb-true-size.test.mjs — New Brunswick Layers 0–10 +
// Airports + REM + wraps gates (Dec 23 2026), same shape as
// BC/ON/QC tests.
import assert from 'node:assert';
import { NB_TRUE_SIZE as D } from '../lib/new-brunswick/true-size.js';
import { NB_REGISTER, NB_REGISTER_META } from '../lib/rem/nb-register.js';
import { PROVINCES } from '../lib/rem/provinces.mjs';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// Layer 0 register: REM verbatim + official patches = 78
// (77 official + Sackville REM historical entry kept verbatim).
const rem = PROVINCES.find((p) => p.slug === 'new-brunswick').locations;
ok(NB_REGISTER_META.remCount === 54 && rem.length === 54, 'REM New Brunswick 54');
ok(NB_REGISTER_META.total === 78 && NB_REGISTER.length === 78, 'register 78');
ok(NB_REGISTER_META.officialTotal === 77, '77 official local governments');
ok(NB_REGISTER_META.patchCount === 24, '24 official patches');
for (const r of rem) {
  const e = NB_REGISTER.find((x) => x.name === r.name && x.type === r.type && x.remOriginal);
  ok(e, `REM verbatim ${r.name} ${r.type}`);
}
ok(NB_REGISTER.some((e) => e.name === 'Sackville' && e.remOriginal), 'Sackville kept verbatim');
ok(NB_REGISTER_META.typeDisagreements.length >= 5, 'disagreements named');
ok(new Set(NB_REGISTER.map((e) => `${e.name}|${e.corporate}`)).size === 78, 'no duplicate register entries');
for (const e of NB_REGISTER) {
  ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `coords ${e.name}`);
  ok(e.lat > 44.4 && e.lat < 48.3 && e.lon > -69.3 && e.lon < -63.5, `in NB bounds ${e.name}`);
  ok(e.placement && e.placement.footprintRadiusM > 0, `placement ${e.name}`);
}
// Layer 3 placement validation vs official polygons.
ok(D.placementSummary.inside >= 70, 'most points inside official polygon');
// Layer 1 terrain true size.
ok(D.placeByName('Moncton') && D.spawnPlace === 'Moncton', 'spawn Moncton');
ok(D.elevationLatLon(47.38, -66.87) > 700, 'Mount Carleton true height');
ok(D.isProvinceLand(46.0878, -64.7782), 'Moncton on NB land');
ok(D.isWaterLatLon(45.05, -65.8), 'Bay of Fundy is water');
ok(D.forestZones.length >= 4, 'forest zones');
// Layer 2 water.
ok(D.water.summary.lakes >= 5 && D.water.summary.rivers >= 8, 'water counts');
ok(D.water.waterfalls.some((w) => w.name.includes('Grand Falls') && w.heightM === 23), 'Grand Falls 23 m');
// Layer 4 roads + streetlights (real NRN).
ok(D.roads.summary.routes >= 40, 'numbered routes');
ok(D.roads.summary.highwayKm > 4000, 'highway centreline km');
ok(D.roads.summary.heldStreetsMatched >= 12, 'curated streets matched');
ok(D.roads.nearestRoad(46.0878, -64.7782), 'nearest road Moncton');
ok(D.roads.streetlights(D.register.slice(0, 60)).length > 300, 'modelled streetlights');
// Layer 5 rail + stations + trains (real NRWN).
ok(D.rail.summary.stations >= 60, 'NRWN stations');
ok(D.rail.summary.trackKm > 1200, 'track km');
ok(D.rail.trainRuns().length >= 3, 'modelled trains on real paths');
ok(D.rail.nearestStation(46.09, -64.78), 'nearest station Moncton');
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
ok(D.extraLayers[4].movers.length >= 6, 'aircraft movers');
ok(D.infoLines.length >= 10, 'INFO honest labelling lines');
ok(D.infoLines.join(' ').includes('modelled'), 'modelled labelled');
console.log(`nb-true-size PASS (${checks} checks) register=${D.register.length} roads=${D.roads.summary.routes} routes/${D.roads.summary.highwayKm} km rail=${D.rail.summary.trackKm} km/${D.rail.summary.stations} stations trains=${D.rail.trainRuns().length}`);
