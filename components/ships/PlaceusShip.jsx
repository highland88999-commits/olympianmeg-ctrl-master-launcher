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
import { SHIP_EXTERIOR_GLOW, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { placeusSurfaceForPart } from '../../lib/ships/wraps';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import OneWayMirror from './OneWayMirror';

function partMaterial(part, textures) {
  const surface = placeusSurfaceForPart(part.id);
  const tex = wrapTextureFor(textures, 'placeus', surface);
  // Real glass (canopy, portholes) never takes a texture.
  if (part.material === 'glass') {
    return <meshStandardMaterial color="#9fd8ff" transparent opacity={0.35} roughness={0.1} metalness={0.1} />;
  }
  if (part.material === 'gold') {
    if (!tex) return <meshStandardMaterial color={SEED_GOLD_COLOR} emissive={SEED_GOLD_COLOR} emissiveIntensity={0.35} roughness={0.35} metalness={0.8} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={SEED_GOLD_COLOR} emissiveIntensity={0.35} roughness={0.35} metalness={0.8} />;
  }
  if (part.material === 'sensor') {
    if (!tex) return <meshStandardMaterial color="#1c2733" emissive="#3f8cff" emissiveIntensity={0.8} roughness={0.4} metalness={0.6} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive="#3f8cff" emissiveIntensity={0.8} roughness={0.4} metalness={0.6} />;
  }
  // HULL GLOW (Venus Port round, Dec 8): the plain hull parts
  // (antenna, jets, hull) emit the ship's warm gold at low
  // intensity — the wrap is the surface, the glow is the
  // light. The gold discs, sensor and jet-glow keep their own
  // stronger emissive; canopy + portholes stay real glass.
  const glow = SHIP_EXTERIOR_GLOW.placeus;
  if (part.material === 'antenna') {
    if (!tex) return <meshStandardMaterial color="#3a4048" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.6} metalness={0.6} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.6} metalness={0.6} />;
  }
  if (part.material === 'jet') {
    if (!tex) return <meshStandardMaterial color="#1a1a1a" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.9} metalness={0.4} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.9} metalness={0.4} />;
  }
  if (part.material === 'exhaust-warm') {
    if (!tex) return <meshStandardMaterial color={SEED_JET_GLOW_COLOR} emissive={SEED_JET_GLOW_COLOR} emissiveIntensity={1.2} transparent opacity={0.7} roughness={0.4} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={SEED_JET_GLOW_COLOR} emissiveIntensity={1.2} transparent opacity={0.7} roughness={0.4} />;
  }
  if (!tex) return <meshStandardMaterial color="#2a2f38" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.6} />;
  return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.6} />;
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

export default function PlaceusShip({ position = [0, 0, 0], scale = 1 }) {
  const textures = useShipWrapTextures('placeus', 'exterior');
  const groupRef = useRef(null);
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
      {/* Warm interior light spilling from the portholes and the canopy. */}
      <pointLight color="#ffd9a0" intensity={0.5} distance={60} position={[0, 0, 0]} />
      <pointLight color={SEED_JET_GLOW_COLOR} intensity={0.6} distance={40} position={[62, 0, 0]} />
    </group>
  );
}
