// components/ships/OneWayMirror.jsx
// ONE-WAY MIRROR COCKPIT GLASS (Venus Port round, Merlin Dec 8,
// 2026 — "you CANNOT see in through it from outside, but you CAN
// see out from inside").
//
// Two shells sharing the children's geometry (the canopy shape):
//   · outer shell — FrontSide, opaque dark mirror (metalness 0.9,
//     roughness 0.12, near-black #0d131a): from outside you see a
//     smooth dark mirror that reflects the sky and stars; you
//     cannot see in. It is culled from inside (FrontSide shows
//     only front faces), so it never blocks the view out.
//   · inner shell — BackSide, transparent (opacity 0.12, pale
//     #9fd8ff), scaled 0.99 so it never z-fights the outer shell:
//     from inside you see out through it, clear. It is culled from
//     outside (BackSide shows only back faces, and the opaque outer
//     shell occludes its far wall by depth), so it never veils the
//     mirror.
// fog:false on both shells (Dec 15 visual boost — exterior
// ship materials never take hub fog, like the god planets).
// The outer shell keeps metalness 0.9: it IS a mirror, the one
// deliberate exception to the hull metalness drop.
// A mirror is a MATERIAL, not a wrap: no texture, ever — the
// design brief already names the Ixion canopy a one-way mirror
// (surface-assignments.md), and Merlin's order extends it to all
// three cockpits (the brief's Astraeus dome "clear glass" and
// Placeus canopy "dark glass" are superseded by that order).
// The consoles' glass screens stay clear until pressed — this
// component is only for the cockpit canopy, never for a console.

'use client';

import * as THREE from 'three';

export default function OneWayMirror({ position = [0, 0, 0], rotation = [0, 0, 0], children }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Outer shell: the dark mirror the hub sees. */}
      <mesh>
        {children}
        <meshStandardMaterial color="#0d131a" metalness={0.9} roughness={0.12} side={THREE.FrontSide} fog={false} />
      </mesh>
      {/* Inner shell: the clear glass the cockpit sees out through. */}
      <mesh scale={0.99}>
        {children}
        <meshStandardMaterial color="#9fd8ff" transparent opacity={0.12} roughness={0.1} metalness={0.1} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
    </group>
  );
}
