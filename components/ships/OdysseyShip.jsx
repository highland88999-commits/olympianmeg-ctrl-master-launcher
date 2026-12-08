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
// colour, so a graphic never blanks a mesh.

'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ODYSSEY_PARTS, EXHAUST_COLOR, REACTOR_COLOR, BOW_RING_COLOR } from '../../lib/ships/odyssey';
import { astraeusSurfaceForPart } from '../../lib/ships/wraps';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';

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
  if (!tex) return <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.6} />;
  return <meshStandardMaterial map={tex} color="#ffffff" roughness={0.7} metalness={0.6} />;
}

function OdysseyPart({ part, textures }) {
  const [x, y, z] = part.position;
  if (part.geometry === 'sphere') {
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
  const textures = useShipWrapTextures('astraeus', 'exterior');
  useFrame((state, delta) => {
    if (ringRef.current) ringRef.current.rotation.x += delta * 0.25;
  });
  const rotating = ODYSSEY_PARTS.filter((p) => p.rotates);
  const fixed = ODYSSEY_PARTS.filter((p) => !p.rotates);
  return (
    <group position={position} scale={scale}>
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
