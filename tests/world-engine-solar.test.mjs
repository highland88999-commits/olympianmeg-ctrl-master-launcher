// World Engine -> Solar System integration (Merlin Dec 19, 2026).
// Pins Merlin's three Add to Solar System states and placement
// persistence on the planet record.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addToSolarState, placeCreation, removePlacement,
  placementForCreation, allPlacements, placementWalkPath,
  applyPendingPlacement, normalizeCreation,
} from '../lib/solar/world-placements.js';
import { WORLD_ENGINE_WRAPS } from '../lib/world-engine/wraps.js';

function system(id, planets = 2) {
  return {
    id,
    coordinates: { x: 2000, y: 0, z: 0 },
    stars: [{ type: 'yellow' }],
    planets: Array.from({ length: planets }, (_, i) => ({
      id: `planet-${i + 1}`, kind: 'terran', archetypeId: 'terran',
    })),
  };
}
const creation = { id: 'asset-1', kind: 'world', name: 'Amber Lagoon', seed: 'Amber-Lagoon-742' };

test('state none: no solar system yet', () => {
  assert.equal(addToSolarState([]).state, 'none');
  assert.equal(addToSolarState(null).state, 'none');
  assert.equal(addToSolarState({ systems: [] }).state, 'none');
});

test('state one: exactly one system is the target', () => {
  const only = system('sys-a');
  const result = addToSolarState([only]);
  assert.equal(result.state, 'one');
  assert.equal(result.system.id, 'sys-a');
});

test('state many: dropdown of their systems', () => {
  const result = addToSolarState([system('sys-a'), system('sys-b')]);
  assert.equal(result.state, 'many');
  assert.deepEqual(result.systems.map((s) => s.id), ['sys-a', 'sys-b']);
});

test('place on first free planet, persisted on the planet record', () => {
  const result = placeCreation([system('sys-a')], {
    systemId: 'sys-a', creation, nowMs: 123,
  });
  assert.equal(result.planetId, 'planet-1');
  const placed = result.systems[0].planets[0].worldEngine;
  assert.equal(placed.creationId, 'asset-1');
  assert.equal(placed.name, 'Amber Lagoon');
  assert.equal(placed.seed, 'Amber-Lagoon-742');
  assert.equal(placed.placedAtMs, 123);
  // Survives the JSON round-trip device + account sync use.
  const roundTrip = JSON.parse(JSON.stringify(result.systems));
  assert.equal(placementForCreation(roundTrip, 'asset-1').planetId, 'planet-1');
});

test('planet slot picker places on the chosen planet', () => {
  const result = placeCreation([system('sys-a', 3)], {
    systemId: 'sys-a', planetId: 'planet-3', creation,
  });
  assert.equal(result.planetId, 'planet-3');
});

test('placing again moves it — a creation lives in one place', () => {
  const first = placeCreation([system('sys-a'), system('sys-b')], {
    systemId: 'sys-a', creation,
  });
  const moved = placeCreation(first.systems, {
    systemId: 'sys-b', planetId: 'planet-2', creation,
  });
  assert.equal(allPlacements(moved.systems).length, 1);
  assert.equal(placementForCreation(moved.systems, 'asset-1').systemId, 'sys-b');
  assert.equal(moved.systems[0].planets[0].worldEngine, undefined);
});

test('full system with no slot picked is an honest error', () => {
  const one = placeCreation([system('sys-a', 1)], { systemId: 'sys-a', creation });
  const second = placeCreation(one.systems, {
    systemId: 'sys-a',
    creation: { id: 'asset-2', kind: 'object', name: 'Statue' },
  });
  assert.equal(second.error, 'no-free-planet');
});

test('remove clears the planet, creation untouched', () => {
  const placed = placeCreation([system('sys-a')], { systemId: 'sys-a', creation });
  const removed = removePlacement(placed.systems, 'asset-1');
  assert.equal(removed.removed, true);
  assert.equal(placementForCreation(removed.systems, 'asset-1'), null);
});

test('pending creation lands when the first system exists', () => {
  const pending = normalizeCreation(creation);
  assert.equal(applyPendingPlacement([], pending).error, 'none');
  const applied = applyPendingPlacement([system('sys-a')], pending, 99);
  assert.equal(applied.systemId, 'sys-a');
  assert.equal(applied.placement.placedAtMs, 99);
});

test('walk path carries the seed into the engine', () => {
  assert.equal(
    placementWalkPath({ creationId: 'asset-1', seed: 'Amber-Lagoon-742' }),
    '/world-engine/engine?seed=Amber-Lagoon-742&creation=asset-1',
  );
});

test('input systems are never mutated', () => {
  const before = [system('sys-a')];
  placeCreation(before, { systemId: 'sys-a', creation });
  assert.equal(before[0].planets[0].worldEngine, undefined);
});

test('wrap package: 18 surfaces, unique planned paths', () => {
  assert.equal(WORLD_ENGINE_WRAPS.length, 18);
  const paths = new Set(WORLD_ENGINE_WRAPS.map((w) => w.planned_path));
  assert.equal(paths.size, 18);
  for (const w of WORLD_ENGINE_WRAPS) {
    assert.match(w.planned_path, /^public\/textures\/world-engine\/.+\.jpg$/);
    assert.ok(w.prompt.endsWith('no text'));
  }
});

test('button implements all three states in words', () => {
  const src = readFileSync(
    new URL('../components/world-engine/AddToSolarSystemButton.jsx', import.meta.url),
    'utf8',
  );
  assert.match(src, /Add to Solar System/);
  assert.match(src, /\/solar-suite\?create=star/);
  assert.match(src, /Which solar system\?/);
  assert.match(src, /Which planet\?/);
  assert.match(src, /savePendingPlacement/);
  assert.doesNotMatch(src, />Add to Hub</);
});
