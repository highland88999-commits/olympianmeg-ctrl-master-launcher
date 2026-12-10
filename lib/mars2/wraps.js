// lib/mars2/wraps.js — the Mars 2 menu wrap plan (Merlin, Dec 10, 2026).
//
// One row per Mars 2 menu surface (10 rows from the Graphics Muse's
// filled map, full-site-sweep-graphics-map-final.csv): which catalog
// texture dresses it. Mirror of lib/jupiter1/wraps.js — Mars 2's
// build panel and controls wear no art at all today, while its twin
// Jupiter 1 has eleven wrapped menu surfaces. Mars 2 gets its own
// set in its rust-and-ember palette, not a copy of Jupiter 1's.
//
// type: 'menu' (a DOM background, read through texturePath() — never
// loaded into the 3D scene). Unlike Jupiter 1, the two trade fields
// do NOT share one graphic: the Muse drew a FROM and a TO field, so
// they are two catalog ids.
//
// The status chip has no home yet: Jupiter 1's chip is the rig-count
// chip shown when build mode is off, and Mars 2 has no equivalent
// element — the roverbar already carries the status. The chip graphic
// is registered and listed here so a future Mars 2 status chip can
// wear it; nothing in the panel references it today.

export const MARS2_WRAP_PLAN = [
  { surface: 'mars2-menu-panel', promptId: 'mars2-menu-panel.jpg', catalogId: 'mars2-menu-panel', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // BUILD MODE panel sheet (width 264, top 140, right 10). Flat background; no words in the graphic.
  { surface: 'mars2-menu-callout', promptId: 'mars2-menu-callout.jpg', catalogId: 'mars2-menu-callout', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // START HERE callout box inside the panel. Flat background; no words in the graphic.
  { surface: 'mars2-menu-card', promptId: 'mars2-menu-card.jpg', catalogId: 'mars2-menu-card', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Shared wrap: same card background on every building row in YOUR BUILDINGS. Flat background; no words in the graphic.
  { surface: 'mars2-menu-collapsed', promptId: 'mars2-menu-collapsed.jpg', catalogId: 'mars2-menu-collapsed', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Collapsed panel pill (top 140, right 10). Flat background; no words in the graphic.
  { surface: 'mars2-menu-infobar', promptId: 'mars2-menu-infobar.jpg', catalogId: 'mars2-menu-infobar', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Title and status bar (the roverbar, top left). Flat background; no words in the graphic.
  { surface: 'mars2-menu-toast', promptId: 'mars2-menu-toast.jpg', catalogId: 'mars2-menu-toast', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Notice toast inside the build panel. Flat background; no words in the graphic.
  { surface: 'mars2-menu-chip', promptId: 'mars2-menu-chip.jpg', catalogId: 'mars2-menu-chip', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Status chip — registered, no home yet (see header). Flat background; no words in the graphic.
  { surface: 'mars2-menu-stick', promptId: 'mars2-menu-stick.jpg', catalogId: 'mars2-menu-stick', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Walk joystick base disc, bottom left (112 px). A control pad, not a button; flat and dark.
  { surface: 'mars2-menu-swap-from', promptId: 'mars2-menu-swap-from.jpg', catalogId: 'mars2-menu-swap-from', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Trade FROM field background in the build panel. Flat background; no words in the graphic.
  { surface: 'mars2-menu-swap-to', promptId: 'mars2-menu-swap-to.jpg', catalogId: 'mars2-menu-swap-to', zip: 'mars2-menu.zip', type: 'menu', status: 'delivered' }, // Trade TO field background in the build panel. Flat background; no words in the graphic.
];

/** The catalog id for a surface, or null when unknown. */
export function mars2WrapTextureId(surface) {
  const row = MARS2_WRAP_PLAN.find((r) => r.surface === surface);
  return row ? row.catalogId : null;
}

/** Every surface in the plan. */
export function mars2WrapSurfaces() {
  return MARS2_WRAP_PLAN.map((r) => r.surface);
}

/** The menu (DOM-background) surfaces in the plan. */
export function mars2WrapMenuSurfaces() {
  return MARS2_WRAP_PLAN.filter((r) => r.type === 'menu').map((r) => r.surface);
}

/** Surfaces whose catalog entry is missing — [] when the plan is whole. */
export function missingMars2Graphics(textureById) {
  return MARS2_WRAP_PLAN.filter((r) => !textureById(r.catalogId)).map((r) => r.surface);
}

/** A menu surface by name: 'panel' | 'callout' | 'card' |
 *  'collapsed' | 'infobar' | 'toast' | 'chip' | 'stick' |
 *  'swap-from' | 'swap-to'. Unlike Jupiter 1, the swap fields do
 *  NOT share one graphic — FROM and TO are drawn separately. */
export function mars2MenuSurface(name) {
  if (typeof name !== 'string') return null;
  return `mars2-menu-${name}`;
}
