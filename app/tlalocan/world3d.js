// app/tlalocan/world3d.js
// TLALOCAN 3D scene — catalog texture wraps on every surface
// (Merlin, Dec 23 2026: "Wrap tlalocan"),
// mirrored in every edge, register in lib/tlalocan/wraps.js. The
// river/pools already wore the blue scratched wrap, the temple
// tiers the green one, the arches the gold one; everything else
// bare now wears its catalog wrap too. No bare flat colours.
//
// Tlaloc's paradise — rain, green water, and flowers that never fade. First-person walk; the camera rig lives here too so
// the page shell stays lean. Bright higher realm: sunlight and
// glow-lanterns, not fire. Patterns follow app/nether-realm/world3d.js:
// Canvas + useSceneContextGuard, Html labels from drei, touch UI
// detected via maxTouchPoints, plain English everywhere. No game
// mechanics in the base shell — the arches only navigate.

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { FloorDropDisc } from '@/components/world/FloorDrop';
import { FLOOR_DROP_DISC_HEAVEN, createFloorDropGuard, floorDropGuardShouldFire } from '@/lib/world/floor-drop';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useGoldArchMaterial } from '@/lib/portal/gold-texture';
import {
  SCRATCHED_METALNESS,
  SCRATCHED_ROUGHNESS,
  useScratchedMaterial,
  useScratchedTexture,
} from '@/lib/portal/scratched-textures';
import { getParticleTexture } from '@/lib/particles/sprites';
import {
  ENTRY_PORTAL,
  GATES,
  TEMPLE,
  PORTALS,
  RUN_SPEED,
  TORCH_COLORS,
  TORCH_LIGHT,
  WALK_SPEED,
  forward,
  makeTorches,
  makeWorld,
  nearestPortal,
  regionAt,
  right,
  stepPosition,
} from '@/lib/tlalocan/world';
import { TLALOCAN_WRAPS } from '@/lib/tlalocan/wraps';
import DayNightRig from '@/components/DayNightRig';
import StreamingGround from '@/components/afterlife/StreamingGround';
import ShadeFigure from '@/components/afterlife/ShadeFigure';

const STONE = '#8a8378';
const PALE_STONE = '#b8b0a0';
const LEAF = '#2f7a3d';
const PORTAL_GLOW = '#34d399';

// --- texture wraps (Merlin, Dec 23 2026) -------------------------------
//
// Every mesh material in this scene is born in wrapMat/wrapBasic
// below (or the older scratched/gold wrap hooks): a catalog wrap
// from lib/tlalocan/wraps.js, mirrored in every edge, repeat scaled
// to the surface. Tint rides on top of the wrap — portal greens,
// lantern hues — never instead of it.

const textureCache = new Map();
function loadWrap(file) {
  if (!textureCache.has(file)) {
    const tex = new THREE.TextureLoader().load(file);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    textureCache.set(file, tex);
  }
  return textureCache.get(file);
}

function wrapTexture(file, repeatX = 1, repeatY = 1) {
  const tex = loadWrap(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

const materialCache = new Map();
function wrapMat(file, repeatX = 1, repeatY = 1, opts = {}) {
  const key = `std|${file}|${repeatX}|${repeatY}|${JSON.stringify(opts)}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({
      map: wrapTexture(file, repeatX, repeatY), roughness: 0.9, metalness: 0, ...opts,
    }));
  }
  return materialCache.get(key);
}

function wrapBasic(file, repeatX = 1, repeatY = 1, opts = {}) {
  const key = `basic|${file}|${repeatX}|${repeatY}|${JSON.stringify(opts)}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshBasicMaterial({
      map: wrapTexture(file, repeatX, repeatY), ...opts,
    }));
  }
  return materialCache.get(key);
}

function riverTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0a3d2c';
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 60; i += 1) {
    g.strokeStyle = `rgba(80, 220, 170, ${0.25 + Math.random() * 0.5})`;
    g.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * 128;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + (Math.random() - 0.5) * 30, 340, y + (Math.random() - 0.5) * 30, 512, y);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- labels ----------------------------------------------------------------

const portalLabelStyle = {
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  fontSize: 15,
  fontWeight: 700,
  color: '#1c1917',
  background: 'rgba(255, 251, 235, 0.88)',
  border: '1px solid rgba(180, 140, 40, 0.65)',
  borderRadius: 999,
  padding: '4px 12px',
};

const regionLabelStyle = {
  ...portalLabelStyle,
  fontSize: 13,
  fontWeight: 600,
  color: '#292524',
  background: 'rgba(255, 255, 255, 0.78)',
  border: '1px solid rgba(120, 113, 108, 0.4)',
};

// --- static pieces ----------------------------------------------------------

function Ground({ playerRef }) {
  const tex = useMemo(() => wrapTexture(TLALOCAN_WRAPS.ground, 6, 6), []);
  // ENDLESS (Merlin, Nov 18, 2026): the fixed r=400 disc is gone —
  // the same floor streams in chunks around the walker (the shared
  // StreamingGround samples the old disc's UVs, so the home region
  // reads byte-identical). The material props are unchanged.
  return (
    <StreamingGround
      materialProps={{ map: tex, color: '#ffffff', roughness: 1, metalness: 0 }}
      followRef={playerRef}
    />
  );
}

function Pools({pools}) {
  // BLUE SCRATCHED-METAL WRAP (Merlin, 2026-11-15): the pools ARE
  // water — the realm's bright green pools, same two-disc pattern as
  // the river's frost pools — so they wear the blue wrap with the
  // river. The fallback is the green pool disc each circle wore.
  const outerMat = useScratchedMaterial('blue', { color: '#2fae7d', transparent: true, opacity: 0.25 });
  const innerMat = useScratchedMaterial('blue', { color: '#2fae7d', transparent: true, opacity: 0.75 });
  return (
    <group>
      {pools.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
            <circleGeometry args={[p.r * 1.5, 24]} />
            <meshStandardMaterial {...outerMat} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
            <circleGeometry args={[p.r, 24]} />
            <meshStandardMaterial {...innerMat} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function River({reduced}) {
  const tex = useMemo(() => riverTexture(), []);
  const blueTex = useScratchedTexture('blue');
  // BLUE SCRATCHED-METAL WRAP (Merlin, 2026-11-15): the blue photo
  // becomes the river's map. The shared blue texture is ALSO the
  // Flying Dutchman's hull, so the river scrolls a CLONE — same photo,
  // its own offset and repeat — and the shared texture never drifts
  // under the ship. Before the photo lands, the green canvas texture
  // scrolls exactly as it did.
  const blueRiverTex = useMemo(() => {
    if (!blueTex) return null;
    const t = blueTex.clone();
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(4, 1);
    t.needsUpdate = true;
    return t;
  }, [blueTex]);
  const map = blueRiverTex || tex;
  useFrame((state, dt) => {
    if (reduced) return;
    map.offset.x += dt * 0.012;
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.18, 0]}>
        <planeGeometry args={[820, 36]} />
        <meshStandardMaterial
          map={map}
          color={blueRiverTex ? '#ffffff' : '#7fd8b0'}
          transparent
          opacity={0.92}
          roughness={blueRiverTex ? SCRATCHED_ROUGHNESS : 0.25}
          metalness={blueRiverTex ? SCRATCHED_METALNESS : 0.1}
        />
      </mesh>
      {/* The river is a named place (regionAt returns it), so it gets
          its own visible label — rivers were missed twice in Wave 1. */}
      <Html center distanceFactor={120} position={[0, 7, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Green River
      </Html>
    </group>
  );
}

function Bridge() {
  const slabs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
  return (
    <group>
      {slabs.map((x) => (
        <mesh key={x} position={[x, 0.3, 0]}>
          <boxGeometry args={[3.2, 0.6, 38]} />
          <primitive object={wrapMat(TLALOCAN_WRAPS.stone, 1, 8)} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

function Gates() {
  return (
    <group position={[GATES.x, 0, GATES.z]}>
      <pointLight position={[0, 8, 0]} color="#34d399" intensity={30} distance={60} />
      {[-6, 6].map((x) => (
        <mesh key={x} position={[x, 7, 0]}>
          <boxGeometry args={[3, 14, 3]} />
          <primitive object={wrapMat(TLALOCAN_WRAPS.sandstone, 1, 3, { roughness: 0.85 })} attach="material" />
        </mesh>
      ))}
      <mesh position={[0, 14.5, 0]}>
        <boxGeometry args={[15, 2, 3]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.sandstone, 4, 1, { roughness: 0.85 })} attach="material" />
      </mesh>
      <mesh position={[0, 13.2, 0]}>
        <boxGeometry args={[11, 0.5, 0.4]} />
        <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 6, 1, { color: '#34d399' })} attach="material" />
      </mesh>
      <Html center distanceFactor={120} position={[0, 17, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Rain Gates
      </Html>
    </group>
  );
}

function Center() {
  // GREEN SCRATCHED-METAL WRAP (Merlin, 2026-11-15): the stepped
  // pyramid's TIERS only — the fallback is each tier's own stone
  // colour. The gold cap and the dark doorway stay exactly as they
  // were: they are not tiers.
  const tier1Mat = useScratchedMaterial('green', { color: '#5a4632', roughness: 0.9 });
  const tier2Mat = useScratchedMaterial('green', { color: '#7a6248', roughness: 0.9 });
  const tier3Mat = useScratchedMaterial('green', { color: '#8a7054', roughness: 0.9 });
  const tier4Mat = useScratchedMaterial('green', { color: '#9c8262', roughness: 0.9 });
  // A stepped pyramid: three tiers, a gold cap, a bright heart.
  return (
    <group position={[TEMPLE.x, 0, TEMPLE.z]}>
      <pointLight position={[0, 24, 14]} color="#34d399" intensity={90} distance={130} />
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[19, 21, 2, 4]} />
        <meshStandardMaterial {...tier1Mat} />
      </mesh>
      <mesh position={[0, 5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[24, 6, 24]} />
        <meshStandardMaterial {...tier2Mat} />
      </mesh>
      <mesh position={[0, 10, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[17, 5, 17]} />
        <meshStandardMaterial {...tier3Mat} />
      </mesh>
      <mesh position={[0, 14.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[10, 5, 10]} />
        <meshStandardMaterial {...tier4Mat} />
      </mesh>
      <mesh position={[0, 19, 0]}>
        <coneGeometry args={[3.5, 5, 4]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.goldCap, 2, 1, { color: '#f5c542', roughness: 0.4, metalness: 0.5 })} attach="material" />
      </mesh>
      <mesh position={[0, 6, 13]}>
        <boxGeometry args={[6, 8, 2]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.obsidian, 1, 2, { color: '#8a6a4a' })} attach="material" />
      </mesh>
      <Html center distanceFactor={140} position={[0, 26, 0]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        Tlaloc’s Temple
      </Html>
    </group>
  );
}


function WestRegion({stones, drifters, reduced}) {
  const westDrifters = useMemo(() => drifters.filter((s) => s.id.startsWith('w')), [drifters]);
  const driftRefs = useRef([]);
  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    driftRefs.current.forEach((m, i) => {
      if (!m) return;
      m.position.y = 1.4 + Math.sin(t * westDrifters[i].slow + i * 1.7) * 0.45;
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-160, 0.05, -70]}>
        <circleGeometry args={[70, 40]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.flowerFields, 10, 10, { color: '#9fd8a8', roughness: 1 })} attach="material" />
      </mesh>
      {stones.map((s) => (
        <mesh key={s.id} position={[s.x, s.h / 2, s.z]} rotation={[0, s.id * 0.7, 0]}>
          <boxGeometry args={[1.2, s.h, 0.8]} />
          <primitive object={wrapMat(TLALOCAN_WRAPS.greyGreenStone, 1, 2, { roughness: 1 })} attach="material" />
        </mesh>
      ))}
      {westDrifters.map((s, i) => (
        <ShadeFigure
          key={s.id}
          ref={(m) => { driftRefs.current[i] = m; }}
          position={[s.x, 1.4, s.z]}
          color="#ffffff"
          opacity={0.6}
          seed={i}
        />
      ))}
      <Html center distanceFactor={120} position={[-160, 9, -70]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Flower Fields
      </Html>
    </group>
  );
}

function EastRegion({pillars, drifters}) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[160, 0.05, -70]}>
        <circleGeometry args={[70, 40]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.rainGardens, 10, 10, { color: '#7fae8a', roughness: 1 })} attach="material" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[160, 0.08, -70]}>
        <circleGeometry args={[12, 24]} />
        <primitive object={wrapBasic(TLALOCAN_WRAPS.rainGlow, 3, 3, { color: '#34d399', transparent: true, opacity: 0.35 })} attach="material" />
      </mesh>
      <pointLight position={[160, 10, -70]} color="#34d399" intensity={45} distance={95} />
      {pillars.map((p) => (
        <mesh key={p.id} position={[p.x, p.h / 2, p.z]}>
          <cylinderGeometry args={[0.9, 1.1, p.h, 10]} />
          <primitive object={wrapMat(TLALOCAN_WRAPS.sandstone, 2, 3, { color: '#e8e0cc' })} attach="material" />
        </mesh>
      ))}
      {drifters.filter((s) => s.id.startsWith('e')).map((s, i) => (
        <ShadeFigure key={s.id} position={[s.x, 1.2, s.z]} color="#ffffff" opacity={0.6} seed={i} />
      ))}
      <Html center distanceFactor={120} position={[160, 9, -70]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Rain Gardens
      </Html>
    </group>
  );
}

function NorthRegion({pits, drifters, reduced}) {
  const pitRefs = useRef([]);
  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    pitRefs.current.forEach((m, i) => {
      if (!m) return;
      const s = 1 + Math.sin(t * 3 + i * 2.1) * 0.12;
      m.scale.set(s, 1 + Math.sin(t * 4 + i) * 0.15, s);
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, -230]}>
        <circleGeometry args={[80, 40]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.greenLake, 10, 10, { color: '#5f9e7d', roughness: 0.6 })} attach="material" />
      </mesh>
      <pointLight position={[0, 8, -230]} color="#34d399" intensity={55} distance={110} />
      {pits.map((p) => (
        <group key={p.id} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[p.r * 1.6, 20]} />
            <primitive object={wrapBasic(TLALOCAN_WRAPS.waterFlow, 2, 2, { color: '#2fae7d', transparent: true, opacity: 0.3 })} attach="material" />
          </mesh>
          <mesh
            ref={(m) => { pitRefs.current[p.id] = m; }}
            position={[0, 1.8, 0]}
          >
            <coneGeometry args={[p.r * 0.7, 3.6, 8]} />
            <primitive object={wrapBasic(TLALOCAN_WRAPS.rainGlow, 2, 1, { color: '#34d399', transparent: true, opacity: 0.85 })} attach="material" />
          </mesh>
        </group>
      ))}
      {drifters.filter((s) => s.id.startsWith('n')).map((s, i) => (
        <ShadeFigure key={s.id} position={[s.x, 1.2, s.z]} color="#ffffff" opacity={0.6} seed={i} />
      ))}
      <Html center distanceFactor={120} position={[0, 9, -230]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Green Lake
      </Html>
    </group>
  );
}

function PortalArches() {
  const archMat = useGoldArchMaterial({ color: STONE, roughness: 0.9 });
  return (
    <group>
      {PORTALS.map((p) => (
        <group key={p.key} position={[p.x, 0, p.z]}>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[4.2, 24]} />
            <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 2, 2, { color: PORTAL_GLOW, transparent: true, opacity: 0.16 })} attach="material" />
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
            <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 1, 1, { color: PORTAL_GLOW, transparent: true, opacity: 0.55, side: THREE.DoubleSide })} attach="material" />
          </mesh>
          <mesh position={[0, 3.6, 0.15]}>
            <circleGeometry args={[1.5, 24]} />
            <primitive object={wrapBasic(TLALOCAN_WRAPS.portalHeart, 1, 1, { transparent: true, opacity: 0.4, side: THREE.DoubleSide })} attach="material" />
          </mesh>
          <Html center distanceFactor={80} position={[0, 10.4, 0]} zIndexRange={[20, 0]} style={portalLabelStyle}>
            {p.label}
          </Html>
        </group>
      ))}
    </group>
  );
}

// The entry portal — a real, persistent portal object (id
// 'rain-gate', name="rain-gate" on the group so the next round's
// portal system can find it in the scene graph), not just a spawn
// marker. This higher realm is aztec heaven; the portal system
// hangs off this portal next round. The ring is deliberately a full
// circle, distinct from the five standing-stone arches: it is the
// doorway you came in through, and the way back out. Walking through
// it does nothing in this round — the portal system comes later.
function EntryPortal() {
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
    <group name="rain-gate" position={[ENTRY_PORTAL.x, 0, ENTRY_PORTAL.z]}>
      {stones.map((s) => (
        <mesh key={s.key} position={[s.x, 0.8, s.z]}>
          <boxGeometry args={[1.4, 1.6, 1]} />
          <primitive object={wrapMat(TLALOCAN_WRAPS.stone, 1, 1)} attach="material" />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <circleGeometry args={[3, 20]} />
        <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 2, 2, { color: PORTAL_GLOW, transparent: true, opacity: 0.55 })} attach="material" />
      </mesh>
      <mesh position={[0, 4.5, 0]}>
        <torusGeometry args={[ENTRY_PORTAL.radius, 0.7, 12, 32]} />
        <primitive object={wrapMat(TLALOCAN_WRAPS.stone, 8, 1)} attach="material" />
      </mesh>
      <mesh position={[0, 4.5, 0]}>
        <circleGeometry args={[3.6, 32]} />
        <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 1, 1, { color: PORTAL_GLOW, transparent: true, opacity: 0.6, side: THREE.DoubleSide })} attach="material" />
      </mesh>
      <mesh position={[0, 4.5, 0.05]}>
        <circleGeometry args={[2.2, 32]} />
        <primitive object={wrapBasic(TLALOCAN_WRAPS.portalHeart, 1, 1, { transparent: true, opacity: 0.45, side: THREE.DoubleSide })} attach="material" />
      </mesh>
      {/* The name rides low, as a plaque at the portal's foot: a label
          above the ring is clipped by the viewport edge at spawn (the
          phone's portrait FOV is narrow) and collides with the HUD. */}
      <Html center distanceFactor={25} position={[0, 1.6, 2.5]} zIndexRange={[20, 0]} style={regionLabelStyle}>
        The Rain Gate
      </Html>
    </group>
  );
}

// --- light: real light, Earth 2 torch style, as glow-lanterns -----------
//
// The post is the Earth 2 torch-post shape (thin dark post, inverted
// cup) scaled to this world's metres, but the flame is a glow-orb:
// this is a bright realm, it uses light, not fire. The light follows
// lib/building/piece-render.js LIGHT_SPECS exactly: intensity 10,
// distance 14, riding at the glow. The shimmer is Earth 2's
// (components/earth2/Earth2World.jsx, "Fire flicker", 2026-11-03):
// every 3rd frame each lit glow breathes,
// intensity = base * (0.88 + 0.12 * sin(t*11 + id) * sin(t*5.7 + id*2)),
// and the orb breathes with the same wave.
//
// Only the 8 route-marking posts carry a real point light (the mobile
// budget: 8 lights + 4 region lights = 12 total). Every post still
// shows its glow; the lit ones are the pools of light along the way in.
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
            <mesh position={[0, 1.1, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 2.2, 8]} />
              <primitive object={wrapMat(TLALOCAN_WRAPS.obsidian, 1, 2, { color: '#9a9a8a' })} attach="material" />
            </mesh>
            <mesh position={[0, 2.25, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.17, 0.2, 8]} />
              <primitive object={wrapMat(TLALOCAN_WRAPS.obsidian, 1, 1, { color: '#9a9a8a' })} attach="material" />
            </mesh>
            {/* glow-orb: bright sphere + halo, breathing with the light */}
            <group
              ref={(g) => { flameRefs.current[torch.id] = g; }}
              position={[0, 2.55, 0]}
            >
              <mesh>
                <sphereGeometry args={[0.22, 12, 10]} />
                <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 1, 1, { color: colors.core })} attach="material" />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.38, 12, 10]} />
                <primitive object={wrapBasic(TLALOCAN_WRAPS.portalGlow, 1, 1, { color: colors.flame, transparent: true, opacity: 0.45 })} attach="material" />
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

function Petals({reduced}) {
  const COUNT = 260;
  const ref = useRef();
  const tex = useMemo(() => getParticleTexture('petal'), []);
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
      <pointsMaterial size={0.9} color="#ffd6e8" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation map={tex ?? undefined} />
    </points>
  );
}

// --- first-person camera rig -------------------------------------------------

export function CameraRig({playerRef, inputRef, onPortal, onRegion, reduced, onFloorDrop}) {
  const { camera } = useThree();
  const lastTravelRef = useRef(0);
  const travelingRef = useRef(false);
  const floorDropGuardRef = useRef(createFloorDropGuard());
  const lastRegionRef = useRef('');

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const player = playerRef.current;
    const input = inputRef.current;

    // Look: accumulated drag deltas from mouse / touch.
    if (input.lookDx) {
      player.yaw -= input.lookDx * 0.005;
      input.lookDx = 0;
    }

    // Move: keyboard or touch stick.
    let f = input.fwd;
    let s = input.strafe;
    const len = Math.hypot(f, s);
    if (len > 0.01) {
      if (len > 1) { f /= len; s /= len; }
      const speed = input.run ? RUN_SPEED : WALK_SPEED;
      const fw = forward(player.yaw);
      const rt = right(player.yaw);
      const dx = (fw.x * f + rt.x * s) * speed * dt;
      const dz = (fw.z * f + rt.z * s) * speed * dt;
      const next = stepPosition(player.x, player.z, dx, dz);
      player.x = next.x;
      player.z = next.z;
    }

    camera.position.set(player.x, 2.4, player.z);
    camera.rotation.set(0, player.yaw, 0);

    const region = regionAt(player.x, player.z);
    if (region !== lastRegionRef.current) {
      lastRegionRef.current = region;
      onRegion(region);
    }

    // Walking into an arch rides the vortex to that realm — once per
    // entry. Without the traveling guard, standing inside the arch
    // re-fired travel() every 1.5s, each call re-picking the tube skins
    // and restarting the ride, so it never finished (headless probe,
    // 2026-11-12). Re-arms when the player steps back out.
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
    // FLOOR DROP (WS-C, Nov 16): the disc at the Anti-Life spot (-70, 110) drops the
    // walker through the floor to the Land of the Dead — the same
    // once-per-entry guard as the arches and the Anti-Life disc, with
    // its own guard state, so standing on the disc re-fires only
    // after stepping back out. The origin rides along, so the floor
    // portal in the Land of the Dead knows where to send the walker back.
    if (onFloorDrop && floorDropGuardShouldFire(floorDropGuardRef.current, player.x, player.z, FLOOR_DROP_DISC_HEAVEN, now)) {
      onFloorDrop();
    }
  });

  return null;
}

// --- the whole scene ---------------------------------------------------------

export function TlalocanScene({playerRef, inputRef, onPortal, onRegion, reduced, onFloorDrop}) {
  const world = useMemo(() => makeWorld(1337), []);
  return (
    <>
      <DayNightRig sun moon followRef={playerRef} weatherRealm="tlalocan" shade="earth" fogDensity={0.0022} />
      <Ground playerRef={playerRef} />
      <Pools pools={world.pools} />
      <River reduced={reduced} />
      <Bridge />
      <Gates />
      <Center />
      <WestRegion stones={world.westStones} drifters={world.drifters} reduced={reduced} />
      <EastRegion pillars={world.eastPillars}  drifters={world.drifters}/>
      <NorthRegion pits={world.northPits} drifters={world.drifters} reduced={reduced} />
      <PortalArches />
      <EntryPortal />
      <Torches reduced={reduced} />
      <Petals reduced={reduced} />
      <FloorDropDisc side="heaven" reduced={reduced} />
      <CameraRig
        playerRef={playerRef}
        inputRef={inputRef}
        onPortal={onPortal}
        onFloorDrop={onFloorDrop}
        onRegion={onRegion}
        reduced={reduced}
      />
    </>
  );
}
