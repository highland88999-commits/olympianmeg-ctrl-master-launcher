// components/ships/PlaceusShip.jsx
// PLACEUS — the seed ship, procedural CGI render (ships
// foundation, Merlin Dec 7, 2026).
//
// Renders the lib/ships/seed.js spec with react-three-fiber
// primitives: pointed nose with the dark glass cockpit canopy,
// fat seed hull (mid cylinder + rounded rear sphere), the round
// gold centre disc top and bottom (the pepperoni), rows of round
// glass portholes along both sides, rear jet nozzles with a warm
// glow. Black and gold, glass sections showing the decks. Part
// rotations come from the spec (part.rotation) — the nose cone
// points forward (-X), the jet glow points aft (+X).
//
// WRAPS (interiors/consoles round, Dec 8): every exterior part
// wears its wrap-plan graphic through texturePath() + useTexture
// (one load per ship). Part -> surface via
// placeusSurfaceForPart: nose-cone -> placeus-nose, mid-hull +
// rear-hull -> placeus-hull (two parts, one surface),
// gold-disc-top/bottom -> the shared gold-disc graphic, jets ->
// the shared jet graphic, jet-glow warm orange. The canopy and
// the portholes are real glass and never get a texture. The gold
// discs keep their gold emissive, the sensor its faint blue
// read, the jet-glow its warm glow — the wrap is the surface,
// the glow is the light. A missing texture falls back to the
// plain procedural colour.

'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useDistanceGlowGroup } from '../GlowDistanceDriver';
import { SEED_PARTS, SEED_JET_GLOW_COLOR, SEED_GOLD_COLOR } from '../../lib/ships/seed';
import { SHIP_EXTERIOR_GLOW, SHIP_POINT_LIGHTS, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { RunningLights, FarHalo, EngineCore, useExteriorLights } from './ShipGlowFx';
import { placeusSurfaceForPart } from '../../lib/ships/wraps';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import { shipGlowMaskId } from '../../lib/ships/glow-art';
import OneWayMirror from './OneWayMirror';

function partMaterial(part, textures) {
  const surface = placeusSurfaceForPart(part.id);
  const tex = wrapTextureFor(textures, 'placeus', surface);
  const mask = textures[shipGlowMaskId(surface)] || null;
  // Real glass (canopy, portholes) never takes a texture.
  if (part.material === 'glass') {
    return <meshStandardMaterial color="#9fd8ff" transparent opacity={0.35} roughness={0.1} metalness={0.1} fog={false} />;
  }
  if (part.material === 'gold') {
    if (!tex) return <meshStandardMaterial color={SEED_GOLD_COLOR} emissive={SEED_GOLD_COLOR} emissiveIntensity={0.35} roughness={0.35} metalness={0.4} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={SEED_GOLD_COLOR} emissiveIntensity={0.35} roughness={0.35} metalness={0.4} fog={false} />;
  }
  if (part.material === 'sensor') {
    if (!tex) return <meshStandardMaterial color="#1c2733" emissive="#3f8cff" emissiveIntensity={0.8} roughness={0.4} metalness={0.3} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive="#3f8cff" emissiveIntensity={0.8} roughness={0.4} metalness={0.3} fog={false} />;
  }
  // HULL GLOW: the plain hull parts (antenna, jets, hull) emit
  // near-white warm (Dec 15 boost — was saturated gold
  // filtering the wrap darker), fog:false like the god
  // planets, metalness down (0.6 -> 0.3, gold discs 0.8 -> 0.4;
  // no env map, high metalness read near-black). The gold
  // discs, sensor and jet-glow keep their saturated accent
  // emissive; canopy + portholes stay real glass (the lit
  // porthole discs sit on the portholes, below).
  const glow = SHIP_EXTERIOR_GLOW.placeus;
  if (part.material === 'antenna') {
    if (!tex) return <meshStandardMaterial color="#3a4048" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.6} metalness={0.3} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.6} metalness={0.3} fog={false} />;
  }
  if (part.material === 'jet') {
    if (!tex) return <meshStandardMaterial color="#1a1a1a" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.9} metalness={0.35} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.9} metalness={0.35} fog={false} />;
  }
  if (part.material === 'exhaust-warm') {
    if (!tex) return <meshStandardMaterial color={SEED_JET_GLOW_COLOR} emissive={SEED_JET_GLOW_COLOR} emissiveIntensity={1.2} transparent opacity={0.7} roughness={0.4} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={SEED_JET_GLOW_COLOR} emissiveIntensity={1.2} transparent opacity={0.7} roughness={0.4} fog={false} />;
  }
  if (!tex) return <meshStandardMaterial color="#2a2f38" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.3} fog={false} />;
  return <meshStandardMaterial map={tex} emissiveMap={mask || tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.3} fog={false} />;
}

function SeedPart({ part, textures }) {
  const [x, y, z] = part.position;
  const rotation = part.rotation || [0, 0, 0];
  if (part.geometry === 'sphere') {
    // ONE-WAY MIRROR (Venus Port round, Dec 8): the cockpit
    // canopy only — a dark mirror point from outside, clear
    // from inside. The portholes keep their plain real glass
    // (they are not the cockpit).
    if (part.id === 'cockpit-canopy') {
      return (
        <OneWayMirror position={[x, y, z]} rotation={rotation}>
          <sphereGeometry args={[part.size.radius, 32, 32]} />
        </OneWayMirror>
      );
    }
    // LIT PORTHOLE DISCS (Dec 15 boost): a warm disc on each
    // porthole glass — light from inside, readable from afar.
    // Basic toneMapped:false fog:false (flagged with the
    // running lights, plan section C); no click interception.
    if (part.id.startsWith('porthole-')) {
      const side = z < 0 ? -1 : 1;
      return (
        <group>
          <mesh position={[x, y, z]} rotation={rotation}>
            <sphereGeometry args={[part.size.radius, 32, 32]} />
            {partMaterial(part, textures)}
          </mesh>
          <mesh position={[x, y, z + side * 0.55]} rotation={[0, side < 0 ? Math.PI : 0, 0]} raycast={() => null}>
            <circleGeometry args={[0.8, 24]} />
            <meshBasicMaterial color="#ffd9a0" toneMapped={false} fog={false} />
          </mesh>
        </group>
      );
    }
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <sphereGeometry args={[part.size.radius, 32, 32]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  if (part.geometry === 'cylinder') {
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <cylinderGeometry args={[part.size.radius, part.size.radius, part.size.height || part.size.length, 32]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  if (part.geometry === 'cone') {
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <coneGeometry args={[part.size.radius, part.size.length, 32]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  return (
    <mesh position={[x, y, z]} rotation={rotation}>
      <boxGeometry args={[part.size.width, part.size.height, part.size.depth]} />
      {partMaterial(part, textures)}
    </mesh>
  );
}

// Running lights (Dec 15 boost): port red (-Z, the spec's
// porthole side) / starboard green along the hull, white
// strobes at the nose and antenna top, a gold strip along the
// top hull. Local units (ship is 120 long, docked at 0.45).
const PLACEUS_RUNNING_LIGHTS = [
  ...[-30, 0, 30].map((x) => ({ position: [x, 4, -11.6], kind: 'port' })),
  ...[-30, 0, 30].map((x) => ({ position: [x, 4, 11.6], kind: 'starboard' })),
  { position: [-60, 0, 0], kind: 'strobe' },
  { position: [0, 16.5, 0], kind: 'strobe' },
  ...[-24, -12, 0, 12, 24].map((x) => ({ position: [x, 12.4, 0], kind: 'gold', size: 0.55 })),
];

export default function PlaceusShip({ position = [0, 0, 0], scale = 1 }) {
  const textures = useShipWrapTextures('placeus', 'exterior');
  const groupRef = useRef(null);
  const centreLightRef = useRef(null);
  const jetLightRef = useRef(null);
  // Physical point lights, distance-gated + nearest-ship cap.
  useExteriorLights('placeus', 'ship', groupRef, [centreLightRef, jetLightRef]);
  // GLOW RULE (Merlin, Dec 8): the gold discs, sensor and jet glow
  // brighten with distance, up to the one unified maximum.
  useDistanceGlowGroup(groupRef);
  useFrame((state, delta) => {
    // BOOSTER FLOW (Venus Port round, Dec 8): the warm jet glow
    // streams aft with its light (the Fortress beacon pattern
    // — the graphic IS the light, its offset scrolls along the
    // flow axis). The texture is both map and emissiveMap, so
    // both move together.
    scrollFlowTexture(wrapTextureFor(textures, 'placeus', 'placeus-jet-glow'), delta, BOOSTER_FLOW['placeus-jet-glow']);
  });
  return (
    <group ref={groupRef} position={position} scale={scale}>
      {SEED_PARTS.map((part) => <SeedPart key={part.id} part={part} textures={textures} />)}
      {/* Additive jet cores — one bright heart per nozzle
          (Dec 15 boost), inside the warm jet-glow plume. */}
      {[-5, 0, 5].map((jy, i) => (
        <EngineCore key={`jet-core-${i}`} position={[65, jy, 0]} rotation={[0, 0, -Math.PI / 2]} radius={1.7} length={9} color={SEED_JET_GLOW_COLOR} opacity={0.5} phase={i * 2.1} />
      ))}
      <RunningLights points={PLACEUS_RUNNING_LIGHTS} size={0.8} />
      <FarHalo position={[0, 0, 0]} radius={34} color={SHIP_EXTERIOR_GLOW.placeus.halo} />
      {/* Warm interior light spilling from the portholes and the
          canopy — physical intensity since the Dec 15 boost. */}
      <pointLight ref={centreLightRef} color="#ffd9a0" intensity={SHIP_POINT_LIGHTS.placeus.centre.intensity} distance={SHIP_POINT_LIGHTS.placeus.centre.distance} decay={2} position={[0, 0, 0]} />
      <pointLight ref={jetLightRef} color={SEED_JET_GLOW_COLOR} intensity={SHIP_POINT_LIGHTS.placeus.jets.intensity} distance={SHIP_POINT_LIGHTS.placeus.jets.distance} decay={2} position={[62, 0, 0]} />
    </group>
  );
}
