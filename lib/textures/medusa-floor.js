// lib/textures/medusa-floor.js — Medusa's lair floor wrap (Merlin,
// Dec 4, 2026). Pure module: takes THREE + a TextureLoader so node
// tests can stub both.
//
// Dark stone floor with Medusa faces and coiled snakes — a wrap FOR
// the chamber floor of Medusa's lair in the Nether Realm (Hades,
// app/nether-realm/world3d.js MedusaLair). Merlin's photo, Dec 4:
// "Floor texture for medusas layer (mitred - connect the image edge
// to edge)." "Mitred" is his word for MIRRORED — the image connects
// edge to edge, tiling seamlessly with no seam where it repeats.
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams.
//     Repeat (5, 5) matches the old procedural floor's tile scale:
//     each tile 16 m across the 80 m floor.
//   LIGHT MAKES IT FEEL ALIVE: the light plays across the stone.
//     The texture drifts very slowly (FLOOR_SCROLL_X /
//     FLOOR_SCROLL_Y offset units per second — the acid-pools rate)
//     under the fixed lair light. The floor material keeps its
//     existing props (emissiveMap = the photo, emissive LAIR_GREEN
//     0.35, color white, roughness 1) — only the map source changes.

import { texturePath } from './catalog.js';

/** Lair floor wrap image (database entry 'medusa-lair-floor'). */
export const FLOOR_MAP = texturePath('medusa-lair-floor');

/** Repeat for the chamber floor: one tile per 16 m (as before). */
export const FLOOR_REPEAT = 5;

/** Very slow drift: the light plays across the stone (acid-pools rate). */
export const FLOOR_SCROLL_X = 0.01;
export const FLOOR_SCROLL_Y = 0.008;

// Load the lair-floor texture, mirrored in every edge, at the given repeat.
export function makeLairFloorTexture(THREE, loader, repeat = FLOOR_REPEAT) {
  const tex = loader.load(FLOOR_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Animate the floor: drift the texture very slowly, so the light
// plays across the stone. Pure in (dt): the offset advances and
// wraps into [0, 1).
export function scrollLairFloor(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + FLOOR_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + FLOOR_SCROLL_Y * dt) % 1) + 1) % 1;
}
