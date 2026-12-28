// tests/saber-forge-3d.test.mjs — Merlin, Dec 28 2026: "sabers
// must be 3D objects not flat, graphics wrap properly, all parts
// wrappable". Pins: the shared buildSaber3D object (forge bench
// + in hand), every part incl. blade carrying a mirrored graphic
// wrap on UV-mapped geometry for every part variant, and the
// flat SVG preview gone from the forge page.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

import {
  SABER_EMITTERS, SABER_GRIPS, SABER_POMMELS, SABER_WRAP_COMPONENTS,
  sanitizeSaberDesign,
} from '../lib/saber-forge/saber-forge.js';
import { buildSaber3D, loadSaberWrapTexture, SABER_3D_PARTS }
  from '../lib/saber-forge/saber-3d.js';

const read = (p) => readFileSync(p, 'utf8');
const WRAP = (id) => ({ id, src: `/textures/test/${id}.jpg`, title: id });
const ALL_WRAPPED = {
  emitter: 'needle-guard', body: 'solar-brass', grip: 'ribbed-wrap',
  pommel: 'crystal-orb', crystal: 'ember', bladeColour: '#ff5a3c',
  bladeLength: 'long',
  wraps: Object.fromEntries(SABER_WRAP_COMPONENTS.map((c) => [c, WRAP(c)])),
};

function meshesOf(handle) {
  const out = [];
  handle.group.traverse((o) => { if (o.isMesh) out.push(o); });
  return out;
}

test('every part is wrappable, blade included', () => {
  assert.deepEqual(SABER_WRAP_COMPONENTS,
    ['blade', 'emitter', 'body', 'grip', 'pommel', 'crystal']);
  assert.deepEqual(SABER_3D_PARTS, SABER_WRAP_COMPONENTS);
  const d = sanitizeSaberDesign(ALL_WRAPPED);
  for (const c of SABER_WRAP_COMPONENTS) assert.equal(d.wraps[c].id, c);
  // Older saved designs (no blade wrap) gain blade: null, no loss.
  const old = sanitizeSaberDesign({ wraps: { body: WRAP('body') } });
  assert.equal(old.wraps.blade, null);
  assert.equal(old.wraps.body.id, 'body');
  // Junk blade wraps are rejected like every other part.
  assert.equal(sanitizeSaberDesign({ wraps: { blade: { src: 'https://x/y.jpg' } } }).wraps.blade, null);
});

test('the saber is a real 3D object: every variant, every part, UV-mapped', () => {
  for (const emitter of SABER_EMITTERS) {
    for (const pommel of SABER_POMMELS) {
      for (const grip of SABER_GRIPS) {
        const handle = buildSaber3D({
          ...ALL_WRAPPED, emitter: emitter.id, pommel: pommel.id, grip: grip.id,
        });
        const meshes = meshesOf(handle);
        assert.ok(meshes.length >= 10, `${emitter.id}/${pommel.id}: solid object`);
        for (const part of SABER_WRAP_COMPONENTS) {
          assert.ok(meshes.some((m) => m.userData.saberPart === part),
            `${emitter.id}/${pommel.id}/${grip.id}: ${part} present`);
        }
        for (const m of meshes) {
          assert.ok(SABER_WRAP_COMPONENTS.includes(m.userData.saberPart),
            'every mesh belongs to a wrappable part');
          assert.ok(m.geometry.attributes.uv, 'every mesh carries UVs for the wrap');
          assert.ok(m.geometry.attributes.position.count > 8, 'real geometry, not a plane');
          if (!m.userData.saberCore) {
            assert.ok(m.material.map, `${m.userData.saberPart} mesh wears its graphic wrap`);
            assert.equal(m.material.map.wrapS, THREE.MirroredRepeatWrapping);
            assert.equal(m.material.map.wrapT, THREE.MirroredRepeatWrapping);
          }
        }
        handle.dispose();
      }
    }
  }
});

test('blade wrap rides the glow+sheath; the white-hot core stays white', () => {
  const handle = buildSaber3D(ALL_WRAPPED);
  const blade = meshesOf(handle).filter((m) => m.userData.saberPart === 'blade');
  const core = blade.filter((m) => m.userData.saberCore);
  const sheath = blade.filter((m) => !m.userData.saberCore);
  assert.equal(core.length, 2);
  for (const m of core) assert.equal(m.material.color.getHexString(), 'ffffff');
  assert.equal(sheath.length, 2, 'glow + sheath');
  for (const m of sheath) assert.ok(m.material.map, 'blade graphic on the sheath');
  handle.dispose();
  // Unwrapped blade is the plain blade colour, as before.
  const plain = buildSaber3D({ ...ALL_WRAPPED, wraps: {} });
  const plainSheath = meshesOf(plain)
    .filter((m) => m.userData.saberPart === 'blade' && !m.userData.saberCore);
  for (const m of plainSheath) assert.equal(m.material.map, null);
  plain.dispose();
});

test('wrap textures tile mirrored in every edge, per part', () => {
  for (const part of SABER_WRAP_COMPONENTS) {
    const tex = loadSaberWrapTexture(`/textures/test/${part}.jpg`, part);
    assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, `${part} mirrored S`);
    assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, `${part} mirrored T`);
    assert.ok(tex.repeat.x >= 1 && tex.repeat.y >= 1);
  }
});

test('ignition + hum drive the blade; design swaps rebuild in place', () => {
  const handle = buildSaber3D(ALL_WRAPPED);
  handle.setBlade(0, 0.5);
  const bladeGroup = handle.group.children.find((c) => c.isGroup);
  assert.equal(bladeGroup.visible, false, 'dark blade hidden');
  handle.setBlade(1, 1);
  assert.equal(bladeGroup.visible, true);
  assert.ok(Math.abs(bladeGroup.scale.y - 1.26) < 1e-9, 'long blade at full length');
  assert.ok(handle.light && handle.light.intensity > 2, 'blade lights the bench/hand');
  assert.equal(handle.setDesign(ALL_WRAPPED), false, 'same design: no rebuild');
  assert.equal(handle.setDesign({ ...ALL_WRAPPED, pommel: 'spike' }), true);
  assert.ok(meshesOf(handle).some((m) => m.userData.saberPart === 'pommel'
    && m.material.map), 'new pommel still wrapped');
  handle.dispose();
});

test('forge bench is 3D orbit, not flat SVG; hand mounts the same object', () => {
  const page = read('app/saber-forge/page.jsx');
  assert.ok(!page.includes('<svg'), 'flat SVG preview gone');
  assert.match(page, /buildSaber3D/, 'bench builds the shared 3D saber');
  assert.match(page, /WebGLRenderer/, 'real 3D renderer');
  assert.match(page, /onPointerMove/, 'drag to orbit');
  assert.match(page, /data-render="3d"/);
  assert.match(page, /blade: 'Blade'/, 'blade in the wrap picker');
  const scene = read('components/alien-predator/shared-scene.jsx');
  assert.match(scene, /buildSaber3D/, 'in-hand saber is the same wrapped object');
  assert.match(scene, /wrappedParts/, 'viewmodel reports its wrapped parts');
});
