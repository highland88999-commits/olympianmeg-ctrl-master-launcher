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
import { SHIP_EXTERIOR_GLOW, IXION_RING_DECK_GLOW, SHIP_POINT_LIGHTS, BOOSTER_FLOW, scrollFlowTexture } from '../../lib/ships/glow';
import { RunningLights, FarHalo, useExteriorLights } from './ShipGlowFx';
import { useShipWrapTextures, wrapTextureFor } from './shipTextures';
import { shipGlowMaskId } from '../../lib/ships/glow-art';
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
  const mask = textures[shipGlowMaskId(surface)] || null;
  // HULL GLOW: the wrapped hull emits near-white cool (Dec 15
  // boost — was saturated track blue filtering the wrap
  // darker), fog:false like the god planets. The ring-deck
  // passes its own saturated gold glow, so its gold trim line
  // stays a true accent. The blue track torus keeps its own
  // stronger glow below.
  if (!tex) return <meshStandardMaterial {...plain} emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} fog={false} />;
  // The wrap carries the colour; plain's roughness/metalness/side
  // (e.g. DoubleSide on the hollow-wall arcs) still apply.
  return <meshStandardMaterial map={tex} emissiveMap={mask || tex} color="#ffffff" emissive={glow.emissive} emissiveIntensity={glow.emissiveIntensity} roughness={plain.roughness ?? 0.55} metalness={plain.metalness ?? 0.35} side={plain.side} fog={false} />;
}

export default function RotaryShip({ version = 'small', position = [0, 0, 0], scale = 1, launching = false }) {
  const spec = ROTARY_VERSIONS[version] || ROTARY_VERSIONS.small;
  const podRefs = useRef([]);
  const elapsedRef = useRef(0);
  const groupRef = useRef(null);
  const cockpitLightRef = useRef(null);
  const trackLightRef = useRef(null);
  // Physical point lights, distance-gated + nearest-ship cap.
  // Small and long can both be docked — distinct registry ids.
  useExteriorLights(`ixion-${version}`, 'ship', groupRef, [cockpitLightRef, trackLightRef]);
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
        <meshStandardMaterial color="#1c2733" roughness={0.5} metalness={0.3} fog={false} />
      </mesh>
      {/* Hull disc — the main body (added this round; ixion-hull). */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[spec.ringRadius, spec.ringRadius, IXION_HULL_DISC_THICKNESS, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('hull'), { color: '#3a4048', roughness: 0.6, metalness: 0.3 })}
      </mesh>
      {/* Belly underside (added this round; ixion-belly). The four
          soft landing-light discs live in the graphic itself. */}
      <mesh position={[0, -(IXION_HULL_DISC_THICKNESS / 2 + IXION_BELLY_THICKNESS / 2), 0]}>
        <cylinderGeometry args={[spec.ringRadius * 0.92, spec.ringRadius * 0.92, IXION_BELLY_THICKNESS, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('belly'), { color: '#2a2f38', roughness: 0.7, metalness: 0.3 })}
      </mesh>
      {/* Four halls (spokes) from the cockpit out to the ring. */}
      {hallAngles().map((angle, i) => (
        <mesh
          key={`hall-${i}`}
          position={[Math.cos(angle) * (spec.ringRadius / 2), 0, Math.sin(angle) * (spec.ringRadius / 2)]}
          rotation={[0, -angle, 0]}
        >
          <boxGeometry args={[spec.ringRadius, 2.2, spec.hallWidth]} />
          {wrapMaterial(textures, ixionSurfaceForMesh('hall', i), { color: '#3a4048', roughness: 0.6, metalness: 0.3 })}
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
            {wrapMaterial(textures, ixionSurfaceForMesh('hollow-wall'), { color: '#3a4048', roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide })}
          </mesh>
        );
      })}
      {/* Gunmetal panelled hull ring — the outer rim torus IS the
          ring-deck (ixion-ring-deck, gold trim line in the graphic). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.ringRadius, 3.2, 12, 64]} />
        {wrapMaterial(textures, ixionSurfaceForMesh('ring-deck'), { color: '#4a4f57', roughness: 0.55, metalness: 0.35 }, IXION_RING_DECK_GLOW)}
      </mesh>
      {/* Blue glowing energy arcs between the pods (magnetic track).
          The wrap is the dark track beneath; the blue glow stays a
          lighting effect (emissive + emissiveMap). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.podRadius, 0.5, 8, 64]} />
        {trackTex ? (
          <meshStandardMaterial map={trackTex} emissiveMap={trackTex} color="#ffffff" emissive="#3f8cff" emissiveIntensity={1.6} transparent opacity={0.8} fog={false} />
        ) : (
          <meshStandardMaterial color="#3f8cff" emissive="#3f8cff" emissiveIntensity={1.6} transparent opacity={0.8} fog={false} />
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
            {wrapMaterial(textures, ixionSurfaceForMesh('pod', i), { color: '#4a4f57', roughness: 0.55, metalness: 0.35 })}
          </mesh>
          <mesh position={[spec.podLength / 2, 0, 0]}>
            <coneGeometry args={[2, 5, 12]} />
            {wrapMaterial(textures, ixionSurfaceForMesh('pod', i), { color: '#6a7078', roughness: 0.5, metalness: 0.35 })}
          </mesh>
          {launching && (
            <mesh position={[-spec.podLength / 2 - 4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[2.2, 9, 12]} />
              <meshStandardMaterial color="#ff9a3c" emissive="#ff7a1a" emissiveIntensity={2} transparent opacity={0.9} fog={false} />
            </mesh>
          )}
        </group>
      ))}
      {/* Additive track core — the magnetic ring's bright heart
          (Dec 15 boost; the Ixion's engine core is its track). */}
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
        <torusGeometry args={[spec.podRadius, 0.9, 8, 64]} />
        <meshBasicMaterial color="#3f8cff" transparent opacity={0.32} depthWrite={false} fog={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* Running lights: port red / starboard green on the rim,
          white strobe over the cockpit, gold strip around the
          ring-deck edge. Sized from the spec so small and long
          read the same. */}
      <RunningLights
        size={Math.max(0.5, spec.ringRadius * 0.035)}
        points={[
          { position: [-spec.ringRadius, 2, 0], kind: 'port' },
          { position: [spec.ringRadius, 2, 0], kind: 'starboard' },
          { position: [0, spec.cockpitRadius + 3.5, 0], kind: 'strobe' },
          ...Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return {
              position: [Math.cos(a) * (spec.ringRadius + 3.4), 0, Math.sin(a) * (spec.ringRadius + 3.4)],
              kind: 'gold',
              size: Math.max(0.35, spec.ringRadius * 0.025),
            };
          }),
        ]}
      />
      <FarHalo position={[0, 0, 0]} radius={spec.podRadius + 6} color={SHIP_EXTERIOR_GLOW.ixion.halo} />
      {/* Cockpit interior glow + track spill — physical
          intensities since the Dec 15 boost. */}
      <pointLight ref={cockpitLightRef} color="#7fd4ff" intensity={SHIP_POINT_LIGHTS.ixion.cockpit.intensity} distance={SHIP_POINT_LIGHTS.ixion.cockpit.distance} decay={2} position={[0, 4, 0]} />
      <pointLight ref={trackLightRef} color="#3f8cff" intensity={SHIP_POINT_LIGHTS.ixion.track.intensity} distance={SHIP_POINT_LIGHTS.ixion.track.distance} decay={2} position={[0, 0, 0]} />
    </group>
  );
}
