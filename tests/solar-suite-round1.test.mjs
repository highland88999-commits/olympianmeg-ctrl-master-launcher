// tests/solar-suite-round1.test.mjs
// SOLAR SUITE Round 1 (Merlin approved Dec 12, 2026): 9 archetypes,
// rings 1–5, free-3 pricing, from-scratch unlimited, starter spec,
// warp free-space search, birth with picks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANET_ARCHETYPES, archetypeById, clampRingCount, clampPlanetRadius,
  distributePlanets, planetPickPricing, starterSystemSpec,
  RING_RADII, DEFAULT_RING_COUNT, MAX_RINGS,
} from '../lib/solar/planets.js';
import {
  createSystem, findFreeSpace, systemBoundaryRadius,
  isInsideSystemBoundary, planetFromPick, HUB_BOUNDARY_RADIUS,
} from '../lib/solar/systems.js';

const OUT = { x: 2000, y: 0, z: 0 };

test('nine archetypes, unique ids, old gas kind maps across', () => {
  assert.equal(PLANET_ARCHETYPES.length, 9);
  assert.equal(new Set(PLANET_ARCHETYPES.map((a) => a.id)).size, 9);
  for (const id of ['terran', 'ocean', 'desert', 'ice', 'jungle', 'rocky', 'gas-giant', 'ringed', 'volcanic']) {
    assert.ok(archetypeById(id), id);
  }
  assert.equal(archetypeById('gas').id, 'gas-giant');
  assert.equal(archetypeById('nope'), null);
});

test('ring count clamps 1–5, default 3', () => {
  assert.equal(clampRingCount(1), 1);
  assert.equal(clampRingCount(5), 5);
  assert.equal(clampRingCount(9), MAX_RINGS);
  assert.equal(clampRingCount(0), 1);
  assert.equal(clampRingCount(undefined), DEFAULT_RING_COUNT);
  assert.equal(DEFAULT_RING_COUNT, 3);
});

test('planet size slider range 7–20', () => {
  assert.equal(clampPlanetRadius(3), 7);
  assert.equal(clampPlanetRadius(99), 20);
  assert.equal(clampPlanetRadius(12), 12);
  assert.equal(clampPlanetRadius('x', 9), 9);
});

test('distribution: one per ring inside-out, extras share outer', () => {
  const mk = (n) => Array.from({ length: n }, (_, i) => ({ kind: 'rocky', color: '#000', radius: 8, id: `p${i}` }));
  const three = distributePlanets(mk(3), 3);
  assert.deepEqual(three.map((p) => p.ring), [0, 1, 2]);
  assert.deepEqual(three.map((p) => p.distance), [RING_RADII[0], RING_RADII[1], RING_RADII[2]]);
  const one = distributePlanets(mk(3), 1);
  assert.deepEqual(one.map((p) => p.ring), [0, 0, 0]);
  const angles = one.map((p) => p.angle).sort((a, b) => a - b);
  assert.ok(Math.abs((angles[1] - angles[0]) - (Math.PI * 2) / 3) < 1e-9);
  const five = distributePlanets(mk(6), 5);
  assert.deepEqual(five.map((p) => p.ring), [0, 1, 2, 3, 4, 4]);
  const sparse = distributePlanets(mk(1), 5);
  assert.equal(sparse[0].ring, 0);
});

test('pricing: first 3 pre-built free, $5 each after, scratch never counts', () => {
  const pre = (n) => Array.from({ length: n }, () => ({ source: 'prebuilt' }));
  const scratch = (n) => Array.from({ length: n }, () => ({ source: 'scratch' }));
  assert.deepEqual(planetPickPricing(pre(3)), { prebuilt: 3, scratch: 0, free: 3, paid: 0, priceDueUsd: 0 });
  assert.deepEqual(planetPickPricing(pre(5)), { prebuilt: 5, scratch: 0, free: 3, paid: 2, priceDueUsd: 10 });
  assert.deepEqual(planetPickPricing([...pre(2), ...scratch(9)]), { prebuilt: 2, scratch: 9, free: 2, paid: 0, priceDueUsd: 0 });
  assert.deepEqual(planetPickPricing(scratch(4)), { prebuilt: 0, scratch: 4, free: 0, paid: 0, priceDueUsd: 0 });
});

test('starter spec: yellow, 3 rings, Terran+Ocean+Desert, all free', () => {
  const spec = starterSystemSpec();
  assert.equal(spec.starType, 'yellow');
  assert.equal(spec.ringCount, 3);
  assert.deepEqual(spec.planets.map((p) => p.archetypeId), ['terran', 'ocean', 'desert']);
  const { system, heliumCost } = createSystem({ position: OUT, ...spec });
  assert.equal(heliumCost, 100);
  assert.equal(system.ringCount, 3);
  assert.equal(system.planets.length, 3);
  assert.equal(system.pricing.priceDueUsd, 0);
});

test('birth with picks: rings, sizes, scratch atmosphere recorded', () => {
  const { system } = createSystem({
    position: OUT, starType: 'red-dwarf', baseInterior: 'observatory', ringCount: 2,
    planets: [
      { archetypeId: 'volcanic', radius: 99 },
      { archetypeId: 'ocean', source: 'scratch', radius: 8, terrain: 'ocean', atmosphere: { color: '#123456', thickness: 'thick' } },
      { archetypeId: 'ringed' },
    ],
  });
  assert.equal(system.ringCount, 2);
  assert.deepEqual(system.planets.map((p) => p.ring), [0, 1, 1]);
  assert.equal(system.planets[0].radius, 20);
  assert.equal(system.planets[1].source, 'scratch');
  assert.deepEqual(system.planets[1].atmosphere, { color: '#123456', thickness: 'thick' });
  assert.equal(system.pricing.prebuilt, 2);
});

test('birth errors: no planets, unknown archetype, inside hub', () => {
  assert.equal(createSystem({ position: OUT, starType: 'yellow', baseInterior: 'observatory', planets: [] }).error, 'no-planets');
  assert.equal(createSystem({ position: OUT, starType: 'yellow', baseInterior: 'observatory', planets: [{ archetypeId: 'nope' }] }).error, 'unknown-archetype');
  assert.equal(createSystem({ position: { x: 10, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'observatory' }).error, 'inside-boundary');
});

test('birth inside another system is refused with host id', () => {
  const { system } = createSystem({ position: OUT, ...starterSystemSpec() });
  const again = createSystem({
    position: { x: 2100, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'observatory',
    systems: { v: 1, systems: [system] },
  });
  assert.equal(again.error, 'inside-system');
  assert.equal(again.hostSystemId, system.id);
  assert.ok(isInsideSystemBoundary({ x: 2100, y: 0, z: 0 }, system));
});

test('boundary radius covers outermost ring + clearance', () => {
  const { system } = createSystem({ position: OUT, ...starterSystemSpec(), ringCount: 5 });
  assert.equal(systemBoundaryRadius(system), RING_RADII[4] + 200);
});

test('findFreeSpace: out of hub, out of other systems, already-free stays', () => {
  const hub = findFreeSpace({ x: 10, y: 0, z: 0 }, []);
  assert.ok(Math.hypot(hub.x, hub.y, hub.z) > HUB_BOUNDARY_RADIUS);
  const { system } = createSystem({ position: OUT, ...starterSystemSpec() });
  const free = findFreeSpace({ x: 2050, y: 0, z: 0 }, [system]);
  assert.ok(!isInsideSystemBoundary(free, system));
  assert.ok(Math.hypot(free.x, free.y, free.z) > HUB_BOUNDARY_RADIUS);
  assert.deepEqual(findFreeSpace({ x: 9000, y: 0, z: 0 }, [system]), { x: 9000, y: 0, z: 0 });
  // centre of hub: direction fallback still escapes
  const centre = findFreeSpace({ x: 0, y: 0, z: 0 }, []);
  assert.ok(Math.hypot(centre.x, centre.y, centre.z) > HUB_BOUNDARY_RADIUS);
});

test('planetFromPick rejects junk, defaults atmosphere safely', () => {
  assert.equal(planetFromPick(null, 0), null);
  assert.equal(planetFromPick({ archetypeId: 'nope' }, 0), null);
  const p = planetFromPick({ archetypeId: 'ice', source: 'scratch', atmosphere: { thickness: 'wild' } }, 0);
  assert.equal(p.atmosphere.thickness, 'medium');
  assert.equal(p.radius, 7);
});

test('legacy birth without picks still seeds 3 planets on rings', () => {
  const { system } = createSystem({ position: OUT, starType: 'yellow', baseInterior: 'observatory' });
  assert.equal(system.planets.length, 3);
  assert.equal(system.ringCount, 3);
  assert.deepEqual(system.planets.map((p) => p.distance), [120, 240, 480]);
});
