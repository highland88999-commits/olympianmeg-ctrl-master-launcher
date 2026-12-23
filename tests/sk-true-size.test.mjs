// tests/sk-true-size.test.mjs — Saskatchewan true-size stack
// through REM connected final + texture wraps every layer (Dec 23 2026).

import assert from 'node:assert';
import { SK_TRUE_SIZE as D } from '../lib/saskatchewan/true-size.js';
import { SK_REGISTER, SK_REGISTER_META as meta } from '../lib/rem/sk-register.js';

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };
// Layer 0+1
ok(meta.remCount > 0 && meta.total === meta.remCount + meta.patchCount, 'register reconciles REM+patches');
ok(D.register.length === meta.total, 'register plotted count');
ok(D.register.filter((e) => e.remOriginal).length === meta.remCount, 'REM verbatim count');
ok(D.register.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), 'all plotted');
ok(D.placeByName(D.spawnPlace), 'spawn place exists');
const spawn = D.placeByName(D.spawnPlace);
ok(Math.abs(D.elevationLatLon(spawn.lat, spawn.lon) - spawn.elevM) < 60, 'spawn elevation near researched');
ok(D.isProvinceLand(spawn.lat, spawn.lon), 'spawn in province');
ok(D.infoLines.length >= 1, 'honest info lines');

// Layer 2
ok(D.water.summary.lakes >= 10, 'lakes');
ok(D.water.summary.rivers >= 8, 'rivers');
ok(D.water.summary.waterfalls >= 1, 'waterfalls');
const lake = D.water.lakes[0];
ok(D.water.waterAt(lake.lat, lake.lon)?.name === lake.name, 'waterAt lake anchor');

// Layer 3
ok(D.placementSummary.total === meta.total, 'placement covers register');
ok(D.placementSummary.inside > meta.total * 0.8, 'most inside bounds');
ok(D.register.every((e) => e.placement), 'placement attached');

// Layer 4
ok(D.roads.summary.routes >= 10, 'numbered routes');
ok(D.roads.summary.highwayKm > 1000, 'highway km');
ok(D.roads.summary.heldStreetsMatched >= 10, 'streets matched');
ok(D.roads.routeAnchors().length === D.roads.summary.routes, 'route anchors');
const near = D.roads.nearestRoad(spawn.lat, spawn.lon);
ok(near && near.distM <= 25000, 'nearest road at spawn');
ok(D.roads.streetlights(D.register.slice(0, 40)).length > 0, 'streetlights modelled');

// Layer 5
ok(D.rail.summary.trackKm > 500, 'rail km');
ok(D.rail.summary.stations > 20, 'stations');
ok(D.rail.trainRuns().length >= 2, 'modelled trains run');
ok(D.rail.trainRuns().every((r) => r.km > 5), 'train paths real');

const extra = Object.fromEntries(D.extraLayers.map((l) => [l.id, l]));
ok(extra.crossings.markers.length > 10, 'crossings markers');
ok(extra.crossings.labels.length > 10, 'crossings labels');
ok(extra.utilities.markers.length > 10, 'utilities markers');
ok(extra.built.markers.length > 100, 'built markers');
ok(extra.nature.markers.length > 50, 'nature markers');
ok(extra.airports.markers.length > 20 && extra.airports.movers.length > 5, 'airports + routes');
ok(extra.life.movers.length > 5, 'life movers');

ok(D.wraps.length === 59, 'wrap inventory');
ok(D.wrapSummary.surfaces === 59, 'wrap summary');
const wrapIds = new Set(D.wraps.map((w) => w.id));
for (const l of D.extraLayers) {
  for (const m of [...(l.markers || []), ...(l.movers || [])]) ok(wrapIds.has(m.wrap), `wrap ${m.wrap}`);
  for (const line of l.lines || []) ok(wrapIds.has(line.wrap), `line wrap ${line.wrap}`);
}
ok(!JSON.stringify(D.infoLines).toLowerCase().includes('coming soon'), 'no coming soon');
console.log('sk-true-size layer 11: ' + n + ' checks PASS');
