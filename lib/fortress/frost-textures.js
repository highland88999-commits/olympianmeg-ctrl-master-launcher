// lib/fortress/frost-textures.js — Merlin's frosted-ice images as texture
// maps (Dec 2, 2026). Pure module: takes THREE + a TextureLoader so node
// tests can stub both. No DOM of its own.
//
// The paths come from the texture database (lib/textures/catalog.js) —
// the world engine reads textures through texturePath(id), never a bare
// '/images/...' string in world code. The constants below are the
// Fortress's aliases for its database entries, so the world code keeps
// its readable names while the catalog stays the single source of truth.
//
//   crystals (Dec 2 ~02:44): the first image, fern frost, ice blue,
//     faint rainbow glints, star sparkles.
//   floor + walls (Dec 2 ~02:48–02:49): the second image, the same frost
//     look in a different crop. The floor is this image now — it
//     REPLACES the earlier cracks-and-snow-drifts procedural plan, and
//     the walls (mountain faces) wear it too. The portal arches and
//     their video faces are untouched; they stand against the wrapped
//     walls.
//   blue light (Dec 2 ~02:52): the third image, deep blue with bright
//     cyan vertical streaks — see lib/fortress/blue-light.js for the
//     mirror/stack/scroll setup.
//   snow (Dec 2 ~02:58): the fourth image, white snow with soft drifts
//     and feathery frost — the snow peak caps over the mountains and
//     the shells over the near shards (components/fortress/
//     WinterPortals.jsx). The floor keeps the frosted-ice wrap; this
//     is for the snow only.
//   mountain sides (Dec 2 ~02:58, final: BLUE ROCK): the rock
//     underneath on every spire and shard, with the snow caps as the
//     ice layer over the peaks. Granite then obsidian were ordered
//     and superseded within the minute; both are saved in the
//     database as alternates, neither is used here.
//
// STANDING WRAP RULE (Dec 2 ~03:12): every wrap texture is MIRRORED
// IN EVERY EDGE (MirroredRepeatWrapping on S and T) so it tiles
// seamlessly with no visible seams — "Doing that creates an endless
// feel" (his words). frostTexture applies it to every texture it
// loads; the blue light and fire helpers already did.
//
// Assets live in the texture database (public/textures/fortress/ and
// public/textures/rock/), hardlinked from Merlin's files — the
// originals are never edited in place.

import { texturePath } from '../textures/catalog.js';

/** Crystal wrap image (first image Merlin sent). */
export const CRYSTAL_FROST_IMAGE = texturePath('fortress-crystal-frost');

/** Floor + wall wrap image (second image Merlin sent). */
export const FLOOR_WALL_FROST_IMAGE = texturePath('fortress-frost-floor-walls');

/** Blue-light wrap image (third image Merlin sent, Dec 2 ~02:52):
 *  deep blue with bright cyan vertical streaks falling like rain. */
export const BLUE_LIGHT_IMAGE = texturePath('fortress-blue-light');

/** Snow image (fourth image Merlin sent, Dec 2 ~02:58): white snow,
 *  soft drifts, feathery frost crystals. */
export const SNOW_IMAGE = texturePath('fortress-snow');

/** Mountain-side rock image (Dec 2 ~02:58, final: BLUE ROCK): dark
 *  blue-grey layered rock with pale stone bands. */
export const MOUNTAIN_BLUE_ROCK_IMAGE = texturePath('fortress-mountain-blue-rock');

// Repeat for the unbounded ice plain (r 420): one tile per 140 m, so the
// fern fronds read at walking scale instead of tiling into mush.
export const ICE_PLAIN_REPEAT = 6;
// The crystal-floor disc top (r 15) wears the image once, whole.
export const FLOOR_DISC_REPEAT = 1;
// Mountain cones wear the image once around.
export const WALL_REPEAT = 1;
// Snow shells tile the snow image four times around and four up, so
// the drift bands read at walking scale on a mountain instead of
// stretching one close-up across the whole face (at 2 the coat read
// as a flat pale cone — the drifts were too big and soft to see).
export const SNOW_SHELL_REPEAT = 4;

// Load an image texture, mirrored in every edge (the standing wrap
// rule, Dec 2 ~03:12). `loader` is a THREE.TextureLoader (or a stub
// with a load(url) method in tests).
export function frostTexture(THREE, loader, url, repeat) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}
