// lib/skyscraper/grid-dressing.js — grid tile dressing + ramp law
// (Merlin Dec 20 2026): "pick a tile, and fill in the grid with a
// texture of your choice per object types, from floor, to sky...
// put a slight tint over them but make it light reflective (one
// graphic to act as a pattern within the grid (not the sky
// scraper itself). The floor should have a faint glow as well."
// Clarified: graphic tiles themselves faint-glow; grid LINES are
// the light sources and their light reflects off the tiles
// (emissive lines + reflective tile material + specular streaks,
// a performance approximation — no per-line real lights). Slight
// tint over the tiles, subtle, never washing the art. Tiles flow
// seamlessly tile to tile, mirrored every edge, no seams or
// repeat breaks (MirroredRepeatWrapping on both axes — the wrap
// law). The tower itself keeps its own face.
//
// Ramp law: the ramp out of the sub-realm (underworld tunnel
// mouth + deck) couldn't be climbed on bike or foot — walk ground
// height was a fixed level lerp and bike capture needed speed.
// Pure math here; the engine places walker/bike from it.
import { TUNNELS, tunnelPoint, tunnelLength } from './tunnel.js';

// One catalog graphic per object type, acting as the pattern
// within the grid. Tints are slight (near-white multipliers).
export const GRID_TILES = {
  floor: {
    file: '/textures/blade-runner/tyrell-hq/tyrell-hall-floor-black-marble.jpg',
    catalogId: 'tyrell-hall-floor-black-marble',
    tint: '#d7deea', emissiveIntensity: 0.22, roughness: 0.28, metalness: 0.6,
  },
  sky: {
    file: '/textures/calendar/calendar-bg-violet-nebula.jpg',
    catalogId: 'calendar-bg-violet-nebula',
    tint: '#b9aee0', emissiveIntensity: 0.35, roughness: 1, metalness: 0,
  },
  road: {
    file: '/textures/blade-runner/track-asphalt.jpg',
    catalogId: 'blade-runner-track-asphalt',
    tint: '#c3cedd', emissiveIntensity: 0.16, roughness: 0.34, metalness: 0.5,
  },
  tunnel: {
    file: '/textures/rock/obsidian.jpg',
    catalogId: 'rock-obsidian',
    tint: '#c9d4e2', emissiveIntensity: 0.18, roughness: 0.3, metalness: 0.55,
  },
  structures: {
    file: '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg',
    catalogId: 'kit-metal-floor-brushed-dark',
    tint: '#ccd6e4', emissiveIntensity: 0.14, roughness: 0.32, metalness: 0.65,
  },
  lamps: {
    file: '/textures/ar/blade-orb-neon.png',
    catalogId: 'blade-orb-neon',
    tint: '#ffffff', emissiveIntensity: 0.9, roughness: 0.4, metalness: 0.2,
  },
  blocks: {
    file: '/textures/rock/obsidian.jpg',
    catalogId: 'rock-obsidian',
    tint: '#c2cddd', emissiveIntensity: 0.15, roughness: 0.36, metalness: 0.5,
  },
};

// Every tile mirrors on every edge: seamless, no repeat breaks.
export const TILE_WRAP = 'mirrored-repeat';

// Grid lines are the light sources: emissive core strip + a wide
// faint additive streak on the reflective tiles beside it (the
// line's light reflecting off the tile, approximated for
// performance — two instanced draws, zero real lights added).
export const GRID_LINE = {
  surface: { color: '#00e5ff', coreWidth: 0.35, coreOpacity: 0.85, streakWidth: 7, streakOpacity: 0.07 },
  underworld: { color: '#ff2244', coreWidth: 0.35, coreOpacity: 0.85, streakWidth: 7, streakOpacity: 0.07 },
  spacing: 100, // one line per city block, matching the tile grid
};

// ── Ramp / deck ground law ─────────────────────────────────────
// Entrance lane before each tunnel mouth: a gentle ramp from the
// realm floor down to the inside deck (deck sits 0.6 m under the
// axis, axis on the floor), then the deck itself rises with the
// tube. Walkable and rideable both ways: ground height is a
// function of position, never a fixed level.
export const RAMP = {
  laneHalfWidth: 13,
  zStart: -60, // ramp begins this far before the mouth
  deckOffset: -0.6,
};
const smooth = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

// Ground height (world Y) of the ramp/deck under a world position,
// or null when not over a ramp/deck (caller keeps its level).
export function rampGroundY(worldPos) {
  for (const t of TUNNELS) {
    const lx = worldPos[0] - t.origin[0];
    const ly = worldPos[1] - t.origin[1];
    const lz = worldPos[2] - t.origin[2];
    if (Math.abs(ly) > 340) continue;
    // Entrance ramp lane.
    if (lz >= RAMP.zStart && lz < 2 && Math.abs(lx) <= RAMP.laneHalfWidth) {
      const k = smooth((lz - RAMP.zStart) / (2 - RAMP.zStart));
      return t.origin[1] + RAMP.deckOffset * k;
    }
    // Inside deck: nearest curve sample, within deck width.
    if (lz >= 0 && lz <= 540 && lx >= -40 && lx <= 660) {
      let bestU = 0, bestD = 1e9;
      for (let i = 0; i <= 160; i++) {
        const u = i / 160;
        const p = tunnelPoint(u);
        const d = Math.hypot(lx - p[0], lz - p[2]);
        if (d < bestD) { bestD = d; bestU = u; }
      }
      if (bestD <= 11) {
        const axis = tunnelPoint(bestU);
        // Only claim the walker when they are near deck height —
        // flying/riding the shell above stays untouched.
        if (Math.abs(ly - (axis[1] + RAMP.deckOffset)) < 14) {
          return t.origin[1] + axis[1] + RAMP.deckOffset;
        }
      }
    }
  }
  return null;
}
export { tunnelLength };
