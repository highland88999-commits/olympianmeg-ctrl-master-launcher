// components/ships/ShipGlowFx.jsx
// SHIP GLOW FX — procedural visual-boost pieces shared by the
// three ships, the Venus ports and the airlock frames (Dec 15,
// 2026, staged, no push). No art required:
//
//  · RunningLights — one InstancedMesh per ship/port, basic
//    material toneMapped:false fog:false, blink through
//    instanceColor (port red / starboard green / white strobe /
//    gold strip; house convention port = -Z, from the Placeus
//    spec). FLAGGED: toneMapped:false reads brighter than the
//    unified 1.0 emissive max at the same colour — Merlin's
//    call (plan section C), colours stay <= 1.
//  · FarHalo — additive sprite, ship-tinted, fog:false, opacity
//    ramps in with distance, scale holds a minimum screen size
//    (lib/ships/glow.js FAR_HALO). Local to ships — no shared
//    beacon registry (the planets round owns that side).
//  · EngineCore — additive cone inside an exhaust/jet/reactor
//    plume so the flame has a bright heart. Same toneMapped
//    flag as the running lights; opacity stays <= 0.55.
//  · useExteriorLights — registers a ship/port/airlock's point
//    lights with the lib gate (nearest ship 2 + nearest port 2
//    + nearest airlock 1, visible=false beyond 300 m) and runs
//    the gate update from this component's useFrame.
//
// None of these intercept clicks: raycast is disabled, so
// click-to-enter / click-to-build keep hitting the hull and
// platform exactly as before.

'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  RUNNING_LIGHT_COLORS,
  runningLightBrightness,
  haloOpacity,
  haloWorldSize,
  registerExteriorLights,
  updateExteriorLightGate,
} from '../../lib/ships/glow';

const NO_RAYCAST = () => null;

/**
 * Register this component's exterior point lights with the
 * distance gate + nearest-only cap, and drive the gate.
 * `lightRefs` is an array of refs to <pointLight> elements;
 * `groupRef` anchors the distance. Registration re-runs only
 * when the id changes (lights are stable elements).
 */
export function useExteriorLights(id, kind, groupRef, lightRefs) {
  useEffect(() => {
    if (!groupRef.current) return undefined;
    const lights = lightRefs.map((r) => r.current).filter(Boolean);
    return registerExteriorLights(id, kind, groupRef.current, lights);
    // lightRefs is a fresh array per render; the refs inside are
    // stable, so id/kind are the real dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, kind]);
  useFrame((state) => {
    updateExteriorLightGate(state.camera.position);
  });
}

/**
 * Instanced running lights. `points`: [{ position: [x,y,z],
 * kind: 'port'|'starboard'|'strobe'|'gold', size? }] in the
 * parent group's local units; `size` is the default sphere
 * radius in those units. Blink writes instanceColor per frame
 * (tens of instances — negligible) with preallocated temps.
 */
export function RunningLights({ points, size = 1 }) {
  const meshRef = useRef(null);
  const baseColors = useMemo(
    () => points.map((pt) => new THREE.Color(RUNNING_LIGHT_COLORS[pt.kind] || '#ffffff')),
    [points],
  );
  const tmpColor = useMemo(() => new THREE.Color(), []);
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    points.forEach((pt, i) => {
      const r = pt.size || size;
      pos.set(pt.position[0], pt.position[1], pt.position[2]);
      scl.set(r, r, r);
      m.compose(pos, q, scl);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, baseColors[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [points, size, baseColors]);
  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh || !mesh.instanceColor) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < points.length; i++) {
      tmpColor.copy(baseColors[i]).multiplyScalar(runningLightBrightness(points[i].kind, t));
      mesh.setColorAt(i, tmpColor);
    }
    mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, points.length]}
      frustumCulled={false}
      raycast={NO_RAYCAST}
    >
      <sphereGeometry args={[1, 10, 10]} />
      <meshBasicMaterial toneMapped={false} fog={false} />
    </instancedMesh>
  );
}

// One shared radial-gradient texture for every halo sprite.
let haloTexture = null;
function getHaloTexture() {
  if (haloTexture) return haloTexture;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  haloTexture = new THREE.CanvasTexture(c);
  haloTexture.colorSpace = THREE.SRGBColorSpace;
  return haloTexture;
}

/**
 * Far halo sprite at `position` (local), tinted `color`, for a
 * body of local `radius`. Opacity ramps in past 120 m; world
 * size holds the minimum screen clamp (converted back to local
 * units through the parent group's world scale, so docked
 * ships at render scale 0.2-1 all read the same from afar).
 */
export function FarHalo({ position = [0, 0, 0], radius, color }) {
  const spriteRef = useRef(null);
  const materialRef = useRef(null);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpScale = useMemo(() => new THREE.Vector3(), []);
  const tex = useMemo(() => getHaloTexture(), []);
  useFrame((state) => {
    const sprite = spriteRef.current;
    const material = materialRef.current;
    if (!sprite || !material) return;
    sprite.getWorldPosition(tmpPos);
    const dist = tmpPos.distanceTo(state.camera.position);
    material.opacity = haloOpacity(dist);
    if (material.opacity <= 0) {
      sprite.visible = false;
      return;
    }
    sprite.visible = true;
    // Parent world scale only — the sprite's own scale is what
    // we are solving for, so it must not feed back in.
    if (sprite.parent) sprite.parent.getWorldScale(tmpScale);
    const worldScale = Math.max(0.0001, tmpScale.x);
    // World radius of the body = local radius x parent scale;
    // the sprite's own scale is in local units.
    const size = haloWorldSize(radius * worldScale, dist) / worldScale;
    sprite.scale.set(size, size, 1);
  });
  if (!tex) return null;
  return (
    <sprite ref={spriteRef} position={position} raycast={NO_RAYCAST}>
      <spriteMaterial
        ref={materialRef}
        map={tex}
        color={color}
        transparent
        opacity={0}
        depthWrite={false}
        fog={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
}

/**
 * Additive core cone inside a plume: bright heart of the
 * exhaust/jet/reactor. `rotation` aims the cone tip (default
 * +Y; ships rotate it aft). Gentle opacity flicker, phase-
 * offset per instance so plumes never pulse in lockstep.
 */
export function EngineCore({ position = [0, 0, 0], rotation = [0, 0, 0], radius, length, color, opacity = 0.5, phase = 0 }) {
  const materialRef = useRef(null);
  useFrame((state) => {
    const material = materialRef.current;
    if (!material) return;
    const t = state.clock.elapsedTime;
    material.opacity = opacity * (0.88 + 0.12 * Math.sin(t * 9 + phase));
  });
  return (
    <mesh position={position} rotation={rotation} raycast={NO_RAYCAST}>
      <coneGeometry args={[radius, length, 24, 1, true]} />
      <meshBasicMaterial
        ref={materialRef}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        fog={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
