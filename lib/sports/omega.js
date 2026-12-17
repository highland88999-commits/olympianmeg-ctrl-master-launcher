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
// red, ocean blue, violet. Sports take them in turn, in ring order.
// (Violet replaces magenta Dec 16: magenta in-world means "wrap me".)
export const OMEGA_COLORS = Object.freeze([
  '#ffd700', // gold
  '#c0c0c0', // silver
  '#8b0000', // deep blood red
  '#006994', // ocean blue
  '#8b5cf6', // violet (was magenta; magenta means wrap me)
]);
export const OMEGA_COLOR_NAMES = Object.freeze([
  'gold',
  'silver',
  'deep blood red',
  'ocean blue',
  'violet',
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

// ---- Portal billboard scale cap (Soccer Round, Nov 30, 2026) ----
// A portal's name pill (6 m wide) and Ω glyph (3.4 m) are billboarded, so
// at 2–3 m they subtend most of the screen and swallow the header (seen on
// Merlin's phone: the Tennis pill covered "Ω OMEGA OLYMPIA'S"). Scale both
// by the walker's distance: full size at FULL_DIST and beyond, shrinking
// linearly to MIN_SCALE up close — small enough that neither can ever
// reach the header row.
export const OMEGA_PILL_FULL_DIST = 9;
export const OMEGA_PILL_MIN_SCALE = 0.22;
export function omegaPillScale(dist) {
  const d = Number.isFinite(dist) ? dist : 0;
  return Math.max(OMEGA_PILL_MIN_SCALE, Math.min(1, d / OMEGA_PILL_FULL_DIST));
}

// ---- Portal name-pill header fade (Soccer Round fix, Nov 30, 2026) ----
// The pill scale cap alone cannot keep a 6 m label off the DOM header:
// at ~8 m the label's projected top lands inside the header band, and no
// scale is small enough to clear it without making the pill unreadable
// everywhere. So the label fades out while its projected top edge would
// cover the header, and fades back as the walker moves on. The Ω glyph
// never reaches the header (its centre projects far below it), so only
// the label fades. Pure + node-testable.
//   projectedTopPx: the label sprite's projected top edge (CSS px).
//   headerBottomPx: the DOM header's bottom edge (CSS px).
// Returns 0 (fully faded) at/above the header, 1 (fully opaque) once the
// top sits FADE_PX below it, smoothstepped between.
export const OMEGA_LABEL_FADE_PX = 24;
export function omegaLabelOpacity(projectedTopPx, headerBottomPx = 58) {
  const t = Number.isFinite(projectedTopPx) ? projectedTopPx : headerBottomPx + OMEGA_LABEL_FADE_PX;
  const h = Number.isFinite(headerBottomPx) ? headerBottomPx : 58;
  if (t <= h) return 0;
  if (t >= h + OMEGA_LABEL_FADE_PX) return 1;
  const u = (t - h) / OMEGA_LABEL_FADE_PX;
  return u * u * (3 - 2 * u); // smoothstep
}

// ---- Championship banner ring (Soccer Round fix, Nov 30, 2026) ----
// Eight banners at r 33. The ring is offset by half a step so no banner
// stands on the walking line: the old ring put a pole dead-centre at
// (0, 33), a full-height black bar in the walker's face from 2–4 m. Now
// the nearest banners sit ±22.5° off-axis, ~12.6 m off the path.
export const OMEGA_BANNER_COUNT = 8;
export const OMEGA_BANNER_R = 33;
export function omegaBannerAngle(i) {
  return ((i + 0.5) / OMEGA_BANNER_COUNT) * Math.PI * 2;
}
export function omegaBannerPos(i) {
  const a = omegaBannerAngle(i);
  return { x: Math.cos(a) * OMEGA_BANNER_R, z: Math.sin(a) * OMEGA_BANNER_R };
}

// ---- Island stone + stands brightening (Soccer Round fix, Nov 30, 2026) ----
// From the stone path the island read as a black void. Two mechanisms:
// (a) the stands wear the brighter crowd speckle (brightCrowdMaps in
// cgi.js — mean ~133 vs the shared crowdMaps' ~27) instead of a colour
// multiplier: a 3.5x multiplier was measured to lift the render only
// ~2.5x (dim lighting + sRGB compression) and left the stands dark
// navy (11, 18, 35) — the multiplier is gone, the speckle carries it.
// (b) a warm south fill light (the lava glow) so the stands' faces the
// walker sees actually catch light. The apron stone keeps its 3.0x
// colour multiplier. The shared crowdMaps/stoneMaps textures are
// untouched, so hockey/soccer/kombat keep their own look.
export const OMEGA_APRON_BRIGHTEN = 3.0;
export const OMEGA_STAND_FILL_COLOR = 0xffa040;
export const OMEGA_STAND_FILL_INTENSITY = 0.6;
export const OMEGA_STAND_FILL_POS = Object.freeze([0, 20, 60]);
export const OMEGA_STAND_FILL_TARGET = Object.freeze([0, 2, 0]);

// ---- South gate through the stands (Merlin, Dec 16, 2026) ----
// The south stand sat dead across the stone-path entrance, so the
// walker crossed the bridge and walked straight THROUGH a solid
// crowd wall. The stand now splits around a gate opening aligned
// with the path, with a visible arch over it. Segments are pure
// data so tests can prove the walking line is open and the wall
// either side stays solid (colliders ride the segments).
export const OMEGA_GATE_HALF_W = 5; // opening half-width (path half 3.5 + margin)
export const OMEGA_STAND_R = 36;
export const OMEGA_STAND_LEN = 30;
export function omegaStandSegments() {
  const segs = [];
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const a = (sIdx / 4) * Math.PI * 2;
    const cx = Math.cos(a) * OMEGA_STAND_R;
    const cz = Math.sin(a) * OMEGA_STAND_R;
    // Tangent direction along the stand's length.
    const tx = -Math.sin(a); const tz = Math.cos(a);
    if (sIdx === 1) {
      // South stand (0, +36): two segments, gate gap in the middle.
      const segLen = (OMEGA_STAND_LEN / 2) - OMEGA_GATE_HALF_W;
      for (const side of [-1, 1]) {
        const off = side * (OMEGA_GATE_HALF_W + segLen / 2);
        segs.push({ x: cx + tx * off, z: cz + tz * off, len: segLen, angle: a, gate: true });
      }
    } else {
      segs.push({ x: cx, z: cz, len: OMEGA_STAND_LEN, angle: a, gate: false });
    }
  }
  return segs;
}
// Collider circles along each stand segment (r 2.2, spaced 3.6 m) so
// no one walks through the crowd wall; the gate gap stays open.
export function omegaStandColliders() {
  const out = [];
  for (const seg of omegaStandSegments()) {
    const tx = -Math.sin(seg.angle); const tz = Math.cos(seg.angle);
    // Inset from segment ends so edge colliders never narrow the gate.
    const span = Math.max(0, seg.len - 2.4);
    const n = Math.max(1, Math.ceil(span / 2.4));
    for (let i = 0; i <= n; i++) {
      const off = -span / 2 + (span * i) / n;
      out.push({ x: seg.x + tx * off, z: seg.z + tz * off, r: 2.3 });
    }
  }
  return out;
}

// ---- Smaller portal labels (Merlin, Dec 16, 2026) ----
// Name pills were 6 m wide and the Omega glyph 3.4 m: from spawn the
// far labels stacked over the near portals. Smaller base size, and
// far labels fade so the ring reads near-to-far instead of all at once.
export const OMEGA_LABEL_W = 4.4;
export const OMEGA_LABEL_H = 0.825;
export const OMEGA_GLYPH_SIZE = 2.6;
export function omegaLabelDistanceOpacity(dist) {
  const d = Number.isFinite(dist) ? dist : 0;
  if (d <= 24) return 1;
  if (d >= 48) return 0.18;
  const u = (d - 24) / 24;
  return 1 - u * u * (3 - 2 * u) * 0.82;
}
