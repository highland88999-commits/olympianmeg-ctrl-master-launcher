// lib/hamunaptra/sand-texture.js — Hamunaptra's sand wrap.
//
// The sand ground wears the sandstone wrap from the texture database
// (entry 'rock-sandstone', Merlin's sand texture, Dec 2 ~03:00) — the
// same wrap the sand grains in sandstorms wear. The path is resolved
// through texturePath(id), never a bare string, and the scene applies
// MirroredRepeatWrapping on S and T (the standing wrap rule,
// Dec 2 ~03:12) so it tiles seamlessly with no visible seams.
//
// The ground geometry already carries a 100x100 true-scale UV (the
// wall texture it replaces relied on the same UV), so the texture
// repeat stays 1 — the geometry does the tiling. One tile covers
// 200 m, so the sandstone's layered bands read at dune scale; if
// Merlin says the sand reads too big or too soft, the tune is the
// geometry UV, not a new texture.

// eslint-disable-next-line import/no-unresolved
import { texturePath } from '../textures/catalog.js';

/** The sandstone wrap image, resolved through the texture database. */
export const SANDSTONE_IMAGE = texturePath('rock-sandstone');

/** Texture repeat for the desert ground — 1: the geometry UV tiles it. */
export const SAND_GROUND_REPEAT = 1;
