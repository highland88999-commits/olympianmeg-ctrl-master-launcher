// lib/provinces/wraps.js — shared texture-wrap inventory for every
// true-size province mirror. The 59 surfaces were inventoried for
// BC (lib/british-columbia/wraps.js, Dec 23 2026) with generic
// layer ids (register-dot, sea, road-asphalt, bridge-steel, …),
// so Ontario / Quebec / New Brunswick reuse the same inventory
// instead of duplicating it: every layer 0–10 + airports + REM
// wears a mirrored wrap, catalog art where it fits, procedural
// pattern elsewhere, dashed wraps for map-symbol lines. No bare
// surfaces, no magenta (magenta means "wrap me" in-world).

import {
  BC_WRAP_SURFACES, BC_WRAP_BY_ID, BC_WRAP_LAYERS, bcWrapSummary,
} from '../british-columbia/wraps.js';

export const PROVINCE_WRAP_SURFACES = BC_WRAP_SURFACES;
export const PROVINCE_WRAP_BY_ID = BC_WRAP_BY_ID;
export const PROVINCE_WRAP_LAYERS = BC_WRAP_LAYERS;
export const provinceWrapSummary = bcWrapSummary;
