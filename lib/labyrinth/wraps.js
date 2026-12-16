// lib/labyrinth/wraps.js — Maze (Labyrinth) wrap registry.
// Catalog checked first (lib/textures/catalog.js, 978 entries): no
// maze/labyrinth art existed; the scene wore procedural canvas
// painters only. Honest catalog reuses wire now — ashlar stone wall
// and flagstone floor (both 'unassigned' kit stone, given a home
// here; coordinator may reassign), mossy stone + dark stone for the
// deeper stages, and the shared starfield for the sky. The rest is a
// missing-art package (~/workspace/your_files/maze-graphics/) and
// wears its procedural fallback colour until delivery — never bare
// white, never magenta (magenta means "wrap me"). Procedural
// painters remain the load-failure fallback in the scene.

const T = '/textures/labyrinth/';

function missing(file, fallback, group, label, type) {
  return { path: `${T}${file}`, fallback, group, label, type, status: 'existing', catalogId: file.replace(/\.[^.]+$/, '') };
}
function existing(path, fallback, group, label, type, catalogId) {
  return { path, fallback, group, label, type, status: 'existing', catalogId };
}

export const LABYRINTH_WRAPS = {
  // --- Walls, floors & sky ---
  'maze-wall-stone': existing('/textures/blade-runner/kit/kit-stone-wall-ashlar.jpg', '#232833', 'Walls Floors and Sky', 'stage 1 maze wall, ashlar stone (catalog reuse)', 'wall tile', 'kit-stone-wall-ashlar'),
  'maze-wall-mossy': existing('/textures/blade-runner/ruin-mossy-stone.jpg', '#26302a', 'Walls Floors and Sky', 'stage 2 maze wall, mossy ruin stone (catalog reuse)', 'wall tile', 'blade-runner-ruin-mossy-stone'),
  'maze-wall-hedge': missing('maze-wall-hedge.jpg', '#1e3324', 'Walls Floors and Sky', 'stage 3 hedge wall variant, dark leaves with violet glints', 'wall tile'),
  'maze-floor-flagstone': existing('/textures/blade-runner/kit/kit-stone-floor-flagstone.jpg', '#1a1e28', 'Walls Floors and Sky', 'maze floor flagstones (catalog reuse)', 'floor tile', 'kit-stone-floor-flagstone'),
  'maze-floor-dark': existing('/textures/blade-runner/teal-city-b47/ennis-floor-dark-stone.jpg', '#14161e', 'Walls Floors and Sky', 'deep-stage maze floor, dark stone (catalog reuse)', 'floor tile', 'ennis-floor-dark-stone'),
  'maze-sky-starfield': existing('/textures/god-planets/shared-starfield.jpg', '#0a0c18', 'Walls Floors and Sky', 'night sky over the maze (catalog reuse)', 'sky wrap', 'shared-starfield'),
  'maze-vein-overlay': missing('maze-vein-overlay.jpg', '#241a38', 'Walls Floors and Sky', 'violet vein glow overlay that creeps over deeper walls', 'overlay wrap'),
  // --- Tokens, portal & the Eye ---
  'maze-token': missing('maze-token.jpg', '#4a2a7a', 'Tokens Portal and Eye', 'purple collectible token surface, faceted crystal', 'collectible'),
  'maze-exit-portal': missing('maze-exit-portal.jpg', '#1e5a34', 'Tokens Portal and Eye', 'green exit portal ring and shimmer centre', 'portal wrap'),
  'maze-start-disc': missing('maze-start-disc.jpg', '#1e4a3a', 'Tokens Portal and Eye', 'start-cell disc marker, worn green stone ring', 'floor marker'),
  'maze-eye': missing('maze-eye.jpg', '#6a3a3a', 'Tokens Portal and Eye', 'the Watching Eye surface, original, veined and watchful', 'creature wrap'),
  'maze-player-orb': missing('maze-player-orb.jpg', '#0f4a42', 'Tokens Portal and Eye', 'player orb surface, teal glass with inner light', 'character wrap'),
  // --- Menus, orbs & UI ---
  'maze-banner': missing('maze-banner.jpg', '#2a2140', 'Menus Orbs and UI', 'maze banner and loading header, stone corridor and eye', 'banner'),
  'maze-menu-row': missing('maze-menu-row.webp', '#2a2140', 'Menus Orbs and UI', 'program menu row for the maze', 'menu row'),
  'maze-info-block': missing('maze-info-block.jpg', '#1e1830', 'Menus Orbs and UI', '7-second info block background', 'panel tile'),
  'maze-orb-dpad': missing('maze-orb-dpad.webp', '#2a2140', 'Menus Orbs and UI', 'd-pad direction orb face set base, plain disc', 'orb face'),
  // --- Landing (Dec 16 package: labyrinth-landing-graphics, 12) ---
  'maze-landing-hero': missing('maze-landing-hero.jpg', '#1e1830', 'Landing', 'landing hero, maze from above under the watching eye', 'hero banner'),
  'maze-title-letters': missing('maze-title-letters.jpg', '#4a2a7a', 'Landing', 'one matching wrap for all title letters, violet stone and vein glow', 'letter wrap'),
  'maze-stage-card': missing('maze-stage-card.jpg', '#241a38', 'Landing', 'stage card background, dark corridor arch', 'card tile'),
  'maze-enter-button': missing('maze-enter-button.jpg', '#3a1a6a', 'Landing', 'enter-the-maze button face, portal glow on stone', 'button face'),
  'maze-eye-emblem': missing('maze-eye-emblem.jpg', '#2a1430', 'Landing', 'watching eye emblem for landing and HUD', 'emblem'),
  'maze-token-icon': missing('maze-token-icon.jpg', '#4a2a7a', 'Landing', 'purple token icon on dark ground', 'icon'),
  'maze-portal-icon': missing('maze-portal-icon.jpg', '#1e5a34', 'Landing', 'green exit portal icon on dark ground', 'icon'),
  'maze-hud-pill': missing('maze-hud-pill.jpg', '#1e1830', 'Landing', 'HUD pill background, smoked violet stone', 'panel tile'),
  'maze-victory': missing('maze-victory.jpg', '#14301e', 'Landing', 'victory backdrop, eye closing over dawn maze', 'backdrop'),
  'maze-deep-wall': missing('maze-deep-wall.jpg', '#14101f', 'Landing', 'deepest-stage wall, near-black stone violet veins', 'wall tile'),
  'maze-deep-floor': missing('maze-deep-floor.jpg', '#100d18', 'Landing', 'deepest-stage floor, black flagstone faint glow cracks', 'floor tile'),
  'maze-loading': missing('maze-loading.jpg', '#1e1830', 'Landing', 'loading backdrop, corridor and distant portal', 'backdrop'),
};

export const LABYRINTH_WRAP_GROUPS = ['Walls Floors and Sky', 'Tokens Portal and Eye', 'Menus Orbs and UI', 'Landing'];

/** Wrap for a surface ID — unknown IDs get safe slate, never white. */
export function labyrinthWrapFor(surfaceId) {
  return LABYRINTH_WRAPS[surfaceId] || { path: null, fallback: '#232833', group: 'Walls Floors and Sky', label: surfaceId, type: 'wrap', status: 'missing', catalogId: null };
}

/** Wall/floor surfaces per stage index (0-based); deeper = darker. */
export function labyrinthStageSurfaces(stageIndex = 0) {
  if (stageIndex >= 6) return { wall: 'maze-deep-wall', floor: 'maze-deep-floor' };
  if (stageIndex >= 2) return { wall: 'maze-wall-hedge', floor: 'maze-floor-dark' };
  if (stageIndex === 1) return { wall: 'maze-wall-mossy', floor: 'maze-floor-dark' };
  return { wall: 'maze-wall-stone', floor: 'maze-floor-flagstone' };
}
