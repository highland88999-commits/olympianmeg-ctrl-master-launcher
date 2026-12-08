// components/GlowDistanceDriver.jsx — the per-frame driver for the
// glow brightness rule (Merlin, Dec 8, 2026: everything that glows
// gets brighter as you move away, up to one unified maximum; the
// suns slightly brighter; a minimum floor so nothing goes dark).
//
// One <GlowDistanceDriver /> per Canvas runs a single useFrame that
// updates every registered material (lib/glow-distance.js). The
// hooks below register materials: useDistanceGlowGroup traverses a
// group once (re-running when its deps change) and registers every
// standard material that glows; useDistanceGlowMaterial registers
// one material ref. Both unregister on unmount/cleanup, so a
// removed ship or world never leaves a stale material behind.
// The driver is mounted in the hub Canvas (HomeScene), the Mars 2
// Canvas (Mars2Scene) and the Jupiter 1 Canvas (Jupiter1Scene).
// Sites with their own per-frame emissive loop (Mars 2 borders /
// terrain / dome, the Christmas tree) apply the shared pure
// function in that loop instead of registering here.

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  registerGlowMaterial,
  updateGlowDistances,
} from '../lib/glow-distance';

/** One per Canvas: a single useFrame updates every registered material. */
export function GlowDistanceDriver() {
  useFrame((state) => {
    updateGlowDistances(state.camera.position);
  });
  return null;
}

/**
 * Register every glowing standard material in the whole Canvas
 * scene, anchored to its own mesh (distance is camera to that
 * mesh, not to the world centre). Runs on mount and whenever
 * `deps` change (e.g. a new mine rig is built, so its materials
 * register). Use where the scene is a flat list of children with
 * no single group to traverse (Jupiter 1). Place it AFTER the
 * visual children so its effect runs once their meshes exist.
 * The driver still only ramps a material while it actually glows
 * (emissiveMap set, or a non-black emissive), so a wrap that has
 * not loaded yet never glows early.
 */
export function GlowSceneRegistrar({ deps = [] }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    if (!scene || typeof scene.traverse !== 'function') return undefined;
    const mats = new Map(); // material -> its mesh (the anchor)
    scene.traverse((o) => {
      const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of list) {
        if (m && m.emissiveIntensity !== undefined && !mats.has(m)) mats.set(m, o);
      }
    });
    const offs = [...mats.entries()].map(([m, o]) => registerGlowMaterial(m, o));
    return () => { offs.forEach((off) => off()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, ...deps]);
  return null;
}

/**
 * Register every glowing standard material inside a group. Runs on
 * mount and whenever `deps` change (e.g. the fleet changes, so a
 * newly docked ship's materials register and a removed ship's
 * unregister). The anchor is the group itself — distance is camera
 * to the group's origin, which is the ship/port/world centre.
 * Materials that do not glow yet (a wrap that has not loaded) are
 * left alone by the driver until their emissiveMap lands.
 */
export function useDistanceGlowGroup(groupRef, deps = []) {
  const offsRef = useRef([]);
  useEffect(() => {
    const group = groupRef && groupRef.current;
    if (!group || typeof group.traverse !== 'function') return undefined;
    const mats = [];
    group.traverse((o) => {
      const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of list) {
        if (m && m.emissiveIntensity !== undefined && !mats.includes(m)) mats.push(m);
      }
    });
    const offs = mats.map((m) => registerGlowMaterial(m, group));
    offsRef.current = offs;
    return () => {
      offs.forEach((off) => off());
      offsRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupRef, ...deps]);
  return offsRef;
}

/**
 * Register one material (a ref) with an anchor (a mesh/group ref,
 * a {x,y,z} position, or a function returning one). `opts.sun`
 * marks a sun material (its colour is scaled, not its emissive).
 */
export function useDistanceGlowMaterial(materialRef, anchorRef, opts = {}) {
  useEffect(() => {
    const m = materialRef && materialRef.current;
    if (!m) return undefined;
    const anchor = anchorRef && anchorRef.current ? anchorRef.current : anchorRef;
    return registerGlowMaterial(m, anchor, opts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materialRef, anchorRef]);
}
