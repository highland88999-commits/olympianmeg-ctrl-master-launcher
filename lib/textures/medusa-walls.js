// lib/textures/medusa-walls.js — Medusa's lair walls wrap (Merlin,
// Dec 4, 2026). Pure module: takes THREE + a TextureLoader so node
// tests can stub both.
//
// Dark wall of coiled snakes — a wrap FOR the standing stonework of
// Medusa's lair in the Nether Realm (Hades, app/nether-realm/
// world3d.js MedusaLair): the pillar ring + entrance gate. Merlin's
// photo, Dec 4: "Her walls, same mirrored concept."
//
// HONEST NOTE: the lair itself has NO walls, by design — it is a
// marked disc, not a walled room, so the walker can always step back
// out (lib/nether-realm/medusa.js, lib/nether-realm/world.js, and
// the scene's own comment). Building a wall ring would break the
// lair's law AND the no-barriers law. So the texture lives on the
// lair's standing stonework — its pillars + gate — not on a new
// structure. If Merlin wants actual walls, that is a new structure
// + a law change, on his word.
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule — the texture
//     tiles mirrored on S and T so it runs on seamlessly, no seams.
//     Repeat (2, 2) is the starting point (pillars ~8 m tall,
//     ~6.6 m around) — the probe decides if it needs tuning.
//   LIGHT MAKES IT FEEL ALIVE: the light plays across the stone.
//     The texture drifts very slowly (WALLS_SCROLL_X /
//     WALLS_SCROLL_Y offset units per second — the acid-pools rate)
//     under the fixed lair light. The photo itself carries the
//     dark, so the material colour goes white — the old near-black
//     #101a12 tint would crush the dark photo to unreadable.
//     Roughness 0.9 matches the stonework today.

import { texturePath } from './catalog.js';

/** Lair walls wrap image (database entry 'medusa-lair-walls'). */
export const WALLS_MAP = texturePath('medusa-lair-walls');

/** Roughness matches the lair stonework today. */
export const WALLS_ROUGHNESS = 0.9;

/** Repeat for the pillars + gate (starting point — probe decides). */
export const WALLS_REPEAT = 2;

/** Very slow drift: the light plays across the stone (acid-pools rate). */
export const WALLS_SCROLL_X = 0.01;
export const WALLS_SCROLL_Y = 0.008;

// Load the lair-walls texture, mirrored in every edge, at the given repeat.
export function makeLairWallsTexture(THREE, loader, repeat = WALLS_REPEAT) {
  const tex = loader.load(WALLS_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

// Build one lair-walls material (a pillar or gate stone). The photo
// carries the dark, so the colour stays white.
export function makeLairWallsMaterial(THREE, loader, repeat = WALLS_REPEAT) {
  return new THREE.MeshStandardMaterial({
    map: makeLairWallsTexture(THREE, loader, repeat),
    color: 0xffffff,
    roughness: WALLS_ROUGHNESS,
    metalness: 0,
  });
}

// Animate the walls: drift the texture very slowly, so the light
// plays across the stone. Pure in (dt): the offset advances and
// wraps into [0, 1).
export function scrollLairWalls(tex, dt) {
  if (!tex || !tex.offset) return;
  tex.offset.x = (((tex.offset.x + WALLS_SCROLL_X * dt) % 1) + 1) % 1;
  tex.offset.y = (((tex.offset.y + WALLS_SCROLL_Y * dt) % 1) + 1) % 1;
}
