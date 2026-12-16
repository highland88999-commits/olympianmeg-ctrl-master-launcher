'use client';

// NanoSwarm — red + silver nanobots assemble the hub (Merlin,
// Dec 16 2026). One InstancedMesh, instance colours split red /
// silver, procedural plate texture (segment lines + glow eye) so no
// asset waits on the graphics package — returned bot art drops in
// at public/textures/nano/ and swaps the map. Math lives in
// lib/nano-loading.js (surface sampling, crawl flow, stagger,
// dissolve). Renders only during hub_intro; unmounts itself after
// the dissolve so freeroam pays zero per-frame cost.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  NANO_DURATION_MS, NANO_COLOURS,
  botStateAt, buildSwarm, hubNanoTargets, nanoBotCount, nanoEnv, nanoRng,
} from '@/lib/nano-loading';
import { EARTH_CENTER, EARTH_RADIUS, MARS_CENTER, MARS_RADIUS } from '@/lib/god-orbits';
import { GOD_TOWER_SPOTS } from '@/lib/home-positions';
import { SUN_CENTER } from '@/lib/omega-arch';
import { HUB_LANDING_POS } from '@/lib/hub-landing-spot';

function plateTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f4f7'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(20,24,32,0.55)'; g.lineWidth = 3;
  g.strokeRect(3, 3, 58, 58);
  g.beginPath(); g.moveTo(3, 32); g.lineTo(61, 32); g.stroke();
  g.beginPath(); g.moveTo(32, 3); g.lineTo(32, 61); g.stroke();
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 13);
  grad.addColorStop(0, 'rgba(140,240,255,1)');
  grad.addColorStop(1, 'rgba(140,240,255,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(32, 32, 13, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function NanoSwarm({ active }) {
  const meshRef = useRef(null);
  const startRef = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const swarm = useMemo(() => {
    const count = nanoBotCount(nanoEnv());
    if (!count) return [];
    const rng = nanoRng(20261216);
    const targets = hubNanoTargets(count, {
      earth: [EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z],
      earthRadius: EARTH_RADIUS + 0.6,
      mars: [MARS_CENTER.x, MARS_CENTER.y, MARS_CENTER.z],
      marsRadius: MARS_RADIUS + 0.6,
      sun: [SUN_CENTER.x, SUN_CENTER.y, SUN_CENTER.z],
      sunRadius: 16,
      towers: GOD_TOWER_SPOTS.map((s) => [s.pos[0], s.pos[1] - 23, s.pos[2]]),
    }, rng);
    // Spawn shell sits out in the scene, never on the camera:
    // bots stream past at tiny scale instead of filling the screen.
    return buildSwarm(targets, [HUB_LANDING_POS[0], HUB_LANDING_POS[1] + 6, HUB_LANDING_POS[2] - 55], rng, 22);
  }, []);
  const texture = useMemo(plateTexture, []);
  const colours = useMemo(() => {
    const byKind = Object.fromEntries(Object.entries(NANO_COLOURS).map(([k, v]) => [k, new THREE.Color(v)]));
    return swarm.map((b) => byKind[b.kind] || byKind.red);
  }, [swarm]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh || !active || !swarm.length) return;
    if (startRef.current === null) {
      startRef.current = performance.now();
      colours.forEach((c, i) => mesh.setColorAt(i, c));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (typeof window !== 'undefined') {
        window.__olympusNano = { bots: swarm.length, startedAt: startRef.current };
      }
    }
    const t = performance.now() - startRef.current;
    for (let i = 0; i < swarm.length; i += 1) {
      const s = botStateAt(swarm[i], t, NANO_DURATION_MS);
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(swarm[i].phase, swarm[i].phase * 1.3, 0);
      const sc = Math.max(0.0001, s.scale * 0.6);
      dummy.scale.set(sc, sc, sc * 0.32);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (!active || !swarm.length) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, swarm.length]}
      frustumCulled={false}
      renderOrder={40}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial map={texture || undefined} transparent opacity={0.96} fog={false} toneMapped={false} />
    </instancedMesh>
  );
}
