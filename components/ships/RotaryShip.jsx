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

'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ROTARY_VERSIONS, POD_COUNT, podAngleAt, hallAngles } from '../../lib/ships/rotary';

export default function RotaryShip({ version = 'small', position = [0, 0, 0], scale = 1, launching = false }) {
  const spec = ROTARY_VERSIONS[version] || ROTARY_VERSIONS.small;
  const podRefs = useRef([]);
  const elapsedRef = useRef(0);

  useFrame((state, delta) => {
    elapsedRef.current += delta;
    const t = elapsedRef.current;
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

  return (
    <group position={position} scale={scale}>
      {/* Fixed glass-dome cockpit in the center — it does NOT rotate. */}
      <mesh position={[0, 2, 0]}>
        <sphereGeometry args={[spec.cockpitRadius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#9fd8ff" transparent opacity={0.4} roughness={0.1} metalness={0.1} />
      </mesh>
      {/* Cockpit consoles + pilot seat (inside the dome). */}
      <mesh position={[0, 0.8, 0]}>
        <cylinderGeometry args={[spec.cockpitRadius * 0.7, spec.cockpitRadius * 0.8, 1.2, 16]} />
        <meshStandardMaterial color="#1c2733" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* Four halls (spokes) from the cockpit out to the ring. */}
      {hallAngles().map((angle, i) => (
        <mesh
          key={`hall-${i}`}
          position={[Math.cos(angle) * (spec.ringRadius / 2), 0, Math.sin(angle) * (spec.ringRadius / 2)]}
          rotation={[0, -angle, 0]}
        >
          <boxGeometry args={[spec.ringRadius, 2.2, spec.hallWidth]} />
          <meshStandardMaterial color="#3a4048" roughness={0.6} metalness={0.6} />
        </mesh>
      ))}
      {/* Gunmetal panelled hull ring. */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.ringRadius, 3.2, 12, 64]} />
        <meshStandardMaterial color="#4a4f57" roughness={0.55} metalness={0.7} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.ringRadius, 3.4, 8, 64]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.6} wireframe />
      </mesh>
      {/* Blue glowing energy arcs between the pods (magnetic track). */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[spec.podRadius, 0.5, 8, 64]} />
        <meshStandardMaterial color="#3f8cff" emissive="#3f8cff" emissiveIntensity={1.6} transparent opacity={0.8} />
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
            <meshStandardMaterial color="#4a4f57" roughness={0.55} metalness={0.7} />
          </mesh>
          <mesh position={[spec.podLength / 2, 0, 0]}>
            <coneGeometry args={[2, 5, 12]} />
            <meshStandardMaterial color="#6a7078" roughness={0.5} metalness={0.7} />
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
