// lib/particles/sprites.js — PARTICLE GRAPHICS (Merlin, Nov 15, 2026).
//
// Every light particle and weather element in the ecosystem wears a
// GRAPHIC that resonates with its realm — not a hard-edged square dot.
// Each sprite is drawn in WHITE (the material's own color tints it) with
// a BRIGHT CORE and soft light BLEEDING outward to a transparent edge,
// built for additive blending. Procedural canvas is the house pattern
// here (Earth 2's rain/snow textures, Earth2World's glowSprite, the
// Dutchman's radial moon, Erebus/Myriad glowTexture, the galaxy star
// texture) — a glow sprite is a radial gradient, which canvas does
// perfectly, with zero asset weight and zero image-gen calls.
//
// API: getParticleTexture(kind) -> THREE.CanvasTexture | null.
// Cached per kind; SSR-safe (returns null with no document — callers
// must fall back to plain points when the texture is null, never a
// blank sky or ground). AFTERLIFE_PARTICLE_SPRITE maps each afterlife
// realm key to its sprite kind; other scenes pick their kind at the
// call site. All drawing is deterministic (fixed offsets, no random)
// so the texture is identical on every load.

import * as THREE from 'three';

import { texturePath } from '../textures/catalog.js';

const SIZE = 128;
const C = SIZE / 2;

export const PARTICLE_SPRITE_KINDS = [
  'glow',
  'ember',
  'flake',
  'drop',
  'grain',
  'sand',
  'star',
  'petal',
  'wisp',
  'spark',
  'shard',
  'mist',
  'firefly',
  'bubble',
  'ash',
];

/** Afterlife realm key -> sprite kind. Keys are the route dirs. */
export const AFTERLIFE_PARTICLE_SPRITE = {
  hades: 'ember',
  hell: 'ember',
  helheim: 'flake',
  diyu: 'ember',
  duat: 'ember',
  naraka: 'ember',
  mictlan: 'ember',
  xibalba: 'ember',
  kur: 'grain',
  annwn: 'mist',
  yomi: 'wisp',
  nav: 'wisp',
  orun: 'firefly',
  'ghost-rider': 'ember',
  heaven: 'glow',
  elysium: 'glow',
  valhalla: 'glow',
  aaru: 'glow',
  svarga: 'glow',
  takamagahara: 'glow',
  tiangong: 'mist',
  'tir-na-nog': 'glow',
  tlalocan: 'petal',
  'maya-sky': 'star',
  vyraj: 'petal',
};

function radial(g, r, stops) {
  const grad = g.createRadialGradient(C, C, 0, C, C, r);
  for (const [at, alpha] of stops) {
    grad.addColorStop(at, `rgba(255,255,255,${alpha})`);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, SIZE, SIZE);
}

function blob(g, x, y, r, alpha) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function core(g, r, alpha = 1) {
  g.fillStyle = `rgba(255,255,255,${alpha})`;
  g.beginPath();
  g.arc(C, C, r, 0, Math.PI * 2);
  g.fill();
}

function arm(g, angleDeg, len, width, alpha = 0.95) {
  const a = (angleDeg * Math.PI) / 180;
  g.strokeStyle = `rgba(255,255,255,${alpha})`;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(C + Math.cos(a) * 8, C + Math.sin(a) * 8);
  g.lineTo(C + Math.cos(a) * len, C + Math.sin(a) * len);
  g.stroke();
}

const DRAW = {
  // Soft round glow: bright core bleeding out. The default for light motes.
  glow(g) {
    radial(g, 62, [[0, 1], [0.22, 0.85], [0.5, 0.28], [1, 0]]);
  },
  // Ember: hot core with a few offset hot blobs — a burning shard.
  ember(g) {
    radial(g, 56, [[0, 0.9], [0.4, 0.35], [1, 0]]);
    blob(g, C - 18, C - 12, 18, 0.75);
    blob(g, C + 16, C - 18, 15, 0.7);
    blob(g, C + 4, C + 20, 17, 0.7);
    core(g, 11);
  },
  // Snowflake: six crystal arms on a soft glow.
  flake(g) {
    radial(g, 58, [[0, 0.4], [0.6, 0.14], [1, 0]]);
    for (let i = 0; i < 6; i++) arm(g, i * 60, 52, 5);
    core(g, 8);
  },
  // Rain drop: a vertical streak — tall soft pill with a bright core.
  // Centered pill (Merlin, Nov 16, 2026 — the old code built the
  // radial gradient at (C, C) AFTER translate(C, C) + scale(0.36, 1),
  // which lands the glow's centre on the canvas's bottom edge and
  // clips most of it away, so the rain wore a centre dot + a clipped
  // bottom blob instead of a streak). The gradient is built in the
  // scaled space, centred at local (0, 0) = canvas centre, and the
  // fill covers the whole canvas in that space (local x -178..178
  // maps to device 0..128 through the 0.36 scale).
  drop(g) {
    g.save();
    g.translate(C, C);
    g.scale(0.36, 1);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 58);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(-178, -64, 356, 128);
    g.restore();
    core(g, 7);
  },
  // Sand grain: small hard core, short soft halo.
  grain(g) {
    radial(g, 40, [[0, 0.55], [0.55, 0.2], [1, 0]]);
    core(g, 12);
  },
  // Sand (storm sand): an irregular granular clump — several
  // small hard specks on a soft dust bleed — so a sandstorm
  // reads as sand, not smooth dots. Fixed offsets, so the
  // texture is identical on every load.
  sand(g) {
    radial(g, 58, [[0, 0.5], [0.55, 0.22], [1, 0]]);
    blob(g, C - 16, C - 10, 14, 0.8);
    blob(g, C + 14, C - 14, 12, 0.75);
    blob(g, C + 10, C + 14, 13, 0.8);
    blob(g, C - 12, C + 12, 11, 0.7);
    core(g, 9);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [x, y, r] of [[-22, 6, 3], [20, -2, 3], [4, -24, 2.5], [-6, 22, 3], [24, 16, 2]]) {
      g.beginPath();
      g.arc(C + x, C + y, r, 0, Math.PI * 2);
      g.fill();
    }
  },
  // Star glint: four-point cross spikes on a glow.
  star(g) {
    radial(g, 58, [[0, 0.55], [0.6, 0.16], [1, 0]]);
    arm(g, 0, 56, 4);
    arm(g, 90, 56, 4);
    arm(g, 180, 56, 4);
    arm(g, 270, 56, 4);
    core(g, 8);
  },
  // Petal: soft rotated ellipse with a bright heart.
  petal(g) {
    radial(g, 54, [[0, 0.4], [0.6, 0.15], [1, 0]]);
    g.save();
    g.translate(C, C);
    g.rotate((-30 * Math.PI) / 180);
    g.scale(1, 0.55);
    radial(g, 44, [[0, 0.9], [0.7, 0.4], [1, 0]]);
    g.restore();
    core(g, 7);
  },
  // Wisp: irregular drifting puff — overlapping soft blobs.
  wisp(g) {
    blob(g, C - 14, C - 8, 26, 0.55);
    blob(g, C + 16, C - 12, 22, 0.5);
    blob(g, C + 6, C + 16, 24, 0.5);
    blob(g, C - 4, C + 2, 20, 0.55);
    core(g, 7, 0.9);
  },
  // Spark: eight thin spikes bursting from a hot core.
  spark(g) {
    radial(g, 50, [[0, 0.5], [0.6, 0.15], [1, 0]]);
    for (let i = 0; i < 8; i++) arm(g, i * 45, 56, 3);
    core(g, 9);
  },
  // Shard: angular crystal — a bright faceted diamond on a glow.
  shard(g) {
    radial(g, 56, [[0, 0.45], [0.6, 0.15], [1, 0]]);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.moveTo(C, 10);
    g.lineTo(C + 24, C - 6);
    g.lineTo(C + 16, C + 54);
    g.lineTo(C - 20, C + 10);
    g.closePath();
    g.fill();
    core(g, 6);
  },
  // Mist: a wide, faint puff — low peak, long bleed. For fog and cloud motes.
  mist(g) {
    radial(g, 62, [[0, 0.45], [0.55, 0.18], [1, 0]]);
  },
  // Firefly: a tiny hot core with a wide soft halo.
  firefly(g) {
    radial(g, 62, [[0, 0.5], [0.5, 0.18], [1, 0]]);
    core(g, 5);
  },
  // Bubble: a bright ring with a highlight and a faint fill.
  bubble(g) {
    radial(g, 58, [[0, 0.14], [0.7, 0.08], [1, 0]]);
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(C, C, 34, 0, Math.PI * 2);
    g.stroke();
    blob(g, C - 12, C - 14, 7, 0.95);
    core(g, 4, 0.9);
  },
  // Ash: a small irregular grey flake — soft, muted, drifting down.
  ash(g) {
    radial(g, 46, [[0, 0.35], [0.6, 0.14], [1, 0]]);
    blob(g, C - 8, C - 6, 12, 0.55);
    blob(g, C + 10, C + 8, 10, 0.5);
    core(g, 6, 0.85);
  },
};

const cache = new Map();

/**
 * The sprite texture for a kind, cached. Returns null outside the
 * browser (no document) — callers fall back to plain points.
 * Unknown kinds fall back to 'glow' rather than throwing.
 */
export function getParticleTexture(kind) {
  const key = DRAW[kind] ? kind : 'glow';
  if (cache.has(key)) return cache.get(key);
  if (typeof document === 'undefined') return null;
  // A document that cannot actually draw (test stubs with a fake canvas
  // whose gradient has no addColorStop, a missing 2d context, ...) must
  // degrade to plain points, never throw into a scene builder.
  let tex = null;
  let canvas = null;
  let g = null;
  try {
    canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    g = canvas.getContext('2d');
    if (!g) return null;
    g.clearRect(0, 0, SIZE, SIZE);
    DRAW[key](g);
    tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  } catch (e) {
    return null;
  }
  cache.set(key, tex);
  // Rain + sandstorm grains wear their database photo (Dec 2, 2026):
  // the canvas sprite above stays as the first frame + the fallback,
  // and the photo composite replaces it under the same texture when
  // the image lands.
  const imageSrc = IMAGE_SPRITE_SOURCES[key];
  if (imageSrc && canvas && g) upgradeSpriteFromImage(tex, canvas, g, imageSrc);
  return tex;
}

/** Sprite kind for an afterlife realm key (undefined for unknown keys). */
export function spriteKindForAfterlife(realmKey) {
  return AFTERLIFE_PARTICLE_SPRITE[realmKey];
}

// ---------------------------------------------------------------------------
// Image-backed sprites (Merlin, Dec 2, 2026): two kinds wear a texture
// from the texture database instead of a pure canvas drawing.
//
//   'drop'  — rain drops wear the rain texture (database 'rain-drops'):
//     water droplets beading on dark wet stone. The bright droplets
//     are the sprite; the dark stone falls away (luminance as alpha);
//     the old vertical-streak envelope keeps the drop's shape, so the
//     rain still reads as falling streaks — now wearing the texture.
//     That is the standing rule (Dec 2 ~03:11): rain drops ANYWHERE
//     there is rain wear this texture. Every 'drop' user is rain
//     (Earth 2 precip, GTA city, Aethelgard, Jupiter 2, the Flying
//     Dutchman sea rain), so image-backing the kind applies the rule
//     at once, in the one place.
//   'sand'  — sandstorm grains wear the sandstone wrap (database
//     'rock-sandstone'): golden-tan layered rock. The grains keep a
//     soft radial envelope, so they read as grains, now with stone
//     detail. 'sand' is the storm-sand kind (Mars 2's storm field
//     already wore it; the ambient Thule field defaults to it now —
//     see lib/mars2/weather.js). 'grain' is NOT image-backed: Moon
//     dust, Star Wars motes, Kur grain and the clear-weather sprite
//     are dust, not sandstorms — the sandstone wrap is for sand
//     grains in sandstorms only.
//
// How it works: getParticleTexture draws the old canvas sprite FIRST
// (so the rain/sand reads from the very first frame, exactly as
// before) and then upgrades the same canvas to the photo composite
// when the image lands (a frame or two — the image is local). If the
// image fails to load, or there is no Image (a stubbed document),
// the canvas sprite stays — the world never loses its rain or sand
// over a missing file. The composite is luminance × envelope: the
// photo's bright parts are the sprite, the dark parts fall away,
// and the envelope gives the sprite its shape (streak / soft blob).
// ---------------------------------------------------------------------------

/** Image-backed kinds: database id + the envelope that shapes the sprite. */
export const IMAGE_SPRITE_SOURCES = {
  drop: { id: 'rain-drops', envelope: 'streak' },
  sand: { id: 'rock-sandstone', envelope: 'radial' },
};

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * The shape envelope for an image-backed sprite, at normalized canvas
 * position (nx, ny) in [0, 1]. 'streak' is the rain drop: a vertical
 * pill — tight falloff across, gentle falloff up/down, bright core.
 * 'radial' is the sand grain: a soft round blob, bright centre fading
 * to nothing at the rim. Pure — node tests pin it without a DOM.
 */
export function spriteEnvelope(envelope, nx, ny) {
  if (envelope === 'streak') {
    // A vertical pill: a smooth falloff from the centre to the rim on
    // both axes, gentler up-down than side-to-side — no flat top, so
    // the drop never reads as a hard-edged square.
    const ex = 1 - smoothstep(0.0, 0.5, Math.abs(nx - 0.5));
    const ey = 1 - smoothstep(0.05, 0.5, Math.abs(ny - 0.5));
    return ex * ey;
  }
  // 'radial' (and anything unknown — a soft blob, never a square).
  const d = Math.hypot(nx - 0.5, ny - 0.5) * 2;
  return 1 - smoothstep(0.0, 1.0, d);
}

// Draw the photo into the sprite canvas as the sprite itself: the
// image cover-fits the canvas, then every pixel's alpha becomes its
// luminance times the envelope — bright beads / bright stone read,
// dark stone falls away, and the sprite keeps its shape. The
// luminance is brightened 1.5× first: the photo's mid-grey stone
// would otherwise leave the sprite too faint to read against a dark
// sky (the beads, near-white, still top out at full).
function compositeImageSprite(canvas, g, img, envelope) {
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const data = g.getImageData(0, 0, w, h);
  const px = data.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const lum = (px[i] + px[i + 1] + px[i + 2]) / 3 / 255;
      const env = spriteEnvelope(envelope, (x + 0.5) / w, (y + 0.5) / h);
      px[i + 3] = Math.round(255 * Math.min(1, lum * 1.5) * env);
    }
  }
  g.putImageData(data, 0, 0);
}

// Upgrade a just-built canvas sprite to its database photo, in place.
// The texture is already cached and in use; the canvas is redrawn
// under it and flagged for upload when the image lands. Any failure
// (no Image, no URL, a load error) leaves the canvas sprite exactly
// as it was — the rain/sand never disappears over this.
function upgradeSpriteFromImage(tex, canvas, g, src) {
  try {
    const url = texturePath(src.id);
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      try {
        compositeImageSprite(canvas, g, img, src.envelope);
        tex.needsUpdate = true;
      } catch (e) {
        /* keep the canvas sprite */
      }
    };
    img.onerror = () => {
      /* keep the canvas sprite */
    };
    img.src = url;
  } catch (e) {
    /* no Image in this environment — keep the canvas sprite */
  }
}
