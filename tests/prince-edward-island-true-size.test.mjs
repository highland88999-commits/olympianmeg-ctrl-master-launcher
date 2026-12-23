// tests/prince-edward-island-true-size.test.mjs — Prince Edward Island true-size stack
// through l5 (Dec 23 2026, Atlantic layer by layer same as BC).
import assert from 'node:assert';
import { PRINCE_EDWARD_ISLAND_TRUE_SIZE as D } from '../lib/prince-edward-island/true-size.js';
import { PRINCE_EDWARD_ISLAND_REGISTER_META as meta } from '../lib/prince-edward-island/register.js';

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };

// Layer 0+1 REM register + true-size terrain
ok(meta.remCount > 0 && meta.registerTotal === meta.remCount + meta.patchCount, 'register reconciles REM+patches');
ok(D.register.length === meta.registerTotal, 'register plotted count');
ok(D.register.filter((e) => e.remOriginal).length === meta.remCount, 'REM verbatim count');
ok(D.register.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), 'all plotted');
ok(new Set(D.register.map((e) => e.name + '|' + e.type)).size === D.register.length, 'no duplicate register entries');
ok(D.placeByName(D.spawnPlace), 'spawn place exists');
const spawn = D.placeByName(D.spawnPlace);
ok(D.isProvinceLand(spawn.lat, spawn.lon), 'spawn in province');
ok(D.infoLines.length >= 2, 'honest info lines');
ok(D.fitAltM > 100000 && D.introDescent === true, 'scale-to-fit intro descent');
ok(D.portals.length >= 4, 'portals wired');

// Layer 2 water
ok(D.water.summary.lakes >= 8, 'lakes plotted');
ok(D.water.summary.rivers >= 8, 'rivers plotted');
const lake = D.water.lakes[0];
ok(D.water.waterAt(lake.lat, lake.lon)?.name === lake.name, 'waterAt lake anchor');
ok(D.water.seaAnchors.length === D.water.summary.seaAnchors, 'sea anchors reconcile');

// Layer 3 placement validation
ok(D.placementSummary.total === meta.registerTotal, 'placement covers register');
ok(D.placementSummary.inside + D.placementSummary.corrected === D.placementSummary.total, 'placement reconciles');
ok(D.register.every((e) => e.placement && e.placement.footprintRadiusM > 0), 'placement + footprint attached');
ok(D.register.every((e) => D.isProvinceLand(e.lat, e.lon)), 'every plotted point on land polygon');

// Layer 4 roads + streetlights
ok(D.roads.summary.routes >= 10, 'numbered routes');
ok(D.roads.summary.highwayKm > 500, 'highway km');
ok(D.roads.summary.streets >= 50, 'named streets');
ok(D.roads.highways.every((h) => h.route !== '0'), 'no junk route 0');
ok(D.roads.routeAnchors().length === D.roads.summary.routes, 'route anchors reconcile');
const lights = D.roads.streetlights(D.register);
ok(lights.length > 1000, 'modelled streetlights generated');
ok(lights.every((l) => l.heightM >= 7 && l.heightM <= 12), 'streetlight true spec heights');
const near = D.roads.nearestRoad(spawn.lat, spawn.lon);
ok(near && near.distM < 5000, 'nearest road at spawn');

// Layer 5 rail — honest none
ok(!D.rail, 'no operating rail drawn (honest none)');
ok(D.infoLines.some((l) => /honest none/i.test(l) && /rail/i.test(l)), 'honest-none rail labelled in INFO');

console.log('prince-edward-island-true-size l5: ' + n + ' checks PASS');
