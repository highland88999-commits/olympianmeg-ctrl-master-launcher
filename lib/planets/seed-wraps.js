// lib/planets/seed-wraps.js — identity wrap registry for the
// non-god seed planets + Aethelgard (Dec 16 2026 upgrade).
//
// Catalog checked first (lib/textures/catalog.js, 978 entries): no
// seed-planet surface art existed — only venus-port-* (the Venus
// port, a different place) and god-planet-*/jupiter1-* (excluded
// worlds). So per-planet identity wraps are a missing-art package
// (~/workspace/your_files/planets-upgrade-graphics/); until delivery
// every surface wears its identity fallback colour from
// lib/planets/seed-world.js — never bare white, never magenta
// (magenta means "wrap me").
//
// Aethelgard is the treatment being copied (assume=check, verified
// in code): identity backdrop art behind the page + a tile behind
// the info panel, both under a readability scrim, controls
// untouched (app/aethelgard/page.jsx .argus-bg / .panel). Its two
// existing wraps wire now; the other six surfaces join the package.
//
// Wrap rules (standing): mirrored in every edge, light animates on
// the wrap, nothing fully dark, no words/logos in art.

import { SEED_WORLD_KEYS, seedIdentity } from './seed-world.js';

const T = '/textures/seed-planets/';

// Eight identity surfaces per world. `type` drives the package spec
// (size/seam) in the graphics build script.
export const SEED_WRAP_SURFACES = Object.freeze([
  { surface: 'ground',   type: 'ground wrap',   label: 'surface ground, mirrored every edge' },
  { surface: 'canopy',   type: 'flora wrap',    label: 'tree/flora canopy skin, mirrored every edge' },
  { surface: 'trunk',    type: 'bark wrap',     label: 'trunk/stem bark, mirrored every edge' },
  { surface: 'rock',     type: 'rock wrap',     label: 'rock/boulder skin, mirrored every edge' },
  { surface: 'sky',      type: 'sky wrap',      label: 'sky dome band, seamless horizon' },
  { surface: 'creature', type: 'creature wrap', label: 'native creature hide/skin, mirrored every edge' },
  { surface: 'tile',     type: 'panel tile',    label: 'info panel tile behind scrim (Aethelgard treatment)' },
  { surface: 'backdrop', type: 'backdrop',      label: 'identity backdrop behind menus/panels (Aethelgard treatment)' },
]);

const FALLBACKS = {
  ground: (id) => id.flora, canopy: (id) => id.canopy, trunk: (id) => id.trunk,
  rock: (id) => id.rock, sky: (id) => id.accent, creature: (id) => id.canopy,
  tile: (id) => id.accent, backdrop: (id) => id.accent,
};

function buildRegistry() {
  const reg = {};
  for (const key of SEED_WORLD_KEYS) {
    const identity = seedIdentity(key);
    for (const s of SEED_WRAP_SURFACES) {
      const id = `seed-${key}-${s.surface}`;
      // Aethelgard's muse wraps already exist and are wired today.
      if (key === 'aethelgard' && s.surface === 'backdrop') {
        reg[id] = { id, world: key, surface: s.surface, type: s.type, label: `${identity.name} ${s.label}`, path: '/images/aethelgard/bg.webp', fallback: FALLBACKS[s.surface](identity), status: 'existing', catalogId: null };
      } else if (key === 'aethelgard' && s.surface === 'tile') {
        reg[id] = { id, world: key, surface: s.surface, type: s.type, label: `${identity.name} ${s.label}`, path: '/images/aethelgard/tile.webp', fallback: FALLBACKS[s.surface](identity), status: 'existing', catalogId: null };
      } else {
        reg[id] = { id, world: key, surface: s.surface, type: s.type, label: `${identity.name} ${s.label}`, path: `${T}${id}.jpg`, fallback: FALLBACKS[s.surface](identity), status: 'missing', catalogId: null };
      }
    }
  }
  return reg;
}

export const SEED_PLANET_WRAPS = Object.freeze(buildRegistry());

/** Wrap for a world surface — unknown gets a safe identity fallback. */
export function seedWrapFor(worldKey, surface) {
  return SEED_PLANET_WRAPS[`seed-${worldKey}-${surface}`] || {
    id: `seed-${worldKey}-${surface}`, world: worldKey, surface,
    type: 'wrap', label: surface, path: null,
    fallback: seedIdentity(worldKey).accent, status: 'missing', catalogId: null,
  };
}

export const SEED_WRAP_MISSING = Object.freeze(
  Object.values(SEED_PLANET_WRAPS).filter((w) => w.status === 'missing'),
);
