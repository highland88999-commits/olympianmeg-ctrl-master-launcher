// lib/light-particle/colors.js — full-spectrum colour logic for the
// Light Particle Engine. Pure math, no DOM: the page renders the hue
// wheel and passes pointer positions in, so every conversion the UI
// relies on is tested here.

/**
 * Colour palettes. Each is a centre hue plus how far particles may
 * wander from it (spread), with saturation/lightness for the glow.
 * `mode` maps onto the engine's particleColor modes where one exists;
 * palettes without an engine mode render through their hue/spread.
 */
export const PALETTES = Object.freeze([
  { id: 'prism', label: 'Prism', hue: 190, spread: 180, saturation: 95, lightness: 60, mode: 'prism' },
  { id: 'ember', label: 'Ember', hue: 24, spread: 36, saturation: 95, lightness: 55, mode: 'ember' },
  { id: 'ice', label: 'Ice', hue: 205, spread: 40, saturation: 90, lightness: 65, mode: 'ice' },
  { id: 'mono', label: 'Mono', hue: 0, spread: 0, saturation: 0, lightness: 70, mode: 'mono' },
  { id: 'sunset', label: 'Sunset', hue: 18, spread: 70, saturation: 92, lightness: 58, mode: 'custom' },
  { id: 'ocean', label: 'Ocean', hue: 195, spread: 60, saturation: 88, lightness: 55, mode: 'custom' },
  { id: 'forest', label: 'Forest', hue: 130, spread: 55, saturation: 80, lightness: 50, mode: 'custom' },
  { id: 'violet', label: 'Violet storm', hue: 275, spread: 65, saturation: 92, lightness: 62, mode: 'custom' },
  { id: 'candy', label: 'Candy', hue: 320, spread: 90, saturation: 95, lightness: 68, mode: 'custom' },
  { id: 'gold', label: 'Olympus gold', hue: 45, spread: 28, saturation: 95, lightness: 58, mode: 'custom' },
]);

export function paletteById(id) {
  return PALETTES.find((p) => p.id === id) || null;
}

/** Wrap any hue into 0..359. */
export function normalizeHue(hue) {
  const h = Number(hue);
  if (!Number.isFinite(h)) return 0;
  return ((Math.round(h) % 360) + 360) % 360;
}

export function clampPercent(value, fallback = 0) {
  const v = Number(value);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(100, Math.max(0, Math.round(v)));
}

/**
 * Hue from a pointer position on the wheel. Angle 0 (red) sits at the
 * top and increases clockwise, matching the conic-gradient the page
 * paints (conic-gradient(from 0deg, red, yellow, green, cyan, blue,
 * magenta, red) starts at top and runs clockwise).
 * @param {number} dx pointer x minus wheel centre x
 * @param {number} dy pointer y minus wheel centre y
 */
export function hueFromWheelPoint(dx, dy) {
  if (!dx && !dy) return 0;
  const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
  return normalizeHue(deg);
}

/** Marker position on the wheel rim for a hue, as % offsets from centre. */
export function wheelMarker(hue, radiusPercent = 42) {
  const rad = (normalizeHue(hue) * Math.PI) / 180;
  return {
    x: 50 + Math.sin(rad) * radiusPercent,
    y: 50 - Math.cos(rad) * radiusPercent,
  };
}

/** hsl -> #rrggbb for the native colour input and swatches. */
export function hslToHex(hue, saturation, lightness) {
  const h = normalizeHue(hue) / 360;
  const s = clampPercent(saturation) / 100;
  const l = clampPercent(lightness) / 100;
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const v = l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    return Math.round(255 * v).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** #rrggbb (or #rgb) -> { hue, saturation, lightness }. Null if invalid. */
export function hexToHsl(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  let digits = m[1];
  if (digits.length === 3) digits = digits.split('').map((c) => c + c).join('');
  const r = parseInt(digits.slice(0, 2), 16) / 255;
  const g = parseInt(digits.slice(2, 4), 16) / 255;
  const b = parseInt(digits.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { hue: 0, saturation: 0, lightness: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { hue: normalizeHue(h), saturation: Math.round(s * 100), lightness: Math.round(l * 100) };
}

export const MAX_CUSTOM_COLORS = 12;

/**
 * Add a custom colour to the saved swatches: newest first, exact
 * duplicates moved to the front instead of repeated, capped.
 * @returns a new array; the input is never mutated.
 */
export function addCustomColor(list, color) {
  const entry = {
    hue: normalizeHue(color && color.hue),
    saturation: clampPercent(color && color.saturation, 90),
    lightness: clampPercent(color && color.lightness, 60),
  };
  const rest = (Array.isArray(list) ? list : []).filter(
    (c) => !(c.hue === entry.hue && c.saturation === entry.saturation && c.lightness === entry.lightness),
  );
  return [entry, ...rest].slice(0, MAX_CUSTOM_COLORS);
}

/** Validate swatches read back from storage; junk entries dropped. */
export function sanitizeCustomColors(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((c) => c && Number.isFinite(Number(c.hue)))
    .map((c) => ({
      hue: normalizeHue(c.hue),
      saturation: clampPercent(c.saturation, 90),
      lightness: clampPercent(c.lightness, 60),
    }))
    .slice(0, MAX_CUSTOM_COLORS);
}
