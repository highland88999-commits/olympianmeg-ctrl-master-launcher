// lib/quidditch/wraps.js — Quidditch wraps (Merlin, Dec 16 2026):
// broom, bludger, snitch, rider robe, hoops, pitch, stands, menu
// and letter wraps. Procedural fallbacks in quidditch3d.js until
// art lands at public/textures/quidditch/ from the ONE bundle.
export const QUIDDITCH_WRAP_DIR = '/textures/quidditch';
const W = (id, surface, base, accent, pattern) => ({ id, surface, file: `${id}.jpg`, width: 512, height: 512, tile: 'mirrored', animate: 'glow light sweeps', fallback: { base, accent, pattern } });
export const QUIDDITCH_WRAPS = Object.freeze([
  W('broom-wood', 'Broom handle polished wood', '#5a3a1e', '#c9962e', 'grain'),
  W('broom-bristles', 'Broom tail bristles', '#7a5a2a', '#ffd75e', 'strands'),
  W('bludger-iron', 'Bludger iron ball', '#23262c', '#ff4d5e', 'rivets'),
  W('snitch-gold', 'Golden Snitch body', '#8a5a00', '#ffd75e', 'facets'),
  W('snitch-wings', 'Snitch wings', '#6a5a2a', '#fff2b0', 'feathers'),
  W('rider-robe', 'Rider robe (chosen character colours)', '#1d2a5a', '#ffd75e', 'trim'),
  W('rival-robe', 'Rival rider robe', '#5a1d24', '#ff8a94', 'trim'),
  W('hoop-gold', 'Goal hoops gold', '#7a5200', '#ffd75e', 'rings'),
  W('pitch-grass', 'Pitch grass night', '#14401f', '#3fae5a', 'stripes'),
  W('stands-banners', 'Stands banners', '#232b3d', '#ffd75e', 'banners'),
  W('floodlight-glow', 'Floodlight glow', '#2a3242', '#fff6d8', 'rays'),
  W('menu-panel', 'Menu / results panel', '#101828', '#ffd75e', 'stars'),
  W('letter-title', 'QUIDDITCH letter wrap, one matching wrap all letters', '#3a2a00', '#ffd75e', 'gold'),
  W('dive-orb', 'DIVE circle orb face', '#3a2a00', '#ffd75e', 'burst'),
].map((w) => Object.freeze({ ...w, path: `${QUIDDITCH_WRAP_DIR}/${w.file}`, fallback: Object.freeze(w.fallback) })));
const BY_ID = new Map(QUIDDITCH_WRAPS.map((w) => [w.id, w]));
export function quidditchWrap(id) { return BY_ID.get(id) || null; }
