// lib/glow-distance.js — THE GLOW BRIGHTNESS RULE (Merlin, Dec 8, 2026).
//
// "Make it so that everything that glows gets brighter as you move
// away from it up to a maximum brightness and make sure their
// brightness all matches except the suns (those should be slightly
// brighter than everything else)."
// "Everything should have a minimum brightness right?" — yes: a
// minimum brightness floor, so nothing ever goes fully dark.
//
// ONE shared function for every glowing thing. No more per-thing
// intensities (0.6 here, 0.85 there, 0.3 elsewhere) — every emissive
// material ramps from the same unified minimum up close to the same
// unified maximum far away, so their brightness matches at every
// distance. The suns ramp on the same curve, multiplied slightly
// brighter at every distance (floor and max alike).
//
// NUMBERS (build-side calls — Merlin's to correct):
//   GLOW_MIN = 0.6 — the unified minimum / near value.
//   GLOW_MAX = 1.0 — the unified maximum / far value.
//   GLOW_NEAR_DIST_M = 25 — closer than 25 m, the minimum.
//   GLOW_FAR_DIST_M = 250 — farther than 250 m, the maximum.
//   GLOW_SUN_MULTIPLIER = 1.25 — the suns are 1.25x the unified
//     values at every distance (floor 0.75, max 1.25).
//   AMBIENT_FLOOR = 0.1 — a dedicated neutral-white ambient light
//     (intensity 0.1) in each Canvas in scope, so surfaces that
//     never glow never render pitch black. An ambient floor, NOT
//     glow: those surfaces still do not emit light and still do
//     not glow.
//
// HOW IT WORKS:
//   distanceGlowIntensity(distanceM, baseIntensity, isSun):
//   - baseIntensity <= 0 → 0. OFF STAYS OFF. This preserves the
//     Mars 2 night gating: the terrain glow and the outpost dome
//     are 0 by day and stay 0 by day at any distance; they only
//     ramp at night, when their base is > 0.
//   - Otherwise → lerp(MIN, MAX, smoothstep(25, 250, d)), with
//     the sun multiplier on both ends for suns.
//   - The base intensity is only an on/off gate now — the VALUE
//     comes from the unified ramp. Close-range looks change where
//     a site's old value differed from 0.6 (ships 0.3 → 0.6,
//     Jupiter 1 0.85 → 0.6, drone gold 1.6 → 0.6, god satellites
//     0.12 → 0.6, Mars 2 borders at day 0.25 → 0.6). At far
//     distance everything matches at 1.0 (suns 1.25).
//
// MECHANISM (cheap — one loop, no per-frame allocation):
//   A module-level registry: registerGlowMaterial(material, anchor)
//   / unregisterGlowMaterial(material). The anchor is an Object3D
//   (a mesh or group ref); distance is camera → anchor world
//   position, computed into ONE shared temp vector. One
//   <GlowDistanceDriver /> per Canvas runs a single useFrame that
//   calls updateGlowDistances(camera.position). Sites that already
//   have a per-frame loop updating emissive (Mars 2 borders /
//   terrain / dome, the Christmas tree) apply the shared pure
//   function inside that existing loop instead of registering.
//   The registry only touches MeshStandardMaterials (materials
//   with emissiveIntensity); basic materials are already
//   full-bright and have nothing to ramp. A registered material
//   is only ramped while it actually glows — it must have an
//   emissiveMap set or a non-black emissive colour — so a wrap
//   that has not loaded yet (plain fallback, no emissiveMap)
//   never glows early.
//
// BEACON SPRITES (ships/planets glow round, Dec 15, 2026): a
// small/far planet also wears a camera-facing radial-gradient
// sprite (shared texture, additive, fog:false, depthWrite:false,
// depthTest:true — the planet body occludes its centre, the halo
// reads around the limb), tinted the planet's glow colour. The
// sprite is a second registry entry type (registerGlowBeacon),
// updated in this same driver loop — no per-planet useFrame.
// Scale = max(2.6R, 0.026 x distance) capped at 8R, so the halo
// holds a minimum angular size as the planet shrinks with
// distance; opacity = 0.35 x glowDistanceT(distance), so it is
// invisible up close and full strength past the far ramp point.
// (2.6 / 0.026 / 8 / 0.35 are build-side derived numbers from the
// round plan — Merlin's to correct from his phone.)
//
// Pure, node-safe: the components and the tests share the math.
// No three.js here — the registry holds material/anchor objects
// opaquely and only calls the duck-typed methods it needs
// (getWorldPosition, emissive.getHex). The React driver lives in
// components/GlowDistanceDriver.jsx (it needs useFrame).

/** The unified minimum brightness — every glowing thing reads this up close. */
export const GLOW_MIN = 0.6;

/** The unified maximum brightness — every glowing thing reads this far away. */
export const GLOW_MAX = 1.0;

/** Closer than this, the minimum. */
export const GLOW_NEAR_DIST_M = 25;

/** Farther than this, the maximum. */
export const GLOW_FAR_DIST_M = 250;

/** The suns are this much brighter than everything else, at every distance. */
export const GLOW_SUN_MULTIPLIER = 1.25;

/** The ambient floor for surfaces that never glow: a neutral-white
 *  ambient light at this intensity in each Canvas in scope, so
 *  nothing ever renders pitch black. */
export const AMBIENT_FLOOR = 0.1;

function clamp01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

/** Smoothstep 0..1 between the near and far distances. */
export function glowDistanceT(distanceM) {
  const d = Number(distanceM);
  if (!Number.isFinite(d)) return 0;
  if (d <= GLOW_NEAR_DIST_M) return 0;
  if (d >= GLOW_FAR_DIST_M) return 1;
  const t = (d - GLOW_NEAR_DIST_M) / (GLOW_FAR_DIST_M - GLOW_NEAR_DIST_M);
  return t * t * (3 - 2 * t);
}

/**
 * The unified glow brightness for a glowing thing at a distance.
 * `baseIntensity` is only an on/off gate: <= 0 means the thing is
 * off (Mars 2 night-gated glow by day) and stays 0 at any distance.
 * Otherwise the value comes from the unified ramp — the base is
 * NOT carried into the result, so every glowing thing matches.
 * `isSun` multiplies both ends by GLOW_SUN_MULTIPLIER, so the
 * suns are slightly brighter than everything else at every
 * distance (floor 0.75, max 1.25).
 */
export function distanceGlowIntensity(distanceM, baseIntensity, isSun = false) {
  const base = Number(baseIntensity);
  if (!Number.isFinite(base) || base <= 0) return 0;
  const t = glowDistanceT(distanceM);
  const min = isSun ? GLOW_MIN * GLOW_SUN_MULTIPLIER : GLOW_MIN;
  const max = isSun ? GLOW_MAX * GLOW_SUN_MULTIPLIER : GLOW_MAX;
  return min + (max - min) * t;
}

/**
 * The colour scale for a sun's basic material at a distance.
 * The sun is unlit (full-bright already), so its brightness is a
 * colour multiplier: the same ramp as everything else, times the
 * sun multiplier — 0.75 up close, 1.25 far away. The sun never
 * drops below its floor and never exceeds its max.
 */
export function sunColorScale(distanceM) {
  return distanceGlowIntensity(distanceM, 1, true);
}

/** Beacon sprite minimum width, in planet radii (2.6R). */
export const BEACON_MIN_SCALE_R = 2.6;

/** Beacon sprite width as a fraction of camera distance, once
 *  that exceeds the 2.6R floor — a constant angular size. */
export const BEACON_DIST_FACTOR = 0.026;

/** Beacon sprite maximum width, in planet radii (8R cap). */
export const BEACON_MAX_SCALE_R = 8;

/** Beacon sprite opacity at full ramp (times glowDistanceT). */
export const BEACON_MAX_OPACITY = 0.35;

/**
 * Beacon sprite width (world units) for a planet of `radius` at
 * `distanceM`: max(2.6R, 0.026 x distance), capped at 8R.
 * Invalid radius/distance reads as the floor for a valid radius,
 * 0 for an invalid one (no sprite to scale).
 */
export function beaconScale(radius, distanceM) {
  const r = Number(radius);
  if (!Number.isFinite(r) || r <= 0) return 0;
  const d = Number(distanceM);
  const byDistance = Number.isFinite(d) && d > 0 ? BEACON_DIST_FACTOR * d : 0;
  return Math.min(BEACON_MAX_SCALE_R * r, Math.max(BEACON_MIN_SCALE_R * r, byDistance));
}

/** Beacon sprite opacity at a distance: 0 up close, 0.35 far. */
export function beaconOpacity(distanceM) {
  return BEACON_MAX_OPACITY * glowDistanceT(distanceM);
}

/** The ambient-light intensity floor for a Canvas (never below this). */
export function ambientFloorIntensity(existing) {
  const n = Number(existing);
  if (!Number.isFinite(n)) return AMBIENT_FLOOR;
  return Math.max(n, AMBIENT_FLOOR);
}

// ── registry ─────────────────────────────────────────────────────────
// One shared temp vector for the distance math — no allocation per
// frame, no allocation per material. (A plain {x,y,z} object with
// setFromMatrixPosition, so three's getWorldPosition can write
// into it without this lib importing three: setFromMatrixPosition
// reads the translation column of the matrix, exactly as
// THREE.Vector3 does. Node stubs may ignore the target and return
// a plain {x,y,z} instead — both shapes are handled below.)

const _tmp = {
  x: 0, y: 0, z: 0,
  setFromMatrixPosition(m) {
    const e = m.elements;
    this.x = e[12]; this.y = e[13]; this.z = e[14];
    return this;
  },
};

function anchorWorldPosition(anchor, out) {
  if (!anchor) return null;
  if (typeof anchor.getWorldPosition === 'function') {
    // An Object3D (mesh/group ref): three writes into a Vector3.
    // Pass a duck-typed target so node stubs work too.
    const v = anchor.getWorldPosition(out);
    if (v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
      out.x = v.x; out.y = v.y; out.z = v.z;
      return out;
    }
    return null;
  }
  if (Number.isFinite(anchor.x) && Number.isFinite(anchor.y) && Number.isFinite(anchor.z)) {
    out.x = anchor.x; out.y = anchor.y; out.z = anchor.z;
    return out;
  }
  if (typeof anchor === 'function') {
    const p = anchor();
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
      out.x = p.x; out.y = p.y; out.z = p.z;
      return out;
    }
  }
  return null;
}

function materialGlows(material, entry) {
  if (!material) return false;
  // A beacon sprite always updates (its opacity ramps from 0).
  if (entry && entry.beacon) return !!(material.material && material.scale);
  const isSun = entry ? !!entry.sun : false;
  const isColorScale = entry ? !!entry.colorScale : false;
  // A sun / colour-scaled basic material always glows (its colour is
  // the light). The colour path scales the colour, it never touches
  // an emissive.
  if (isSun || isColorScale) return !!material.color;
  // Only standard materials carry emissiveIntensity. Basic
  // materials are already full-bright and have nothing to ramp.
  if (material.emissiveIntensity === undefined) return false;
  // A wrap that has not loaded yet has no emissiveMap; a plain
  // fallback with a black emissive does not glow either. Either
  // an emissiveMap or a non-black emissive colour means it glows.
  if (material.emissiveMap) return true;
  if (material.emissive && typeof material.emissive.getHex === 'function') {
    return material.emissive.getHex() !== 0;
  }
  return false;
}

/** The registry: material -> { anchor, sun }. Keyed by material so
 *  a re-registration overwrites instead of duplicating. */
const _registry = new Map();

/**
 * Register a glowing material for the distance rule. `anchor` is
 * the Object3D the distance is measured to (a mesh or group ref),
 * a {x,y,z} position, or a function returning one. `sun` marks a
 * sun material (its colour is scaled instead of its emissive, with
 * the sun multiplier). `colorScale` marks a basic material whose
 * colour is scaled by the SAME unified ramp WITHOUT the sun
 * multiplier — the billboard faces (Dec 9, 2026): a basic material
 * renders its texture's exact pixels from every angle (no lighting,
 * no specular to wash it out), and the colour scale keeps it on the
 * shared 0.6 -> 1.0 ramp so it matches the planets at every
 * distance. Returns an unregister function. Safe to call in a
 * browser only (the driver runs inside the Canvas); the pure math
 * above is what node tests exercise.
 */
export function registerGlowMaterial(material, anchor, opts = {}) {
  if (!material) return () => {};
  // A sun / colour-scaled basic material registers on its colour.
  // Everything else must be a standard material.
  if (opts.sun || opts.colorScale) {
    if (!material.color) return () => {};
  } else if (material.emissiveIntensity === undefined) {
    return () => {};
  }
  // First registration wins: a ship's own hook (child effects run
  // before a parent's) registers its materials with the ship as the
  // anchor; a later traversal of the port group must not overwrite
  // that with the port as the anchor. The unsubscribe only removes
  // the entry this call created, never someone else's.
  if (_registry.has(material)) return () => {};
  const entry = { anchor: anchor || null, sun: !!opts.sun, colorScale: !!opts.colorScale };
  _registry.set(material, entry);
  return () => { if (_registry.get(material) === entry) _registry.delete(material); };
}

/**
 * Register a planet beacon sprite for the distance rule. The
 * sprite is duck-typed ({ material: { opacity }, scale: { set } })
 * so this lib stays three-free; `anchor` is measured exactly like
 * a material entry's (usually the sprite itself, sitting at the
 * planet centre). `radius` is the planet radius the scale law
 * reads. First registration wins, same as materials. Returns an
 * unregister function.
 */
export function registerGlowBeacon(sprite, anchor, radius) {
  if (!sprite || !sprite.material || !sprite.scale) return () => {};
  const r = Number(radius);
  if (!Number.isFinite(r) || r <= 0) return () => {};
  if (_registry.has(sprite)) return () => {};
  const entry = { anchor: anchor || sprite, beacon: true, radius: r };
  _registry.set(sprite, entry);
  return () => { if (_registry.get(sprite) === entry) _registry.delete(sprite); };
}

/** Remove a material from the registry (e.g. on unmount). */
export function unregisterGlowMaterial(material) {
  if (!material) return;
  _registry.delete(material);
}

/** How many materials are registered (for tests / diagnostics). */
export function registeredGlowCount() {
  return _registry.size;
}

/** Clear the registry (tests only — never call from a component). */
export function clearGlowRegistry() {
  _registry.clear();
}

/**
 * Update every registered material for a camera position. One
 * call per frame, from the Canvas driver's useFrame. `camera`
 * is {x,y,z} (state.camera.position). No allocation: distances
 * go through the shared temp vector. Materials that do not glow
 * yet (wrap not loaded, black emissive) are left untouched.
 */
export function updateGlowDistances(camera) {
  if (!camera || !Number.isFinite(camera.x)) return;
  for (const [material, entry] of _registry) {
    if (!materialGlows(material, entry)) continue;
    const pos = anchorWorldPosition(entry.anchor, _tmp);
    if (!pos) continue;
    const dx = camera.x - pos.x;
    const dy = camera.y - pos.y;
    const dz = camera.z - pos.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (entry.beacon) {
      const s = beaconScale(entry.radius, d);
      material.material.opacity = beaconOpacity(d);
      if (typeof material.scale.set === 'function') material.scale.set(s, s, 1);
      continue;
    }
    if (entry.sun || entry.colorScale) {
      // A sun's / colour-scaled basic material: scale its colour.
      // The base colour is stored on the entry the first time we
      // see it. Suns use the sun multiplier (sunColorScale); a
      // colour-scaled face uses the plain unified ramp, so it
      // matches the planets at every distance.
      if (!entry.baseColor && material.color) {
        entry.baseColor = { r: material.color.r, g: material.color.g, b: material.color.b };
      }
      if (entry.baseColor && material.color && typeof material.color.setRGB === 'function') {
        const s = entry.sun ? sunColorScale(d) : distanceGlowIntensity(d, 1);
        material.color.setRGB(
          Math.min(entry.baseColor.r * s, 2),
          Math.min(entry.baseColor.g * s, 2),
          Math.min(entry.baseColor.b * s, 2),
        );
      }
      continue;
    }
    material.emissiveIntensity = distanceGlowIntensity(d, 1);
  }
}
