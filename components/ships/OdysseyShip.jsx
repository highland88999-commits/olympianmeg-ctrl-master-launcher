// components/ships/OdysseyShip.jsx
// ODYSSEY'S END v1 — procedural CGI render (Blade Runner /
// spacecraft push, Merlin Dec 6, 2026).
//
// Renders the lib/ships/odyssey.js spec with react-three-fiber
// primitives: glass bow dome with the orange ring inside, big
// rotating habitat ring mid-ship, exposed glowing orange reactor
// core, engine ring with BLUE-flame exhaust, long spine, dark hull
// with visible decks, small escort ships.
//
// WRAPS (interiors/consoles round, Dec 8): every exterior part
// wears its wrap-plan graphic through texturePath() + useTexture
// (one load per ship — components/ships/shipTextures.jsx), the
// FloorAvalon pattern. Surface = `astraeus-${part.id}`; the bow
// dome is real glass and never gets a texture. Emissive/glow parts
// keep their emissive behaviour AND take their wrap (the wrap is
// the surface, the glow is the light — bow-ring, reactor-core,
// exhaust). A missing texture falls back to the plain procedural
// colour, so a graphic never blanks a mesh. HULL GLOW (Venus Port
// round, Dec 8): the plain hull wraps also emit — warm
// amber-orange, low intensity — so the docked ship reads as
// glowing, not just lit.

'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useDistanceGlowGroup } from '../GlowDistanceDriver';
import { ODYSSEY_PARTS, EXHAUST_COLOR, REACTOR_COLOR, BOW_RING_COLOR } from '../../lib/ships/odyssey';
import { SHIP_EXTERIOR_GLOW, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { astraeusSurfaceForPart } from '../../lib/ships/wraps';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import OneWayMirror from './OneWayMirror';

function partMaterial(part, textures) {
  const surface = astraeusSurfaceForPart(part.id);
  const tex = wrapTextureFor(textures, 'astraeus', surface);
  // Real glass (bow dome) never takes a texture — and a catalog
  // miss falls back to the plain procedural colour below.
  if (part.material === 'glass') {
    return <meshStandardMaterial color="#9fd8ff" transparent opacity={0.35} roughness={0.1} metalness={0.1} />;
  }
  if (part.material === 'bow-ring') {
    if (!tex) return <meshStandardMaterial color={BOW_RING_COLOR} emissive={BOW_RING_COLOR} emissiveIntensity={1.6} roughness={0.4} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={BOW_RING_COLOR} emissiveIntensity={1.6} roughness={0.4} />;
  }
  if (part.material === 'reactor') {
    if (!tex) return <meshStandardMaterial color={REACTOR_COLOR} emissive={REACTOR_COLOR} emissiveIntensity={1.8} roughness={0.4} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={REACTOR_COLOR} emissiveIntensity={1.8} roughness={0.4} />;
  }
  if (part.material === 'exhaust') {
    if (!tex) return <meshStandardMaterial color={EXHAUST_COLOR} emissive={EXHAUST_COLOR} emissiveIntensity={2.2} transparent opacity={0.85} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={EXHAUST_COLOR} emissiveIntensity={2.2} transparent opacity={0.85} />;
  }
  // HULL GLOW (Venus Port round, Dec 8): the plain hull wraps
  // emit the ship's warm amber-orange at low intensity — the
  // wrap is the surface, the glow is the light. The glow
  // parts above (bow-ring, reactor, exhaust) keep their own
  // stronger emissive; the glass dome stays real glass.
  const glow = SHIP_EXTERIOR_GLOW.astraeus;
  if (!tex) return <meshStandardMaterial color="#2a2f38" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.6} />;
  return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.6} />;
}

function OdysseyPart({ part, textures }) {
  const [x, y, z] = part.position;
  if (part.geometry === 'sphere') {
    // ONE-WAY MIRROR (Venus Port round, Dec 8): the bow dome
    // is the cockpit glass — a dark mirror from outside, clear
    // from inside. The only glass part on this ship.
    if (part.material === 'glass') {
      return (
        <OneWayMirror position={[x, y, z]}>
          <sphereGeometry args={[part.size.radius, 48, 48]} />
        </OneWayMirror>
      );
    }
    return (
      <mesh position={[x, y, z]}>
        <sphereGeometry args={[part.size.radius, 48, 48]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  if (part.geometry === 'torus') {
    return (
      <mesh position={[x, y, z]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[part.size.radius, part.size.tube, 16, 64]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  if (part.geometry === 'cylinder') {
    return (
      <mesh position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[part.size.radius, part.size.radius, part.size.length, 32]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  if (part.geometry === 'cone') {
    return (
      <mesh position={[x, y, z]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[part.size.radius, part.size.length, 32]} />
        {partMaterial(part, textures)}
      </mesh>
    );
  }
  return (
    <mesh position={[x, y, z]}>
      <boxGeometry args={[part.size.width, part.size.height, part.size.depth]} />
      {partMaterial(part, textures)}
    </mesh>
  );
}

export default function OdysseyShip({ position = [0, 0, 0], scale = 1 }) {
  const ringRef = useRef(null);
  const groupRef = useRef(null);
  // GLOW RULE (Merlin, Dec 8): the hull glow, bow ring, reactor
  // core and exhaust all brighten with distance, up to the one
  // unified maximum — no more per-part intensities.
  useDistanceGlowGroup(groupRef);
  const textures = useShipWrapTextures('astraeus', 'exterior');
  useFrame((state, delta) => {
    if (ringRef.current) ringRef.current.rotation.x += delta * 0.25;
    // BOOSTER FLOW (Venus Port round, Dec 8): the signature
    // graphics stream with their light (the Fortress beacon
    // pattern — the graphic IS the light, its offset scrolls
    // along the flow axis). Exhaust streams aft, the reactor
    // core churns slowly toward the engines. The texture is
    // both map and emissiveMap, so both move together.
    scrollFlowTexture(wrapTextureFor(textures, 'astraeus', 'astraeus-exhaust'), delta, BOOSTER_FLOW['astraeus-exhaust']);
    scrollFlowTexture(wrapTextureFor(textures, 'astraeus', 'astraeus-reactor-core'), delta, BOOSTER_FLOW['astraeus-reactor-core']);
  });
  const rotating = ODYSSEY_PARTS.filter((p) => p.rotates);
  const fixed = ODYSSEY_PARTS.filter((p) => !p.rotates);
  return (
    <group ref={groupRef} position={position} scale={scale}>
      {fixed.map((part) => <OdysseyPart key={part.id} part={part} textures={textures} />)}
      <group ref={ringRef} position={[-20, 0, 0]}>
        {rotating.map((part) => (
          <OdysseyPart key={part.id} part={{ ...part, position: [part.position[0] + 20, part.position[1], part.position[2]] }} textures={textures} />
        ))}
      </group>
      <pointLight color={REACTOR_COLOR} intensity={1.2} distance={160} position={[70, 0, 0]} />
      <pointLight color={EXHAUST_COLOR} intensity={1.6} distance={200} position={[170, 0, 0]} />
    </group>
  );
}
