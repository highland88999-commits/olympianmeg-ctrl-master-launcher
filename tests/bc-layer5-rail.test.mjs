// BC Layer 5 rail + stations + trains: NRWN geometry (OGL-Canada).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_RAIL, BC_RAIL_SUMMARY, BC_RAIL_LINES, BC_RAIL_STATIONS,
  BC_TRAIN_SERVICES, BC_TRAIN_SPEEDS_KMH, bcTrainRuns,
  bcNearestStation, bcOperatorLabel,
} from '../lib/british-columbia/rail.js';
import { BC_TRUE_SIZE } from '../lib/british-columbia/true-size.js';

assert.equal(BC_RAIL_SUMMARY.trackSegmentsFetched, 10055);
assert.equal(BC_RAIL_SUMMARY.stations, 584);
assert.equal(BC_RAIL_SUMMARY.passengerStations, 89);
assert.equal(BC_RAIL_SUMMARY.mixedStations, 26);
assert.equal(BC_RAIL_SUMMARY.freightStations, 461);
assert.ok(BC_RAIL_SUMMARY.trackKm > 8500 && BC_RAIL_SUMMARY.trackKm < 10200,
  `trackKm ${BC_RAIL_SUMMARY.trackKm}`);
assert.ok(BC_RAIL_SUMMARY.mainKm > 6500 && BC_RAIL_SUMMARY.mainKm < 7900);
for (const sub of ['Skeena', 'Nechako', 'Ashcroft', 'Mountain', 'Shuswap',
  'Cascade', 'Squamish', 'Fraser Valley', 'Expo Line', 'Millennium Line',
  'Canada Line', 'Victoria', 'Port Alberni', 'Chetwynd', 'Windermere']) {
  assert.ok(BC_RAIL_SUMMARY.subdivisions.includes(sub), `subdivision ${sub}`);
}
for (const op of ['Canadian National', 'Canadian Pacific',
  'Southern Railway of British Columbia',
  'Southern Railway of Vancouver Island',
  'British Columbia Rapid Transit Company Ltd', 'Protrans BC']) {
  assert.ok(BC_RAIL_SUMMARY.operators.includes(op), `operator ${op}`);
}
assert.equal(bcOperatorLabel('Canadian Pacific'), 'CPKC');
for (const line of BC_RAIL_LINES) {
  assert.ok(line.paths.length >= 1 && line.km > 0);
  for (const path of line.paths) {
    for (const [lat, lon] of path) {
      assert.ok(lat > 48 && lat < 60.1 && lon > -140 && lon < -113,
        `${line.operator} ${line.subdivision} ${lat},${lon}`);
    }
  }
}
assert.ok(BC_RAIL_LINES.some((l) => l.cls === 'Ferry Route'));
assert.ok(BC_RAIL_LINES.some((l) => l.gauge === 'Narrow')); // White Pass
const fraser = bcNearestStation(54.0569, -124.8519);
assert.ok(fraser && fraser.name === 'Fraser Lake' && fraser.distM < 1000,
  JSON.stringify(fraser));
const pg = BC_RAIL_STATIONS.find((s) => s.name === 'Prince George');
assert.ok(pg && pg.type === 'Passenger Station' && pg.users.includes('VIA Rail'));
assert.ok(BC_RAIL_STATIONS.some((s) => s.users.some((u) => /West Coast/.test(u))));
assert.ok(BC_RAIL_STATIONS.some((s) => s.users.some((u) => /Rocky Mountaineer/.test(u))));
assert.equal(bcNearestStation(57.5, -128), null); // roadless/rail-less north
assert.equal(BC_TRAIN_SPEEDS_KMH.skytrain, 80);
assert.equal(BC_TRAIN_SPEEDS_KMH.passenger, 97);
assert.equal(BC_TRAIN_SPEEDS_KMH.freight, 64);
const runs = bcTrainRuns();
assert.equal(runs.length, BC_TRAIN_SERVICES.length);
for (const run of runs) {
  assert.ok(run.km > 8, `${run.service.id} ${run.km} km`);
  assert.ok(run.service.speedKmh >= 40 && run.service.speedKmh <= 97);
}
assert.ok(runs.some((r) => r.service.id === 'via-rupert'));
assert.ok(runs.some((r) => r.service.id === 'skytrain-expo'));
assert.equal(BC_RAIL.anchors().length >= 50, true);
assert.equal(BC_TRUE_SIZE.rail.summary.stations, 584);
const scene = readFileSync(new URL('../components/provinces/TrueSizeTerrainScene.jsx', import.meta.url), 'utf8');
assert.match(scene, /railGroup/); assert.match(scene, /rail-ballast/);
assert.match(scene, /trainCars/); assert.match(scene, /stationPlatforms/);
assert.match(scene, /modelled, not live/);
assert.ok(!scene.includes('#ff00ff') && !scene.toLowerCase().includes('magenta'));
const page = readFileSync(new URL('../components/provinces/TrueSizeProvincePage.jsx', import.meta.url), 'utf8');
assert.match(page, /Layer 5 rail \+ stations \+ trains/);
assert.match(page, /National Railway Network/);
assert.ok(!page.toLowerCase().includes('magenta'));
console.log(`bc-layer5-rail PASS (${BC_RAIL_SUMMARY.trackKm} km centreline, 584 stations, ${runs.length} modelled trains)`);
