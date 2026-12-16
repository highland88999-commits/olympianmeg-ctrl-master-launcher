'use client';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  aethelgardWindAt, canopySway, leafClusterTexture,
} from '@/lib/aethelgard/cgi';
import { aethelgardCanopyData, AETHELGARD_GREENS } from '@/lib/aethelgard/canopy-data';

// AETHELGARD canopy — three instanced forest layers for a dense rainforest:
//   emergent  — very tall kapok-like trees with buttress roots (36)
//   canopy    — mid layer closing the roof (150)
//   understory— small trees + palms in the gloom (130)
// Trunks, buttresses, and foliage blobs are separate InstancedMeshes with
// per-instance color variation. Layout is seeded (mulberry32) so the forest
// is identical on every load.
//
// CGI pass (Nov 15, 2026): a fourth layer of instanced LEAF CARDS —
// crossed planes wearing the seeded leaf-cluster cutout texture, so the
// roof reads as leaves, not just smooth blobs — and the whole crown
// mass SWAYS on the canopy breeze (pure clock function, crowns move,
// trunks don't — the way real trees look in wind).

function useInstances(ref, items, apply) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      apply(o, c, it, i);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (m.instanceColor || it.colorIdx !== undefined) m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [ref, items, apply]);
}

// crossed-quad leaf-card geometry (two intersecting planes, 1×1)
function leafCardGeometry() {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([
    -0.5, 0, 0,   0.5, 0, 0,   0.5, 1, 0,   -0.5, 0, 0,   0.5, 1, 0,   -0.5, 1, 0,
    0, 0, -0.5,   0, 0, 0.5,   0, 1, 0.5,   0, 0, -0.5,   0, 1, 0.5,   0, 1, -0.5,
  ]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  const uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export default function Canopy() {
  const trunkRef = useRef();
  const buttressRef = useRef();
  const blobRef = useRef();
  const leafRef = useRef();
  const leafGeo = useMemo(leafCardGeometry, []);
  const leafTex = useMemo(() => leafClusterTexture('aethelgard-leaf'), []);
  const swayObj = useMemo(() => new THREE.Object3D(), []);

  const data = useMemo(() => aethelgardCanopyData(), []);

  const applyTrunk = useMemo(() => (o, c, it) => {
    o.position.set(it.x, it.h / 2, it.z);
    o.rotation.set(0, it.rot, 0);
    o.scale.set(it.r / 0.6, it.h / 20, it.r / 0.6);
    c.set(it.tint === 0 ? '#5a4632' : it.tint === 1 ? '#4c3a28' : '#3d3021');
  }, []);

  const applyButtress = useMemo(() => (o, c, it) => {
    o.position.set(it.x, it.s * 0.9, it.z);
    o.rotation.set(0, it.rot, 0.5);
    o.scale.set(0.5, it.s / 3, 1.4);
    c.set('#5a4632');
  }, []);

  const applyBlob = useMemo(() => (o, c, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, 0, 0);
    o.scale.set(it.s, it.s * 0.62, it.s);
    c.set(AETHELGARD_GREENS[it.colorIdx]).multiplyScalar(it.colorMul);
  }, []);

  const applyLeafCard = useMemo(() => (o, c, it) => {
    o.position.set(it.x, it.y, it.z);
    o.rotation.set(0, it.rot, 0);
    o.scale.set(it.s, it.s, it.s);
    c.set(AETHELGARD_GREENS[it.colorIdx]).multiplyScalar(it.colorMul);
  }, []);

  useInstances(trunkRef, data.trunks, applyTrunk);
  useInstances(buttressRef, data.buttresses, applyButtress);
  useInstances(blobRef, data.blobs, applyBlob);
  useInstances(leafRef, data.leafCards, applyLeafCard);

  // Crown sway on the canopy breeze: crowns drift laterally, trunks
  // stay planted. Leaf cards sway wider (they hang free); blobs
  // sway by crown height. Pure clock function — same instant, same
  // forest on every phone.
  useFrame(() => {
    const now = Date.now();
    const wind = aethelgardWindAt(now);
    const o = swayObj;
    const blobs = blobRef.current;
    if (blobs) {
      for (let i = 0; i < data.blobs.length; i++) {
        const it = data.blobs[i];
        const s = canopySway(i * 1.7, now, wind, Math.min(1, it.y / 48));
        o.position.set(it.x + s.x, it.y, it.z + s.z);
        o.rotation.set(0, 0, 0);
        o.scale.set(it.s, it.s * 0.62, it.s);
        o.updateMatrix();
        blobs.setMatrixAt(i, o.matrix);
      }
      blobs.instanceMatrix.needsUpdate = true;
    }
    const cards = leafRef.current;
    if (cards) {
      for (let i = 0; i < data.leafCards.length; i++) {
        const it = data.leafCards[i];
        const s = canopySway(it.phase, now, wind, 1);
        o.position.set(it.x + s.x * 1.6, it.y + s.z * 0.3, it.z + s.z * 1.6);
        o.rotation.set(s.z * 0.03, it.rot, s.x * 0.03);
        o.scale.set(it.s, it.s, it.s);
        o.updateMatrix();
        cards.setMatrixAt(i, o.matrix);
      }
      cards.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* trunks: tapered cylinders, unit height 20 scaled per tree */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, data.trunks.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.55, 0.85, 20, 7]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      {/* buttress roots: flattened angled boxes flaring from emergent bases */}
      <instancedMesh ref={buttressRef} args={[undefined, undefined, data.buttresses.length]} frustumCulled={false}>
        <boxGeometry args={[1, 3, 0.5]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      {/* foliage blobs: squashed icosahedra, flat shaded */}
      <instancedMesh ref={blobRef} args={[undefined, undefined, data.blobs.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </instancedMesh>
      {/* leaf cards: crossed planes wearing the seeded leaf-cluster
          cutout texture — the roof reads as leaves, not smooth blobs */}
      <instancedMesh ref={leafRef} args={[undefined, undefined, data.leafCards.length]} frustumCulled={false}
        geometry={leafGeo}>
        <meshStandardMaterial map={leafTex} alphaTest={0.35} roughness={0.9}
          side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}
