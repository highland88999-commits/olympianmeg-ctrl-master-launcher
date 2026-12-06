// Mars 2 mine wraps (Merlin, Dec 5, 2026): each built mine wears
// the graphic of the resource it yields on its ground ring
// (procedural — lib/mars2/mine-wraps.js), and the Rider's
// lava-crack graphic on its structure (silo + drill pad —
// lib/textures/lava-rock.js, the same lava wrap as the magenta
// borders). Unbuilt plots keep their blue frames.
// Addendum (Merlin, Dec 6, 2026): every structural part of the
// mine building wears its own mine's resource wrap too — the
// drill mast + drill bit join the ground ring; the status light
// + tier pips stay bare lamps.
//
// Verifies lib/mars2/mine-wraps.js with the real THREE (no DOM,
// no WebGL — DataTextures only): one wrap per mined resource,
// each with its own palette, mirrored in every edge, cached, and
// deterministic; unknown ids fall back to iron-ore. The last tests
// pin the wiring in components/mars2/BuildModeLayer.jsx: the lava
// photo loads through useLavaTexture (flat colours until it
// lands), the resource wrap is resolved per mine from its own
// area and worn by the ground ring + the drill mast + drill bit,
// and no new binary media is introduced.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as THREE from 'three';
import {
  MINE_WRAP_TEXTURE_SIZE,
  MINE_WRAP_MATERIAL_IDS,
  MINE_WRAP_DEFS,
  mineWrapPixel,
  mineWrapMaps,
  materialForMineWrap,
  mineWrapStats,
} from '../lib/mars2/mine-wraps.js';
import { MARS_MINE_MATERIAL_IDS } from '../lib/economy/materials.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const LAYER = readFileSync(join(HERE, '..', 'components', 'mars2', 'BuildModeLayer.jsx'), 'utf8');
const WRAPS_SRC = readFileSync(join(HERE, '..', 'lib', 'mars2', 'mine-wraps.js'), 'utf8');

// Mean colour of one wrap over a coarse grid — the palette is
// the thing the eye reads, so the test pins the means, not one
// hand-picked pixel.
function meanColour(materialId) {
  const N = 16;
  let r = 0; let g = 0; let b = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const px = mineWrapPixel(materialId, (x + 0.5) / N, (y + 0.5) / N);
      r += px.r; g += px.g; b += px.b;
    }
  }
  const n = N * N;
  return { r: r / n, g: g / n, b: b / n };
}

test('one wrap per mined resource, same list as the economy (no parallel list)', () => {
  assert.deepEqual([...MINE_WRAP_MATERIAL_IDS], [...MARS_MINE_MATERIAL_IDS]);
  assert.deepEqual([...MINE_WRAP_MATERIAL_IDS], ['iron-ore', 'silicon', 'titanium-ore', 'water-ice']);
  for (const id of MINE_WRAP_MATERIAL_IDS) {
    const def = MINE_WRAP_DEFS[id];
    assert.ok(def, `${id} has a wrap def`);
    assert.equal(typeof def.roughness, 'number');
    assert.equal(typeof def.metalness, 'number');
    assert.deepEqual(def.repeat, { x: 2, y: 2 });
  }
});

test('each wrap reads as its resource: distinct palettes', () => {
  const iron = meanColour('iron-ore');
  const silicon = meanColour('silicon');
  const titanium = meanColour('titanium-ore');
  const ice = meanColour('water-ice');
  // Iron ore: rust-red, red clearly over blue.
  assert.ok(iron.r - iron.b > 50, `iron-ore red over blue: r=${iron.r.toFixed(0)} b=${iron.b.toFixed(0)}`);
  // Silicon: pale crystal, bright in every channel.
  assert.ok(silicon.r > 170 && silicon.g > 170 && silicon.b > 170, `silicon pale: ${JSON.stringify(silicon)}`);
  // Titanium ore: dark slate, blue over red.
  assert.ok(titanium.r < 130 && titanium.b > titanium.r + 15, `titanium dark slate: ${JSON.stringify(titanium)}`);
  // Water ice: pale blue, blue clearly over red.
  assert.ok(ice.b - ice.r > 40, `water-ice blue over red: r=${ice.r.toFixed(0)} b=${ice.b.toFixed(0)}`);
  // No two wraps share a palette.
  const means = [iron, silicon, titanium, ice];
  for (let i = 0; i < means.length; i++) {
    for (let j = i + 1; j < means.length; j++) {
      const d = Math.abs(means[i].r - means[j].r) + Math.abs(means[i].g - means[j].g) + Math.abs(means[i].b - means[j].b);
      assert.ok(d > 60, `wraps ${i} and ${j} differ by ${d.toFixed(0)}`);
    }
  }
});

test('pixels are deterministic and in range', () => {
  for (const id of MINE_WRAP_MATERIAL_IDS) {
    const a = mineWrapPixel(id, 0.31, 0.77);
    const b = mineWrapPixel(id, 0.31, 0.77);
    assert.deepEqual(a, b, `${id} pixel is deterministic`);
    for (const ch of ['r', 'g', 'b', 'bump']) {
      assert.ok(Number.isInteger(a[ch]) && a[ch] >= 0 && a[ch] <= 255, `${id} ${ch}=${a[ch]} in 0..255`);
    }
  }
});

test('maps are 256x256 DataTextures, mirrored in every edge, sRGB, tiled (2,2)', () => {
  for (const id of MINE_WRAP_MATERIAL_IDS) {
    const maps = mineWrapMaps(id);
    assert.equal(maps.map.image.width, MINE_WRAP_TEXTURE_SIZE);
    assert.equal(maps.map.image.height, MINE_WRAP_TEXTURE_SIZE);
    assert.equal(maps.map.wrapS, THREE.MirroredRepeatWrapping);
    assert.equal(maps.map.wrapT, THREE.MirroredRepeatWrapping);
    assert.equal(maps.map.colorSpace, THREE.SRGBColorSpace);
    assert.equal(maps.map.repeat.x, 2);
    assert.equal(maps.map.repeat.y, 2);
    assert.equal(maps.bumpMap.wrapS, THREE.MirroredRepeatWrapping);
    assert.equal(maps.bumpMap.wrapT, THREE.MirroredRepeatWrapping);
    // Colour map is opaque throughout.
    const data = maps.map.image.data;
    for (let i = 3; i < data.length; i += 4 * 997) assert.equal(data[i], 255);
  }
});

test('maps and materials are cached; unknown ids fall back to iron-ore', () => {
  assert.equal(mineWrapMaps('iron-ore'), mineWrapMaps('iron-ore'));
  assert.equal(mineWrapMaps('no-such-ore'), mineWrapMaps('iron-ore'));
  assert.equal(materialForMineWrap('silicon'), materialForMineWrap('silicon'));
  assert.equal(materialForMineWrap('no-such-ore'), materialForMineWrap('iron-ore'));
  const stats = mineWrapStats();
  assert.ok(stats.textures >= 4 && stats.materials >= 2 && stats.bytes > 0);
});

test('materials are white standard surfaces carrying the map + bump', () => {
  for (const id of MINE_WRAP_MATERIAL_IDS) {
    const m = materialForMineWrap(id);
    assert.ok(m instanceof THREE.MeshStandardMaterial, `${id} is a MeshStandardMaterial`);
    assert.equal(m.map, mineWrapMaps(id).map);
    assert.equal(m.bumpMap, mineWrapMaps(id).bumpMap);
    assert.equal(m.color.getHexString(), 'ffffff', `${id} colour stays white — the map carries the hue`);
    assert.equal(m.roughness, MINE_WRAP_DEFS[id].roughness);
    assert.equal(m.metalness, MINE_WRAP_DEFS[id].metalness);
    assert.equal(m.userData.shared, true);
  }
});

test('BuildModeLayer: lava on the built mine structure, resource wrap on the ground ring', () => {
  // The lava photo loads through the house hook (null until it
  // lands — the flat colours below are the honest fallback).
  assert.ok(LAYER.includes('useLavaTexture(LAVA_FLOORS_MAP)'), 'lava photo via useLavaTexture');
  assert.ok(LAYER.includes('makeLavaRockMaterial(THREE, tex, { repeat: { x: 2, y: 2 } })'), 'lava material from a cloned texture at (2,2)');
  assert.ok(LAYER.includes('lavaTex.clone()'), 'texture cloned so the shared cached instance keeps its repeat');
  assert.ok(LAYER.includes('scrollLava(lavaMat, delta, clock.getElapsedTime(), LAVA_FLOOR_FLOW)'), 'lava flows');
  // Both structure meshes take the lava material; both keep their
  // flat colour as the until-it-lands fallback.
  assert.ok(LAYER.includes('material={lavaMat || undefined}'), 'structure meshes take the lava material');
  assert.ok(LAYER.includes('color="#5a3220"'), 'drill pad keeps its flat brown fallback');
  assert.ok(LAYER.includes('color={mat.color}'), 'silo keeps its material-colour fallback');
  // The ground ring under a built mine wears its resource:
  // the wrap is resolved once per mine, from its own area.
  assert.ok(LAYER.includes('const wrapMat = materialForMineWrap(materialId);'), 'wrap resolved from the mine\'s own area');
  assert.ok(LAYER.includes('material={wrapMat}'), 'ground ring takes the resource wrap');
  assert.ok(LAYER.includes('position={[plot.x, plot.y + 0.06, plot.z]}'), 'ring sits on the levelled plot ground');
  assert.ok(LAYER.includes('<planeGeometry args={[PLOT_SIZE_M, PLOT_SIZE_M]} />'), 'ring is the plot size');
  // Only built mines draw the ring: it lives inside the
  // b.kind === 'mine' branch of the buildings render, and the
  // unbuilt-plot blue frames are untouched.
  const buildingsBlock = LAYER.slice(LAYER.indexOf('{/* Buildings — always, once built. */}'));
  assert.ok(buildingsBlock.includes("if (b.kind === 'mine')"), 'ring is in the built-mine branch');
  assert.ok(buildingsBlock.includes('materialForMineWrap(materialId)'), 'ring is in the built-mine branch');
  assert.ok(LAYER.includes("color: '#2f9dff', opacity: 0.9, bar: 0.35"), 'unbuilt mine plots keep their blue frames');
});

test('each mine wears its own resource: four distinct wrap materials, one per resource', () => {
  // Per-mine, per-resource matching (Merlin, Dec 6 addendum):
  // an iron-ore mine's parts wear iron-ore, a silicon mine's
  // silicon, and so on — so the four materials must be four
  // different objects, not one shared look.
  const mats = MINE_WRAP_MATERIAL_IDS.map((id) => materialForMineWrap(id));
  for (let i = 0; i < mats.length; i++) {
    for (let j = i + 1; j < mats.length; j++) {
      assert.notEqual(mats[i], mats[j], `${MINE_WRAP_MATERIAL_IDS[i]} and ${MINE_WRAP_MATERIAL_IDS[j]} share a material`);
    }
  }
  // And the same resource always resolves to the same material.
  assert.equal(materialForMineWrap('iron-ore'), mats[0]);
});

test('BuildModeLayer: building parts wear their mine\'s resource wrap (lava keeps silo + pad)', () => {
  // The addendum (Merlin, Dec 6): every structural part of the
  // mine building wears its own mine's resource wrap. The lava
  // keeps the mine's core structure (silo + drill pad) per the
  // original order — resource + lava cannot share a surface.
  assert.ok(LAYER.includes('function MineMesh({ building, plot, lavaMat, wrapMat, buildMode = false, depotBonus = 0 })'), 'MineMesh takes the resource wrap');
  assert.ok(LAYER.includes('wrapMat={wrapMat}'), 'parent passes the mine\'s wrap to MineMesh');
  // Mast + bit take the wrap (exactly two wrapMat meshes in
  // MineMesh); both keep their flat colour as the fallback.
  const wrapUses = LAYER.split('material={wrapMat || undefined}').length - 1;
  assert.equal(wrapUses, 2, `mast + bit take the resource wrap (found ${wrapUses})`);
  assert.ok(LAYER.includes('color="#cfd6dd"'), 'drill mast keeps its pale steel fallback');
  assert.ok(LAYER.includes('color="#8a94a8"'), 'drill bit keeps its slate fallback');
  // Lava still owns the two biggest structure surfaces.
  const lavaUses = LAYER.split('material={lavaMat || undefined}').length - 1;
  assert.equal(lavaUses, 2, `silo + pad keep the lava (found ${lavaUses})`);
  // The lamps stay lamps: amber working light + green tier pips
  // are bare MeshBasicMaterials, never wrapped.
  assert.ok(LAYER.includes('<meshBasicMaterial color="#ffb37a" />'), 'status light stays a bare amber lamp');
  assert.ok(LAYER.includes('<meshBasicMaterial color="#9dffb0" />'), 'tier pips stay bare green lamps');
});

test('no new binary media: the wrap module is procedural only', () => {
  assert.ok(!WRAPS_SRC.includes('public/'), 'no public/ file reference in the wrap module');
  assert.ok(!WRAPS_SRC.includes('.jpg') && !WRAPS_SRC.includes('.png') && !WRAPS_SRC.includes('.webp'), 'no image file reference in the wrap module');
  assert.ok(WRAPS_SRC.includes('DataTexture'), 'canvas/DataTexture-generated, like the hardware kit');
});
