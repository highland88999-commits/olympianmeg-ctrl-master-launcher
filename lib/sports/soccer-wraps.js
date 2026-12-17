// lib/sports/soccer-wraps.js — soccer wraps (Merlin, Dec 16 2026):
// pitch, ball, stands, scoreboard, menu/letter and orb faces, plus
// replacement art for the missing 'Veins in the Mountains' hoodie
// graphic (its Printful preview URL 403s — verified Dec 16; every
// other hoodie preview answers 200). Procedural fallbacks stay in
// the page/cgi until art lands at public/textures/soccer/ from the
// ONE Dec 16 evening bundle; wiring already loads these paths and
// keeps the fallback on any load error, so art drops in with no
// code change.
export const SOCCER_WRAP_DIR = '/textures/soccer';
const W = (id, surface, base, accent, pattern, width = 512, height = 512) => ({
  id, surface, file: `${id}.jpg`, width, height, tile: 'mirrored',
  animate: 'floodlight sheen sweeps', fallback: { base, accent, pattern },
});
export const SOCCER_WRAPS = Object.freeze([
  W('pitch-grass', 'Pitch grass, mow stripes night', '#14532d', '#22c55e', 'stripes', 1024, 1024),
  W('ball-panels', 'Match ball panelled leather', '#f8fafc', '#111827', 'pentagons'),
  W('goal-net', 'Goal netting weave', '#e2e8f0', '#94a3b8', 'grid'),
  W('crowd-stand', 'Stand backdrop crowd speckle', '#0f172a', '#f59e0b', 'speckle', 1024, 512),
  W('floodlight-glow', 'Floodlight head glow', '#fefce8', '#fde68a', 'rays'),
  W('scoreboard-trim', 'Scoreboard gold trim', '#92400e', '#fbbf24', 'bands', 1024, 256),
  W('menu-panel', 'Menu / kit picker panel', '#052e16', '#4ade80', 'stars', 1024, 1024),
  W('letter-title', 'SOCCER letter wrap, one matching wrap all letters', '#052e16', '#bbf7d0', 'grass'),
  W('shoot-orb', 'SHOOT circle orb face', '#14532d', '#4ade80', 'burst'),
  W('pass-orb', 'PASS circle orb face', '#1e3a8a', '#93c5fd', 'arrows'),
  W('cross-orb', 'CROSS circle orb face', '#4c1d95', '#c4b5fd', 'arc'),
  W('slide-orb', 'SLIDE circle orb face', '#134e4a', '#5eead4', 'streaks'),
  W('power-meter-ring', 'SHOOT hold power meter ring', '#450a0a', '#fbbf24', 'ring'),
  W('kit-fabric', 'Kit fabric weave (hoodie jersey cloth)', '#1e293b', '#e2e8f0', 'weave'),
  W('veins-hoodie-art', 'Veins in the Mountains hoodie art (replacement for missing graphic)', '#0b2536', '#7dd8ff', 'topographic-veins', 1024, 1024),
  W('crowd-seat', 'Crowd seat shell rows', '#1e293b', '#f59e0b', 'rows'),
].map((w) => Object.freeze({ ...w, path: `${SOCCER_WRAP_DIR}/${w.file}`, fallback: Object.freeze(w.fallback) })));
const BY_ID = new Map(SOCCER_WRAPS.map((w) => [w.id, w]));
export function soccerWrap(id) { return BY_ID.get(id) || null; }
