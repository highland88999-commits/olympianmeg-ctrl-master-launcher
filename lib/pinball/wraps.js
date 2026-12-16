// lib/pinball/wraps.js — Omega Pinball graphic wraps registry
// (Merlin, Dec 16 2026: pinball wraps round, graphics in the ONE
// bundle). One entry per wrapped surface: playfield, cabinet,
// flippers, bumpers, backglass, menus and the small parts between.
//
// CATALOG CHECKED FIRST (lib/textures/catalog.js, 867 entries):
// no pinball wrap existed. Honest reuses that DO exist and are
// named per entry below as `reuse` inspiration/fallback kin —
// arena-nebula (music-arena), blade-runner-proj-omega (gold omega
// grid), tyrell black marble, kit-portal-frame-neon — but none is
// a pinball surface, so the 12 surfaces get their own art in
// public/textures/pinball/ (package: pinball-graphics map CSV).
// Until that art lands, every surface paints its PROCEDURAL
// fallback (base + accent + pattern) — never white, never magenta
// (magenta in-world means "wrap me"), never a black void.
//
// WRAP RULES (standing): mirrored in every edge when tiled, and
// the light on the wrap animates (render.js scrolls/pulses the
// pattern offset; reduced-motion holds it still).
//
// Pure module: no DOM, no THREE — node tests pin the registry.

export const PINBALL_WRAP_DIR = '/textures/pinball';

export const PINBALL_WRAPS = Object.freeze([
  { id: 'playfield', surface: 'Playfield floor (whole table, under the ball)', file: 'playfield.jpg', width: 1024, height: 2048, tile: 'cover', animate: 'slow light sweep up the table', reuse: 'arena-nebula', fallback: { base: '#141033', accent: '#7a5cff', pattern: 'mandala' } },
  { id: 'cabinet', surface: 'Cabinet / letterbox surround (fills the screen edges)', file: 'cabinet.jpg', width: 1024, height: 1024, tile: 'mirrored', animate: 'pattern scroll, mirrored edges', reuse: 'tyrell-hall-wall-black-marble', fallback: { base: '#0d0a24', accent: '#3ae0ff', pattern: 'chevron' } },
  { id: 'backglass', surface: 'Backglass (menu backdrop behind title/score)', file: 'backglass.jpg', width: 1024, height: 1024, tile: 'cover', animate: 'glow pulse behind the title', reuse: 'blade-runner-proj-omega', fallback: { base: '#1a0f38', accent: '#ffc233', pattern: 'omega-grid' } },
  { id: 'menu-panel', surface: 'Menu panel (intro / game-over card)', file: 'menu-panel.jpg', width: 1024, height: 1024, tile: 'mirrored', animate: 'edge light shimmer', reuse: null, fallback: { base: '#120e2e', accent: '#00ffcc', pattern: 'circuit' } },
  { id: 'flipper', surface: 'Flippers (left + right bats)', file: 'flipper.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'brightens on press', reuse: 'kit-portal-frame-neon', fallback: { base: '#3b2a8f', accent: '#ff4d7a', pattern: 'stripes' } },
  { id: 'bumper-cap', surface: 'Bumper caps (3 pop bumpers)', file: 'bumper-cap.jpg', width: 512, height: 512, tile: 'cover', animate: 'flash ring on hit', reuse: null, fallback: { base: '#0e5a66', accent: '#00ffcc', pattern: 'rings' } },
  { id: 'slingshot', surface: 'Slingshot faces (2 kickers)', file: 'slingshot.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'flash on kick', reuse: null, fallback: { base: '#4a1440', accent: '#ff4d7a', pattern: 'triangles' } },
  { id: 'target-star', surface: 'Star rollover targets (3, lit/unlit)', file: 'target-star.jpg', width: 512, height: 512, tile: 'cover', animate: 'gold glow when lit', reuse: null, fallback: { base: '#4a3200', accent: '#ffc233', pattern: 'star' } },
  { id: 'ball', surface: 'Ball (chrome sphere skin)', file: 'ball.jpg', width: 512, height: 512, tile: 'cover', animate: 'highlight travels with roll', reuse: null, fallback: { base: '#8a7fd6', accent: '#ffe9f4', pattern: 'chrome' } },
  { id: 'plunger-lane', surface: 'Plunger lane + charge gauge', file: 'plunger-lane.jpg', width: 512, height: 1024, tile: 'mirrored', animate: 'charge light climbs the lane', reuse: null, fallback: { base: '#2a0f2e', accent: '#ffc233', pattern: 'chevron' } },
  { id: 'wall-rail', surface: 'Walls / rails / top arc trim', file: 'wall-rail.jpg', width: 512, height: 512, tile: 'mirrored', animate: 'light runs along the rail', reuse: 'kit-portal-frame-neon', fallback: { base: '#0b3550', accent: '#3ae0ff', pattern: 'stripes' } },
  { id: 'apron', surface: 'Apron / drain card (bottom of table, HUD backing)', file: 'apron.jpg', width: 1024, height: 512, tile: 'mirrored', animate: 'soft shimmer', reuse: null, fallback: { base: '#160f36', accent: '#7a5cff', pattern: 'omega-grid' } },
].map((w) => Object.freeze({ ...w, path: `${PINBALL_WRAP_DIR}/${w.file}`, fallback: Object.freeze(w.fallback) })));

const BY_ID = new Map(PINBALL_WRAPS.map((w) => [w.id, w]));

/** One wrap by id, or null. */
export function pinballWrap(id) {
  return BY_ID.get(id) || null;
}

/** CSS background stack for a wrap: art first, procedural-kin
 *  gradient under it, so a missing file never shows white/black. */
export function pinballWrapCss(id) {
  const w = pinballWrap(id);
  if (!w) return 'linear-gradient(180deg,#141033,#0d0a24)';
  return `url("${w.path}"), radial-gradient(120% 90% at 50% 0%, ${w.fallback.accent}33 0%, ${w.fallback.base} 55%, #0a0720 100%)`;
}
