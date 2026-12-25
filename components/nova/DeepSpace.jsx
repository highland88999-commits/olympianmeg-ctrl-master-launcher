// components/nova/DeepSpace.jsx — NOVA deep-space scenery.
//
// Starfields, procedural spiral galaxies (point clouds), soft nebula
// sprites, swirling wormhole portals, THE GIFT (boardable) and its warm
// interior chamber, plus (Merlin, Dec 23 2026) wrapped shootable
// planets, laser beams, planet explosions, and Mars-2 salvage piles.
// Every surface wears a catalog wrap mirrored in every edge
// (lib/nova-wraps.js). No telemetry. Reduced motion: rotation/swirl
// stops and explosions are a brief still flash.

'use client';

import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Stars, Html } from '@react-three/drei';
import { GALAXIES, NEBULAE } from '@/lib/nova-flight';
import { NOVA_WRAPS } from '@/lib/nova-wraps';
import { useNovaWrap } from './useNovaWrap';

// Deterministic pseudo-random so the cosmos is stable between renders.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LABEL_STYLE = {
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  textTransform: 'uppercase',
  letterSpacing: '0.25em',
  fontSize: 11,
  color: '#e8f4ff',
  textShadow: '0 0 8px rgba(0,0,0,0.9), 0 1px 2px rgba(0,0,0,0.9)',
  fontWeight: 700,
};

function Label({ position, children, color }) {
  return (
    <Html position={position} center distanceFactor={90} style={{ ...LABEL_STYLE, ...(color ? { color } : {}) }}>
      {children}
    </Html>
  );
}

// ---------------------------------------------------------------------------
// Starfields
// ---------------------------------------------------------------------------

export function Starfield({ seed = 7, count = 3200, radius = 600 }) {
  const sky = useNovaWrap(NOVA_WRAPS.skyDome, 4, 2);
  return (
    <group>
      {/* wrapped starfield dome behind everything */}
      <mesh>
        <sphereGeometry args={[900, 32, 24]} />
        <meshBasicMaterial map={sky || undefined} color="#8fa8cc" side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      <Stars key={seed} radius={radius} depth={80} count={count} factor={4} saturation={0} fade speed={0} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Spiral galaxies — point-cloud spirals with distinct palettes
// ---------------------------------------------------------------------------

function galaxyPoints(galaxy, seed) {
  const rand = mulberry32(seed);
  const N = 1500;
  const positions = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const pal = galaxy.palette.map((c) => new THREE.Color(c));
  const twist = 4.6;
  for (let i = 0; i < N; i++) {
    let t = Math.pow(rand(), 0.7); // denser toward the core
    if (galaxy.ring) t = 0.55 + 0.45 * rand(); // Hollow Eye: rim-heavy, dark core
    const arm = Math.floor(rand() * galaxy.arms);
    const ang = (arm * Math.PI * 2) / galaxy.arms + t * twist + (rand() - 0.5) * 0.55;
    const r = t * galaxy.radius;
    const thick = (1 - t) * 3.2;
    positions[i * 3] = Math.cos(ang) * r + (rand() - 0.5) * thick;
    positions[i * 3 + 1] = (rand() - 0.5) * thick * 0.7;
    positions[i * 3 + 2] = Math.sin(ang) * r + (rand() - 0.5) * thick;
    const c = pal[Math.min(pal.length - 1, Math.floor(t * pal.length))];
    const b = 0.55 + rand() * 0.45;
    colors[i * 3] = c.r * b;
    colors[i * 3 + 1] = c.g * b;
    colors[i * 3 + 2] = c.b * b;
  }
  return { positions, colors };
}

export function SpiralGalaxy({ galaxy, reduced = false, seed = 100 }) {
  const group = useRef(null);
  const pointsWrap = useNovaWrap(NOVA_WRAPS.galaxyPoints);
  const coreWrap = useNovaWrap(NOVA_WRAPS.galaxyCore, 2, 1);
  const geom = useMemo(() => {
    const { positions, colors } = galaxyPoints(galaxy, seed);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }, [galaxy, seed]);

  useFrame((_, dt) => {
    if (!reduced && group.current) group.current.rotation.y += (galaxy.spin || 0.015) * dt;
  });

  return (
    <group position={[galaxy.pos.x, galaxy.pos.y, galaxy.pos.z]}>
      <group ref={group} rotation={[0.35, 0, 0.15]}>
        <points geometry={geom}>
          <pointsMaterial
            map={pointsWrap || undefined}
            size={1.1}
            vertexColors
            transparent
            opacity={0.95}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            sizeAttenuation
          />
        </points>
        {/* bright core */}
        <mesh>
          <sphereGeometry args={[galaxy.radius * 0.09, 16, 16]} />
          <meshBasicMaterial map={coreWrap || undefined} color={galaxy.palette[galaxy.palette.length - 1]} transparent opacity={0.85} />
        </mesh>
      </group>
      <Label position={[0, galaxy.radius + 7, 0]}>{galaxy.name}</Label>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Nebulae — soft additive sprite clouds
// ---------------------------------------------------------------------------

function nebulaTexture(palette, seed) {
  const rand = mulberry32(seed);
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  const c0 = palette[Math.floor(rand() * palette.length)];
  const c1 = palette[Math.floor(rand() * palette.length)];
  g.addColorStop(0, c0 + 'cc');
  g.addColorStop(0.45, c1 + '66');
  g.addColorStop(1, c0 + '00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  return tex;
}

export function Nebula({ nebula, seed = 500 }) {
  const sprites = useMemo(() => {
    if (typeof document === 'undefined') return [];
    const rand = mulberry32(seed);
    const list = [];
    for (let i = 0; i < 5; i++) {
      list.push({
        tex: nebulaTexture(nebula.palette, seed + i * 17),
        offset: [
          (rand() - 0.5) * nebula.radius,
          (rand() - 0.5) * nebula.radius * 0.6,
          (rand() - 0.5) * nebula.radius,
        ],
        scale: nebula.radius * (0.9 + rand() * 0.7),
        opacity: 0.14 + rand() * 0.1,
      });
    }
    return list;
  }, [nebula, seed]);

  return (
    <group position={[nebula.pos.x, nebula.pos.y, nebula.pos.z]}>
      {sprites.map((s, i) => (
        <sprite key={i} position={s.offset} scale={[s.scale, s.scale, 1]}>
          <spriteMaterial
            map={s.tex}
            transparent
            opacity={s.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
      <Label position={[0, nebula.radius * 0.9, 0]} color="#d8ccff">
        {nebula.name}
      </Label>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Wormholes — swirling ring portals
// ---------------------------------------------------------------------------

const WORMHOLE_COLORS = ['#00f2ff', '#a78bfa', '#ffd700'];

function discPoints(radius, count, seed) {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(rand()) * radius;
    const a = rand() * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.sin(a) * r;
    positions[i * 3 + 2] = (rand() - 0.5) * 1.2;
  }
  return positions;
}

export function Wormhole({ wormhole, index = 0, reduced = false }) {
  const disc = useRef(null);
  const ringWrap = useNovaWrap(NOVA_WRAPS.wormholeRing, 8, 1);
  const discWrap = useNovaWrap(NOVA_WRAPS.wormholeDisc);
  const color = WORMHOLE_COLORS[index % WORMHOLE_COLORS.length];
  const R = wormhole.radius;
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(discPoints(R * 0.92, 320, 900 + index * 31), 3));
    return g;
  }, [R, index]);

  useFrame((_, dt) => {
    if (!reduced && disc.current) disc.current.rotation.z += dt * 1.4;
  });

  return (
    <group position={[wormhole.pos.x, wormhole.pos.y, wormhole.pos.z]}>
      {/* ring */}
      <mesh>
        <torusGeometry args={[R, 0.55, 16, 64]} />
        <meshBasicMaterial map={ringWrap || undefined} color={color} transparent opacity={0.95} />
      </mesh>
      <mesh>
        <torusGeometry args={[R, 1.1, 16, 64]} />
        <meshBasicMaterial map={ringWrap || undefined} color={color} transparent opacity={0.18} />
      </mesh>
      {/* swirling particle disc */}
      <points ref={disc} geometry={geom}>
        <pointsMaterial
          map={discWrap || undefined}
          size={0.7}
          color={color}
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
      <Label position={[0, R + 5, 0]} color={color}>
        → {wormhole.label}
      </Label>
    </group>
  );
}

// ---------------------------------------------------------------------------
// THE GIFT — colossal floating gift box (exterior)
// ---------------------------------------------------------------------------

export function TheGift({ position, reduced = false }) {
  const group = useRef(null);
  const bodyWrap = useNovaWrap(NOVA_WRAPS.giftBody, 2, 2);
  const ribbonWrap = useNovaWrap(NOVA_WRAPS.giftRibbon, 3, 1);
  useFrame((_, dt) => {
    if (!reduced && group.current) group.current.rotation.y += dt * 0.06;
  });

  const boxColor = '#7f1d2e'; // deep crimson
  const ribbonColor = '#f5c542'; // gold

  return (
    <group position={[position.x, position.y, position.z]}>
      <group ref={group}>
        {/* body */}
        <mesh>
          <boxGeometry args={[24, 20, 24]} />
          <meshStandardMaterial
            map={bodyWrap || undefined}
            color={boxColor}
            roughness={0.5}
            metalness={0.25}
            emissive="#3b0a14"
            emissiveIntensity={0.55}
          />
        </mesh>
        {/* lid */}
        <mesh position={[0, 11.5, 0]}>
          <boxGeometry args={[26, 4, 26]} />
          <meshStandardMaterial
            map={bodyWrap || undefined}
            color="#96263a"
            roughness={0.45}
            metalness={0.25}
            emissive="#3b0a14"
            emissiveIntensity={0.55}
          />
        </mesh>
        {/* ribbon cross */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[24.6, 21, 2.6]} />
          <meshStandardMaterial map={ribbonWrap || undefined} color={ribbonColor} roughness={0.35} metalness={0.6} emissive="#6b4a08" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[2.6, 21, 24.6]} />
          <meshStandardMaterial map={ribbonWrap || undefined} color={ribbonColor} roughness={0.35} metalness={0.6} emissive="#6b4a08" emissiveIntensity={0.4} />
        </mesh>
        {/* bow: two loops + knot */}
        {[-1, 1].map((s, i) => (
          <mesh key={i} position={[s * 3.4, 15.6, 0]} rotation={[0, 0, s * 0.5]}>
            <torusGeometry args={[2.6, 1.0, 12, 24]} />
            <meshStandardMaterial map={ribbonWrap || undefined} color={ribbonColor} roughness={0.35} metalness={0.6} emissive="#6b4a08" emissiveIntensity={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 15.2, 0]}>
          <sphereGeometry args={[1.6, 16, 16]} />
          <meshStandardMaterial map={ribbonWrap || undefined} color={ribbonColor} roughness={0.35} metalness={0.6} emissive="#6b4a08" emissiveIntensity={0.4} />
        </mesh>
      </group>
      <Label position={[0, 19, 0]} color="#f5c542">
        The Gift — fly close to board
      </Label>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Gift interior — serene warm chamber with a golden star
// ---------------------------------------------------------------------------

function dustPoints(count, seed) {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 6 + rand() * 26;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
    positions[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  return positions;
}

export function GiftInterior({ reduced = false }) {
  const shellWrap = useNovaWrap(NOVA_WRAPS.interiorShell, 4, 2);
  const starWrap = useNovaWrap(NOVA_WRAPS.interiorStar, 2, 1);
  const haloWrap = useNovaWrap(NOVA_WRAPS.interiorHalo);
  const dustWrap = useNovaWrap(NOVA_WRAPS.interiorDust);
  const floorWrap = useNovaWrap(NOVA_WRAPS.interiorFloor, 3, 3);
  const star = useRef(null);
  const dust = useRef(null);
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(dustPoints(400, 4242), 3));
    return g;
  }, []);

  useFrame((state, dt) => {
    if (reduced) return;
    if (star.current) {
      star.current.rotation.y += dt * 0.25;
      star.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
    }
    if (dust.current) dust.current.rotation.y += dt * 0.01;
  });

  return (
    <group>
      {/* chamber shell */}
      <mesh>
        <sphereGeometry args={[42, 32, 32]} />
        <meshBasicMaterial map={shellWrap || undefined} color="#6b4423" side={THREE.BackSide} />
      </mesh>
      <ambientLight intensity={0.7} color="#ffdcb0" />
      <pointLight position={[0, 4, 0]} intensity={60} distance={90} color="#ffbe6e" decay={1.6} />
      <pointLight position={[0, -14, 10]} intensity={20} distance={60} color="#ff9d5c" decay={1.8} />

      {/* the golden star */}
      <mesh ref={star} position={[0, 6, -8]}>
        <icosahedronGeometry args={[4.5, 0]} />
        <meshStandardMaterial
          map={starWrap || undefined}
          emissiveMap={starWrap || undefined}
          color="#ffd34d"
          emissive="#ffb300"
          emissiveIntensity={1.6}
          roughness={0.25}
          metalness={0.7}
        />
      </mesh>
      {/* halo */}
      <sprite position={[0, 6, -8]} scale={[22, 22, 1]}>
        <spriteMaterial
          map={haloWrap || undefined}
          color="#ffcf6e"
          transparent
          opacity={0.22}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* drifting motes */}
      <points ref={dust} geometry={geom}>
        <pointsMaterial
          map={dustWrap || undefined}
          size={0.35}
          color="#ffd9a0"
          transparent
          opacity={0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      {/* warm floor glow */}
      <mesh position={[0, -16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[20, 32]} />
        <meshBasicMaterial map={floorWrap || undefined} color="#c98a4a" transparent opacity={0.35} depthWrite={false} />
      </mesh>
    </group>
  );
}

// Convenience: all galaxies / nebulae in Spiral Reach.
export function SpiralReachField({ reduced = false }) {
  return (
    <group>
      {GALAXIES.map((g, i) => (
        <SpiralGalaxy key={g.key} galaxy={g} reduced={reduced} seed={100 + i * 77} />
      ))}
      {NEBULAE.map((n, i) => (
        <Nebula key={n.key} nebula={n} seed={500 + i * 131} />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Planets — wrapped worlds, one laser hit blows them up (Merlin Dec 23)
// ---------------------------------------------------------------------------

export function Planet({ planet, reduced = false }) {
  const group = useRef(null);
  const wrap = useNovaWrap(planet.wrap, 2, 1);
  const halo = useNovaWrap(NOVA_WRAPS.planetHalo);
  // The ring texture is a radial strip (x = radius, white where there
  // is no ring): sample it once, never repeated (Merlin, Dec 25 2026).
  const ringWrap = useNovaWrap(planet.ringWrap || NOVA_WRAPS.planetHalo, 1, 1);
  useFrame((_, dt) => {
    if (!reduced && group.current) group.current.rotation.y += dt * 0.05;
  });
  const R = planet.radius;
  // RingGeometry's planar UVs would sample the strip as straight
  // stripes, so remap u to run radially, inner edge to outer (hub
  // HomeScene / Pearl law), trimmed past the strip's white empty
  // margins. Real Saturn radii: 1.24-2.27 planet radii.
  const ringGeo = useMemo(() => {
    if (!planet.ringWrap) return null;
    const geo = new THREE.RingGeometry(R * 1.24, R * 2.27, 96, 1);
    const rPos = geo.attributes.position;
    const rUv = geo.attributes.uv;
    const rv = new THREE.Vector3();
    for (let vi = 0; vi < rPos.count; vi++) {
      rv.fromBufferAttribute(rPos, vi);
      const frac = (rv.length() - R * 1.24) / (R * 1.03);
      rUv.setXY(vi, 0.06 + frac * 0.88, 0.5);
    }
    rUv.needsUpdate = true;
    return geo;
  }, [planet.ringWrap, R]);
  useEffect(() => () => { if (ringGeo) ringGeo.dispose(); }, [ringGeo]);
  return (
    <group position={[planet.pos.x, planet.pos.y, planet.pos.z]}>
      <group ref={group}>
        <mesh>
          <sphereGeometry args={[R, 40, 28]} />
          <meshStandardMaterial
            map={wrap || undefined}
            color={planet.tint || '#ffffff'}
            roughness={0.85}
            metalness={0.05}
            emissive="#1a2436"
            emissiveIntensity={0.35}
          />
        </mesh>
        {planet.ringWrap && ringGeo && (
          <mesh rotation={[Math.PI / 2.4, 0, 0.25]} geometry={ringGeo}>
            <meshBasicMaterial
              map={ringWrap || undefined}
              color="#ecd9ae"
              transparent
              opacity={0.85}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
      {/* atmosphere halo */}
      <sprite scale={[R * 3.1, R * 3.1, 1]}>
        <spriteMaterial
          map={halo || undefined}
          color={planet.tint || '#a8c4f0'}
          transparent
          opacity={0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <Label position={[0, R + 5, 0]}>{planet.name}</Label>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Laser beam — twin wrapped cylinders from the bike to the hit point
// ---------------------------------------------------------------------------

export function LaserBeam({ from, to }) {
  const wrap = useNovaWrap(NOVA_WRAPS.laserBeam, 1, 10);
  const flash = useNovaWrap(NOVA_WRAPS.laserFlash);
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(from.x, from.y, from.z);
    const b = new THREE.Vector3(to.x, to.y, to.z);
    const dir = b.clone().sub(a);
    const len = Math.max(dir.length(), 0.001);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return { mid: a.clone().add(b).multiplyScalar(0.5), quat, len };
  }, [from, to]);
  return (
    <group>
      <mesh position={mid} quaternion={quat}>
        <cylinderGeometry args={[0.16, 0.16, len, 8, 1, true]} />
        <meshBasicMaterial
          map={wrap || undefined}
          color="#ff3b30"
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={mid} quaternion={quat}>
        <cylinderGeometry args={[0.06, 0.06, len, 8, 1, true]} />
        <meshBasicMaterial
          map={wrap || undefined}
          color="#ffffff"
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <sprite position={[to.x, to.y, to.z]} scale={[7, 7, 1]}>
        <spriteMaterial
          map={flash || undefined}
          color="#ffb199"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Planet explosion — wrapped fireball, debris shell, shockwave ring.
// Lives ~1.4s; the page removes it. Reduced motion: still, brief.
// ---------------------------------------------------------------------------

export function PlanetExplosion({ pos, radius, bornAt, reduced = false }) {
  const fire = useNovaWrap(NOVA_WRAPS.explosionFire, 3, 2);
  const debris = useNovaWrap(NOVA_WRAPS.explosionDebris);
  const ring = useNovaWrap(NOVA_WRAPS.explosionRing, 8, 1);
  const ball = useRef(null);
  const shell = useRef(null);
  const wave = useRef(null);
  const geom = useMemo(() => {
    const rand = mulberry32(Math.floor(pos.x * 13 + pos.z * 7) + 5000);
    const N = 420;
    const positions = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      const r = radius * (0.5 + rand() * 0.9);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.cos(ph);
      positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [pos, radius]);
  useFrame((state) => {
    const t = Math.min(1, (Date.now() - bornAt) / 1400);
    const grow = reduced ? 1.4 : 1 + t * 2.6;
    if (ball.current) {
      ball.current.scale.setScalar(grow);
      ball.current.material.opacity = 0.95 * (1 - t);
      if (!reduced) ball.current.rotation.y += 0.02;
    }
    if (shell.current) {
      shell.current.scale.setScalar(reduced ? 1.6 : 1 + t * 3.4);
      shell.current.material.opacity = 0.9 * (1 - t);
    }
    if (wave.current) {
      wave.current.scale.setScalar(reduced ? 2 : 1 + t * 4.2);
      wave.current.material.opacity = 0.7 * (1 - t);
      wave.current.lookAt(state.camera.position);
    }
  });
  return (
    <group position={[pos.x, pos.y, pos.z]}>
      <mesh ref={ball}>
        <sphereGeometry args={[radius, 28, 20]} />
        <meshBasicMaterial
          map={fire || undefined}
          color="#ffb199"
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <points ref={shell} geometry={geom}>
        <pointsMaterial
          map={debris || undefined}
          color="#ffd9a0"
          size={1.15}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
      <mesh ref={wave}>
        <ringGeometry args={[radius * 1.05, radius * 1.22, 48]} />
        <meshBasicMaterial
          map={ring || undefined}
          color="#ff8a5c"
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <pointLight intensity={900} distance={radius * 22} color="#ff9d5c" decay={1.8} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Salvage pile — the Mars-2 materials a blown planet leaves behind.
// Wrapped ore rocks in the four Mars-2 kinds; fly through to collect.
// ---------------------------------------------------------------------------

const SALVAGE_KINDS = [
  { id: 'iron-ore', wrapKey: 'salvageIron', tint: '#c98a5a' },
  { id: 'silicon', wrapKey: 'salvageSilicon', tint: '#cfd8e2' },
  { id: 'titanium-ore', wrapKey: 'salvageTitanium', tint: '#9fb4cc' },
  { id: 'water-ice', wrapKey: 'salvageIce', tint: '#cfeeff' },
];

export function SalvagePile({ pile, reduced = false }) {
  const group = useRef(null);
  const iron = useNovaWrap(NOVA_WRAPS.salvageIron, 2, 2);
  const silicon = useNovaWrap(NOVA_WRAPS.salvageSilicon, 2, 2);
  const titanium = useNovaWrap(NOVA_WRAPS.salvageTitanium, 2, 2);
  const ice = useNovaWrap(NOVA_WRAPS.salvageIce, 2, 2);
  const ring = useNovaWrap(NOVA_WRAPS.salvageRing, 8, 1);
  const texByKind = { 'iron-ore': iron, silicon, 'titanium-ore': titanium, 'water-ice': ice };
  const rocks = useMemo(() => {
    const rand = mulberry32(Math.floor(pile.pos.x * 31 + pile.pos.z * 17) + 9000);
    const list = [];
    SALVAGE_KINDS.forEach((kind, ki) => {
      const y = pile.yields.find((v) => v.id === kind.id);
      const n = y ? Math.max(2, Math.min(9, Math.round(y.qty / 8))) : 0;
      for (let i = 0; i < n; i++) {
        const th = rand() * Math.PI * 2;
        const ph = Math.acos(2 * rand() - 1);
        const r = 2.5 + rand() * Math.min(9, pile.radius * 0.85);
        list.push({
          kind,
          pos: [
            r * Math.sin(ph) * Math.cos(th),
            r * Math.cos(ph) * 0.7,
            r * Math.sin(ph) * Math.sin(th),
          ],
          size: 0.9 + rand() * 1.7,
          rot: [rand() * 3, rand() * 3, rand() * 3],
          key: `${ki}-${i}`,
        });
      }
    });
    return list;
  }, [pile]);
  useFrame((state, dt) => {
    if (reduced || !group.current) return;
    group.current.rotation.y += dt * 0.16;
    group.current.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.7;
  });
  const total = pile.yields.reduce((n, y) => n + y.qty, 0);
  return (
    <group position={[pile.pos.x, pile.pos.y, pile.pos.z]}>
      <group ref={group}>
        {rocks.map((rock) => (
          <mesh key={rock.key} position={rock.pos} rotation={rock.rot}>
            <icosahedronGeometry args={[rock.size, 0]} />
            <meshStandardMaterial
              map={texByKind[rock.kind.id] || undefined}
              color={rock.kind.tint}
              roughness={0.8}
              metalness={0.25}
              flatShading
              emissive="#2a1f10"
              emissiveIntensity={0.5}
            />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.min(11, pile.radius + 2.5), 0.22, 10, 48]} />
          <meshBasicMaterial map={ring || undefined} color="#f5c542" transparent opacity={0.8} />
        </mesh>
      </group>
      <Label position={[0, pile.radius + 6, 0]} color="#f5c542">
        {pile.name} salvage · {total} Mars-2 materials — fly through
      </Label>
    </group>
  );
}
