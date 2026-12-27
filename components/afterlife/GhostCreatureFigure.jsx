'use client';
// Spectral version of killed creature's actual model form
// (Merlin Dec 15 2026) — animated, translucent, never a cone.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ghostFormForSoul } from '@/lib/land-of-the-dead/ghost-form';
import { makeGhostAuraMaterial } from '@/lib/textures/ghost-aura';

export default function GhostCreatureFigure({ soul, seed = 0, material = null }) {
  const form = ghostFormForSoul(soul);
  // A host rendering many figures passes ONE shared material
  // (Land of the Dead, Dec 27 2026 load fix) instead of every
  // figure minting its own material + texture.
  const ownMat = useMemo(() => (material ? null : makeGhostAuraMaterial(THREE, 7 + seed)), [material, seed]);
  const mat = material || ownMat;
  const root = useRef();
  const limbs = useRef([]);
  const reg = (i) => (m) => { limbs.current[i] = m; };
  useFrame((state) => {
    const t = state.clock.elapsedTime + seed * 1.7;
    if (root.current) root.current.position.y = Math.sin(t * 1.4) * 0.12;
    limbs.current.forEach((m, i) => { if (m) m.rotation.x = Math.sin(t * 2.2 + i * 1.6) * 0.45; });
  });
  const M = (props) => <mesh material={mat} {...props} />;
  const humanoid = (armsForward, stone) => (
    <group>
      <M position={[0, 2.35, 0]}><sphereGeometry args={[0.24, 14, 12]} /></M>
      <M position={[0, 1.65, 0]}><capsuleGeometry args={[0.32, 0.75, 6, 12]} /></M>
      {[-1, 1].map((s, i) => (
        <group key={s} ref={reg(i)} position={[s * 0.42, 1.95, 0]} rotation={[armsForward ? -1.2 : 0.15, 0, s * 0.25]}>
          <M position={[0, -0.38, 0]}><capsuleGeometry args={[0.11, 0.55, 4, 8]} /></M>
        </group>
      ))}
      {[-1, 1].map((s, i) => (
        <group key={s} ref={reg(2 + i)} position={[s * 0.18, 1.05, 0]}>
          <M position={[0, -0.45, 0]}><capsuleGeometry args={[0.13, 0.65, 4, 8]} /></M>
        </group>
      ))}
      {stone && <M position={[0, 2.62, 0]}><coneGeometry args={[0.3, 0.35, 8]} /></M>}
    </group>
  );
  const quadruped = (wings) => (
    <group>
      <M position={[0, 1.25, 0]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.48, 1.15, 6, 12]} /></M>
      <group ref={reg(0)} position={[0, 1.55, 0.95]}>
        <M position={[0, 0.25, 0.3]} rotation={[0.7, 0, 0]}><capsuleGeometry args={[0.2, 0.55, 4, 8]} /></M>
        <M position={[0, 0.55, 0.75]} scale={[0.8, 0.8, 1.5]}><sphereGeometry args={[0.34, 14, 12]} /></M>
      </group>
      <group ref={reg(1)} position={[0, 1.35, -1.0]}>
        <M position={[0, 0.1, -0.65]} rotation={[Math.PI / 2 + 0.35, 0, 0]}><capsuleGeometry args={[0.13, 1.0, 4, 8]} /></M>
      </group>
      {[[-0.35, 0.65], [0.35, 0.65], [-0.35, -0.65], [0.35, -0.65]].map(([x, z], i) => (
        <group key={i} ref={reg(2 + i)} position={[x, 0.95, z]}>
          <M position={[0, -0.42, 0]}><capsuleGeometry args={[0.13, 0.6, 4, 8]} /></M>
        </group>
      ))}
      {wings && [-1, 1].map((s, i) => (
        <group key={s} ref={reg(6 + i)} position={[s * 0.4, 1.7, -0.1]} rotation={[0, 0, s * 0.5]}>
          <M position={[s * 0.85, 0.25, 0]} scale={[1.8, 0.55, 0.08]}><sphereGeometry args={[0.62, 12, 8]} /></M>
        </group>
      ))}
    </group>
  );
  return (
    <group ref={root}>
      {form === 'humanoid' && humanoid(false, false)}
      {form === 'zombie' && humanoid(true, false)}
      {form === 'statue' && humanoid(false, true)}
      {form === 'boss' && <group scale={[1.45, 1.45, 1.45]}>{humanoid(false, false)}</group>}
      {(form === 'quadruped' || form === 'creature') && quadruped(false)}
      {(form === 'winged' || form === 'dragon') && quadruped(true)}
      {form === 'xenomorph' && (
        <group>
          {humanoid(false, false)}
          <M position={[0, 2.5, -0.45]} rotation={[Math.PI / 2 + 0.5, 0, 0]} scale={[0.75, 1, 1]}>
            <capsuleGeometry args={[0.22, 0.85, 4, 10]} />
          </M>
          <group ref={reg(8)} position={[0, 1.15, -0.3]}>
            <M position={[0, -0.15, -0.95]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
              <capsuleGeometry args={[0.08, 1.5, 4, 8]} />
            </M>
          </group>
        </group>
      )}
      {form === 'predator' && (
        <group>
          {humanoid(false, false)}
          {[-0.22, -0.08, 0.08, 0.22].map((x, i) => (
            <M key={i} position={[x, 2.15, -0.2]} rotation={[0.35, 0, x * 1.4]}>
              <capsuleGeometry args={[0.045, 0.55, 3, 6]} />
            </M>
          ))}
        </group>
      )}
      {form === 'demogorgon' && (
        <group>
          {humanoid(false, false)}
          {[0, 1, 2, 3, 4].map((i) => (
            <M key={i} position={[Math.cos(i * 1.26) * 0.28, 2.42, Math.sin(i * 1.26) * 0.28]} rotation={[Math.sin(i * 1.26) * 0.8, 0, -Math.cos(i * 1.26) * 0.8]}>
              <coneGeometry args={[0.16, 0.55, 6]} />
            </M>
          ))}
        </group>
      )}
    </group>
  );
}
