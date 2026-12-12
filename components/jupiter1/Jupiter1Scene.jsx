// components/jupiter1/Jupiter1Scene.jsx
// JUPITER 1 — the atmosphere scene (Merlin, Dec 8, 2026).
//
// Jupiter has no solid surface, so there is no ground here at
// all: you fly through the gas giant's atmosphere above a giant
// banded Jupiter sphere, past floating approach stations, and
// skim helium from rigs on the 12 named approach plots. The
// camera stays where you leave it (the Blade Runner / Mars 2 orb
// rule) — drag to look, the on-screen stick to thrust. No
// barriers, no walls, no clamps, no turn-backs: open sky in
// every direction. Every control under the scene is a plain
// circle orb.
//
// Scene context guard from day one (the HomeScene pattern):
// a pre-flight WebGL probe before the Canvas ever mounts, plus
// a webglcontextlost listener once it exists — either failure
// shows a plain message instead of crashing the page.

'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { probeWebGL, resetWebGLProbeCache, watchContextLoss } from '@/lib/webgl-support';
import { texturePath } from '@/lib/textures/catalog';
import {
  jupiter1PlanetSurface,
  jupiter1CloudSurface,
  jupiter1MoonSurface,
  jupiter1StationSurfaceForArea,
  jupiter1PlotSurfaceForPlot,
  jupiter1RigSurfaceForPlot,
  jupiter1CrewDeckSurfaceForPlot,
  jupiter1DepotSurfaceForPlot,
  jupiter1MenuSurface,
  jupiter1PlotMarkerSurfaceForPlot,
  jupiter1StationBeaconSurfaceForArea,
  jupiter1StationMastSurfaceForArea,
  jupiter1RigBeaconSurfaceForPlot,
  jupiter1RigMastSurfaceForPlot,
} from '@/lib/jupiter1/wraps';
import { useJupiter1WrapTextures, wrapTextureForJupiter1 } from './jupiter1Textures';
import {
  glowRepeatFor, glowEmissiveIntensity, GLOW_SCROLL_RING,
} from '@/lib/jupiter1/glow';
import { GlowDistanceDriver, GlowSceneRegistrar } from '../GlowDistanceDriver';
import { AMBIENT_FLOOR } from '@/lib/glow-distance';
import { useWorldPersistence } from '@/components/world/WorldPersistence';

const HELIUM_PALE = '#f4f8ff';

// Area tints — the station and its plots wear the area's colour.
const AREA_TINTS = {
  'great-red-spot': '#c1440e',
  'europa-approach': '#cfe8ff',
  'ganymede-approach': '#9aa88a',
  'io-approach': '#e8c832',
};

function areaTint(areaId) {
  return AREA_TINTS[areaId] || '#f4f8ff';
}

// ── border glow (Mars 2 concept) ─────────────────────────────────────
// Every rig and approach plot wears its graphic GLOWING and
// SCROLLING — the photo as both map and emissiveMap, scrolling with
// the Hermes building-border spiral (0.02 offset units/s, mirrored
// on every edge), like Mars 2's BorderGlow. The wrap itself is the
// graphics round's: each band resolves it through
// wrapTextureForJupiter1 (one load for the whole scene) and this
// hook clones it per band so the repeat (one tile per metre) and
// the scroll offset are per band. While a wrap is still loading
// the band wears a procedural placeholder (a pale helium band with
// stripes, tinted per surface), so the glow + scroll are live from
// the first paint and the real wrap replaces the placeholder with
// no code change when it arrives.
const glowPlaceholderCache = new Map();

function makeGlowPlaceholderTexture(tint) {
  if (glowPlaceholderCache.has(tint)) return glowPlaceholderCache.get(tint);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 10, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(0, 13, 256, 6);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  glowPlaceholderCache.set(tint, tex);
  return tex;
}

// Clone the band's wrap (or the placeholder while it loads) so the
// repeat + scroll offset are this band's own. Disposes the clone
// when the band unmounts or the wrap arrives.
function useGlowBandTexture(wrapTex, tint, lengthM) {
  const bandTex = useMemo(() => {
    const src = wrapTex || makeGlowPlaceholderTexture(tint);
    const clone = src.clone();
    clone.needsUpdate = true;
    const r = glowRepeatFor(lengthM);
    clone.repeat.set(r.x, r.y);
    return clone;
  }, [wrapTex, tint, lengthM]);
  useEffect(() => () => { bandTex.dispose(); }, [bandTex]);
  return bandTex;
}

// Advances a glow band's texture offset each frame (the Hermes spiral).
function GlowScroll({ texture }) {
  useFrame((_, delta) => {
    if (!texture) return;
    texture.offset.x += GLOW_SCROLL_RING.x * delta;
    texture.offset.y += GLOW_SCROLL_RING.y * delta;
  });
  return null;
}

/** The banded Jupiter face, drawn on a canvas — no image assets. */
function makeJupiterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const bands = [
    ['#e8d5a8', 0.00], ['#c9a06a', 0.07], ['#efe3c2', 0.13],
    ['#b98a52', 0.20], ['#e6cf9e', 0.27], ['#a9713f', 0.34],
    ['#d9b47c', 0.41], ['#8f4a2a', 0.48], ['#e8d5a8', 0.55],
    ['#c98f4e', 0.62], ['#efe0b8', 0.70], ['#b07a42', 0.78],
    ['#e2c78f', 0.85], ['#9c6a38', 0.92], ['#e8d5a8', 1.00],
  ];
  for (let i = 0; i < bands.length - 1; i++) {
    const y0 = bands[i][1] * canvas.height;
    const y1 = bands[i + 1][1] * canvas.height;
    ctx.fillStyle = bands[i][0];
    ctx.fillRect(0, y0, canvas.width, y1 - y0 + 1);
  }
  // Wispy streaks inside the bands.
  for (let i = 0; i < 90; i++) {
    const y = Math.random() * canvas.height;
    const w = 60 + Math.random() * 260;
    const x = Math.random() * canvas.width;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,244,214,0.18)' : 'rgba(120,70,30,0.14)';
    ctx.fillRect(x, y, w, 2 + Math.random() * 5);
  }
  // The Great Red Spot — a rust oval in the southern bands.
  ctx.fillStyle = '#b3401e';
  ctx.beginPath();
  ctx.ellipse(640, 340, 92, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d95f33';
  ctx.beginPath();
  ctx.ellipse(640, 340, 66, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a93216';
  ctx.beginPath();
  ctx.ellipse(640, 340, 38, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function JupiterSphere({ textures }) {
  const canvasTexture = useMemo(() => makeJupiterTexture(), []);
  useEffect(() => () => canvasTexture.dispose(), [canvasTexture]);
  // The wrap is the surface; the procedural canvas stays as the
  // fallback so a missing graphic never blanks the planet.
  const wrapTex = wrapTextureForJupiter1(textures, jupiter1PlanetSurface());
  return (
    <mesh position={[0, -420, 0]} rotation={[0.12, 0, 0]}>
      <sphereGeometry args={[400, 48, 32]} />
      <meshStandardMaterial map={wrapTex || canvasTexture} roughness={0.9} metalness={0} />
    </mesh>
  );
}

function CloudLayer({ radius, y, speed, opacity, tint, textures, index }) {
  const ref = useRef(null);
  useFrame((state, delta) => {
    if (ref.current) ref.current.rotation.y += delta * speed;
  });
  // One shared cloud graphic on all three rings; the tint stays —
  // the build tints the wrap per ring.
  const tex = wrapTextureForJupiter1(textures, jupiter1CloudSurface(index));
  return (
    <mesh ref={ref} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius * 0.55, radius, 48]} />
      <meshBasicMaterial map={tex || undefined} color={tint} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function Station({ area, selected, textures }) {
  const beaconRef = useRef(null);
  useFrame((state) => {
    if (beaconRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.25;
      beaconRef.current.scale.set(s, s, s);
    }
  });
  const station = area.station || { x: 0, y: 40, z: 0 };
  const tint = areaTint(area.id);
  // The station ring graphic is the map AND the glow (emissiveMap);
  // the photo carries the area colour, so the material goes white
  // when the wrap is present and falls back to the tint without it.
  const ringTex = wrapTextureForJupiter1(textures, jupiter1StationSurfaceForArea(area.id, 'ring'));
  const ringGlowTex = useGlowBandTexture(ringTex, tint, 88);
  const deckTex = wrapTextureForJupiter1(textures, jupiter1StationSurfaceForArea(area.id, 'deck'));
  // The beacon sphere is unlit — the area orb graphic IS the light.
  // The mast is plain grey metal: map only, no glow, no scroll.
  const beaconTex = wrapTextureForJupiter1(textures, jupiter1StationBeaconSurfaceForArea(area.id));
  const mastTex = wrapTextureForJupiter1(textures, jupiter1StationMastSurfaceForArea(area.id));
  return (
    <group position={[station.x, station.y, station.z]}>
      {/* Floating platform: a ring + deck + beacon. */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[14, 1.1, 12, 48]} />
        <meshStandardMaterial map={ringGlowTex} color="#ffffff" roughness={0.5} metalness={0.4} emissive="#ffffff" emissiveIntensity={glowEmissiveIntensity()} emissiveMap={ringGlowTex} />
      </mesh>
      <GlowScroll texture={ringGlowTex} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[11, 11, 1.2, 32]} />
        <meshStandardMaterial map={deckTex || undefined} color={deckTex ? '#ffffff' : '#2a2f3a'} roughness={0.7} metalness={0.5} />
      </mesh>
      <mesh ref={beaconRef} position={[0, 5, 0]}>
        <sphereGeometry args={[1.6, 16, 12]} />
        <meshBasicMaterial map={beaconTex || undefined} color={beaconTex ? '#ffffff' : (selected ? HELIUM_PALE : tint)} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 5, 8]} />
        <meshStandardMaterial map={mastTex || undefined} color={mastTex ? '#ffffff' : '#8a93a5'} roughness={0.5} metalness={0.6} />
      </mesh>
    </group>
  );
}

function PlotPad({ plot, selected, onSelectPlot, dragMovedRef, textures }) {
  const tint = areaTint(plot.areaId);
  const pos = [plot.x, plot.y, plot.z];
  const ringTex = wrapTextureForJupiter1(textures, jupiter1PlotSurfaceForPlot(plot.id));
  const ringGlowTex = useGlowBandTexture(ringTex, selected ? HELIUM_PALE : tint, 31);
  // The marker sphere is unlit — the area orb graphic IS the light.
  const markerTex = wrapTextureForJupiter1(textures, jupiter1PlotMarkerSurfaceForPlot(plot.id));
  return (
    <group position={pos}>
      {/* Faint outlined pad on an unclaimed plot — tap to claim. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (dragMovedRef && dragMovedRef.current) return;
          if (onSelectPlot) onSelectPlot(plot.id);
        }}
      >
        <ringGeometry args={[4.4, 5.4, 32]} />
        <meshBasicMaterial map={ringGlowTex} color="#ffffff" transparent opacity={selected ? 0.95 : 0.45} side={THREE.DoubleSide} />
      </mesh>
      <GlowScroll texture={ringGlowTex} />
      <mesh position={[0, 0.4, 0]}>
        <sphereGeometry args={[0.9, 12, 10]} />
        <meshBasicMaterial map={markerTex || undefined} color={markerTex ? '#ffffff' : (selected ? HELIUM_PALE : tint)} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}

function MineRig({ plot, building, selected, onSelectPlot, dragMovedRef, textures }) {
  const tankRef = useRef(null);
  useFrame((state) => {
    if (tankRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.6 + plot.x) * 0.06;
      tankRef.current.scale.set(s, s, s);
    }
  });
  const tint = areaTint(plot.areaId);
  const scale = 1 + (building.tier - 1) * 0.35;
  const pos = [plot.x, plot.y, plot.z];
  // Tiers share the graphics; the rig grows, the wrap scales (the
  // whole group scales with tier). The tank is clear glass — its
  // graphic is the light inside it (emissiveMap only, never map).
  const platformTex = wrapTextureForJupiter1(textures, jupiter1RigSurfaceForPlot(plot.id, 'platform'));
  const borderTex = wrapTextureForJupiter1(textures, jupiter1RigSurfaceForPlot(plot.id, 'border'));
  const borderGlowTex = useGlowBandTexture(borderTex, selected ? HELIUM_PALE : tint, 33);
  const scoopTex = wrapTextureForJupiter1(textures, jupiter1RigSurfaceForPlot(plot.id, 'scoop'));
  const tankGlowTex = wrapTextureForJupiter1(textures, jupiter1RigSurfaceForPlot(plot.id, 'tank'));
  // The rig beacon sphere is unlit — the helium-pale orb graphic IS
  // the light. The mast is plain grey metal: map only, no glow, no scroll.
  const beaconTex = wrapTextureForJupiter1(textures, jupiter1RigBeaconSurfaceForPlot(plot.id));
  const mastTex = wrapTextureForJupiter1(textures, jupiter1RigMastSurfaceForPlot(plot.id));
  return (
    <group
      position={pos}
      scale={[scale, scale, scale]}
      onClick={(e) => {
        e.stopPropagation();
        if (dragMovedRef && dragMovedRef.current) return;
        if (onSelectPlot) onSelectPlot(plot.id);
      }}
    >
      {/* Platform + intake scoop + glowing pale helium tank + beacon. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <cylinderGeometry args={[5, 5.6, 0.8, 24]} />
        <meshStandardMaterial map={platformTex || undefined} color={platformTex ? '#ffffff' : '#2a2f3a'} roughness={0.7} metalness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.7, 0]}>
        <torusGeometry args={[5.2, 0.28, 8, 32]} />
        <meshBasicMaterial map={borderGlowTex} color="#ffffff" />
      </mesh>
      <GlowScroll texture={borderGlowTex} />
      <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 3, 0, 0]}>
        <coneGeometry args={[1.8, 3.4, 16, 1, true]} />
        <meshStandardMaterial map={scoopTex || undefined} color={scoopTex ? '#ffffff' : '#8a93a5'} roughness={0.4} metalness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={tankRef} position={[0, 5.2, 0]}>
        <sphereGeometry args={[1.9, 20, 14]} />
        <meshStandardMaterial color={HELIUM_PALE} roughness={0.15} metalness={0.1} emissive={HELIUM_PALE} emissiveIntensity={0.55} emissiveMap={tankGlowTex || undefined} transparent opacity={0.92} />
      </mesh>
      <mesh position={[2.6, 3.4, 0]}>
        <sphereGeometry args={[0.55, 10, 8]} />
        <meshBasicMaterial map={beaconTex || undefined} color={beaconTex ? '#ffffff' : HELIUM_PALE} />
      </mesh>
      <mesh position={[2.6, 2.2, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 2.4, 8]} />
        <meshStandardMaterial map={mastTex || undefined} color={mastTex ? '#ffffff' : '#8a93a5'} roughness={0.5} metalness={0.6} />
      </mesh>
    </group>
  );
}

function CrewDeckMesh({ plot, building, selected, onSelectPlot, dragMovedRef, textures }) {
  const pos = [plot.x, plot.y, plot.z];
  const habTex = wrapTextureForJupiter1(textures, jupiter1CrewDeckSurfaceForPlot(plot.id, 'hab'));
  const roofTex = wrapTextureForJupiter1(textures, jupiter1CrewDeckSurfaceForPlot(plot.id, 'roof'));
  const ringTex = wrapTextureForJupiter1(textures, jupiter1CrewDeckSurfaceForPlot(plot.id, 'ring'));
  const ringGlowTex = useGlowBandTexture(ringTex, selected ? HELIUM_PALE : '#7fa8c9', 30);
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        if (dragMovedRef && dragMovedRef.current) return;
        if (onSelectPlot) onSelectPlot(plot.id);
      }}
    >
      {/* A small hab module for the crew. */}
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[7, 3.2, 4.4]} />
        <meshStandardMaterial map={habTex || undefined} color={habTex ? '#ffffff' : '#3a4256'} roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 3.6, 0]}>
        <cylinderGeometry args={[1.4, 1.4, 0.8, 16]} />
        <meshStandardMaterial map={roofTex || undefined} color={HELIUM_PALE} roughness={0.3} metalness={0.2} emissive={HELIUM_PALE} emissiveIntensity={0.35} emissiveMap={roofTex || undefined} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <ringGeometry args={[4.4, 5, 24]} />
        <meshBasicMaterial map={ringGlowTex} color="#ffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      <GlowScroll texture={ringGlowTex} />
    </group>
  );
}

function DepotMesh({ plot, building, selected, onSelectPlot, dragMovedRef, textures }) {
  const pos = [plot.x, plot.y, plot.z];
  const tankTex = wrapTextureForJupiter1(textures, jupiter1DepotSurfaceForPlot(plot.id, 'tank'));
  const domeTex = wrapTextureForJupiter1(textures, jupiter1DepotSurfaceForPlot(plot.id, 'dome'));
  const ringTex = wrapTextureForJupiter1(textures, jupiter1DepotSurfaceForPlot(plot.id, 'ring'));
  const ringGlowTex = useGlowBandTexture(ringTex, selected ? HELIUM_PALE : '#ffd24d', 30);
  return (
    <group
      position={pos}
      onClick={(e) => {
        e.stopPropagation();
        if (dragMovedRef && dragMovedRef.current) return;
        if (onSelectPlot) onSelectPlot(plot.id);
      }}
    >
      {/* A storage tank — the Depot raises every mine's cap. */}
      <mesh position={[0, 2.4, 0]}>
        <cylinderGeometry args={[2.6, 2.6, 4.8, 20]} />
        <meshStandardMaterial map={tankTex || undefined} color={tankTex ? '#ffffff' : '#4a3f2a'} roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <sphereGeometry args={[2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={domeTex || undefined} color={domeTex ? '#ffffff' : '#6a5a35'} roughness={0.55} metalness={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}>
        <ringGeometry args={[4.4, 5, 24]} />
        <meshBasicMaterial map={ringGlowTex} color="#ffffff" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      <GlowScroll texture={ringGlowTex} />
    </group>
  );
}

function Moons({ textures }) {
  const moons = useMemo(() => [
    { name: 'Europa', pos: [-260, 150, -320], size: 7, color: '#dfeefc' },
    { name: 'Ganymede', pos: [300, 190, -260], size: 10, color: '#b9c4ae' },
    { name: 'Io', pos: [40, 220, -380], size: 6, color: '#e8d24a' },
  ], []);
  return (
    <group>
      {moons.map((m) => {
        const tex = wrapTextureForJupiter1(textures, jupiter1MoonSurface(m.name));
        return (
          <mesh key={m.name} position={m.pos}>
            <sphereGeometry args={[m.size, 24, 16]} />
            <meshStandardMaterial map={tex || undefined} color={tex ? '#ffffff' : m.color} roughness={0.9} metalness={0} />
          </mesh>
        );
      })}
    </group>
  );
}

function Starfield() {
  const geometry = useMemo(() => {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 700 + Math.random() * 500;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.9 + 40;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry}>
      <pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} transparent opacity={0.9} />
    </points>
  );
}

function Sun() {
  return (
    <group position={[-420, 320, -500]}>
      <mesh>
        <sphereGeometry args={[26, 24, 16]} />
        <meshBasicMaterial color="#fff3c4" />
      </mesh>
      <pointLight color="#fff3c4" intensity={2.2} distance={0} decay={0} />
    </group>
  );
}

// Fly controls: drag to look, the stick to thrust. The camera
// stays where it is left — nothing recentres it.
function FlyControls({ stickRef, dragRef, onPose, onSpeed }) {
  const { camera } = useThree();
  const poseRef = useRef({ yaw: 0.35, pitch: -0.08, pos: new THREE.Vector3(0, 90, 330) });
  const lastPoseReportRef = useRef(0);
  const speedRef = useRef(0);

  useEffect(() => {
    camera.position.copy(poseRef.current.pos);
  }, [camera]);

  // Spawn persistence + return-to-base (Merlin, Dec 11, 2026): return
  // where you left in Jupiter 1's sky; BASE is the arrival viewpoint.
  useWorldPersistence({
    key: 'jupiter-1', route: '/jupiter-1', label: 'Jupiter 1 arrival',
    base: { x: 0, y: 90, z: 330, yaw: 0.35, pitch: -0.08 },
    getPose: () => ({
      x: poseRef.current.pos.x, y: poseRef.current.pos.y, z: poseRef.current.pos.z,
      yaw: poseRef.current.yaw, pitch: poseRef.current.pitch,
    }),
    setPose: (pose) => {
      poseRef.current.pos.set(pose.x, pose.y, pose.z);
      poseRef.current.yaw = pose.yaw;
      poseRef.current.pitch = pose.pitch;
      camera.position.copy(poseRef.current.pos);
    },
  });

  useFrame((state, delta) => {
    const pose = poseRef.current;
    const drag = dragRef.current || { dx: 0, dy: 0 };
    if (drag.dx !== 0 || drag.dy !== 0) {
      pose.yaw -= drag.dx * 0.004;
      pose.pitch -= drag.dy * 0.004;
      pose.pitch = Math.max(-1.2, Math.min(1.2, pose.pitch));
      drag.dx = 0;
      drag.dy = 0;
    }
    const stick = stickRef.current || { x: 0, y: 0, up: 0 };
    const fwd = new THREE.Vector3(
      -Math.sin(pose.yaw) * Math.cos(pose.pitch),
      Math.sin(pose.pitch),
      -Math.cos(pose.yaw) * Math.cos(pose.pitch),
    );
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const speed = 42;
    const move = new THREE.Vector3();
    move.addScaledVector(fwd, -stick.y * speed * delta);
    move.addScaledVector(right, stick.x * speed * delta);
    move.addScaledVector(up, (stick.up || 0) * speed * delta);
    speedRef.current = move.length() / Math.max(delta, 0.001);
    pose.pos.add(move);
    camera.position.copy(pose.pos);
    camera.rotation.set(0, 0, 0);
    camera.rotateY(pose.yaw);
    camera.rotateX(pose.pitch);
    if (onSpeed) onSpeed(Math.round(speedRef.current));
    const now = state.clock.elapsedTime;
    if (onPose && now - lastPoseReportRef.current > 0.5) {
      lastPoseReportRef.current = now;
      onPose({
        x: pose.pos.x, y: pose.pos.y, z: pose.pos.z,
        headingDeg: Math.round((((pose.yaw * 180) / Math.PI) % 360 + 360) % 360),
        speed: Math.round(speedRef.current),
      });
    }
  });
  return null;
}

export default function Jupiter1Scene({
  plots = [], areas = [], buildings = [], buildMode = false,
  selectedPlotId = null, onSelectPlot, onPose, onSpeed,
}) {
  const [webglOk, setWebglOk] = useState(() => probeWebGL());
  const [contextLost, setContextLost] = useState(false);
  // The wrap textures load once for the whole scene (one useTexture
  // call); every mesh below reads from this map, and a missing
  // graphic falls back to its plain procedural colour.
  // The wrap textures load once for the whole scene (a plain
  // THREE.TextureLoader, no R3F hooks — safe to call outside the
  // Canvas; see jupiter1Textures.jsx, crash fix Dec 8, 2026); every
  // mesh below reads from this map, and a missing graphic falls back
  // to its plain procedural colour.
  const textures = useJupiter1WrapTextures();
  // Menu graphics are DOM backgrounds (texturePath, not the 3D load).
  const stickBg = texturePath(jupiter1MenuSurface('stick'));
  const stickRef = useRef({ x: 0, y: 0, up: 0 });
  const dragRef = useRef({ dx: 0, dy: 0 });
  const dragMovedRef = useRef(false);
  const dragStartRef = useRef(null);
  const stickActiveRef = useRef(null);
  const stickBaseRef = useRef(null);
  const [stickKnob, setStickKnob] = useState({ x: 0, y: 0 });
  const [vertical, setVertical] = useState(0);

  const buildingByPlot = useMemo(() => {
    const map = new Map();
    for (const b of buildings || []) map.set(b.plotId, b);
    return map;
  }, [buildings]);

  const selectedAreaId = useMemo(() => {
    const plot = (plots || []).find((p) => p.id === selectedPlotId);
    return plot ? plot.areaId : null;
  }, [plots, selectedPlotId]);

  const handleCanvasCreated = useCallback(({ gl }) => {
    const stop = watchContextLoss(gl.domElement, {
      onLost: () => setContextLost(true),
      onRestored: () => setContextLost(false),
    });
    return stop;
  }, []);

  // Drag-to-look on the scene wrapper. A drag that moves more
  // than a few pixels is a look, not a tap — plot taps ignore it.
  function onPointerDown(e) {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    dragMovedRef.current = false;
  }
  function onPointerMove(e) {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) dragMovedRef.current = true;
    dragRef.current.dx += dx;
    dragRef.current.dy += dy;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp() {
    dragStartRef.current = null;
    setTimeout(() => { dragMovedRef.current = false; }, 0);
  }

  function stickPointerDown(e) {
    stickActiveRef.current = e.pointerId;
    stickBaseRef.current = { x: e.clientX, y: e.clientY };
    if (e.currentTarget.setPointerCapture) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already released */ }
    }
  }
  function stickPointerMove(e) {
    if (stickActiveRef.current !== e.pointerId || !stickBaseRef.current) return;
    const dx = Math.max(-44, Math.min(44, e.clientX - stickBaseRef.current.x));
    const dy = Math.max(-44, Math.min(44, e.clientY - stickBaseRef.current.y));
    stickRef.current.x = dx / 44;
    stickRef.current.y = dy / 44;
    setStickKnob({ x: dx, y: dy });
  }
  function stickPointerUp(e) {
    if (stickActiveRef.current !== e.pointerId) return;
    stickActiveRef.current = null;
    stickBaseRef.current = null;
    stickRef.current.x = 0;
    stickRef.current.y = 0;
    setStickKnob({ x: 0, y: 0 });
  }
  function setUp(value) {
    setVertical(value);
    stickRef.current.up = value;
  }

  if (!webglOk || contextLost) {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, background: '#0b1020', color: '#f4f8ff', padding: 20, textAlign: 'center' }}>
        <div style={{ fontSize: 15, letterSpacing: 2 }}>3D IS UNAVAILABLE ON THIS DEVICE</div>
        <div style={{ fontSize: 13, color: '#b9c4d6', lineHeight: 1.6, maxWidth: 340 }}>
          This browser couldn&apos;t start WebGL, so the Jupiter 1 sky is resting.
          Your mines keep working — open the build panel to collect your helium.
        </div>
        <button
          type="button"
          onClick={() => { resetWebGLProbeCache(); setWebglOk(probeWebGL()); setContextLost(false); }}
          style={{ borderRadius: 999, border: '2px solid #f4f8ff', background: 'transparent', color: '#f4f8ff', padding: '10px 18px', fontSize: 13, cursor: 'pointer' }}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      <Canvas
        camera={{ fov: 60, near: 0.5, far: 2500, position: [0, 90, 330] }}
        onCreated={handleCanvasCreated}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#0b1020']} />
        <ambientLight intensity={0.55} />
        {/* GLOW RULE (Merlin, Dec 8): one driver updates every
            registered glowing material per frame; the registrar
            below anchors each material to its own mesh. A 0.1
            neutral ambient floor keeps surfaces that never glow
            from ever rendering pitch black. The distant sun is a
            basic material (already full-bright) and is left alone. */}
        <ambientLight intensity={AMBIENT_FLOOR} color="#ffffff" />
        <GlowDistanceDriver />
        <directionalLight position={[-300, 400, -300]} intensity={1.1} color="#fff3c4" />
        <Starfield />
        <Sun />
        <Moons textures={textures} />
        <JupiterSphere textures={textures} />
        <CloudLayer radius={330} y={-6} speed={0.004} opacity={0.16} tint="#e8d5a8" index={1} textures={textures} />
        <CloudLayer radius={300} y={18} speed={-0.003} opacity={0.12} tint="#c9a06a" index={2} textures={textures} />
        <CloudLayer radius={260} y={46} speed={0.002} opacity={0.10} tint="#f4f8ff" index={3} textures={textures} />
        {(areas || []).map((area) => (
          <Station key={area.id} area={area} selected={area.id === selectedAreaId} textures={textures} />
        ))}
        {(plots || []).map((plot) => {
          const building = buildingByPlot.get(plot.id) || null;
          const selected = plot.id === selectedPlotId;
          const show = buildMode || building || selected;
          if (!show) return null;
          if (!building) {
            return <PlotPad key={plot.id} plot={plot} selected={selected} onSelectPlot={onSelectPlot} dragMovedRef={dragMovedRef} textures={textures} />;
          }
          if (building.kind === 'mine') {
            return <MineRig key={plot.id} plot={plot} building={building} selected={selected} onSelectPlot={onSelectPlot} dragMovedRef={dragMovedRef} textures={textures} />;
          }
          if (building.kind === 'crew-deck') {
            return <CrewDeckMesh key={plot.id} plot={plot} building={building} selected={selected} onSelectPlot={onSelectPlot} dragMovedRef={dragMovedRef} textures={textures} />;
          }
          if (building.kind === 'depot') {
            return <DepotMesh key={plot.id} plot={plot} building={building} selected={selected} onSelectPlot={onSelectPlot} dragMovedRef={dragMovedRef} textures={textures} />;
          }
          return null;
        })}
        <GlowSceneRegistrar deps={[areas, plots]} />
        <FlyControls stickRef={stickRef} dragRef={dragRef} onPose={onPose} onSpeed={onSpeed} />
      </Canvas>

      {/* Thrust stick — push up to fly forward, down to back off, sideways to strafe. */}
      <div
        role="group"
        aria-label="Fly stick — push to thrust"
        onPointerDown={stickPointerDown}
        onPointerMove={stickPointerMove}
        onPointerUp={stickPointerUp}
        onPointerCancel={stickPointerUp}
        style={{
          position: 'absolute', left: 16, bottom: 16, zIndex: 5,
          width: 112, height: 112, borderRadius: '50%',
          border: '2px solid #f4f8ff', background: 'rgba(5,8,20,0.55)',
          backgroundImage: stickBg ? `url(${stickBg})` : undefined, backgroundSize: 'cover',
          touchAction: 'none',
        }}
      >
        <div style={{
          position: 'absolute', left: `calc(50% + ${stickKnob.x}px)`, top: `calc(50% + ${stickKnob.y}px)`,
          width: 48, height: 48, borderRadius: '50%', transform: 'translate(-50%, -50%)',
          background: '#f4f8ff', opacity: 0.9,
        }} />
      </div>

      {/* Up / down thrust orbs. */}
      <div style={{ position: 'absolute', right: 16, bottom: 16, zIndex: 5, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          aria-label="Thrust up"
          onPointerDown={() => setUp(1)}
          onPointerUp={() => setUp(0)}
          onPointerLeave={() => setUp(0)}
          style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid #f4f8ff', background: vertical === 1 ? '#f4f8ff' : 'rgba(5,8,20,0.55)', color: vertical === 1 ? '#0b1020' : '#f4f8ff', fontSize: 20, cursor: 'pointer', touchAction: 'none' }}
        >
          ▲
        </button>
        <button
          type="button"
          aria-label="Thrust down"
          onPointerDown={() => setUp(-1)}
          onPointerUp={() => setUp(0)}
          onPointerLeave={() => setUp(0)}
          style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid #f4f8ff', background: vertical === -1 ? '#f4f8ff' : 'rgba(5,8,20,0.55)', color: vertical === -1 ? '#0b1020' : '#f4f8ff', fontSize: 20, cursor: 'pointer', touchAction: 'none' }}
        >
          ▼
        </button>
      </div>
    </div>
  );
}
