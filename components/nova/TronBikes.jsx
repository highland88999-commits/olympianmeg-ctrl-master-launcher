// components/nova/TronBikes.jsx — NOVA tron bikes.
//
// Merlin's signature single-rider space bikes. Shared design language:
// nose points +Z, narrow elongated frame, glass rider canopy, two side
// trim-thruster pods (cylinders with glow discs), one accent stripe, small
// engine glow at the stern. No bloom, no postprocessing — glows stay local
// so the deep-space backdrop stays readable.

'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { NOVA_WRAPS } from '@/lib/nova-wraps';
import { useNovaWrap } from './useNovaWrap';

// Brand livery wraps — Merlin's Nexus Vortex graphics, generated per the
// BABEL texture convention into public/textures/nova/TronBikes/.
// Loaded imperatively (no Suspense): the hull falls back to plain paint
// until the wrap arrives, so pages never block on it.
const WRAPS = {
  wisp: '/textures/nova/TronBikes/wisp-wrap.png',
  comet: '/textures/nova/TronBikes/comet-wrap.png',
  atlas: '/textures/nova/TronBikes/atlas-wrap.png',
};

function useWrapTexture(path) {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(
      path,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.MirroredRepeatWrapping;
        t.wrapT = THREE.MirroredRepeatWrapping;
        t.anisotropy = 4;
        if (alive) setTex(t);
      },
      undefined,
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [path]);
  return tex;
}

function Paint({ wrap = null }) {
  return (
    <meshPhysicalMaterial
      color={wrap ? '#ffffff' : '#0b1220'}
      map={wrap || undefined}
      metalness={0.75}
      roughness={0.28}
      clearcoat={1.0}
      clearcoatRoughness={0.12}
    />
  );
}

function Glass() {
  const wrap = useNovaWrap(NOVA_WRAPS.bikeGlass, 2, 1);
  return (
    <meshPhysicalMaterial
      map={wrap || undefined}
      color="#5a7a9a"
      metalness={0.9}
      roughness={0.08}
      clearcoat={1.0}
    />
  );
}

function PodShell() {
  const wrap = useNovaWrap(NOVA_WRAPS.bikePodShell, 2, 1);
  return <meshStandardMaterial map={wrap || undefined} color="#3a4658" roughness={0.85} />;
}

// Glow trim wears the digital-rain wrap tinted to the bike's colour —
// no bare flat glow anywhere on the bike (Merlin, Dec 23 2026).
function GlowMaterial({ color, opacity = 0.9, doubleSide = false }) {
  const wrap = useNovaWrap(NOVA_WRAPS.bikeGlow, 3, 1);
  return (
    <meshBasicMaterial
      map={wrap || undefined}
      color={color}
      transparent
      opacity={opacity}
      side={doubleSide ? THREE.DoubleSide : THREE.FrontSide}
    />
  );
}

// Side trim-thruster pods: horizontal cylinders, glow disc on each end.
// This is the tron bike's signature silhouette.
function TrimThrusterPods({ color = '#00ffcc', xOffset = 0.85, scale = 1 }) {
  return (
    <group>
      {[xOffset, -xOffset].map((x, i) => (
        <group key={i} position={[x, 0.55, -0.2]} scale={scale}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.26, 1.1, 20]} />
            <PodShell />
          </mesh>
          {/* front glow disc */}
          <mesh position={[0, 0, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 20]} />
            <GlowMaterial color={color} opacity={0.9} doubleSide />
          </mesh>
          {/* rear glow disc */}
          <mesh position={[0, 0, -0.58]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 20]} />
            <GlowMaterial color={color} opacity={0.9} doubleSide />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// One accent stripe along the spine.
function AccentStripe({ color = '#00ffcc', y = 0.62, length = 2.62, width = 0.46 }) {
  return (
    <mesh position={[0, y, 0.1]}>
      <boxGeometry args={[width, 0.05, length]} />
      <GlowMaterial color={color} opacity={0.55} />
    </mesh>
  );
}

// Engine glow: a single small disc at the stern (-Z). Local only.
function EngineGlow({ color = '#00ffcc', y = 0.5, r = 0.14, z = -1.35 }) {
  return (
    <mesh position={[0, y, z]}>
      <circleGeometry args={[r, 20]} />
      <GlowMaterial color={color} opacity={0.9} doubleSide />
    </mesh>
  );
}

// WISP — agile scout. Slim swept frame, small canopy, tight pods.
//
// wrapTexture (optional): a per-instance livery texture that overrides
// the shared brand wrap on THIS bike only — the hub bike's "Olympus
// Storm" wrap (lib/olympus-storm-wrap.js). Earth and nova/argo never
// pass it, so their Wisps are byte-identical to before. When a livery
// is present the hull takes a material array: BoxGeometry reads a
// texture stern->nose on the -X flank but nose->stern on the +X flank
// (audited against the geometry's UVs), so the +X flank gets a
// horizontally flipped clone and the design reads nose-forward on
// BOTH sides. Material order: [+x, -x, +y, -y, +z, -z].
export function WispBike({ color = '#00ffcc', wrapTexture = null }) {
  const sharedWrap = useWrapTexture(WRAPS.wisp);
  const wrap = wrapTexture || sharedWrap;

  const hullMaterials = useMemo(() => {
    if (!wrapTexture) return null;
    const params = {
      color: '#ffffff',
      metalness: 0.75,
      roughness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    };
    const flipped = wrapTexture.clone();
    flipped.wrapS = THREE.RepeatWrapping;
    flipped.repeat.x = -1;
    flipped.needsUpdate = true;
    const plain = new THREE.MeshPhysicalMaterial({ ...params, map: wrapTexture });
    const flip = new THREE.MeshPhysicalMaterial({ ...params, map: flipped });
    return [flip, plain, plain, plain, plain, plain];
  }, [wrapTexture]);

  useEffect(() => {
    if (!hullMaterials) return undefined;
    return () => {
      for (const m of hullMaterials) {
        if (m.map && m.map !== wrapTexture) m.map.dispose();
        m.dispose();
      }
    };
  }, [hullMaterials, wrapTexture]);

  return (
    <group>
      {hullMaterials ? (
        <mesh position={[0, 0.62, 0.1]} rotation={[0.06, 0, 0]} material={hullMaterials}>
          <boxGeometry args={[0.42, 0.34, 2.6]} />
        </mesh>
      ) : (
        <mesh position={[0, 0.62, 0.1]} rotation={[0.06, 0, 0]}>
          <boxGeometry args={[0.42, 0.34, 2.6]} />
          <Paint wrap={wrap} />
        </mesh>
      )}
      {/* swept nose fins */}
      {[-1, 1].map((s, i) => (
        <mesh key={i} position={[s * 0.3, 0.55, 0.95]} rotation={[0, s * 0.35, 0]}>
          <boxGeometry args={[0.08, 0.3, 0.7]} />
          <Paint wrap={wrap} />
        </mesh>
      ))}
      {/* glass rider canopy */}
      <mesh position={[0, 0.95, 0.35]}>
        <sphereGeometry args={[0.3, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Glass />
      </mesh>
      <AccentStripe color={color} />
      <EngineGlow color={color} />
      <TrimThrusterPods color={color} xOffset={0.8} />
    </group>
  );
}

// COMET — balanced all-rounder. A touch longer, chin intake, mid pods.
export function CometBike({ color = '#38bdf8' }) {
  const wrap = useWrapTexture(WRAPS.comet);
  return (
    <group>
      <mesh position={[0, 0.62, 0]}>
        <boxGeometry args={[0.55, 0.42, 2.9]} />
        <Paint wrap={wrap} />
      </mesh>
      {/* chin intake */}
      <mesh position={[0, 0.35, 0.9]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.18, 0.5, 0.9]} />
        <PodShell />
      </mesh>
      {/* glass rider canopy */}
      <mesh position={[0, 0.98, 0.3]}>
        <sphereGeometry args={[0.36, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Glass />
      </mesh>
      <AccentStripe color={color} y={0.62} length={2.92} width={0.59} />
      <EngineGlow color={color} y={0.55} r={0.18} z={-1.5} />
      <TrimThrusterPods color={color} xOffset={0.95} />
    </group>
  );
}

// ATLAS — heavy hauler. Broad armored frame, big canopy, oversized pods,
// twin stern thrusters. Slow, planted, unstoppable.
export function AtlasBike({ color = '#f59e0b' }) {
  const wrap = useWrapTexture(WRAPS.atlas);
  return (
    <group>
      {/* broad armored hull */}
      <mesh position={[0, 0.66, 0]}>
        <boxGeometry args={[0.95, 0.6, 3.1]} />
        <Paint wrap={wrap} />
      </mesh>
      {/* armor shoulders */}
      {[-1, 1].map((s, i) => (
        <mesh key={i} position={[s * 0.62, 0.75, 0.2]}>
          <boxGeometry args={[0.28, 0.5, 1.6]} />
          <Paint wrap={wrap} />
        </mesh>
      ))}
      {/* big glass rider canopy */}
      <mesh position={[0, 1.1, 0.25]}>
        <sphereGeometry args={[0.45, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Glass />
      </mesh>
      {/* roll bar over the canopy */}
      <mesh position={[0, 1.25, -0.35]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.9, 0.12, 0.5]} />
        <PodShell />
      </mesh>
      <AccentStripe color={color} y={0.72} length={3.12} width={0.99} />
      {/* twin stern thrusters */}
      {[-0.22, 0.22].map((x, i) => (
        <mesh key={i} position={[x, 0.6, -1.58]}>
          <circleGeometry args={[0.16, 20]} />
          <GlowMaterial color={color} opacity={0.9} doubleSide />
        </mesh>
      ))}
      <TrimThrusterPods color={color} xOffset={1.15} scale={1.25} />
    </group>
  );
}

// Garage registry. Description is one plain-English line.
export const TRON_BIKES = [
  { key: 'wisp', name: 'Wisp', desc: 'Agile scout — fastest off the line, twitchy.', color: '#00ffcc', Cmp: WispBike },
  { key: 'comet', name: 'Comet', desc: 'Balanced all-rounder — steady and sharp.', color: '#38bdf8', Cmp: CometBike },
  { key: 'atlas', name: 'Atlas', desc: 'Heavy hauler — slow, planted, unstoppable.', color: '#f59e0b', Cmp: AtlasBike },
];

export function bikeByKey(key) {
  return TRON_BIKES.find((b) => b.key === key) || TRON_BIKES[0];
}
