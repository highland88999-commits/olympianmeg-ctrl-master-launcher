// lib/jupiter1/glow.js — the Jupiter 1 border glow (Merlin, Dec 8, 2026).
//
// The Mars 2 glow concept, on Jupiter 1: every rig and approach
// plot wears its graphic GLOWING and SCROLLING — the photo as both
// map and emissiveMap, scrolling with the Hermes building-border
// spiral (0.02 offset units/s, mirrored on every edge), like Mars 2's
// BorderGlow (lib/mars2/night-lighting.js + components/mars2/
// BuildModeLayer.jsx; the spiral itself is lib/mall/wraps.js).
//
// The wraps are the graphics round's: lib/jupiter1/wraps.js maps
// each surface to its catalog texture, and the scene resolves it
// through wrapTextureForJupiter1 (one load for the whole scene).
// This module is the glow registry + the pure glow math: which
// catalog texture belongs to each (area, surface) glow slot, the
// scroll rate + vector, the emissive strength, and the repeat
// (one tile per metre of band). The scene clones the resolved wrap
// per band (useGlowBandTexture in Jupiter1Scene.jsx) so the repeat
// + scroll offset are per band; this module never loads a texture.
//
// Glow slots — one per area × surface (4 areas × 5 surfaces = 20):
//   rig-border: the rig's border torus (the rig's own graphic).
//   plot-ring: the unclaimed plot's ring frame.
//   station-ring: the approach station's ring.
//   crew-ring: the crew deck's base ring.
//   depot-ring: the depot's base ring.
// Plot and rig wraps are shared per area (all three plots in an
// area wear the same catalog graphic), and the crew/depot rings
// are shared across all decks/depots — so the registry records
// the representative surface (plot 1 / deck 1 / depot 1) and the
// catalog id it resolves to.

import { MALL_BORDER_SPIRAL_RING } from '../mall/wraps.js';
import { texturePath } from '../textures/catalog.js';
import {
  jupiter1WrapTextureId,
  jupiter1StationSurfaceForArea,
} from './wraps.js';

/** The four approach areas (same ids as lib/jupiter1/build-mode.js). */
export const JUPITER1_GLOW_AREAS = [
  'great-red-spot', 'europa-approach', 'ganymede-approach', 'io-approach',
];

/** The five glow surfaces on a rig / plot / station / deck / depot. */
export const JUPITER1_GLOW_SURFACES = [
  'rig-border', 'plot-ring', 'station-ring', 'crew-ring', 'depot-ring',
];

/** The wraps surface id for a glow slot. Plot and rig wraps are
 *  shared per area, so the representative plot (plot 1) stands for
 *  all three plots in the area; crew and depot rings are shared
 *  across every deck / depot, so deck 1 / depot 1 stand for all. */
export function glowSurfaceId(areaId, surface) {
  if (surface === 'station-ring') return jupiter1StationSurfaceForArea(areaId, 'ring');
  if (surface === 'plot-ring') return `jupiter1-plot-ring-helium-${areaId}-1`;
  if (surface === 'rig-border') return `jupiter1-rig-border-helium-${areaId}-1`;
  if (surface === 'crew-ring') return 'jupiter1-crewdeck-ring-crew-deck-1';
  if (surface === 'depot-ring') return 'jupiter1-depot-ring-depot-1';
  return null;
}

/** The glow registry: one row per (area, surface) slot.
 *  { textureId, file } — the catalog id + its URL. Every slot is
 *  registered (the graphics round delivered all 36 wraps); a slot
 *  with no catalog entry would read null here and the scene falls
 *  back to its procedural placeholder. */
export const JUPITER1_GLOW_GRAPHICS = {};
for (const areaId of JUPITER1_GLOW_AREAS) {
  JUPITER1_GLOW_GRAPHICS[areaId] = {};
  for (const surface of JUPITER1_GLOW_SURFACES) {
    const surfaceId = glowSurfaceId(areaId, surface);
    const textureId = surfaceId ? jupiter1WrapTextureId(surfaceId) : null;
    JUPITER1_GLOW_GRAPHICS[areaId][surface] = textureId
      ? { textureId, file: texturePath(textureId) }
      : null;
  }
}

/** The registered graphic for a glow slot, or null. */
export function glowGraphicFor(areaId, surface) {
  const row = JUPITER1_GLOW_GRAPHICS[areaId];
  if (!row) return null;
  return row[surface] || null;
}

/** The texture URL for a glow slot, or null when unregistered. */
export function glowTexturePath(areaId, surface) {
  const graphic = glowGraphicFor(areaId, surface);
  if (!graphic) return null;
  return graphic.file || texturePath(graphic.textureId);
}

/** Every (area, surface) slot that has a wrap registered. */
export function registeredGlowSlots() {
  const out = [];
  for (const areaId of JUPITER1_GLOW_AREAS) {
    for (const surface of JUPITER1_GLOW_SURFACES) {
      if (glowGraphicFor(areaId, surface)) out.push({ areaId, surface });
    }
  }
  return out;
}

// ── scroll ───────────────────────────────────────────────────────────
// The Hermes building-border spiral, 0.02 offset units/s — the same
// rate Mars 2's borders scroll at (lib/mall/wraps.js). The ring
// spiral runs along x (around the ring), like the Mars 2 beam.

/** Scroll rate in texture-offset units per second. */
export const GLOW_SCROLL_RATE = 0.02;

/** The per-frame scroll vector for a glow ring (around the ring). */
export const GLOW_SCROLL_RING = MALL_BORDER_SPIRAL_RING;

/** Advance a texture offset by the glow scroll for a frame (pure, for tests). */
export function glowScrollOffset(offset, deltaS) {
  const d = Number(deltaS);
  if (!Number.isFinite(d) || d <= 0) return Number(offset) || 0;
  return (Number(offset) || 0) + GLOW_SCROLL_RING.x * d;
}

// ── emissive ─────────────────────────────────────────────────────────
// Jupiter 1 is always dusk — no day/night cycle — so the glow is a
// constant, just under Mars 2's night 1.0 so the wraps stay readable.

/** The glow strength — constant, since Jupiter 1 is always dusk. */
export const GLOW_EMISSIVE = 0.85;

/** The border material's emissive strength (mirrors Mars 2's borderEmissiveIntensity shape). */
export function glowEmissiveIntensity() {
  return GLOW_EMISSIVE;
}

// ── repeat ───────────────────────────────────────────────────────────
// One tile per metre of band, like Mars 2's borderRepeatFor — the
// wrap repeats around the ring instead of stretching once around it.

/** The texture repeat for a glow band of the given length in metres. */
export function glowRepeatFor(lengthM) {
  const n = Number(lengthM);
  if (!Number.isFinite(n) || n <= 0) return { x: 1, y: 1 };
  return { x: Math.round(n), y: 1 };
}
