// lib/sports/omega.js — Omega Olympia's shared helpers (Merlin, Nov 29, 2026).
//
// Pure math + data: no DOM, no three.js imports. Safe to import in node
// for headless testing and in the sports-complex page.
//
// The complex is Omega Olympia's now: the Olympics circles are omega
// symbols in five colours, the island floats in eternal lava, a stone
// path leads from the spawn up to the podium and the portals, and
// falling in the lava sends you back to the edge of the path.

// The five omega colours (Merlin's words): gold, silver, deep blood
// red, ocean blue, magenta. Sports take them in turn, in ring order.
export const OMEGA_COLORS = Object.freeze([
  '#ffd700', // gold
  '#c0c0c0', // silver
  '#8b0000', // deep blood red
  '#006994', // ocean blue
  '#ff00ff', // magenta
]);
export const OMEGA_COLOR_NAMES = Object.freeze([
  'gold',
  'silver',
  'deep blood red',
  'ocean blue',
  'magenta',
]);

// Colour for the i-th sport ring (0-based): cycles through the five.
export function omegaColorForIndex(i) {
  const n = OMEGA_COLORS.length;
  return OMEGA_COLORS[((i % n) + n) % n];
}
export function omegaNameForIndex(i) {
  const n = OMEGA_COLOR_NAMES.length;
  return OMEGA_COLOR_NAMES[((i % n) + n) % n];
}

// ---- Island + stone path geometry (world units, metres) ----
// The whole complex (plaza r 26, track to 31, stands/banners/towers
// at 33–38) is an island of radius 40. Beyond it: eternal lava.
// The stone path crosses the lava from the spawn clearing to the
// island's south edge, then on to the podium at the centre.
export const OMEGA_ISLAND_R = 40;
export const OMEGA_PATH_HALF_W = 3.5;
export const OMEGA_PATH_Z0 = 38; // island south edge
export const OMEGA_PATH_Z1 = 64; // path end (spawn clearing)
export const OMEGA_SPAWN = Object.freeze({ x: 0, z: 62, yaw: 0 });

// Safe ground: the island disc, or the stone path rectangle. Anywhere
// else is lava — the walker respawns at the edge of the path.
export function isOnSafeGround(x, z) {
  if (Math.hypot(x, z) <= OMEGA_ISLAND_R) return true;
  if (
    Math.abs(x) <= OMEGA_PATH_HALF_W &&
    z >= OMEGA_PATH_Z0 &&
    z <= OMEGA_PATH_Z1
  ) {
    return true;
  }
  return false;
}

// ---- Podium steps (Merlin: the path leads UP to the podium) ----
// Three concentric stone rings at the centre, under the trophy:
// outer r 5.5 at 0.3, middle r 4.0 at 0.6, inner r 2.6 at 0.9.
// The walker climbs them via groundHeight (stepWalker snapY).
export const OMEGA_PODIUM_STEPS = Object.freeze([
  { r: 5.5, h: 0.3 },
  { r: 4.0, h: 0.6 },
  { r: 2.6, h: 0.9 },
]);
export function podiumHeight(x, z) {
  const d = Math.hypot(x, z);
  if (d > 5.5) return 0;
  if (d > 4.0) return 0.3;
  if (d > 2.6) return 0.6;
  return 0.9;
}

// ---- Proximity video distances (metres from a portal's ground point) ----
// A portal video rests paused; walking within PLAY_DIST starts it;
// walking beyond PAUSE_DIST pauses it again (hysteresis, so it never
// flutters at the boundary). Walking through a ring (ENTER_DIST)
// plays the video to its end fullscreen, then transports.
export const OMEGA_VIDEO_PLAY_DIST = 10;
export const OMEGA_VIDEO_PAUSE_DIST = 12;
export const OMEGA_RING_ENTER_DIST = 2.2;
// After cancelling a walk-through (Esc), the ring re-arms only once
// the walker has stepped this far away from it.
export const OMEGA_REARM_DIST = 4;
