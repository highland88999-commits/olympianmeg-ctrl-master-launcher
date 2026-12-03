// tests/world-seed-biomes.test.mjs
// World seed → CGI, C — the full biome engine (Merlin, 2026-11-30):
// the seed grows the climate itself — zones, rivers, weather — and
// Merlin's condition: each world should be different. Pins:
// - generateBiomeSeed is deterministic, seed-pure, and in range; zone
//   kinds are distinct inside a world AND across seeds (no two seeds
//   grow the same arrangement); kind palettes are fixed and far apart
//   (kinds read as distinct from each other, never samey).
// - stampSeed / withSeed carry the biomes field; fillDerivedFromSeed
//   does NOT (no read-time re-roll); fillSeededWorldFields DOES — from
//   the world's EXISTING seed, carried fields win, seed unchanged.
// - buildWorld: unseeded params render the legacy terrain with no
//   biomes; seeded params (stamped or not) render seeded biomes;
//   same stamped seed twice is identical; different seeds differ in
//   biome composition; invalid entries are skipped, never crash.
// - publicWorldFields: a stored user planet (seeded, no terrain/biome
//   fields) gains them from its existing seed, seed unchanged.
// - generatePlanetProfile: house planets carry the new seed — terrain +
//   biome fields derived from their canonical seed.
//
// Run: node --test tests/world-seed-biomes.test.mjs   (from repo root)

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from 'three';

import {
  generateWorldParams, stampSeed, withSeed, fillDerivedFromSeed,
  fillSeededWorldFields,
} from '../lib/world-engine/world-seed.js';
import {
  generateTerrainSeed, TERRAIN_NOISE_KEY, SURFACE_FEATURES_KEY,
} from '../lib/world-engine/terrain-seed.js';
import {
  generateBiomeSeed, biomeSeedFromParams,
  BIOME_KEY, BIOME_KINDS, BIOME_PALETTES,
} from '../lib/world-engine/biome-seed.js';
import { buildWorld } from '../lib/world-engine/world-builder.js';
import { publicWorldFields } from '../lib/communiverse.js';
import { generatePlanetProfile } from '../lib/planets/profiles.js';
import { planetSeedFor } from '../lib/planets/planet-seeds.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

// Minimal document stub so the Ω badge canvas + cloud canvas can build
// in Node (buildWorld only touches document for canvas textures).
function installDocumentStub() {
  if (typeof globalThis.document !== 'undefined') return;
  const gradient = () => ({ addColorStop() {} });
  const ctx2d = {
    clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
    createRadialGradient: gradient, createLinearGradient: gradient,
    fillText() {},
  };
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }),
  };
}
installDocumentStub();

function terrainMesh(group) {
  const m = group.children.find(
    (c) => c.geometry && c.geometry.attributes && c.geometry.attributes.position
      && c.material && c.material.vertexColors === true,
  );
  assert.ok(m, 'terrain mesh present');
  return m;
}

function terrainPositions(group) {
  return Array.from(terrainMesh(group).geometry.attributes.position.array);
}

function terrainColors(group) {
  return Array.from(terrainMesh(group).geometry.attributes.color.array);
}

function biomeGroup(group) {
  return group.children.find((c) => c.name === 'biomes');
}

function biomeMeshes(group) {
  const out = [];
  group.traverse((o) => {
    if (o.userData && (o.userData.biomeKind || o.userData.river !== undefined || o.userData.storm !== undefined)) out.push(o);
  });
  return out;
}

// An old user world as it sits stored: the seven derived fields + its
// seed, no terrain fields, no biome field.
function storedParams(seed) {
  return { ...generateWorldParams(seed), seed };
}

function stampedParams(seed) {
  return stampSeed(storedParams(seed), seed);
}

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorDistance(a, b) {
  const [r1, g1, b1] = hexRgb(a);
  const [r2, g2, b2] = hexRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

describe('generateBiomeSeed — deterministic, seed-pure, in range', () => {
  test('same seed grows the same biomes; different seeds differ', () => {
    const a = generateBiomeSeed('Amber-Lagoon-742');
    const b = generateBiomeSeed('Amber-Lagoon-742');
    assert.deepEqual(a, b);
    const c = generateBiomeSeed('Cobalt-Tundra-101');
    assert.notDeepEqual(a, c);
  });

  test('zones, rivers, weather stay in range', () => {
    for (let i = 0; i < 20; i++) {
      const seed = `Biome-Probe-${i}`;
      const { zones, rivers, weather } = generateBiomeSeed(seed);
      assert.ok(zones.length >= 3 && zones.length <= 5, `zones ${zones.length}`);
      assert.equal(new Set(zones.map((z) => z.kind)).size, zones.length, 'zone kinds distinct in one world');
      assert.ok(rivers.length >= 0 && rivers.length <= 3, `rivers ${rivers.length}`);
      assert.ok(['clear', 'rain', 'snow', 'fog', 'storm', 'ash'].includes(weather.type), `weather ${weather.type}`);
      assert.ok(weather.precipitation >= 0 && weather.precipitation <= 1, `precip ${weather.precipitation}`);
      assert.ok(weather.wind >= 0 && weather.wind <= 100, `wind ${weather.wind}`);
      assert.ok(weather.stormCells.length >= 0 && weather.stormCells.length <= 2, `storms ${weather.stormCells.length}`);
      for (const z of zones) {
        assert.ok(BIOME_KINDS.includes(z.kind), `kind ${z.kind}`);
        assert.ok(z.lat >= -65 && z.lat <= 65, `lat ${z.lat}`);
        assert.ok(z.lon >= -180 && z.lon <= 180, `lon ${z.lon}`);
        assert.ok(z.radiusDeg >= 25 && z.radiusDeg <= 60, `radius ${z.radiusDeg}`);
        assert.ok(z.density >= 0.3 && z.density <= 1, `density ${z.density}`);
      }
      for (const r of rivers) {
        assert.ok(r.length > 0.3 && r.length <= 0.9, `river length ${r.length}`);
        assert.ok(r.width >= 0.02 && r.width <= 0.05, `river width ${r.width}`);
      }
    }
  });

  test('no Math.random in the biome generator', () => {
    assert.ok(!read('lib/world-engine/biome-seed.js').includes('Math.random'));
  });
});

describe('DISTINCTNESS — each world should be different (Merlin, Nov 30)', () => {
  test('kind palettes are fixed and far apart — kinds read as distinct', () => {
    for (let i = 0; i < BIOME_KINDS.length; i++) {
      for (let j = i + 1; j < BIOME_KINDS.length; j++) {
        const a = BIOME_PALETTES[BIOME_KINDS[i]];
        const b = BIOME_PALETTES[BIOME_KINDS[j]];
        const d = colorDistance(a.ground, b.ground);
        assert.ok(d > 60, `${BIOME_KINDS[i]} vs ${BIOME_KINDS[j]} ground distance ${d.toFixed(1)}`);
      }
    }
  });

  test('across 20 seeds the zone arrangements are never the same twice', () => {
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      const seed = `Distinct-Probe-${i}`;
      const { zones } = generateBiomeSeed(seed);
      // Arrangement = sorted kinds + rounded centers + rounded sizes.
      const key = zones
        .map((z) => `${z.kind}@${Math.round(z.lat / 5)}:${Math.round(z.lon / 5)}:${Math.round(z.radiusDeg / 5)}`)
        .sort().join('|');
      seen.add(key);
    }
    assert.equal(seen.size, 20, 'every seed grows a distinct arrangement');
  });

  test('kind-sets spread across seeds — no single arrangement dominates', () => {
    const sets = new Set();
    for (let i = 0; i < 20; i++) {
      const { zones } = generateBiomeSeed(`Spread-Probe-${i}`);
      sets.add(zones.map((z) => z.kind).sort().join('+'));
    }
    assert.ok(sets.size >= 8, `only ${sets.size} distinct kind-sets across 20 seeds`);
  });

  test('five seed pairs all differ in biome composition', () => {
    const pairs = [
      ['Amber-Lagoon-742', 'Cobalt-Tundra-101'],
      ['Velvet-Falls-999', 'Jade-Vale-555'],
      ['Rust-Vale-317', 'Amber-Summit-880'],
      ['Cobalt-Abyss-509', 'Opal-Grove-273'],
      ['a', 'b'],
    ];
    for (const [s1, s2] of pairs) {
      const b1 = generateBiomeSeed(s1);
      const b2 = generateBiomeSeed(s2);
      const kinds1 = b1.zones.map((z) => z.kind).sort().join('+');
      const kinds2 = b2.zones.map((z) => z.kind).sort().join('+');
      const centers1 = b1.zones.map((z) => `${Math.round(z.lat)}:${Math.round(z.lon)}`).sort().join('|');
      const centers2 = b2.zones.map((z) => `${Math.round(z.lat)}:${Math.round(z.lon)}`).sort().join('|');
      assert.ok(kinds1 !== kinds2 || centers1 !== centers2, `${s1} vs ${s2}: same kinds AND same centers`);
    }
  });
});

describe('stamp / edit / read — biome fields ride the write + migration paths', () => {
  test('stampSeed adds biomes, keeps carried ones', () => {
    const forged = { terrainType: 'desert', sunColor: '#123456' };
    const stamped = stampSeed(forged, 'Amber-Lagoon-742');
    assert.deepEqual(stamped[BIOME_KEY], generateBiomeSeed('Amber-Lagoon-742'));
    assert.deepEqual(stamped[TERRAIN_NOISE_KEY], generateTerrainSeed('Amber-Lagoon-742').noise);
    const mine = { [BIOME_KEY]: { zones: [], rivers: [], weather: { type: 'clear', precipitation: 0, wind: 0, stormCells: [] } } };
    const kept = stampSeed(mine, 'Amber-Lagoon-742');
    assert.deepEqual(kept[BIOME_KEY], mine[BIOME_KEY]);
  });

  test('withSeed regenerates biomes when the seed changes', () => {
    const before = stampedParams('Amber-Lagoon-742');
    const after = withSeed(before, 'Cobalt-Tundra-101');
    assert.notDeepEqual(after[BIOME_KEY], before[BIOME_KEY]);
    assert.deepEqual(after[BIOME_KEY], generateBiomeSeed('Cobalt-Tundra-101'));
  });

  test('fillDerivedFromSeed does NOT add biomes (no read-time re-roll)', () => {
    const params = { seed: 'Amber-Lagoon-742', terrainType: 'ocean' };
    const filled = fillDerivedFromSeed(params);
    assert.equal(BIOME_KEY in filled, false);
    assert.equal(TERRAIN_NOISE_KEY in filled, false);
  });

  test('fillSeededWorldFields derives biomes + terrain from the EXISTING seed', () => {
    const stored = storedParams('Amber-Lagoon-742');
    const filled = fillSeededWorldFields(stored);
    assert.equal(filled.seed, 'Amber-Lagoon-742', 'seed unchanged');
    assert.deepEqual(filled[BIOME_KEY], generateBiomeSeed('Amber-Lagoon-742'));
    assert.deepEqual(filled[TERRAIN_NOISE_KEY], generateTerrainSeed('Amber-Lagoon-742').noise);
    assert.deepEqual(filled[SURFACE_FEATURES_KEY], generateTerrainSeed('Amber-Lagoon-742').features);
    // Carried fields win over derived ones.
    const custom = { ...stored, [BIOME_KEY]: { zones: [], rivers: [], weather: { type: 'clear', precipitation: 0, wind: 0, stormCells: [] } } };
    assert.deepEqual(fillSeededWorldFields(custom)[BIOME_KEY], custom[BIOME_KEY]);
    // No seed, no derivation.
    assert.deepEqual(fillSeededWorldFields({ terrainType: 'ocean' }), { terrainType: 'ocean' });
    assert.equal(fillSeededWorldFields(null), null);
  });

  test('biomeSeedFromParams gates on explicit stamped biomes', () => {
    assert.equal(biomeSeedFromParams(storedParams('Amber-Lagoon-742')), null);
    assert.equal(biomeSeedFromParams({}), null);
    assert.equal(biomeSeedFromParams(null), null);
    const stamped = stampedParams('Amber-Lagoon-742');
    const got = biomeSeedFromParams(stamped);
    assert.ok(got && Array.isArray(got.zones) && Array.isArray(got.rivers) && got.weather);
    assert.equal(biomeSeedFromParams({ [BIOME_KEY]: { zones: 'nope' } }), null);
  });
});

describe('buildWorld — seeded biomes, unseeded worlds untouched', () => {
  test('unseeded params render the legacy terrain with no biomes and no features', () => {
    const unseeded = { ...generateWorldParams('Amber-Lagoon-742') };
    const a = buildWorld(THREE, unseeded);
    const b = buildWorld(THREE, unseeded);
    assert.deepEqual(terrainPositions(a), terrainPositions(b), 'same unseeded world, same terrain');
    assert.deepEqual(terrainColors(a), terrainColors(b));
    assert.equal(a.userData.featureCount, 0);
    assert.equal(a.userData.biomeCount, 0);
    assert.equal(a.userData.riverCount, 0);
    assert.equal(a.userData.stormCount, 0);
    assert.equal(biomeGroup(a), undefined);
    assert.equal(biomeMeshes(a).length, 0);
  });

  test('a seeded world without stamped fields derives terrain + biomes from its seed', () => {
    const stored = storedParams('Amber-Lagoon-742');
    const g = buildWorld(THREE, stored);
    assert.ok(g.userData.featureCount >= 2, `featureCount ${g.userData.featureCount}`);
    assert.ok(g.userData.biomeCount >= 3, `biomeCount ${g.userData.biomeCount}`);
    assert.ok(biomeGroup(g), 'biomes group present');
    assert.ok(biomeMeshes(g).length >= g.userData.biomeCount, 'at least one mesh per zone');
    // And it renders exactly like the stamped version of the same seed.
    const stamped = buildWorld(THREE, stampedParams('Amber-Lagoon-742'));
    assert.deepEqual(terrainPositions(g), terrainPositions(stamped));
    assert.deepEqual(terrainColors(g), terrainColors(stamped));
    assert.deepEqual(g.userData.biomeKinds, stamped.userData.biomeKinds);
  });

  test('same stamped seed renders the same biomes twice', () => {
    const p = stampedParams('Amber-Lagoon-742');
    const a = buildWorld(THREE, p);
    const b = buildWorld(THREE, p);
    assert.deepEqual(terrainPositions(a), terrainPositions(b));
    assert.deepEqual(terrainColors(a), terrainColors(b));
    assert.deepEqual(a.userData.biomeKinds, b.userData.biomeKinds);
    assert.equal(a.userData.riverCount, b.userData.riverCount);
    assert.equal(a.userData.stormCount, b.userData.stormCount);
    assert.equal(a.userData.weatherType, b.userData.weatherType);
    assert.deepEqual(
      biomeMeshes(a).map((m) => m.name).sort(),
      biomeMeshes(b).map((m) => m.name).sort(),
    );
  });

  test('different seeds grow different biome compositions', () => {
    const a = buildWorld(THREE, stampedParams('Amber-Lagoon-742'));
    const b = buildWorld(THREE, stampedParams('Cobalt-Tundra-101'));
    assert.notDeepEqual(terrainColors(a), terrainColors(b), 'biome tints differ');
    const kindsA = a.userData.biomeKinds.slice().sort().join('+');
    const kindsB = b.userData.biomeKinds.slice().sort().join('+');
    const meshesA = biomeMeshes(a).map((m) => m.name).sort().join('|');
    const meshesB = biomeMeshes(b).map((m) => m.name).sort().join('|');
    assert.ok(kindsA !== kindsB || meshesA !== meshesB, 'same kinds AND same meshes');
  });

  test('biome meshes are named and sit on the surface', () => {
    const g = buildWorld(THREE, stampedParams('Amber-Lagoon-742'));
    const meshes = biomeMeshes(g);
    assert.ok(meshes.length > 0, 'biome meshes present');
    for (const m of meshes) {
      assert.match(m.name, /^(biome:(verdant|arid|frozen|volcanic|fungal|abyssal):\d+|river:\d+|storm:\d+)$/);
      if (m.name.startsWith('river:')) {
        // A river tube carries its shape in geometry, not position:
        // every vertex of the tube must hug the planet's surface.
        const pos = m.geometry.attributes.position;
        assert.ok(pos.count > 0, `river ${m.name} has vertices`);
        for (let vi = 0; vi < pos.count; vi++) {
          const d = Math.sqrt(pos.getX(vi) ** 2 + pos.getY(vi) ** 2 + pos.getZ(vi) ** 2);
          assert.ok(d >= 1.9 && d <= 3.1, `river ${m.name} vertex at radius ${d.toFixed(2)}`);
        }
      } else {
        const d = Math.sqrt(m.position.x ** 2 + m.position.y ** 2 + m.position.z ** 2);
        assert.ok(d >= 1.9 && d <= 3.1, `biome mesh ${m.name} at radius ${d.toFixed(2)}`);
      }
    }
    const rivers = meshes.filter((m) => m.userData.river !== undefined);
    assert.equal(rivers.length, g.userData.riverCount);
    const storms = meshes.filter((m) => m.userData.storm !== undefined);
    assert.equal(storms.length, g.userData.stormCount);
  });

  test('invalid biome entries are skipped, never crash the build', () => {
    const p = stampedParams('Velvet-Falls-999');
    const bad = {
      ...p,
      [BIOME_KEY]: {
        zones: [
          { kind: 'nope', lat: 0, lon: 0, radiusDeg: 30, density: 0.5 },
          { kind: 'verdant', lat: 999, lon: 0, radiusDeg: 30, density: 0.5 },
          { kind: 'verdant', lat: 10, lon: 20, radiusDeg: 30, density: 0.8 },
        ],
        rivers: [
          { lat: 0, lon: 0, heading: 0, length: -1, width: 0.03 },
          { lat: 0, lon: 0, heading: 90, length: 0.5, width: 0.03 },
        ],
        weather: { type: 'storm', precipitation: 0.8, wind: 60, stormCells: [{ lat: 0, lon: 0, radiusDeg: 20, intensity: 0.8 }] },
      },
    };
    const g = buildWorld(THREE, bad);
    assert.equal(g.userData.biomeCount, 1);
    assert.equal(g.userData.riverCount, 1);
    assert.equal(g.userData.stormCount, 1);
    assert.equal(g.userData.weatherType, 'storm');
  });
});

describe('publicWorldFields — stored user planets gain the new seed at read', () => {
  test('seeded stored params gain terrain + biome fields, seed unchanged', () => {
    const asset = {
      id: 'w1', user_id: 'u1', display_name: 'Test World',
      generation_params: storedParams('Amber-Lagoon-742'),
      prompt: 'test', created_at: '2026-11-30T00:00:00Z',
    };
    const pub = publicWorldFields(asset);
    assert.equal(pub.seed, 'Amber-Lagoon-742');
    assert.deepEqual(pub.generation_params[BIOME_KEY], generateBiomeSeed('Amber-Lagoon-742'));
    assert.deepEqual(pub.generation_params[TERRAIN_NOISE_KEY], generateTerrainSeed('Amber-Lagoon-742').noise);
    // The stored row itself is untouched (publicWorldFields returns a view).
    assert.equal(BIOME_KEY in asset.generation_params, false);
  });

  test('unseeded stored params pass through untouched', () => {
    const asset = {
      id: 'w2', user_id: 'u1', display_name: 'Old World',
      generation_params: { ...generateWorldParams('Amber-Lagoon-742') },
      prompt: null, created_at: null,
    };
    const pub = publicWorldFields(asset);
    assert.equal(BIOME_KEY in pub.generation_params, false);
    assert.equal(TERRAIN_NOISE_KEY in pub.generation_params, false);
  });
});

describe('generatePlanetProfile — house planets carry the new seed', () => {
  test('Mars 1 carries terrain + biome fields from its canonical seed', () => {
    const entry = planetSeedFor('mars');
    assert.equal(entry.seed, 'Rust-Vale-317');
    const profile = generatePlanetProfile(entry, { key: 'mars' });
    assert.equal(profile.seed, 'Rust-Vale-317', 'seed unchanged');
    assert.deepEqual(profile.terrainSeed, generateTerrainSeed('Rust-Vale-317'));
    assert.deepEqual(profile.biomeSeed, generateBiomeSeed('Rust-Vale-317'));
    assert.ok(profile.biomeSeed.zones.length >= 3, 'Mars grows zones');
  });

  test('Jupiter 1 + Neptune 1 differ from Mars 1, deterministically', () => {
    const mars = generatePlanetProfile(planetSeedFor('mars'), { key: 'mars' });
    const jupiter = generatePlanetProfile(planetSeedFor('jupiter'), { key: 'jupiter' });
    const neptune = generatePlanetProfile(planetSeedFor('neptune'), { key: 'neptune' });
    assert.equal(jupiter.seed, 'Amber-Summit-880');
    assert.equal(neptune.seed, 'Cobalt-Abyss-509');
    assert.notDeepEqual(jupiter.biomeSeed, mars.biomeSeed);
    assert.notDeepEqual(neptune.biomeSeed, mars.biomeSeed);
    assert.notDeepEqual(jupiter.terrainSeed, mars.terrainSeed);
    const mars2 = generatePlanetProfile(planetSeedFor('mars'), { key: 'mars' });
    assert.deepEqual(mars2.biomeSeed, mars.biomeSeed);
    assert.deepEqual(mars2.terrainSeed, mars.terrainSeed);
  });

  test('a house planet renders through the world engine from its seed', () => {
    const profile = generatePlanetProfile(planetSeedFor('mars'), { key: 'mars' });
    const g = buildWorld(THREE, profile);
    assert.ok(g.userData.biomeCount >= 3, `Mars biomeCount ${g.userData.biomeCount}`);
    assert.ok(g.userData.featureCount >= 2, `Mars featureCount ${g.userData.featureCount}`);
    const jupiter = buildWorld(THREE, generatePlanetProfile(planetSeedFor('jupiter'), { key: 'jupiter' }));
    assert.notDeepEqual(terrainColors(g), terrainColors(jupiter), 'Mars vs Jupiter colors differ');
    assert.notDeepEqual(g.userData.biomeKinds.slice().sort(), jupiter.userData.biomeKinds.slice().sort());
  });
});
