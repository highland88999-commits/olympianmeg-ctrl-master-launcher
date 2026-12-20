// World Builder graphics options (Merlin Dec 20 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  clampGraphics, clampWrapPath, searchTextures, GRAPHICS_DEFAULTS, WRAP_SLOTS,
} from '../lib/world-engine/graphics.js';
import { applyAestheticEngine } from '../lib/world-engine/aesthetic.js';
import { WORLD_PRESETS, WORLD_SLIDERS } from '../lib/world-engine/datasheets/world.js';

test('clampGraphics defaults + hostile wraps fall back', () => {
  assert.deepEqual(clampGraphics({}), GRAPHICS_DEFAULTS);
  const g = clampGraphics({ biome: 'lava', wraps: { terrain: 'https://evil.example/x.jpg', sky: '/textures/../secret.jpg', water: '/textures/ocean/ocean.jpg' } });
  assert.equal(g.biome, 'meadow');
  assert.equal(g.wraps.terrain, GRAPHICS_DEFAULTS.wraps.terrain);
  assert.equal(g.wraps.sky, GRAPHICS_DEFAULTS.wraps.sky);
  assert.equal(g.wraps.water, '/textures/ocean/ocean.jpg');
  assert.equal(clampWrapPath('/textures/rock/granite.jpg', 'rock'), '/textures/rock/granite.jpg');
});

test('aesthetic clamp carries graphics through', () => {
  const out = applyAestheticEngine({ biome: 'desert', timeOfDay: 'dusk', vegetationDensity: 2, waterLevel: -1 });
  assert.equal(out.biome, 'desert');
  assert.equal(out.timeOfDay, 'dusk');
  assert.equal(out.vegetationDensity, 1);
  assert.equal(out.waterLevel, 0);
  for (const slot of WRAP_SLOTS) assert.ok(out.wraps[slot].startsWith('/textures/'));
});

test('presets set graphics visibly; sliders cover density/levels', () => {
  for (const p of WORLD_PRESETS) {
    assert.ok(p.params.biome, p.id);
    assert.ok(p.params.timeOfDay, p.id);
    for (const slot of WRAP_SLOTS) assert.ok(p.params.wraps[slot].startsWith('/textures/'), `${p.id} ${slot}`);
  }
  const keys = WORLD_SLIDERS.map((s) => s.key);
  for (const k of ['vegetationDensity', 'waterLevel', 'mountainHeight', 'fogDensity', 'lightIntensity']) {
    assert.ok(keys.includes(k), k);
  }
});

test('catalog search scores slots and requires typed words', () => {
  const catalog = [
    { id: 'a', name: 'Meadow grass wrap', file: '/textures/a.jpg', use: 'ground' },
    { id: 'b', name: 'Ocean skybox', file: '/textures/b.jpg', use: 'sky' },
    { id: 'c', name: 'Granite rock', file: '/textures/c.jpg', use: 'mountain' },
  ];
  assert.equal(searchTextures(catalog, { slot: 'terrain' })[0].id, 'a');
  assert.equal(searchTextures(catalog, { slot: 'sky' })[0].id, 'b');
  assert.deepEqual(searchTextures(catalog, { slot: 'rock', query: 'zzz' }), []);
});

test('builder UI: graphics panel, circle orbs, no literal entity', () => {
  const forge = fs.readFileSync(new URL('../components/world-engine/ForgeSector.jsx', import.meta.url), 'utf8');
  assert.ok(forge.includes('GraphicsPanel'));
  assert.ok(!forge.includes('Generate with AI\n            </button>'));
  const toolkit = fs.readFileSync(new URL('../components/world-engine/ResourceToolkit.jsx', import.meta.url), 'utf8');
  assert.ok(!toolkit.includes('&nearr;'));
  assert.ok(toolkit.includes('OrbButton'));
  const engine = fs.readFileSync(new URL('../lib/world-engine/PrecisionEngine.js', import.meta.url), 'utf8');
  for (const needle of ['buildSkyDome', 'buildScenery', 'MirroredRepeatWrapping', 'vertexColors: true']) {
    assert.ok(engine.includes(needle), needle);
  }
});
