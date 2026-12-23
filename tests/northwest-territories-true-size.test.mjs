// Northwest Territories true-size REM connected + texture wraps final (Dec 23 2026).
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NORTHWEST_TERRITORIES_TRUE_SIZE as D } from '../lib/northwest-territories/true-size.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
assert.equal(D.register.length, 33);
assert.equal(D.register.filter((e) => e.remOriginal).length, 24);
assert.equal(D.register.filter((e) => !e.remOriginal).length, 9);
assert.equal(D.registerMeta.total, D.registerMeta.officialTotal);
assert.ok(D.placeByName(D.spawnPlace), 'spawn');
for (const e of D.register) {
  assert.ok(e.lat >= D.bounds.latMin - 1 && e.lat <= D.bounds.latMax + 1, e.name + ' lat');
  assert.ok(e.lon >= D.bounds.lonMin - 1 && e.lon <= D.bounds.lonMax + 1, e.name + ' lon');
  assert.ok(Number.isFinite(D.elevationLatLon(e.lat, e.lon)), e.name + ' elev');
}
assert.ok(D.wraps.length >= 59, 'wrap inventory');
assert.ok(!D.wraps.some((w) => /magenta|#ff00ff/i.test(w.base + w.accent)), 'no magenta');
for (const layer of [0,1,2,3,4,5,6,7,8,9,10,'airports','rem']) {
  assert.ok(D.wraps.some((w) => w.layer === layer), 'wrap layer ' + layer);
}
assert.ok(D.infoLines.length >= 13, 'info lines');
assert.equal(D.water.summary.rivers, 9);
assert.ok(D.water.waterAt(D.register[0].lat, D.register[0].lon) !== undefined);
assert.equal(D.placementSummary.total, 33);
assert.ok(D.register.every((e) => e.placement), 'placement rows');
assert.equal(D.roads.summary.routes, 10);
assert.ok(D.roads.streetlights(D.register).length > 0, 'streetlights modelled');
assert.equal(D.rail.summary.stations, 2);
assert.equal(D.rail.trainRuns().length, 1);
assert.deepEqual(D.extraLayers.map((l) => l.id), ["crossings", "utilities", "built", "nature", "airports", "life"]);
for (const l of D.extraLayers) { assert.ok(l.markers.length + l.labels.length > 0, l.id); for (const m of l.markers) assert.ok(D.wraps.some((w) => w.id === m.wrap), l.id + ' wrap ' + m.wrap); }
console.log('northwest-territories-true-size PASS stage 11 REM connected + texture wraps final');
