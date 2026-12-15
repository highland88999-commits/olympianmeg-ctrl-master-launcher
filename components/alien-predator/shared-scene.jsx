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
import { motionFor, portalGlow } from '@/lib/alien-predator/hunt';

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

/** Walk-through realm portal: themed frame, glowing centre, no tap
 *  needed. GLOW LAW (round 2): brightness ramps floor -> max as the
 *  viewer pulls away, so the door reads across the room and is
 *  never fully dark; pulse + counter-rotating shimmer on top.
 *  Accent is per destination. */
export function PortalFrame({ surfaceId, position, rotationY = 0, accent = '#7ac74f', label, glowSurfaceId = 'ap-r2-portal-shimmer-centre' }) {
  const glowTex = useWrapTexture(glowSurfaceId);
  const shimmerTex = useWrapTexture('ap-r2-portal-shimmer-centre');
  const shimmerRef = useRef(null);
  const shimmer2Ref = useRef(null);
  const lightRef = useRef(null);
  const trimRefs = useRef([]);
  const discRef = useRef(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const cam = state.camera.position;
    const dist = Math.hypot(cam.x - position[0], cam.z - position[2]);
    const glow = portalGlow(dist, t);
    if (shimmerRef.current) {
      shimmerRef.current.material.opacity = glow.opacity;
      shimmerRef.current.rotation.z = Math.sin(t * 0.7) * 0.04;
    }
    if (shimmer2Ref.current) {
      shimmer2Ref.current.material.opacity = glow.opacity * 0.55;
      shimmer2Ref.current.rotation.z = -Math.sin(t * 0.53) * 0.07;
      const s = 1 + glow.pulse * 0.05;
      shimmer2Ref.current.scale.set(s, s, 1);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 12 + glow.intensity * 22;
      lightRef.current.distance = 20 + glow.ramp * 26;
    }
    for (const trim of trimRefs.current) {
      if (trim) trim.material.opacity = 0.35 + glow.ramp * 0.5 + glow.pulse * 0.15;
    }
    if (discRef.current) {
      discRef.current.material.opacity = 0.16 + glow.ramp * 0.3 + glow.pulse * 0.08;
      const s = 1 + glow.pulse * 0.12;
      discRef.current.scale.set(s, s, 1);
    }
  });
  const trim = (pos, size, i) => (
    <mesh key={i} ref={(m) => { trimRefs.current[i] = m; }} position={pos}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={accent} transparent opacity={0.6} toneMapped={false} />
    </mesh>
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <SurfBox surfaceId={surfaceId} position={[-2.1, 2.6, 0]} size={[0.7, 5.2, 0.7]} emissive={accent} emissiveIntensity={0.55} />
      <SurfBox surfaceId={surfaceId} position={[2.1, 2.6, 0]} size={[0.7, 5.2, 0.7]} emissive={accent} emissiveIntensity={0.55} />
      <SurfBox surfaceId={surfaceId} position={[0, 5.35, 0]} size={[4.9, 0.7, 0.7]} emissive={accent} emissiveIntensity={0.55} />
      {trim([-1.68, 2.6, 0.38], [0.14, 5.2, 0.14], 0)}
      {trim([1.68, 2.6, 0.38], [0.14, 5.2, 0.14], 1)}
      {trim([0, 4.92, 0.38], [3.5, 0.14, 0.14], 2)}
      {trim([0, 0.14, 0.38], [3.5, 0.14, 0.14], 3)}
      <mesh ref={shimmerRef} position={[0, 2.6, 0]}>
        <planeGeometry args={[3.5, 5.2]} />
        <meshBasicMaterial map={glowTex} color={accent} transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={shimmer2Ref} position={[0, 2.6, -0.22]}>
        <planeGeometry args={[3.1, 4.7]} />
        <meshBasicMaterial map={shimmerTex} color="#eaf6ff" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={discRef} position={[0, 0.05, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.7, 28]} />
        <meshBasicMaterial color={accent} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 2.8, 1.2]} intensity={26} distance={34} color={accent} />
      {label ? <SignBoard text={label} position={[0, 6.15, 0.45]} width={5.4} accent={accent} /> : null}
    </group>
  );
}

/** Three-dot caster telegraph: dots wander wide while acquiring,
 *  converge into the triangle as the lock firms (0.6-1.2 s), jitter
 *  dying away. The dots on the target are the dodge window. */
export function TriDots({ target, progress = 0 }) {
  const groupRef = useRef(null);
  const dotRefs = useRef([]);
  useFrame((state) => {
    const g = groupRef.current;
    if (!g || !target) return;
    const t = state.clock.elapsedTime;
    const p = Math.max(0, Math.min(1, progress));
    g.position.set(target.x || 0, 2.1, target.z || 0);
    const spread = 0.95 - p * 0.58; // converge to the tight triangle
    const jitter = (1 - p) * 0.22;
    const tri = [[0, 0.42], [0.42, -0.3], [-0.42, -0.3]];
    tri.forEach(([dx, dy], i) => {
      const dot = dotRefs.current[i];
      if (!dot) return;
      dot.position.set(
        dx * spread + Math.sin(t * 11 + i * 2.1) * jitter,
        dy * spread + Math.cos(t * 13 + i * 1.7) * jitter,
        0,
      );
      const s = 0.8 + p * 0.55 + Math.sin(t * 16) * 0.08;
      dot.scale.setScalar(s);
    });
  });
  if (!target) return null;
  return (
    <group ref={groupRef}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => { dotRefs.current[i] = m; }}>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshBasicMaterial color="#ff2a1e" toneMapped={false} />
        </mesh>
      ))}
      <pointLight intensity={5} distance={7} color="#ff2a1e" />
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
  const tailRef = useRef(null);
  const dreadRef = useRef(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // Tail never rigid: travelling sway even when still.
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 2.5) * 0.38;
      tailRef.current.rotation.x = 1.15 + Math.sin(t * 1.7) * 0.14;
    }
    // Dreadlock secondary motion: lag and sway.
    if (dreadRef.current) {
      dreadRef.current.rotation.x = Math.sin(t * 1.9) * 0.13;
      dreadRef.current.rotation.z = Math.sin(t * 1.4) * 0.09;
    }
  });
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
          <mesh ref={tailRef} position={[0, height * 0.34, -height * 0.42]} rotation={[1.15, 0, 0]}>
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
          <group ref={dreadRef} position={[0, height * 0.98, -height * 0.1]}>
            {[-0.12, -0.06, 0, 0.06, 0.12].map((x) => (
              <mesh key={x} position={[x * height, -height * 0.2, -height * 0.03]} rotation={[0.28, 0, x * 1.4]}>
                <cylinderGeometry args={[height * 0.022, height * 0.03, height * 0.42, 6]} />
                <meshStandardMaterial color="#1c1712" roughness={0.8} />
              </mesh>
            ))}
          </group>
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
  const motionRef = useRef({ pitch: 0, heightScale: 1 });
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
    // Bodies stay where they fell (faction kills are visible).
    g.visible = visible;
    if (!g.visible) return;
    const dead = entity.health != null && entity.health <= 0;
    const ceiling = entity.surface === 'ceiling' && !dead;
    const t = state.clock.elapsedTime;
    // Movie motion interpolation: logic owns gait/state, the scene
    // eases root pitch + height toward the motion read (mantis
    // stalk upright, quad sprint hunched, hiss rise, perch crouch,
    // trophy/roar tall) so transitions glide, never pop.
    const motion = dead ? null : motionFor(species, entity, 12);
    const targetPitch = motion
      ? (motion.spinePitchDeg * Math.PI / 180) * (species === 'alien' ? 0.42 : 0.3)
      : 0;
    const targetHeight = motion ? motion.heightScale : 1;
    const ease = Math.min(1, dt * 5.5);
    motionRef.current.pitch += (targetPitch - motionRef.current.pitch) * ease;
    motionRef.current.heightScale
      += (targetHeight - motionRef.current.heightScale) * ease;
    const bob = entity.moving && !dead
      ? Math.abs(Math.sin(t * (species === 'alien' ? 7 : 5))) * 0.045
      : Math.sin(t * 1.6) * 0.012; // breathing stillness
    g.position.set(entity.x || 0, (entity.y || 0) + bob, entity.z || 0);
    // Head scan: slow sine, sudden snap toward sound when frozen;
    // predator head-cock roll while perched/scanning.
    let yawOffset = 0;
    let roll = 0;
    if (!dead && species === 'alien' && motion) {
      const scan = (motion.headScanDeg || 20) * Math.PI / 180;
      yawOffset = entity.state === 'dormant' || entity.gait === 'freeze'
        ? Math.sign(Math.sin(t * 0.55)) * scan * 0.7
        : Math.sin(t * 0.9) * scan * 0.35;
    }
    if (!dead && species === 'predator' && motion) {
      roll = Math.sin(t * 0.7) * ((motion.headCockDeg || 0) * Math.PI / 180) * 0.35;
    }
    g.rotation.set(
      ceiling ? Math.PI : motionRef.current.pitch,
      (entity.yaw || 0) + yawOffset,
      roll,
    );
    const s = entity.scale || 1;
    g.scale.set(s, s * motionRef.current.heightScale, s);
    if (fallbackRef.current) {
      fallbackRef.current.rotation.x = dead ? -Math.PI / 2.15 : 0;
      fallbackRef.current.position.y = dead ? height * 0.16 : 0;
    }
    if (handle) {
      handle.update(dead ? 'ko' : (entity.pose || (entity.moving ? 'walk' : 'idle')), dt, t, {
        moveDir: 1,
        actionT: entity.poseT,
      });
      const isReady = handle.isReady();
      if (isReady !== ready) setReady(isReady);
      if (fallbackRef.current) fallbackRef.current.visible = !isReady;
      // Cloak / thermal material treatment, cached after first pass.
      // entity.cloak is the cloak OPACITY (still 0.08, moving 0.22,
      // fast 0.4, flicker to 0.65); 0/null = solid.
      if (isReady && !handle._apMats) {
        handle._apMats = [];
        handle.group.traverse((o) => {
          if (o.isMesh && o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              if (m.emissive) {
                m.userData.apEmissive = m.emissive.getHex();
                m.userData.apEmissiveIntensity = m.emissiveIntensity;
              }
              handle._apMats.push(m);
            }
          }
        });
      }
      if (isReady && handle._apMats) {
        const cloaked = !dead && entity.cloak != null
          && entity.cloak > 0.01 && entity.cloak < 0.98;
        for (const m of handle._apMats) {
          m.transparent = cloaked;
          m.opacity = cloaked ? entity.cloak : 1;
          if (m.emissive) {
            if (entity.thermalTint && !dead) {
              m.emissive.set(entity.thermalTint);
              m.emissiveIntensity = 0.55;
            } else if (m.userData.apEmissive != null) {
              m.emissive.setHex(m.userData.apEmissive);
              m.emissiveIntensity = m.userData.apEmissiveIntensity;
            }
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
        <group position={[height * 0.3, height * 0.62, height * 0.3]}>
          {[-0.045, 0.045].map((dx) => (
            <mesh key={dx} position={[dx * height, 0, height * 0.22]} rotation={[1.3, 0, 0]}>
              <boxGeometry args={[height * 0.03, height * 0.03, height * 0.52]} />
              <meshStandardMaterial color="#d7e2e8" roughness={0.2} metalness={0.9} emissive="#9ad8e8" emissiveIntensity={0.25} />
            </mesh>
          ))}
        </group>
      ) : null}
      {species === 'predator' && entity.pose === 'predator-cannon-aim' ? (
        <mesh
          position={[-height * 0.24, height * 0.94, height * 0.12]}
          rotation={[1.25, 0, 0]}
          scale={[1, 1, 0.55 + Math.max(0, 1 - (entity.warnT || 0) / 1.1) * 0.7]}
        >
          <boxGeometry args={[height * 0.17, height * 0.13, height * 0.42]} />
          <WrapMaterial surfaceId="ap-predator-cannon-armour" roughness={0.45} metalness={0.55} emissive="#ff5a2a" emissiveIntensity={0.35} />
        </mesh>
      ) : null}
      {species === 'predator' && entity.cloak != null
        && entity.cloak > 0.01 && entity.cloak < 0.9 && entity.health > 0 ? (
          <mesh position={[0, height * 0.52, 0]}>
            <cylinderGeometry args={[height * 0.34, height * 0.4, height * 1.04, 14, 1, true]} />
            <WrapMaterial
              surfaceId="ap-predator-cloak-shimmer"
              transparent
              opacity={0.3}
              side={THREE.DoubleSide}
              emissive="#9ad8e8"
              emissiveIntensity={0.5}
            />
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
