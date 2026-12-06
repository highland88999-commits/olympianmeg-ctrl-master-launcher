// components/chain/ChainFx.jsx — THE flaming-chain effect, shared.
// One ChainFx any world can mount (Merlin, Dec 4, 2026: the chain
// is usable anywhere). The Rider's world, Hades, and Hell all render
// THIS component — no world keeps its own copy of the effect.
//
// THE FIRE + PULL SPLIT (Merlin, Dec 5 ~19:43): the effect has two
// phases, carried on the payload as `phase`.
//   phase 'wrap' (the FIRE): the chain extends link by link to its
//     target and coils around it — and HOLDS there. Coil only: no
//     flame shell, no ash, no burst light. The wrap stays on screen
//     until the pull ends it.
//   phase 'burn' (the PULL): the flame shell flows OUTWARD around
//     the coil and dies away with the ash (~3.4 s total) — the enemy
//     is sent to the Lake of Fire and turned to ash at the same
//     moment the pull fires (the hook runs the aftermath in the same
//     tick it raises this phase).
// A payload with no phase reads as 'burn' (the old single-act shape).
//
// The links wear the hot-metal wrap (lib/textures/hot-metal.js);
// the burst cones wear the flame texture (lib/textures/fire.js).
// Both materials load through hooks with the plain shapes as
// fallback — a chain never renders blank or black while a texture
// is in flight.
//
// Props: { chainFx, reduced } — chainFx is the throw payload
// { from: {x,z}, to: {x,z}, targets: [{x,z}], atMs, phase }.
// `reduced` halves the ash motes (low-motion / low-end devices).

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHotMetalTexture, makeHotMetalMaterial, scrollHotMetal } from '@/lib/textures/hot-metal';
import { useFireTexture, makeChainFlameMaterial, scrollFire, chainFlameShell } from '@/lib/textures/fire';

export function ChainFx({ chainFx, reduced }) {
  const startRef = useRef(null);
  const burstLightRef = useRef(null);
  const groupRef = useRef(null);
  const ashRef = useRef(null);
  const burstRefs = useRef([]);
  const hotMetalTex = useHotMetalTexture();
  const fireTex = useFireTexture();
  // The burn is the only phase with flame and ash. A payload with
  // no phase is the old single-act shape — it reads as a burn.
  const burning = !chainFx || chainFx.phase !== 'wrap';
  // Thrown links wear the hot metal when it has landed (extend 0.5,
  // coil 0.9 — the emissive each phase already carried); the burst
  // cones wear the flame texture as a transparent shell.
  const extendChainMat = useMemo(
    () => (hotMetalTex ? makeHotMetalMaterial(THREE, hotMetalTex, { emissiveIntensity: 0.5 }) : null),
    [hotMetalTex],
  );
  const coilChainMat = useMemo(
    () => (hotMetalTex ? makeHotMetalMaterial(THREE, hotMetalTex, { emissiveIntensity: 0.9 }) : null),
    [hotMetalTex],
  );
  const flameMat = useMemo(
    () => (fireTex ? makeChainFlameMaterial(THREE, fireTex) : null),
    [fireTex],
  );
  useEffect(() => {
    startRef.current = null;
  }, [chainFx && chainFx.atMs]);
  // One chain per target: `targets` is the throw's victim list
  // (1 — one chain, one enemy); a lone `to` is the level-0
  // shape, kept for back-compat.
  const targets = useMemo(() => {
    if (!chainFx) return [];
    if (Array.isArray(chainFx.targets) && chainFx.targets.length > 0) return chainFx.targets;
    return chainFx.to ? [chainFx.to] : [];
  }, [chainFx]);
  const ashSeeds = useMemo(() => {
    const arr = [];
    for (const t of targets) {
      for (let i = 0; i < (reduced ? 8 : 16); i += 1) {
        arr.push({
          x: t.x + (Math.random() - 0.5) * 1.6,
          z: t.z + (Math.random() - 0.5) * 1.6,
          y: 1.2 + Math.random() * 1.4,
          fall: 0.8 + Math.random() * 1.2,
        });
      }
    }
    return arr;
  }, [chainFx && chainFx.atMs, targets]);
  useFrame((state, dtRaw) => {
    if (!chainFx || !groupRef.current) return;
    // WRAP phase: the coil holds still — no flame, no ash, nothing
    // burns until the pull. The frame loop only scrolls the metal.
    if (!burning) {
      if (extendChainMat) scrollHotMetal(extendChainMat, Math.min(dtRaw, 0.05), state.clock.elapsedTime);
      if (coilChainMat) scrollHotMetal(coilChainMat, Math.min(dtRaw, 0.05), state.clock.elapsedTime);
      return;
    }
    const t = state.clock.elapsedTime;
    if (startRef.current == null) startRef.current = t;
    const age = t - startRef.current;
    const dt = Math.min(dtRaw, 0.05);
    if (burstLightRef.current) {
      burstLightRef.current.intensity = age >= 1.4 && age < 2.4
        ? 70 * (1 - (age - 1.4) / 1.0)
        : 0;
    }
    // The flame shell flows OUTWARD around the coiled chain during
    // the burst, then dies away with the ash — never an opaque coat.
    const shell = chainFlameShell(age);
    burstRefs.current.forEach((g) => {
      if (g) g.scale.setScalar(shell.scale);
    });
    if (flameMat) {
      scrollFire(flameMat, dt, t);
      flameMat.opacity *= shell.fade;
    }
    if (extendChainMat) scrollHotMetal(extendChainMat, dt, t);
    if (coilChainMat) scrollHotMetal(coilChainMat, dt, t);
    if (ashRef.current) {
      const p = Math.min(1, Math.max(0, (age - 2.4) / 1.0));
      ashRef.current.children.forEach((m, i) => {
        const s = ashSeeds[i];
        if (!s) return;
        m.position.set(s.x, Math.max(0.05, s.y - s.fall * p * 2), s.z);
        if (m.material) m.material.opacity = 0.85 * (1 - p);
      });
    }
  });
  if (!chainFx) return null;
  const from = chainFx.from || { x: 0, z: 0 };
  // Link positions for the extend phase: 14 links along each throw.
  const extendLinks = [];
  targets.forEach((to, ti) => {
    for (let i = 0; i < 14; i += 1) {
      const f = i / 13;
      extendLinks.push({
        x: from.x + (to.x - from.x) * f,
        z: from.z + (to.z - from.z) * f,
        key: `${ti}-${i}`,
      });
    }
  });
  // Helix for the coil phase: 10 links spiralling around each target.
  const coilLinks = [];
  targets.forEach((to, ti) => {
    for (let i = 0; i < 10; i += 1) {
      const a = i * 0.9;
      coilLinks.push({
        x: to.x + Math.cos(a) * 0.9,
        z: to.z + Math.sin(a) * 0.9,
        y: 0.4 + i * 0.2,
        rot: a,
        key: `${ti}-${i}`,
      });
    }
  });
  const burstCones = [
    { x: 0, z: 0, s: 1 },
    { x: 0.7, z: 0.4, s: 0.8 },
    { x: -0.7, z: 0.4, s: 0.8 },
    { x: 0.4, z: -0.7, s: 0.7 },
    { x: -0.4, z: -0.7, s: 0.7 },
  ];
  return (
    <group ref={groupRef}>
      {/* Extend: the chain flies link by link from the walker to
          the target (0.6 s — a blink, so the full line reads as the
          throw), then it coils. */}
      <group>
        {extendLinks.map((l) => (
          <mesh key={l.key} position={[l.x, 1.5, l.z]} rotation={[0.4, 0.2, 1.1]} material={extendChainMat || undefined}>
            <torusGeometry args={[0.22, 0.07, 6, 12]} />
            {!extendChainMat && (
              <meshStandardMaterial color="#3a3a40" metalness={0.8} roughness={0.4} emissive="#ff5a00" emissiveIntensity={0.5} />
            )}
          </mesh>
        ))}
      </group>
      {/* Coil: the helix around the target. In the wrap phase this
          is the whole effect — the chain holds its enemy, unburned,
          until the pull. */}
      <group position={[0, 0, 0]}>
        {coilLinks.map((l) => (
          <mesh key={l.key} position={[l.x, l.y, l.z]} rotation={[Math.PI / 2, 0, l.rot]} material={coilChainMat || undefined}>
            <torusGeometry args={[0.22, 0.07, 6, 12]} />
            {!coilChainMat && (
              <meshStandardMaterial color="#3a3a40" metalness={0.8} roughness={0.4} emissive="#ff5a00" emissiveIntensity={0.9} />
            )}
          </mesh>
        ))}
      </group>
      {/* Flame burst + ash: the BURN phase only. Nothing flames
          while the chain merely holds its enemy. */}
      {burning && (
        <>
          {/* Flame burst: expanding emissive cones + one flashing light
              (one light, on the first target — the mobile light budget).
              One burst per target. */}
          {targets.map((t, ti) => (
            <group key={`burst-${ti}`} position={[t.x, 0, t.z]} ref={(g) => { burstRefs.current[ti] = g; }}>
              {burstCones.map((b, i) => (
                <mesh key={i} position={[b.x, 1.6, b.z]} material={flameMat || undefined}>
                  <coneGeometry args={[0.9 * b.s, 2.6 * b.s, 8]} />
                  {!flameMat && (
                    <meshBasicMaterial color={i === 0 ? '#ffd27a' : '#ff7a1a'} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
                  )}
                </mesh>
              ))}
              {ti === 0 && <pointLight ref={burstLightRef} position={[0, 2.5, 0]} color="#ff7a1a" intensity={0} distance={26} />}
            </group>
          ))}
          {/* Ash: dark motes falling where each target stood. */}
          <group ref={ashRef} position={[0, 0, 0]}>
            {ashSeeds.map((s, i) => (
              <mesh key={i} position={[s.x, s.y, s.z]}>
                <boxGeometry args={[0.12, 0.12, 0.12]} />
                <meshBasicMaterial color="#3a3330" transparent opacity={0.85} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </group>
  );
}
