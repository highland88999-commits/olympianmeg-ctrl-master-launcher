// app/duat/world3d.js
// DUAT 3D scene — procedural, no external assets.
//
// The Egyptian underworld: the river of the dead, the Hall of Two Truths where the heart is weighed against the feather of Maat, the twelve gates of the night, Ra's solar barque passing through, and the serpent Apep lurking in the dark waters.
// SKYSCRAPER TEMPLATE WALK (Merlin, Dec 22 2026): third-person
// solid character (travelling roster GLB, native figure fallback,
// backpack on the back) with 1ST/3RD toggle, user-owned persistent
// look, camera-relative movement, JUMP streak — the camera rig
// lives here so the page shell stays lean. No game mechanics in
// the base shell — the arches only navigate, nothing fights,
// nothing charges.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getParticleTexture } from '@/lib/particles/sprites';
import {
  DESCENT_PORTAL,
  GATES,
  HAMUNAPTRA_PORTALS,
  PYRAMID,
  PALACE,
  PORTALS,
  RUN_SPEED,
  TORCH_COLORS,
  TORCH_LIGHT,
  WALK_SPEED,
  makeTorches,
  makeWorld,
  nearestPortal,
  regionAt,
  stepPosition,
} from '@/lib/duat/world';
import { useArchTextures } from '@/lib/portal/arch-graphics';
import { useGoldArchMaterial } from '@/lib/portal/gold-texture';
import { useScratchedMaterial } from '@/lib/portal/scratched-textures';
import { ANTI_LIFE_PORTAL, isOnAntiLifePortal } from '@/lib/afterlife/anti-life-portal';
import { FloorDropDisc } from '@/components/world/FloorDrop';
import { FLOOR_DROP_DISC_NETHER, createFloorDropGuard, floorDropGuardShouldFire } from '@/lib/world/floor-drop';
import AntiLifePortalDisc from '@/components/afterlife/AntiLifePortalDisc';
import DayNightRig from '@/components/DayNightRig';
import StreamingGround from '@/components/afterlife/StreamingGround';
import ShadeFigure from '@/components/afterlife/ShadeFigure';
import { floorSurface, stoneSurface } from '@/lib/portal/realm-surfaces';
import RealmSkyDome from '@/components/RealmSkyDome';
import { NETHER_REALM_SHADE } from '@/lib/day-night';
import {
  cameraPose, createCameraState, dragCamera, seedCameraLook, turnHeadingToward,
} from '@/lib/world/camera-law';
import { facingForMove } from '@/lib/world/facing-law';
import {
  createJumpStreak, jumpStreakBrokenByPause, landJumpStreak,
  pressJumpStreak, stepJump, stepJumpCameraFollow, cameraGroundFloorY,
} from '@/lib/skyscraper/movement';
import { createTravellingEmbodiment } from '@/lib/characters/travelling-embodiment';

const ROCK = '#141118';
const STONE = '#2a2a32';
const PALE_STONE = '#55555e';
const DARK = '#0d0d12';
const LAVA = '#d4af37';
const PORTAL_GLOW = '#d4a227';

// --- canvas textures (procedural, seeded) ---------------------------------

function riverTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#04141a';
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 60; i += 1) {
    g.strokeStyle = `rgba(30, 120, 140, ${0.25 + Math.random() * 0.5})`;
    g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * 128;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + (Math.random() - 0.5) * 30, 340, y + (Math.random() - 0.5) * 30, 512, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- CGI serpent texture (procedural canvas) ------------------------------
// Apep's scales: dark green overlapping scale rows with gold flecks,
// painted on canvas at load — no external assets.

function scaleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0d2b1a';
  g.fillRect(0, 0, 256, 256);
  // Overlapping scale rows.
  for (let row = 0; row < 8; row += 1) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col += 1) {
      const x = col * 32 + offset;
      g.fillStyle = row % 2 === 0 ? '#1d5c34' : '#175028';
      g.beginPath();
      g.arc(x + 16, y + 16, 15, 0, Math.PI);
      g.fill();
      g.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = 'rgba(255, 255, 220, 0.10)';
      g.beginPath();
      g.arc(x + 11, y + 10, 6, 0, Math.PI);
      g.fill();
    }
  }
  // Gold flecks in the scales.
  for (let i = 0; i < 60; i += 1) {
    g.fillStyle = `rgba(212, 175, 55, ${0.25 + Math.random() * 0.4})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// --- labels ----------------------------------------------------------------

const portalLabelStyle = {
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  fontSize: 15,
  fontWeight: 700,
  color: '#fdf3d0',
  background: 'rgba(40, 28, 4, 0.82)',
  border: '1px solid rgba(212, 175, 55, 0.65)',
  borderRadius: 999,
  padding: '4px 12px',
};

const regionLabelStyle = {
  ...portalLabelStyle,
  fontSize: 13,
  fontWeight: 600,
  color: '#e7e5e4',
  background: 'rgba(10, 10, 14, 0.72)',
  border: '1px solid rgba(231, 229, 228, 0.35)',
};

// --- static pieces ----------------------------------------------------------

function Ground({ playerRef }) {
  const floor = useMemo(() => floorSurface('duat', 6), []);
  // ENDLESS (Merlin, Nov 18, 2026): the fixed r=400 disc is gone —
  // the same floor streams in chunks around the walker (the shared
  // StreamingGround samples the old disc's UVs, so the home region
  // reads byte-identical). The material props are unchanged.
  return (
    <StreamingGround
      materialProps={{ ...floor, color: '#ffffff', roughness: 1, metalness: 0 }}
      followRef={playerRef}
    />
  );
}

function DarkPools({pools}) {
  return (
    <group>
      {pools.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
            <circleGeometry args={[p.r * 1.5, 24]} />
            <meshBasicMaterial color="#3a86ff" transparent opacity={0.22} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
            <circleGeometry args={[p.r, 24]} />
            <meshBasicMaterial color="#1a4a8a" transparent opacity={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function River({reduced}) {
  const tex = useMemo(() => riverTexture(), []);
  useFrame((state, dt) => {
    if (reduced) return;
    tex.offset.x += dt * 0.012;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.18, 0]}>
      <planeGeometry args={[820, 36]} />
      <meshStandardMaterial
        map={tex}
        color="#7fc4d4"
        transparent
        opacity={0.92}
        roughness={0.25}
        metalness={0.1}
      />
    </mesh>
  );
}

function Bridge() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const slabs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
  return (
    <group>
      {slabs.map((x) => (
        <mesh key={x} position={[x, 0.3, 0]}>
          <boxGeometry args={[3.2, 0.6, 38]} />
          <meshStandardMaterial {...stone} color={STONE} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Gates() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  return (
    <group position={[GATES.x, 0, GATES.z]}>
      {[-6, 6].map((x) => (
        <mesh key={x} position={[x, 7, 0]}>
          <boxGeometry args={[3, 14, 3]} />
          <meshStandardMaterial {...stone} color="#8a6d2f" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 14.5, 0]}>
        <boxGeometry args={[15, 2, 3]} />
        <meshStandardMaterial {...stone} color="#8a6d2f" roughness={0.85} />
      </mesh>
      <mesh position={[0, 13.2, 0]}>
        <boxGeometry args={[11, 0.5, 0.4]} />
        <meshBasicMaterial color="#ffd34d" />
      </mesh>
      <Html center distanceFactor={120} position={[0, 17, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The First Gate
      </Html>
    </group>
  );
}

function Barque() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  // BRIGHT-GOLD scratched-metal wrap (Merlin, 2026-11-15): the
  // barque's HULL (hull + bow + stern boxes) wears bright gold; the
  // fallback is the hull's existing stone material, so it never goes
  // blank. NOT wrapped: the sun disc (glow disc, MeshBasicMaterial),
  // the point light, or the label.
  const barqueWrapMat = useScratchedMaterial('bright-gold', { ...stone, color: '#8a6d2f', roughness: 0.8 });
  // Ra's solar barque, sailing the river of the dead — it passes
  // through the Duat every night, and the sun rises again.
  return (
    <group position={[60, 0, 0]}>
      <pointLight position={[0, 8, 0]} color="#ffd34d" intensity={30} distance={60} />
      <mesh position={[0, 1, 0]}>
        <boxGeometry args={[14, 1.2, 3]} />
        <meshStandardMaterial {...barqueWrapMat} />
      </mesh>
      <mesh position={[-7, 2, 0]} rotation={[0, 0, 0.6]}>
        <boxGeometry args={[3, 1, 2.4]} />
        <meshStandardMaterial {...barqueWrapMat} />
      </mesh>
      <mesh position={[7, 2, 0]} rotation={[0, 0, -0.6]}>
        <boxGeometry args={[3, 1, 2.4]} />
        <meshStandardMaterial {...barqueWrapMat} />
      </mesh>
      {/* the sun disc Ra sails with */}
      <mesh position={[0, 6.5, 0]}>
        <circleGeometry args={[2.2, 24]} />
        <meshBasicMaterial color="#ffd34d" side={THREE.DoubleSide} />
      </mesh>
      <Html center distanceFactor={120} position={[0, 10, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        Ra&apos;s Solar Barque
      </Html>
    </group>
  );
}

function Hall({columns}) {
  const stone = useMemo(() => stoneSurface('duat'), []);
  // BRIGHT-GOLD scratched-metal wrap (Merlin, 2026-11-15): the hall
  // COLUMNS only — the 8 inner columns and the outer ring columns —
  // wear bright gold; the fallback is the columns' existing stone
  // material. NOT wrapped: the plinth, the great scales (beam, post,
  // pans), the roof slab, the point light, or the label.
  const columnWrapMat = useScratchedMaterial('bright-gold', { ...stone, color: '#cbb98a', roughness: 0.9 });
  // The Hall of Two Truths: the heart is weighed against the feather
  // of Maat, on the great scales, under the columns.
  const innerColumns = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    innerColumns.push({ x: Math.cos(a) * 14, z: Math.sin(a) * 14, key: i });
  }
  return (
    <group position={[PALACE.x, 0, PALACE.z]}>
      <pointLight position={[0, 14, 10]} color="#ffd34d" intensity={70} distance={120} />
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[18, 20, 2, 24]} />
        <meshStandardMaterial {...stone} color="#14100a" roughness={0.9} />
      </mesh>
      {/* the great scales */}
      <mesh position={[0, 8, 8]}>
        <boxGeometry args={[0.5, 8, 0.5]} />
        <meshStandardMaterial {...stone} color="#8a6d2f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 12, 8]}>
        <boxGeometry args={[10, 0.4, 0.4]} />
        <meshStandardMaterial {...stone} color="#8a6d2f" roughness={0.8} />
      </mesh>
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 10.6, 8]}>
          <cylinderGeometry args={[1.6, 0.4, 0.8, 12]} />
          <meshStandardMaterial {...stone} color="#d4af37" roughness={0.7} />
        </mesh>
      ))}
      {innerColumns.map((c) => (
        <mesh key={c.key} position={[c.x, 6, c.z]}>
          <cylinderGeometry args={[0.9, 1.1, 12, 10]} />
          <meshStandardMaterial {...columnWrapMat} />
        </mesh>
      ))}
      {/* the outer ring, from the seeded dressing */}
      {columns.map((c) => (
        <mesh key={c.id} position={[c.x, c.h / 2, c.z]}>
          <cylinderGeometry args={[0.9, 1.1, c.h, 10]} />
          <meshStandardMaterial {...columnWrapMat} />
        </mesh>
      ))}
      <mesh position={[0, 13, 0]}>
        <boxGeometry args={[26, 1.5, 26]} />
        <meshStandardMaterial {...stone} color="#14100a" roughness={0.9} />
      </mesh>
      <Html center distanceFactor={140} position={[0, 17, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Hall of Two Truths
      </Html>
    </group>
  );
}

function TwelveGates({pillars, shades}) {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const floor = useMemo(() => floorSurface('duat', 2), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-160, 0.05, -70]}>
        <circleGeometry args={[70, 40]} />
        <meshStandardMaterial {...floor} color="#4a3d22" roughness={1} />
      </mesh>
      {pillars.map((p) => (
        <mesh key={p.id} position={[p.x, p.h / 2, p.z]} rotation={[0, p.id * 0.5, 0]}>
          <boxGeometry args={[1.4, p.h, 1]} />
          <meshStandardMaterial {...stone} color="#8a6d2f" roughness={1} />
        </mesh>
      ))}
      {shades.filter((s) => s.id.startsWith('a')).map((s, i) => (
        <ShadeFigure key={s.id} position={[s.x, 1.4, s.z]} color="#e8e8ee" opacity={0.45} seed={i} />
      ))}
      <Html center distanceFactor={120} position={[-160, 9, -70]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Twelve Gates
      </Html>
    </group>
  );
}

function DarkWaters({coils, shades, reduced}) {
  const floor = useMemo(() => floorSurface('duat', 2), []);
  const scales = useMemo(() => scaleTexture(), []);
  const swayRef = useRef(null);
  const headRef = useRef(null);
  // Apep, the great serpent, coiled in the dark waters — gold eyes
  // watching the barque go by. Nine scale-textured segments ride the
  // old r=22 ring path around (160, -70); the head stays raised at
  // (160, 5.5, -48) with jaw, fangs and the kept gold eyes.
  const segments = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    segments.push({
      x: Math.cos(a) * 22,
      z: Math.sin(a) * 22,
      y: 1.6 + Math.sin(i * 1.3) * 0.8,
      rotY: -(a + Math.PI / 2),
      key: i,
    });
  }
  // Gentle coil sway — visual only; the serpent still only lurks.
  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    if (swayRef.current) swayRef.current.rotation.y = Math.sin(t * 0.25) * 0.02;
    if (headRef.current) {
      headRef.current.position.y = 5.5 + Math.sin(t * 0.4) * 0.15;
      headRef.current.rotation.y = Math.sin(t * 0.18) * 0.08;
    }
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[160, 0.05, -70]}>
        <circleGeometry args={[70, 40]} />
        <meshStandardMaterial {...floor} color="#0a1a2e" roughness={0.4} metalness={0.2} />
      </mesh>
      <pointLight position={[160, 8, -70]} color="#3a86ff" intensity={40} distance={95} />
      {/* The coil: scale-textured segments, elongated along the ring. */}
      <group ref={swayRef} position={[160, 0, -70]}>
        {segments.map((s) => (
          <group key={s.key} position={[s.x, s.y, s.z]} rotation={[0, s.rotY, 0]}>
            <mesh scale={[1.6, 1, 1]}>
              <sphereGeometry args={[2.2, 14, 10]} />
              <meshStandardMaterial map={scales} color="#ffffff" roughness={0.75} emissive="#0d5c2e" emissiveIntensity={0.25} />
            </mesh>
            {/* Dorsal ridge spikes. */}
            {[-1.2, 0, 1.2].map((x) => (
              <mesh key={x} position={[x, 1.9, 0]}>
                <coneGeometry args={[0.35, 0.9, 6]} />
                <meshStandardMaterial color="#123524" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
        {/* The head, raised above the coil. */}
        <group ref={headRef} position={[0, 5.5, 22]}>
          <mesh>
            <sphereGeometry args={[2.8, 14, 10]} />
            <meshStandardMaterial map={scales} color="#ffffff" roughness={0.75} emissive="#0d5c2e" emissiveIntensity={0.25} />
          </mesh>
          {/* Snout. */}
          <mesh position={[0, -0.3, 2.6]} scale={[0.9, 0.6, 1.2]}>
            <sphereGeometry args={[1.4, 12, 10]} />
            <meshStandardMaterial map={scales} color="#ffffff" roughness={0.75} emissive="#0d5c2e" emissiveIntensity={0.25} />
          </mesh>
          {/* Lower jaw, hanging slightly open. */}
          <mesh position={[0, -1.9, 2.2]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[2.6, 0.5, 3.4]} />
            <meshStandardMaterial map={scales} color="#ffffff" roughness={0.75} emissive="#0d5c2e" emissiveIntensity={0.25} />
          </mesh>
          {/* Fangs. */}
          {[-0.8, 0.8].map((x) => (
            <mesh key={x} position={[x, -1.0, 3.6]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.18, 0.7, 6]} />
              <meshStandardMaterial color="#f5ead0" roughness={0.4} />
            </mesh>
          ))}
          {/* Gold eyes — kept. */}
          {[-0.9, 0.9].map((x) => (
            <mesh key={x} position={[x, 0.7, 2.6]}>
              <sphereGeometry args={[0.35, 8, 8]} />
              <meshBasicMaterial color="#ffd34d" />
            </mesh>
          ))}
          {/* Brow ridges over the eyes. */}
          {[-0.9, 0.9].map((x) => (
            <mesh key={x} position={[x, 1.15, 2.4]} rotation={[0, 0, x > 0 ? -0.3 : 0.3]}>
              <boxGeometry args={[0.9, 0.22, 0.5]} />
              <meshStandardMaterial map={scales} color="#ffffff" roughness={0.75} />
            </mesh>
          ))}
          {/* Forked tongue. */}
          <mesh position={[0, -1.2, 4.4]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.12, 1.2, 6]} />
            <meshBasicMaterial color="#c0392b" />
          </mesh>
          <mesh position={[0.18, -1.2, 4.6]} rotation={[Math.PI / 2, 0, 0.25]}>
            <coneGeometry args={[0.08, 0.8, 6]} />
            <meshBasicMaterial color="#c0392b" />
          </mesh>
        </group>
      </group>
      {coils.map((c) => (
        <mesh key={c.id} position={[c.x, 0.6, c.z]}>
          <torusGeometry args={[c.r, 0.5, 8, 20]} />
          <meshStandardMaterial color="#123524" roughness={0.8} />
        </mesh>
      ))}
      {shades.filter((s) => s.id.startsWith('t')).map((s, i) => (
        <ShadeFigure key={s.id} position={[s.x, 1.2, s.z]} color="#2a2a33" opacity={0.7} seed={i} />
      ))}
      <Html center distanceFactor={120} position={[160, 9, -70]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Dark Waters
      </Html>
    </group>
  );
}

function TwelfthGate() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const floor = useMemo(() => floorSurface('duat', 2), []);
  return (
    <group position={[0, 0, -230]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <circleGeometry args={[80, 40]} />
        <meshStandardMaterial {...floor} color="#241a08" roughness={1} />
      </mesh>
      <pointLight position={[0, 8, 0]} color="#ffd34d" intensity={45} distance={100} />
      {[-8, 8].map((x) => (
        <mesh key={x} position={[x, 9, 0]}>
          <boxGeometry args={[3.5, 18, 3.5]} />
          <meshStandardMaterial {...stone} color="#0f0f14" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 18.5, 0]}>
        <boxGeometry args={[20, 2.5, 3.5]} />
        <meshStandardMaterial {...stone} color="#0f0f14" roughness={0.85} />
      </mesh>
      <mesh position={[0, 16.8, 0]}>
        <boxGeometry args={[14, 0.5, 0.4]} />
        <meshBasicMaterial color="#ffd34d" />
      </mesh>
      <Html center distanceFactor={120} position={[0, 22, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Twelfth Gate
      </Html>
    </group>
  );
}

// THE PYRAMID (Merlin, Dec 2, 2026): a pyramid in the Duat with a
// portal to Hamunaptra on ALL FOUR sides — every side brings users
// to Hamunaptra. Solid stone wearing the Duat stone surface, gold
// capstone, a gold portal arch standing on each face (the arch
// pattern of PortalArches, turned to face outward), and two seated
// jackal guardians of the Army of Anubis flanking the south portal
// — original procedural statues, ash-black with gold collars, in
// the spirit of the reference in the goal workspace. Walking into
// any arch rides the vortex to /hamunaptra (nearestPortal covers
// the four pyramid portals; CameraRig is unchanged).
function AnubisGuardian({ x, z }) {
  const ash = { color: '#1c1a22', roughness: 0.85, emissive: '#14101f', emissiveIntensity: 0.5 };
  const gold = { color: '#d4af37', roughness: 0.45, metalness: 0.6, emissive: '#5a3d08', emissiveIntensity: 0.4 };
  return (
    <group position={[x, 0, z]}>
      {/* plinth */}
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[2.4, 0.8, 3.2]} />
        <meshStandardMaterial color="#3a3226" roughness={0.95} />
      </mesh>
      {/* seated haunches + chest */}
      <mesh position={[0, 1.6, -0.7]}>
        <boxGeometry args={[1.7, 1.8, 1.9]} />
        <meshStandardMaterial {...ash} />
      </mesh>
      <mesh position={[0, 2.5, 0.35]}>
        <boxGeometry args={[1.45, 2.1, 1.1]} />
        <meshStandardMaterial {...ash} />
      </mesh>
      {/* straight front legs + paws */}
      {[-0.45, 0.45].map((lx) => (
        <group key={lx}>
          <mesh position={[lx, 1.5, 1.05]}>
            <cylinderGeometry args={[0.24, 0.3, 1.9, 8]} />
            <meshStandardMaterial {...ash} />
          </mesh>
          <mesh position={[lx, 0.85, 1.45]}>
            <boxGeometry args={[0.55, 0.35, 0.9]} />
            <meshStandardMaterial {...ash} />
          </mesh>
        </group>
      ))}
      {/* gold collar */}
      <mesh position={[0, 3.55, 0.4]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[0.72, 0.2, 8, 18]} />
        <meshStandardMaterial {...gold} />
      </mesh>
      {/* jackal head: skull, long snout, tall pointed ears, amber eyes */}
      <mesh position={[0, 4.25, 0.45]}>
        <boxGeometry args={[0.95, 1.0, 1.05]} />
        <meshStandardMaterial {...ash} />
      </mesh>
      <mesh position={[0, 4.05, 1.35]}>
        <boxGeometry args={[0.55, 0.55, 1.15]} />
        <meshStandardMaterial {...ash} />
      </mesh>
      {[-0.32, 0.32].map((ex) => (
        <group key={ex}>
          <mesh position={[ex, 5.25, 0.35]}>
            <coneGeometry args={[0.24, 1.25, 6]} />
            <meshStandardMaterial {...ash} />
          </mesh>
          <mesh position={[ex, 4.4, 1.0]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshBasicMaterial color="#ffb03a" />
          </mesh>
        </group>
      ))}
      {/* curled tail */}
      <mesh position={[0.95, 1.1, -1.3]} rotation={[0.5, 0, -0.4]}>
        <cylinderGeometry args={[0.13, 0.2, 1.9, 8]} />
        <meshStandardMaterial {...ash} />
      </mesh>
    </group>
  );
}

function Pyramid() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const archMat = useGoldArchMaterial({ ...stone, color: STONE, roughness: 0.9 });
  const radius = PYRAMID.half * Math.SQRT2;
  return (
    <group>
      {/* plinth + solid stone pyramid (4-sided cone, faces to the
          compass points) + gold capstone */}
      <mesh position={[PYRAMID.x, 0.5, PYRAMID.z]}>
        <boxGeometry args={[PYRAMID.half * 2 + 6, 1, PYRAMID.half * 2 + 6]} />
        <meshStandardMaterial {...stone} color="#4a3d22" roughness={0.95} />
      </mesh>
      <mesh position={[PYRAMID.x, PYRAMID.height / 2, PYRAMID.z]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[radius, PYRAMID.height, 4]} />
        <meshStandardMaterial {...stone} color="#a8843f" roughness={0.9} flatShading emissive="#2a1c08" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[PYRAMID.x, PYRAMID.height - 2, PYRAMID.z]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.1, 4, 4]} />
        <meshStandardMaterial color="#d4af37" roughness={0.4} metalness={0.6} flatShading emissive="#6a4a08" emissiveIntensity={0.55} />
      </mesh>
      <Html center distanceFactor={140} position={[PYRAMID.x, PYRAMID.height + 4, PYRAMID.z]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Pyramid
      </Html>
      {/* one Hamunaptra portal arch on every side */}
      {HAMUNAPTRA_PORTALS.map((p) => (
        <group key={p.key} position={[p.x, 0, p.z]} rotation={[0, p.yaw, 0]}>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[4.2, 24]} />
            <meshBasicMaterial color={PORTAL_GLOW} transparent opacity={0.16} />
          </mesh>
          {[-3.2, 3.2].map((x) => (
            <mesh key={x} position={[x, 4, 0]}>
              <boxGeometry args={[1.2, 8, 1.2]} />
              <meshStandardMaterial {...archMat} />
            </mesh>
          ))}
          <mesh position={[0, 8.4, 0]}>
            <boxGeometry args={[8.4, 1.2, 1.2]} />
            <meshStandardMaterial {...archMat} />
          </mesh>
          <mesh position={[0, 3.6, 0.11]}>
            <circleGeometry args={[2.6, 24]} />
            <meshBasicMaterial color={PORTAL_GLOW} transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 3.6, 0.16]}>
            <circleGeometry args={[1.5, 24]} />
            <meshBasicMaterial color="#ffd34d" transparent opacity={0.4} side={THREE.DoubleSide} />
          </mesh>
          <Html center distanceFactor={80} position={[0, 10.4, 0]} zIndexRange={[20, 0]} style={portalLabelStyle}>
            {p.label}
          </Html>
        </group>
      ))}
      {/* Army of Anubis guardians flanking the south portal */}
      <AnubisGuardian x={PYRAMID.x - 6.5} z={PYRAMID.z + PYRAMID.half + 3} />
      <AnubisGuardian x={PYRAMID.x + 6.5} z={PYRAMID.z + PYRAMID.half + 3} />
    </group>
  );
}

function PortalArches() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const archMat = useGoldArchMaterial({ ...stone, color: STONE, roughness: 0.9 });
  // Arch doorway art (Merlin, 2026-11-15): each arch's doorway wears
  // the illustrated art of the place it leads to; before a texture
  // loads the arch shows its plain glow disc.
  const archTex = useArchTextures(PORTALS.map((p) => p.key));
  return (
    <group>
      {PORTALS.map((p) => (
        <group key={p.key} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[4.2, 24]} />
            <meshBasicMaterial color={PORTAL_GLOW} transparent opacity={0.16} />
          </mesh>
          {[-3.2, 3.2].map((x) => (
            <mesh key={x} position={[x, 4, 0]}>
              <boxGeometry args={[1.2, 8, 1.2]} />
              <meshStandardMaterial {...archMat} />
            </mesh>
          ))}
          <mesh position={[0, 8.4, 0]}>
            <boxGeometry args={[8.4, 1.2, 1.2]} />
            <meshStandardMaterial {...archMat} />
          </mesh>
          <mesh position={[0, 3.6, 0.1]}>
            <circleGeometry args={[2.6, 24]} />
            <meshBasicMaterial color={PORTAL_GLOW} transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
          {archTex[p.key] ? (
            <mesh position={[0, 3.6, 0.12]}>
              <circleGeometry args={[2.6, 24]} />
              <meshBasicMaterial map={archTex[p.key]} transparent opacity={0.92} side={THREE.DoubleSide} />
            </mesh>
          ) : null}
          <mesh position={[0, 3.6, 0.15]}>
            <circleGeometry args={[1.5, 24]} />
            <meshBasicMaterial color="#ffd34d" transparent opacity={0.4} side={THREE.DoubleSide} />
          </mesh>
          <Html center distanceFactor={80} position={[0, 10.4, 0]} zIndexRange={[20, 0]} style={portalLabelStyle}>
            {p.label}
          </Html>
        </group>
      ))}
    </group>
  );
}

// The Descent portal — a real, persistent portal object (id
// 'descent-portal', name="descent-portal" on the group so the next
// round's mythos-chooser menu can find it in the scene graph), not
// just a spawn marker. This nether-realm is Egyptian hell; the
// menu hangs off this portal next round. The ring is deliberately a
// full circle, distinct from the standing-stone arches: it is the
// doorway you came down through, and the way back up. Walking through
// it does nothing in this round — the menu comes later.
function DescentPortal() {
  const stone = useMemo(() => stoneSurface('duat'), []);
  const stones = [];
  for (let i = 0; i < 8; i += 1) {
    // Offset by 22.5°: without it a stone sits dead-centre on the south
    // side, 8m from spawn, filling the middle of the view and blocking
    // the doorway (spawn screenshot, 2026-11-12). Fixed 2026-11-12 on
    // Merlin's word.
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    stones.push({ x: Math.cos(a) * 6, z: Math.sin(a) * 6, key: i });
  }
  return (
    <group name="descent-portal" position={[DESCENT_PORTAL.x, 0, DESCENT_PORTAL.z]}>
      {stones.map((s) => (
        <mesh key={s.key} position={[s.x, 0.8, s.z]}>
          <boxGeometry args={[1.4, 1.6, 1]} />
          <meshStandardMaterial {...stone} color={STONE} roughness={0.9} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <circleGeometry args={[3, 20]} />
        <meshBasicMaterial color="#ffd34d" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 4.5, 0]}>
        <torusGeometry args={[DESCENT_PORTAL.radius, 0.7, 12, 32]} />
        <meshStandardMaterial {...stone} color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.5, 0]}>
        <circleGeometry args={[3.6, 32]} />
        <meshBasicMaterial color="#1d4ed8" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 4.5, 0.05]}>
        <circleGeometry args={[2.2, 32]} />
        <meshBasicMaterial color="#3a86ff" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      {/* The name rides low, as a plaque at the portal's foot: a label
          above the ring is clipped by the viewport edge at spawn (the
          phone's portrait FOV is narrow) and collides with the HUD.
          Short name only — every other label is a short name. */}
      <Html center distanceFactor={25} position={[0, 1.6, 2.5]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Descent
      </Html>
    </group>
  );
}

// --- fire: real light, Earth 2 torch style ---------------------------------
//
// The torch is the Earth 2 torch-post shape (lib/building/piece-geometry.js):
// a thin dark post, an inverted cup, a glow flame on top — scaled to this
// world's metres. The light follows lib/building/piece-render.js LIGHT_SPECS
// exactly for the yellow torch-post: warm 0xff9a3c, intensity 10, distance
// 14, riding at the flame. The second hue is the same discipline in this
// world's cold tone. The flicker is Earth 2's
// (components/earth2/Earth2World.jsx, "Fire flicker", 2026-11-03):
// every 3rd frame each lit flame breathes,
// intensity = base * (0.88 + 0.12 * sin(t*11 + id) * sin(t*5.7 + id*2)),
// and the flame cone breathes with the same wave.
//
// Only the 8 route-marking torches carry a real point light (the mobile
// budget: 8 torch lights + 4 region lights = 12 total). Every torch
// still shows its flame; the lit ones are the pools of light along
// the way down.
function Torches({reduced}) {
  const torches = useMemo(() => makeTorches(), []);
  const lightRefs = useRef([]);
  const flameRefs = useRef([]);
  const frameRef = useRef(0);

  useFrame((state) => {
    if (reduced) return;
    frameRef.current += 1;
    if (frameRef.current % 3 !== 1) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < torches.length; i += 1) {
      const wave = Math.sin(t * 11 + i) * Math.sin(t * 5.7 + i * 2);
      const flame = flameRefs.current[i];
      if (flame) flame.scale.set(1, 1 + 0.12 * wave, 1);
      const light = lightRefs.current[i];
      if (light) light.intensity = TORCH_LIGHT.intensity * (0.88 + 0.12 * wave);
    }
  });

  return (
    <group>
      {torches.map((torch) => {
        const colors = TORCH_COLORS[torch.hue];
        return (
          <group key={torch.id} position={[torch.x, 0, torch.z]}>
            {/* torch-post: thin dark post + inverted cup */}
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 2.2, 8]} />
              <meshStandardMaterial color="#1a1a20" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.25, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.17, 0.2, 8]} />
              <meshStandardMaterial color="#1a1a20" roughness={0.9} />
            </mesh>
            {/* flame: glow cone + bright core, breathing with the light */}
            <group
              ref={(g) => { flameRefs.current[torch.id] = g; }}
              position={[0, 2.55, 0]}
            >
              <mesh>
                <coneGeometry args={[0.16, 0.5, 8]} />
                <meshBasicMaterial color={colors.flame} transparent opacity={0.95} />
              </mesh>
              <mesh position={[0, -0.05, 0]}>
                <coneGeometry args={[0.08, 0.3, 8]} />
                <meshBasicMaterial color={colors.core} />
              </mesh>
            </group>
            {torch.lit && (
              <pointLight
                ref={(l) => { lightRefs.current[torch.id] = l; }}
                position={[0, 2.4, 0]}
                color={colors.light}
                intensity={TORCH_LIGHT.intensity}
                distance={TORCH_LIGHT.distance}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

function Embers({reduced}) {
  const COUNT = 260;
  const ref = useRef();
  const tex = useMemo(() => getParticleTexture('ember'), []);
  const speeds = useMemo(() => {
    const arr = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i += 1) arr[i] = 0.4 + Math.random() * 1.1;
    return arr;
  }, []);
  const positions = useMemo(() => {
    const arr = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 20 + Math.random() * 300;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = Math.random() * 60;
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    return arr;
  }, []);
  useFrame((state, dt) => {
    if (reduced || !ref.current) return;
    const pos = ref.current.geometry.attributes.position;
    for (let i = 0; i < COUNT; i += 1) {
      let y = pos.getY(i) + speeds[i] * dt;
      if (y > 60) y = 0;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.9} color="#ffb03a" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation map={tex ?? undefined} />
    </points>
  );
}


// --- the walker: native figure fallback -------------------------------
//
// Solid third-person body (Merlin Dec 22: semi-transparent mess
// dropped), backpack on the BACK (+Z local, opposite the -Z face),
// arms/legs swinging with real travel speed. The travelling roster
// GLB replaces this figure whenever a pick is ready; with no pick
// this figure stands — never a hole, never a capsule swap-in.
function NativeFigure({ groupRef, limbRefs }) {
  const cloth = { color: '#2a2118', roughness: 0.9 };
  const trim = { color: '#d4af37', roughness: 0.5, metalness: 0.4, emissive: '#4a3208', emissiveIntensity: 0.5 };
  return (
    <group ref={groupRef}>
      {/* legs, pivoting at the hip */}
      {[-0.16, 0.16].map((x, i) => (
        <group key={x} position={[x, 0.92, 0]} ref={(g) => { limbRefs.current[i === 0 ? 'legL' : 'legR'] = g; }}>
          <mesh position={[0, -0.42, 0]}>
            <capsuleGeometry args={[0.13, 0.58, 4, 8]} />
            <meshStandardMaterial {...cloth} />
          </mesh>
          <mesh position={[0, -0.88, -0.06]}>
            <boxGeometry args={[0.2, 0.1, 0.34]} />
            <meshStandardMaterial color="#171208" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* torso + gold collar */}
      <mesh position={[0, 1.28, 0]}>
        <capsuleGeometry args={[0.34, 0.55, 6, 12]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      <mesh position={[0, 1.62, 0]} rotation={[Math.PI / 2.3, 0, 0]}>
        <torusGeometry args={[0.3, 0.09, 8, 18]} />
        <meshStandardMaterial {...trim} />
      </mesh>
      {/* arms, pivoting at the shoulder */}
      {[-0.46, 0.46].map((x, i) => (
        <group key={x} position={[x, 1.52, 0]} ref={(g) => { limbRefs.current[i === 0 ? 'armL' : 'armR'] = g; }}>
          <mesh position={[0, -0.34, 0]}>
            <capsuleGeometry args={[0.11, 0.5, 4, 8]} />
            <meshStandardMaterial {...cloth} />
          </mesh>
          <mesh position={[0, -0.72, 0]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshStandardMaterial color="#c98e5f" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* head, face toward -Z */}
      <mesh position={[0, 1.86, 0]}>
        <sphereGeometry args={[0.27, 16, 12]} />
        <meshStandardMaterial color="#c98e5f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.02, 0.05]}>
        <sphereGeometry args={[0.29, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#14100a" roughness={0.95} />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.9, -0.24]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial color="#14100a" />
        </mesh>
      ))}
      {/* backpack on the back (+Z), gold-trimmed, never the chest */}
      <group position={[0, 1.3, 0.34]}>
        <mesh>
          <boxGeometry args={[0.52, 0.68, 0.26]} />
          <meshStandardMaterial color="#3a2c14" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.18, 0.15]}>
          <boxGeometry args={[0.4, 0.2, 0.06]} />
          <meshStandardMaterial {...trim} />
        </mesh>
        <mesh position={[0, -0.16, 0.15]}>
          <boxGeometry args={[0.34, 0.24, 0.06]} />
          <meshStandardMaterial color="#241a0c" roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

// --- Skyscraper-template camera rig -------------------------------------------

export function CameraRig({playerRef, inputRef, viewMode, onPortal, onRegion, reduced, onAntiLife, onFloorDrop}) {
  const { camera, scene, size } = useThree();
  const lastTravelRef = useRef(0);
  const travelingRef = useRef(false);
  const lastAntiLifeRef = useRef(0);
  const antiLifeTravelingRef = useRef(false);
  const floorDropGuardRef = useRef(createFloorDropGuard());
  const lastRegionRef = useRef('');
  const nativeRef = useRef(null);
  const limbRefs = useRef({});
  const travellerRef = useRef(null);
  const lookRef = useRef(null); // user-owned camera state, seeded on first frame
  const poseVersionRef = useRef(-1);
  const hopRef = useRef({ y: 0, v: 0 });
  const streakRef = useRef(createJumpStreak());
  const followRef = useRef(0);
  const gaitRef = useRef(0);

  // Travelling character: who you leave Skyscraper as is who you
  // walk Duat as. The adapter listens for the CHARACTER orb pick
  // itself; the native figure stands until a roster GLB is ready.
  useEffect(() => {
    const traveller = createTravellingEmbodiment({
      parent: scene, surface: 'duat',
      procSize: { x: 0.7, y: 1.9, z: 0.7 },
    });
    travellerRef.current = traveller;
    return () => {
      traveller.dispose();
      if (travellerRef.current === traveller) travellerRef.current = null;
    };
  }, [scene]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const player = playerRef.current;
    const input = inputRef.current;
    const nowMs = Date.now();

    // Seed / re-seed the user-owned look: first frame, and whenever
    // persistence or BASE return restores a pose — the camera
    // continues from where the user is, never slingshots back.
    if (!lookRef.current || poseVersionRef.current !== (player.poseVersion || 0)) {
      lookRef.current = seedCameraLook(lookRef.current, player.yaw || 0, 0);
      poseVersionRef.current = player.poseVersion || 0;
    }
    lookRef.current = { ...lookRef.current, viewMode: viewMode === 'first' ? 'first' : 'third' };

    // Look: accumulated drag deltas. Drag right looks right, drag
    // up looks up; releasing never recenters (camera law).
    if (input.lookDx || input.lookDy) {
      lookRef.current = dragCamera(
        lookRef.current, input.lookDx, input.lookDy, size.width || 390,
      );
      input.lookDx = 0;
      input.lookDy = 0;
    }
    const look = lookRef.current;
    player.yaw = look.yaw;

    // Jump streak: 15x first, double 2x, triple 3x carried.
    if (input.jumpQueued) {
      input.jumpQueued = false;
      const airborne = hopRef.current.y > 0.02 || hopRef.current.v !== 0;
      const press = pressJumpStreak(streakRef.current, {
        airborne, vy: hopRef.current.v, now: nowMs,
      });
      streakRef.current = press.state;
      if (press.launchVelocity > 0) hopRef.current = { y: hopRef.current.y, v: press.launchVelocity };
    }
    if (jumpStreakBrokenByPause(streakRef.current, nowMs)) {
      streakRef.current = createJumpStreak();
    }
    const wasAirborne = hopRef.current.y > 0 || hopRef.current.v !== 0;
    hopRef.current = stepJump(hopRef.current, dt);
    if (wasAirborne && !hopRef.current.airborne && hopRef.current.landed) {
      streakRef.current = landJumpStreak(streakRef.current, nowMs);
    }
    followRef.current = stepJumpCameraFollow(followRef.current, {
      hopY: hopRef.current.y, vy: hopRef.current.v, dt,
    });
    player.y = hopRef.current.y;

    // Move: camera-relative stick (or WASD), facing law owns the
    // heading — TURN & RUN default, BACKPEDAL by saved choice,
    // backpack always on the back.
    const speedCap = input.run ? RUN_SPEED : WALK_SPEED;
    const facing = facingForMove({
      cameraYaw: look.yaw,
      joy: { x: input.x || 0, y: input.y || 0 },
      backMode: input.backMode || 'turn-run',
      heading: player.heading ?? look.yaw,
      speed: speedCap,
    });
    const moveSpeed = Math.hypot(facing.vx, facing.vz);
    if (moveSpeed > 0.01) {
      const next = stepPosition(player.x, player.z, facing.vx * dt, facing.vz * dt);
      player.x = next.x;
      player.z = next.z;
      player.heading = turnHeadingToward(player.heading ?? look.yaw, facing.faceYaw, dt);
    }
    const heading = player.heading ?? look.yaw;

    // Character on stage: roster GLB when ready, native figure
    // otherwise; hidden in first person. Solid in third.
    const firstPerson = look.viewMode === 'first';
    const traveller = travellerRef.current;
    const showing = traveller ? traveller.update({
      x: player.x, y: hopRef.current.y, z: player.z,
      yaw: heading + Math.PI, // handle faces +Z; heading forward is -Z
      speed: moveSpeed, hidden: firstPerson,
      dt, now: state.clock.elapsedTime,
    }) : false;
    const native = nativeRef.current;
    if (native) {
      native.visible = !showing && !firstPerson;
      native.position.set(player.x, hopRef.current.y, player.z);
      native.rotation.set(0, heading, 0);
      if (!reduced) {
        gaitRef.current += dt * Math.min(moveSpeed, RUN_SPEED) * 0.85;
        const swing = Math.sin(gaitRef.current) * Math.min(0.65, moveSpeed / WALK_SPEED * 0.55);
        const limbs = limbRefs.current;
        if (limbs.legL) limbs.legL.rotation.x = swing;
        if (limbs.legR) limbs.legR.rotation.x = -swing;
        if (limbs.armL) limbs.armL.rotation.x = -swing * 0.8;
        if (limbs.armR) limbs.armR.rotation.x = swing * 0.8;
      }
    }

    // Camera pose from the shared law; never clips the ground.
    const pose = cameraPose(
      { x: player.x, y: 1.6, z: player.z },
      look,
      { hopY: followRef.current },
    );
    camera.position.set(
      pose.position.x,
      Math.max(cameraGroundFloorY(0), pose.position.y),
      pose.position.z,
    );
    camera.lookAt(pose.look.x, pose.look.y, pose.look.z);

    const region = regionAt(player.x, player.z);
    if (region !== lastRegionRef.current) {
      lastRegionRef.current = region;
      onRegion(region);
    }

    // Walking into an arch rides the vortex to that realm — once per
    // entry, re-armed when the player steps back out.
    const portal = nearestPortal(player.x, player.z);
    const now = state.clock.elapsedTime * 1000;
    if (portal) {
      if (!travelingRef.current && now - lastTravelRef.current > 1500) {
        travelingRef.current = true;
        lastTravelRef.current = now;
        onPortal(portal);
      }
    } else {
      travelingRef.current = false;
    }
    if (onAntiLife && isOnAntiLifePortal(player.x, player.z)) {
      if (!antiLifeTravelingRef.current && now - lastAntiLifeRef.current > 1500) {
        antiLifeTravelingRef.current = true;
        lastAntiLifeRef.current = now;
        onAntiLife();
      }
    } else {
      antiLifeTravelingRef.current = false;
    }
    if (onFloorDrop && floorDropGuardShouldFire(floorDropGuardRef.current, player.x, player.z, FLOOR_DROP_DISC_NETHER, now)) {
      onFloorDrop();
    }
  });

  return <NativeFigure groupRef={nativeRef} limbRefs={limbRefs} />;
}

// --- the whole scene ---------------------------------------------------------

export function DuatScene({playerRef, inputRef, viewMode, onPortal, onRegion, reduced, onAntiLife, onFloorDrop}) {
  const world = useMemo(() => makeWorld(1337), []);
  return (
    <>
      <DayNightRig sun moon followRef={playerRef} weatherRealm="duat" shade={NETHER_REALM_SHADE.duat} storm={null} />
      <RealmSkyDome realmKey="duat" followRef={playerRef} />
      <Ground playerRef={playerRef} />
      <DarkPools pools={world.darkPools} />
      <River reduced={reduced} />
      <Bridge />
      <Gates />
      <Barque />
      <Hall columns={world.hallColumns} />
      <TwelveGates pillars={world.gatePillars} shades={world.shades} />
      <DarkWaters coils={world.apepCoils} shades={world.shades} reduced={reduced} />
      <TwelfthGate />
      {world.shades.filter((s) => s.id.startsWith('n')).map((s, i) => (
        <ShadeFigure key={s.id} position={[s.x, 1.4, s.z]} color="#e8e8ee" opacity={0.45} seed={i} />
      ))}
      <Pyramid />
      <PortalArches />
      <AntiLifePortalDisc />
      <FloorDropDisc side="nether" reduced={reduced} />
      <DescentPortal />
      <Torches reduced={reduced} />
      <Embers reduced={reduced} />
      <CameraRig
        playerRef={playerRef}
        inputRef={inputRef}
        viewMode={viewMode}
        onPortal={onPortal}
        onAntiLife={onAntiLife}
        onFloorDrop={onFloorDrop}
        onRegion={onRegion}
        reduced={reduced}
      />
    </>
  );
}
