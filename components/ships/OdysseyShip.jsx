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
import { SHIP_EXTERIOR_GLOW, SHIP_POINT_LIGHTS, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { RunningLights, FarHalo, EngineCore, useExteriorLights } from './ShipGlowFx';
import { astraeusSurfaceForPart } from '../../lib/ships/wraps';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import { shipGlowMaskId } from '../../lib/ships/glow-art';
import OneWayMirror from './OneWayMirror';

function partMaterial(part, textures) {
  const surface = astraeusSurfaceForPart(part.id);
  const tex = wrapTextureFor(textures, 'astraeus', surface);
  const mask = textures[shipGlowMaskId(surface)] || null;
  // Real glass (bow dome) never takes a texture — and a catalog
  // miss falls back to the plain procedural colour below.
  if (part.material === 'glass') {
    return <meshStandardMaterial color="#9fd8ff" transparent opacity={0.35} roughness={0.1} metalness={0.1} fog={false} />;
  }
  if (part.material === 'bow-ring') {
    if (!tex) return <meshStandardMaterial color={BOW_RING_COLOR} emissive={BOW_RING_COLOR} emissiveIntensity={1.6} roughness={0.4} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={BOW_RING_COLOR} emissiveIntensity={1.6} roughness={0.4} fog={false} />;
  }
  if (part.material === 'reactor') {
    if (!tex) return <meshStandardMaterial color={REACTOR_COLOR} emissive={REACTOR_COLOR} emissiveIntensity={1.8} roughness={0.4} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={REACTOR_COLOR} emissiveIntensity={1.8} roughness={0.4} fog={false} />;
  }
  if (part.material === 'exhaust') {
    if (!tex) return <meshStandardMaterial color={EXHAUST_COLOR} emissive={EXHAUST_COLOR} emissiveIntensity={2.2} transparent opacity={0.85} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={EXHAUST_COLOR} emissiveIntensity={2.2} transparent opacity={0.85} fog={false} />;
  }
  // HULL GLOW: the plain hull wraps emit near-white warm
  // (Dec 15 boost — was saturated amber-orange filtering the
  // wrap darker) so the graphic reads true, fog:false like
  // the god planets, metalness 0.6 -> 0.3 (no env map: high
  // metalness read near-black). The accent parts above
  // (bow-ring, reactor, exhaust) keep their saturated emissive
  // on the unified ramp; the glass dome stays real glass.
  const glow = SHIP_EXTERIOR_GLOW.astraeus;
  if (!tex) return <meshStandardMaterial color="#2a2f38" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.3} fog={false} />;
  return <meshStandardMaterial map={tex} emissiveMap={mask || tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={0.7} metalness={0.3} fog={false} />;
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

// Running lights (Dec 15 boost): port red (-Z, house
// convention) / starboard green on the forward hull and the
// habitat ring, white strobes at the bow and engine ring, a
// gold strip along the spine. Local units (ship is 340 long,
// docked at scale 0.2).
const ASTRAEUS_RUNNING_LIGHTS = [
  { position: [-105, 10, -18], kind: 'port' },
  { position: [-20, 30, -36], kind: 'port' },
  { position: [-105, 10, 18], kind: 'starboard' },
  { position: [-20, 30, 36], kind: 'starboard' },
  { position: [-186, 0, 0], kind: 'strobe' },
  { position: [140, 38, 0], kind: 'strobe' },
  ...[-80, -40, 0, 40, 80, 120].map((x) => ({ position: [x, 5, 0], kind: 'gold', size: 1.4 })),
];

export default function OdysseyShip({ position = [0, 0, 0], scale = 1 }) {
  const ringRef = useRef(null);
  const groupRef = useRef(null);
  const reactorLightRef = useRef(null);
  const exhaustLightRef = useRef(null);
  // Physical point lights, distance-gated + nearest-ship cap
  // (lib/ships/glow.js exterior gate).
  useExteriorLights('astraeus', 'ship', groupRef, [reactorLightRef, exhaustLightRef]);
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
      {/* Additive cores: the reactor's orange heart and the
          blue exhaust's bright centre (Dec 15 boost). */}
      <EngineCore position={[72, 0, 0]} rotation={[0, 0, -Math.PI / 2]} radius={11} length={58} color={REACTOR_COLOR} opacity={0.4} phase={1.3} />
      <EngineCore position={[170, 0, 0]} rotation={[0, 0, -Math.PI / 2]} radius={12} length={42} color={EXHAUST_COLOR} opacity={0.55} />
      <RunningLights points={ASTRAEUS_RUNNING_LIGHTS} size={2.2} />
      <FarHalo position={[0, 0, 0]} radius={70} color={SHIP_EXTERIOR_GLOW.astraeus.halo} />
      <pointLight ref={reactorLightRef} color={REACTOR_COLOR} intensity={SHIP_POINT_LIGHTS.astraeus.reactor.intensity} distance={SHIP_POINT_LIGHTS.astraeus.reactor.distance} decay={2} position={[70, 0, 0]} />
      <pointLight ref={exhaustLightRef} color={EXHAUST_COLOR} intensity={SHIP_POINT_LIGHTS.astraeus.exhaust.intensity} distance={SHIP_POINT_LIGHTS.astraeus.exhaust.distance} decay={2} position={[170, 0, 0]} />
    </group>
  );
}
