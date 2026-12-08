// components/ships/PlaceusShip.jsx
// PLACEUS — the seed ship, procedural CGI render (ships
// foundation, Merlin Dec 7, 2026).
//
// Renders the lib/ships/seed.js spec with react-three-fiber
// primitives: pointed nose with the dark glass cockpit canopy,
// fat seed hull (mid cylinder + rounded rear sphere), the round
// gold centre disc top and bottom (the pepperoni), rows of round
// glass portholes along both sides, rear jet nozzles with a warm
// glow. No textures, no GLB — procedural CGI per part. Black and
// gold, glass sections showing the decks. Part rotations come
// from the spec (part.rotation) — the nose cone points forward
// (-X), the jet glow points aft (+X).

'use client';

import { SEED_PARTS, SEED_JET_GLOW_COLOR, SEED_GOLD_COLOR } from '../../lib/ships/seed';

function partMaterial(material) {
  if (material === 'glass') {
    return <meshStandardMaterial color="#9fd8ff" transparent opacity={0.35} roughness={0.1} metalness={0.1} />;
  }
  if (material === 'gold') {
    return <meshStandardMaterial color={SEED_GOLD_COLOR} emissive={SEED_GOLD_COLOR} emissiveIntensity={0.35} roughness={0.35} metalness={0.8} />;
  }
  if (material === 'sensor') {
    return <meshStandardMaterial color="#1c2733" emissive="#3f8cff" emissiveIntensity={0.8} roughness={0.4} metalness={0.6} />;
  }
  if (material === 'antenna') {
    return <meshStandardMaterial color="#3a4048" roughness={0.6} metalness={0.6} />;
  }
  if (material === 'jet') {
    return <meshStandardMaterial color="#1a1a1a" roughness={0.9} metalness={0.4} />;
  }
  if (material === 'exhaust-warm') {
    return <meshStandardMaterial color={SEED_JET_GLOW_COLOR} emissive={SEED_JET_GLOW_COLOR} emissiveIntensity={1.2} transparent opacity={0.7} roughness={0.4} />;
  }
  return <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.6} />;
}

function SeedPart({ part }) {
  const [x, y, z] = part.position;
  const rotation = part.rotation || [0, 0, 0];
  if (part.geometry === 'sphere') {
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <sphereGeometry args={[part.size.radius, 32, 32]} />
        {partMaterial(part.material)}
      </mesh>
    );
  }
  if (part.geometry === 'cylinder') {
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <cylinderGeometry args={[part.size.radius, part.size.radius, part.size.height || part.size.length, 32]} />
        {partMaterial(part.material)}
      </mesh>
    );
  }
  if (part.geometry === 'cone') {
    return (
      <mesh position={[x, y, z]} rotation={rotation}>
        <coneGeometry args={[part.size.radius, part.size.length, 32]} />
        {partMaterial(part.material)}
      </mesh>
    );
  }
  return (
    <mesh position={[x, y, z]} rotation={rotation}>
      <boxGeometry args={[part.size.width, part.size.height, part.size.depth]} />
      {partMaterial(part.material)}
    </mesh>
  );
}

export default function PlaceusShip({ position = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {SEED_PARTS.map((part) => <SeedPart key={part.id} part={part} />)}
      {/* Warm interior light spilling from the portholes and the canopy. */}
      <pointLight color="#ffd9a0" intensity={0.5} distance={60} position={[0, 0, 0]} />
      <pointLight color={SEED_JET_GLOW_COLOR} intensity={0.6} distance={40} position={[62, 0, 0]} />
    </group>
  );
}
