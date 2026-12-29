// components/chain/ChainFx.jsx — THE flaming-chain effect, shared.
// One ChainFx any world can mount (Merlin, Dec 4, 2026: the chain
// is usable anywhere). The Rider's world, Hades, and Hell all render
// THIS component — no world keeps its own copy of the effect.
//
// PERMANENT + ENDLESS, 300 m, WRAP / BURN / RETRACT (Merlin,
// Dec 22, 2026): the chain extends whatever distance is needed
// (up to 300 m), wraps its target exactly 3 turns, compresses
// tight and holds; on the pull the wrapped end burns with
// character — sparks and ash at the target — the coil burns away,
// and the rest of the chain RETRACTS back to the player and is
// gone. It never stays stuck out (the footage bug this fixes: the
// old effect rendered the full line + coil statically, forever).
// The timing/shape law is chainThrowPlan(distanceM) in
// lib/ghost-rider/chain.js, carried on the payload as `plan`
// (recomputed from the throw distance for old payloads).
//
// THE FIRE + PULL SPLIT (Merlin, Dec 5 ~19:43): two phases.
//   phase 'wrap' (the FIRE): links appear progressively from the
//     player to the target (link count scaled by distance,
//     alternating link planes like a real chain), the coil winds
//     exactly 3 turns around the target, compresses tight, and
//     HOLDS. No flame, no sparks, no ash — nothing burns yet.
//   phase 'burn' (the PULL): the wrapped end burns — bright
//     sparks and ash at the target, flame shell around the coil —
//     the coil burns away link by link, and the line of links
//     retracts: links vanish from the target end back toward the
//     player until none are left. The enemy is sent to the Lake
//     of Fire and turned to ash at the same moment the pull fires
//     (the hook runs the aftermath in the same tick).
// A payload with no phase reads as 'burn' (the old single-act shape).
//
// The links wear the hot-metal wrap (lib/textures/hot-metal.js);
// the burst cones wear the flame texture (lib/textures/fire.js).
// Both materials load through hooks with the plain shapes as
// fallback — a chain never renders blank or black while a texture
// is in flight.
//
// Props: { chainFx, reduced, getOrigin } — chainFx is the throw
// payload { from: {x,y,z,side:'L'}, to, targets, distanceM,
// plan, atMs, phase }. `from` is the FREE (left) hand — the
// primary stays in the right (Merlin, Dec 28). getOrigin, when
// the host passes it, returns the LIVE free-hand position in
// this component's parent space (the character's left-hand
// bone, read after posing) and the line re-anchors to it every
// frame: deployed from the attached hand/arm, attached while
// wrapped, retracting back to that hand — never chest/centre.
// `reduced` halves the ash motes (and sparks).

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useHotMetalTexture, makeHotMetalMaterial, scrollHotMetal } from '@/lib/textures/hot-metal';
import { useFireTexture, makeChainFlameMaterial, scrollFire, chainFlameShell } from '@/lib/textures/fire';
import { chainThrowPlan, CHAIN_WRAP_TURNS, CHAIN_LINK_STYLE, chainLinkWidthM, chainLinkLengthM } from '@/lib/ghost-rider/chain';

// Thinner, sharper, more epic (Merlin, Dec 28 2026 late): every
// link dimension comes from CHAIN_LINK_STYLE in the chain law —
// slim diamond-section ovals, tapered to the tip, denser coil.
const COIL_LINKS_PER_TURN = CHAIN_LINK_STYLE.coilLinksPerTurn;
const COIL_LINK_COUNT = COIL_LINKS_PER_TURN * CHAIN_WRAP_TURNS; // 48
const COIL_RADIUS_LOOSE = CHAIN_LINK_STYLE.coilLooseM;
const COIL_RADIUS_TIGHT = CHAIN_LINK_STYLE.coilTightM;
// Interlocking 1/10-width links (Merlin, Dec 29): thousands of tiny
// threaded ovals render as ONE InstancedMesh per line/coil. Unit
// torus geometry (radius 1, tube ratio) scaled per instance so the
// drawn width/length/tube match the law exactly at any range.
const EXT_TUBE_RATIO = CHAIN_LINK_STYLE.extendTubeM / CHAIN_LINK_STYLE.extendRadiusBaseM;
const COIL_TUBE_RATIO = CHAIN_LINK_STYLE.coilTubeM / CHAIN_LINK_STYLE.coilRadiusM;
const COIL_WIDTH_M = 2 * (CHAIN_LINK_STYLE.coilRadiusM + CHAIN_LINK_STYLE.coilTubeM) * CHAIN_LINK_STYLE.ovalNarrow;
const COIL_LENGTH_M = 2 * (CHAIN_LINK_STYLE.coilRadiusM + CHAIN_LINK_STYLE.coilTubeM) * CHAIN_LINK_STYLE.ovalLong;
const zeroFill = (mesh, count) => {
  if (!mesh) return;
  const m = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i += 1) mesh.setMatrixAt(i, m);
  mesh.instanceMatrix.needsUpdate = true;
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function ChainFx({ chainFx, reduced, getOrigin }) {
  const startRef = useRef(null);
  const burstLightRef = useRef(null);
  const groupRef = useRef(null);
  const ashRef = useRef(null);
  const burstRefs = useRef([]);
  const extendInstRef = useRef(null);
  const coilInstRef = useRef(null);
  const tmpObj = useMemo(() => new THREE.Object3D(), []);
  const sparkRefs = useRef([]);
  const hotMetalTex = useHotMetalTexture();
  const fireTex = useFireTexture();
  // The burn is the only phase with flame, sparks and ash. A payload
  // with no phase is the old single-act shape — it reads as a burn.
  const burning = !chainFx || chainFx.phase !== 'wrap';
  const extendChainMat = useMemo(
    () => (hotMetalTex ? makeHotMetalMaterial(THREE, hotMetalTex, { emissiveIntensity: CHAIN_LINK_STYLE.extendEmissive }) : null),
    [hotMetalTex],
  );
  const coilChainMat = useMemo(
    () => (hotMetalTex ? makeHotMetalMaterial(THREE, hotMetalTex, { emissiveIntensity: CHAIN_LINK_STYLE.coilEmissive }) : null),
    [hotMetalTex],
  );
  const flameMat = useMemo(
    () => (fireTex ? makeChainFlameMaterial(THREE, fireTex) : null),
    [fireTex],
  );
  useEffect(() => {
    startRef.current = null;
  }, [chainFx && chainFx.atMs, chainFx && chainFx.phase]);
  // One chain per target: `targets` is the throw's victim list
  // (1 — one chain, one enemy); a lone `to` is the old shape.
  const targets = useMemo(() => {
    if (!chainFx) return [];
    if (Array.isArray(chainFx.targets) && chainFx.targets.length > 0) return chainFx.targets;
    return chainFx.to ? [chainFx.to] : [];
  }, [chainFx]);
  const from = (chainFx && chainFx.from) || { x: 0, z: 0 };

  // Per-target throw geometry: the plan, the line of links (count
  // scaled by distance, oriented along the throw, alternating
  // planes like real chain links), the 3-turn coil, sparks + ash.
  const chains = useMemo(() => {
    let extendIdx = 0;
    let coilIdx = 0;
    let sparkIdx = 0;
    return targets.map((to, ti) => {
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const dist = Math.hypot(dx, dz);
      const plan = (chainFx && chainFx.plan && ti === 0)
        ? chainFx.plan
        : chainThrowPlan(dist);
      const yaw = Math.atan2(dx, dz);
      const arc = Math.min(1.2, dist * 0.02);
      const extendLinks = [];
      for (let i = 0; i < plan.linkCount; i += 1) {
        const f = plan.linkCount === 1 ? 1 : i / (plan.linkCount - 1);
        extendLinks.push({
          flat: extendIdx,
          f,
          x: from.x + dx * f,
          y: 1.4 + Math.sin(f * Math.PI) * arc,
          z: from.z + dz * f,
          // Alternating link planes, long axis along the throw:
          // even links stand in the throw/vertical plane, odd links
          // lie in the throw/horizontal plane, like a real chain.
          rot: i % 2 === 0
            ? [0, yaw, Math.PI / 2]
            : [Math.PI / 2, yaw, Math.PI / 2],
          key: `x${ti}-${i}`,
        });
        extendIdx += 1;
      }
      // The coil starts on the player side and winds exactly
      // CHAIN_WRAP_TURNS (3) turns up the target.
      const a0 = Math.atan2(from.z - to.z, from.x - to.x);
      const coilLinks = [];
      for (let i = 0; i < COIL_LINK_COUNT; i += 1) {
        coilLinks.push({
          flat: coilIdx,
          angle: a0 + (i / COIL_LINKS_PER_TURN) * Math.PI * 2,
          yBase: 0.35 + (i / (COIL_LINK_COUNT - 1)) * 1.6,
          rot: [Math.PI / 2 + (i % 2) * (Math.PI / 2), 0, -(a0 + (i / COIL_LINKS_PER_TURN) * Math.PI * 2)], // alternating 90-degree planes — threaded
          key: `c${ti}-${i}`,
        });
        coilIdx += 1;
      }
      const sparks = [];
      for (let i = 0; i < (reduced ? 24 : 48); i += 1) {
        const a = Math.random() * Math.PI * 2;
        sparks.push({
          flat: sparkIdx,
          dx: Math.cos(a),
          dz: Math.sin(a),
          speed: 0.7 + Math.random() * 1.8,
          up: 1.2 + Math.random() * 2.2,
          phase: Math.random(),
          rate: 1.6 + Math.random() * 1.8,
          key: `s${ti}-${i}`,
        });
        sparkIdx += 1;
      }
      return { to, dist, plan, extendLinks, coilLinks, sparks };
    });
    // from/targets derive from chainFx; atMs keys a fresh throw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chainFx && chainFx.atMs, targets, reduced]);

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
  }, [chainFx && chainFx.atMs, targets, reduced]);

  useFrame((state, dtRaw) => {
    if (!chainFx || !groupRef.current) return;
    const t = state.clock.elapsedTime;
    if (startRef.current == null) startRef.current = t;
    const age = Math.max(0, t - startRef.current);
    const dt = Math.min(dtRaw, 0.05);
    if (extendChainMat) scrollHotMetal(extendChainMat, dt, t);
    if (coilChainMat) scrollHotMetal(coilChainMat, dt, t);

    const hideExtendFrom = (chain, alive) => {
      const inst = extendInstRef.current;
      if (!inst) return;
      tmpObj.scale.set(0, 0, 0);
      tmpObj.updateMatrix();
      chain.extendLinks.forEach((l, i) => { if (i >= alive) inst.setMatrixAt(l.flat, tmpObj.matrix); });
      inst.instanceMatrix.needsUpdate = true;
    };
    const setCoil = (chain, to, radius, yOf, alive) => {
      const inst = coilInstRef.current;
      if (!inst) return;
      chain.coilLinks.forEach((l, i) => {
        if (i >= alive) {
          tmpObj.scale.set(0, 0, 0);
        } else {
          tmpObj.position.set(to.x + Math.cos(l.angle) * radius, yOf(l), to.z + Math.sin(l.angle) * radius);
          tmpObj.rotation.set(l.rot[0], l.rot[1], l.rot[2]);
          tmpObj.scale.set((COIL_WIDTH_M / 2) / (1 + COIL_TUBE_RATIO), (COIL_LENGTH_M / 2) / (1 + COIL_TUBE_RATIO), CHAIN_LINK_STYLE.coilRadiusM);
        }
        tmpObj.updateMatrix();
        inst.setMatrixAt(l.flat, tmpObj.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    };
    for (const chain of chains) {
      const { plan, to } = chain;
      const extendS = plan.extendMs / 1000;
      const wrapS = plan.wrapMs / 1000;
      const compressS = plan.compressMs / 1000;
      const burnS = plan.burnTipMs / 1000;
      const retractS = plan.retractMs / 1000;

      // ATTACHED ORIGIN: re-anchor the line to the live free
      // hand every frame (bone via getOrigin, else the payload's
      // free-hand from). Link 0 sits ON the hand; the far end
      // meets the coil at hand-to-target height.
      let origin = null;
      if (typeof getOrigin === 'function') {
        try { origin = getOrigin(); } catch { origin = null; }
      }
      if (!origin || !Number.isFinite(origin.x) || !Number.isFinite(origin.z)) origin = from;
      const oy = Number.isFinite(origin.y) ? origin.y : 1.05;
      const odx = to.x - origin.x;
      const odz = to.z - origin.z;
      const odist = Math.hypot(odx, odz);
      const oyaw = Math.atan2(odx, odz);
      const oarc = Math.min(1.2, odist * 0.02);
      const extW = chainLinkWidthM(odist);
      const extL = chainLinkLengthM(odist);
      chain.extendLinks.forEach((l, i) => {
        const inst = extendInstRef.current;
        if (!inst) return;
        tmpObj.position.set(
          origin.x + odx * l.f,
          oy + (1.15 - oy) * l.f + Math.sin(l.f * Math.PI) * oarc,
          origin.z + odz * l.f,
        );
        // Alternating 90-degree planes: each oval threads the next.
        if (i % 2 === 0) tmpObj.rotation.set(0, oyaw, Math.PI / 2);
        else tmpObj.rotation.set(Math.PI / 2, oyaw, Math.PI / 2);
        tmpObj.scale.set(
          (extW / 2) / (1 + EXT_TUBE_RATIO),
          (extL / 2) / (1 + EXT_TUBE_RATIO),
          CHAIN_LINK_STYLE.extendRadiusBaseM,
        );
        tmpObj.updateMatrix();
        inst.setMatrixAt(l.flat, tmpObj.matrix);
      });
      if (extendInstRef.current) extendInstRef.current.instanceMatrix.needsUpdate = true;

      if (!burning) {
        // FIRE: extend progressively player → target, wind the
        // 3-turn coil, compress tight, then hold.
        const extendP = clamp01(age / extendS);
        const extendVisible = Math.floor(extendP * chain.extendLinks.length);
        hideExtendFrom(chain, extendVisible);
        const wrapP = clamp01((age - extendS) / wrapS);
        const coilVisible = Math.floor(wrapP * chain.coilLinks.length);
        const compressP = clamp01((age - extendS - wrapS) / compressS);
        const eased = compressP * compressP * (3 - 2 * compressP);
        const radius = lerp(COIL_RADIUS_LOOSE, COIL_RADIUS_TIGHT, eased);
        setCoil(chain, to, radius, (l) => lerp(l.yBase, 1.15 + (l.yBase - 1.15) * 0.72, eased), coilVisible);
      } else {
        // PULL: the wrapped end burns (sparks + ash), the coil
        // burns away from its tip, and the line retracts — links
        // vanish from the target end back toward the player.
        const burnP = clamp01(age / burnS);
        const coilAlive = Math.floor((1 - burnP) * chain.coilLinks.length);
        setCoil(chain, to, COIL_RADIUS_TIGHT, (l) => 1.15 + (l.yBase - 1.15) * 0.72, coilAlive);
        // Retract overlaps the tail of the burn, so the chain is
        // already pulling home as the last coil link burns away.
        const retractP = clamp01((age - burnS * 0.55) / retractS);
        const extendAlive = Math.floor((1 - retractP) * chain.extendLinks.length);
        hideExtendFrom(chain, extendAlive);
        // Sparks: bright motes bursting off the burning wrapped
        // end while it burns, dying with it.
        chain.sparks.forEach((s) => {
          const m = sparkRefs.current[s.flat];
          if (!m) return;
          if (burnP >= 1) { m.visible = false; return; }
          const life = (age * s.rate + s.phase) % 1;
          m.visible = true;
          m.position.set(
            to.x + s.dx * s.speed * life,
            1.15 + s.up * life - 2.4 * life * life,
            to.z + s.dz * s.speed * life,
          );
          if (m.material) m.material.opacity = (1 - life) * (1 - burnP * 0.6);
        });
      }
    }

    if (!burning) return;
    // Flame shell + burst light, mapped onto the burn/retract
    // timeline (shell expands while the tip burns, dies as the
    // chain retracts).
    const plan0 = chains.length > 0 ? chains[0].plan : chainThrowPlan(0);
    const burnS = plan0.burnTipMs / 1000;
    const retractS = plan0.retractMs / 1000;
    const burnP = clamp01(age / burnS);
    const retractP = clamp01((age - burnS * 0.55) / retractS);
    const shellAge = age <= burnS ? 1.4 + burnP * 1.0 : 2.4 + retractP * 1.0;
    const shell = chainFlameShell(shellAge);
    burstRefs.current.forEach((g) => {
      if (g) g.scale.setScalar(shell.scale);
    });
    if (flameMat) {
      scrollFire(flameMat, dt, t);
      flameMat.opacity = 0.9 * shell.fade; // set, never *= (compounding decay made later burns invisible)
    }
    if (burstLightRef.current) {
      burstLightRef.current.intensity = burnP < 1 ? 70 * (1 - burnP * 0.7) : 0;
    }
    if (ashRef.current) {
      const p = clamp01((age - burnS * 0.35) / (burnS + retractS * 0.5));
      ashRef.current.children.forEach((m, i) => {
        const s = ashSeeds[i];
        if (!s) return;
        m.position.set(s.x, Math.max(0.05, s.y - s.fall * p * 2), s.z);
        if (m.material) m.material.opacity = 0.85 * (1 - p);
      });
    }
  });

  if (!chainFx) return null;
  const totalExtend = chains.reduce((a, c) => a + c.extendLinks.length, 0);
  const totalCoil = chains.reduce((a, c) => a + c.coilLinks.length, 0);
  const burstCones = [
    { x: 0, z: 0, s: 1 },
    { x: 0.7, z: 0.4, s: 0.8 },
    { x: -0.7, z: 0.4, s: 0.8 },
    { x: 0.4, z: -0.7, s: 0.7 },
    { x: -0.4, z: -0.7, s: 0.7 },
  ];
  return (
    <group ref={groupRef}>
      {/* Extend / retract line: small oval links along the throw.
          They appear progressively player → target on the fire,
          and vanish target → player as the chain retracts on the
          pull (visibility is driven in useFrame; they start
          hidden so the full line never flashes in). */}
      {totalExtend > 0 && (
        <instancedMesh
          key={`ext-${chainFx.atMs}-${totalExtend}`}
          ref={(m) => { extendInstRef.current = m; zeroFill(m, totalExtend); }}
          args={[undefined, undefined, totalExtend]}
          frustumCulled={false}
          material={extendChainMat || undefined}
        >
          <torusGeometry args={[1, EXT_TUBE_RATIO, CHAIN_LINK_STYLE.radialSegments, CHAIN_LINK_STYLE.tubularSegments]} />
          {!extendChainMat && (
            <meshStandardMaterial color="#2c2c32" metalness={CHAIN_LINK_STYLE.metalness} roughness={CHAIN_LINK_STYLE.roughness} emissive="#ff6a00" emissiveIntensity={CHAIN_LINK_STYLE.extendEmissive} flatShading />
          )}
        </instancedMesh>
      )}
      {/* Coil: the helix around the target — exactly 3 turns,
          winding on, then compressing tight. In the wrap phase
          this holds its enemy, unburned, until the pull; in the
          burn phase it burns away from the wrapped tip. */}
      {totalCoil > 0 && (
        <instancedMesh
          key={`coil-${chainFx.atMs}-${totalCoil}`}
          ref={(m) => { coilInstRef.current = m; zeroFill(m, totalCoil); }}
          args={[undefined, undefined, totalCoil]}
          frustumCulled={false}
          material={coilChainMat || undefined}
        >
          <torusGeometry args={[1, COIL_TUBE_RATIO, CHAIN_LINK_STYLE.radialSegments, CHAIN_LINK_STYLE.tubularSegments]} />
          {!coilChainMat && (
            <meshStandardMaterial color="#2c2c32" metalness={CHAIN_LINK_STYLE.metalness} roughness={CHAIN_LINK_STYLE.roughness} emissive="#ff6a00" emissiveIntensity={CHAIN_LINK_STYLE.coilEmissive} flatShading />
          )}
        </instancedMesh>
      )}
      {/* Flame burst, sparks + ash: the BURN phase only. Nothing
          flames while the chain merely holds its enemy. */}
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
          {/* Sparks: small bright motes bursting off the burning
              wrapped end (positions/opacity driven in useFrame). */}
          <group>
            {chains.flatMap((chain) => chain.sparks.map((s, i) => (
              <mesh
                key={s.key}
                ref={(m) => { sparkRefs.current[s.flat] = m; }}
                position={[chain.to.x, 1.15, chain.to.z]}
                visible={false}
              >
                <sphereGeometry args={[CHAIN_LINK_STYLE.sparkRadiusM, 6, 6]} />
                <meshBasicMaterial
                  color={i % 2 === 0 ? '#ffd27a' : '#ff7a1a'}
                  transparent
                  opacity={0}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )))}
          </group>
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
