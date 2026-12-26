'use client';

// TieFleet — 50 TIE fighters per Erebus universe (Merlin, Dec 26
// 2026), the EXACT hub model (panel-fighter.glb via TIE_MODEL_URL =
// lib/hub-flight FIGHTER_URL), instanced for phone performance:
// the GLB loads once, each of its meshes becomes ONE InstancedMesh
// with 50 instances sharing geometry + material — a handful of draw
// calls for the whole fleet, no per-ship objects. Lasers are one
// instanced pool; explosions one instanced sphere set. Combat math
// is lib/erebus/tie-combat.js. No gold: kills pay nothing.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  TIE_MODEL_URL, TIE_YAW_FIX, TIE_COUNT, TIE_WINGSPAN,
  createCombat, stepCombat, playerFire, combatSummary, headingVector,
} from '@/lib/erebus/tie-combat';

const MAX_LASERS = 220;

export default function TieFleet({ universe, flightRef, fireRef, onSummary, onEvent, reduced }) {
  const groupRef = useRef(null);
  const combatRef = useRef(null);
  const partsRef = useRef([]); // [{mesh: InstancedMesh, local: Matrix4}]
  const lasersRef = useRef(null);
  const boomRef = useRef(null);
  const summaryAt = useRef(0);
  const [ready, setReady] = useState(false);
  const scratch = useMemo(() => ({
    m: new THREE.Matrix4(), local: new THREE.Matrix4(),
    pos: new THREE.Vector3(), quat: new THREE.Quaternion(),
    scale: new THREE.Vector3(1, 1, 1), look: new THREE.Matrix4(),
    up: new THREE.Vector3(0, 1, 0), zero: new THREE.Vector3(),
    dir: new THREE.Vector3(), color: new THREE.Color(),
  }), []);

  // Fresh fleet per universe.
  useEffect(() => {
    combatRef.current = createCombat(universe.seed);
    if (onSummary) onSummary(combatSummary(combatRef.current));
  }, [universe, onSummary]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
          import('three/examples/jsm/loaders/GLTFLoader.js'),
          import('three/examples/jsm/libs/meshopt_decoder.module.js'),
        ]);
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync(TIE_MODEL_URL);
        if (!alive || !groupRef.current) return;
        const scene = gltf.scene;
        scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(scene);
        const size = new THREE.Vector3(); box.getSize(size);
        const center = new THREE.Vector3(); box.getCenter(center);
        const fit = TIE_WINGSPAN / Math.max(size.x, size.y, size.z, 1e-6);
        // Normalise like the hub: centred, wingspan fitted, yaw fix.
        const root = new THREE.Matrix4()
          .makeRotationY(TIE_YAW_FIX)
          .multiply(new THREE.Matrix4().makeScale(fit, fit, fit))
          .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));
        const parts = [];
        scene.traverse((o) => {
          if (!o.isMesh) return;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            m.fog = false;
            if ('emissive' in m) {
              if (m.map && !m.emissiveMap) {
                m.emissiveMap = m.map;
                m.emissiveMap.wrapS = THREE.MirroredRepeatWrapping;
                m.emissiveMap.wrapT = THREE.MirroredRepeatWrapping;
              }
              m.emissive.set(0xf2f5fa);
              m.emissiveIntensity = 0.55; // glow floor, never fully dark
            }
            if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0.2, 0.25);
            m.needsUpdate = true;
          }
          const im = new THREE.InstancedMesh(o.geometry, o.material, TIE_COUNT);
          im.frustumCulled = false;
          im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          const local = new THREE.Matrix4().multiplyMatrices(root, o.matrixWorld);
          groupRef.current.add(im);
          parts.push({ mesh: im, local });
        });
        partsRef.current = parts;
        setReady(true);
      } catch {
        // Fleet dressing fails soft: combat state still runs, HUD says so.
        if (onEvent) onEvent({ type: 'model-failed' });
      }
    })();
    return () => {
      alive = false;
      for (const p of partsRef.current) {
        p.mesh.geometry?.dispose();
        p.mesh.removeFromParent();
      }
      partsRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, rawDt) => {
    const combat = combatRef.current;
    if (!combat) return;
    const dt = Math.min(0.05, rawDt || 0.016);
    const f = flightRef.current;
    const dir = headingVector(f.yaw, f.pitch);
    if (fireRef && fireRef.current) {
      playerFire(combat, { x: f.pos.x + dir.x * 4, y: f.pos.y + dir.y * 4, z: f.pos.z + dir.z * 4 }, dir);
    }
    const events = stepCombat(combat, { pos: f.pos }, reduced ? dt * 0.6 : dt);
    for (const ev of events) if (onEvent) onEvent(ev);
    if (state.clock.elapsedTime - summaryAt.current > 0.25) {
      summaryAt.current = state.clock.elapsedTime;
      if (onSummary) onSummary(combatSummary(combat));
    }

    const s = scratch;
    // Fleet instances.
    for (const part of partsRef.current) {
      combat.ties.forEach((tie, i) => {
        if (!tie.alive) {
          s.m.makeScale(0, 0, 0);
          part.mesh.setMatrixAt(i, s.m);
          return;
        }
        const v = headingVector(tie.heading, tie.pitch);
        s.dir.set(v.x, v.y, v.z);
        s.look.lookAt(s.dir, s.zero, s.up);
        s.quat.setFromRotationMatrix(s.look);
        s.pos.set(tie.pos.x, tie.pos.y, tie.pos.z);
        s.m.compose(s.pos, s.quat, s.scale);
        s.local.multiplyMatrices(s.m, part.local);
        part.mesh.setMatrixAt(i, s.local);
      });
      part.mesh.instanceMatrix.needsUpdate = true;
    }
    // Lasers: player cyan-white, TIE green — one instanced pool.
    const lasers = lasersRef.current;
    if (lasers) {
      combat.lasers.slice(0, MAX_LASERS).forEach((laser, i) => {
        s.dir.set(laser.vel.x, laser.vel.y, laser.vel.z).normalize();
        s.look.lookAt(s.dir, s.zero, s.up);
        s.quat.setFromRotationMatrix(s.look);
        s.pos.set(laser.pos.x, laser.pos.y, laser.pos.z);
        s.scale.set(1, 1, 1);
        s.m.compose(s.pos, s.quat, s.scale);
        lasers.setMatrixAt(i, s.m);
        lasers.setColorAt(i, s.color.set(laser.from === 'player' ? '#a5f3fc' : '#4ade80'));
      });
      lasers.count = Math.min(combat.lasers.length, MAX_LASERS);
      lasers.instanceMatrix.needsUpdate = true;
      if (lasers.instanceColor) lasers.instanceColor.needsUpdate = true;
    }
    // Explosions.
    const boom = boomRef.current;
    if (boom) {
      combat.ties.forEach((tie, i) => {
        const k = tie.explosion > 0 ? 1 - tie.explosion / 1.4 : 0;
        const sc = tie.explosion > 0 ? 2 + k * 16 : 0;
        s.pos.set(tie.pos.x, tie.pos.y, tie.pos.z);
        s.quat.identity();
        s.scale.set(sc, sc, sc);
        s.m.compose(s.pos, s.quat, s.scale);
        boom.setMatrixAt(i, s.m);
      });
      boom.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef}>
      <instancedMesh ref={lasersRef} args={[undefined, undefined, MAX_LASERS]} frustumCulled={false}>
        <boxGeometry args={[0.22, 0.22, 5]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={boomRef} args={[undefined, undefined, TIE_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 14, 14]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0.75}
          blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </instancedMesh>
      {!ready && null}
    </group>
  );
}
