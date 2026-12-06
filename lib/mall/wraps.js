// lib/mall/wraps.js — the Hermes Mall's texture wraps (Merlin, Dec 3).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// The mall's black space — the flat-coloured shopfronts, the gaps
// between them, the dark store interiors — is wrapped in the house
// rock textures (lib/textures/catalog.js), mirrored on every edge
// by the standing wrap rule, with the light animating slowly across
// them (living light). The cycle runs through the four dark rocks
// that fit the neon mall: obsidian, granite, grey-green, and the
// fortress mountain blue rock — dark enough to keep the neon the
// star, textured enough that nothing reads as a black void.
//
// The texture INDEX for a building comes from lib/mall/layout.js
// (storefrontTextureIndex / infillTextureIndex); this module maps
// the index to a catalog id and loads it mirrored.

import { texturePath } from '../textures/catalog.js';

/** The wall cycle, in order: the four dark rocks that fit the neon mall. */
export const MALL_WALL_TEXTURE_IDS = Object.freeze([
  'rock-obsidian',
  'rock-granite',
  'rock-grey-green',
  'fortress-mountain-blue-rock',
]);

/** The catalog id for a wall-cycle index (wraps defensively). */
export function wallTextureId(index) {
  const ids = MALL_WALL_TEXTURE_IDS;
  return ids[((index % ids.length) + ids.length) % ids.length];
}

/** The public path for a wall-cycle index. */
export function wallTexturePath(index) {
  return texturePath(wallTextureId(index));
}

/** How many times the wall texture tiles across one building face (x) and up it (y). */
export const MALL_WALL_TEXTURE_REPEAT = Object.freeze({ x: 2, y: 1 });

/** Living-light drift for the wall wraps, texture-offset units per second. */
export const MALL_WALL_DRIFT = Object.freeze({ x: 0.008, y: 0.005 });

/** Living-light drift for the mall sky (nebula), texture-offset units per second. */
export const MALL_SKY_DRIFT = Object.freeze({ x: 0.004, y: 0.003 });

/**
 * Load a wall texture mirrored on both edges (the standing wrap rule:
 * every wrap is mirrored in every edge), tiled `repeat` times.
 * Follows the house frostTexture pattern exactly (no colour-space
 * override — the Fortress wraps don't set one either).
 * `loader` is a THREE.TextureLoader (or a stub in node tests).
 * Returns the texture; the caller keeps it and drifts it with
 * scrollTexture below.
 */
export function mallWallTexture(THREE, loader, url, repeat = MALL_WALL_TEXTURE_REPEAT) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  return tex;
}

/**
 * Scroll one texture's offset by its drift rate — the living light.
 * The offset wraps mod 1 so the drift loops forever without growing.
 */
export function scrollTexture(tex, dt, rate) {
  tex.offset.x = (tex.offset.x + rate.x * dt) % 1;
  tex.offset.y = (tex.offset.y + rate.y * dt) % 1;
}

// ---------------------------------------------------------------------------
// The concourse floor (Merlin, Dec 4 ~23:02): his gold-streaks photo —
// gold vertical light streaks on a dark ground — as the mall floor.
// One texture instance, tiled per segment and copied across every
// streamed floor segment (the floor stream shares one material and
// one geometry); never one giant stretched texture, never a texture
// per tile. The streaks scroll AWAY from the user, down the corridor.
// ---------------------------------------------------------------------------

/** The catalog id of the Hermes Mall concourse floor texture. */
export const MALL_FLOOR_TEXTURE_ID = 'hermes-mall-gold-floor';

/** The public path for the mall floor texture (through the catalog, never a bare string). */
export function mallFloorTexturePath() {
  return texturePath(MALL_FLOOR_TEXTURE_ID);
}

/**
 * How many times the floor texture tiles across one floor segment:
 * 7 across the 60 m width, 6 along each 52 m segment — one instance
 * per tile, copied across the tiles. Each tile is ~8.6 m square, so
 * the portrait photo reads near-square on the floor.
 */
export const MALL_FLOOR_TEXTURE_REPEAT = Object.freeze({ x: 7, y: 6 });

/**
 * Living-light drift for the mall floor, texture-offset units per second.
 * The y rate is NEGATIVE on purpose — that is the away-from-the-user
 * direction. The floor plane is rotated x=-PI/2, so the texture's V
 * axis runs down the corridor toward -Z (the spawn faces -Z, layout.js
 * MALL_SPAWN), and a decreasing offset.y moves the sampled pattern
 * toward +V, i.e. toward -Z: away from where the user stands. x stays
 * 0 — the streaks run down the corridor, they never drift sideways
 * across it. At 0.02 units/s one tile (~8.7 m) passes every 50 s.
 */
export const MALL_FLOOR_DRIFT = Object.freeze({ x: 0, y: -0.02 });

/**
 * Load the mall floor texture mirrored on both edges (the standing wrap
 * rule: every wrap is mirrored in every edge), tiled by
 * MALL_FLOOR_TEXTURE_REPEAT. Follows the house mallWallTexture pattern;
 * sets SRGBColorSpace because this is a photo texture (the old
 * procedural floor canvas set it too, and the ceiling video texture
 * sets it) — a JPEG is sRGB-encoded, and without the decode the gold
 * reads dark. `loader` is a THREE.TextureLoader (or a stub in node
 * tests). Returns the texture; the caller keeps it and drifts it with
 * scrollTexture + MALL_FLOOR_DRIFT.
 */
export function mallFloorTexture(THREE, loader, url, repeat = MALL_FLOOR_TEXTURE_REPEAT) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// The magenta borders (Merlin, Dec 4 ~23:23): the neon frames around every
// storefront frontage wear the Rider's lava-crack graphic — the same image
// as the Rider's world floors (one graphic, two uses; catalog entry
// 'ghost-rider-lava-floors'). The lava spirals around each frame: up the
// left post, across the top beam, down the right post, in one slow
// continuous loop. The light effect is the Rider's (lib/textures/
// lava-rock.js, shared verbatim): the photo is both map and emissiveMap,
// so the cracks illuminate like lava flowing underneath.
// ---------------------------------------------------------------------------

/** The catalog id of the lava-crack border texture (the Rider's floors image). */
export const MALL_BORDER_TEXTURE_ID = 'ghost-rider-lava-floors';

/** The public path for the border texture (through the catalog, never a bare string). */
export function mallBorderTexturePath() {
  return texturePath(MALL_BORDER_TEXTURE_ID);
}

/**
 * How many times the border texture tiles: beams tile 18x along their
 * 18.6 m length (one ~1 m tile per repeat) and once across their 0.25 m
 * width; posts tile once across their 0.25 m width and 7x up their
 * 7.2 m height (one ~1 m tile per repeat). One tile is ~1 m on both,
 * so the crack scale matches between beams and posts. The 0.25 m strip
 * stretches the photo along the border — the cracks read as flowing
 * lava veins along the frame, not as the full rock face (a 25 cm strip
 * cannot show the whole rock). The in-fill beams are shorter (8.6 m),
 * so their tiles read smaller (~0.48 m) — same texture, same repeat.
 */
export const MALL_BORDER_BEAM_REPEAT = Object.freeze({ x: 18, y: 1 });
export const MALL_BORDER_POST_REPEAT = Object.freeze({ x: 1, y: 7 });

/**
 * The spiral rate, texture-offset units per second — the same slow
 * language as the floor drift (0.02). At 0.02 units/s one tile (~1 m)
 * passes every 50 s; a full lap around one frame (~33 m of border)
 * takes ~26 minutes: slow, continuous, never stopping. TUNABLE on
 * his word after he sees it on his phone.
 */
export const MALL_BORDER_SPIRAL = 0.02;

/**
 * Spiral flow vectors (offset units/s). A falling offset moves the
 * sampled pattern toward +U/+V (pattern position = (sample - offset)
 * / repeat — the same derivation as the floor's away direction):
 *   BEAM {x: -0.02} — offset.x falls, so the pattern travels +U, i.e.
 *         left to right across the top beam (the walker's left to right).
 *   POST {y: -0.02} — offset.y falls, so the pattern travels +V, i.e.
 *         UP the left post. The right post is rotated PI about its own
 *         X axis (MallWorld.jsx), which inverts its front face's V, so
 *         the same falling offset reads as DOWN on the right post.
 * Together: up the left post, across the beam, down the right post —
 * one clockwise spiral around each frame as seen from the concourse,
 * looping forever (mirrored wrap + mod-1 offsets).
 */
export const MALL_BORDER_SPIRAL_BEAM = Object.freeze({ x: -MALL_BORDER_SPIRAL, y: 0 });
export const MALL_BORDER_SPIRAL_POST = Object.freeze({ x: 0, y: -MALL_BORDER_SPIRAL });

/**
 * Load a border texture mirrored on both edges (the standing wrap rule),
 * tiled by `repeat`. Same shape as mallFloorTexture (photo texture:
 * sRGB). The caller keeps it and spirals it with scrollLava from
 * lib/textures/lava-rock.js (the Rider light effect, shared).
 */
export function mallBorderTexture(THREE, loader, url, repeat) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// The store portal (Merlin, Dec 4 ~23:26): the back-wall portal in each
// claimed store's showroom wears his frost photo — the black disc is a
// turning frost window. Mirrored on both edges (the standing wrap rule),
// slowly rotating, so the frost turns on the portal face forever.
// ---------------------------------------------------------------------------

/** The catalog id of the Hermes Mall store-portal frost texture. */
export const MALL_PORTAL_FROST_TEXTURE_ID = 'hermes-portal-frost';

/** The public path for the portal frost texture (through the catalog, never a bare string). */
export function mallPortalFrostTexturePath() {
  return texturePath(MALL_PORTAL_FROST_TEXTURE_ID);
}

/** The portal frost tiles once across the square panel — one image, no tiling. */
export const MALL_PORTAL_FROST_REPEAT = Object.freeze({ x: 1, y: 1 });

/**
 * The frost rotation rate, radians per second — slow on purpose. At
 * 0.05 rad/s one full turn takes ~126 s (~2.9 deg/s: visible in a few
 * seconds of watching, never dizzy). TUNABLE on his word after he
 * sees it on his phone. Mirrored wrapping (below) is what makes the
 * rotation seamless: at 45 deg the panel corners sample outside [0,1]
 * and the mirror folds them back instead of showing a blank edge.
 */
export const MALL_PORTAL_ROTATION = 0.05;

/**
 * Load the portal frost texture mirrored on both edges (the standing
 * wrap rule), tiled once, sRGB (a photo texture). The rotation centre
 * is the panel centre (0.5, 0.5) so rotateTexture below turns the
 * frost on the portal face. The caller keeps it and turns it with
 * rotateTexture + MALL_PORTAL_ROTATION.
 */
export function mallPortalFrostTexture(THREE, loader, url, repeat = MALL_PORTAL_FROST_REPEAT) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.center.set(0.5, 0.5);
  return tex;
}

/**
 * Turn one texture's rotation by its rate — the portal frost turns
 * slowly on the portal face forever. The rotation wraps mod 2PI so
 * it never grows.
 */
export function rotateTexture(tex, dt, rate) {
  tex.rotation = (tex.rotation + rate * dt) % (Math.PI * 2);
}

// ---------------------------------------------------------------------------
// The side backdrop (Merlin, Dec 5 ~18:24, refined ~18:27): the crystalline
// fortress graphic behind the shop rows — the SIDES ONLY. The sky video
// above the mall is left completely alone. The backdrop is STATIC: it
// never drifts, never rotates, never scrolls — no drift constant, no
// scroll call, ever. It rides the walker in Z only (like the ceiling),
// so it reads as a distant painted backdrop, fixed in view.
// ---------------------------------------------------------------------------

/** The catalog id of the crystalline side-backdrop texture (the Fortress frost). */
export const MALL_BACKDROP_TEXTURE_ID = 'fortress-frost-floor-walls';

/** The public path for the side-backdrop texture (through the catalog, never a bare string). */
export function mallBackdropTexturePath() {
  return texturePath(MALL_BACKDROP_TEXTURE_ID);
}

/**
 * How many times the backdrop texture tiles across one side plane:
 * the planes are CEILING_LEN_M long and 14 m tall; 96 across x 2 up
 * keeps each tile ~4.6 m x 7 m — the same 445:679 aspect as the frost
 * photo itself, so the crystals read at walking scale instead of
 * stretching into streaks.
 */
export const MALL_BACKDROP_REPEAT = Object.freeze({ x: 96, y: 2 });

/**
 * Load the side-backdrop texture mirrored on both edges (the standing
 * wrap rule), tiled by MALL_BACKDROP_REPEAT. Same shape as
 * mallFloorTexture (photo texture: sRGB). The caller keeps it and
 * NEVER scrolls it — the backdrop is static by order.
 */
export function mallBackdropTexture(THREE, loader, url, repeat = MALL_BACKDROP_REPEAT) {
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeat.x, repeat.y);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// The pink-border rule (Merlin, Dec 5 ~18:25): every flat magenta border
// in the mall wears the same lava wrap as the corridor frames. The new
// lava materials need their own repeats so one tile stays ~1 m on each:
// the back-wall portal frame is 3.0 m square (beams 3x1, posts 1x3)
// and the floor rings wear planar UVs (square 4x4). The ring crawls
// along U at the same slow spiral rate as the beams.
// ---------------------------------------------------------------------------

/** Portal-frame beam repeat: 3 tiles across the 3.0 m bars. */
export const MALL_BORDER_PORTAL_BEAM_REPEAT = Object.freeze({ x: 3, y: 1 });

/** Portal-frame post repeat: 3 tiles up the 2.72 m side bars. */
export const MALL_BORDER_PORTAL_POST_REPEAT = Object.freeze({ x: 1, y: 3 });

/** Floor-ring repeat: 4 tiles across the ring's planar UVs. */
export const MALL_BORDER_RING_REPEAT = Object.freeze({ x: 4, y: 4 });

/** Ring spiral flow (offset units/s): crawl along U, like the beams. */
export const MALL_BORDER_SPIRAL_RING = Object.freeze({ x: -MALL_BORDER_SPIRAL, y: 0 });

// ---------------------------------------------------------------------------
// The ceiling blend (Merlin, Dec 5 ~18:28): the purple sky-dome foot
// meets the black starry sky video along the ceiling planes' edges
// with a HARD diagonal seam. The sky video itself is untouched — the
// blend is a soft alpha falloff on the ceiling planes' edges, so the
// video dissolves into the dome instead of cutting across it.
// ---------------------------------------------------------------------------

/** How far the ceiling fade reaches in from each edge (fraction of the plane). */
export const MALL_CEILING_FADE = 0.18;

/**
 * A soft rectangular alpha falloff for the ceiling planes: opaque in
 * the middle, fading to transparent within MALL_CEILING_FADE of every
 * edge. Built as a DataTexture (no DOM — this module stays pure), so
 * node tests can prove the falloff without a canvas. The GREEN channel
 * carries the alpha — that is the channel three.js alphaMap reads.
 * The same map dresses both ceiling planes (video + nebula fallback),
 * so the blend survives a video failure.
 */
export function makeCeilingFadeTexture(THREE) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const fade = MALL_CEILING_FADE * size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.min(x, size - 1 - x, y, size - 1 - y);
      let a = d / fade;
      if (a > 1) a = 1;
      a = a * a * (3 - 2 * a); // smoothstep — no visible band where the fade starts
      const i = (y * size + x) * 4;
      const v = Math.round(a * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  return tex;
}
