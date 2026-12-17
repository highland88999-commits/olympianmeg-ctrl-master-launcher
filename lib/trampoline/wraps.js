// lib/trampoline/wraps.js — Trampoline platform-jump wrap registry.
// Catalog checked first (lib/textures/catalog.js, 978 entries): no
// trampoline game or trampoline art existed. Honest catalog reuses
// wire now (meadow ground, jump orb face, tree star, gold ring band —
// all 'current'); the rest is a missing-art package
// (~/workspace/your_files/trampoline-graphics/) and wears its
// procedural fallback colour until delivery — never bare white,
// never magenta (magenta means "wrap me").

const T = '/textures/trampoline/';

function missing(file, fallback, group, label, type) {
  return { path: `${T}${file}`, fallback, group, label, type, status: 'existing', catalogId: file.replace(/\.[^.]+$/, '') };
}
function existing(path, fallback, group, label, type, catalogId) {
  return { path, fallback, group, label, type, status: 'existing', catalogId };
}

export const TRAMPOLINE_WRAPS = {
  // --- Sky & ground ---
  'tramp-sky-day': missing('tramp-sky-day.jpg', '#7fb2d9', 'Sky and Ground', 'bright daytime sky dome, soft clouds, high-altitude light', 'sky wrap'),
  'tramp-sky-dusk': missing('tramp-sky-dusk.jpg', '#8a6a8f', 'Sky and Ground', 'dusk sky band for the high climb, violet into gold', 'sky wrap'),
  'tramp-ground-meadow': existing('/textures/solar-suite/solar-meadow-grass.jpg', '#4a7a3a', 'Sky and Ground', 'meadow ground far below the climb (catalog reuse)', 'ground wrap', 'solar-meadow-grass'),
  'tramp-cloud-platform': missing('tramp-cloud-platform.jpg', '#cfe0ea', 'Sky and Ground', 'cloud platform top surface, soft and springy looking', 'platform wrap'),
  // --- Trampolines & platforms ---
  'tramp-mat': missing('tramp-mat.jpg', '#2e5a8a', 'Trampolines and Platforms', 'trampoline mat, woven dark blue with a centre target ring', 'mat wrap'),
  'tramp-mat-gold': missing('tramp-mat-gold.jpg', '#8a6a1e', 'Trampolines and Platforms', 'golden super-trampoline mat, woven gold with centre ring', 'mat wrap'),
  'tramp-frame': missing('tramp-frame.jpg', '#5a4632', 'Trampolines and Platforms', 'trampoline frame and spring pad ring, painted steel and padding', 'frame wrap'),
  'tramp-platform-wood': missing('tramp-platform-wood.jpg', '#7a5a38', 'Trampolines and Platforms', 'wooden platform planks with rope edge', 'platform wrap'),
  'tramp-platform-stone': missing('tramp-platform-stone.jpg', '#6a6f76', 'Trampolines and Platforms', 'floating stone platform top, carved edge', 'platform wrap'),
  'tramp-spring': missing('tramp-spring.jpg', '#8a8f96', 'Trampolines and Platforms', 'coil spring booster pad surface', 'booster wrap'),
  'tramp-goal-ring': existing('/textures/hub/rings/hub-gold-ring-band.jpg', '#a8842a', 'Trampolines and Platforms', 'sky-gate goal ring band (catalog reuse)', 'goal wrap', 'hub-gold-ring-band'),
  // --- Collectibles & character ---
  'tramp-star': existing('/textures/hub/tree/tree-star.jpg', '#c9a83a', 'Collectibles and Character', 'collectible star (catalog reuse)', 'collectible', 'tree-star'),
  'tramp-bouncer': missing('tramp-bouncer.jpg', '#d98a5a', 'Collectibles and Character', 'original round bouncer character sheet, joyful, no words', 'character sheet'),
  'tramp-trail': missing('tramp-trail.jpg', '#a8c8e0', 'Collectibles and Character', 'soft motion-trail ribbon overlay for big bounces', 'overlay wrap'),
  // --- Menus, orbs & UI ---
  'tramp-banner': missing('tramp-banner.jpg', '#3a6a9a', 'Menus Orbs and UI', 'trampoline game banner and loading header', 'banner'),
  'tramp-menu-row': missing('tramp-menu-row.webp', '#3a6a9a', 'Menus Orbs and UI', 'program menu row for the trampoline game', 'menu row'),
  'tramp-info-block': missing('tramp-info-block.jpg', '#2e4a66', 'Menus Orbs and UI', '7-second info block background', 'panel tile'),
  'tramp-orb-jump': existing('/textures/perfect-storm/orb-jump.webp', '#2e5a8a', 'Menus Orbs and UI', 'jump orb face (catalog reuse)', 'orb face', 'orb-jump'),
  'tramp-orb-left': missing('tramp-orb-left.webp', '#2e4a66', 'Menus Orbs and UI', 'steer-left orb face, plain disc, left chevron', 'orb face'),
  'tramp-orb-right': missing('tramp-orb-right.webp', '#2e4a66', 'Menus Orbs and UI', 'steer-right orb face, plain disc, right chevron', 'orb face'),
  // --- Dec 16 upgrade sections (screenshot pass) ---
  'tramp-sky-sunset': missing('tramp-sky-sunset.jpg', '#d98a6a', 'Sky and Ground', 'sunset sky band behind the sky gate, gold into violet, soft clouds', 'sky wrap'),
  'tramp-cloud-edge': missing('tramp-cloud-edge.jpg', '#e8f0f6', 'Sky and Ground', 'cloud platform edge and underside, billowing rim light', 'platform wrap'),
  'tramp-platform-gold': missing('tramp-platform-gold.jpg', '#a8842a', 'Trampolines and Platforms', 'golden floating platform top near the gate, engraved ring', 'platform wrap'),
  'tramp-frame-pad': missing('tramp-frame-pad.jpg', '#3a6a9a', 'Trampolines and Platforms', 'trampoline spring pad ring, padded segments, stitched seams', 'frame wrap'),
  'tramp-letter-wrap': missing('tramp-letter-wrap.jpg', '#2e5a8a', 'Menus Orbs and UI', 'one matching wrap for all title letters: sky blue into gold cloud light, no text', 'letter wrap'),
  'tramp-hud-pill': missing('tramp-hud-pill.jpg', '#1c2e44', 'Menus Orbs and UI', 'dark sky-glass HUD pill surface with thin gold edge', 'panel tile'),
  'tramp-orb-fullscreen': missing('tramp-orb-fullscreen.webp', '#2e4a66', 'Menus Orbs and UI', 'fullscreen orb face, plain disc, corner brackets', 'orb face'),
  'tramp-orb-info': missing('tramp-orb-info.webp', '#2e4a66', 'Menus Orbs and UI', 'info orb face, plain disc, lowercase i', 'orb face'),
  'tramp-orb-share': missing('tramp-orb-share.webp', '#2e5a4a', 'Menus Orbs and UI', 'share-run orb face, plain disc, share arrow', 'orb face'),
  'tramp-board-panel': missing('tramp-board-panel.jpg', '#24405e', 'Menus Orbs and UI', 'leaderboard panel tile, deep sky blue with gold pinstripes', 'panel tile'),
};


export const TRAMPOLINE_WRAP_GROUPS = ['Sky and Ground', 'Trampolines and Platforms', 'Collectibles and Character', 'Menus Orbs and UI'];

/** Wrap for a surface ID — unknown IDs get safe sky blue, never white. */
export function trampolineWrapFor(surfaceId) {
  return TRAMPOLINE_WRAPS[surfaceId] || { path: null, fallback: '#7fb2d9', group: 'Sky and Ground', label: surfaceId, type: 'wrap', status: 'missing', catalogId: null };
}
