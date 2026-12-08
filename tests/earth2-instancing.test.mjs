// tests/earth2-instancing.test.mjs
// INSTANCING (Merlin, Dec 5, 2026 — "Yes please"): static models
// drawn as InstancedMeshes, chunked per area — NOT one
// whole-forest merged mesh (which kills per-tree culling).
// Dinosaurs excluded (each walks/grazes/turns on its own).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  INSTANCE_CHUNK_M,
  chunkKeyFor,
  chunkBoundsFor,
  chunkNearBounds,
  hasSkinnedMesh,
  hasMultiMaterialMesh,
  baseMeshParts,
  instanceMatrix,
  buildInstancedMeshes,
  setInstanceMatrices,
} from '../lib/earth2/instancing.js';

describe('instancing chunks', () => {
  it('chunks are 140 m — about the 150 m visibility radius', () => {
    assert.equal(INSTANCE_CHUNK_M, 140);
  });
  it('chunkKeyFor floors world points into cells', () => {
    assert.equal(chunkKeyFor(0, 0), '0,0');
    assert.equal(chunkKeyFor(139.9, 139.9), '0,0');
    assert.equal(chunkKeyFor(140, 0), '1,0');
    assert.equal(chunkKeyFor(-1, -1), '-1,-1');
    assert.equal(chunkKeyFor(-140, -280), '-1,-2');
  });
  it('chunkBoundsFor inverts chunkKeyFor', () => {
    assert.deepEqual(chunkBoundsFor('0,0'), { minX: 0, minZ: 0, maxX: 140, maxZ: 140 });
    assert.deepEqual(chunkBoundsFor('-1,-2'), { minX: -140, minZ: -280, maxX: 0, maxZ: -140 });
  });
  it('chunkNearBounds uses the nearest point, not the centre', () => {
    const bounds = chunkBoundsFor('0,0');
    // 10 m from the chunk's edge — in range even though the centre is 80 m away.
    assert.equal(chunkNearBounds(bounds, 150, 70, 150), true);
    // 160 m from the chunk's edge — out of range.
    assert.equal(chunkNearBounds(bounds, 300, 70, 150), false);
    // Inside the chunk — always in range.
    assert.equal(chunkNearBounds(bounds, 70, 70, 150), true);
  });
});

describe('instancing guards', () => {
  it('hasSkinnedMesh flags a skinned base (dinosaurs fall back to clones)', () => {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const skinned = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial());
    group.add(skinned);
    assert.equal(hasSkinnedMesh(group), true);
    const plain = new THREE.Group();
    plain.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial()));
    assert.equal(hasSkinnedMesh(plain), false);
  });
  it('hasMultiMaterialMesh flags a material array', () => {
    const group = new THREE.Group();
    const multi = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()],
    );
    group.add(multi);
    assert.equal(hasMultiMaterialMesh(group), true);
    const single = new THREE.Group();
    single.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
    assert.equal(hasMultiMaterialMesh(single), false);
  });
});

describe('instancing matrices', () => {
  // A base like a normalized staged GLB: the root carries the
  // normalize scale, the mesh inside carries the baked centering
  // offset. The clone path renders meshWorld = cloneMatrix ×
  // baseMeshMatrix; the instance path must match it exactly.
  function makeBase() {
    const root = new THREE.Group();
    root.scale.setScalar(2); // normalize scale
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2, 1),
      new THREE.MeshStandardMaterial(),
    );
    mesh.position.set(0.5, 1, -0.25); // baked centering offset
    mesh.castShadow = true;
    root.add(mesh);
    return { root, mesh };
  }

  it('baseMeshParts returns the mesh with its local matrix (base at origin)', () => {
    const { root } = makeBase();
    const parts = baseMeshParts(THREE, root);
    assert.equal(parts.length, 1);
    assert.equal(parts[0].geometry.type, 'BoxGeometry');
    assert.equal(parts[0].castShadow, true);
    // The part matrix carries the root scale (2) and the offset.
    const p = new THREE.Vector3().setFromMatrixPosition(parts[0].matrix);
    assert.deepEqual([p.x, p.y, p.z], [1, 2, -0.5]);
  });

  it('instance matrix × part matrix equals the clone matrix', () => {
    const { root, mesh } = makeBase();
    const parts = baseMeshParts(THREE, root);
    // The clone: root.clone() with scale × 3, heading 0.7, at (10, 0, 20).
    const clone = root.clone(true);
    clone.scale.multiplyScalar(3);
    clone.position.set(10, 0, 20);
    clone.rotation.y = 0.7;
    clone.updateMatrixWorld(true);
    const cloneMesh = clone.children[0];
    // The instance: placement (10, 0, 20, heading 0.7, scale 3) × part matrix.
    const placeM = instanceMatrix(THREE, { x: 10, y: 0, z: 20, heading: 0.7, scale: 3 });
    const instM = new THREE.Matrix4().multiplyMatrices(placeM, parts[0].matrix);
    const a = cloneMesh.matrixWorld.elements;
    const b = instM.elements;
    for (let i = 0; i < 16; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-6, `element ${i}: ${a[i]} vs ${b[i]}`);
    void mesh;
  });

  it('sway tilts the instance at its base, like the old root rotation', () => {
    const { root } = makeBase();
    const parts = baseMeshParts(THREE, root);
    // The clone with the same tilt: root.rotation.x = 0.03, scale 3, at the origin.
    const clone = root.clone(true);
    clone.scale.multiplyScalar(3);
    clone.rotation.x = 0.03;
    clone.updateMatrixWorld(true);
    const placeM = instanceMatrix(THREE, { x: 0, y: 0, z: 0, heading: 0, scale: 3 }, { x: 0.03, z: 0 });
    const instM = new THREE.Matrix4().multiplyMatrices(placeM, parts[0].matrix);
    const a = clone.children[0].matrixWorld.elements;
    const b = instM.elements;
    for (let i = 0; i < 16; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-6, `element ${i}: ${a[i]} vs ${b[i]}`);
  });

  it('buildInstancedMeshes + setInstanceMatrices render the right count and positions', () => {
    const { root } = makeBase();
    const parts = baseMeshParts(THREE, root);
    const places = [
      { x: 0, y: 0, z: 0, heading: 0, scale: 1 },
      { x: 10, y: 0, z: 0, heading: Math.PI / 2, scale: 2 },
      { x: 0, y: 0, z: 10, heading: 0, scale: 0.5 },
    ];
    const meshes = buildInstancedMeshes(THREE, parts, places.length);
    assert.equal(meshes.length, 1);
    assert.equal(meshes[0].count, 3);
    setInstanceMatrices(THREE, meshes, parts, places);
    assert.ok(meshes[0].boundingSphere, 'bounding sphere computed for the raycast early-out');
    const m = new THREE.Matrix4();
    meshes[0].getMatrixAt(1, m);
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    // Placement (10, 0, 0), scale 2, heading 90°: the part offset (1, 2, -0.5)
    // scales to (2, 4, -1) then rotates to (-1, 4, -2) — so (9, 4, -2).
    assert.ok(Math.abs(p.x - 9) < 1e-6 && Math.abs(p.y - 4) < 1e-6 && Math.abs(p.z - (-2)) < 1e-6);
  });

  it('an InstancedMesh raycasts — the grapple still finds instanced trees', () => {
    const { root } = makeBase();
    const parts = baseMeshParts(THREE, root);
    const places = [{ x: 0, y: 0, z: 0, heading: 0, scale: 1 }];
    const meshes = buildInstancedMeshes(THREE, parts, places.length);
    setInstanceMatrices(THREE, meshes, parts, places);
    const scene = new THREE.Scene();
    scene.add(meshes[0]);
    const raycaster = new THREE.Raycaster();
    raycaster.set(new THREE.Vector3(1, 2, 10), new THREE.Vector3(0, 0, -1));
    const hits = raycaster.intersectObject(meshes[0]);
    // A ray through the box hits two faces (entry + exit) — the
    // point is the InstancedMesh is hit, with the right instance.
    assert.ok(hits.length >= 1);
    assert.equal(hits[0].instanceId, 0);
  });
});

// ── Scene wiring (source-text: the scene is a JSX component,
// so the wiring is asserted against its source, the same way
// the grapple and summon tests do it) ─────────────────────────
import { readFileSync } from 'node:fs';
const sceneSrc = readFileSync(new URL('../components/earth2/Earth2World.jsx', import.meta.url), 'utf8');

describe('instancing scene wiring', () => {
  it('staged objects draw as one InstancedMesh set per (asset, 140 m chunk)', () => {
    assert.ok(sceneSrc.includes("chunks: new Map(), // (url, 140 m chunk)"), 'the staged cache holds a chunk map');
    assert.ok(sceneSrc.includes('chunkKeyFor(rec.x, rec.z)'), 'placements group by chunk key');
    assert.ok(sceneSrc.includes('buildInstancedMeshes(THREE, parts, places.length)'), 'chunks build InstancedMeshes');
    assert.ok(sceneSrc.includes('setInstanceMatrices(THREE, meshes, parts, places)'), 'chunks write their matrices once');
    assert.ok(sceneSrc.includes('chunkNearBounds(chunk.bounds, px, pz, STAGED_VISIBLE_M)'), 'chunks cull on their own bounds');
    assert.ok(sceneSrc.includes('for (const m of chunk.meshes) m.visible = near && stagedTickNo >= (chunk.revealTick ?? 0);'), 'a chunk toggles visible, not cloned — and only once revealed (gradual spawn, Dec 7 2026)');
  });
  it('a skinned or multi-material staged base falls back to clones', () => {
    assert.ok(sceneSrc.includes('if (hasSkinnedMesh(base) || hasMultiMaterialMesh(base)) { chunk.fallback = true; continue; }'), 'the fallback is taken');
    assert.ok(sceneSrc.includes('if (!chunk.fallback) continue;'), 'fallback chunks run the clone path');
  });
  it('staged instancing keeps the ground-span seat and the grapple foliage rule', () => {
    assert.ok(sceneSrc.includes('y: stagedBaseY(rec.p) - stagedSinkM(rec.p) - 0.001,'), 'instances sit on the ground-span seat');
    assert.ok(sceneSrc.includes('if (isGrappleSkippedFoliage(first.p.category, first.p.scaleM))'), 'the chunk carries grappleSkip for ground foliage');
  });
  it('dressing plants instance per species per unit, with the 0.85 tree shrink', () => {
    assert.ok(sceneSrc.includes('const treeShrink = entry.scaleM >= 4 ? STAGED_TREE_SHRINK : 1;'), 'tree-sized plants shrink 0.85×');
    assert.ok(sceneSrc.includes('const meshes = buildInstancedMeshes(THREE, parts, places.length, true);'), 'plant meshes are dynamic (sway rewrites them)');
    assert.ok(sceneSrc.includes('sway.push({ mesh: meshes[j], index: i, place, partMatrix: parts[j].matrix'), 'sway entries carry the instance, not a root');
  });
  it('scatter foliage groups by slug before instancing; rocks and craters stay procedural', () => {
    assert.ok(sceneSrc.includes('const foliageBySlug = new Map();'), 'scatter foliage groups by slug');
    assert.ok(sceneSrc.includes('if (list[i].role === \'cover\') return; // cover does not sway'), 'cover still does not sway');
    assert.ok(sceneSrc.includes('const mesh = new THREE.Mesh(rockGeoFor(r.r), rockScatterMat);'), 'scatter rocks stay procedural meshes');
  });
  it('the sway loop rewrites instanced matrices and flags only changed buffers', () => {
    assert.ok(sceneSrc.includes('if (!s.mesh) {'), 'clone sway still runs for non-instanced entries');
    assert.ok(sceneSrc.includes('_swayZeroM.makeScale(0, 0, 0);'), 'far instances hide by zero-scale');
    assert.ok(sceneSrc.includes('for (const m of swayDirtyMeshes) m.instanceMatrix.needsUpdate = true;'), 'only changed buffers upload');
  });
  it('dinosaurs are NOT instanced — placeLandSpecies still clones per dino', () => {
    assert.ok(sceneSrc.includes('const modelScene = i === 0 ? baseScene : SkeletonUtils.clone(baseScene);'), 'each dino still gets its own clone');
    assert.ok(!sceneSrc.includes('placeLandSpecies') || !sceneSrc.match(/placeLandSpecies[\s\S]{0,2000}buildInstancedMeshes/), 'no InstancedMesh in the dino path');
  });
  it('nests stay clones — ~20 eggs in 1–3s per nest is no draw-call win', () => {
    assert.ok(sceneSrc.includes('const egg = SkeletonUtils.clone(eggBase);'), 'eggs still clone per nest');
  });
});
