'use client';

// NanoSwarm — nanobots assemble the hub (Merlin, Dec 16 2026).
// v2 visibility repair (his footage: bots invisible, hub struggling,
// reload loop): the plates alone were too tiny/far to read, so each
// bot now also carries an additive glow point and a short trail line
// behind its stream — streams read at phone distance while plates
// stay tiny. Wireframe silhouettes of Earth/Mars/sun/towers fade in
// with assembly progress so the shapes being built are visible.
// One InstancedMesh + one Points + one LineSegments; math in
// lib/nano-loading.js. Hub_intro only; zero freeroam cost. The heavy
// hub vista mounts in staggered tiers AFTER assembly (HomeScene), so
// this swarm renders against sky + silhouettes, not the full scene.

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

function glowTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function NanoSwarm({ active }) {
  const meshRef = useRef(null);
  const glowRef = useRef(null);
  const trailRef = useRef(null);
  const wireMatsRef = useRef([]);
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
  const glowTex = useMemo(glowTexture, []);
  const colours = useMemo(() => {
    const byKind = Object.fromEntries(Object.entries(NANO_COLOURS).map(([k, v]) => [k, new THREE.Color(v)]));
    return swarm.map((b) => byKind[b.kind] || byKind.red);
  }, [swarm]);
  // Glow + trail buffers, written per frame (positions only; colours
  // are static, trail tails black so additive blending fades them).
  const glowGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, swarm.length) * 3), 3));
    const cols = new Float32Array(Math.max(1, swarm.length) * 3);
    colours.forEach((c, i) => { cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; });
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }, [swarm, colours]);
  const trailGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, swarm.length) * 6), 3));
    const cols = new Float32Array(Math.max(1, swarm.length) * 6);
    colours.forEach((c, i) => {
      cols[i * 6] = c.r * 0.85; cols[i * 6 + 1] = c.g * 0.85; cols[i * 6 + 2] = c.b * 0.85;
    });
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  }, [swarm, colours]);

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh || !active || !swarm.length) return;
    if (startRef.current === null) {
      startRef.current = performance.now();
      colours.forEach((c, i) => mesh.setColorAt(i, c));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (typeof window !== 'undefined') {
        window.__olympusNano = { bots: swarm.length, startedAt: startRef.current, progress: 0 };
      }
    }
    const t = performance.now() - startRef.current;
    const progress = Math.min(1, t / NANO_DURATION_MS);
    if (typeof window !== 'undefined' && window.__olympusNano) {
      window.__olympusNano.progress = progress;
    }
    const glowPos = glowGeo.attributes.position.array;
    const trailPos = trailGeo.attributes.position.array;
    for (let i = 0; i < swarm.length; i += 1) {
      const bot = swarm[i];
      const s = botStateAt(bot, t, NANO_DURATION_MS);
      dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
      dummy.rotation.set(bot.phase, bot.phase * 1.3, 0);
      const sc = Math.max(0.0001, s.scale * 1.15);
      dummy.scale.set(sc, sc, sc * 0.32);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      glowPos[i * 3] = s.pos[0]; glowPos[i * 3 + 1] = s.pos[1]; glowPos[i * 3 + 2] = s.pos[2];
      // Trail: from the bot back along its stream direction; length
      // peaks mid-flight and collapses once fitted.
      const dx = bot.target[0] - bot.start[0];
      const dy = bot.target[1] - bot.start[1];
      const dz = bot.target[2] - bot.start[2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const trail = s.fitted ? 0.4 : 3.2;
      trailPos[i * 6] = s.pos[0]; trailPos[i * 6 + 1] = s.pos[1]; trailPos[i * 6 + 2] = s.pos[2];
      trailPos[i * 6 + 3] = s.pos[0] - (dx / len) * trail;
      trailPos[i * 6 + 4] = s.pos[1] - (dy / len) * trail;
      trailPos[i * 6 + 5] = s.pos[2] - (dz / len) * trail;
    }
    mesh.instanceMatrix.needsUpdate = true;
    glowGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.position.needsUpdate = true;
    // Silhouettes assemble with progress, then hand over to the real
    // scene as the bots dissolve.
    const wireOpacity = 0.34 * Math.min(1, progress * 1.6) * (progress > 0.9 ? Math.max(0, 1 - (progress - 0.9) * 10) : 1);
    for (const m of wireMatsRef.current) {
      if (m) m.opacity = wireOpacity;
    }
  });

  if (!active || !swarm.length) return null;
  const wireMat = (color) => (
    <meshBasicMaterial
      ref={(m) => { if (m && !wireMatsRef.current.includes(m)) wireMatsRef.current.push(m); }}
      color={color} wireframe transparent opacity={0} fog={false} toneMapped={false} depthWrite={false}
    />
  );
  return (
    <group>
      {/* Assembling silhouettes: the shapes the bots are building. */}
      <mesh position={[EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z]} renderOrder={38}>
        <sphereGeometry args={[EARTH_RADIUS + 0.6, 24, 16]} />
        {wireMat('#f5c542')}
      </mesh>
      <mesh position={[MARS_CENTER.x, MARS_CENTER.y, MARS_CENTER.z]} renderOrder={38}>
        <sphereGeometry args={[MARS_RADIUS + 0.6, 20, 14]} />
        {wireMat('#ff7a4d')}
      </mesh>
      <mesh position={[SUN_CENTER.x, SUN_CENTER.y, SUN_CENTER.z]} renderOrder={38}>
        <sphereGeometry args={[16, 18, 12]} />
        {wireMat('#ffd94d')}
      </mesh>
      {GOD_TOWER_SPOTS.map((spot) => (
        <mesh key={spot.god} position={[spot.pos[0], spot.pos[1] - 23, spot.pos[2]]} renderOrder={38}>
          <boxGeometry args={[6.4, 46, 6.4]} />
          {wireMat('#7fd4ff')}
        </mesh>
      ))}
      <instancedMesh ref={meshRef} args={[undefined, undefined, swarm.length]} frustumCulled={false} renderOrder={40}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial map={texture || undefined} transparent opacity={0.96} fog={false} toneMapped={false} />
      </instancedMesh>
      <points ref={glowRef} geometry={glowGeo} frustumCulled={false} renderOrder={41}>
        <pointsMaterial
          size={2.4} sizeAttenuation map={glowTex || undefined} vertexColors
          transparent opacity={0.9} depthWrite={false}
          blending={THREE.AdditiveBlending} fog={false} toneMapped={false}
        />
      </points>
      <lineSegments ref={trailRef} geometry={trailGeo} frustumCulled={false} renderOrder={39}>
        <lineBasicMaterial
          vertexColors transparent opacity={0.75} depthWrite={false}
          blending={THREE.AdditiveBlending} fog={false} toneMapped={false}
        />
      </lineSegments>
    </group>
  );
}
