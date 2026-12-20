// World Builder graphics options (Merlin, Dec 20 2026: "Where's the
// graphics options, why does it look so rough?"). Pure model: defaults,
// clamps, wrap-slot search scoring. Wraps come from the 4,040-entry
// texture catalog (lib/textures/catalog.js) via the search API route —
// this module never imports the catalog, so it stays light in the
// browser bundle. Every wrap tiles MIRRORED in every edge (standing
// wrap rule) wherever it is applied.

export const GRAPHICS_BIOMES = ['meadow', 'forest', 'desert', 'snow', 'ocean', 'volcanic', 'alien'];
export const GRAPHICS_TIMES = ['dawn', 'day', 'dusk', 'night'];
export const GRAPHICS_QUALITIES = ['low', 'medium', 'high'];
export const WRAP_SLOTS = ['terrain', 'sky', 'water', 'vegetation', 'rock', 'building'];

export const DEFAULT_WRAPS = {
  terrain: '/textures/solar-suite/solar-meadow-grass.jpg',
  sky: '/textures/battleship/battleship-ocean-skybox.jpg',
  water: '/textures/ocean/ocean.jpg',
  vegetation: '/textures/calendar/calendar-bg-pine-forest.jpg',
  rock: '/textures/rock/granite.jpg',
  building: '/textures/rock/stone.jpg',
};

export const GRAPHICS_DEFAULTS = {
  biome: 'meadow',
  timeOfDay: 'day',
  quality: 'high',
  vegetationDensity: 0.7,
  waterLevel: 0.45,
  mountainHeight: 0.6,
  fogDensity: 0.25,
  lightIntensity: 1.0,
  wraps: { ...DEFAULT_WRAPS },
};

// Biome -> terrainType the existing engine already understands, plus the
// wrap set that makes the biome read at a glance. Presets use these so a
// preset visibly sets graphics, not just sliders.
export const BIOME_GRAPHICS = {
  meadow: { terrainType: 'plains', wraps: { ...DEFAULT_WRAPS } },
  forest: {
    terrainType: 'plains',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/excalibur/courtyard-grass.jpg' },
  },
  desert: {
    terrainType: 'desert',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/solar-suite/solar-beach-sand.jpg', rock: '/textures/rock/sandstone.jpg', building: '/textures/rock/sandstone.jpg' },
  },
  snow: {
    terrainType: 'mountains',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/fortress/snow.jpg' },
  },
  ocean: {
    terrainType: 'ocean',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/solar-suite/solar-beach-sand.jpg' },
  },
  volcanic: {
    terrainType: 'mountains',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/ghost-rider/lava-walls.jpg', rock: '/textures/rock/obsidian.jpg' },
  },
  alien: {
    terrainType: 'alien',
    wraps: { ...DEFAULT_WRAPS, terrain: '/textures/fortress/mountain-blue-rock.jpg', vegetation: '/textures/blade-runner/wrap-cherry-tree.jpg' },
  },
};

const clamp01 = (v, fb) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fb;
};

/** A wrap path is only ever a catalog texture path — never a URL, never
 *  a traversal. Anything else falls back to the slot default. */
export function clampWrapPath(value, slot) {
  const fb = DEFAULT_WRAPS[slot] || DEFAULT_WRAPS.terrain;
  if (typeof value !== 'string') return fb;
  const v = value.trim();
  if (!/^\/textures\/[A-Za-z0-9/_-]+\.(jpg|jpeg|png|webp)$/.test(v)) return fb;
  if (v.includes('..')) return fb;
  return v;
}

/** Clamp any raw graphics-shaped input into the safe shape both the
 *  preview planet and the walkable engine render from. */
export function clampGraphics(src = {}) {
  const s = src !== null && typeof src === 'object' ? src : {};
  const wrapsIn = s.wraps !== null && typeof s.wraps === 'object' ? s.wraps : {};
  const wraps = {};
  for (const slot of WRAP_SLOTS) wraps[slot] = clampWrapPath(wrapsIn[slot], slot);
  const light = typeof s.lightIntensity === 'number' ? s.lightIntensity : parseFloat(s.lightIntensity);
  return {
    biome: GRAPHICS_BIOMES.includes(s.biome) ? s.biome : GRAPHICS_DEFAULTS.biome,
    timeOfDay: GRAPHICS_TIMES.includes(s.timeOfDay) ? s.timeOfDay : GRAPHICS_DEFAULTS.timeOfDay,
    quality: GRAPHICS_QUALITIES.includes(s.quality) ? s.quality : GRAPHICS_DEFAULTS.quality,
    vegetationDensity: clamp01(s.vegetationDensity, GRAPHICS_DEFAULTS.vegetationDensity),
    waterLevel: clamp01(s.waterLevel, GRAPHICS_DEFAULTS.waterLevel),
    mountainHeight: clamp01(s.mountainHeight, GRAPHICS_DEFAULTS.mountainHeight),
    fogDensity: clamp01(s.fogDensity, GRAPHICS_DEFAULTS.fogDensity),
    lightIntensity: Number.isFinite(light) ? Math.max(0.3, Math.min(2, light)) : GRAPHICS_DEFAULTS.lightIntensity,
    wraps,
  };
}

// Slot keyword nets for catalog search: a terrain picker should surface
// ground first, a sky picker skies, and so on. Scoring only — every
// catalog entry stays reachable by typing its name.
export const SLOT_KEYWORDS = {
  terrain: ['grass', 'sand', 'ground', 'meadow', 'snow', 'lava', 'moss', 'field', 'earth', 'soil'],
  sky: ['sky', 'skybox', 'cloud', 'sunset', 'dawn', 'stars', 'nebula', 'aurora'],
  water: ['water', 'ocean', 'sea', 'lake', 'river', 'pool', 'wave'],
  vegetation: ['forest', 'tree', 'pine', 'leaf', 'moss', 'vine', 'garden', 'jungle'],
  rock: ['rock', 'granite', 'stone', 'obsidian', 'mountain', 'cliff', 'canyon'],
  building: ['stone', 'wood', 'marble', 'brick', 'metal', 'wall', 'timber', 'concrete'],
};

export function scoreTexture(entry, slot, query) {
  const hay = `${entry.id || ''} ${entry.name || ''} ${entry.use || ''}`.toLowerCase();
  let score = 0;
  for (const kw of SLOT_KEYWORDS[slot] || []) if (hay.includes(kw)) score += 2;
  const q = String(query || '').trim().toLowerCase();
  if (q) {
    for (const word of q.split(/\s+/)) {
      if (!word) continue;
      if ((entry.name || '').toLowerCase().includes(word)) score += 6;
      else if (hay.includes(word)) score += 3;
      else return -1; // every typed word must match somewhere
    }
  }
  return score;
}

export function searchTextures(catalog, { slot = 'terrain', query = '', limit = 48 } = {}) {
  const lim = Math.max(1, Math.min(96, Math.round(limit) || 48));
  return (catalog || [])
    .map((e) => ({ e, s: scoreTexture(e, slot, query) }))
    .filter((x) => x.s >= 0 && x.e && typeof x.e.file === 'string')
    .sort((a, b) => b.s - a.s || String(a.e.name).localeCompare(String(b.e.name)))
    .slice(0, lim)
    .map(({ e }) => ({ id: e.id, name: e.name, file: e.file, use: e.use || '' }));
}

// Round-4 wrap rows (only if Merlin calls round 4): dedicated builder
// faces. Today every surface wears a real catalog wrap, so nothing is
// waiting on these to look right.
export const GRAPHICS_WRAP_ROWS = [
  { id: 'world-builder-sky-gradient', slot: 'sky', note: 'dedicated dawn/day/dusk/night sky gradients' },
  { id: 'world-builder-terrain-blend', slot: 'terrain', note: 'dedicated biome ground blends (meadow/forest/desert/snow/volcanic/alien)' },
  { id: 'world-builder-tree-canopy', slot: 'vegetation', note: 'dedicated canopy + trunk wraps' },
  { id: 'world-builder-hut', slot: 'building', note: 'dedicated hut wall + roof wraps' },
];
