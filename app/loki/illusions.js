// Loki — "Loki's Illusions": pure logic (no DOM here).
// Themes, seeded illusion state, and cycling. Sound removed
// entirely (Merlin, Dec 26 2026) — no audio engine, no mute.

export const THEMES = [
  {
    id: 'aurora',
    name: 'Aurora Veil',
    tagline: 'The northern lights, woven by a trickster hand.',
    palette: {
      skyTop: '#04040f',
      skyBottom: '#0b1233',
      bands: ['#39ff9a', '#35e0ff', '#a855f7'],
      particles: ['#9dffd2', '#baf3ff', '#d8b4fe'],
      glow: '#35e0ff',
    },
    motion: { kind: 'drift', speed: 0.35, count: 130 },
  },
  {
    id: 'mist',
    name: 'Emerald Mist',
    tagline: 'A green fog that remembers every footstep.',
    palette: {
      skyTop: '#031008',
      skyBottom: '#0a2a18',
      bands: ['#2affa3', '#7bf1a8', '#ffd166'],
      particles: ['#c8ffe0', '#ffe9a8', '#8ff5c0'],
      glow: '#2affa3',
    },
    motion: { kind: 'swirl', speed: 0.5, count: 110 },
  },
  {
    id: 'serpent',
    name: "Serpent's Coil",
    tagline: 'Something vast moves beneath the dark.',
    palette: {
      skyTop: '#120608',
      skyBottom: '#2a0f14',
      bands: ['#ff6b35', '#c1121f', '#ff9e5e'],
      particles: ['#ffc49b', '#ff8f6b', '#e5383b'],
      glow: '#ff6b35',
    },
    motion: { kind: 'coil', speed: 0.6, count: 90 },
  },
  {
    id: 'bifrost',
    name: 'Bifrost Storm',
    tagline: 'The rainbow bridge, caught mid-shatter.',
    palette: {
      skyTop: '#030816',
      skyBottom: '#0d1b3d',
      bands: ['#ff3d71', '#ffb300', '#35e0ff', '#39ff9a'],
      particles: ['#ffd6e0', '#fff3c4', '#c4f5ff', '#d2ffe8'],
      glow: '#ff3d71',
    },
    motion: { kind: 'streak', speed: 1.4, count: 150 },
  },
];

export function themeById(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function nextThemeIndex(i) {
  return (i + 1) % THEMES.length;
}

export function prevThemeIndex(i) {
  return (i - 1 + THEMES.length) % THEMES.length;
}

// Seeded RNG (mulberry32) so each theme's opening frame is stable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createIllusionState(themeIndex = 0, seed = 20260927) {
  const theme = THEMES[((themeIndex % THEMES.length) + THEMES.length) % THEMES.length];
  const rng = mulberry32(seed + themeIndex * 7919);
  const particles = [];
  const count = theme.motion.count;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: rng(), // 0..1
      y: rng(), // 0..1
      size: 0.6 + rng() * 2.4,
      color: theme.palette.particles[i % theme.palette.particles.length],
      phase: rng() * Math.PI * 2,
      speed: 0.5 + rng(),
      trail: 0.1 + rng() * 0.25,
    });
  }
  const bands = theme.palette.bands.map((color, i) => ({
    color,
    baseY: 0.28 + i * 0.14,
    amplitude: 0.05 + rng() * 0.05,
    wavelength: 1.6 + rng() * 1.8,
    phase: rng() * Math.PI * 2,
    drift: 0.12 + rng() * 0.2,
  }));
  return { themeIndex, theme, time: 0, particles, bands };
}

// Advance the illusion by dt seconds (mutates state).
export function stepIllusion(state, dt) {
  const s = Math.max(0, Math.min(dt, 0.1)); // clamp tab-switch jumps
  state.time += s;
  const kind = state.theme.motion.kind;
  const v = state.theme.motion.speed * s;
  for (const p of state.particles) {
    const sway = Math.sin(state.time * 0.9 + p.phase) * 0.02;
    if (kind === 'drift') {
      p.y -= v * 0.05 * p.speed;
      p.x += sway * 0.4;
    } else if (kind === 'swirl') {
      const ang = state.time * 0.35 * p.speed + p.phase;
      p.x += Math.cos(ang) * v * 0.06 + sway * 0.3;
      p.y += Math.sin(ang) * v * 0.04 - v * 0.01;
    } else if (kind === 'coil') {
      p.x += v * 0.09 * p.speed;
      p.y += Math.sin(p.x * 9 + state.time * 1.6 + p.phase) * v * 0.09;
    } else if (kind === 'streak') {
      p.x += v * 0.28 * p.speed;
      p.y += v * 0.16 * p.speed + sway * 0.5;
    }
    // Wrap around the unit square.
    if (p.x > 1.05) p.x -= 1.1;
    if (p.x < -0.05) p.x += 1.1;
    if (p.y > 1.05) p.y -= 1.1;
    if (p.y < -0.05) p.y += 1.1;
  }
  for (const b of state.bands) {
    b.phase += s * b.drift;
  }
  return state;
}

// Catalog graphic wraps (Merlin, Dec 26 2026): every surface wears
// one — sky, ground band, hero plate, HUD panel, title letters,
// orb faces. Mirrored in every edge where they tile.
export const LOKI_WRAPS = {
  background: '/textures/worlds-gods-heroes/loki-background.jpg',
  hero: '/textures/worlds-gods-heroes/loki-hero.jpg',
  letter: '/textures/worlds-gods-heroes/loki-letter.jpg',
  orbs: '/textures/worlds-gods-heroes/loki-orbs.jpg',
  panel: '/textures/worlds-gods-heroes/loki-panel.jpg',
};
