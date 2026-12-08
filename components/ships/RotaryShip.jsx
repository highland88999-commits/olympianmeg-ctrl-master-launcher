// components/ships/RotaryShip.jsx
// CIRCULAR ROTARY-PROPULSION SHIP — procedural CGI render (Blade
// Runner / spacecraft push, Merlin Dec 6, 2026).
//
// Renders the lib/ships/rotary.js spec: fixed glass-dome cockpit
// in the center (does NOT rotate), four halls (spokes) from the
// cockpit out to the ring, gunmetal panelled hull, and the exterior
// layer — four giant curved propeller pods that ORBIT CLOCKWISE
// around the hull on a magnetic track. The pods keep FIXED
// orientation (they do not spin on their own axis); blue glowing
// energy arcs run between them; rocket flames show on launch.
// Small version = in-system solar ship (tower launch); long version
// = interstellar (Venus port launch).
//
// WRAPS (interiors/consoles round, Dec 8): every exterior mesh
// wears its wrap-plan graphic through texturePath() + useTexture
// (one load per ship). Halls -> ixion-hall-1..4, pods ->
// ixion-pod-1..4 (shared graphics), the outer rim torus IS the
// ring-deck (ixion-ring-deck), the track torus keeps its blue glow
// arc AND takes the ixion-track wrap beneath it. The cockpit dome
// is real glass and never gets a texture.
//
// MISSING GEOMETRY, ADDED THIS ROUND (in scope — wraps only go on
// geometry that exists): the hull disc (ixion-hull), the belly
// underside (ixion-belly), and the hollow-wall inner faces — open
// arc shells at the rim in the gap sectors between halls, where
// the wall meets the open space (ixion-hollow-wall). The disc is
// thin (1.6 m) so the hollow sectors still read open above and
// below it. The wireframe torus overlay is REMOVED — the rim torus
// now wears the ring-deck wrap instead of a debug wireframe.

'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useDistanceGlowGroup } from '../GlowDistanceDriver';
import { ROTARY_VERSIONS, POD_COUNT, podAngleAt, hallAngles } from '../../lib/ships/rotary';
import { ixionSurfaceForMesh } from '../../lib/ships/wraps';
import { SHIP_EXTERIOR_GLOW, IXION_RING_DECK_GLOW, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import OneWayMirror from './OneWayMirror';

/** Hull disc thickness (m) — thin, so the hollow sectors between
 *  the halls still read open above and below it. */
export const IXION_HULL_DISC_THICKNESS = 1.6;

/** Belly underside thickness (m), just below the hull disc. */
export const IXION_BELLY_THICKNESS = 0.6;

/** Hollow-wall arc width (radians) — the inner face in each gap
 *  sector between two halls, at the rim. */
export const IXION_HOLLOW_ARC = Math.PI / 3;

function wrapMaterial(textures, surface, plain, glow = SHIP_EXTERIOR_GLOW.ixion) {
  const tex = wrapTextureFor(textures, 'ixion', surface);
  // HULL GLOW (Venus Port round, Dec 8): the wrapped hull emits
  // the ship's track blue at low intensity — the wrap is the
  // surface, the glow is the light. The ring-deck passes its
  // own gold glow, so its gold trim line glows gold, not blue.
  // The blue track torus keeps its own stronger glow below.
  if (!tex) return <meshStandardMaterial {...plain} emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} />;
  // The wrap carries the colour; plain's roughness/metalness/side
  // (e.g. DoubleSide on the hollow-wall arcs) still apply.
  return <meshStandardMaterial map={tex} emissiveMap={tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={plain.roughness ?? 0.55} metalness={plain.metalness ?? 0.7} side={plain.side} />;
}

export default function RotaryShip({ version = 'small', position = [0, 0, 0], scale = 1, launching = false }) {
  const spec = ROTARY_VERSIONS[version] || ROTARY_VERSIONS.small;
  const podRefs = useRef([]);
  const elapsedRef = useRef(0);
  const groupRef = useRef(null);
  // GLOW RULE (Merlin, Dec 8): the hull glow and the blue track
  // brighten with distance, up to the one unified maximum.
  useDistanceGlowGroup(groupRef);
  const textures = useShipWrapTextures('ixion', 'exterior');

  useFrame((state, delta) => {
    elapsedRef.current += delta;
    const t = elapsedRef.current;
    // BOOSTER FLOW (Venus Port round, Dec 8): the blue track
    // streams WITH the pods (the Fortress beacon pattern).
    // The rate matches the pod orbit exactly (one pattern lap
    // per pod orbit), so the graphic and the pods travel
    // together, never against each other.
    scrollFlowTexture(trackTex, delta, BOOSTER_FLOW['ixion-track']);
    for (let i = 0; i < POD_COUNT; i++) {
      const pod = podRefs.current[i];
      if (!pod) continue;
      const angle = podAngleAt(t, i);
      pod.position.set(Math.cos(angle) * spec.podRadius, 0, Math.sin(angle) * spec.podRadius);
      // Fixed orientation — the pod orbits like a planet around a
      // star; it never spins on its own axis.
      pod.rotation.set(0, 0, 0);
    }
  });

  const trackTex = wrapTextureFor(textures, 'ixion', ixionSurfaceForMesh('track'));

  return (
    <group ref={groupRef} position={position} scale={scale}>
      {/* Fixed glass-dome cockpit in the center — it does NOT rotate.
          ONE-WAY MIRROR (Venus Port round, Dec 8): a dark mirror
          oval from outside, clear glass from inside — the design
          brief already names it so (surface-assignments.md).
          No texture, ever. */}
      <OneWayMirror position={[0, 2, 0]}>
        <sphereGeometry args={[spec.cockpitRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </OneWayMirror>
      {/* Cockpit consoles + pilot seat (inside the dome). Plain — the
          interior console wears its wrap in the interior scene. */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[spec.cockpitRadius * 0.7, spec.cockpitRadius * 0.8, 1.2, 16]} />
        <meshStandardMaterial color="#1c2733" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* Hull disc — the main body (added this round; ixion-hull). */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[spec.ringRadius, spec.ringRadius, IXION_HULL_DISC_THICKNESS, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('hull'), { color: '#3a4048', roughness: 0.6, metalness: 0.6 })}
      </mesh>
      {/* Belly underside (added this round; ixion-belly). The four
          soft landing-light discs live in the graphic itself. */}
      <mesh position={[0, -(IXION_HULL_DISC_THICKNESS / 2 + IXION_BELLY_THICKNESS / 2), 0]}>
        <cylinderGeometry args={[spec.ringRadius * 0.92, spec.ringRadius * 0.92, IXION_BELLY_THICKNESS, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('belly'), { color: '#2a2f38', roughness: 0.7, metalness: 0.6 })}
      </mesh>
      {/* Four halls (spokes) from the cockpit out to the ring. */}
      {hallAngles().map((angle, i) => (
        <mesh
          key={`hall-${i}`}
          position={[Math.cos(angle) * (spec.ringRadius / 2), 0, Math.sin(angle) * (spec.ringRadius / 2)]}
          rotation={[0, -angle, 0]}
        >
          <boxGeometry args={[spec.ringRadius, 2.2, spec.hallWidth]} />
          {wrapMaterial(textures, ixionSurfaceForMesh('hall', i), { color: '#3a4048', roughness: 0.6, metalness: 0.6 })}
        </mesh>
      ))}
      {/* Hollow-wall inner faces (added this round): open arc shells
          at the rim in the gap sectors between halls, where the wall
          meets the open space. Cylinder theta: x = r sin(theta),
          z = r cos(theta), so a plan angle a sits at theta PI/2 - a. */}
      {hallAngles().map((angle, i) => {
        const gapAngle = angle + Math.PI / 4;
        const thetaStart = Math.PI / 2 - gapAngle - IXION_HOLLOW_ARC / 2;
        return (
          <mesh key={`hollow-${i}`} position={[0, 0, 0]}>
            <cylinderGeometry args={[spec.ringRadius, spec.ringRadius, 2.2, 32, 1, true, thetaStart, IXION_HOLLOW_ARC]} />
            {wrapMaterial(textures, ixionSurfaceForMesh('hollow-wall'), { color: '#3a4048', roughness: 0.6, metalness: 0.6, side: THREE.DoubleSide })}
          </mesh>
        );
      })}
      {/* Gunmetal panelled hull ring — the outer rim torus IS the
          ring-deck (ixion-ring-deck, gold trim line in the graphic). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.ringRadius, 3.2, 12, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('ring-deck'), { color: '#4a4f57', roughness: 0.55, metalness: 0.7 }, IXION_RING_DECK_GLOW)}
      </mesh>
      {/* Blue glowing energy arcs between the pods (magnetic track).
          The wrap is the dark track beneath; the blue glow stays a
          lighting effect (emissive + emissiveMap). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.podRadius, 0.5, 8, 64]} />
        {trackTex ? (
          <meshStandardMaterial map={trackTex} emissiveMap={trackTex} color="#ffffff" emissive="#3f8cff" emissiveIntensity={1.6} transparent opacity={0.8} />
        ) : (
          <meshStandardMaterial color="#3f8cff" emissive="#3f8cff" emissiveIntensity={1.6} transparent opacity={0.8} />
        )}
      </mesh>
      {/* Four propeller pods on the magnetic track — no physical connection. */}
      {Array.from({ length: POD_COUNT }, (_, i) => (
        <group
          key={`pod-${i}`}
          ref={(el) => { podRefs.current[i] = el; }}
          position={[spec.podRadius, 0, 0]}
        >
          <mesh>
            <boxGeometry args={[spec.podLength, 2.4, 4]} />
            {wrapMaterial(textures, ixionSurfaceForMesh('pod', i), { color: '#4a4f57', roughness: 0.55, metalness: 0.7 })}
          </mesh>
          <mesh position={[spec.podLength / 2, 0, 0]}>
            <coneGeometry args={[2, 5, 12]} />
            {wrapMaterial(textures, ixionSurfaceForMesh('pod', i), { color: '#6a7078', roughness: 0.5, metalness: 0.7 })}
          </mesh>
          {launching && (
            <mesh position={[-spec.podLength / 2 - 4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[2.2, 9, 12]} />
              <meshStandardMaterial color="#ff9a3c" emissive="#ff7a1a" emissiveIntensity={2} transparent opacity={0.9} />
            </mesh>
          )}
        </group>
      ))}
      {/* Cockpit interior glow — consoles and screens. */}
      <pointLight color="#7fd4ff" intensity={0.5} distance={spec.ringRadius * 2} position={[0, 4, 0]} />
      <pointLight color="#3f8cff" intensity={0.5} distance={spec.podRadius * 2} position={[0, 0, 0]} />
    </group>
  );
}
