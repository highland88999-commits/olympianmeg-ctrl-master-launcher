// lib/water-slide/slide.js — Water Slide distances, themes, geometry, physics.
// Merlin, Dec 23 2026: "add wraps, add distance options, perfect that
// program". Pure data + math (no three.js) so node tests pin it.

export const SLIDE_THEMES = [
  { id: 'olympus', name: 'Olympus', flume: '/textures/coney-island/slide-olympus-flume.jpg', env: '/textures/coney-island/slide-olympus-env.jpg', accent: '#f5c542' },
  { id: 'jungle', name: 'Jungle', flume: '/textures/coney-island/slide-jungle-flume.jpg', env: '/textures/coney-island/slide-jungle-env.jpg', accent: '#4ade80' },
  { id: 'neon', name: 'Neon', flume: '/textures/coney-island/slide-neon-flume.jpg', env: '/textures/coney-island/slide-neon-env.jpg', accent: '#22d3ee' },
  { id: 'ice', name: 'Ice', flume: '/textures/coney-island/slide-ice-flume.jpg', env: '/textures/coney-island/slide-ice-env.jpg', accent: '#bae6fd' },
  { id: 'volcano', name: 'Volcano', flume: '/textures/coney-island/slide-volcano-flume.jpg', env: '/textures/coney-island/slide-volcano-env.jpg', accent: '#fb923c' },
  { id: 'mars', name: 'Mars', flume: '/textures/coney-island/slide-mars-flume.jpg', env: '/textures/coney-island/slide-mars-env.jpg', accent: '#f87171' },
];

export const SLIDE_WRAPS = {
  waterFlow: '/textures/coney-island/slide-water-flow.jpg',
  splashSpray: '/textures/coney-island/slide-splash-spray.jpg',
  pickerPanel: '/textures/coney-island/slide-picker-panel.jpg',
  tube: '/textures/coney-island/water-slide-tube.jpg',
  splashPool: '/textures/coney-island/splash-pool.jpg',
  menuBg: '/images/water-slide/water-slide-menu-bg.webp',
};

// Distance options: target ride length in metres. The generated flume
// is a descending serpentine whose real curve length is measured in the
// page and shown honestly; targets are what the orbs promise.
export const SLIDE_DISTANCES = [
  { id: 'sprint', name: 'Sprint', targetM: 90, towerM: 14, turns: 2, radiusM: 16 },
  { id: 'classic', name: 'Classic', targetM: 180, towerM: 24, turns: 4, radiusM: 17 },
  { id: 'long', name: 'Long', targetM: 360, towerM: 36, turns: 7, radiusM: 19 },
  { id: 'mega', name: 'Mega', targetM: 720, towerM: 52, turns: 11, radiusM: 25 },
  { id: 'olympus', name: 'Olympus', targetM: 1200, towerM: 72, turns: 17, radiusM: 29 },
  // Merlin, Dec 24 2026: "Add triple and quadruple the distance
  // options" — 3x and 4x the 1,200 m Olympus, generated lengths
  // measured honest by approxLengthM like every other option.
  { id: 'triple', name: 'Triple Olympus', targetM: 3600, towerM: 108, turns: 42, radiusM: 37 },
  { id: 'quadruple', name: 'Quadruple Olympus', targetM: 4800, towerM: 132, turns: 51, radiusM: 40 },
];

// Short orb label for a distance: 90, 720, 1.2k, 3.6k, 4.8k.
export function distanceOrbLabel(targetM) {
  if (targetM >= 1000) return `${(targetM / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(targetM);
}

// Realistic touchdown splash profile (Merlin, Dec 24 2026): the
// harder the rider hits the pool, the taller the crown, the wider
// the spray cone, the more droplets, the bigger the foam ring.
// Pure numbers so tests pin the shape; the page throws the water.
export function splashProfile(entrySpeedMps) {
  const v = Math.max(3, Math.min(34, Number(entrySpeedMps) || 3));
  const f = (v - 3) / 31; // 0 gentle .. 1 full send
  return {
    crownCount: Math.round(90 + f * 130),
    sprayCount: Math.round(140 + f * 220),
    mistCount: Math.round(60 + f * 90),
    crownHeightMps: 4.5 + f * 6.5,   // crown sheet launch speed
    crownRadiusM: 0.7 + f * 1.1,     // crown ring radius at birth
    spraySpeedMps: 3 + f * 6,         // outward spray speed
    foamRadiusM: 2.2 + f * 3.4,      // foam ring final radius
    durationS: 2.4 + f * 1.2,
  };
}

// Water graphics flow DOWN the flume (Merlin, Dec 24 2026: "make the
// water graphics move downwards"). The water strip is a tube whose U
// runs start->pool, so decreasing texture offset.x moves the pattern
// downhill. Speed is in real metres/second along the curve: the old
// flat 0.55 offset/s read as ~2 m/s on the long slides - invisible.
// Rate converts m/s to offset/s for the strip's repeat count.
export const WATER_FLOW_SPEED_MPS = 9;
export function waterFlowOffsetRate(curveLenM, repeatX) {
  if (!(curveLenM > 0) || !(repeatX > 0)) return 0;
  return (WATER_FLOW_SPEED_MPS * repeatX) / curveLenM;
}

export function slideDistance(id) {
  return SLIDE_DISTANCES.find((d) => d.id === id) || SLIDE_DISTANCES[1];
}
export function slideTheme(id) {
  return SLIDE_THEMES.find((t) => t.id === id) || SLIDE_THEMES[0];
}

// Descending serpentine control points: start on the tower, sweep side
// to side while losing height evenly, then a flat run-out into the pool.
// Height never rises (a slide only goes down) and the last points level
// out at pool height so the splashdown is gentle.
export function slidePoints(distance) {
  const d = typeof distance === 'string' ? slideDistance(distance) : distance;
  const pts = [];
  const steps = Math.max(16, d.turns * 8);
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const angle = f * d.turns * Math.PI; // half-turn per sweep
    const radius = d.radiusM * (0.55 + 0.45 * Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.5));
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius * 0.72 - f * d.radiusM * 0.35;
    // Ease the drop: steep off the tower, flattening into the run-out.
    const drop = Math.pow(f, 0.82);
    const y = Math.max(0.35, d.towerM * (1 - drop) + 0.35 * drop);
    pts.push([round2(x), round2(y), round2(z)]);
  }
  // Run-out: straighten toward the pool, level at pool height.
  const last = pts[pts.length - 1];
  const pool = poolCentre(d);
  for (let i = 1; i <= 4; i++) {
    const f = i / 4;
    pts.push([
      round2(last[0] + (pool[0] - last[0]) * f),
      round2(Math.max(0.35, last[1] * (1 - f) + 0.35 * f)),
      round2(last[2] + (pool[2] - last[2]) * f),
    ]);
  }
  return pts;
}

export function poolCentre(distance) {
  const d = typeof distance === 'string' ? slideDistance(distance) : distance;
  return [round2(d.radiusM * 0.9), 0.35, round2(-d.radiusM * 1.55)];
}

export function towerTop(distance) {
  const d = typeof distance === 'string' ? slideDistance(distance) : distance;
  const first = slidePoints(d)[0];
  return [first[0], d.towerM, first[2]];
}

// Polyline length of the control points — close to the smoothed curve
// length the page measures; used for honest labels before three loads.
export function approxLengthM(distance) {
  const pts = slidePoints(distance);
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0];
    const dy = pts[i][1] - pts[i - 1][1];
    const dz = pts[i][2] - pts[i - 1][2];
    total += Math.hypot(dx, dy, dz);
  }
  return Math.round(total);
}

// One physics step. slope = dy per metre travelled (negative downhill).
// Gravity pulls along the slope, water drag bleeds speed, leaning into
// the turn (lean -1..1, sign matched to turn direction by the caller)
// keeps speed; leaning wrong scrubs it. Speed is clamped so the ride
// never stalls and never runs away.
export function slideStep({ speed, slope, lean = 0, dt }) {
  const gravity = -slope * 21;
  const drag = speed * 0.045 + speed * speed * 0.0016;
  const leanBoost = Math.abs(lean) * 1.6;
  let next = speed + (gravity - drag + leanBoost) * dt;
  next = Math.max(3.2, Math.min(next, 34));
  return next;
}

export function formatRideTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m > 0 ? `${m}:${s.toFixed(1).padStart(4, '0')}` : `${s.toFixed(1)}s`;
}

function round2(n) { return Math.round(n * 100) / 100; }
