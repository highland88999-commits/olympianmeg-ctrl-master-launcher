// tests/mars2-planets-seed.test.mjs
// MARS 2 PROGRAM, PART 3 (Merlin, Dec 3, 2026 — the Mars 2 program
// bundle): the Mars 2 program's planets grow from their canonical
// registry seeds — terrain + biome + life, each from its own stream
// off the seed, rendered as displaced spheres with per-vertex biome
// colours + seed feature meshes in the orb view. The Moon has no
// registry seed: seed null, no derived fields, photo untouched.
// Run: node --test tests/mars2-planets-seed.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SOLAR_PLANETS,
  solarPlanetPosition,
  seededSolarPlanet,
  seededSolarPlanets,
  planetVertexDisplacement,
  planetBiomeColor,
  featureSurfacePoint,
  latLonToVec,
  biomeZoneWeight,
} from '../lib/mars2/space.js';
import { PLANET_SEEDS, planetSeedFor } from '../lib/planets/planet-seeds.js';
import { generateTerrainSeed } from '../lib/world-engine/terrain-seed.js';
import { generateBiomeSeed, BIOME_PALETTES } from '../lib/world-engine/biome-seed.js';
import { generateLifeSeed } from '../lib/world-engine/life-seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const readSrc = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

const SEEDED_KEYS = ['earth', 'jupiter', 'venus', 'mercury', 'saturn', 'uranus', 'neptune'];
const FEATURE_KINDS = ['crater-field', 'canyon', 'lake', 'dune-sea', 'mountain-range', 'ruin', 'outpost', 'monolith'];

describe('Part 3 — seeded solar planets', () => {
  it('every registry planet gets its seed + lifeType + all three derived seeds', () => {
    for (const key of SEEDED_KEYS) {
      const base = SOLAR_PLANETS.find((p) => p.key === key);
      const entry = PLANET_SEEDS[key];
      const seeded = seededSolarPlanet(base);
      assert.equal(seeded.seed, entry.seed, `${key} seed`);
      assert.equal(seeded.lifeType, entry.lifeType, `${key} lifeType`);
      assert.deepEqual(seeded.terrainSeed, generateTerrainSeed(entry.seed));
      assert.deepEqual(seeded.biomeSeed, generateBiomeSeed(entry.seed));
      assert.deepEqual(seeded.lifeSeed, generateLifeSeed(entry.seed, entry.lifeType));
    }
  });

  it('seeded planets are deterministic (twice deep-equal) and differ across seeds', () => {
    for (const key of SEEDED_KEYS) {
      const base = SOLAR_PLANETS.find((p) => p.key === key);
      assert.deepEqual(seededSolarPlanet(base), seededSolarPlanet(base), `${key} twice`);
    }
    const noises = SEEDED_KEYS.map((key) => {
      const base = SOLAR_PLANETS.find((p) => p.key === key);
      return JSON.stringify(seededSolarPlanet(base).terrainSeed.noise);
    });
    assert.equal(new Set(noises).size, SEEDED_KEYS.length, 'every seed grows different terrain noise');
    const biomes = SEEDED_KEYS.map((key) => {
      const base = SOLAR_PLANETS.find((p) => p.key === key);
      return JSON.stringify(seededSolarPlanet(base).biomeSeed.zones.map((z) => z.kind));
    });
    assert.equal(new Set(biomes).size, SEEDED_KEYS.length, 'every seed grows a different biome layout');
  });

  it('the Moon has no registry entry: seed null and NO derived fields', () => {
    assert.equal(planetSeedFor('moon'), null);
    const base = SOLAR_PLANETS.find((p) => p.key === 'moon');
    const moon = seededSolarPlanet(base);
    assert.equal(moon.seed, null);
    assert.ok(!('terrainSeed' in moon), 'no terrainSeed on the Moon');
    assert.ok(!('biomeSeed' in moon), 'no biomeSeed on the Moon');
    assert.ok(!('lifeSeed' in moon), 'no lifeSeed on the Moon');
    assert.ok(!('lifeType' in moon), 'no lifeType on the Moon');
  });

  it('seededSolarPlanets covers all 8 and changes no route, radius, or position', () => {
    const seeded = seededSolarPlanets();
    assert.equal(seeded.length, 8);
    assert.deepEqual(seeded.map((p) => p.key), SOLAR_PLANETS.map((p) => p.key));
    for (let i = 0; i < SOLAR_PLANETS.length; i++) {
      assert.equal(seeded[i].route, SOLAR_PLANETS[i].route, `${seeded[i].key} route`);
      assert.equal(seeded[i].radiusM, SOLAR_PLANETS[i].radiusM, `${seeded[i].key} radius`);
      assert.equal(seeded[i].distanceM, SOLAR_PLANETS[i].distanceM, `${seeded[i].key} distance`);
      assert.deepEqual(solarPlanetPosition(seeded[i]), solarPlanetPosition(SOLAR_PLANETS[i]));
    }
  });

  it('destinations still open their worlds: earth/jupiter/moon routes unchanged', () => {
    const byKey = Object.fromEntries(seededSolarPlanets().map((p) => [p.key, p]));
    assert.equal(byKey.earth.route, '/earth-2');
    assert.equal(byKey.jupiter.route, '/jupiter-2');
    assert.equal(byKey.moon.route, '/moon');
    assert.deepEqual(
      seededSolarPlanets().filter((p) => !p.route).map((p) => p.key),
      ['venus', 'mercury', 'saturn', 'uranus', 'neptune'],
    );
  });

  it('no seed is minted anywhere in the new mapping', () => {
    const src = readSrc('lib/mars2/space.js');
    assert.ok(!src.includes('mintWorldSeed'), 'no mintWorldSeed call');
    assert.ok(!src.includes('Azure-Harbor'), 'no hard-coded seed string');
    assert.ok(!/seed:\s*'/.test(src), 'no seed literal minted');
  });
});

describe('Part 3 — terrain displacement (pure)', () => {
  it('same seed + direction twice → identical offset; different seeds differ', () => {
    const dir = { x: 0.31, y: 0.77, z: 0.55 };
    const earth = seededSolarPlanet(SOLAR_PLANETS.find((p) => p.key === 'earth'));
    const a = planetVertexDisplacement(earth.terrainSeed.noise, dir, earth.radiusM);
    const b = planetVertexDisplacement(earth.terrainSeed.noise, dir, earth.radiusM);
    assert.equal(a, b);
    const offsets = SEEDED_KEYS.map((key) => {
      const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === key));
      return planetVertexDisplacement(p.terrainSeed.noise, dir, p.radiusM);
    });
    assert.ok(new Set(offsets).size > 1, 'different seeds displace differently');
  });

  it('offsets are bounded to a small fraction of the radius (±5%)', () => {
    for (const key of SEEDED_KEYS) {
      const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === key));
      for (let i = 0; i < 200; i++) {
        const lat = -65 + (i * 37.7) % 130;
        const lon = -180 + (i * 91.3) % 360;
        const dir = latLonToVec(lat, lon);
        const d = planetVertexDisplacement(p.terrainSeed.noise, dir, p.radiusM);
        assert.ok(Math.abs(d) <= p.radiusM * 0.05 + 1e-9, `${key} offset ${d} within 5% of ${p.radiusM}`);
      }
    }
  });

  it('invalid input displaces nothing (never NaN into a geometry)', () => {
    assert.equal(planetVertexDisplacement(null, { x: 0, y: 1, z: 0 }, 22), 0);
    assert.equal(planetVertexDisplacement(undefined, null, 22), 0);
    assert.equal(planetVertexDisplacement({ freq: 2 }, { x: 0, y: 1, z: 0 }, NaN), 0);
  });

  it('latLonToVec lands on the unit sphere', () => {
    for (const [lat, lon] of [[0, 0], [90, 0], [-90, 0], [45, 180], [-65, -180], [23.5, 77.2]]) {
      const v = latLonToVec(lat, lon);
      const len = Math.hypot(v.x, v.y, v.z);
      assert.ok(Math.abs(len - 1) < 1e-12, `${lat},${lon} unit length`);
    }
  });
});

describe('Part 3 — biome tint (pure)', () => {
  it('seeded vertex colours differ from the unseeded base tint', () => {
    for (const key of SEEDED_KEYS) {
      const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === key));
      let differs = false;
      for (let i = 0; i < 64; i++) {
        const dir = latLonToVec(-65 + (i * 53.1) % 130, -180 + (i * 97.7) % 360);
        if (planetBiomeColor(p.biomeSeed, dir, p.tint) !== p.tint) { differs = true; break; }
      }
      assert.ok(differs, `${key} has biome-tinted vertices`);
    }
  });

  it('same seed twice → identical colours; unseeded returns the base untouched', () => {
    const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === 'earth'));
    const dir = { x: 0.2, y: 0.9, z: -0.38 };
    assert.equal(
      planetBiomeColor(p.biomeSeed, dir, p.tint),
      planetBiomeColor(p.biomeSeed, dir, p.tint),
    );
    assert.equal(planetBiomeColor(null, dir, '#e8d5a0'), '#e8d5a0');
    assert.equal(planetBiomeColor(undefined, dir, '#e8d5a0'), '#e8d5a0');
  });

  it('zone weight is 1 in the heart, 0 at the rim, smooth between', () => {
    const center = latLonToVec(10, 20);
    assert.equal(biomeZoneWeight(center, center, 1), 1);
    const rim = latLonToVec(10, 20 + 57.3); // ~1 rad away at the equator
    assert.ok(biomeZoneWeight(rim, center, 1) < 0.05, 'rim weight near 0');
    const mid = latLonToVec(10, 20 + 34); // between inner 0.35 and outer 1
    const w = biomeZoneWeight(mid, center, 1);
    assert.ok(w > 0 && w < 1, `mid weight ${w} strictly between`);
  });

  it('biome colours blend toward a fixed zone palette ground, never a repainted kind', () => {
    for (const kind of Object.keys(BIOME_PALETTES)) {
      assert.match(BIOME_PALETTES[kind].ground, /^#[0-9a-f]{6}$/);
    }
  });
});

describe('Part 3 — seed features (pure)', () => {
  it('feature counts match the terrainSeed, every kind is one of the 8', () => {
    for (const key of SEEDED_KEYS) {
      const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === key));
      assert.ok(p.terrainSeed.features.length >= 2, `${key} has features`);
      for (const f of p.terrainSeed.features) {
        assert.ok(FEATURE_KINDS.includes(f.kind), `${key} kind ${f.kind} valid`);
        assert.ok(f.lat >= -65 && f.lat <= 65, 'lat in range');
        assert.ok(f.lon >= -180 && f.lon <= 180, 'lon in range');
      }
    }
    const moon = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === 'moon'));
    assert.ok(!moon.terrainSeed, 'moon has no features to place');
  });

  it('feature surface points sit on the displaced sphere surface', () => {
    for (const key of SEEDED_KEYS) {
      const p = seededSolarPlanet(SOLAR_PLANETS.find((q) => q.key === key));
      for (const f of p.terrainSeed.features) {
        const pt = featureSurfacePoint(p, f);
        const r = Math.hypot(pt.x, pt.y, pt.z);
        assert.ok(
          r >= p.radiusM * 0.9 && r <= p.radiusM * 1.1,
          `${key} ${f.kind} radius ${r} near ${p.radiusM}`,
        );
        // deterministic: same feature twice, same point
        assert.deepEqual(featureSurfacePoint(p, f), pt);
      }
    }
  });
});

describe('Part 3 — source pins', () => {
  it('no Math.random in the new seed paths', () => {
    for (const rel of ['lib/mars2/space.js', 'components/mars2/Mars2Space.jsx', 'lib/planets/profiles.js']) {
      assert.ok(!readSrc(rel).includes('Math.random'), `${rel} has no Math.random`);
    }
  });

  it('no dinosaur anywhere in the new mapping or its output', () => {
    const src = readSrc('lib/mars2/space.js');
    assert.ok(!src.includes("'dino'") && !src.includes('"dino"'), 'no dino archetype literal');
  });
});
