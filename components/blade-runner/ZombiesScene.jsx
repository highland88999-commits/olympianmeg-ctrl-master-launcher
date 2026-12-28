// components/blade-runner/ZombiesScene.jsx — the 3D seat of the
// Blade Runner ZOMBIES mode: the Umbrella Corp building in every
// city wearing its delivered wraps (lib/blade-runner/zombies-wraps.js,
// art landed Dec 12, 2026; procedural placeholder canvas keyed by
// surface id while a texture loads or if a file goes missing —
// never white, never magenta), the neon portal threshold, animated
// procedural zombie figures in their sheet cloth, horn drops on
// their ground rings and the fire tracer.
//
// The page owns the session (lib/blade-runner/zombies.js) and writes
// render state into zombiesRef.current every logic tick:
//   { renderZombies: [{id,type,x,z,yaw,scale,healthFrac,flash}],
//     renderDrops: [{id,horn,x,z}],
//     tracer: {x1,z1,x2,z2,atMs} | null }
// This component only renders that state; it invents no numbers.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { umbrellaSites, HORNS, ZOMBIE_TYPES } from '@/lib/blade-runner/zombies';
import { wrapForSurface } from '@/lib/blade-runner/zombies-wraps';
import { CITIES } from '@/lib/blade-runner/world';

const MAX_RENDER_ZOMBIES = 96; // 32 fast alive PER BUILDING x 3 Umbrella buildings (Merlin, Dec 22, 2026); page sends nearest first
const MAX_RENDER_DROPS = 16;
const UMBRELLA_RED = '#ff2a1e';

// --- procedural placeholder textures, keyed by surface id ---------------
// One canvas per surface id: the fallback colour as the base, the
// emissive as the accent pattern (window grid / stripes / mark), so
// every surface reads as itself before the real art lands. The
// texture is named after its surface id.
const textureCache = new Map();
function placeholderTexture(surfaceId) {
  if (textureCache.has(surfaceId)) return textureCache.get(surfaceId);
  const spec = wrapForSurface(surfaceId);
  const fallback = spec ? spec.fallback : { color: '#23262b', emissive: '#3d0d10' };
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = fallback.color;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = fallback.emissive;
  if (surfaceId.includes('window') || surfaceId.includes('facade') || surfaceId.includes('lab') || surfaceId.includes('lobby')) {
    // Lit-window / panel grid.
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 6; x++) {
        g.globalAlpha = 0.25 + ((x * 7 + y * 13) % 5) * 0.16;
        g.fillRect(10 + x * 42, 10 + y * 31, 28, 18);
      }
    }
    g.globalAlpha = 1;
  } else if (surfaceId.includes('umbrella-mark')) {
    // The mark: alternating red / bone wedges in a ring.
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#c9c2b2' : '#8e1f26';
      g.beginPath();
      g.moveTo(128, 128);
      g.arc(128, 128, 105, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4);
      g.closePath();
      g.fill();
    }
    g.fillStyle = fallback.color;
    g.beginPath();
    g.arc(128, 128, 26, 0, Math.PI * 2);
    g.fill();
  } else if (surfaceId.includes('spawn-dark') || surfaceId.includes('emergence')) {
    const grad = g.createRadialGradient(128, 150, 10, 128, 150, 150);
    grad.addColorStop(0, fallback.emissive);
    grad.addColorStop(1, fallback.color);
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  } else {
    // Diagonal corporate stripes for everything else.
    g.globalAlpha = 0.55;
    for (let i = -4; i < 10; i++) {
      g.save();
      g.translate(i * 42, 0);
      g.rotate(0.6);
      g.fillRect(0, -80, 16, 420);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  // Panel seams so flat faces never read as blank colour.
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 254, 254);
  g.beginPath();
  g.moveTo(128, 0); g.lineTo(128, 256);
  g.moveTo(0, 128); g.lineTo(256, 128);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.name = surfaceId;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  if (spec) tex.repeat.set(spec.repeat.x, spec.repeat.y);
  textureCache.set(surfaceId, tex);
  return tex;
}

// --- delivered wrap textures: load if present, placeholder if not ---
// Perfect Storm pattern: TextureLoader onError resolves to null and
// the procedural placeholder keeps wearing the surface — an unloaded
// or missing face never flashes white and never crashes the scene.
const wrapTexCache = new Map(); // surfaceId -> { tex, waiters }
function loadWrapTexture(surfaceId, onReady) {
  const entry = wrapTexCache.get(surfaceId);
  if (entry) {
    if (entry.tex) { if (onReady) onReady(entry.tex); return entry.tex; }
    if (onReady && !entry.failed) entry.waiters.push(onReady);
    return null;
  }
  const spec = wrapForSurface(surfaceId);
  if (!spec) { wrapTexCache.set(surfaceId, { tex: null, waiters: [], failed: true }); return null; }
  const fresh = { tex: null, waiters: onReady ? [onReady] : [], failed: false };
  wrapTexCache.set(surfaceId, fresh); // in flight: placeholder meanwhile
  new THREE.TextureLoader().load(
    spec.path,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      const wrapMode = spec.tiling === 'mirrored-repeat'
        ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
      loaded.wrapS = wrapMode;
      loaded.wrapT = wrapMode;
      loaded.repeat.set(spec.repeat.x, spec.repeat.y);
      loaded.anisotropy = 4;
      fresh.tex = loaded;
      for (const waiter of fresh.waiters.splice(0)) waiter(loaded);
    },
    undefined,
    () => { fresh.failed = true; fresh.waiters.length = 0; }
  );
  return null;
}

function useWrapTexture(surfaceId) {
  const [tex, setTex] = useState(() => (wrapTexCache.get(surfaceId) || {}).tex || null);
  useEffect(() => {
    let alive = true;
    const ready = loadWrapTexture(surfaceId, (loaded) => { if (alive) setTex(loaded); });
    if (ready) setTex(ready);
    return () => { alive = false; };
  }, [surfaceId]);
  return tex;
}

function WrapMaterial({ surfaceId, ...rest }) {
  const spec = wrapForSurface(surfaceId);
  const fallback = spec ? spec.fallback : { color: '#23262b', emissive: '#120a0a', emissiveIntensity: 0.12, roughness: 0.85, metalness: 0.1, transparent: false, opacity: 1 };
  const placeholder = useMemo(() => placeholderTexture(surfaceId), [surfaceId]);
  const art = useWrapTexture(surfaceId);
  const map = art || placeholder;
  return (
    <meshStandardMaterial
      map={map}
      // White only as the tint multiplier once real art is on the
      // surface (the art carries its own colour); the placeholder
      // path keeps the registry fallback tint — never a white face.
      color={art ? '#ffffff' : fallback.color}
      emissive={fallback.emissive}
      emissiveMap={map}
      emissiveIntensity={fallback.emissiveIntensity}
      roughness={fallback.roughness}
      metalness={fallback.metalness}
      transparent={fallback.transparent}
      opacity={fallback.opacity}
      {...rest}
    />
  );
}

// --- the Umbrella building ----------------------------------------------
// Local frame: +z points out of the portal face (toward the city
// centre). Footprint 28x28, height 90 (DERIVED_NUMBERS): podium 0-9,
// tower 9-84, crown 84-90 with the rooftop on top.
// UMBRELLA CORP name sign (Merlin, Dec 28 2026: findable in every
// city/district): one shared canvas plate, mounted on ALL FOUR
// tower faces below — before this the signage/mark faced only the
// portal face (toward the city centre), so from any other street
// the tower read as a plain red-lit block.
let umbrellaSignTex = null;
function umbrellaSignTexture() {
  if (umbrellaSignTex) return umbrellaSignTex;
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0a12'; g.fillRect(0, 0, 1024, 128);
  g.strokeStyle = UMBRELLA_RED; g.lineWidth = 6; g.strokeRect(6, 6, 1012, 116);
  g.fillStyle = UMBRELLA_RED;
  g.font = 'bold 72px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('☂ UMBRELLA CORP', 512, 68);
  umbrellaSignTex = new THREE.CanvasTexture(c);
  umbrellaSignTex.colorSpace = THREE.SRGBColorSpace;
  return umbrellaSignTex;
}

function UmbrellaBuilding({ site, reduced }) {
  const city = CITIES.find((c) => c.key === site.city) || CITIES[0];
  const neon = city.neon[0];
  const ry = Math.atan2(site.portal.dirX, site.portal.dirZ);
  const beamRef = useRef(null);
  const portalGlowRef = useRef(null);
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    if (beamRef.current) beamRef.current.opacity = 0.1 + 0.045 * Math.sin(t * 1.4);
    if (portalGlowRef.current) portalGlowRef.current.opacity = 0.22 + 0.1 * Math.sin(t * 2.2);
  });
  return (
    <group position={[site.x, 0, site.z]} rotation-y={ry}>
      {/* podium (street level, where the horde pours out) */}
      <mesh position={[0, site.podiumH / 2, 0]}>
        <boxGeometry args={[28.6, site.podiumH, 28.6]} />
        <WrapMaterial surfaceId="brz-building-podium-facade" />
      </mesh>
      {/* tower shaft */}
      <mesh position={[0, site.podiumH + 37.5, 0]}>
        <boxGeometry args={[24, 75, 24]} />
        <WrapMaterial surfaceId="brz-building-tower-facade" />
      </mesh>
      {/* window bands on all four tower faces */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => (
        <mesh key={a} position={[Math.sin(a) * 12.08, 48, Math.cos(a) * 12.08]} rotation-y={a}>
          <planeGeometry args={[20, 68]} />
          <WrapMaterial surfaceId="brz-building-window-band" />
        </mesh>
      ))}
      {/* crown + rooftop */}
      <mesh position={[0, 87, 0]}>
        <boxGeometry args={[26, 6, 26]} />
        <WrapMaterial surfaceId="brz-building-tower-crown" />
      </mesh>
      <mesh position={[0, 90.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[26, 26]} />
        <WrapMaterial surfaceId="brz-building-rooftop" />
      </mesh>
      {/* aircraft-warning beacon on the crown */}
      <mesh position={[0, 91.2, 0]}>
        <sphereGeometry args={[0.7, 10, 10]} />
        <meshBasicMaterial color={UMBRELLA_RED} toneMapped={false} />
      </mesh>
      {/* finder beam, the world's searchlight language, Umbrella red */}
      <mesh position={[0, 90 + 55, 0]}>
        <cylinderGeometry args={[6, 1.4, 110, 12, 1, true]} />
        <meshBasicMaterial ref={beamRef} color={UMBRELLA_RED} transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* signage band + the mark, portal face */}
      <mesh position={[0, 11.4, 12.1]}>
        <planeGeometry args={[22, 2.6]} />
        <WrapMaterial surfaceId="brz-building-signage-band" />
      </mesh>
      <mesh position={[0, 68, 12.16]}>
        <circleGeometry args={[5.2, 32]} />
        <WrapMaterial surfaceId="brz-building-umbrella-mark" />
      </mesh>
      <mesh position={[0, 87, 13.08]}>
        <circleGeometry args={[2.2, 24]} />
        <WrapMaterial surfaceId="brz-building-umbrella-mark" />
      </mesh>
      {/* Name sign + mark on ALL FOUR faces (Dec 28): readable from
          every street/district, not only the portal face. Tower
          shaft half-width 12, so plates sit 12.16 proud, clear of
          the window bands (12.08) — no overlap. */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((a) => (
        <group key={`sign-${a}`}>
          <mesh position={[Math.sin(a) * 12.16, 80, Math.cos(a) * 12.16]} rotation-y={a}>
            <planeGeometry args={[20, 2.5]} />
            <meshBasicMaterial map={umbrellaSignTexture()} transparent toneMapped={false} />
          </mesh>
          {a !== 0 && (
            <mesh position={[Math.sin(a) * 12.16, 68, Math.cos(a) * 12.16]} rotation-y={a}>
              <circleGeometry args={[5.2, 32]} />
              <WrapMaterial surfaceId="brz-building-umbrella-mark" />
            </mesh>
          )}
        </group>
      ))}
      {/* portal surround, spawn door and the dark behind it */}
      <mesh position={[0, 4.5, 14.36]}>
        <planeGeometry args={[13, 9]} />
        <WrapMaterial surfaceId="brz-building-portal-surround" />
      </mesh>
      <mesh position={[0, 3.1, 14.44]}>
        <planeGeometry args={[6.4, 6.2]} />
        <WrapMaterial surfaceId="brz-building-spawn-dark" />
      </mesh>
      {/* emergence dressing: figures half out of the dark (additive,
          so the art's blacks vanish into the spawn mouth) */}
      <mesh position={[0, 3.1, 14.5]}>
        <planeGeometry args={[6.4, 6.2]} />
        <WrapMaterial
          surfaceId="brz-zombie-emergence"
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-3.9, 3.1, 14.42]}>
        <planeGeometry args={[1.4, 6.2]} />
        <WrapMaterial surfaceId="brz-building-spawn-door" />
      </mesh>
      <mesh position={[3.9, 3.1, 14.42]}>
        <planeGeometry args={[1.4, 6.2]} />
        <WrapMaterial surfaceId="brz-building-spawn-door" />
      </mesh>
      {/* lobby / lab threshold dressing flanking the door */}
      <mesh position={[-6.8, 3.4, 14.4]}>
        <planeGeometry args={[2.6, 6.8]} />
        <WrapMaterial surfaceId="brz-building-lobby-walls" />
      </mesh>
      <mesh position={[6.8, 3.4, 14.4]}>
        <planeGeometry args={[2.6, 6.8]} />
        <WrapMaterial surfaceId="brz-building-lab-walls" />
      </mesh>
      <mesh position={[0, 0.06, 16.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 4.4]} />
        <WrapMaterial surfaceId="brz-building-lobby-floor" />
      </mesh>
      <mesh position={[0, 0.05, 20.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 3.2]} />
        <WrapMaterial surfaceId="brz-building-lab-floor" />
      </mesh>
      {/* neon portal frame — city colour, walk-through threshold */}
      <mesh position={[0, 3.2, 14.62]}>
        <planeGeometry args={[5.6, 6.4]} />
        <meshBasicMaterial ref={portalGlowRef} color={neon} transparent opacity={0.26} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 6.5, 14.66]}><boxGeometry args={[6, 0.16, 0.16]} /><meshBasicMaterial color={neon} toneMapped={false} /></mesh>
      <mesh position={[-2.95, 3.25, 14.66]}><boxGeometry args={[0.16, 6.5, 0.16]} /><meshBasicMaterial color={neon} toneMapped={false} /></mesh>
      <mesh position={[2.95, 3.25, 14.66]}><boxGeometry args={[0.16, 6.5, 0.16]} /><meshBasicMaterial color={neon} toneMapped={false} /></mesh>
      <mesh position={[0, 7.3, 14.5]}>
        <planeGeometry args={[7.6, 1]} />
        <WrapMaterial surfaceId="brz-building-signage-band" />
      </mesh>
      {/* barricade props flanking the spawn apron (never blocking it) */}
      {[[-8.5, 19], [8.5, 19], [-10.5, 15.5], [10.5, 15.5]].map(([px, pz], i) => (
        <mesh key={i} position={[px, 0.65, pz]} rotation-y={i * 0.5}>
          <boxGeometry args={[2.6, 1.3, 0.7]} />
          <WrapMaterial surfaceId="brz-building-barricade-props" />
        </mesh>
      ))}
      <pointLight position={[0, 4.5, 17.5]} color={UMBRELLA_RED} intensity={60} distance={34} decay={1.8} />
    </group>
  );
}

// --- zombie figures ------------------------------------------------------
// One pooled humanoid: legs pivot at the hip, arms reach forward
// (the shamble), head with red eyes, health bar overhead. Cloth
// material swaps per zombie type (its wrap surface fallback).
function ZombieFigure({ partsRef }) {
  return (
    <group ref={(el) => { partsRef.group = el; }} visible={false}>
      <group position={[-0.16, 0.85, 0]} ref={(el) => { partsRef.legL = el; }}>
        <mesh position={[0, -0.42, 0]} ref={(el) => { partsRef.legLMesh = el; }}>
          <boxGeometry args={[0.24, 0.85, 0.28]} />
          <meshStandardMaterial color="#2c2c30" roughness={0.95} />
        </mesh>
      </group>
      <group position={[0.16, 0.85, 0]} ref={(el) => { partsRef.legR = el; }}>
        <mesh position={[0, -0.42, 0]} ref={(el) => { partsRef.legRMesh = el; }}>
          <boxGeometry args={[0.24, 0.85, 0.28]} />
          <meshStandardMaterial color="#2c2c30" roughness={0.95} />
        </mesh>
      </group>
      <mesh position={[0, 1.22, 0]} ref={(el) => { partsRef.torso = el; }}>
        <boxGeometry args={[0.62, 0.78, 0.36]} />
        <meshStandardMaterial color="#4c4a3d" roughness={0.95} />
      </mesh>
      <group position={[-0.4, 1.52, 0]} ref={(el) => { partsRef.armL = el; }}>
        <mesh position={[0, -0.1, 0.34]} rotation={[Math.PI / 2.4, 0, 0]} ref={(el) => { partsRef.armLMesh = el; }}>
          <boxGeometry args={[0.18, 0.78, 0.2]} />
          <meshStandardMaterial color="#4c4a3d" roughness={0.95} />
        </mesh>
      </group>
      <group position={[0.4, 1.52, 0]} ref={(el) => { partsRef.armR = el; }}>
        <mesh position={[0, -0.1, 0.34]} rotation={[Math.PI / 2.4, 0, 0]} ref={(el) => { partsRef.armRMesh = el; }}>
          <boxGeometry args={[0.18, 0.78, 0.2]} />
          <meshStandardMaterial color="#4c4a3d" roughness={0.95} />
        </mesh>
      </group>
      <group position={[0, 1.82, 0]} ref={(el) => { partsRef.head = el; }}>
        <mesh ref={(el) => { partsRef.headMesh = el; }}>
          <sphereGeometry args={[0.21, 12, 10]} />
          <meshStandardMaterial color="#7d8a6d" roughness={0.9} />
        </mesh>
        {/* jaw hanging slack, hair cap, brow ridge — a face, not a box */}
        <mesh position={[0, -0.16, 0.1]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[0.2, 0.08, 0.2]} />
          <meshStandardMaterial color="#6d7a5d" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.1, -0.03]}>
          <sphereGeometry args={[0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
          <meshStandardMaterial color="#2a241d" roughness={1} />
        </mesh>
        <mesh position={[0, 0.05, 0.19]}>
          <boxGeometry args={[0.26, 0.06, 0.05]} />
          <meshStandardMaterial color="#5d6a4d" roughness={0.95} />
        </mesh>
      </group>
      {/* shoulders + torn coat skirt over the hips */}
      <mesh position={[0, 1.56, 0]}>
        <boxGeometry args={[0.78, 0.2, 0.4]} />
        <meshStandardMaterial color="#454337" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.82, 0]} rotation={[0.06, 0, 0.04]}>
        <cylinderGeometry args={[0.34, 0.44, 0.42, 8, 1, true]} />
        <meshStandardMaterial color="#3a382e" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* clawed hands at the end of the reaching arms */}
      {[-0.4, 0.4].map((hx, hi) => (
        <mesh key={hx} position={[hx, 1.28, 0.72]} ref={(el) => { if (hi === 0) partsRef.handLMesh = el; else partsRef.handRMesh = el; }}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#7d8a6d" roughness={0.9} />
        </mesh>
      ))}
      {/* feet, dragging */}
      {[-0.16, 0.16].map((fx) => (
        <mesh key={fx} position={[fx, 0.05, 0.08]}>
          <boxGeometry args={[0.2, 0.1, 0.34]} />
          <meshStandardMaterial color="#1e1c18" roughness={1} />
        </mesh>
      ))}
      <mesh position={[-0.09, 1.86, 0.2]}>
        <sphereGeometry args={[0.035, 6, 6]} />
        <meshBasicMaterial color={UMBRELLA_RED} toneMapped={false} />
      </mesh>
      <mesh position={[0.09, 1.86, 0.2]}>
        <sphereGeometry args={[0.035, 6, 6]} />
        <meshBasicMaterial color={UMBRELLA_RED} toneMapped={false} />
      </mesh>
      <group position={[0, 2.22, 0]} ref={(el) => { partsRef.bar = el; }}>
        <mesh>
          <planeGeometry args={[0.9, 0.11]} />
          <meshBasicMaterial color="#14161a" transparent opacity={0.75} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 0.01]} ref={(el) => { partsRef.barFill = el; }}>
          <planeGeometry args={[0.86, 0.08]} />
          <meshBasicMaterial color="#57c46b" transparent opacity={0.95} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* soul wisp: kill/hit feedback art, shown briefly after a hit
          flash, rising off the figure (additive; blacks vanish) */}
      <mesh position={[0, 2.5, 0]} ref={(el) => { partsRef.wisp = el; }} visible={false}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial
          ref={(el) => { partsRef.wispMat = el; }}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function HornDropFigure({ partsRef }) {
  return (
    <group ref={(el) => { partsRef.group = el; }} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]} ref={(el) => { partsRef.ring = el; }}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial
          ref={(el) => { partsRef.ringMat = el; }}
          color="#a8892c"
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group ref={(el) => { partsRef.horn = el; }} position={[0, 0.75, 0]}>
        <mesh rotation={[0.5, 0, 0.35]} ref={(el) => { partsRef.hornMesh = el; }}>
          <coneGeometry args={[0.17, 0.85, 10]} />
          <meshStandardMaterial color="#8e1f26" emissive="#571016" emissiveIntensity={0.7} roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.07, 8, 16]} />
          <meshStandardMaterial color="#c9c2b2" roughness={0.5} metalness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

export function ZombiesScene({ zombiesRef, activeCityKeys, reduced }) {
  const sites = useMemo(() => umbrellaSites(), []);
  const zombieParts = useRef([]);
  const dropParts = useRef([]);
  const tracerRef = useRef(null);
  if (zombieParts.current.length === 0) {
    zombieParts.current = Array.from({ length: MAX_RENDER_ZOMBIES }, () => ({}));
    dropParts.current = Array.from({ length: MAX_RENDER_DROPS }, () => ({}));
  }
  // Shared cloth materials per zombie type + horn materials per horn.
  // Fallback tint first; the delivered sheet/object art becomes the
  // map when it loads (white tint only then, art carries colour).
  const clothMats = useMemo(() => {
    const out = {};
    for (const [type, spec] of Object.entries(ZOMBIE_TYPES)) {
      const wrap = wrapForSurface(spec.surfaceId);
      const f = wrap ? wrap.fallback : { color: '#4c4a3d', emissive: '#120a0a', emissiveIntensity: 0.12, roughness: 0.95, metalness: 0.05 };
      const mat = new THREE.MeshStandardMaterial({
        color: f.color, emissive: f.emissive, emissiveIntensity: f.emissiveIntensity,
        roughness: f.roughness, metalness: f.metalness,
      });
      loadWrapTexture(spec.surfaceId, (tex) => {
        mat.map = tex;
        mat.color.set('#ffffff');
        mat.needsUpdate = true;
      });
      out[type] = mat;
    }
    return out;
  }, []);
  // Dec 16 body wraps: face + cloth per type, shared skin/hands.
  const bodyMats = useMemo(() => {
    const faceFor = { 'slow-civilian': 'civilian', 'slow-staff': 'staff', 'slow-heavy': 'heavy', 'fast-runner': 'runner', 'fast-alpha': 'alpha' };
    const make = (surfaceId, color) => {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
      loadWrapTexture(surfaceId, (tex) => { mat.map = tex; mat.color.set('#ffffff'); mat.needsUpdate = true; });
      return mat;
    };
    const out = { hands: make('brz-zombie-hands', '#7d8a6d'), skin: make('brz-zombie-skin', '#7d8a6d') };
    for (const [type, key] of Object.entries(faceFor)) {
      out[type] = { face: make(`brz-zombie-face-${key}`, '#7d8a6d'), cloth: make(`brz-zombie-cloth-${key}`, '#4c4a3d') };
    }
    return out;
  }, []);
  const hornMats = useMemo(() => {
    const out = {};
    for (const [horn, spec] of Object.entries(HORNS)) {
      const wrap = wrapForSurface(spec.surfaceId);
      const f = wrap ? wrap.fallback : { color: '#8e1f26', emissive: '#571016', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 };
      const mat = new THREE.MeshStandardMaterial({
        color: f.color, emissive: f.emissive, emissiveIntensity: f.emissiveIntensity,
        roughness: f.roughness, metalness: f.metalness,
      });
      mat.userData.tint = f.color;
      loadWrapTexture(spec.surfaceId, (tex) => {
        mat.map = tex;
        mat.color.set('#ffffff');
        mat.needsUpdate = true;
      });
      out[horn] = mat;
    }
    return out;
  }, []);
  // Drop-ring + soul-wisp art, applied to pooled materials on load.
  useEffect(() => {
    loadWrapTexture('brz-horn-drop-ring', (tex) => {
      for (const parts of dropParts.current) {
        if (parts.ringMat) { parts.ringMat.map = tex; parts.ringMat.needsUpdate = true; }
      }
    });
    loadWrapTexture('brz-zombie-soul-wisp', (tex) => {
      for (const parts of zombieParts.current) {
        if (parts.wispMat) { parts.wispMat.map = tex; parts.wispMat.needsUpdate = true; }
      }
    });
  }, []);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    const state = (zombiesRef && zombiesRef.current) || {};
    const renderZombies = state.renderZombies || [];
    zombieParts.current.forEach((parts, i) => {
      const group = parts.group;
      if (!group) return;
      const z = renderZombies[i];
      if (!z) { group.visible = false; parts.type = null; return; }
      group.visible = true;
      if (parts.type !== z.type) {
        parts.type = z.type;
        const body = bodyMats[z.type] || bodyMats['slow-civilian'];
        const mat = (body && body.cloth) || clothMats[z.type] || clothMats['slow-civilian'];
        for (const mesh of [parts.torso, parts.armLMesh, parts.armRMesh]) {
          if (mesh) mesh.material = mat;
        }
        if (parts.headMesh && body) parts.headMesh.material = body.face;
        for (const mesh of [parts.handLMesh, parts.handRMesh]) {
          if (mesh) mesh.material = bodyMats.hands;
        }
        for (const mesh of [parts.legLMesh, parts.legRMesh]) {
          if (mesh) mesh.material = bodyMats.skin;
        }
      }
      // Lerp toward the logic position so 10 Hz ticks read smooth.
      const lerp = group.userData.seen === z.id ? 0.35 : 1;
      group.userData.seen = z.id;
      group.position.x += (z.x - group.position.x) * lerp;
      group.position.z += (z.z - group.position.z) * lerp;
      const fast = z.type.startsWith('fast');
      const freq = reduced ? 0 : (fast ? 11 : 5.2);
      const phase = (z.phase || 0) + t * freq;
      group.position.y = reduced ? 0 : Math.abs(Math.sin(phase)) * (fast ? 0.09 : 0.045);
      group.rotation.y = z.yaw + Math.PI; // figure forward is +z local
      const scale = z.scale || 1;
      // Proper forms per type: heavy is a wall, alpha looms,
      // runners lean thin, staff stands straighter. Variant by id
      // so no two shamblers are clones.
      const variant = ((String(z.id).split('').reduce((n, ch) => n + ch.charCodeAt(0), 0)) % 5) / 5;
      const build = z.type === 'slow-heavy' ? [1.45, 1.08, 1.3]
        : z.type === 'fast-alpha' ? [1.25, 1.18, 1.15]
        : z.type.startsWith('fast') ? [0.82, 1.02, 0.85]
        : z.type === 'slow-staff' ? [0.95, 1.05, 0.95]
        : [0.92 + variant * 0.2, 0.94 + variant * 0.12, 1];
      group.scale.set(scale * build[0], scale * build[1], scale * build[2]);
      group.rotation.x = z.type.startsWith('fast') ? 0.22 : 0.1 + variant * 0.08; // shamble hunch / runner lean
      const swing = reduced ? 0 : Math.sin(phase) * (fast ? 0.85 : 0.5);
      if (parts.legL) parts.legL.rotation.x = swing;
      if (parts.legR) parts.legR.rotation.x = -swing;
      if (parts.armL) parts.armL.rotation.x = reduced ? 0 : Math.sin(phase * 0.5) * 0.22 - 0.12;
      if (parts.armR) parts.armR.rotation.x = reduced ? 0 : Math.cos(phase * 0.5) * 0.22 - 0.12;
      if (parts.torso) parts.torso.rotation.z = reduced ? 0 : Math.sin(phase * 0.5) * 0.07;
      if (parts.head) parts.head.rotation.z = reduced ? 0 : Math.sin(phase * 0.5 + 1) * 0.14;
      // Hit flash: brief scale pop handled by the page's flash stamp.
      if (z.flash && Date.now() - z.flash < 110) group.scale.multiplyScalar(1.07);
      // Attack lunge: arms rake down in turn as they close in.
      if (!reduced && parts.armL && parts.armR) {
        const rake = Math.sin(phase * 1.7) * 0.45;
        parts.armL.rotation.x += rake;
        parts.armR.rotation.x -= rake;
      }
      // Soul wisp rises and fades for ~700 ms after a hit flash.
      if (parts.wisp) {
        const age = z.flash ? Date.now() - z.flash : Infinity;
        const show = age < 700 && !!(parts.wispMat && parts.wispMat.map);
        parts.wisp.visible = show;
        if (show) {
          parts.wisp.quaternion.copy(camera.quaternion);
          parts.wisp.position.y = 2.5 + (age / 700) * 0.9;
          if (parts.wispMat) parts.wispMat.opacity = 0.85 * (1 - age / 700);
        }
      }
      if (parts.bar) {
        parts.bar.quaternion.copy(camera.quaternion);
        const frac = Math.max(0, Math.min(1, z.healthFrac ?? 1));
        if (parts.barFill) {
          parts.barFill.scale.x = Math.max(0.001, frac);
          parts.barFill.position.x = -(1 - frac) * 0.43;
          parts.barFill.material.color.set(frac > 0.5 ? '#57c46b' : frac > 0.25 ? '#e0a83c' : UMBRELLA_RED);
        }
        parts.bar.visible = frac < 1;
      }
    });
    const renderDrops = state.renderDrops || [];
    dropParts.current.forEach((parts, i) => {
      const group = parts.group;
      if (!group) return;
      const drop = renderDrops[i];
      if (!drop) { group.visible = false; parts.hornKey = null; return; }
      group.visible = true;
      group.position.set(drop.x, 0, drop.z);
      if (parts.hornKey !== drop.horn) {
        parts.hornKey = drop.horn;
        const mat = hornMats[drop.horn] || hornMats.damage;
        if (parts.hornMesh) parts.hornMesh.material = mat;
        // Ground ring art is neutral; tint it the horn's colour.
        if (parts.ringMat && mat.userData.tint) parts.ringMat.color.set(mat.userData.tint);
      }
      if (parts.horn) {
        parts.horn.rotation.y = reduced ? 0 : t * 2.4;
        parts.horn.position.y = 0.75 + (reduced ? 0 : Math.sin(t * 3 + i) * 0.12);
      }
      if (parts.ring) {
        const s = reduced ? 1 : 1 + Math.sin(t * 3.4 + i) * 0.14;
        parts.ring.scale.set(s, s, 1);
      }
    });
    // Fire tracer: a thin additive bolt that fades in ~130 ms.
    const tracer = tracerRef.current;
    if (tracer) {
      const shot = state.tracer;
      const age = shot ? Date.now() - shot.atMs : Infinity;
      if (shot && age < 130) {
        tracer.visible = true;
        const dx = shot.x2 - shot.x1;
        const dz = shot.z2 - shot.z1;
        const len = Math.hypot(dx, dz) || 0.001;
        tracer.position.set((shot.x1 + shot.x2) / 2, 1.45, (shot.z1 + shot.z2) / 2);
        tracer.scale.set(0.035, 0.035, len);
        tracer.rotation.y = Math.atan2(dx, dz);
        tracer.material.opacity = 0.85 * (1 - age / 130);
      } else {
        tracer.visible = false;
      }
    }
  });

  return (
    <group>
      {sites.map((site) => (
        (!activeCityKeys || activeCityKeys.includes(site.city)) && (
          <UmbrellaBuilding key={site.id} site={site} reduced={reduced} />
        )
      ))}
      {zombieParts.current.map((parts, i) => (
        <ZombieFigure key={i} partsRef={parts} />
      ))}
      {dropParts.current.map((parts, i) => (
        <HornDropFigure key={i} partsRef={parts} />
      ))}
      <mesh ref={tracerRef} visible={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
