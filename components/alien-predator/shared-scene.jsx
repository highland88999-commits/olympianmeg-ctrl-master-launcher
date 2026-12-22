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
import { swordPose } from '@/lib/combat/sword-forms';
import { applyProjectileWrap } from '@/lib/combat/projectile-wraps';
import { syncContactHoleMeshes, globalContactHoles } from '@/lib/combat/contact-holes';
import {
  saberBladeMetres, saberBodyById, saberCrystalById, saberDesignOrDefault,
  saberGripById, saberIgnitionEase,
} from '@/lib/saber-forge/saber-forge';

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
    ctx.font = 'bold 58px system-ui, sans-serif';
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
      {label ? <SignBoard text={label} position={[0, 6.7, 0.45]} width={7.6} accent={accent} /> : null}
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
  // Readable bodies, never flat silhouettes (Merlin, Dec 15):
  // lifted base tones + warm accent so prey read at distance.
  const dark = species === 'alien' ? '#22303a' : species === 'predator' ? '#6a543a' : '#5a6f9d';
  const accent = species === 'alien' ? '#3d6a5a' : species === 'predator' ? '#b08a4a' : '#c8a888';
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
  const trackRef = useRef({ x: null, z: null, speed: 0 });
  const [ready, setReady] = useState(false);
  const handle = useMemo(
    () => attachGlbFighter({
      kombatId: MODEL_IDS[species] || species,
      procSize: { x: height * 0.55, y: height, z: height * 0.55 },
      stance: 'relaxed', // arms hang by default (Merlin, Dec 15)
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
    // Walk-cycle honesty (Merlin, Dec 15): measure REAL travel.
    // Stopped means stopped — no walk cycle, no bob, whatever
    // pose the logic last asked for.
    const track = trackRef.current;
    if (track.x != null && dt > 0) {
      const inst = Math.hypot((entity.x || 0) - track.x, (entity.z || 0) - track.z) / dt;
      track.speed += (inst - track.speed) * Math.min(1, dt * 10);
    }
    track.x = entity.x || 0;
    track.z = entity.z || 0;
    const travelling = track.speed > 0.35;
    const bob = travelling && !dead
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
      ceiling ? Math.sin(t * 1.9) * 0.07 : roll,
    );
    // Ceiling life (Merlin, Dec 15): a ceiling xeno is never a
    // frozen statue — it breathes, sways and micro-crawls even
    // while dormant, so upside-down reads as hunting, not stuck.
    if (ceiling) {
      g.position.x += Math.sin(t * 0.7) * 0.05;
      g.position.z += Math.cos(t * 0.53) * 0.05;
      g.position.y += Math.sin(t * 2.3) * 0.03;
    }
    const s = entity.scale || 1;
    g.scale.set(s, s * motionRef.current.heightScale, s);
    if (fallbackRef.current) {
      fallbackRef.current.rotation.x = dead ? -Math.PI / 2.15 : 0;
      fallbackRef.current.position.y = dead ? height * 0.16 : 0;
    }
    if (handle) {
      const askedPose = entity.pose || (entity.moving ? 'walk' : 'idle');
      const gaitPose = ['walk', 'alien-stalk', 'alien-skitter', 'alien-retreat'].includes(askedPose);
      handle.update(
        dead ? 'ko'
          : ceiling && (!entity.pose || entity.pose === 'idle' || entity.pose === 'alien-freeze')
            ? 'alien-ceiling-crawl'
            : gaitPose && !travelling
              ? (species === 'alien' ? 'alien-freeze' : 'idle')
              : askedPose,
        dt, t, {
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
                // Prey readability (Merlin, Dec 15): humans carry a
                // warm emissive floor so they never read as flat
                // dark-blue silhouettes against the ground.
                if (species === 'human' || species === 'marine') {
                  m.emissive.set('#5a4632');
                  m.emissiveIntensity = Math.max(m.emissiveIntensity || 0, 0.5);
                }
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
          <mesh position={[0, height * 1.02, -height * 0.30]} rotation={[-1.05, 0, 0]} scale={[1.25, 1, 0.32]}>
            <coneGeometry args={[height * 0.30, height * 0.52, 9]} />
            <meshStandardMaterial color="#24343c" roughness={0.4} metalness={0.35} emissive="#10201c" emissiveIntensity={0.7} />
          </mesh>
          {entity.eggSac ? (
            <mesh position={[0, height * 0.36, -height * 0.62]} rotation={[1.1, 0, 0]} scale={[0.9, 0.82, 1.15]}>
              <sphereGeometry args={[height * 0.28, 18, 14]} />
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


// --- Combat feedback (Merlin, Dec 15, 2026) ----------------------
// Projectiles and landed hits are VISIBLE: a tracer/bolt/beam per
// weapon class flies from the hand to the target (or past it on a
// miss), melee cuts a slash arc, and a landed hit bursts on the
// target while the reticle flashes (GameShell reads hitFlash).
// Logic owns the records (lib/alien-predator/shared.js); this pool
// renders them every frame so a 0.3 s tracer is never missed by
// the scenes' 500 ms re-render tick.
const FX_POOL = 24;
const FX_COLOURS = {
  firearm: '#ffd97a', native: '#ffd97a', blaster: '#ffd97a', bow: '#b8e986', spear: '#d7e2e8',
  saber: '#67e8f9', staff: '#c084fc', blade: '#ffffff',
  blunt: '#ffb02a', cane: '#ffe9c4', cannon: '#ff6a3c',
};
const FX_UP = new THREE.Vector3(0, 1, 0);

export function CombatEffects({ gameRef }) {
  const poolRef = useRef([]);
  const holeGroupRef = useRef(null);
  const lightRef = useRef(null);
  const temps = useMemo(() => ({
    from: new THREE.Vector3(), to: new THREE.Vector3(),
    head: new THREE.Vector3(), mid: new THREE.Vector3(),
    dir: new THREE.Vector3(),
  }), []);
  useFrame((state) => {
    const game = gameRef.current;
    const effects = (game && game.combatEffects) || [];
    let lit = false;
    for (let i = 0; i < FX_POOL; i += 1) {
      const group = poolRef.current[i];
      if (!group) continue;
      const fx = effects[i];
      if (!fx) { group.visible = false; continue; }
      group.visible = true;
      const progress = Math.min(1, fx.t / Math.max(0.01, fx.ttl));
      const fade = 1 - progress;
      const colour = fx.colour || FX_COLOURS[fx.weaponClass] || '#ffd97a';
      const melee = fx.kind === 'slash';
      temps.from.set(fx.from.x, fx.from.y, fx.from.z);
      temps.to.set(fx.to.x, fx.to.y, fx.to.z);
      const dist = temps.from.distanceTo(temps.to);
      // Head flies fast, then the effect fades where it landed.
      const travel = melee ? 1 : Math.min(1, progress / 0.45);
      temps.head.lerpVectors(temps.from, temps.to, travel);
      const [beam, head, slash, burst] = group.children;
      // Beam / tracer trail behind the head.
      const trail = fx.weaponClass === 'saber' ? dist
        : Math.min(dist, fx.weaponClass === 'spear' ? 1.6 : 3.2);
      temps.dir.subVectors(temps.head, temps.from);
      const headDist = temps.dir.length();
      const beamLen = Math.max(0.05, Math.min(trail, headDist));
      temps.mid.copy(temps.head).addScaledVector(
        temps.dir.normalize(), -beamLen / 2,
      );
      beam.visible = !melee && headDist > 0.05;
      beam.position.copy(temps.mid);
      beam.quaternion.setFromUnitVectors(FX_UP, temps.dir);
      const beamR = fx.weaponClass === 'spear' ? 0.035
        : fx.weaponClass === 'cannon' ? 0.09 : 0.045;
      beam.scale.set(beamR, beamLen, beamR);
      beam.material.color.set(colour);
      beam.material.opacity = 0.95 * fade;
      applyProjectileWrap(THREE, beam.material, fx.weaponClass || fx.kind);
      // Projectile head / arrow / bolt tip. Guns (firearm/native/
      // blaster) get an elongated reflective gold slug, lit metal,
      // normal blending — never an additive orb.
      head.visible = !melee;
      head.position.copy(temps.head);
      const gunFx = ['firearm','native','blaster',null,undefined].includes(fx.weaponClass);
      const headR = fx.weaponClass === 'cannon' ? 0.22
        : fx.weaponClass === 'staff' ? 0.16 : 0.11;
      if (gunFx) {
        head.scale.set(0.045, 0.045, 0.34);
        if (headDist > 0.001) head.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), temps.dir);
        head.material.blending = THREE.NormalBlending;
      } else {
        head.scale.setScalar(headR * (1 + progress * 0.6));
        head.material.blending = THREE.AdditiveBlending;
      }
      head.material.color.set(colour);
      head.material.opacity = fade;
      applyProjectileWrap(THREE, head.material, gunFx ? 'bullet' : (fx.weaponClass || fx.kind));
      // Melee slash arc, sweeping across the view.
      slash.visible = melee;
      if (melee) {
        temps.mid.lerpVectors(temps.from, temps.to, 0.72);
        slash.position.copy(temps.mid);
        slash.lookAt(state.camera.position);
        slash.rotateZ(-1.1 + progress * 2.4);
        slash.scale.setScalar((0.7 + progress * 1.5)
          * (fx.bladeLength ? fx.bladeLength / 1.02 : 1));
        slash.material.color.set(colour);
        slash.material.opacity = 0.95 * fade;
        applyProjectileWrap(THREE, slash.material, fx.weaponClass || 'blade');
      }
      // Landed-hit burst on the target.
      burst.visible = !!fx.hit && travel >= 1;
      if (burst.visible) {
        burst.position.copy(temps.to);
        burst.scale.setScalar(0.3 + progress * 1.15);
        burst.material.opacity = 0.85 * fade;
        if (lightRef.current && !lit) {
          lit = true;
          lightRef.current.position.copy(temps.to);
          lightRef.current.intensity = 26 * fade;
          lightRef.current.color.set(colour);
        }
      }
    }
    if (lightRef.current && !lit) lightRef.current.intensity = 0;
    // Contact holes (Merlin Dec 21): body holes close as health
    // regenerates, world holes weather away. Shared pool, this
    // scene's realms only.
    if (holeGroupRef.current) {
      syncContactHoleMeshes(THREE, holeGroupRef.current, globalContactHoles, {
        realms: ['combat-effects', game && game.realm].filter(Boolean),
      });
    }
  });
  return (
    <group>
      <group ref={holeGroupRef} />
      <SaberViewmodel gameRef={gameRef} />
      <pointLight ref={lightRef} intensity={0} distance={12} color="#ffd97a" />
      {Array.from({ length: FX_POOL }, (_, i) => (
        <group key={i} ref={(el) => { poolRef.current[i] = el; }} visible={false}>
          <mesh>
            <cylinderGeometry args={[1, 1, 1, 8, 1, true]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial transparent opacity={0} depthWrite={false} metalness={1} roughness={0.08} />
          </mesh>
          <mesh>
            <torusGeometry args={[1, 0.05, 8, 28, 2.1]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
          <mesh>
            <sphereGeometry args={[1, 16, 12]} />
            <meshBasicMaterial color="#ff7a3c" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// --- First-person lightsaber (Merlin, Dec 15, 2026) -------------
// The forged saber IN HAND: forearm + fist on the hilt, the exact
// parts/crystal/blade the bearer built at /saber-forge, ignition
// extension when it comes to hand, a breathing hum-glow (light
// animates, floor -> max, never fully dark), and a real swing
// arc when FIRE/BLADE stamps player.saberSwingAt. Idle is a
// lowered guard — arm bent, blade diagonal — never a T-pose.
// Reads the equipped entry off the game each frame, so equipping
// a different saber mid-run swaps the blade in hand.
const SABER_EMITTER_IDS = ['halo-ring', 'flared-bell', 'crown-teeth', 'needle-guard'];
const SABER_POMMEL_IDS = ['flat-cap', 'spike', 'loop-ring', 'crystal-orb'];

export function SaberViewmodel({ gameRef }) {
  const rootRef = useRef(null);
  const armRef = useRef(null);
  const bladeRef = useRef(null);
  const glowMatRef = useRef(null);
  const sheathMatRef = useRef(null);
  const lightRef = useRef(null);
  const bodyMatRef = useRef(null);
  const gripMatRef = useRef(null);
  const crystalMatRef = useRef(null);
  const emitterRefs = useRef({});
  const pommelRefs = useRef({});
  const bandRefs = useRef([]);
  const seenRef = useRef({ uid: null, igniteAt: 0 });

  useFrame((state) => {
    const root = rootRef.current;
    if (!root) return;
    const game = gameRef.current;
    const player = game && game.player;
    const entry = player ? player.backpackWeapon : null;
    const design = saberDesignOrDefault(entry);
    if (!design || (game && (game.outcome || game.phase === 'briefing'))) {
      root.visible = false;
      if (typeof window !== 'undefined') window.__saberViewmodel = { visible: false };
      return;
    }
    root.visible = true;
    const t = state.clock.elapsedTime;
    // Ride the camera: offset lives on the inner arm group.
    root.position.copy(state.camera.position);
    root.quaternion.copy(state.camera.quaternion);
    // Ignition: a new saber to hand extends its blade.
    const uid = entry.uid || entry.id || 'saber';
    if (seenRef.current.uid !== uid) {
      seenRef.current = { uid, igniteAt: t };
    }
    const ignite = saberIgnitionEase((t - seenRef.current.igniteAt) / 0.3);
    const metres = saberBladeMetres(design);
    const body = saberBodyById(design.body);
    const grip = saberGripById(design.grip);
    const crystal = saberCrystalById(design.crystal);
    if (bodyMatRef.current && body) bodyMatRef.current.color.set(body.colour);
    if (gripMatRef.current && grip) gripMatRef.current.color.set(grip.colour);
    if (crystalMatRef.current && crystal) {
      crystalMatRef.current.color.set(crystal.colour);
      crystalMatRef.current.emissive.set(crystal.colour);
    }
    for (const id of SABER_EMITTER_IDS) {
      const g = emitterRefs.current[id];
      if (g) g.visible = design.emitter === id;
    }
    for (const id of SABER_POMMEL_IDS) {
      const g = pommelRefs.current[id];
      if (g) g.visible = design.pommel === id;
    }
    bandRefs.current.forEach((band, i) => {
      if (band) band.visible = !!grip && i < grip.bands;
    });
    // Blade: length + ignition + hum flicker.
    const hum = 0.5 + 0.5 * Math.sin(t * 9.2) * Math.sin(t * 2.7);
    if (bladeRef.current) {
      bladeRef.current.scale.set(1, Math.max(0.001, ignite * metres), 1);
      bladeRef.current.position.x = Math.sin(t * 47) * 0.0012 * ignite;
    }
    if (glowMatRef.current) {
      glowMatRef.current.color.set(design.bladeColour);
      glowMatRef.current.opacity = (0.3 + hum * 0.22) * ignite;
    }
    if (sheathMatRef.current) {
      sheathMatRef.current.color.set(design.bladeColour);
      sheathMatRef.current.opacity = 0.85 * ignite;
    }
    if (lightRef.current) {
      lightRef.current.color.set(design.bladeColour);
      // Glow law: a lit floor that breathes up to max.
      lightRef.current.intensity = (2.4 + hum * 2.2) * ignite;
    }
    // Arm pose: idle guard sway; a stamped swing sweeps across.
    const arm = armRef.current;
    if (arm) {
      // Universal sword forms (Merlin Dec 21): guards, combo
      // swings, block, spins — same for every sword/character.
      const swingAge = player && Number.isFinite(player.saberSwingAt)
        ? (game.time || 0) - player.saberSwingAt : 99;
      const pose = swordPose({
        move: (player && player.saberMove) || 'light',
        step: (player && player.swordStep) || 0,
        ageS: swingAge,
        guarding: !!(player && player.swordGuarding),
      });
      arm.position.set(
        0.34 + pose.arm.x,
        -0.34 + Math.sin(t * 1.7) * 0.008 + pose.arm.y,
        -0.66 + pose.arm.z,
      );
      arm.rotation.set(
        0.32 + pose.arm.rx,
        -0.12 + pose.arm.ry,
        0.52 + pose.arm.rz,
      );
      if (lightRef.current && pose.phase > 0)
        lightRef.current.intensity += pose.phase * 5;
    }
    if (typeof window !== 'undefined') {
      window.__saberViewmodel = {
        visible: true, uid, colour: design.bladeColour,
        crystal: design.crystal, bladeLength: design.bladeLength, ignite,
      };
    }
  });

  const metal = { color: '#3a4150', roughness: 0.35, metalness: 0.85 };
  return (
    <group ref={rootRef} visible={false}>
      <group ref={armRef} position={[0.34, -0.34, -0.66]} rotation={[0.32, -0.12, 0.52]}>
        {/* Forearm + fist: the hand is on the grip, elbow low. */}
        <mesh position={[0.17, -0.24, 0.14]} rotation={[0.55, 0, -0.72]}>
          <capsuleGeometry args={[0.052, 0.3, 6, 12]} />
          <meshStandardMaterial color="#2c3542" roughness={0.85} />
        </mesh>
        <mesh position={[0.02, -0.05, 0.03]}>
          <sphereGeometry args={[0.055, 14, 12]} />
          <meshStandardMaterial color="#c8a888" roughness={0.65} />
        </mesh>
        {/* Hilt, grip at the fist, blade up +Y. */}
        <group position={[0, -0.02, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.021, 0.023, 0.13, 14]} />
            <meshStandardMaterial ref={gripMatRef} color="#15181f" roughness={0.8} metalness={0.2} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} ref={(m) => { bandRefs.current[i] = m; }}
              position={[0, -0.03 + i * 0.026, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.023, 0.004, 8, 20]} />
              <meshStandardMaterial color="#8a94a2" roughness={0.4} metalness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.125, 0]}>
            <cylinderGeometry args={[0.024, 0.022, 0.09, 14]} />
            <meshStandardMaterial ref={bodyMatRef} color="#23262e" roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.125, 0.023]}>
            <sphereGeometry args={[0.013, 12, 10]} />
            <meshStandardMaterial ref={crystalMatRef} color="#67e8f9"
              emissive="#67e8f9" emissiveIntensity={1.6} roughness={0.2} />
          </mesh>
          {/* Emitter variants (one visible, per design). */}
          <group ref={(g) => { emitterRefs.current['halo-ring'] = g; }}>
            <mesh position={[0, 0.178, 0]}>
              <cylinderGeometry args={[0.026, 0.024, 0.025, 14]} />
              <meshStandardMaterial {...metal} />
            </mesh>
            <mesh position={[0, 0.196, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.03, 0.006, 8, 24]} />
              <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.85} />
            </mesh>
          </group>
          <group ref={(g) => { emitterRefs.current['flared-bell'] = g; }} visible={false}>
            <mesh position={[0, 0.19, 0]}>
              <cylinderGeometry args={[0.042, 0.024, 0.045, 16, 1, true]} />
              <meshStandardMaterial {...metal} side={THREE.DoubleSide} />
            </mesh>
          </group>
          <group ref={(g) => { emitterRefs.current['crown-teeth'] = g; }} visible={false}>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i}
                position={[Math.cos(i * Math.PI / 2) * 0.026, 0.2, Math.sin(i * Math.PI / 2) * 0.026]}>
                <coneGeometry args={[0.009, 0.055, 8]} />
                <meshStandardMaterial {...metal} />
              </mesh>
            ))}
          </group>
          <group ref={(g) => { emitterRefs.current['needle-guard'] = g; }} visible={false}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.025, 0.023, 0.03, 14]} />
              <meshStandardMaterial {...metal} />
            </mesh>
            <mesh position={[0.038, 0.21, 0]}>
              <coneGeometry args={[0.008, 0.11, 8]} />
              <meshStandardMaterial color="#9aa7b4" roughness={0.3} metalness={0.9} />
            </mesh>
          </group>
          {/* Pommel variants. */}
          <group ref={(g) => { pommelRefs.current['flat-cap'] = g; }}>
            <mesh position={[0, -0.052, 0]}>
              <cylinderGeometry args={[0.027, 0.027, 0.02, 14]} />
              <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.85} />
            </mesh>
          </group>
          <group ref={(g) => { pommelRefs.current.spike = g; }} visible={false}>
            <mesh position={[0, -0.075, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.02, 0.06, 12]} />
              <meshStandardMaterial color="#9aa7b4" roughness={0.3} metalness={0.9} />
            </mesh>
          </group>
          <group ref={(g) => { pommelRefs.current['loop-ring'] = g; }} visible={false}>
            <mesh position={[0, -0.085, 0]}>
              <torusGeometry args={[0.028, 0.006, 8, 24]} />
              <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.85} />
            </mesh>
          </group>
          <group ref={(g) => { pommelRefs.current['crystal-orb'] = g; }} visible={false}>
            <mesh position={[0, -0.078, 0]}>
              <sphereGeometry args={[0.026, 14, 12]} />
              <meshStandardMaterial color="#67e8f9" emissive="#67e8f9"
                emissiveIntensity={1.1} roughness={0.2} />
            </mesh>
          </group>
          {/* Blade: unit height, scaled by length x ignition. */}
          <group ref={bladeRef} position={[0, 0.2, 0]}>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.034, 0.034, 1, 12, 1, true]} />
              <meshBasicMaterial ref={glowMatRef} color="#67e8f9" transparent opacity={0.4}
                depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 1, 12]} />
              <meshBasicMaterial ref={sheathMatRef} color="#67e8f9" transparent opacity={0.85}
                depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 1, 10]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <mesh position={[0, 1, 0]}>
              <sphereGeometry args={[0.012, 10, 8]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
          </group>
          <pointLight ref={lightRef} position={[0, 0.55, 0.05]} intensity={3}
            distance={7} color="#67e8f9" />
        </group>
      </group>
    </group>
  );
}

/** Acid pool with depth: dark centre, bright rim, living bubbles.
 * Never a flat green disc (Merlin, Dec 15, 2026). */
export function AcidPool({ hazard, index = 0 }) {
  const groupRef = useRef(null);
  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime + index * 1.7;
    const pulse = 1 + Math.sin(t * 2.6) * 0.045;
    g.scale.set(pulse, 1, pulse);
    g.children.forEach((child, i) => {
      if (child.userData.bubble) {
        const ph = (t * 0.55 + i * 0.37) % 1;
        child.position.y = 0.05 + ph * 0.34;
        child.scale.setScalar(0.5 + ph * 0.9);
        child.material.opacity = 0.75 * (1 - ph);
      }
      if (child.userData.rim) {
        child.material.opacity = 0.55 + Math.sin(t * 3.4) * 0.22;
      }
    });
  });
  const r = hazard.r || 2.2;
  return (
    <group ref={groupRef} position={[hazard.x, 0, hazard.z]}>
      <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r, 30]} />
        <meshBasicMaterial color="#2e5c1e" transparent opacity={0.72} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 0.72, 28]} />
        <meshBasicMaterial color="#57a832" transparent opacity={0.62} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[r * 0.4, 24]} />
        <meshBasicMaterial color="#b8e986" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ rim: true }}>
        <ringGeometry args={[r * 0.92, r * 1.04, 34]} />
        <meshBasicMaterial color="#d8ffb0" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 2.4) * r * 0.45, 0.1, Math.sin(i * 2.4) * r * 0.45]}
          userData={{ bubble: true }}
        >
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshBasicMaterial color="#d8ffb0" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <pointLight position={[0, 0.7, 0]} intensity={7} distance={7} color="#7ac74f" />
    </group>
  );
}

/** Cocooned host in resin: wrapped, banded, seam glowing — never
 * a bare brown capsule placeholder (Merlin, Dec 15, 2026). */
export function Cocoon({ surfaceId = 'ap-alien-hive-resin-wall', rotation = [0, 0, 0] }) {
  return (
    <group rotation={rotation}>
      <mesh position={[0, 1.18, 0]} scale={[0.92, 1, 0.92]}>
        <capsuleGeometry args={[0.46, 1.12, 6, 14]} />
        <WrapMaterial surfaceId={surfaceId} roughness={0.72} emissive="#2a3a1c" emissiveIntensity={0.55} />
      </mesh>
      {[0.55, 1.05, 1.55].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2 + (i - 1) * 0.16, 0, (i - 1) * 0.22]}>
          <torusGeometry args={[0.47, 0.055, 8, 20]} />
          <meshStandardMaterial color="#3a2f22" roughness={0.8} emissive="#1c2a10" emissiveIntensity={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.18, 0.44]}>
        <boxGeometry args={[0.07, 1.7, 0.03]} />
        <meshBasicMaterial color="#9fe870" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.02, 0.1]}>
        <sphereGeometry args={[0.24, 14, 12]} />
        <meshStandardMaterial color="#c8a888" roughness={0.65} emissive="#3a2818" emissiveIntensity={0.5} />
      </mesh>
      <pointLight position={[0, 1.3, 0.7]} intensity={4} distance={5} color="#9fe870" />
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
