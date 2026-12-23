// BC Layer 10 life: traffic, boats, people, animals, weather, sound.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_LIFE, BC_SPEED_LIMITS_KMH, BC_VEHICLES, BC_VESSELS,
  BC_BOAT_ROUTES, BC_ANIMALS, BC_CLIMATE_NORMALS, BC_SOUND_SPEC,
  bcTrafficSpeedKmh, vesselById,
} from '../lib/british-columbia/life.js';

assert.equal(BC_LIFE.layer, 10);
// Speed law: defaults + Coquihalla-only 120.
assert.equal(BC_SPEED_LIMITS_KMH.urbanDefault, 50);
assert.equal(BC_SPEED_LIMITS_KMH.ruralDefault, 80);
assert.equal(BC_SPEED_LIMITS_KMH.schoolPlayground, 30);
assert.equal(BC_SPEED_LIMITS_KMH.coquihallaOnly, 120);
assert.equal(bcTrafficSpeedKmh('freeway', '5'), 120);
assert.equal(bcTrafficSpeedKmh('freeway', '1'), 100);
assert.equal(bcTrafficSpeedKmh('local'), 40);
assert.equal(BC_LIFE.summary.vehicleShareSum, 1);
for (const v of BC_VEHICLES) assert.ok(v.lengthM > 1 && v.lengthM <= 22, v.id);
// Boats: true vessel sizes/speeds, ferry classes correct.
assert.equal(vesselById('spirit-ferry').lengthM, 167.5);
assert.equal(vesselById('spirit-ferry').speedKn, 19.5);
assert.equal(vesselById('coastal-ferry').lengthM, 160);
assert.equal(BC_BOAT_ROUTES.length, 14);
const route1 = BC_BOAT_ROUTES.find((r) => r.name.includes('Route 1 ·'));
assert.equal(route1.vesselId, 'spirit-ferry');
const route11 = BC_BOAT_ROUTES.find((r) => r.name.includes('Route 11'));
assert.equal(route11.vesselId, 'northern-ferry'); // not swallowed by Route 1
const route12 = BC_BOAT_ROUTES.find((r) => r.name.includes('Route 12'));
assert.equal(route12.vesselId, 'island-ferry');
const kootenay = BC_BOAT_ROUTES.find((r) => r.name.includes('Kootenay Lake'));
assert.equal(kootenay.vesselId, 'inland-ferry');
for (const r of BC_BOAT_ROUTES) {
  assert.ok(r.channelKm >= r.straightKm && r.modelledMinutes >= 8, r.name);
  assert.match(r.basis, /not-timetable-not-live/);
}
for (const v of BC_VESSELS) {
  assert.ok(Math.abs(v.speedKmh - v.speedKn * 1.852) <= 1, v.id);
}
// People + animals.
assert.equal(BC_LIFE.summary.peoplePlaces, 31);
assert.equal(BC_ANIMALS.length, 20);
for (const a of BC_ANIMALS) {
  assert.equal(a.basis, 'habitat-pattern-not-tracked-animal');
  assert.ok(a.lat > 48 && a.lat < 60.1 && a.lon > -140 && a.lon < -113, a.species);
}
assert.ok(BC_ANIMALS.some((a) => a.species.includes('spirit')));
assert.ok(BC_ANIMALS.some((a) => a.species.startsWith('Orca')));
// Weather: normals, labelled not live; wet coast vs dry interior.
assert.equal(BC_CLIMATE_NORMALS.length, 8);
assert.match(BC_LIFE.weatherSpec.basis, /not-live/);
const rupert = BC_CLIMATE_NORMALS.find((c) => c.place === 'Prince Rupert');
const kamloops = BC_CLIMATE_NORMALS.find((c) => c.place === 'Kamloops');
assert.ok(rupert.annualPrecipMm > kamloops.annualPrecipMm * 5);
const pg = BC_CLIMATE_NORMALS.find((c) => c.place === 'Prince George');
assert.ok(pg.janMeanC < -5 && pg.annualSnowCm > 150);
// Sound spec zones with sane radii.
assert.equal(BC_SOUND_SPEC.length, 12);
for (const s of BC_SOUND_SPEC) assert.ok(s.radiusM >= 50 && s.radiusM <= 3000, s.id);
assert.ok(BC_SOUND_SPEC.some((s) => s.id === 'ferry-horn'));
assert.ok(BC_SOUND_SPEC.some((s) => s.id === 'night-silence'));
const src = readFileSync(new URL('../lib/british-columbia/life.js', import.meta.url), 'utf8');
assert.ok(!src.toLowerCase().includes('magenta'));
console.log(`bc-layer10-life PASS (7 vehicle types, ${BC_VESSELS.length} vessels, 14 ferry routes, 20 animals, 8 climate stations, 12 sound zones)`);
