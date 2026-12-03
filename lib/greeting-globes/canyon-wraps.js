// lib/greeting-globes/canyon-wraps.js — the NEW canyon rock wraps.
//
// Greeting Globes plan §4.4 (Merlin, Dec 2 ~03:15–03:16): the builders
// CREATE NEW wraps for the canyon rock surfaces here — new wraps, not
// reuses — using the rock surfaces in the texture database as
// inspiration (blue rock, granite, obsidian, grey-green, sandstone).
// So these are procedural canvas wraps, painted in code from the
// inspiration rocks — no existing texture file is reused, and no
// wrap here is a copy of one in the database.
//
// STANDING WRAP RULE (Dec 2 ~03:12): every wrap texture is MIRRORED
// IN EVERY EDGE (MirroredRepeatWrapping on S and T) so it tiles
// seamlessly with no visible seams; and the LIGHT on a wrap ANIMATES
// so it feels alive. Each entry records its light animation, and the
// world builder applies it (texture offset scroll / emissive pulse).
//
// Pure data + a painter that takes a 2D context: node tests drive the
// data (ids, inspiration, light animation) and the seeded random;
// the world builder calls makeCanyonWrapTexture with real THREE.

/** Deterministic pseudo-random (same shape as the Krampus world's). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The five new canyon wraps. `inspiration` names the texture-database
 * rock each one takes its cue from — inspiration, not reuse.
 * `light.anim`: how the light on the wrap moves (scroll-down = the
 * light travels down the rock, shimmer = a slow brightness drift,
 * pulse = a faint ember glow that breathes). `light.speed` is in
 * texture-offset units per second (scroll/shimmer) or breaths per
 * second (pulse).
 */
export const CANYON_WRAPS = [
  {
    id: 'greeting-blue-rock',
    name: 'Greeting blue rock',
    inspiration: 'fortress-mountain-blue-rock — deep blue stone with pale veins',
    base: '#1e3a5f',
    dark: '#12263f',
    light: '#7fb2e8',
    vein: '#a8c8e8',
    seed: 11,
    lightAnim: { anim: 'scroll-down', speed: 0.02 },
  },
  {
    id: 'greeting-granite',
    name: 'Greeting granite',
    inspiration: 'granite — warm grey stone, speckled, steady',
    base: '#8a8578',
    dark: '#5f5a4e',
    light: '#c8c2b2',
    vein: '#a8a292',
    seed: 23,
    lightAnim: { anim: 'shimmer', speed: 0.01 },
  },
  {
    id: 'greeting-obsidian',
    name: 'Greeting obsidian',
    inspiration: 'obsidian — near-black glass stone with a faint ember glow',
    base: '#14141a',
    dark: '#0a0a0e',
    light: '#3a3a4a',
    vein: '#ff7b33',
    seed: 37,
    lightAnim: { anim: 'pulse', speed: 0.25 },
  },
  {
    id: 'greeting-grey-green',
    name: 'Greeting grey-green rock',
    inspiration: 'grey-green rock — mossy grey-green stone, soft light',
    base: '#6b7d6b',
    dark: '#46543f',
    light: '#a8bfa0',
    vein: '#8fa88a',
    seed: 41,
    lightAnim: { anim: 'shimmer', speed: 0.015 },
  },
  {
    id: 'greeting-sandstone',
    name: 'Greeting sandstone',
    inspiration: 'sandstone — warm layered sand, sunlit',
    base: '#d9a066',
    dark: '#a87a45',
    light: '#f2d0a0',
    vein: '#c08a4e',
    seed: 53,
    lightAnim: { anim: 'scroll-down', speed: 0.008 },
  },
];

/** Every wrap id. */
export const CANYON_WRAP_IDS = CANYON_WRAPS.map((w) => w.id);

/** The wrap for an id, or null. */
export function wrapById(id) {
  if (typeof id !== 'string') return null;
  return CANYON_WRAPS.find((w) => w.id === id) || null;
}

/** True for a wrap id the canyons offer. */
export function isValidWrap(id) {
  return wrapById(id) !== null;
}

/** The light animation for a wrap id (scroll-down / shimmer / pulse + speed). */
export function wrapLightAnim(id) {
  const w = wrapById(id);
  return w ? w.lightAnim : null;
}

/**
 * The wrap each category's canyon wears. The 28 halls cycle the five
 * wraps in plan order, so neighbouring halls never wear the same rock
 * and every wrap gets used.
 */
export function wrapForCategoryIndex(index) {
  const i = Number.isInteger(index) && index >= 0 ? index : 0;
  return CANYON_WRAPS[i % CANYON_WRAPS.length].id;
}

/**
 * Paint a wrap onto a 2D canvas context (browser-side; the world
 * builder passes a real canvas). Base wash, layered blotches, veins
 * and speckle — all from the wrap's seeded random, so the same wrap
 * always paints the same rock. The edges are painted to mirror: the
 * blotch field is drawn twice, once flipped, so the texture tiles
 * seamlessly under MirroredRepeatWrapping.
 */
export function paintWrap(ctx, wrap, width, height) {
  const rand = mulberry32(wrap.seed);
  ctx.fillStyle = wrap.base;
  ctx.fillRect(0, 0, width, height);
  // Layered blotches (drawn mirrored on both halves for a seamless edge).
  for (let i = 0; i < 46; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 12 + rand() * 60;
    const shade = rand() > 0.5 ? wrap.dark : wrap.light;
    ctx.fillStyle = shade;
    ctx.globalAlpha = 0.08 + rand() * 0.16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width - x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Veins.
  ctx.globalAlpha = 1;
  for (let i = 0; i < 14; i++) {
    let x = rand() * width;
    let y = rand() * height;
    ctx.strokeStyle = wrap.vein;
    ctx.globalAlpha = 0.12 + rand() * 0.2;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 120;
      y += (rand() - 0.5) * 120;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Speckle.
  ctx.globalAlpha = 1;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? wrap.light : wrap.dark;
    ctx.globalAlpha = 0.05 + rand() * 0.12;
    ctx.fillRect(rand() * width, rand() * height, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
}

/**
 * Make a THREE canvas texture for a wrap id. Mirrored in every edge
 * (the standing wrap rule) and repeatable. Browser-side only — the
 * world builder calls this with real THREE.
 */
export function makeCanyonWrapTexture(THREE, id) {
  const wrap = wrapById(id);
  if (!wrap) return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  paintWrap(ctx, wrap, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}
