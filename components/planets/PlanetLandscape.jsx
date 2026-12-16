'use client';

// PlanetLandscape — the regional ground of a hub planet realm
// (Merlin, 2026-10-22: planetary procedural landscapes, invisible
// zone lines, organic transitions), upgraded Dec 16 2026 after his
// Venus/Saturn footage: the old fixed 190 m skin ended at 95 m and
// its flora was flat cones/blobs at the origin. Now, like Earth 2's
// regionalization, the world renders BY REGION around the walker:
//   · skin chunks (64 m, radius 2 = 320 m ring) stream centre-first
//     and evict behind, displaced by landscape.heightAt and coloured
//     by the continuous region blend — no boundary anywhere;
//   · dressing chunks (radius 1) grow solid trees (trunk + two
//     canopy layers), rocks and walk-over small rocks from the
//     shared deterministic scatter (lib/planets/seed-world.js) —
//     the same list collision reads, so what you see is solid;
//   · identity wraps (lib/planets/seed-wraps.js) wear when their
//     status is 'existing'; until the graphics package lands the
//     identity fallback colours carry the planet, never white.
// Jupiter 1 / Mars 1 never mount this (PlanetRealmContent gates).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getLandscape } from '@/lib/planets/landscape';
import {
  SEED_CHUNK_M, SEED_CHUNK_TILES, seedChunksAround, scatterChunk, seedIdentity,
} from '@/lib/planets/seed-world';
import { seedWrapFor } from '@/lib/planets/seed-wraps';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpV = new THREE.Vector3();
const tmpS = new THREE.Vector3();
const tmpC = new THREE.Color();

function inDeepBasin(profile, x, z) {
  return profile.basins.some((b) => Math.hypot(x - b.x, z - b.z) < b.radius * 0.85);
}

function skinChunkGeometry(ls, cx, cz) {
  const tiles = SEED_CHUNK_TILES;
  const step = SEED_CHUNK_M / tiles;
  const n = tiles + 1;
  const positions = new Float32Array(n * n * 3);
  const colors = new Float32Array(n * n * 3);
  const uvs = new Float32Array(n * n * 2);
  const indices = new Uint32Array(tiles * tiles * 6);
  let vi = 0;
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const lx = ix * step;
      const lz = iz * step;
      const wx = cx * SEED_CHUNK_M + lx;
      const wz = cz * SEED_CHUNK_M + lz;
      positions[vi * 3] = lx;
      positions[vi * 3 + 1] = ls.heightAt(wx, wz);
      positions[vi * 3 + 2] = lz;
      const c = ls.colorAt(wx, wz, tmpC);
      colors[vi * 3] = c.r; colors[vi * 3 + 1] = c.g; colors[vi * 3 + 2] = c.b;
      uvs[vi * 2] = wx / 24; uvs[vi * 2 + 1] = wz / 24;
      vi++;
    }
  }
  let ii = 0;
  for (let iz = 0; iz < tiles; iz++) {
    for (let ix = 0; ix < tiles; ix++) {
      const a = iz * n + ix; const b = a + 1; const c = a + n; const d = c + 1;
      indices[ii++] = a; indices[ii++] = c; indices[ii++] = b;
      indices[ii++] = b; indices[ii++] = c; indices[ii++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  g.computeVertexNormals();
  return g;
}

// One dressing chunk: instanced trunks, two canopy layers, rocks,
// small rocks. Chunk-local matrices (world offset on the group).
function dressingChunk(profile, ls, cx, cz, mats, geos) {
  const identity = seedIdentity(profile.planetKey);
  const items = scatterChunk(profile.seed, cx, cz)
    .filter((it) => !inDeepBasin(profile, it.x, it.z));
  const trees = items.filter((i) => i.kind === 'tree');
  const rocks = items.filter((i) => i.kind === 'rock');
  const small = items.filter((i) => i.kind === 'small-rock');
  const group = new THREE.Group();
  group.position.set(cx * SEED_CHUNK_M, 0, cz * SEED_CHUNK_M);
  const ox = cx * SEED_CHUNK_M;
  const oz = cz * SEED_CHUNK_M;

  const inst = (geo, mat, list, place) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, i) => {
      place(it, i);
      mesh.setMatrixAt(i, tmpM);
      mesh.setColorAt(i, tmpC);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  };

  inst(geos.trunk, mats.trunk, trees, (it) => {
    const y = ls.heightAt(it.x, it.z);
    tmpE.set(0, it.rot, 0); tmpQ.setFromEuler(tmpE);
    tmpV.set(it.x - ox, y + it.heightM * 0.32, it.z - oz);
    tmpS.set(it.scale, it.heightM * 0.64, it.scale);
    tmpM.compose(tmpV, tmpQ, tmpS);
    tmpC.set(identity.trunk);
  });
  // Lower canopy: broad cone; upper canopy: offset sphere crown —
  // two silhouettes, never one flat shape.
  inst(geos.canopy, mats.canopy, trees, (it) => {
    const y = ls.heightAt(it.x, it.z);
    tmpE.set(0, it.rot, 0); tmpQ.setFromEuler(tmpE);
    tmpV.set(it.x - ox, y + it.heightM * 0.78, it.z - oz);
    tmpS.set(it.scale * 1.5, it.heightM * 0.62, it.scale * 1.5);
    tmpM.compose(tmpV, tmpQ, tmpS);
    tmpC.copy(ls.blendAt(it.x, it.z).top.color).lerp(new THREE.Color(identity.canopy), 0.45);
  });
  inst(geos.crown, mats.canopy, trees, (it) => {
    const y = ls.heightAt(it.x, it.z);
    tmpE.set(0, it.rot * 1.7, 0); tmpQ.setFromEuler(tmpE);
    tmpV.set(it.x - ox, y + it.heightM * 1.02, it.z - oz);
    tmpS.set(it.scale * 0.95, it.scale * 0.8, it.scale * 0.95);
    tmpM.compose(tmpV, tmpQ, tmpS);
    tmpC.copy(ls.blendAt(it.x, it.z).top.color).lerp(new THREE.Color(identity.canopy), 0.65);
    tmpC.offsetHSL(0, 0.04, 0.04);
  });
  const rockPlace = (it) => {
    const y = ls.heightAt(it.x, it.z);
    tmpE.set(it.rot * 0.3, it.rot, it.rot * 0.2); tmpQ.setFromEuler(tmpE);
    tmpV.set(it.x - ox, y + it.heightM * 0.32, it.z - oz);
    tmpS.set(it.scale, it.heightM, it.scale * 0.85);
    tmpM.compose(tmpV, tmpQ, tmpS);
    tmpC.set(identity.rock).offsetHSL(0, 0, (it.rot % 0.12) - 0.06);
  };
  inst(geos.rock, mats.rock, rocks, rockPlace);
  inst(geos.rock, mats.rock, small, rockPlace);
  return group;
}

export default function PlanetLandscape({ profile, dressing = true }) {
  const { camera } = useThree();
  const groupRef = useRef();
  const chunksRef = useRef(new Map());
  const queueRef = useRef([]);
  const ls = useMemo(() => getLandscape(profile), [profile]);

  const shared = useMemo(() => {
    const identity = seedIdentity(profile.planetKey);
    // Identity wrap wears only when delivered ('existing'); missing
    // art keeps the fallback colour — no 404s, no white.
    const wrapMap = (surface) => {
      const w = seedWrapFor(profile.planetKey, surface);
      if (w.status !== 'existing' || !w.path) return null;
      const tex = new THREE.TextureLoader().load(w.path);
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const mats = {
      skin: new THREE.MeshStandardMaterial({
        vertexColors: true, roughness: 0.94, metalness: 0.05,
        map: wrapMap('ground'),
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }),
      trunk: new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.02, map: wrapMap('trunk') }),
      canopy: new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05, map: wrapMap('canopy'), flatShading: true }),
      rock: new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0.08, map: wrapMap('rock'), flatShading: true }),
    };
    const geos = {
      trunk: new THREE.CylinderGeometry(0.32, 0.5, 1, 7),
      canopy: new THREE.ConeGeometry(1, 1, 8),
      crown: new THREE.IcosahedronGeometry(1, 1),
      rock: new THREE.IcosahedronGeometry(0.72, 0),
    };
    return { mats, geos, identity };
  }, [profile]);

  useEffect(() => () => {
    for (const entry of chunksRef.current.values()) entry.geometry.dispose();
    chunksRef.current.clear();
    Object.values(shared.geos).forEach((g) => g.dispose());
    Object.values(shared.mats).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
  }, [shared]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const wanted = seedChunksAround(camera.position.x, camera.position.z);
    const wantedKeys = new Set(wanted.map((w) => w.key));
    const chunks = chunksRef.current;
    for (const [key, entry] of chunks) {
      if (!wantedKeys.has(key)) {
        group.remove(entry.group);
        entry.geometry.dispose();
        chunks.delete(key);
      }
    }
    const queue = queueRef.current.filter((k) => wantedKeys.has(k));
    for (const w of wanted) {
      if (!chunks.has(w.key) && !queue.includes(w.key)) queue.push(w.key);
    }
    queueRef.current = queue;
    let built = 0;
    while (queue.length && built < 2) {
      const key = queue.shift();
      if (chunks.has(key)) continue;
      const [cx, cz] = key.split(',').map(Number);
      const geometry = skinChunkGeometry(ls, cx, cz);
      const chunkGroup = new THREE.Group();
      const skin = new THREE.Mesh(geometry, shared.mats.skin);
      skin.position.set(cx * SEED_CHUNK_M, 0, cz * SEED_CHUNK_M);
      chunkGroup.add(skin);
      // Dressing rides the inner ring only (radius 1 of the skin's
      // 2): solid life where the walker is, haze beyond.
      const camCx = Math.floor(camera.position.x / SEED_CHUNK_M);
      const camCz = Math.floor(camera.position.z / SEED_CHUNK_M);
      if (dressing && Math.max(Math.abs(cx - camCx), Math.abs(cz - camCz)) <= 1) {
        chunkGroup.add(dressingChunk(profile, ls, cx, cz, shared.mats, shared.geos));
      }
      group.add(chunkGroup);
      chunks.set(key, {
        group: chunkGroup, geometry, cx, cz,
        dressed: !dressing || Math.max(Math.abs(cx - camCx), Math.abs(cz - camCz)) <= 1,
      });
      built++;
    }
    // A chunk built on the outer ring gains its dressing when the
    // walker closes in (one per frame, same budget discipline).
    const camCx2 = Math.floor(camera.position.x / SEED_CHUNK_M);
    const camCz2 = Math.floor(camera.position.z / SEED_CHUNK_M);
    for (const entry of chunks.values()) {
      if (entry.dressed) continue;
      if (Math.max(Math.abs(entry.cx - camCx2), Math.abs(entry.cz - camCz2)) <= 1) {
        entry.group.add(dressingChunk(profile, ls, entry.cx, entry.cz, shared.mats, shared.geos));
        entry.dressed = true;
        break;
      }
    }
  });

  return <group ref={groupRef} />;
}
