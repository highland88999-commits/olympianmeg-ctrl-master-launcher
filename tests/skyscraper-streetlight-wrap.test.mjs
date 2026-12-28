import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  STREETLIGHT_WRAP_FILE,
  STREETLIGHT_WRAP_MODE,
  STREETLIGHT_FLOW_DIRECTION,
  STREETLIGHT_SURFACES,
  STREETLIGHT_HALO,
  streetlightHaloOpacityAt,
  streetlightFlowOffsetY,
} from '../lib/skyscraper/streetlight-wrap.js';

const root = path.join(import.meta.dirname, '..');

test('Merlin Dec 28: every street light surface wears the wrap, pole and head both', () => {
  assert.ok(fs.existsSync(path.join(root, 'public', STREETLIGHT_WRAP_FILE)),
    `wrap file ${STREETLIGHT_WRAP_FILE} exists`);
  assert.equal(STREETLIGHT_WRAP_MODE, 'mirrored-repeat');
  for (const name of ['pole', 'base', 'head']) {
    const s = STREETLIGHT_SURFACES[name];
    assert.ok(s, name);
    assert.ok(s.repeat.x >= 1 && s.repeat.y >= 1, `${name} repeat`);
    // blended glow on every surface, never flat
    assert.ok(s.emissiveIntensity > 0, `${name} glows`);
  }
  // the head is a light first: far brighter than pole/base, into bloom
  assert.ok(STREETLIGHT_SURFACES.head.emissiveIntensity >= 1.8, 'head burns');
  assert.ok(STREETLIGHT_SURFACES.head.emissiveIntensity >
    STREETLIGHT_SURFACES.pole.emissiveIntensity * 2, 'head outshines pole');
});

test('street lights glow at distance: additive halo shell, breathing, never off', () => {
  assert.ok(STREETLIGHT_HALO.radiusScale >= 2, 'halo well proud of the bulb');
  assert.equal(STREETLIGHT_HALO.blending, 'additive');
  assert.equal(STREETLIGHT_HALO.depthWrite, false);
  for (let t = 0; t < 60; t += 0.37) {
    const o = streetlightHaloOpacityAt(t);
    assert.ok(o > 0.05 && o < 0.3, `halo opacity ${o} at ${t}s`);
  }
});

test('wrap light flows up, offset wraps cleanly', () => {
  assert.equal(STREETLIGHT_FLOW_DIRECTION, 'up');
  assert.equal(streetlightFlowOffsetY(0), 0);
  // upward flow = decreasing v-offset (features climb the pole)
  const later = streetlightFlowOffsetY(1);
  assert.ok(later > 0.9 && later < 1, `offset after 1s ${later}`);
  for (const t of [0, 7.3, 33.33, 1000]) {
    const o = streetlightFlowOffsetY(t);
    assert.ok(o >= 0 && o < 1, `offset in range at ${t}s`);
  }
});

test('component wires wrap + glow on all surfaces, mirrored both axes, still instanced', () => {
  const src = fs.readFileSync(
    path.join(root, 'app/skyscraper/components/StreetLights.jsx'), 'utf8');
  assert.match(src, /STREETLIGHT_WRAP_FILE/);
  assert.ok((src.match(/MirroredRepeatWrapping/g) || []).length >= 2,
    'wrapS and wrapT mirrored');
  assert.match(src, /emissiveMap: tex/, 'blended emissive glow');
  assert.match(src, /AdditiveBlending/, 'halo glow shell');
  assert.match(src, /wrap\.surfaces\.pole\.material/);
  assert.match(src, /wrap\.surfaces\.base\.material/);
  assert.match(src, /wrap\.surfaces\.head\.material/);
  assert.match(src, /wrap\.haloMaterial/);
  assert.equal((src.match(/<instancedMesh/g) || []).length, 4,
    'pole+base+head+halo, 4 draw calls');
  assert.doesNotMatch(src, /pointLight/i, 'no per-lamp point lights');
  // Exterior mount untouched by this round: same component, same props
  const ext = fs.readFileSync(
    path.join(root, 'app/skyscraper/components/Exterior.jsx'), 'utf8');
  assert.match(ext, /<StreetLights gridSize=\{20\} blockSize=\{BLOCK_SIZE\} \/>/);
});
