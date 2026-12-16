'use client';

// OuterForest — Aethelgard past the home disc (Dec 16 2026 seed
// upgrade). The ground already streamed endless, but the trees
// stopped at WORLD_R, so roaming out meant flat empty floor.
// Dressing chunks from the shared seed scatter now stream by region
// around the walker and evict behind (Earth 2 regionalization
// pattern); the home disc keeps its authored canopy, and collision
// reads the same scatter list (RainforestScene).
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AETHELGARD_WORLD_R } from '@/lib/aethelgard/canopy-data';
import {
  SEED_CHUNK_M, seedChunksAround, scatterChunk, seedIdentity,
} from '@/lib/planets/seed-world';

export default function OuterForest() {
  const { camera } = useThree();
  const groupRef = useRef();
  const chunksRef = useRef(new Map());
  const shared = useMemo(() => {
    const identity = seedIdentity('aethelgard');
    return {
      identity,
      mats: {
        trunk: new THREE.MeshStandardMaterial({ color: identity.trunk, roughness: 0.95 }),
        canopy: new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
        rock: new THREE.MeshStandardMaterial({ color: identity.rock, roughness: 0.95, flatShading: true }),
      },
      geos: {
        trunk: new THREE.CylinderGeometry(0.32, 0.55, 1, 7),
        canopy: new THREE.IcosahedronGeometry(1, 1),
        rock: new THREE.IcosahedronGeometry(0.72, 0),
      },
    };
  }, []);
  useEffect(() => () => {
    Object.values(shared.geos).forEach((g) => g.dispose());
    Object.values(shared.mats).forEach((m) => m.dispose());
    chunksRef.current.clear();
  }, [shared]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const camCx = Math.floor(camera.position.x / SEED_CHUNK_M);
    const camCz = Math.floor(camera.position.z / SEED_CHUNK_M);
    const wanted = seedChunksAround(camera.position.x, camera.position.z)
      .filter((w) => Math.max(Math.abs(w.cx - camCx), Math.abs(w.cz - camCz)) <= 1);
    const wantedKeys = new Set(wanted.map((w) => w.key));
    for (const [key, chunkGroup] of chunksRef.current) {
      if (!wantedKeys.has(key)) { group.remove(chunkGroup); chunksRef.current.delete(key); }
    }
    for (const w of wanted) {
      if (chunksRef.current.has(w.key)) continue;
      const items = scatterChunk('aethelgard', w.cx, w.cz)
        .filter((it) => Math.hypot(it.x, it.z) > AETHELGARD_WORLD_R);
      const chunkGroup = new THREE.Group();
      const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion();
      const e = new THREE.Euler(); const v = new THREE.Vector3();
      const sc = new THREE.Vector3(); const col = new THREE.Color();
      const inst = (geo, mat, list, place) => {
        if (!list.length) return;
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((it, i) => { place(it); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, col); });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.frustumCulled = false;
        chunkGroup.add(mesh);
      };
      const trees = items.filter((i) => i.kind === 'tree');
      inst(shared.geos.trunk, shared.mats.trunk, trees, (it) => {
        e.set(0, it.rot, 0); q.setFromEuler(e);
        v.set(it.x, it.heightM * 1.1, it.z);
        sc.set(it.scale * 1.6, it.heightM * 2.2, it.scale * 1.6);
        m4.compose(v, q, sc); col.set(shared.identity.trunk);
      });
      inst(shared.geos.canopy, shared.mats.canopy, trees, (it) => {
        e.set(0, it.rot * 1.7, 0); q.setFromEuler(e);
        v.set(it.x, it.heightM * 2.5, it.z);
        sc.set(it.scale * 2.6, it.scale * 2.0, it.scale * 2.6);
        m4.compose(v, q, sc);
        col.set(shared.identity.canopy).offsetHSL(0, 0, (it.rot % 0.1) - 0.05);
      });
      inst(shared.geos.rock, shared.mats.rock, items.filter((i) => i.kind !== 'tree'), (it) => {
        e.set(it.rot * 0.3, it.rot, 0); q.setFromEuler(e);
        v.set(it.x, it.heightM * 0.32, it.z);
        sc.set(it.scale, it.heightM, it.scale * 0.85);
        m4.compose(v, q, sc); col.set(shared.identity.rock);
      });
      group.add(chunkGroup);
      chunksRef.current.set(w.key, chunkGroup);
      break; // one chunk per frame
    }
  });
  return <group ref={groupRef} />;
}
