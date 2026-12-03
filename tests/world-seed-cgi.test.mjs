// tests/world-seed-cgi.test.mjs
// World seed → CGI (Merlin, 2026-11-30 — "upgrade the world seed to use CGI"):
// the seed grows the terrain itself — the fbm noise field and the named
// surface features. Pins:
// - generateTerrainSeed is deterministic, seed-pure, and in range.
// - stampSeed / withSeed carry terrainNoise + surfaceFeatures;
//   fillDerivedFromSeed does NOT (no read-time re-roll of live worlds).
// - generateWorldParams pinned values are unchanged.
// - buildWorld: legacy params render the legacy terrain byte-identical;
//   stamped params render different terrain per seed, deterministically;
//   features render as named meshes sitting on the surface; invalid
//   entries are skipped, never crash the build.
//
// Run: node --test tests/world-seed-cgi.test.mjs   (from repo root)

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from 'three';

import {
  generateWorldParams, stampSeed, withSeed, fillDerivedFromSeed,
  DERIVED_KEYS,
} from '../lib/world-engine/world-seed.js';
import {
  generateTerrainSeed, terrainSeedFromParams,
  TERRAIN_NOISE_KEY, SURFACE_FEATURES_KEY,
  LANDFORM_KINDS, STRUCTURE_KINDS,
} from '../lib/world-engine/terrain-seed.js';
import { buildWorld } from '../lib/world-engine/world-builder.js';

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

// The legacy noise field, verbatim from lib/world-engine/world-builder.js.
const LEGACY_NOISE = {
  offsetX: 7.3, offsetY: 3.1, offsetZ: 5.7, freq: 2.2,
  weightLow: 0.6, weightMid: 0.28, weightHigh: 0.12,
  ridgeMix: 0.3, veinOffset: 40,
};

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

function featureMeshes(group) {
  const out = [];
  group.traverse((o) => {
    if (o.userData && o.userData.featureKind) out.push(o);
  });
  return out;
}

function featureGroup(group) {
  return group.children.find((c) => c.name === 'surface-features');
}

// An old world as it sits in generation_params: the seven derived
// fields, NO seed — the true legacy path. (Migration rule, Merlin Nov 30:
// a world that DOES carry a seed derives terrain + biomes from it at
// render time, so the legacy byte-identical pin only holds for unseeded
// worlds. See tests/world-seed-biomes.test.mjs for the seeded case.)
function legacyParams(seed) {
  return { ...generateWorldParams(seed) };
}

function stampedParams(seed) {
  return stampSeed(legacyParams(seed), seed);
}

describe('generateTerrainSeed — deterministic, seed-pure, in range', () => {
  test('same seed grows the same terrain; different seeds differ', () => {
    const a = generateTerrainSeed('Amber-Lagoon-742');
    const b = generateTerrainSeed('Amber-Lagoon-742');
    assert.deepEqual(a, b);
    const c = generateTerrainSeed('Cobalt-Tundra-101');
    assert.notDeepEqual(a, c);
    // At least one noise value differs across seed pairs (not just features).
    for (const [s1, s2] of [['Amber-Lagoon-742', 'Cobalt-Tundra-101'], ['Velvet-Falls-999', 'Jade-Vale-555'], ['a', 'b']]) {
      const n1 = generateTerrainSeed(s1).noise;
      const n2 = generateTerrainSeed(s2).noise;
      assert.ok(
        Object.keys(n1).some((k) => n1[k] !== n2[k]),
        `${s1} vs ${s2}: noise must differ`,
      );
    }
  });

  test('noise and features stay in range', () => {
    for (let i = 0; i < 20; i++) {
      const seed = `Range-Probe-${i}`;
      const { noise, features } = generateTerrainSeed(seed);
      for (const k of ['offsetX', 'offsetY', 'offsetZ', 'veinOffset']) {
        assert.ok(noise[k] >= 0 && noise[k] <= 100, `${k} ${noise[k]}`);
      }
      assert.ok(noise.freq >= 1.6 && noise.freq <= 2.8, `freq ${noise.freq}`);
      const wSum = noise.weightLow + noise.weightMid + noise.weightHigh;
      assert.ok(Math.abs(wSum - 1) < 0.02, `weights sum ${wSum}`);
      assert.ok(noise.ridgeMix >= 0.15 && noise.ridgeMix <= 0.45, `ridgeMix ${noise.ridgeMix}`);
      const land = features.filter((f) => f.class === 'landform');
      const struct = features.filter((f) => f.class === 'structure');
      assert.ok(land.length >= 2 && land.length <= 5, `landforms ${land.length}`);
      assert.ok(struct.length >= 0 && struct.length <= 3, `structures ${struct.length}`);
      assert.equal(new Set(land.map((f) => f.kind)).size, land.length, 'landform kinds distinct');
      assert.equal(new Set(struct.map((f) => f.kind)).size, struct.length, 'structure kinds distinct');
      for (const f of features) {
        const kinds = f.class === 'landform' ? LANDFORM_KINDS : STRUCTURE_KINDS;
        assert.ok(kinds.includes(f.kind), `kind ${f.kind}`);
        assert.ok(f.lat >= -65 && f.lat <= 65, `lat ${f.lat}`);
        assert.ok(f.lon >= -180 && f.lon <= 180, `lon ${f.lon}`);
        assert.ok(f.size > 0, `size ${f.size}`);
      }
    }
  });

  test('no Math.random in the terrain generator', () => {
    assert.ok(!read('lib/world-engine/terrain-seed.js').includes('Math.random'));
  });
});

describe('stamp / edit / read — terrain fields ride the write paths only', () => {
  test('stampSeed adds terrainNoise + surfaceFeatures, keeps carried ones', () => {
    const forged = { terrainType: 'desert', sunColor: '#123456' };
    const stamped = stampSeed(forged, 'Amber-Lagoon-742');
    assert.deepEqual(stamped[TERRAIN_NOISE_KEY], generateTerrainSeed('Amber-Lagoon-742').noise);
    assert.deepEqual(stamped[SURFACE_FEATURES_KEY], generateTerrainSeed('Amber-Lagoon-742').features);
    // A world that already carries terrain fields keeps them (no repaint).
    const mine = { [TERRAIN_NOISE_KEY]: { ...LEGACY_NOISE }, [SURFACE_FEATURES_KEY]: [] };
    const kept = stampSeed(mine, 'Amber-Lagoon-742');
    assert.deepEqual(kept[TERRAIN_NOISE_KEY], LEGACY_NOISE);
    assert.deepEqual(kept[SURFACE_FEATURES_KEY], []);
  });

  test('withSeed regenerates terrain fields when the seed changes', () => {
    const before = stampedParams('Amber-Lagoon-742');
    const after = withSeed(before, 'Cobalt-Tundra-101');
    assert.notDeepEqual(after[TERRAIN_NOISE_KEY], before[TERRAIN_NOISE_KEY]);
    assert.deepEqual(after[TERRAIN_NOISE_KEY], generateTerrainSeed('Cobalt-Tundra-101').noise);
    assert.equal(after.custom, undefined);
    const withCustom = withSeed({ ...before, custom: 'keep-me' }, 'Jade-Vale-555');
    assert.equal(withCustom.custom, 'keep-me');
  });

  test('fillDerivedFromSeed does NOT add terrain fields (no read-time re-roll)', () => {
    const params = { seed: 'Amber-Lagoon-742', terrainType: 'ocean' };
    const filled = fillDerivedFromSeed(params);
    assert.equal(TERRAIN_NOISE_KEY in filled, false);
    assert.equal(SURFACE_FEATURES_KEY in filled, false);
    assert.equal(filled.terrainType, 'ocean');
  });

  test('terrainSeedFromParams gates on explicit stamped fields', () => {
    assert.equal(terrainSeedFromParams(legacyParams('Amber-Lagoon-742')), null);
    assert.equal(terrainSeedFromParams({}), null);
    assert.equal(terrainSeedFromParams(null), null);
    const stamped = stampedParams('Amber-Lagoon-742');
    const got = terrainSeedFromParams(stamped);
    assert.ok(got && got.noise && Array.isArray(got.features));
    // A broken noise object gates closed, never half-applied.
    assert.equal(terrainSeedFromParams({ [TERRAIN_NOISE_KEY]: { offsetX: 1 } }), null);
  });
});

describe('generateWorldParams — the seven draws are untouched', () => {
  test('pinned values identical (stability pins from hub-planet-realms)', () => {
    assert.deepEqual(generateWorldParams('Amber-Lagoon-742'), {
      terrainType: 'alien', terrainRoughness: 0.46, sunColor: '#af5cc8',
      atmosphereDensity: 0.13, ambientLightIntensity: 0.42, weatherType: 'rain',
      lifeType: 'radiotroph',
    });
    assert.deepEqual(generateWorldParams('Cobalt-Tundra-101'), {
      terrainType: 'plains', terrainRoughness: 0.39, sunColor: '#79e9f3',
      atmosphereDensity: 0.96, ambientLightIntensity: 0.57, weatherType: 'clear',
      lifeType: 'fungal-network',
    });
    assert.deepEqual(generateWorldParams('Velvet-Falls-999'), {
      terrainType: 'desert', terrainRoughness: 0.32, sunColor: '#4c8cd9',
      atmosphereDensity: 0.4, ambientLightIntensity: 1.52, weatherType: 'clear',
      lifeType: 'photosynthetic-titan',
    });
    assert.deepEqual(Object.keys(generateWorldParams('Amber-Lagoon-742')).sort(), [...DERIVED_KEYS].sort());
  });
});

describe('buildWorld — seeded terrain, legacy worlds untouched', () => {
  test('legacy params render the legacy terrain byte-identical', () => {
    const legacy = legacyParams('Amber-Lagoon-742');
    const a = buildWorld(THREE, legacy);
    const b = buildWorld(THREE, legacy);
    assert.deepEqual(terrainPositions(a), terrainPositions(b), 'same legacy world, same terrain');
    // Explicit legacy noise == no noise fields at all.
    const explicitLegacy = {
      ...legacy,
      [TERRAIN_NOISE_KEY]: { ...LEGACY_NOISE },
      [SURFACE_FEATURES_KEY]: [],
    };
    const c = buildWorld(THREE, explicitLegacy);
    assert.deepEqual(terrainPositions(a), terrainPositions(c), 'legacy constants are the default');
    assert.deepEqual(terrainColors(a), terrainColors(c), 'legacy colors are the default');
    assert.equal(a.userData.featureCount, 0);
    assert.equal(featureGroup(a), undefined);
    assert.equal(featureMeshes(a).length, 0);
  });

  test('different seeds grow different terrain from the same base look', () => {
    const base = generateWorldParams('Amber-Lagoon-742');
    const tA = generateTerrainSeed('Amber-Lagoon-742');
    const tB = generateTerrainSeed('Cobalt-Tundra-101');
    const pA = { ...base, seed: 'Amber-Lagoon-742', [TERRAIN_NOISE_KEY]: tA.noise, [SURFACE_FEATURES_KEY]: tA.features };
    const pB = { ...base, seed: 'Amber-Lagoon-742', [TERRAIN_NOISE_KEY]: tB.noise, [SURFACE_FEATURES_KEY]: tB.features };
    const posA = terrainPositions(buildWorld(THREE, pA));
    const posB = terrainPositions(buildWorld(THREE, pB));
    assert.notDeepEqual(posA, posB, 'same base look, different seed terrain');
    // The difference is real, not one vertex: at least 10% of vertices move.
    let moved = 0;
    for (let i = 0; i < posA.length; i++) {
      if (Math.abs(posA[i] - posB[i]) > 1e-6) moved++;
    }
    assert.ok(moved / posA.length > 0.1, `only ${moved}/${posA.length} coords moved`);
  });

  test('same stamped seed renders the same terrain twice', () => {
    const p = stampedParams('Amber-Lagoon-742');
    const a = buildWorld(THREE, p);
    const b = buildWorld(THREE, p);
    assert.deepEqual(terrainPositions(a), terrainPositions(b));
    assert.deepEqual(terrainColors(a), terrainColors(b));
    assert.equal(a.userData.featureCount, b.userData.featureCount);
    assert.deepEqual(
      featureMeshes(a).map((m) => m.name).sort(),
      featureMeshes(b).map((m) => m.name).sort(),
    );
  });

  test('features render as named meshes sitting on the surface', () => {
    const p = stampedParams('Amber-Lagoon-742');
    const g = buildWorld(THREE, p);
    const fg = featureGroup(g);
    assert.ok(fg, 'surface-features group present');
    assert.ok(g.userData.featureCount >= 2, `featureCount ${g.userData.featureCount}`);
    const meshes = featureMeshes(g);
    assert.ok(meshes.length >= g.userData.featureCount, 'at least one mesh per feature');
    for (const m of meshes) {
      assert.match(m.name, /^feature:(crater-field|canyon|lake|dune-sea|mountain-range|ruin|outpost|monolith):\d+$/);
      const d = Math.sqrt(m.position.x ** 2 + m.position.y ** 2 + m.position.z ** 2);
      assert.ok(d >= 1.9 && d <= 2.9, `feature ${m.name} at radius ${d.toFixed(2)}`);
    }
  });

  test('terrainNoise without features changes terrain, adds no meshes', () => {
    const p = stampedParams('Cobalt-Tundra-101');
    const noFeatures = { ...p, [SURFACE_FEATURES_KEY]: [] };
    const g = buildWorld(THREE, noFeatures);
    assert.equal(g.userData.featureCount, 0);
    assert.equal(featureGroup(g), undefined);
    const legacy = legacyParams('Cobalt-Tundra-101');
    assert.notDeepEqual(terrainPositions(g), terrainPositions(buildWorld(THREE, legacy)));
  });

  test('invalid features are skipped, never crash the build', () => {
    const p = stampedParams('Velvet-Falls-999');
    const bad = {
      ...p,
      [SURFACE_FEATURES_KEY]: [
        { kind: 'nope', lat: 0, lon: 0, size: 0.3 },
        { kind: 'lake', lat: 999, lon: 0, size: 0.3 },
        { kind: 'lake', lat: 0, lon: 0, size: -1 },
        null,
        'lake',
        { kind: 'lake', lat: 10, lon: 20, size: 0.3 },
      ],
    };
    const g = buildWorld(THREE, bad);
    assert.equal(g.userData.featureCount, 1);
    assert.equal(featureMeshes(g).length, 1);
    assert.equal(featureMeshes(g)[0].userData.featureKind, 'lake');
  });
});
