// Ecosystem vehicles in NYC + Paris (Merlin Dec 21 2026):
// every street vehicle runs both cities — traffic, parked,
// spawn list — Manhattan taxi law kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ECOSYSTEM_VEHICLES, ecosystemVehicle, pickEcosystemVehicle,
} from '../lib/world/ecosystem-vehicles.js';
import { SPAWN_VEHICLES } from '../lib/world/vehicle-entry.js';
import { spawnVehicle } from '../lib/nyc/street.js';
import { streetZ } from '../lib/nyc/geography.js';
import { VEHICLE_TYPES, createParisTraffic, updateParisTraffic, parisStreetChunk } from '../lib/paris/city.js';

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('catalog is the whole street fleet, spawn list is the catalog', () => {
  assert.equal(ECOSYSTEM_VEHICLES.length, 27);
  assert.equal(SPAWN_VEHICLES, ECOSYSTEM_VEHICLES);
  const ids = new Set(ECOSYSTEM_VEHICLES.map((v) => v.id));
  for (const id of ['wedge-supercar', 'ghost-throttle', 'skiff', 'hauler',
    'lightcycle', 'landspeeder', 'taxi-yellow', 'taxi-green', 'taxi',
    'bus', 'truck', 'scooter'])
    assert.ok(ids.has(id), id);
  assert.ok(!ids.has('car'), 'generic car replaced');
  for (const v of ECOSYSTEM_VEHICLES) {
    assert.ok(v.len > 0 && v.w > 0 && v.h > 0 && v.topSpeed > 0 && v.label, v.id);
  }
  assert.equal(ecosystemVehicle('nope').id, 'taxi-yellow');
});

test('weighted pick reaches every vehicle in both cities', () => {
  for (const city of ['nyc', 'paris']) {
    const rand = seeded(42);
    const seen = new Set();
    for (let i = 0; i < 20000; i++) seen.add(pickEcosystemVehicle(rand, city).id);
    assert.equal(seen.size, 27, `${city} sees all 27`);
  }
  const rand = seeded(7);
  for (let i = 0; i < 5000; i++)
    assert.notEqual(pickEcosystemVehicle(rand, 'nyc', true).id, 'taxi-green',
      'no green boro taxis in Manhattan');
});

test('NYC traffic spawns ecosystem types with catalog dims', () => {
  const rand = seeded(11);
  const types = new Set();
  for (let i = 0; i < 600; i++) {
    const v = spawnVehicle(rand, 0, streetZ(42));
    if (!v) continue;
    types.add(v.type);
    assert.equal(v.len, ecosystemVehicle(v.type).len);
    assert.ok(v.cruise > 0);
  }
  assert.ok(types.size > 8, `variety: ${[...types].join(',')}`);
  assert.ok(types.has('taxi-yellow'));
});

test('Paris traffic + parked rows are ecosystem types', () => {
  assert.equal(VEHICLE_TYPES.length, 27);
  const traffic = createParisTraffic(3);
  let vehicles = [];
  for (let i = 0; i < 600; i++)
    vehicles = updateParisTraffic(traffic, 0.1, i * 0.1, { x: 0, z: -40 });
  assert.ok(vehicles.length > 10);
  for (const v of vehicles) {
    assert.ok(ECOSYSTEM_VEHICLES.some((s) => s.id === v.type), v.type);
    assert.equal(v.len, ecosystemVehicle(v.type).len);
  }
  const items = parisStreetChunk(0, 0);
  const parked = items.filter((b) => b.kind === 'parked-car');
  assert.ok(parked.length > 0, 'parked rows exist');
  for (const b of parked) {
    const spec = ecosystemVehicle(b.type);
    assert.equal(b.d, spec.len);
    assert.equal(b.w, spec.w);
  }
});
