// lib/master-world/omega-blend.js — Omega blend + street level
// + bookmarks maths (Merlin Dec 27 2026): the whole Master
// World blended gold-Omega on black, edge to edge behind the
// controls, device adaptable, no overlap; the Omega and the
// flags fade as you go deep so the world itself is revealed.
// Pure + pinned by tests/master-world-omega.test.mjs.

export const OMEGA_GOLD = '#d4af37';
export const OMEGA_BLACK = '#000000';

const clamp01 = (x) => Math.max(0, Math.min(1, x));
// Log-span ramp: 0 at span<=lo, 1 at span>=hi.
const ramp = (span, lo, hi) =>
  clamp01((Math.log(Math.max(span, 0.01)) - Math.log(lo))
    / (Math.log(hi) - Math.log(lo)));

// The gold Omega is strongest at whole-world span and fades
// deep (never fully gone — a whisper stays behind the world).
export function omegaAlphaForSpan(spanLon) {
  return 0.05 + 0.5 * ramp(spanLon, 14, 200);
}
// Flags wear full at country/continent span and fade deep, so
// going deep reveals the land/world under them, not a flag.
export function flagAlphaForSpan(spanLon) {
  return 0.16 + 0.84 * ramp(spanLon, 7, 55);
}
// Edge to edge on any device: the Omega glyph is sized off the
// longer screen edge, so it bleeds off both pairs of edges in
// portrait and landscape alike.
export function omegaFontPx(width, height) {
  return Math.ceil(Math.max(width, height) * 1.18);
}

// --- Street level -------------------------------------------------
// Deterministic modelled street for a true lat/lon: the same
// place always grows the same street (seeded by its coords),
// labelled modelled in the UI until that place's R.E.M. street
// layer is the one under your feet.
export function streetSeed(lat, lon) {
  let h = 2166136261;
  const s = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function streetBuildings(lat, lon, count = 14) {
  let h = streetSeed(lat, lon);
  const next = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    return (h % 10000) / 10000;
  };
  return Array.from({ length: count }, (_, i) => ({
    side: i % 2 === 0 ? -1 : 1,
    depth: Math.floor(i / 2), // 0 nearest the viewer
    height: 0.35 + next() * 0.95, // fraction of skyline
    width: 0.7 + next() * 0.6,
    hue: Math.floor(next() * 360),
    lit: 0.25 + next() * 0.6, // lit-window share
  }));
}
export function placeLabel(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(3)}°${ns} ${Math.abs(lon).toFixed(3)}°${ew}`;
}

// --- Bookmarks carousel -------------------------------------------
// Names resize to fit: the longest name still fits inside
// 180px (Merlin Dec 27) — font shrinks, never truncates, never
// overlaps its neighbours.
export const BOOKMARK_NAME_MAX_PX = 180;
export function bookmarkNameFontPx(name, maxPx = BOOKMARK_NAME_MAX_PX,
  basePx = 22) {
  const len = Math.max(1, String(name || '').length);
  // ~0.62em average glyph advance at weight 800.
  const fit = maxPx / (len * 0.62);
  return Math.max(9, Math.min(basePx, Math.floor(fit)));
}
export function carouselStep(index, length, dir) {
  if (!length) return 0;
  return ((index + dir) % length + length) % length;
}
// Slow neon colour change: one full hue cycle a minute.
export function neonHueAt(seconds, offset = 0) {
  return ((seconds * 6 + offset) % 360 + 360) % 360;
}
export const BOOKMARK_TABS = Object.freeze(['saved', 'travelled']);
export const OVERLAY_DEFAULTS = Object.freeze({
  minimized: false, tab: 'saved', travelMode: null,
  // Bottom info panel minimized away from the board (Merlin
  // Dec 28): remembered on this device; the cloud prefs table
  // has no column for it yet, so it does not travel — honest.
  panelMinimized: false,
});
export function normaliseOverlayPrefs(p) {
  return {
    minimized: !!(p && p.minimized),
    tab: BOOKMARK_TABS.includes(p && p.tab) ? p.tab : 'saved',
    travelMode: ['free-roam', 'navigation'].includes(p && p.travelMode)
      ? p.travelMode : null,
    panelMinimized: !!(p && p.panelMinimized),
  };
}
// One travelled entry per place: re-travelling refreshes it.
export function bookmarkKey(b) {
  return `${b.kind}|${String(b.name || '').toLowerCase()}|`
    + `${Number(b.lat).toFixed(1)},${Number(b.lon).toFixed(1)}`;
}
export function dedupeBookmarks(list, cap = 60) {
  const seen = new Set();
  const out = [];
  for (const b of list || []) {
    const k = bookmarkKey(b);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(b);
    if (out.length >= cap) break;
  }
  return out;
}
