// lib/textures/lava-rock.js — the lava-rock wraps for the Rider's world (Merlin, Dec 4, 2026).
// Pure module + one hook: takes THREE + a TextureLoader so node tests can stub both.
// (The hook itself uses React, like lib/portal/gold-texture.js.)
//
//   WALLS: black cracked rock, glowing orange lava/runes.
//   FLOORS: black lava-cracked rock, glowing orange cracks.
//   Database entries 'ghost-rider-lava-walls' + 'ghost-rider-lava-floors'
//   (lib/textures/catalog.js).
//
//   LIGHT PASSING BEHIND THE IMAGE (his words, Dec 4 ~22:52): the
//   lava cracks must ILLUMINATE as if lit from underneath — the lava
//   flowing under the rock, not paint on top of it. Built as: the
//   photo is BOTH the map AND the emissiveMap of a MeshStandardMaterial,
//   emissive white — so the bright orange cracks glow at their own
//   colour while the near-black rock emits ~nothing. The same texture
//   instance drives both slots, so the glow stays registered on the
//   cracks. Same shape as the sibling hell realms (Hell + Hades floors
//   already use map + emissiveMap + emissive '#ffffff' —
//   lib/portal/realm-surfaces.js FLOOR_EMISSIVE_INTENSITY 0.5).
//
//   FLOWING UNDERNEATH: the shared texture offset drifts slowly, so
//   the glow crawls under the rock — walls flow DOWN (offset.y rises;
//   the mirror of the fire helper, which scrolls UP by falling
//   offset.y), floors flow ACROSS (offset.x rises). The emissive
//   breathes at ~1 Hz, ±12% — the same living-light calibration as
//   the fire flicker. Both motions are pure functions of (dt, timeS),
//   so they are testable (see scrollLava).
//
//   MIRRORED IN EVERY EDGE (standing wrap rule): MirroredRepeatWrapping
//   on S and T, so the photo tiles edge to edge with no seam.

import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { texturePath } from './catalog.js';

/** Lava-rock walls wrap image (database entry 'ghost-rider-lava-walls'). */
export const LAVA_WALLS_MAP = texturePath('ghost-rider-lava-walls');

/** Lava-cracked floors wrap image (database entry 'ghost-rider-lava-floors'). */
export const LAVA_FLOORS_MAP = texturePath('ghost-rider-lava-floors');

/** Emissive colour: white — the image itself is the light (sibling hell realms' pattern). */
export const LAVA_EMISSIVE = '#ffffff';

/** Base glow strength (sibling realms' floor constant is 0.5). */
export const LAVA_EMISSIVE_INTENSITY = 0.5;

/** Flow drift, texture-offset units per second (Hell's river drifts 0.012). */
export const LAVA_FLOW_SPEED = 0.012;

/** Glow pulse: ~1 Hz, ±12% around the base (same calibration as the fire flicker). */
export const LAVA_PULSE_SPEED = 6;
export const LAVA_PULSE_AMPLITUDE = 0.12;

/** Walls flow DOWN: offset.y rises (fire scrolls UP by falling offset.y — this is the mirror). */
export const LAVA_WALL_FLOW = { x: 0, y: LAVA_FLOW_SPEED };

/** Floors flow ACROSS: offset.x rises. */
export const LAVA_FLOOR_FLOW = { x: LAVA_FLOW_SPEED, y: 0 };

/**
 * Floor tile scale: the streaming ground samples the old 800 m disc's
 * UVs, so the texture's own repeat is the tile size — 800 / repeat
 * metres per tile. The canvas floor this photo replaces tiled at
 * (6,6) (world3d.js groundTexture), ~133 m a tile; the lava photo
 * matches it, so the crack network reads at the density the world
 * already wore. (Probe-caught Dec 5 ~06:0x UTC: at the loader
 * default (1,1) one tile spanned the whole disc, the cracks sat
 * ~100 m apart, and the near floor read as plain dark rock.)
 */
export const LAVA_FLOOR_REPEAT = 6;

// Module-level cache: one load per texture path per session, however
// many surfaces ask (same shape as the gold hook).
const lavaTextureCache = new Map();

/**
 * useLavaTexture(mapPath) — the lava-rock texture for a path, or null
 * until it lands. Null is the honest "not yet" — callers fall back to
 * their procedural surface so nothing ever goes blank.
 */
export function useLavaTexture(mapPath) {
  const [tex, setTex] = useState(() => lavaTextureCache.get(mapPath) || null);

  useEffect(() => {
    if (lavaTextureCache.has(mapPath)) {
      setTex(lavaTextureCache.get(mapPath));
      return undefined;
    }
    let live = true;
    new THREE.TextureLoader().load(mapPath, (loaded) => {
      configureLavaTexture(THREE, loaded);
      lavaTextureCache.set(mapPath, loaded);
      if (live) setTex(loaded);
    });
    return () => {
      live = false;
    };
  }, [mapPath]);

  return tex;
}

// One place that dresses a loaded lava texture for its surface:
// sRGB colour, mirrored in every edge, tiled at the surface's repeat
// (the floor default matches the canvas floor's (6,6)). The hook and
// the material builder both route through here, so the wrap can never
// drift between the two paths. `repeat` is a number (square tile) or
// an {x, y} pair — the Hermes mall borders tile (18,1) on the beams
// and (1,7) on the posts, so a square-only repeat would flatten the
// spiral back to (6,6) (push-all-4 merge fix, Dec 5 2026).
export function configureLavaTexture(THREE, texture, { repeat = LAVA_FLOOR_REPEAT } = {}) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.wrapT = THREE.MirroredRepeatWrapping;
  if (typeof repeat === 'number') texture.repeat.set(repeat, repeat);
  else texture.repeat.set(repeat.x, repeat.y);
  return texture;
}

// Build one lava-rock material from a loaded texture: the same
// instance is both map and emissiveMap, so the glow never detaches
// from the cracks it lights.
export function makeLavaRockMaterial(THREE, texture, { emissiveIntensity = LAVA_EMISSIVE_INTENSITY, repeat = LAVA_FLOOR_REPEAT } = {}) {
  configureLavaTexture(THREE, texture, { repeat });
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: LAVA_EMISSIVE,
    emissiveIntensity,
    roughness: 0.9,
    metalness: 0,
  });
}

// Animate the lava: drift the shared texture offset so the glow
// crawls under the rock — the lava flowing underneath — and breathe
// the emissive so it pulses. `flow` is {x, y} in offset units/s:
// walls flow DOWN, floors flow ACROSS (see LAVA_WALL_FLOW /
// LAVA_FLOOR_FLOW). No-ops on a null material or a material with no
// emissiveMap (not yet loaded), so callers can run it every frame.
export function scrollLava(material, dt, timeS, flow = LAVA_FLOOR_FLOW) {
  if (!material || !material.emissiveMap) return;
  const tex = material.emissiveMap;
  tex.offset.x = (((tex.offset.x + flow.x * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + flow.y * dt) % 1) + 1) % 1;
  material.emissiveIntensity =
    LAVA_EMISSIVE_INTENSITY * (1 + LAVA_PULSE_AMPLITUDE * Math.sin(timeS * LAVA_PULSE_SPEED));
}
