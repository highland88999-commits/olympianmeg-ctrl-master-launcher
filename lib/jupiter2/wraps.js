// lib/jupiter2/wraps.js — the Jupiter 2 panel wrap plan (Merlin, Dec 10, 2026).
//
// One row per Jupiter 2 panel surface (2 rows from the Graphics
// Muse's filled map, full-site-sweep-graphics-map-final.csv): which
// catalog texture dresses it. Mirror of lib/jupiter1/wraps.js —
// Jupiter 1's panels already wear art; Jupiter 2's were plain dark.
//
// type: 'menu' (a DOM background, read through texturePath() — never
// loaded into the 3D scene).
//
// The creature panel wears its header art today (the header band
// above the creature's name). The trade panel has no home yet: the
// page has no deck trade panel — only comments anticipating one — so
// the trade graphic is registered and listed here for the panel when
// it is built; nothing in the page references it today.

export const JUPITER2_WRAP_PLAN = [
  { surface: 'jupiter2-panel-creature', promptId: 'jupiter2-panel-creature.jpg', catalogId: 'jupiter2-panel-creature', zip: 'jupiter2-panels.zip', type: 'menu', status: 'delivered' }, // Creature panel header art (a lightning monster in the storm). DOM background via texturePath, Jupiter 1 pattern.
  { surface: 'jupiter2-panel-trade', promptId: 'jupiter2-panel-trade.jpg', catalogId: 'jupiter2-panel-trade', zip: 'jupiter2-panels.zip', type: 'menu', status: 'delivered' }, // Deck trade panel header art — registered, no home yet (see header). DOM background via texturePath, Jupiter 1 pattern.
];

/** The catalog id for a surface, or null when unknown. */
export function jupiter2WrapTextureId(surface) {
  const row = JUPITER2_WRAP_PLAN.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every surface in the plan. */
export function jupiter2WrapSurfaces() {
  return JUPITER2_WRAP_PLAN.map((r) => r.surface);
}

/** The menu (DOM-background) surfaces in the plan. */
export function jupiter2WrapMenuSurfaces() {
  return JUPITER2_WRAP_PLAN.filter((r) => r.type === 'menu').map((r) => r.surface);
}

/** Surfaces whose catalog entry is missing — [] when the plan is whole. */
export function missingJupiter2Graphics(textureById) {
  return JUPITER2_WRAP_PLAN.filter((r) => !textureById(r.catalogId)).map((r) => r.surface);
}

/** A panel surface by name: 'creature' | 'trade'. */
export function jupiter2PanelSurface(name) {
  if (typeof name !== 'string') return null;
  return `jupiter2-panel-${name}`;
}
