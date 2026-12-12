'use client';

// components/alien-predator/shared-scene.jsx — shared 3D building
// blocks for Alien / Predator / Crossover: wrap materials with
// procedural fallbacks, the hosted GLB creature models posed by the
// extended Kombat pose driver, portal frames and canvas signs.
// No drei Text (a suspending label must never hide the world).

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { attachGlbFighter } from '@/lib/kombat/glb-fighter';
import { alienPredatorWrapFor } from '@/lib/alien-predator/wraps';

const TEX_CACHE = new Map();

function hashCode(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Procedural placeholder texture: patterned, never bare white/magenta. */
function fallbackTexture(surfaceId, fallback) {
  const key = `fallback:${surfaceId}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fallback;
  ctx.fillRect(0, 0, 256, 256);
  const seed = hashCode(surfaceId);
  // Panel seams + rivets + wear speckle, deterministic per surface.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i += 1) {
    ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 90; i += 1) {
    const x = (seed * (i + 7) * 37) % 256;
    const y = (seed * (i + 13) * 53) % 256;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 26; i += 1) {
    const x = (seed * (i + 3) * 71) % 256;
    const y = (seed * (i + 11) * 29) % 256;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + (i % 5) * 4, 4 + (i % 3) * 3, i, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  TEX_CACHE.set(key, tex);
  return tex;
}

function useWrapTexture(surfaceId) {
  const entry = alienPredatorWrapFor(surfaceId);
  const [tex, setTex] = useState(() => TEX_CACHE.get(surfaceId) || null);
  useEffect(() => {
    if (TEX_CACHE.has(surfaceId)) {
      setTex(TEX_CACHE.get(surfaceId));
      return undefined;
    }
    if (!entry.path) return undefined;
    let alive = true;
    new THREE.TextureLoader().load(
      entry.path,
      (loaded) => {
        loaded.wrapS = THREE.MirroredRepeatWrapping;
        loaded.wrapT = THREE.MirroredRepeatWrapping;
        loaded.colorSpace = THREE.SRGBColorSpace;
        TEX_CACHE.set(surfaceId, loaded);
        if (alive) setTex(loaded);
      },
      undefined,
      () => {
        // Art not delivered yet (or missing): procedural fallback.
        const fb = fallbackTexture(surfaceId, entry.fallback);
        TEX_CACHE.set(surfaceId, fb);
        if (alive) setTex(fb);
      },
    );
    return () => { alive = false; };
  }, [surfaceId, entry.path, entry.fallback]);
  return tex || fallbackTexture(surfaceId, entry.fallback);
}

/** A surface material wearing its package wrap or procedural fallback. */
export function WrapMaterial({
  surfaceId, roughness = 0.88, metalness = 0.08,
  emissive, emissiveIntensity = 0, transparent = false, opacity = 1, side,
}) {
  const tex = useWrapTexture(surfaceId);
  return (
    <meshStandardMaterial
      map={tex}
      roughness={roughness}
      metalness={metalness}
      emissive={emissive || '#8a979e'}
      emissiveMap={tex}
      emissiveIntensity={emissive ? emissiveIntensity : 0.34}
      transparent={transparent}
      opacity={opacity}
      side={side}
    />
  );
}

export function SurfBox({ surfaceId, position, size, rotation, ...mat }) {
  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <WrapMaterial surfaceId={surfaceId} {...mat} />
    </mesh>
  );
}

export function SurfCylinder({ surfaceId, position, args, rotation, ...mat }) {
  return (
    <mesh position={position} rotation={rotation}>
      <cylinderGeometry args={args} />
      <WrapMaterial surfaceId={surfaceId} {...mat} />
    </mesh>
  );
}

export function SurfPlane({ surfaceId, position, size, rotation, repeat, ...mat }) {
  const tex = useWrapTexture(surfaceId);
  const map = useMemo(() => {
    if (!repeat) return tex;
    const clone = tex.clone();
    clone.needsUpdate = true;
    clone.repeat.set(repeat[0], repeat[1]);
    return clone;
  }, [tex, repeat]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={map} roughness={0.92} metalness={0.04} emissive="#8a979e" emissiveMap={map} emissiveIntensity={0.3} {...mat} />
    </mesh>
  );
}

/** Canvas sign board — readable words without drei Text. */
export function SignBoard({ text, position, rotation, width = 6, accent = '#e8a35c' }) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#10181d';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#f2ead8';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66, 470);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, accent]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, width / 4]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

/** Walk-through realm portal: themed frame, dark centre, no tap needed. */
export function PortalFrame({ surfaceId, position, rotationY = 0, accent = '#7ac74f', label }) {
  const shimmerRef = useRef(null);
  useFrame((state) => {
    if (!shimmerRef.current) return;
    const t = state.clock.elapsedTime;
    shimmerRef.current.material.opacity = 0.32 + Math.sin(t * 2.1) * 0.1;
    shimmerRef.current.rotation.z = Math.sin(t * 0.7) * 0.04;
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <SurfBox surfaceId={surfaceId} position={[-2.1, 2.6, 0]} size={[0.7, 5.2, 0.7]} />
      <SurfBox surfaceId={surfaceId} position={[2.1, 2.6, 0]} size={[0.7, 5.2, 0.7]} />
      <SurfBox surfaceId={surfaceId} position={[0, 5.35, 0]} size={[4.9, 0.7, 0.7]} />
      <mesh ref={shimmerRef} position={[0, 2.6, 0]}>
        <planeGeometry args={[3.5, 5.2]} />
        <meshBasicMaterial color={accent} transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 2.8, 1.2]} intensity={14} distance={16} color={accent} />
      {label ? <SignBoard text={label} position={[0, 6.15, 0.45]} width={5.4} accent={accent} /> : null}
    </group>
  );
}

const MODEL_IDS = {
  alien: 'xenomorph',
  predator: 'predator',
  human: 'ellen-ripley',
  marine: 'space-marine',
};

function FallbackBody({ species, height }) {
  const dark = species === 'alien' ? '#14181c' : species === 'predator' ? '#4a3a28' : '#3a4f7d';
  const accent = species === 'alien' ? '#2d4a42' : species === 'predator' ? '#8a6a3a' : '#6b7a8a';
  return (
    <group>
      <mesh position={[0, height * 0.52, 0]}>
        <capsuleGeometry args={[height * 0.17, height * 0.52, 6, 12]} />
        <meshStandardMaterial color={dark} roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, height * 0.93, height * 0.04]} rotation={[0.35, 0, 0]}>
        <sphereGeometry args={[height * 0.16, 18, 14]} />
        <meshStandardMaterial color={accent} roughness={0.4} metalness={0.35} />
      </mesh>
      {species === 'alien' ? (
        <>
          <mesh position={[0, height * 0.34, -height * 0.42]} rotation={[1.15, 0, 0]}>
            <coneGeometry args={[height * 0.07, height * 0.85, 10]} />
            <meshStandardMaterial color={dark} roughness={0.5} metalness={0.3} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * height * 0.24, height * 0.48, height * 0.08]} rotation={[0.5, 0, s * 0.55]}>
              <cylinderGeometry args={[height * 0.045, height * 0.035, height * 0.62, 8]} />
              <meshStandardMaterial color={dark} roughness={0.55} metalness={0.25} />
            </mesh>
          ))}
        </>
      ) : null}
      {species === 'predator' ? (
        <>
          {[-0.12, -0.06, 0, 0.06, 0.12].map((x) => (
            <mesh key={x} position={[x * height, height * 0.78, -height * 0.13]} rotation={[0.28, 0, x * 1.4]}>
              <cylinderGeometry args={[height * 0.022, height * 0.03, height * 0.42, 6]} />
              <meshStandardMaterial color="#1c1712" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[-height * 0.2, height * 0.82, height * 0.08]}>
            <boxGeometry args={[height * 0.16, height * 0.12, height * 0.34]} />
            <meshStandardMaterial color="#6b5636" roughness={0.45} metalness={0.55} />
          </mesh>
        </>
      ) : null}
      {(species === 'human' || species === 'marine') ? (
        <mesh position={[height * 0.16, height * 0.62, height * 0.24]} rotation={[1.25, 0, 0]}>
          <boxGeometry args={[height * 0.07, height * 0.07, height * 0.55]} />
          <meshStandardMaterial color="#22282e" roughness={0.5} metalness={0.5} />
        </mesh>
      ) : null}
    </group>
  );
}

/**
 * One creature/human instance: hosted GLB posed by the extended
 * procedural driver, procedural silhouette until it loads (and
 * forever if it fails). Entity is mutated by game logic each tick.
 */
export function CreatureModel({ entity, species, height = 2.2, visible = true }) {
  const groupRef = useRef(null);
  const fallbackRef = useRef(null);
  const [ready, setReady] = useState(false);
  const handle = useMemo(
    () => attachGlbFighter({
      kombatId: MODEL_IDS[species] || species,
      procSize: { x: height * 0.55, y: height, z: height * 0.55 },
      stance: species === 'human' || species === 'marine' ? 'relaxed' : 'guard',
    }),
    [species, height],
  );
  useEffect(() => () => { if (handle) handle.dispose(); }, [handle]);

  useFrame((state, dt) => {
    const g = groupRef.current;
    if (!g || !entity) return;
    g.visible = visible && entity.health !== 0;
    if (!g.visible) return;
    const ceiling = entity.surface === 'ceiling';
    g.position.set(entity.x || 0, entity.y || 0, entity.z || 0);
    g.rotation.set(ceiling ? Math.PI : 0, entity.yaw || 0, 0);
    const s = entity.scale || 1;
    g.scale.setScalar(s);
    if (handle) {
      handle.update(entity.pose || (entity.moving ? 'walk' : 'idle'), dt, state.clock.elapsedTime, {
        moveDir: 1,
        actionT: entity.poseT,
      });
      const isReady = handle.isReady();
      if (isReady !== ready) setReady(isReady);
      if (fallbackRef.current) fallbackRef.current.visible = !isReady;
      // Cloak / thermal material treatment, cached after first pass.
      if (isReady && (entity.cloak != null || entity.thermalTint)) {
        if (!handle._apMats) {
          handle._apMats = [];
          handle.group.traverse((o) => {
            if (o.isMesh && o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              for (const m of mats) handle._apMats.push(m);
            }
          });
        }
        for (const m of handle._apMats) {
          if (entity.cloak != null) {
            m.transparent = entity.cloak > 0.02;
            m.opacity = 1 - Math.min(0.88, entity.cloak);
          }
          if (entity.thermalTint && m.emissive) {
            m.emissive.set(entity.thermalTint);
            m.emissiveIntensity = 0.55;
          }
        }
      }
    }
  });

  if (!entity) return null;
  return (
    <group ref={groupRef}>
      <group ref={fallbackRef}>
        <FallbackBody species={species} height={height} />
      </group>
      {handle ? <primitive object={handle.group} /> : null}
      {/* Code attachments the rigs cannot pose (no jaw/crest bones). */}
      {species === 'alien' && (entity.pose === 'alien-inner-jaw' || entity.pose === 'alien-pounce') ? (
        <mesh position={[0, height * 0.88, height * 0.34]} rotation={[1.35, 0, 0]}>
          <coneGeometry args={[height * 0.045, height * 0.34, 10]} />
          <meshStandardMaterial color="#c8c2b4" roughness={0.35} metalness={0.2} />
        </mesh>
      ) : null}
      {species === 'alien' && entity.id === 'queen' ? (
        <>
          <mesh position={[0, height * 1.04, -height * 0.16]} rotation={[-0.5, 0, 0]}>
            <coneGeometry args={[height * 0.34, height * 0.55, 7]} />
            <meshStandardMaterial color="#1e2a30" roughness={0.45} metalness={0.3} />
          </mesh>
          {entity.eggSac ? (
            <mesh position={[0, height * 0.42, -height * 0.72]} rotation={[1.1, 0, 0]}>
              <sphereGeometry args={[height * 0.34, 18, 14]} />
              <WrapMaterial surfaceId="ap-alien-queen-eggsac" roughness={0.65} />
            </mesh>
          ) : null}
        </>
      ) : null}
      {species === 'predator' && entity.pose === 'predator-blade' ? (
        <mesh position={[height * 0.3, height * 0.62, height * 0.34]} rotation={[1.3, 0, 0]}>
          <boxGeometry args={[height * 0.035, height * 0.035, height * 0.5]} />
          <meshStandardMaterial color="#b9c4c9" roughness={0.25} metalness={0.85} />
        </mesh>
      ) : null}
    </group>
  );
}

/** Camera + look consumption shared by the three worlds. */
export function usePlayerCamera(gameRef, inputRef) {
  useFrame((state) => {
    const game = gameRef.current;
    const input = inputRef.current;
    if (!game || !input) return;
    const p = game.player;
    p.yaw -= (input.lookDx || 0) * 0.0035;
    p.pitch = Math.max(-1.35, Math.min(1.35, (p.pitch || 0) - (input.lookDy || 0) * 0.0035));
    input.lookDx = 0;
    input.lookDy = 0;
    const eye = 1.7;
    state.camera.position.set(p.x, eye, p.z);
    const fx = Math.sin(p.yaw) * Math.cos(p.pitch || 0);
    const fz = Math.cos(p.yaw) * Math.cos(p.pitch || 0);
    const fy = Math.sin(p.pitch || 0);
    state.camera.lookAt(p.x + fx, eye + fy, p.z + fz);
  });
}
