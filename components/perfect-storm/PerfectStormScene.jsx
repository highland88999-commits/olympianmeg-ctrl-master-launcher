// components/perfect-storm/PerfectStormScene.jsx — THE PERFECT STORM 3D scene.
//
// The film's gimbal lesson (design §4.3): the boat is its own rig —
// pitch/roll/heave driven by the wave field + game state — and the
// camera rides that rig, so the deck tilts under your feet and the
// horizon swings while the wheelhouse stays still around you. The
// ocean is a separate animated mesh; the two never fight.
//
// Endless North Atlantic, no barriers: the sea runs past the fog in
// every direction, walking is unclamped, grounds are richer water
// (buoys + light sticks), never fenced zones. Colour drains as the
// storm builds — warm amber harbour, slate, black-blue peak, brief
// lull sunbreak — but the ambient floor never lets anything go
// fully dark (glow law), and deck lights / light sticks keep their
// floor brightness at all times.
//
// Every surface wears its wrap from lib/perfect-storm/wraps.js when
// the texture file exists, else the registry fallback colour —
// TextureLoader onError resolves to null, never white, never crash.
// No drei Text anywhere (the Apollo lesson: a suspending label must
// never hide the world); the boat name is a procedural canvas board.
//
// Game state lives in gameRef (owned by the page); this scene ticks
// it in useFrame and mirrors a HUD snapshot up at ~4 Hz via onHud.

import { useEffect, useMemo, useRef, useState } from 'react';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LOOK_RAD_PER_PX, lookPitchStep } from '@/lib/blade-runner/look';
import { EYE_HEIGHT, RUN_SPEED, WALK_SPEED, stepPosition } from '@/lib/blade-runner/world';
import { BOAT_NAME } from '@/lib/perfect-storm/game';
import { tickLoop, loopWaveHeightFt, LIGHTHOUSES, FISH_REGIONS, TOWN_POS } from '@/lib/perfect-storm/loop';
import { wrapFor } from '@/lib/perfect-storm/wraps';
import { getParticleTexture } from '@/lib/particles/sprites';

const DECK_Y = 2.35; // working-deck height above the waterline
const HARBOUR_PHASES = ['town', 'drowned', 'harbour'];
const BOAT_PHASES = ['harbour', 'pre-storm', 'storm', 'lull', 'capsized', 'sinking'];

// --- wrap textures: load if present, fallback colour if not --------
const TEX_CACHE = new Map();

function useWrapTexture(key) {
  const [tex, setTex] = useState(() => TEX_CACHE.get(key) || null);
  useEffect(() => {
    if (TEX_CACHE.has(key)) {
      setTex(TEX_CACHE.get(key));
      return undefined;
    }
    const entry = wrapFor(key);
    if (!entry.path) return undefined;
    let alive = true;
    new THREE.TextureLoader().load(
      entry.path,
      (loaded) => {
        loaded.wrapS = THREE.MirroredRepeatWrapping;
        loaded.wrapT = THREE.MirroredRepeatWrapping;
        loaded.colorSpace = THREE.SRGBColorSpace;
        TEX_CACHE.set(key, loaded);
        if (alive) setTex(loaded);
      },
      undefined,
      () => {
        TEX_CACHE.set(key, null); // missing file: fallback colour, no retry storm
        if (alive) setTex(null);
      }
    );
    return () => {
      alive = false;
    };
  }, [key]);
  return tex;
}

/** A surface material wearing its wrap, or its fallback colour. */
function Surf({ wrapKey, roughness = 0.85, metalness = 0.05, emissive, emissiveIntensity = 0, transparent = false, opacity = 1, side }) {
  const tex = useWrapTexture(wrapKey);
  const entry = wrapFor(wrapKey);
  return (
    <meshStandardMaterial
      map={tex || undefined}
      color={tex ? '#ffffff' : entry.fallback}
      roughness={roughness}
      metalness={metalness}
      emissive={emissive || '#000000'}
      emissiveIntensity={emissiveIntensity}
      transparent={transparent}
      opacity={opacity}
      side={side}
    />
  );
}

// --- the wave field: slow, heavy period (design §4.3) ---------------
// One field drives the ocean mesh AND the boat rig, so what you see
// is what the boat feels. Direction is relative to the bow.
function waveHeight(x, z, t, amp, dir) {
  const dx = Math.sin(dir);
  const dz = Math.cos(dir);
  const along = x * dx + z * dz;
  const across = x * dz - z * dx;
  return (
    amp * Math.sin(along * 0.105 - t * 0.62) +
    amp * 0.55 * Math.sin(along * 0.061 + across * 0.045 - t * 0.43 + 1.7) +
    amp * 0.28 * Math.sin(across * 0.16 - t * 0.9 + 4.1)
  );
}

function stormAmp(game) {
  const phase = game.phase;
  if (HARBOUR_PHASES.includes(phase)) return 0.1;
  // Amplitude from the logic's own significant wave height (feet),
  // so the sea you see is the sea the risk model feels — including
  // the rogue-telegraph flattening (seaFlattened in game.js).
  let amp = 0.3 + (game.stormIntensity || 0) * 5.0;
  try {
    if (typeof loopWaveHeightFt === 'function') {
      const feet = loopWaveHeightFt(game);
      // Progressively bigger seas (Merlin, Dec 14): the cap rises
      // with the loop's wave growth so later storms stand visibly
      // taller than the first.
      if (Number.isFinite(feet)) amp = Math.max(0.18, Math.min(9.5, feet * 0.17));
    }
  } catch {
    /* keep the intensity estimate */
  }
  if (phase === 'harbour') amp *= 0.25;
  if (phase === 'lull') amp *= 0.55;
  if (phase === 'swim') amp *= 0.8;
  if (phase === 'heli' || phase === 'town') amp *= 0.45;
  return amp;
}

function relativeWaveDir(game) {
  // game.js speaks compass degrees; waveDir is where seas come FROM.
  // Convert to the wave field's travel direction in the boat frame
  // (bow -Z, starboard +X): head sea (waveDir == heading) travels aft.
  const waveDir = Number.isFinite(game.waveDir) ? game.waveDir : 270;
  const heading = Number.isFinite(game.heading) ? game.heading : 90;
  return (-(waveDir - heading) * Math.PI) / 180;
}

// Sky / fog / sea colours by phase — colour drains, then breaks.
const SKY = {
  harbour: new THREE.Color('#d9a86a'),
  calm: new THREE.Color('#8fa5ad'),
  building: new THREE.Color('#5d6d75'),
  storm: new THREE.Color('#232e38'),
  lull: new THREE.Color('#b9c8c4'),
  memorial: new THREE.Color('#c9b294'),
};
const SEA = {
  harbour: new THREE.Color('#33505a'),
  calm: new THREE.Color('#2e5a66'),
  building: new THREE.Color('#2c444e'),
  storm: new THREE.Color('#16262f'),
  lull: new THREE.Color('#3d5f66'),
  memorial: new THREE.Color('#3a525c'),
};
const FOAM = new THREE.Color('#dfe8e2');
const WHITE = new THREE.Color('#b9c4d2');

function paletteKey(game) {
  if (game.phase === 'drowned') return 'memorial';
  if (game.phase === 'town' || game.phase === 'harbour') return 'harbour';
  if (game.phase === 'lull') return 'lull';
  const i = game.stormIntensity || 0;
  if (i > 0.55 || game.phase === 'storm' || game.phase === 'sinking' || game.phase === 'swim') return 'storm';
  if (i > 0.25) return 'building';
  return 'calm';
}

function seaWrapKey(game) {
  const i = game.stormIntensity || 0;
  if (i > 0.7) return 'sea-peak';
  if (i > 0.45) return 'sea-gale';
  if (i > 0.2) return 'sea-building';
  return 'sea-calm';
}

// --- ocean ------------------------------------------------------------
function Ocean({ gameRef, seaKey }) {
  const meshRef = useRef(null);
  const farRef = useRef(null);
  const tex = useWrapTexture(seaKey);
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(420, 420, 72, 72);
    geo.rotateX(-Math.PI / 2);
    const count = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const game = gameRef.current;
    if (!game || !meshRef.current) return;
    const t = state.clock.elapsedTime;
    const amp = stormAmp(game);
    const dir = relativeWaveDir(game);
    const sea = SEA[paletteKey(game)];
    const pos = geometry.attributes.position;
    const col = geometry.attributes.color;
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = waveHeight(x, z, t, amp, dir);
      pos.setY(i, h);
      // Foam streaks on the crests, blown flat as the storm builds.
      const crest = THREE.MathUtils.clamp((h / Math.max(amp, 0.001) - 0.55) * 1.6, 0, 1);
      tmp.copy(sea).lerp(FOAM, crest * (0.35 + (game.stormIntensity || 0) * 0.6));
      col.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geometry.computeVertexNormals();
    if (farRef.current) farRef.current.material.color.copy(sea);
  });

  return (
    <>
      <mesh ref={meshRef} geometry={geometry}>
        <meshStandardMaterial
          map={tex || undefined}
          vertexColors
          roughness={0.5}
          metalness={0.1}
        />
      </mesh>
      {/* Far sea to the horizon — endless, fog-swallowed, no edge. */}
      <mesh ref={farRef} rotation-x={-Math.PI / 2} position={[0, -0.5, 0]}>
        <circleGeometry args={[1400, 48]} />
        <meshStandardMaterial color="#2e5a66" roughness={0.6} metalness={0.05} />
      </mesh>
    </>
  );
}

// --- the boat ---------------------------------------------------------
function hullGeometry() {
  // Lofted hull: stations stern (+Z) to bow (-Z), green topsides,
  // rust-red below the waterline, carried in vertex colours.
  const stations = [
    { z: 11, half: 2.7, keel: -1.5, sheer: 2.5 },
    { z: 7, half: 3.0, keel: -1.9, sheer: 2.4 },
    { z: 2, half: 3.1, keel: -2.0, sheer: 2.4 },
    { z: -3, half: 2.9, keel: -1.9, sheer: 2.5 },
    { z: -7, half: 2.3, keel: -1.4, sheer: 2.8 },
    { z: -10, half: 1.2, keel: -0.5, sheer: 3.2 },
    { z: -11.6, half: 0.08, keel: 0.9, sheer: 3.5 },
  ];
  const across = 13;
  const positions = [];
  const colors = [];
  const green = new THREE.Color('#1d4d33');
  const rust = new THREE.Color('#7a3a26');
  stations.forEach((st) => {
    for (let i = 0; i < across; i += 1) {
      const u = (i / (across - 1)) * 2 - 1;
      const x = u * st.half;
      const y = st.keel + (st.sheer - st.keel) * Math.pow(Math.abs(u), 2.1);
      positions.push(x, y, st.z);
      const c = y < 0.05 ? rust : green;
      colors.push(c.r, c.g, c.b);
    }
  });
  const indices = [];
  for (let s = 0; s < stations.length - 1; s += 1) {
    for (let i = 0; i < across - 1; i += 1) {
      const a = s * across + i;
      const b = a + across;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function nameBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#14301f';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#e8e4da';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(BOAT_NAME || 'Kestrel Dawn').toUpperCase(), 256, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const LIGHT_STICKS = [];
for (let i = 0; i < 7; i += 1) {
  LIGHT_STICKS.push({ x: -2.85, z: -6 + i * 2.6 });
  LIGHT_STICKS.push({ x: 2.85, z: -6 + i * 2.6 });
}

function Boat({ vis, birdRef }) {
  const hullGeo = useMemo(() => hullGeometry(), []);
  // Underwater she wears the sinking-hull wrap (delivered Dec 14).
  const hullTex = useWrapTexture(
    vis.phase === 'capsized' ? 'capsized-hull' : vis.phase === 'sinking' || vis.phase === 'drowned' ? 'sinking-hull' : 'boat-hull'
  );
  const nameTex = useMemo(() => nameBoardTexture(), []);
  useEffect(
    () => () => {
      hullGeo.dispose();
      nameTex.dispose();
    },
    [hullGeo, nameTex]
  );
  return (
    <group>
      <mesh geometry={hullGeo}>
        <meshStandardMaterial
          map={hullTex || undefined}
          vertexColors
          roughness={0.7}
          metalness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Transom + name board */}
      <mesh position={[0, 1.4, 11.02]}>
        <boxGeometry args={[5.2, 2.4, 0.15]} />
        <Surf wrapKey="boat-hull" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.0, 11.12]}>
        <planeGeometry args={[4.4, 0.82]} />
        <meshBasicMaterial map={nameTex} />
      </mesh>
      {/* Deck */}
      <mesh position={[0, DECK_Y - 0.06, 0]}>
        <boxGeometry args={[5.7, 0.12, 21.5]} />
        <Surf wrapKey="deck-plating" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[0, DECK_Y - 0.04, 7.5]}>
        <boxGeometry args={[5.5, 0.1, 6.5]} />
        <Surf wrapKey="stern-deck" roughness={0.6} />
      </mesh>
      {/* Bulwarks */}
      {[-1, 1].map((sideSign) => (
        <group key={sideSign}>
          <mesh position={[sideSign * 2.95, DECK_Y + 0.45, 2]}>
            <boxGeometry args={[0.14, 0.95, 17]} />
            <Surf wrapKey="boat-hull" roughness={0.7} />
          </mesh>
          <mesh position={[sideSign * 2.2, DECK_Y + 0.6, -8.2]} rotation={[0, sideSign * -0.42, 0]}>
            <boxGeometry args={[0.14, 1.05, 5.4]} />
            <Surf wrapKey="boat-hull" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* Wheelhouse toward the bow (western rig) */}
      <group position={[0, DECK_Y, -6.4]}>
        <mesh position={[0, 1.35, 0]}>
          <boxGeometry args={[4.6, 2.7, 3.8]} />
          <Surf wrapKey="wheelhouse-exterior" roughness={0.65} />
        </mesh>
        <mesh position={[0, 2.82, 0]}>
          <boxGeometry args={[5.0, 0.24, 4.2]} />
          <Surf wrapKey="wheelhouse-exterior" roughness={0.8} />
        </mesh>
        {/* Windows — glass you can see the captain through */}
        {[-1.45, 0, 1.45].map((x) => (
          <mesh key={x} position={[x, 1.95, -1.92]}>
            <planeGeometry args={[1.25, 1.05]} />
            <meshStandardMaterial color="#16242e" roughness={0.15} metalness={0.4} transparent opacity={0.62} />
          </mesh>
        ))}
        {[-1, 1].map((sideSign) => (
          <mesh key={sideSign} position={[sideSign * 2.32, 1.95, -0.6]} rotation={[0, sideSign * Math.PI / 2, 0]}>
            <planeGeometry args={[2.2, 1.0]} />
            <meshStandardMaterial color="#16242e" roughness={0.15} metalness={0.4} transparent opacity={0.62} />
          </mesh>
        ))}
        {/* Boarded windows once the glass starts going */}
        {vis.boarded &&
          [0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 1.6 + i * 0.38, -2.0]} rotation={[0, 0, i % 2 ? 0.05 : -0.04]}>
              <boxGeometry args={[4.5, 0.3, 0.06]} />
              <Surf wrapKey="wheelhouse-windows" roughness={0.9} />
            </mesh>
          ))}
        {/* Aft door + interior warmth */}
        <mesh position={[-1.2, 1.1, 1.92]}>
          <planeGeometry args={[0.95, 2.1]} />
          <Surf wrapKey="wheelhouse-interior" roughness={0.8} emissive="#8a5a20" emissiveIntensity={0.35} />
        </mesh>
        {/* Life raft canister on the roof */}
        <mesh position={[1.3, 3.25, 0.4]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.42, 1.5, 12]} />
          <Surf wrapKey="life-raft-floats" roughness={0.7} />
        </mesh>
        {/* Radar bar */}
        <mesh position={[-1.2, 3.35, -0.6]}>
          <boxGeometry args={[1.7, 0.1, 0.28]} />
          <Surf wrapKey="mast-rigging" roughness={0.6} />
        </mesh>
      </group>
      {/* Mast, crosstree, antennas, deck lights */}
      <group position={[0, DECK_Y, -3.6]}>
        <mesh position={[0, 4.6, 0]}>
          <cylinderGeometry args={[0.11, 0.17, 9.2, 10]} />
          <Surf wrapKey="mast-rigging" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 7.6, 0]}>
          <boxGeometry args={[3.4, 0.12, 0.12]} />
          <Surf wrapKey="mast-rigging" roughness={0.6} />
        </mesh>
        {!vis.antennaGone && (
          <mesh position={[1.55, 8.9, 0]} rotation={[0, 0, 0.08]}>
            <cylinderGeometry args={[0.02, 0.035, 3.2, 6]} />
            <Surf wrapKey="mast-rigging" roughness={0.5} />
          </mesh>
        )}
        <mesh position={[-1.55, 8.6, 0]} rotation={[0, 0, -0.06]}>
          <cylinderGeometry args={[0.02, 0.035, 2.6, 6]} />
          <Surf wrapKey="mast-rigging" roughness={0.5} />
        </mesh>
        {/* Deck lights — glow floor, never fully dark */}
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, 7.35, 0]}>
            <sphereGeometry args={[0.17, 12, 10]} />
            <meshStandardMaterial color="#ffd9a0" emissive="#ffb85c" emissiveIntensity={1.6} />
          </mesh>
        ))}
        <pointLight position={[0, 7.2, 0.5]} intensity={26} distance={30} color="#ffc98a" />
        {/* Boat spotlight (Merlin, Dec 14): a real beam cutting the
            storm ahead of the bow, visible cone, no shadows. */}
        <spotLight
          position={[0, 7.4, -0.4]}
          angle={0.32}
          penumbra={0.55}
          intensity={900}
          distance={95}
          color="#ffe9c4"
        >
          <object3D attach="target" position={[0, -2, -46]} />
        </spotLight>
        {/* Cone flipped (Merlin, Dec 14): skinniest part at the
            FRONT of the ship, widening forward into the storm.
            Cone apex is +Y; rotation.x = +PI/2 points the apex
            aft toward the bow, base forward. Centre sits half a
            cone-length ahead of the bow. */}
        <mesh position={[0, 4.6, -29]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
          <coneGeometry args={[7.5, 42, 20, 1, true]} />
          <meshBasicMaterial color="#ffe9c4" transparent opacity={0.055} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
        <mesh position={[0, 7.4, -0.4]}>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color="#fff3d0" emissive="#ffe9c4" emissiveIntensity={2.2} />
        </mesh>
      </group>
      {/* Outriggers + stabiliser birds in the water */}
      {[-1, 1].map((sideSign) => (
        <group key={sideSign}>
          <mesh position={[sideSign * 4.6, DECK_Y + 2.4, -2.2]} rotation={[0.5, 0, sideSign * 1.12]}>
            <cylinderGeometry args={[0.05, 0.08, 9.5, 8]} />
            <Surf wrapKey="outriggers-birds" roughness={0.6} />
          </mesh>
          <group
            ref={sideSign > 0 ? birdRef : undefined}
            position={[sideSign * 8.6, 0, 0.6]}
          >
            <mesh position={[0, 2.6, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 5.2, 5]} />
              <Surf wrapKey="mast-rigging" roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.32, 1.5, 10]} />
              <Surf wrapKey="outriggers-birds" roughness={0.55} metalness={0.35} />
            </mesh>
          </group>
        </group>
      ))}
      {/* Working deck: hold hatch, bait table, line drum, gear */}
      <mesh position={[0, DECK_Y + 0.28, 0.6]}>
        <boxGeometry args={[3.4, 0.55, 4.2]} />
        <Surf wrapKey="hold-interior" roughness={0.7} />
      </mesh>
      <mesh position={[-1.7, DECK_Y + 0.55, 4.2]}>
        <boxGeometry args={[1.7, 1.1, 2.6]} />
        <Surf wrapKey="bait-table" roughness={0.85} />
      </mesh>
      <group position={[0.6, DECK_Y + 0.95, 7.6]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.95, 0.95, 2.6, 18]} />
          <Surf wrapKey="line-drum" roughness={0.75} />
        </mesh>
        {[-1.35, 1.35].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[1.25, 1.25, 0.12, 18]} />
            <Surf wrapKey="line-drum" roughness={0.7} metalness={0.25} />
          </mesh>
        ))}
      </group>
      {[
        { x: 2.1, z: 3.4, s: 0.85 },
        { x: 2.25, z: 4.5, s: 0.7 },
        { x: -2.2, z: 8.6, s: 0.9 },
        { x: 1.9, z: 9.6, s: 0.75 },
      ].map((crate, i) => (
        <mesh key={i} position={[crate.x, DECK_Y + crate.s / 2, crate.z]} rotation={[0, i * 0.4, 0]}>
          <boxGeometry args={[crate.s, crate.s, crate.s]} />
          <Surf wrapKey="crates-barrels" roughness={0.9} />
        </mesh>
      ))}
      {[
        { x: -2.3, z: 6.2 },
        { x: -1.6, z: 6.9 },
        { x: 2.35, z: -1.8 },
      ].map((barrel, i) => (
        <mesh key={i} position={[barrel.x, DECK_Y + 0.5, barrel.z]}>
          <cylinderGeometry args={[0.36, 0.36, 1.0, 14]} />
          <Surf wrapKey="crates-barrels" roughness={0.75} metalness={0.2} />
        </mesh>
      ))}
      {/* Buoys + floats piled aft */}
      {[
        { x: -1.9, z: 9.8, c: '#c85a28' },
        { x: -1.1, z: 10.2, c: '#d9b41e' },
        { x: -1.6, z: 9.3, c: '#b83a2e' },
      ].map((buoy, i) => (
        <mesh key={i} position={[buoy.x, DECK_Y + 0.42, buoy.z]}>
          <sphereGeometry args={[0.42, 14, 12]} />
          <meshStandardMaterial color={buoy.c} roughness={0.6} />
        </mesh>
      ))}
      {/* Light sticks along the rail — glow floor brightness */}
      {LIGHT_STICKS.map((stick, i) => (
        <mesh key={i} position={[stick.x, DECK_Y + 0.98, stick.z]}>
          <cylinderGeometry args={[0.035, 0.035, 0.34, 6]} />
          <meshStandardMaterial color="#b8e986" emissive="#7ac74f" emissiveIntensity={1.1} />
        </mesh>
      ))}
    </group>
  );
}

// --- crew -------------------------------------------------------------
const CREW_COLOURS = ['#d96a1e', '#d9b41e', '#d96a1e', '#c85a28', '#d9b41e', '#d96a1e'];

function stationFor(index, phase) {
  if (phase === 'haul') return [[2.2, 1.5], [2.2, 3.5], [1.4, 5.5], [-1.2, 4.2], [0.4, 7.0], [-2.0, 1.0]][index];
  if (phase === 'set') return [[0, 9.6], [-1.6, 8.4], [1.6, 8.4], [-1.7, 4.6], [0.6, 6.8], [-2.0, 1.0]][index];
  if (phase === 'storm' || phase === 'pre-storm' || phase === 'sinking') {
    return [[1.8, -3.4], [-1.8, -3.4], [2.2, 0.5], [-2.2, 0.5], [1.2, -4.2], [-1.2, -4.2]][index];
  }
  return [[1.6, 2.0], [-1.8, 3.0], [2.0, 6.0], [-1.4, 7.4], [0.8, -1.6], [-2.0, -0.6]][index];
}

function CrewFigure({ colour }) {
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.19, 0.24, 0.9, 10]} />
        <meshStandardMaterial color={colour} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <capsuleGeometry args={[0.27, 0.55, 4, 10]} />
        <Surf wrapKey={colour === '#d9b41e' ? 'oilskins-yellow' : 'oilskins-orange'} roughness={0.8} />
      </mesh>
      {[-1, 1].map((sideSign) => (
        <mesh key={sideSign} position={[sideSign * 0.38, 1.15, 0]} rotation={[0, 0, sideSign * 0.35]}>
          <capsuleGeometry args={[0.09, 0.5, 4, 8]} />
          <meshStandardMaterial color={colour} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 1.78, 0]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <Surf wrapKey="crew" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.9, 0.03]}>
        <coneGeometry args={[0.27, 0.2, 12]} />
        <meshStandardMaterial color={colour} roughness={0.85} />
      </mesh>
    </group>
  );
}

function Crew({ vis, crewRefs }) {
  if (!BOAT_PHASES.includes(vis.phase) || vis.phase === 'capsized') return null; // off the boat / on her roof: nobody on deck
  return (
    <group>
      {/* Captain at the wheel, seen through the glass — hidden in
          first person, where you sit in his seat */}
      {!vis.firstPerson && (
      <group position={[0, DECK_Y + 0.15, -6.9]}>
        <CrewFigure colour="#8a3b2a" />
        <mesh position={[0, 1.25, -0.55]} rotation={[0.5, 0, 0]}>
          <torusGeometry args={[0.42, 0.045, 8, 24]} />
          <Surf wrapKey="wheelhouse-interior" roughness={0.6} />
        </mesh>
      </group>
      )}
      {CREW_COLOURS.map((colour, i) => {
        const [x, z] = stationFor(i, vis.phase);
        return (
          <group
            key={i}
            ref={(el) => {
              crewRefs.current[i] = el;
            }}
            position={[x, DECK_Y, z]}
            rotation={[0, i * 1.1, 0]}
          >
            <CrewFigure colour={colour} />
          </group>
        );
      })}
    </group>
  );
}

// --- swordfish on deck during the haul --------------------------------
function Swordfish({ position, rotationY, flopRef }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={flopRef}>
        <mesh scale={[0.32, 0.4, 1.9]}>
          <sphereGeometry args={[0.55, 16, 12]} />
          <Surf wrapKey="swordfish" roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.02, -1.75]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.045, 1.5, 8]} />
          <Surf wrapKey="swordfish" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.42, 0.35]} rotation={[0.5, 0, 0]}>
          <coneGeometry args={[0.3, 0.75, 4]} />
          <Surf wrapKey="swordfish-monster" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 1.25]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.42, 0.8, 4]} />
          <Surf wrapKey="swordfish-monster" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}

// --- harbour set --------------------------------------------------------
function GabledShed({ position, size, wrapKey, roofColour, emissive, emissiveIntensity = 0 }) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <Surf wrapKey={wrapKey} roughness={0.9} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </mesh>
      <mesh position={[0, h + h * 0.22, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, d / w]}>
        <coneGeometry args={[w * 0.74, h * 0.45, 4]} />
        <meshStandardMaterial color={roofColour} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

function Harbour({ beamRef, padRef }) {
  const houses = [
    { z: -34, c: '#9a7a5e' }, { z: -26, c: '#7d8a94' }, { z: -18, c: '#a88a6a' },
    { z: 16, c: '#8a6a72' }, { z: 24, c: '#6e7d6a' }, { z: 32, c: '#9a8a72' },
  ];
  return (
    <group>
      {/* Dock alongside the boat's port side */}
      <mesh position={[-10.5, 1.55, 0]}>
        <boxGeometry args={[12, 0.5, 74]} />
        <Surf wrapKey="dock-pilings" roughness={0.95} />
      </mesh>
      {[-32, -22, -12, -2, 8, 18, 28].map((z) => (
        <mesh key={z} position={[-4.8, 0.4, z]}>
          <cylinderGeometry args={[0.28, 0.32, 3.4, 8]} />
          <Surf wrapKey="dock-pilings" roughness={0.95} />
        </mesh>
      ))}
      {/* Helipad on the dock (Merlin, Dec 14): town-landing wrap,
          and it LIGHTS UP — glow ring + beacon, brighter as the
          helicopter nears (animated in the scene frame loop). */}
      <group position={[-10.5, 1.82, 20]}>
        {/* Helipad surroundings (round-2 wrap): night ground with
            glowing edge lights around the pad disc. */}
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]}>
          <planeGeometry args={[15, 15]} />
          <Surf wrapKey="helipad-surroundings-night" roughness={0.85} emissive="#7a5218" emissiveIntensity={0.5} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[5.2, 36]} />
          <Surf wrapKey="town-landing" roughness={0.8} />
        </mesh>
        <mesh ref={padRef} rotation-x={-Math.PI / 2} position={[0, 0.06, 0]}>
          <ringGeometry args={[4.55, 5.05, 40]} />
          <meshBasicMaterial color="#ffd97a" transparent opacity={0.55} fog={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]}>
          <ringGeometry args={[1.7, 2.05, 32]} />
          <meshBasicMaterial color="#ffe9a8" transparent opacity={0.7} fog={false} />
        </mesh>
        <pointLight position={[0, 2.2, 0]} intensity={30} distance={34} color="#ffd97a" />
      </group>
      {/* Town shelter — where you wait out the storm ashore */}
      <GabledShed position={[-18, 1.8, 20]} size={[7, 4.2, 8]} wrapKey="town-shelter" roofColour="#3e322a" />
      <mesh position={[-14.45, 3.1, 20]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.4, 1.6]} />
        <meshStandardMaterial color="#ffca7a" emissive="#ff9a3c" emissiveIntensity={1.2} />
      </mesh>
      {/* Harbour water edge foam strip */}
      <mesh rotation-x={-Math.PI / 2} position={[-4.2, 0.06, 0]}>
        <planeGeometry args={[1.6, 74]} />
        <Surf wrapKey="harbour-water" roughness={0.5} transparent opacity={0.75} />
      </mesh>
      {/* Fish plant + bar */}
      <GabledShed position={[-21, 1.8, -9]} size={[11, 6.5, 15]} wrapKey="harbour-dock" roofColour="#4c565e" emissive="#6a4a20" emissiveIntensity={0.22} />
      <GabledShed position={[-19, 1.8, 7]} size={[8, 4.6, 10]} wrapKey="bar-exterior-night" roofColour="#3e322a" emissive="#8a4a16" emissiveIntensity={0.5} />
      {[3.6, 6.4, 9.2].map((z) => (
        <mesh key={z} position={[-14.95, 3.4, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.5, 1.7]} />
          <meshStandardMaterial color="#ffca7a" emissive="#ff9a3c" emissiveIntensity={1.15} />
        </mesh>
      ))}
      <pointLight position={[-13.5, 3.6, 6.4]} intensity={20} distance={22} color="#ffb85c" />
      {/* Memorial: the man at the wheel, plaques at his feet */}
      <group position={[-8.5, 1.8, -16]}>
        <mesh position={[0, 0.8, 0]}>
          <boxGeometry args={[2.6, 1.6, 2.6]} />
          <Surf wrapKey="memorial" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.5, 0]}>
          <capsuleGeometry args={[0.42, 1.1, 4, 10]} />
          <Surf wrapKey="memorial" roughness={0.65} metalness={0.3} />
        </mesh>
        <mesh position={[0, 3.65, 0]}>
          <sphereGeometry args={[0.3, 12, 10]} />
          <Surf wrapKey="memorial" roughness={0.65} metalness={0.3} />
        </mesh>
        <mesh position={[0, 2.9, 0.75]} rotation={[0.35, 0, 0]}>
          <torusGeometry args={[0.72, 0.07, 8, 28]} />
          <Surf wrapKey="memorial" roughness={0.6} metalness={0.35} />
        </mesh>
        {[-0.8, 0, 0.8].map((x) => (
          <mesh key={x} position={[x, 0.55, 1.36]}>
            <planeGeometry args={[0.68, 0.95]} />
            <Surf wrapKey="memorial" roughness={0.55} metalness={0.25} />
          </mesh>
        ))}
      </group>
      {/* Bar interior (Merlin): storm ends only once inside.
          Warm room, bar counter, tables, stove, window on the
          storm — bar-interior wrap, town fish market by the door. */}
      <group position={[-19, 1.8, 7]}>
        <mesh position={[0, 2.3, -4.9]}>
          <boxGeometry args={[7.8, 4.6, 0.15]} />
          <Surf wrapKey="bar-interior" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 2.3, 4.9]}>
          <boxGeometry args={[7.8, 4.6, 0.15]} />
          <Surf wrapKey="bar-interior" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-3.9, 2.3, 0]}>
          <boxGeometry args={[0.15, 4.6, 9.8]} />
          <Surf wrapKey="bar-interior" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-2.2, 1.05, 0]}>
          <boxGeometry args={[1.1, 2.1, 7.5]} />
          <Surf wrapKey="town-fish-market" roughness={0.8} emissive="#6a4a20" emissiveIntensity={0.28} />
        </mesh>
        {[-2.6, 0, 2.6].map((z) => (
          <group key={z} position={[1.6, 0, z]}>
            <mesh position={[0, 0.75, 0]}>
              <cylinderGeometry args={[0.75, 0.75, 0.09, 16]} />
              <Surf wrapKey="bar-interior" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.38, 0]}>
              <cylinderGeometry args={[0.09, 0.13, 0.76, 8]} />
              <Surf wrapKey="mast-rigging" roughness={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[2.8, 1.0, -3.6]}>
          <cylinderGeometry args={[0.55, 0.62, 2.0, 12]} />
          <meshStandardMaterial color="#2c2f33" roughness={0.6} metalness={0.4} emissive="#7a3408" emissiveIntensity={0.55} />
        </mesh>
        <pointLight position={[0, 3.4, 0]} intensity={22} distance={20} color="#ffb85c" />
      </group>
      {/* Town glow at night (Merlin): dock lanterns, bar neon,
          lit windows — emissive placeholders until town wraps land.
          Glow law: floor brightness always, nothing fully dark. */}
      {[-28, -18, -8, 2, 12, 22, 30].map((z) => (
        <group key={z} position={[-5.6, 1.8, z]}>
          <mesh position={[0, 1.7, 0]}>
            <cylinderGeometry args={[0.06, 0.08, 3.4, 8]} />
            <Surf wrapKey="dock-lanterns" roughness={0.7} emissive="#8a5a20" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 3.55, 0]}>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshStandardMaterial color="#ffd9a0" emissive="#ffb85c" emissiveIntensity={2.4} />
          </mesh>
        </group>
      ))}
      <pointLight position={[-8, 6, 4]} intensity={34} distance={46} color="#ffb85c" />
      {/* Bar neon sign (no words — glowing shape only) */}
      <mesh position={[-14.9, 6.2, 7]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.15, 0.09, 10, 36]} />
        <meshStandardMaterial color="#ff9a5c" emissive="#ff6a2a" emissiveIntensity={2.6} />
      </mesh>
      <mesh position={[-14.9, 6.2, 7]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.62, 0.06, 10, 30]} />
        <meshStandardMaterial color="#7ad9c7" emissive="#2ab8a0" emissiveIntensity={2.2} />
      </mesh>
      <pointLight position={[-13.8, 6.2, 7]} intensity={18} distance={24} color="#ff8a4a" />
      {/* Helipad surroundings glow ring */}
      <mesh rotation-x={-Math.PI / 2} position={[-10.5, 1.86, 20]}>
        <ringGeometry args={[5.6, 6.4, 40]} />
        <meshBasicMaterial color="#ffd97a" transparent opacity={0.4} fog={false} />
      </mesh>
      {/* Houses row */}
      {houses.map((house, i) => (
        <group key={i} position={[-27, 1.8, house.z]}>
          <mesh position={[0, 2.2, 0]}>
            <boxGeometry args={[6, 4.4, 6.5]} />
            <Surf wrapKey="town-buildings-night" roughness={0.92} emissive="#8a5a20" emissiveIntensity={0.38} />
          </mesh>
          <mesh position={[0, 5.5, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[4.6, 2.4, 4]} />
            <meshStandardMaterial color="#463c34" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[3.02, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.1, 1.3]} />
            <meshStandardMaterial color="#ffca7a" emissive="#ff9a3c" emissiveIntensity={1.9} />
          </mesh>
        </group>
      ))}
      {/* Lighthouse with rotating beam */}
      <group position={[-38, 0, -64]}>
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[1.7, 2.4, 10, 14]} />
          <Surf wrapKey="lighthouse" roughness={0.85} />
        </mesh>
        <mesh position={[0, 7.4, 0]}>
          <cylinderGeometry args={[1.86, 2.02, 2.2, 14]} />
          <meshStandardMaterial color="#b83a2e" roughness={0.85} />
        </mesh>
        <mesh position={[0, 10.6, 0]}>
          <cylinderGeometry args={[1.15, 1.15, 1.5, 12]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffd97a" emissiveIntensity={1.8} />
        </mesh>
        <mesh position={[0, 11.8, 0]}>
          <coneGeometry args={[1.5, 1.3, 12]} />
          <meshStandardMaterial color="#33302c" roughness={0.9} />
        </mesh>
        <group ref={beamRef} position={[0, 10.6, 0]}>
          <mesh position={[16, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[3.4, 32, 14, 1, true]} />
            <meshBasicMaterial color="#ffe9a8" transparent opacity={0.13} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
          </mesh>
        </group>
      </group>
      {/* Crates and gear on the dock */}
      {[
        { x: -7, z: -6 }, { x: -7.6, z: 2 }, { x: -6.8, z: 12 }, { x: -8, z: -22 },
      ].map((crate, i) => (
        <mesh key={i} position={[crate.x, 2.35, crate.z]} rotation={[0, i * 0.5, 0]}>
          <boxGeometry args={[1.1, 1.1, 1.1]} />
          <Surf wrapKey="crates-barrels" roughness={0.92} />
        </mesh>
      ))}
      {/* Sister boat moored across the harbour */}
      <group position={[17, 0, 13]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.9, 0]}>
          <boxGeometry args={[4.6, 2.2, 17]} />
          <Surf wrapKey="sister-boat" roughness={0.75} />
        </mesh>
        <mesh position={[0, 3.1, -4.6]}>
          <boxGeometry args={[3.8, 2.3, 3.2]} />
          <Surf wrapKey="wheelhouse-exterior" roughness={0.75} />
        </mesh>
        <mesh position={[0, 6.4, -2.2]}>
          <cylinderGeometry args={[0.09, 0.14, 7.6, 8]} />
          <Surf wrapKey="mast-rigging" roughness={0.65} />
        </mesh>
        <mesh position={[0, 4.6, -4.6]}>
          <sphereGeometry args={[0.16, 10, 8]} />
          <meshStandardMaterial color="#ffd9a0" emissive="#ffb85c" emissiveIntensity={1.4} />
        </mesh>
      </group>
    </group>
  );
}

// --- grounds buoys, Sable Island, rogue wall, spray, rain -------------
const BUOYS = [
  { x: -55, z: -40 }, { x: 60, z: -70 }, { x: -80, z: 30 }, { x: 75, z: 45 },
  { x: -40, z: -95 }, { x: 35, z: 90 }, { x: -105, z: -60 }, { x: 110, z: -25 },
  { x: 0, z: -125 }, { x: -65, z: 85 },
];

function Grounds({ buoyRefs }) {
  return (
    <group>
      {BUOYS.map((buoy, i) => (
        <group
          key={i}
          ref={(el) => {
            buoyRefs.current[i] = el;
          }}
          position={[buoy.x, 0, buoy.z]}
        >
          <mesh>
            <sphereGeometry args={[0.85, 12, 10]} />
            <Surf wrapKey="life-raft-floats" roughness={0.65} />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.8, 6]} />
            <Surf wrapKey="mast-rigging" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.55, 0]}>
            <sphereGeometry args={[0.17, 10, 8]} />
            <meshStandardMaterial color="#b8e986" emissive="#7ac74f" emissiveIntensity={1.5} />
          </mesh>
        </group>
      ))}
      {/* Sable Island — a low crescent sandbar, far off, never a wall */}
      <mesh position={[-240, -1.5, -190]} scale={[1, 0.16, 0.32]} rotation={[0, 0.7, 0]}>
        <sphereGeometry args={[85, 24, 14]} />
        <meshStandardMaterial color="#a08a68" roughness={1} />
      </mesh>
    </group>
  );
}

function RogueWall({ rogueRef }) {
  return (
    <group ref={rogueRef} position={[0, -34, -130]}>
      <mesh rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[95, 95, 36, 28, 1, true, -0.62, 1.24]} />
        <Surf wrapKey="rogue-face" roughness={0.42} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 17.6, 0]} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[95.4, 95.4, 1.6, 28, 1, true, -0.62, 1.24]} />
        <Surf wrapKey="foam-overlay" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function makePoints(count, spread, height) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spread;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geo;
}


// --- coast guard helicopter (procedural; wraps drop in by name) -----
function Helicopter({ heliRef, rotorRef, searchRef, vis }) {
  return (
    <group ref={heliRef} position={[0, 12, 0]}>
      <mesh scale={[1, 1, 1.5]}>
        <capsuleGeometry args={[1.15, 2.4, 6, 14]} />
        <Surf wrapKey="heli-exterior" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.25, -2.35]}>
        <sphereGeometry args={[1.02, 18, 14]} />
        <meshStandardMaterial color="#16242e" roughness={0.12} metalness={0.45} transparent opacity={0.72} />
      </mesh>
      <mesh position={[0, 0.35, 4.6]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.34, 0.14, 4.6, 10]} />
        <Surf wrapKey="heli-exterior" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.95, 6.8]}>
        <boxGeometry args={[0.1, 1.5, 0.8]} />
        <Surf wrapKey="heli-exterior" roughness={0.5} />
      </mesh>
      <mesh position={[0, -1.35, -0.4]}>
        <boxGeometry args={[2.3, 0.16, 3.4]} />
        <Surf wrapKey="heli-interior" roughness={0.7} />
      </mesh>
      {[-1, 1].map((sideSign) => (
        <mesh key={sideSign} position={[sideSign * 1.05, -1.72, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 4.2, 8]} />
          <Surf wrapKey="heli-rotor" roughness={0.45} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.32, -0.2]}>
        <cylinderGeometry args={[0.16, 0.22, 0.55, 10]} />
        <Surf wrapKey="heli-rotor" roughness={0.4} metalness={0.45} />
      </mesh>
      <group ref={rotorRef} position={[0, 1.62, -0.2]}>
        {[0, Math.PI / 2].map((a) => (
          <mesh key={a} rotation={[0, a, 0]}>
            <boxGeometry args={[13.5, 0.05, 0.42]} />
            <Surf wrapKey="heli-rotor" roughness={0.4} metalness={0.35} />
          </mesh>
        ))}
      </group>
      <mesh position={[0.9, -0.5, 1.6]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial color="#ffe9a8" emissive="#ffd97a" emissiveIntensity={1.7} />
      </mesh>
      <pointLight position={[0, 0.5, -2]} intensity={18} distance={34} color="#ffd9a0" />
      {/* Rescue crew at the door (coast-guard-crew wrap) */}
      <group position={[1.18, -0.55, 0.7]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <capsuleGeometry args={[0.27, 0.62, 4, 10]} />
          <Surf wrapKey="coast-guard-crew" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <sphereGeometry args={[0.17, 12, 10]} />
          <Surf wrapKey="coast-guard-crew" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.92, 0.02]}>
          <coneGeometry args={[0.27, 0.2, 12]} />
          <meshStandardMaterial color="#c85a28" roughness={0.85} />
        </mesh>
      </group>
      {/* Searchlight (Merlin, Dec 14): real beam + visible cone,
          sweeping the sea, lighting the pad on approach. */}
      <group ref={searchRef} position={[0, -1.25, -1.9]}>
        <spotLight angle={0.3} penumbra={0.5} intensity={1400} distance={110} color="#fff3d0">
          <object3D attach="target" position={[0, -30, -14]} />
        </spotLight>
        <mesh position={[0, -15, -7]} rotation={[0.42, 0, 0]}>
          <coneGeometry args={[8.5, 33, 20, 1, true]} />
          <meshBasicMaterial color="#fff3d0" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color="#fff3d0" emissive="#ffe9c4" emissiveIntensity={2.4} />
        </mesh>
      </group>
    </group>
  );
}

// --- the swimmer, camera stays with them ----------------------------
function Swimmer({ swimRef }) {
  return (
    <group ref={swimRef} position={[0, 0, -3]}>
      <mesh position={[0, 0.12, 0]} rotation={[0.9, 0, 0]}>
        <capsuleGeometry args={[0.3, 0.85, 5, 12]} />
        <Surf wrapKey="swimmer" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.62, -0.42]}>
        <sphereGeometry args={[0.2, 14, 12]} />
        <Surf wrapKey="crew" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.76, -0.4]}>
        <coneGeometry args={[0.31, 0.24, 12]} />
        <meshStandardMaterial color="#d96a1e" roughness={0.85} />
      </mesh>
      {[-1, 1].map((sideSign) => (
        <mesh key={sideSign} position={[sideSign * 0.62, 0.28, -0.15]} rotation={[0, 0, sideSign * 1.15]}>
          <capsuleGeometry args={[0.1, 0.62, 4, 8]} />
          <Surf wrapKey="oilskins-orange" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0.55, 0.05, 0.55]}>
        <torusGeometry args={[0.42, 0.13, 10, 22]} />
        <Surf wrapKey="life-raft-floats" roughness={0.65} />
      </mesh>
    </group>
  );
}

function SprayAndRain({ gameRef }) {
  const sprayRef = useRef(null);
  const rainRef = useRef(null);
  // Rain wears our water/rain wrap: catalog 'rain-drops'
  // (/textures/rain/rain.jpg) via the shared 'drop' particle
  // sprite (standing rule Dec 2), mirrored edges, light animates.
  const rainTex = useMemo(() => {
    try {
      const tex = getParticleTexture('drop');
      if (tex) {
        tex.wrapS = THREE.MirroredRepeatWrapping;
        tex.wrapT = THREE.MirroredRepeatWrapping;
      }
      return tex;
    } catch {
      return null;
    }
  }, []);
  const sprayGeo = useMemo(() => makePoints(420, 7, 5), []);
  const rainGeo = useMemo(() => makePoints(900, 70, 34), []);
  useEffect(
    () => () => {
      sprayGeo.dispose();
      rainGeo.dispose();
    },
    [sprayGeo, rainGeo]
  );
  useFrame((state, dt) => {
    const game = gameRef.current;
    if (!game) return;
    const intensity = game.stormIntensity || 0;
    const step = Math.min(dt || 0, 0.05);
    if (sprayRef.current) {
      sprayRef.current.visible = intensity > 0.3 && BOAT_PHASES.includes(game.phase);
      sprayRef.current.material.opacity = Math.min(0.85, intensity);
      const pos = sprayGeo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        let y = pos.getY(i) + step * (4 + intensity * 7);
        let z = pos.getZ(i) + step * 9;
        if (y > 6.5 || z > 5) {
          y = 0.4;
          z = -5 - Math.random() * 3;
          pos.setX(i, (Math.random() - 0.5) * 6);
        }
        pos.setY(i, y);
        pos.setZ(i, z);
      }
      pos.needsUpdate = true;
    }
    if (rainRef.current) {
      rainRef.current.visible = intensity > 0.35;
      // Light animates on the rain wrap.
      rainRef.current.material.opacity = Math.min(0.85, intensity * 0.9)
        * (0.85 + Math.sin(state.clock.elapsedTime * 2.7) * 0.15);
      const pos = rainGeo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        let y = pos.getY(i) - step * 26;
        if (y < 0) y = 34;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  });
  return (
    <>
      {/* Bow spray, blowing aft over the deck */}
      <points ref={sprayRef} geometry={sprayGeo} position={[0, 1.2, -8.5]}>
        <pointsMaterial color="#e6efec" size={0.17} transparent opacity={0} depthWrite={false} />
      </points>
      <points ref={rainRef} geometry={rainGeo} position={[0, 0, 0]}>
        <pointsMaterial
          map={rainTex || undefined}
          color="#d7e6e2"
          size={0.34}
          transparent
          opacity={0}
          depthWrite={false}
          alphaTest={0.02}
        />
      </points>
    </>
  );
}

function SkyDome({ skyRef, skyKey }) {
  const tex = useWrapTexture(skyKey);
  return (
    <mesh ref={skyRef}>
      <sphereGeometry args={[900, 28, 18]} />
      <meshBasicMaterial
        map={tex || undefined}
        color="#d9a86a"
        side={THREE.BackSide}
        fog={false}
      />
    </mesh>
  );
}

// --- lightning (Merlin, Dec 14) ---------------------------------------
// Flash + jagged bolt, scaling with storm intensity. Brief double
// flash, seconds between strikes — never a strobe. Ambient floor
// holds: lightning only ever adds light.
function Lightning({ gameRef }) {
  const boltRefs = useRef([]);
  const splashRefs = useRef([]);
  const flashRef = useRef(null);
  const strikeLightRef = useRef(null);
  const stateRef = useRef({ nextAt: 2, flashUntil: 0, secondAt: 0, strikePos: [80, 0, -120] });
  const geometries = useMemo(() => [0, 1, 2].map(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3));
    return geo;
  }), []);
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);

  function regenBolt(geo) {
    // Jagged bolt from cloud to OCEAN surface, forks included.
    const pos = geo.attributes.position;
    let x = 0;
    let y = 130;
    let i = 0;
    let px = 0;
    let py = y;
    while (y > 4 && i < 40) {
      y -= 8 + Math.random() * 8;
      x += (Math.random() - 0.5) * 15;
      pos.setXYZ(i, px, py, 0); i += 1;
      pos.setXYZ(i, x, Math.max(0, y), 0); i += 1;
      if (i % 6 === 0 && i < 58) {
        pos.setXYZ(i, x, Math.max(0, y), 0); i += 1;
        pos.setXYZ(i, x + (Math.random() - 0.5) * 34, Math.max(0, y - 20), 0); i += 1;
      }
      px = x; py = Math.max(0, y);
    }
    pos.setXYZ(i, px, py, 0); i += 1;
    pos.setXYZ(i, px, 0, 0); i += 1;
    geo.setDrawRange(0, i);
    pos.needsUpdate = true;
  }

  useFrame((state) => {
    const game = gameRef.current;
    if (!game || !flashRef.current) return;
    const t = state.clock.elapsedTime;
    const intensity = game.stormIntensity || 0;
    // Aggressive (Merlin): strikes hit the ocean close around her,
    // several bolts, faster as the storm builds. Floor interval
    // keeps it a storm, never a strobe.
    const active = intensity > 0.35
      && ['pre-storm', 'storm', 'lull', 'capsized', 'swim', 'heli'].includes(game.phase);
    const s = stateRef.current;
    if (active && t >= s.nextAt) {
      const bolts = intensity > 0.75 ? 3 : intensity > 0.55 ? 2 : 1;
      for (let b = 0; b < 3; b += 1) {
        const el = boltRefs.current[b];
        const splash = splashRefs.current[b];
        if (!el) continue;
        if (b < bolts) {
          const bearing = Math.random() * Math.PI * 2;
          const dist = 55 + Math.random() * 190;
          const bx = Math.sin(bearing) * dist;
          const bz = Math.cos(bearing) * dist;
          el.position.set(bx, 0, bz);
          el.rotation.y = bearing;
          regenBolt(geometries[b]);
          if (splash) splash.position.set(bx, 0.6, bz);
          if (b === 0) s.strikePos = [bx, 6, bz];
        }
      }
      s.bolts = bolts;
      s.flashUntil = t + 0.16;
      s.secondAt = t + 0.27;
      s.nextAt = t + Math.max(1.8, 8.5 - intensity * 6.5) * (0.55 + Math.random() * 0.9);
    }
    const flashing = active && (t < s.flashUntil || (t >= s.secondAt && t < s.secondAt + 0.11));
    for (let b = 0; b < 3; b += 1) {
      if (boltRefs.current[b]) boltRefs.current[b].visible = flashing && b < (s.bolts || 1);
      if (splashRefs.current[b]) splashRefs.current[b].visible = flashing && b < (s.bolts || 1);
    }
    flashRef.current.intensity = flashing ? 3.4 * intensity : 0;
    if (strikeLightRef.current) {
      strikeLightRef.current.intensity = flashing ? 2600 * intensity : 0;
      strikeLightRef.current.position.set(s.strikePos[0], s.strikePos[1], s.strikePos[2]);
    }
  });
  return (
    <>
      {[0, 1, 2].map((b) => (
        <group key={b}>
          <lineSegments
            ref={(el) => { boltRefs.current[b] = el; }}
            geometry={geometries[b]}
            visible={false}
          >
            <lineBasicMaterial color="#eaf2ff" transparent opacity={1} fog={false} />
          </lineSegments>
          {/* Ocean strike splash: glowing impact disc + spray cone */}
          <group ref={(el) => { splashRefs.current[b] = el; }} visible={false}>
            <mesh rotation-x={-Math.PI / 2}>
              <circleGeometry args={[7, 24]} />
              <meshBasicMaterial color="#cfe6ff" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
            </mesh>
            <mesh position={[0, 4.5, 0]}>
              <coneGeometry args={[3.2, 9, 14, 1, true]} />
              <meshBasicMaterial color="#e6f2ff" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
            </mesh>
          </group>
        </group>
      ))}
      <ambientLight ref={flashRef} intensity={0} color="#cfe0ff" />
      <pointLight ref={strikeLightRef} intensity={0} distance={340} color="#d8e8ff" />
    </>
  );
}

// --- cockpits (Merlin, Dec 14): 1st person IS the cockpit -----------
// Realistic seated eye-point: instrument dash with lit gauges,
// windshield frame and pillars, seats, controls. Exterior geometry
// is hidden in first person so nothing clips through the view;
// the rotor reads only as a blur above the frame edge.
function GaugeRow({ y, z, count = 6, spread = 0.42 }) {
  return (
    <group position={[0, y, z]}>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[(i - (count - 1) / 2) * spread, 0, 0]}>
          <mesh rotation={[Math.PI / 2 - 0.35, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.04, 20]} />
            <meshStandardMaterial color="#10161c" roughness={0.4} emissive="#7ac7d9" emissiveIntensity={0.55} />
          </mesh>
          <mesh position={[0, 0.02, 0.035]} rotation={[0, 0, i * 0.9 - 1.2]}>
            <boxGeometry args={[0.02, 0.1, 0.012]} />
            <meshBasicMaterial color="#ffd97a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ShipCockpit({ vis }) {
  if (!vis.firstPerson || !BOAT_PHASES.includes(vis.phase) || vis.phase === 'capsized') return null;
  return (
    <group position={[0, DECK_Y, -6.4]}>
      {/* Dash with gauges + radar screen, below the windows */}
      <mesh position={[0, 1.3, -1.62]} rotation={[0.32, 0, 0]}>
        <boxGeometry args={[4.3, 1.1, 0.32]} />
        <Surf wrapKey="ship-cockpit" roughness={0.6} emissive="#5a3a14" emissiveIntensity={0.4} />
      </mesh>
      <GaugeRow y={1.62} z={-1.72} count={6} spread={0.5} />
      <mesh position={[1.55, 1.55, -1.74]} rotation={[-0.32, 0, 0]}>
        <planeGeometry args={[0.85, 0.62]} />
        <meshStandardMaterial color="#0d2a1a" emissive="#2ab86a" emissiveIntensity={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.72, -1.15]}>
        <boxGeometry args={[4.3, 0.5, 1.15]} />
        <Surf wrapKey="wheelhouse-interior" roughness={0.7} />
      </mesh>
      {/* Wheel + throttle lever at the helm */}
      <mesh position={[0, 1.5, -1.02]} rotation={[0.42, 0, 0]}>
        <torusGeometry args={[0.46, 0.05, 8, 28]} />
        <Surf wrapKey="ship-cockpit" roughness={0.55} />
      </mesh>
      {[0, Math.PI / 2].map((a) => (
        <mesh key={a} position={[0, 1.5, -1.02]} rotation={[0.42, 0, a]}>
          <boxGeometry args={[0.9, 0.045, 0.045]} />
          <Surf wrapKey="mast-rigging" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.85, 1.05, -1.05]} rotation={[-0.5, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.04, 0.55, 8]} />
        <meshStandardMaterial color="#8a2a1e" roughness={0.5} />
      </mesh>
      {/* Windshield frame + pillars + overhead */}
      {[-2.15, -0.72, 0.72, 2.15].map((x) => (
        <mesh key={x} position={[x, 2.45, -1.9]}>
          <boxGeometry args={[0.16, 1.7, 0.12]} />
          <Surf wrapKey="wheelhouse-windows" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 3.28, -1.55]}>
        <boxGeometry args={[4.6, 0.3, 1.9]} />
        <Surf wrapKey="wheelhouse-interior" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.72, -1.92]}>
        <boxGeometry args={[4.5, 0.14, 0.1]} />
        <Surf wrapKey="wheelhouse-windows" roughness={0.6} />
      </mesh>
      {/* Captain's chair behind the eye-point */}
      <mesh position={[0, 0.55, 0.75]}>
        <boxGeometry args={[0.85, 0.18, 0.8]} />
        <Surf wrapKey="wheelhouse-interior" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.15, 1.12]}>
        <boxGeometry args={[0.85, 1.1, 0.16]} />
        <Surf wrapKey="wheelhouse-interior" roughness={0.85} />
      </mesh>
      <pointLight position={[0, 2.5, -0.3]} intensity={7} distance={9} color="#ffc98a" />
    </group>
  );
}

function HeliCockpit({ vis, heliYRef }) {
  if (!vis.firstPerson || vis.phase !== 'heli') return null;
  return (
    <group ref={heliYRef}>
      {/* Instrument panel with lit gauges, below the windshield */}
      <mesh position={[0, -0.62, -2.55]} rotation={[0.38, 0, 0]}>
        <boxGeometry args={[2.6, 1.05, 0.28]} />
        <Surf wrapKey="heli-cockpit" roughness={0.55} emissive="#3a2c10" emissiveIntensity={0.45} />
      </mesh>
      <GaugeRow y={-0.38} z={-2.62} count={6} spread={0.38} />
      <mesh position={[0, -0.95, -2.45]} rotation={[-0.38, 0, 0]}>
        <planeGeometry args={[0.7, 0.42]} />
        <meshStandardMaterial color="#0d2436" emissive="#2a8ab8" emissiveIntensity={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, -1.18, -1.95]}>
        <boxGeometry args={[2.6, 0.32, 1.25]} />
        <Surf wrapKey="heli-interior" roughness={0.7} />
      </mesh>
      {/* Cyclic between the knees, collective at the left hand */}
      <mesh position={[0.28, -0.95, -1.5]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.045, 0.9, 8]} />
        <Surf wrapKey="heli-rotor" roughness={0.5} />
      </mesh>
      <mesh position={[0.28, -0.58, -1.68]}>
        <boxGeometry args={[0.16, 0.09, 0.24]} />
        <meshStandardMaterial color="#1c2126" roughness={0.6} />
      </mesh>
      <mesh position={[-0.95, -0.95, -1.35]} rotation={[1.15, 0, 0.25]}>
        <cylinderGeometry args={[0.035, 0.045, 1.0, 8]} />
        <Surf wrapKey="heli-rotor" roughness={0.5} />
      </mesh>
      {/* Windshield frame, pillars, overhead panel, door frames */}
      {[-1.38, 1.38].map((x) => (
        <mesh key={x} position={[x, 0.62, -2.5]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[0.13, 2.0, 0.1]} />
          <Surf wrapKey="heli-cockpit" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.78, -2.35]}>
        <boxGeometry args={[2.7, 0.2, 0.9]} />
        <Surf wrapKey="heli-interior" roughness={0.75} />
      </mesh>
      <mesh position={[0, -0.08, -2.58]}>
        <boxGeometry args={[2.65, 0.13, 0.1]} />
        <Surf wrapKey="heli-cockpit" roughness={0.6} />
      </mesh>
      {[-1.42, 1.42].map((x) => (
        <mesh key={x} position={[x, 0.1, -0.9]}>
          <boxGeometry args={[0.12, 2.6, 0.14]} />
          <Surf wrapKey="heli-cockpit" roughness={0.65} />
        </mesh>
      ))}
      {/* Seats either side, below/behind the eye-point */}
      {[-0.72, 0.72].map((x) => (
        <group key={x} position={[x, -1.35, -0.35]}>
          <mesh>
            <boxGeometry args={[0.95, 0.2, 0.95]} />
            <Surf wrapKey="heli-interior" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.62, 0.52]}>
            <boxGeometry args={[0.95, 1.25, 0.16]} />
            <Surf wrapKey="heli-interior" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Rotor blur disc above the frame edge only */}
      <mesh position={[0, 1.95, -0.4]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[2.6, 6.4, 36]} />
        <meshBasicMaterial color="#cfd8d4" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </mesh>
      <pointLight position={[0, 0.5, -1]} intensity={5} distance={8} color="#ffd9a0" />
    </group>
  );
}

// --- route markers: lighthouses, fish regions, other users ---------
// World positions are placed relative to the boat/heli in the boat
// frame (bow -Z, starboard +X) with distance compressed so the
// route home reads through storm fog. Bearing is always true:
// right on the compass is right on screen.
function relativeDisplay(game, wx, wz) {
  const dx = wx - game.pos.x;
  const dz = wz - game.pos.z;
  const h = ((game.heading || 0) * Math.PI) / 180;
  const forward = dx * Math.sin(h) + dz * -Math.cos(h);
  const right = dx * Math.cos(h) + dz * Math.sin(h);
  const dist = Math.hypot(dx, dz);
  const shown = 26 + 130 * (1 - Math.exp(-dist / 520));
  const k = dist > 0.001 ? shown / dist : 0;
  return { x: right * k, z: -forward * k, dist };
}

function RouteMarkers({ gameRef, peersRef, markerRefs }) {
  return (
    <group>
      {LIGHTHOUSES.map((lh, i) => (
        <group
          key={lh.id}
          ref={(el) => { markerRefs.current[`lh-${i}`] = el; }}
        >
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[1.6, 2.3, 10, 14]} />
            <Surf wrapKey="lighthouse-rock" roughness={0.85} />
          </mesh>
          <mesh position={[0, 7.4, 0]}>
            <cylinderGeometry args={[1.78, 1.94, 2.2, 14]} />
            <meshStandardMaterial color="#b83a2e" roughness={0.85} />
          </mesh>
          <mesh position={[0, 10.6, 0]}>
            <cylinderGeometry args={[1.1, 1.1, 1.5, 12]} />
            <meshStandardMaterial color="#ffe9a8" emissive="#ffd97a" emissiveIntensity={2.0} />
          </mesh>
          <mesh position={[0, 11.8, 0]}>
            <coneGeometry args={[1.45, 1.3, 12]} />
            <meshStandardMaterial color="#33302c" roughness={0.9} />
          </mesh>
          <mesh position={[0, -0.6, 0]} scale={[1, 0.35, 1]}>
            <sphereGeometry args={[5.5, 14, 10]} />
            <meshStandardMaterial color="#3a3f42" roughness={1} />
          </mesh>
          <pointLight position={[0, 10.6, 0]} intensity={26} distance={60} color="#ffd97a" />
        </group>
      ))}
      {FISH_REGIONS.map((region, i) => (
        <group
          key={region.id}
          ref={(el) => { markerRefs.current[`fish-${i}`] = el; }}
        >
          {/* Heavy fish region: glowing shoal disc + leaping fish */}
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.35, 0]}>
            <circleGeometry args={[17, 36]} />
            <meshBasicMaterial color="#7ac74f" transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.4, 0]}>
            <ringGeometry args={[15.8, 17, 40]} />
            <meshBasicMaterial color="#b8e986" transparent opacity={0.5} fog={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <mesh
              key={j}
              position={[Math.cos(j * 1.05) * 9, 1.1, Math.sin(j * 1.05) * 9]}
              rotation={[0.6, j * 1.05, 0.4]}
              scale={[0.28, 0.36, 1.5]}
            >
              <sphereGeometry args={[0.55, 12, 10]} />
              <Surf wrapKey="lighthouse-fish" roughness={0.35} metalness={0.35} emissive="#2c5a1e" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Other users in this world (presence): boat / heli / swimmer */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <group
          key={i}
          ref={(el) => { markerRefs.current[`peer-${i}`] = el; }}
          visible={false}
        >
          <mesh position={[0, 1.1, 0]}>
            <boxGeometry args={[3.4, 2.0, 13]} />
            <meshStandardMaterial color="#8a5a3a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.9, -3.4]}>
            <boxGeometry args={[2.8, 1.9, 2.6]} />
            <meshStandardMaterial color="#e8e4da" roughness={0.8} />
          </mesh>
          <mesh position={[0, 5.6, -1.6]}>
            <cylinderGeometry args={[0.07, 0.11, 6.4, 8]} />
            <meshStandardMaterial color="#3a3f42" roughness={0.7} />
          </mesh>
          <mesh position={[0, 8.9, -1.6]}>
            <sphereGeometry args={[0.3, 10, 8]} />
            <meshStandardMaterial color="#ffd9a0" emissive="#ffb85c" emissiveIntensity={1.8} />
          </mesh>
          <pointLight position={[0, 4, 0]} intensity={14} distance={36} color="#ffc98a" />
        </group>
      ))}
    </group>
  );
}

function TownWalker({ walkerRef }) {
  return (
    <group ref={walkerRef} visible={false}>
      <CrewFigure colour="#d96a1e" />
      <pointLight position={[0, 2.4, 0]} intensity={9} distance={14} color="#ffd9a0" />
    </group>
  );
}

// --- mosasaurus (Earth 2 model, Merlin Dec 14) ----------------------
function Mosasaurus({ gameRef, mosaRef }) {
  const holderRef = useRef(null);
  const skinTex = useWrapTexture('mosasaurus-skin');
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync('/models/perfect-storm/ps-mosasaurus.glb') // Earth 2 mosasaurus, copied per Merlin (isolation law: no earth2 path outside lib/earth2);
        if (cancelled || !holderRef.current) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const extent = Math.max(size.x, size.z) || 1;
        model.scale.multiplyScalar(30 / extent); // ~30 units: ship-sized
        const centre = box.getCenter(new THREE.Vector3());
        model.position.sub(centre.multiplyScalar(30 / extent));
        holderRef.current.add(model);
      } catch {
        /* procedural fallback below stays visible */
      }
    })();
    return () => { cancelled = true; };
  }, []);
  return (
    <group ref={mosaRef} visible={false} position={[16, -4, -10]}>
      <group ref={holderRef} />
      {/* Procedural fallback body if the GLB ever fails */}
      <mesh scale={[0.5, 0.55, 2.6]}>
        <sphereGeometry args={[3.2, 18, 14]} />
        <meshStandardMaterial
          map={skinTex || undefined}
          color={skinTex ? '#ffffff' : '#33424a'}
          roughness={0.55}
          metalness={0.1}
        />
      </mesh>
      <mesh position={[0, 0.4, -8.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.5, 4.6, 12]} />
        <meshStandardMaterial color="#2c3a42" roughness={0.6} />
      </mesh>
      {[-1, 1].map((sideSign) => (
        <mesh key={sideSign} position={[sideSign * 2.4, -0.6, -2.5]} rotation={[0, 0, sideSign * 0.7]} scale={[1, 0.25, 0.55]}>
          <sphereGeometry args={[1.7, 12, 10]} />
          <meshStandardMaterial color="#33424a" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// --- the scene ----------------------------------------------------------
export default function PerfectStormScene({ gameRef, playerRef, inputRef, onHud, peersRef }) {
  const rigRef = useRef(null);
  const envRef = useRef(null);
  const skyRef = useRef(null);
  const sunRef = useRef(null);
  const fogRef = useRef(null);
  const ambientRef = useRef(null);
  const sunLightRef = useRef(null);
  const beamRef = useRef(null);
  const birdRef = useRef(null);
  const rogueRef = useRef(null);
  const crewRefs = useRef([]);
  const buoyRefs = useRef([]);
  const flopRefs = useRef([]);
  const heliRef = useRef(null);
  const rotorRef = useRef(null);
  const searchRef = useRef(null);
  const padRef = useRef(null);
  const swimRef = useRef(null);
  const markerRefs = useRef({});
  const mosaRef = useRef(null);
  const heliCockpitRef = useRef(null);
  const walkerRef = useRef(null);
  const capsizeRollRef = useRef(0);
  const prevPhaseRef = useRef('pre-storm');
  const boatAwayRef = useRef(0);
  const lookPitchRef = useRef(0);
  const motionRef = useRef({ heave: 0, pitch: 0, roll: 0, rogueRise: 0 });
  const helmRef = useRef({ heading: null, throttle: 0 });
  const prevHeadingRef = useRef(null);
  const hudClockRef = useRef(0);
  const [vis, setVis] = useState({
    phase: 'pre-storm', harbour: false, fish: false, boarded: false, firstPerson: false,
    antennaGone: false, birdLoose: false, seaKey: 'sea-building', skyKey: 'storm-wall',
  });
  const visKeyRef = useRef('');
  const temps = useMemo(
    () => ({
      quat: new THREE.Quaternion(),
      lookQuat: new THREE.Quaternion(),
      euler: new THREE.Euler(0, 0, 0, 'YXZ'),
      vec: new THREE.Vector3(),
      colour: new THREE.Color(),
    }),
    []
  );

  const { gl, scene, camera: sceneCamera } = useThree();
  useEffect(() => {
    window.__perfectStorm = { gl, scene, camera: sceneCamera, gameRef };
    return () => {
      delete window.__perfectStorm;
    };
  }, [gl, scene, sceneCamera, gameRef]);

  useFrame((state, dt) => {
    const game = gameRef.current;
    const input = inputRef.current;
    const player = playerRef.current;
    if (!game || !input || !player) return;
    const step = Math.min(dt || 0, 0.05);
    const t = state.clock.elapsedTime;

    // 1) Advance the game. game.js tick takes a compass heading +
    //    throttle (omitted fields hold); the page's steer/throttle
    //    orbs and Q/E + R/F keys drive those two numbers here.
    //    Discrete actions (sail/set/haul/decide/repair) are the
    //    logic's own exported functions, called from the page.
    const helm = helmRef.current;
    if (input.resetHelm) {
      input.resetHelm = false;
      helm.heading = null;
      helm.throttle = 0;
      prevHeadingRef.current = null;
      if (envRef.current) envRef.current.rotation.y = 0;
    }
    if (helm.heading === null) helm.heading = Number.isFinite(game.heading) ? game.heading : 90;
    if (input.steer) {
      helm.heading = (helm.heading + input.steer * 26 * step + 360) % 360;
      input.turnTo = null;
    } else if (Number.isFinite(input.turnTo)) {
      // TURN orb: ease her round to run with the storm.
      let delta = ((input.turnTo - helm.heading + 540) % 360) - 180;
      const turnStep = Math.max(-14 * step, Math.min(14 * step, delta));
      helm.heading = (helm.heading + turnStep + 360) % 360;
      if (Math.abs(delta) < 2) input.turnTo = null;
    }
    helm.throttle = Math.max(0, Math.min(1, helm.throttle + (input.throttleDelta || 0)));
    input.throttleDelta = 0;
    // Joystick (Merlin, Dec 14): left/right steers (input.steer),
    // push up/down works the throttle while held.
    if (input.joyThrottle) {
      helm.throttle = Math.max(0, Math.min(1, helm.throttle + input.joyThrottle * step * 0.55));
    }
    // Entering the helicopter: helm starts on the town bearing at
    // cruise power — the boat's old heading must not bury the
    // landing gate (round 2 landing fix).
    if (game.phase === 'heli' && prevPhaseRef.current !== 'heli') {
      helm.heading = game.heli ? game.heli.townBearing : 270;
      helm.throttle = 0.35;
    }
    prevPhaseRef.current = game.phase;
    // Town walk: joystick up = forward (west, toward the bar),
    // right = right on screen (north, -z in harbour frame).
    const walk = game.phase === 'town'
      ? { x: -(input.joyThrottle || 0), z: -(input.joySteer || 0) }
      : null;
    // Swimmer: joystick right turns the view right, up looks up.
    if (game.phase === 'swim') {
      player.yaw -= (input.joySteer || 0) * step * 1.6;
      lookPitchRef.current = Math.max(-1.2, Math.min(1.2,
        lookPitchRef.current + (input.joyThrottle || 0) * step * 1.2));
    }
    tickLoop(game, step, {
      heading: helm.heading, throttle: helm.throttle,
      climb: input.climb || 0, boost: !!input.boost, walk,
    });

    // 2) Universal controls on deck: drag-look stays where left,
    //    WASD/stick walk (unclamped — no barriers, even at sea).
    player.yaw -= (input.lookDx || 0) * LOOK_RAD_PER_PX;
    lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);
    input.lookDx = 0;
    input.lookDy = 0;
    const speed = input.run ? RUN_SPEED : WALK_SPEED;
    const stepped = stepPosition(player.x, player.z, player.yaw, input.fwd || 0, input.strafe || 0, step, [], speed);
    player.x = stepped.x;
    player.z = stepped.z;

    // 3) The gimbal rig: heave/pitch/roll from the wave field.
    const amp = stormAmp(game);
    const dir = relativeWaveDir(game);
    const intensity = game.stormIntensity || 0;
    const motion = motionRef.current;
    const heaveTarget = waveHeight(0, 0, t, amp, dir) * 0.72;
    const slopeZ = (waveHeight(0, -6, t, amp, dir) - waveHeight(0, 6, t, amp, dir)) / 12;
    const slopeX = (waveHeight(5, 0, t, amp, dir) - waveHeight(-5, 0, t, amp, dir)) / 10;
    const beamFactor = Math.abs(Math.sin(dir));
    const resonance =
      Math.sin(t * 0.85) * 0.24 * intensity * intensity * (0.35 + beamFactor) *
      (0.45 + (game.rollResonance || 0));
    const slam = Math.sin(t * 1.65) * 0.03 * intensity * Math.abs(game.throttle || 0) * (0.6 + Math.min(1.4, (game.speed || 0) / 14));
    // 2x boat speed (Merlin Dec 21): wave encounter rate rises
    // with speed — rig tracks heave/pitch/roll faster, slam
    // scales with speed. Wave HEIGHT law unchanged (70 ft cap).
    const blend = 1 - Math.exp(-step * (2.2 + Math.min(2.2, (game.speed || 0) * 0.12)));
    motion.heave += (heaveTarget - motion.heave) * blend;
    motion.pitch += (Math.atan(slopeZ) * 0.85 + slam - motion.pitch) * blend;
    motion.roll += (Math.atan(slopeX) * 0.8 + resonance - motion.roll) * blend;
    // Sinking: the rig goes down and rolls as she founders. Swim: the
    // boat drifts away and settles. Otherwise she rides the sea.
    const depth = game.phase === 'sinking' || game.phase === 'drowned' ? (game.depth || 0) : 0;
    const sinkY = Math.min(26, depth * 0.85);
    if (game.phase === 'swim') boatAwayRef.current = Math.min(46, boatAwayRef.current + step * 1.6);
    else if (BOAT_PHASES.includes(game.phase)) boatAwayRef.current = 0;
    const capsizeTarget = game.phase === 'capsized' ? Math.PI * 0.96 : 0;
    capsizeRollRef.current += (capsizeTarget - capsizeRollRef.current) * Math.min(1, step * 1.4);
    if (rigRef.current) {
      rigRef.current.visible = game.phase !== 'heli' && game.phase !== 'town' && game.phase !== 'bar';
      rigRef.current.position.set(
        boatAwayRef.current * 0.35,
        motion.heave - sinkY - (game.phase === 'swim' ? boatAwayRef.current * 0.05 : 0),
        -boatAwayRef.current
      );
      rigRef.current.rotation.set(
        motion.pitch + sinkY * 0.012,
        game.phase === 'swim' ? boatAwayRef.current * 0.01 : 0,
        motion.roll + sinkY * 0.02 + capsizeRollRef.current
      );
    }
    // Helicopter + swimmer placement.
    const heliY = 3.4 + (game.heli ? game.heli.altitude : 0.35) * 14;
    if (heliRef.current) {
      heliRef.current.visible = game.phase === 'heli' && input.viewMode !== 'first';
      heliRef.current.position.set(0, heliY + Math.sin(t * 1.7) * 0.25, 0);
      // Nose tilts DOWN going forward, proportional to power
      // (Merlin); banks into turns; level in the hover.
      const noseDown = -(game.throttle || 0) * 0.21;
      const bank = -(input.steer || 0) * 0.32 + Math.sin(t * 0.9) * 0.03;
      heliRef.current.rotation.set(noseDown, 0, bank);
    }
    if (heliCockpitRef.current) {
      heliCockpitRef.current.position.set(0, heliY, 0);
      heliCockpitRef.current.rotation.set(-(game.throttle || 0) * 0.21, 0, -(input.steer || 0) * 0.32);
    }
    if (rotorRef.current) rotorRef.current.rotation.y += step * 34;
    const swimY = waveHeight(0, -3, t, amp, dir) * 0.8;
    if (swimRef.current) {
      swimRef.current.visible = game.phase === 'swim';
      swimRef.current.position.set(0, swimY, -3);
      swimRef.current.rotation.set(Math.sin(t * 0.8) * 0.12, 0, Math.sin(t * 0.63) * 0.16);
    }

    // 4) Camera. First person rides the deck (the gimbal lesson);
    //    third person watches her from astern. Sinking follows her
    //    into the depths either way; swim stays with the swimmer;
    //    heli flies; town stands on the dock.
    const camera = state.camera;
    const third = input.viewMode === 'third';
    temps.euler.set(motion.pitch, 0, motion.roll, 'YXZ');
    temps.quat.setFromEuler(temps.euler);
    if (game.phase === 'swim') {
      if (third) {
        // Stick right turns the swimmer's view right in third
        // person too (camera orbits behind the facing).
        camera.position.set(
          Math.sin(player.yaw) * 8.5, swimY + 3.4, -3 + Math.cos(player.yaw) * 8.5,
        );
        camera.lookAt(
          -Math.sin(player.yaw) * 3, swimY + 0.4, -3 - Math.cos(player.yaw) * 3,
        );
      } else {
        camera.position.set(0, swimY + 1.15, -2.6);
        temps.euler.set(lookPitchRef.current, player.yaw, Math.sin(t * 0.63) * 0.1, 'YXZ');
        camera.quaternion.setFromEuler(temps.euler);
      }
    } else if (game.phase === 'heli') {
      if (third) {
        camera.position.set(0, heliY + 4.5, 21);
        camera.lookAt(0, heliY - 1, -30);
      } else {
        // In the cockpit (Merlin): seated, panel below, nose ahead.
        camera.position.set(0.35, heliY + 0.95, -0.15);
        temps.euler.set(lookPitchRef.current - 0.1 - (game.throttle || 0) * 0.12, player.yaw, -(input.steer || 0) * 0.18, 'YXZ');
        camera.quaternion.setFromEuler(temps.euler);
      }
    } else if (game.phase === 'town') {
      // Walk the dock to the bar; storm still raging (Merlin).
      const w = game.townWalk || { x: -10.5, z: 20 };
      camera.position.set(w.x + 7.5, 5.4, w.z + 3);
      camera.lookAt(w.x - 6, 2.6, w.z - 2);
    } else if (game.phase === 'bar') {
      // Inside the bar: warm interior, storm passing outside.
      camera.position.set(-15.5, 4.6, 12.5);
      temps.euler.set(lookPitchRef.current * 0.4, player.yaw + 2.55, 0, 'YXZ');
      camera.quaternion.setFromEuler(temps.euler);
    } else if (third) {
      const yaw = player.yaw;
      // Camera pulls back/up with boat speed (2x law) so the
      // bow wave and crest ahead stay framed at boost.
      const camDist = 27 + Math.min(18, (game.speed || 0) * 0.55);
      temps.vec.set(Math.sin(yaw) * camDist, 11.5 + Math.min(5, (game.speed || 0) * 0.16) - sinkY * 0.8, Math.cos(yaw) * camDist);
      camera.position.copy(temps.vec);
      camera.position.y += motion.heave * 0.5;
      camera.lookAt(0, 3.2 - sinkY, -8);
    } else {
      // In the ship's cockpit at the wheel (Merlin, round 2).
      temps.vec.set(0, DECK_Y + 2.35, -6.05).applyQuaternion(temps.quat);
      camera.position.set(temps.vec.x, temps.vec.y + motion.heave - sinkY, temps.vec.z);
      temps.euler.set(lookPitchRef.current, player.yaw, 0, 'YXZ');
      temps.lookQuat.setFromEuler(temps.euler);
      camera.quaternion.copy(temps.quat).multiply(temps.lookQuat);
    }

    // 5) The world turns as she steers; harbour/buoys/island swing.
    if (envRef.current) {
      // Compass heading grows clockwise from above; the world swings
      // the other way. Integrate the shortest-arc delta so crossing
      // north never spins the harbour the long way round.
      const heading = Number.isFinite(game.heading) ? game.heading : 90;
      if (prevHeadingRef.current === null) prevHeadingRef.current = heading;
      const deltaDeg = ((heading - prevHeadingRef.current + 540) % 360) - 180;
      // Directions true (Merlin): steering right (heading grows)
      // swings the fixed world LEFT on screen.
      envRef.current.rotation.y += (deltaDeg * Math.PI) / 180;
      prevHeadingRef.current = heading;
      // Flying home: the town grows out of the murk ahead.
      if (game.phase === 'heli') {
        const d = game.heli ? game.heli.distance : 60;
        // Pad (harbour x -10.5, z 20) slides under the helicopter
        // as distance closes — what you see is the gate.
        const nearK = Math.max(0, Math.min(1, 1 - d / 16));
        envRef.current.position.z = -d * 5.5 - 20 * nearK;
        envRef.current.position.x = 10.5 * nearK;
      } else {
        envRef.current.position.z = 0;
        envRef.current.position.x = 0;
      }
    }
    if (beamRef.current) beamRef.current.rotation.y = t * 0.45;
    // Loose stabiliser bird batters the hull once it breaks free.
    if (birdRef.current) {
      const loose = game.systems && game.systems.stabiliser < 0.5;
      birdRef.current.rotation.z = loose ? Math.sin(t * 2.6) * 0.5 * (0.4 + intensity) : 0;
      birdRef.current.position.y = waveHeight(8.6, 0.6, t, amp, dir) * 0.7;
    }
    // Crew brace and shift with the roll; fish flop on deck.
    crewRefs.current.forEach((el, i) => {
      if (!el) return;
      // Crew wobble, brace, stagger and work their stations
      // (Merlin): lean against the roll, slide with the pitch,
      // shuffle between tasks, grab for balance in the gusts.
      const [bx, bz] = stationFor(i, game.phase === 'capsized' ? 'storm' : game.phase);
      const task = Math.sin(t * 0.32 + i * 2.1);
      el.position.x = bx + task * 0.9 + Math.sin(t * 1.9 + i) * 0.12 * intensity;
      el.position.z = bz + Math.cos(t * 0.27 + i * 1.4) * 0.8;
      el.position.y = DECK_Y + Math.abs(Math.sin(t * 2.3 + i * 1.7)) * 0.07 * (0.4 + intensity);
      el.rotation.z = -motion.roll * 0.95 + Math.sin(t * 1.7 + i * 2.3) * 0.16 * (0.3 + intensity);
      el.rotation.x = -motion.pitch * 0.8 + Math.sin(t * 1.3 + i) * 0.09 * (0.3 + intensity);
      el.rotation.y = i * 1.1 + Math.sin(t * 0.4 + i) * 0.7;
    });
    if (walkerRef.current) {
      const walking = game.phase === 'town';
      walkerRef.current.visible = walking;
      if (walking) {
        const w = game.townWalk || { x: -10.5, z: 20 };
        const moving = Math.abs(input.joySteer || 0) + Math.abs(input.joyThrottle || 0) > 0.08;
        walkerRef.current.position.set(w.x, 1.8 + (moving ? Math.abs(Math.sin(t * 6)) * 0.09 : 0), w.z);
        walkerRef.current.rotation.z = Math.sin(t * 1.8) * 0.06 * intensity; // wind lean
      }
    }
    // Route markers + peers + mosasaurus placement.
    LIGHTHOUSES.forEach((lh, i) => {
      const el = markerRefs.current[`lh-${i}`];
      if (!el) return;
      const r = relativeDisplay(game, lh.x, lh.z);
      el.visible = r.dist < 900 && !HARBOUR_PHASES.includes(game.phase);
      el.position.set(r.x, waveHeight(r.x, r.z, t, amp, dir) * 0.4, r.z);
    });
    FISH_REGIONS.forEach((region, i) => {
      const el = markerRefs.current[`fish-${i}`];
      if (!el) return;
      const r = relativeDisplay(game, region.x, region.z);
      el.visible = r.dist < 800 && BOAT_PHASES.includes(game.phase);
      el.position.set(r.x, waveHeight(r.x, r.z, t, amp, dir) * 0.75, r.z);
      el.rotation.y = t * 0.15;
    });
    const peers = peersRef && peersRef.current ? peersRef.current : [];
    for (let i = 0; i < 8; i += 1) {
      const el = markerRefs.current[`peer-${i}`];
      if (!el) continue;
      const peer = peers[i];
      if (!peer) { el.visible = false; continue; }
      const r = relativeDisplay(game, peer.x, peer.z);
      el.visible = r.dist < 900;
      const peerY = peer.vehicle === 'heli' ? 12 : waveHeight(r.x, r.z, t, amp, dir) * 0.7;
      el.position.set(r.x, peerY, r.z);
      el.rotation.y = ((game.heading - (peer.heading || 0)) * Math.PI) / 180;
      el.rotation.z = Math.sin(t * 0.8 + i) * 0.05 * (0.4 + intensity);
    }
    if (mosaRef.current) {
      const mosa = game.mosasaurus;
      const show = !!mosa && (mosa.struck || mosa.at < 7)
        && ['storm', 'pre-storm', 'swim', 'capsized', 'sinking'].includes(game.phase);
      mosaRef.current.visible = show;
      if (show) {
        const breach = mosa.struck ? 1 : Math.max(0, 1 - mosa.at / 7);
        mosaRef.current.position.set(
          15 - breach * 7,
          -5 + breach * 6.5 + Math.sin(t * 1.4) * 0.5,
          -9 + Math.sin(t * 0.5) * 3
        );
        mosaRef.current.rotation.set(-0.35 * breach, 0.5 + Math.sin(t * 0.9) * 0.16, 0.25 * breach);
      }
    }
    flopRefs.current.forEach((el, i) => {
      if (el) el.rotation.z = Math.sin(t * 7 + i * 2.2) * 0.16 * Math.max(0, Math.sin(t * 0.7 + i));
    });
    buoyRefs.current.forEach((el, i) => {
      if (el) el.position.y = waveHeight(BUOYS[i].x, BUOYS[i].z, t, amp, dir) * 0.85;
    });

    // 6) Rogue wall: flattening telegraph, then the wall rises.
    if (rogueRef.current) {
      const rogue = game.rogue || {};
      const rising = false; // rogue wall retired with the old trip loop
      const telegraph = game.seaFlattened || game.stormStage === 'rogue-telegraph';
      const target = rising ? 1 : telegraph && !rogue.done ? 0.22 : 0;
      motion.rogueRise += (target - motion.rogueRise) * Math.min(1, step * (rising ? 0.32 : 0.8));
      const rise = motion.rogueRise;
      rogueRef.current.visible = rise > 0.02;
      rogueRef.current.position.y = -34 + rise * 33;
      rogueRef.current.position.z = -135 + rise * 92;
    }

    // 7) Sky, fog, light — colour drains, ambient floor holds.
    const key = paletteKey(game);
    const skyTarget = game.phase === 'sinking' || game.phase === 'drowned'
      ? temps.colour.set('#0d2733')
      : SKY[key];
    if (skyRef.current) {
      // With a sky wrap worn, tint toward white so the art reads;
      // without one, the phase colour carries the dome.
      const tint = skyRef.current.material.map ? WHITE : skyTarget;
      skyRef.current.material.color.lerp(tint, Math.min(1, step * 0.8));
    }
    // Searchlight sweeps; helipad glow brightens as she nears.
    if (searchRef.current) {
      searchRef.current.rotation.y = Math.sin(t * 0.55) * 0.5;
    }
    if (padRef.current) {
      const dist = game.phase === 'heli' && game.heli ? game.heli.distance : 60;
      const near = Math.max(0, 1 - dist / 60);
      padRef.current.material.opacity = 0.4 + near * 0.55 + Math.sin(t * 3.2) * 0.12;
    }
    if (fogRef.current) {
      fogRef.current.color.lerp(skyTarget, Math.min(1, step * 0.8));
      const targetDensity = game.phase === 'sinking' || game.phase === 'drowned'
        ? 0.028
        : 0.0016 + intensity * 0.0042;
      fogRef.current.density += (targetDensity - fogRef.current.density) * Math.min(1, step);
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = 0.62 - intensity * 0.18; // floor: never dark
    }
    if (sunLightRef.current) {
      const bright = key === 'harbour' || key === 'lull' || key === 'memorial' ? 1.5 : 0.75 - intensity * 0.4;
      sunLightRef.current.intensity += (bright - sunLightRef.current.intensity) * Math.min(1, step);
    }
    if (sunRef.current) {
      sunRef.current.visible = key === 'harbour' || key === 'lull' || key === 'memorial' || key === 'calm';
    }

    // 8) HUD snapshot + coarse visibility at ~4 Hz, not every frame.
    hudClockRef.current += step;
    if (hudClockRef.current >= 0.25) {
      hudClockRef.current = 0;
      if (onHud) onHud(game);
      const systems = game.systems || {};
      const nextVis = {
        phase: game.phase,
        harbour: HARBOUR_PHASES.includes(game.phase) || game.phase === 'heli' || game.phase === 'town' || game.phase === 'bar',
        firstPerson: input.viewMode === 'first',
        fish: false,
        boarded: (systems.windows ?? 1) < 0.5,
        antennaGone: (systems.radio ?? 1) < 0.35,
        birdLoose: (systems.stabiliser ?? 1) < 0.5,
        seaKey: seaWrapKey(game),
        skyKey: game.phase === 'sinking' || game.phase === 'drowned'
          ? 'underwater-depths'
          : game.phase === 'lull' || game.phase === 'town' || game.phase === 'bar' || game.phase === 'harbour'
            ? 'storm-lull-sky'
            : 'storm-wall',
      };
      const visKey = JSON.stringify(nextVis);
      if (visKey !== visKeyRef.current) {
        visKeyRef.current = visKey;
        setVis(nextVis);
      }
    }
  });

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={['#d9a86a', 0.0016]} />
      <ambientLight ref={ambientRef} intensity={0.62} />
      <hemisphereLight args={['#cfd8d4', '#2c3e46', 0.5]} />
      <directionalLight ref={sunLightRef} position={[-160, 190, -320]} intensity={1.5} color="#ffe0b0" />
      {/* Sky dome — loop wraps by phase (storm wall rolling in,
          lull sky, underwater depths), colour fallback, fog-proof */}
      <SkyDome skyRef={skyRef} skyKey={vis.skyKey} />
      <mesh ref={sunRef} position={[-300, 210, -640]}>
        <circleGeometry args={[52, 36]} />
        <meshBasicMaterial color="#fff0c0" fog={false} toneMapped={false} />
      </mesh>

      <Ocean gameRef={gameRef} seaKey={vis.seaKey} />
      <Lightning gameRef={gameRef} />
      <Helicopter heliRef={heliRef} rotorRef={rotorRef} searchRef={searchRef} vis={vis} />
      <HeliCockpit vis={vis} heliYRef={heliCockpitRef} />
      <RouteMarkers gameRef={gameRef} peersRef={peersRef} markerRefs={markerRefs} />
      <Mosasaurus gameRef={gameRef} mosaRef={mosaRef} />
      <TownWalker walkerRef={walkerRef} />
      <CharacterDroneSwarm yOffset={-1.8} getPose={() => (walkerRef.current && walkerRef.current.visible ? walkerRef.current : null)} />
      <Swimmer swimRef={swimRef} />
      <SprayAndRain gameRef={gameRef} />
      <RogueWall rogueRef={rogueRef} />

      {/* The world that swings as she steers */}
      <group ref={envRef}>
        {vis.harbour ? <Harbour beamRef={beamRef} padRef={padRef} /> : <Grounds buoyRefs={buoyRefs} />}
      </group>

      {/* The gimbal rig: boat + crew + catch ride the sea together */}
      <group ref={rigRef}>
        <Boat vis={vis} birdRef={birdRef} />
        <ShipCockpit vis={vis} />
        <Crew vis={vis} crewRefs={crewRefs} />
        {vis.fish && (
          <>
            <Swordfish
              position={[1.3, DECK_Y + 0.3, 2.6]}
              rotationY={0.4}
              flopRef={(el) => {
                flopRefs.current[0] = el;
              }}
            />
            <Swordfish
              position={[-0.7, DECK_Y + 0.3, 5.6]}
              rotationY={-0.9}
              flopRef={(el) => {
                flopRefs.current[1] = el;
              }}
            />
            <Swordfish
              position={[1.8, DECK_Y + 0.3, 8.8]}
              rotationY={2.6}
              flopRef={(el) => {
                flopRefs.current[2] = el;
              }}
            />
          </>
        )}
      </group>
    </>
  );
}
