// lib/weather/wraps.js — Weather graphic wraps (Merlin, Dec 19 2026).
// Registry + opaque procedural fallback: every section, including the
// page background, wears a wrap plate; art drops in at
// public/textures/weather/ from mass-update round 2. A missing or
// failed load never leaves a hole or ghost text — the dark gradient
// veil is always painted first and stays opaque enough for white
// text. Mirrored in every edge (the wrap rule); no magenta (magenta
// means "wrap me"), no text in the art — labels stay real DOM text.

const ROWS = [
  { id: 'backdrop', surface: 'Weather page background', file: 'backdrop.jpg', width: 1600, height: 1200, base: '#081426', accent: '#38bdf8', pattern: 'panels', note: 'Vast calm night sky over a dark Olympus horizon, soft layered clouds and a few early stars, very dark and quiet so white text stays readable, no text' },
  { id: 'letter-wrap', surface: 'Weather title letter wrap', file: 'letter-wrap.jpg', width: 1024, height: 1024, base: '#0b1e3a', accent: '#7dd3fc', pattern: 'stripes', note: 'Flowing sky-blue and soft gold cloud ribbons on deep navy, bright even fill for title letters, seamless tile, no text' },
  { id: 'hero-plate', surface: 'Weather hero plate behind title', file: 'hero-plate.jpg', width: 1600, height: 900, base: '#0a1a33', accent: '#f5c542', pattern: 'panels', note: 'Golden sunrise breaking over calm layered clouds above a dark sea, hopeful and clear, quiet opaque centre for a title, no text' },
  { id: 'search-plate', surface: 'Find a place search plate', file: 'search-plate.jpg', width: 1200, height: 1200, base: '#0d1b31', accent: '#7dd3fc', pattern: 'panels', note: 'A gentle glowing map of light with a golden pin over a small coastal town at dusk, dark navy, calm opaque centre, no text, no letters' },
  { id: 'current-plate', surface: 'Current weather plate', file: 'current-plate.jpg', width: 1200, height: 1200, base: '#0a1830', accent: '#38bdf8', pattern: 'panels', note: 'Large soft sun and cloud of light over dark navy sky with faint rain of light below, calm and clear, quiet opaque centre, no text' },
  { id: 'metric-plate', surface: 'Humidity wind pressure metric card plate', file: 'metric-plate.jpg', width: 1024, height: 1024, base: '#0c1a30', accent: '#a5f3fc', pattern: 'plain', note: 'Very dark navy panel with faint flowing wind lines of pale light, quiet enough behind white numbers, seamless tile, no text' },
  { id: 'hourly-plate', surface: 'Next 24 hours plate', file: 'hourly-plate.jpg', width: 1200, height: 1200, base: '#0b1730', accent: '#818cf8', pattern: 'panels', note: 'A slow arc of small suns and moons of light across a dark navy sky showing a day passing, calm opaque centre, no text, no numbers' },
  { id: 'daily-plate', surface: '7-day forecast plate', file: 'daily-plate.jpg', width: 1200, height: 1200, base: '#0a162c', accent: '#fbbf24', pattern: 'panels', note: 'Seven soft glowing weather orbs in a calm row over dark navy hills, each a different gentle sky, quiet opaque centre, no text, no numbers' },
  { id: 'alert-plate', surface: 'Official alerts honest-note plate', file: 'alert-plate.jpg', width: 1200, height: 1200, base: '#1c1408', accent: '#f59e0b', pattern: 'plain', note: 'A warm amber lighthouse beam of light sweeping dark storm clouds, serious and calm, quiet opaque centre, no text' },
  { id: 'orb-face', surface: 'Hub and action orb face', file: 'orb-face.jpg', width: 1024, height: 1024, base: '#10233f', accent: '#7dd3fc', pattern: 'plain', note: 'A plain round sky-blue orb medallion with a soft cloud and sun glow, bold simple centred composition on dark navy, no text' },
  { id: 'location-orb', surface: 'Use my location orb face', file: 'location-orb.jpg', width: 1024, height: 1024, base: '#0d2138', accent: '#34d399', pattern: 'plain', note: 'A glowing golden location pin of light over a small round map of a town at night, centred, dark navy, no text' },
  { id: 'units-orb', surface: 'Celsius Fahrenheit units orb face', file: 'units-orb.jpg', width: 1024, height: 1024, base: '#101d38', accent: '#f0abfc', pattern: 'plain', note: 'A slender thermometer of warm and cool light, gold at the top fading to ice blue at the bottom, centred on dark navy, no text, no numbers' },
];

export const WEATHER_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w,
  planned_path: `public/textures/weather/${w.file}`,
  path: `/textures/weather/${w.file}`,
})));
const BY_ID = new Map(WEATHER_WRAPS.map((w) => [w.id, w]));
export function weatherWrap(id) { return BY_ID.get(id) || null; }

// Opaque wrap plate: dark veil first (readability + no ghost text),
// art behind it, solid base colour under everything.
export function weatherWrapStyle(id, veilAlpha = 0.9) {
  const row = weatherWrap(id);
  if (!row) return {};
  const mid = Math.max(0.72, veilAlpha - 0.08).toFixed(2);
  const veil = `linear-gradient(180deg, rgba(5,12,26,${veilAlpha}) 0%, rgba(5,12,26,${mid}) 50%, rgba(5,12,26,${veilAlpha}) 100%)`;
  return {
    backgroundColor: row.base,
    backgroundImage: `${veil}, url(${row.path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
