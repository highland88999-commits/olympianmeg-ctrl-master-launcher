// photocopier.js — the Hitchhiker's Guide as a digital photocopier
// (Merlin, Dec 25 2026: "it's also a digital photocopier? ... how
// could my users use that? And how would we use that? Consider
// options and how to scale").
//
// The answer built here: one original (an injected image on a Data
// Slab, or any locked tier) becomes a batch of copies placed in a
// safe ring orbit — faithful duplicates for preservation/backup,
// mirrored or spectrum-shifted variants for remix, or a swarm of
// small copies for distribution/seeding. Every copy carries its
// provenance (which original, which generation, which mode), so a
// copy never pretends to be the original. A manifest of the run can
// be saved/shared: the paper trail of the photocopier.
//
// Scaling law: the field is capped (MAX_FIELD_BODIES). A batch that
// would overflow makes only what fits and reports the refused count
// honestly — never a silent drop, never an unbounded spawn. Batch
// sizes step 1 -> 4 -> 12 -> 42 (42, obviously).
// Pure logic: no DOM, no network, rng injected for tests.

import { TIERS } from './singularity.js';

export const COPY_BATCHES = [1, 4, 12, 42];
export const MAX_FIELD_BODIES = 240;

export const COPY_MODES = [
  {
    id: 'faithful',
    name: 'Faithful',
    blurb: 'exact duplicates — preservation and backup copies',
  },
  {
    id: 'mirror',
    name: 'Mirror',
    blurb: 'flipped copies — variants and remix stock',
  },
  {
    id: 'spectrum',
    name: 'Spectrum',
    blurb: 'colour-shifted copies — a set, not a stack',
  },
  {
    id: 'swarm',
    name: 'Swarm',
    blurb: 'many small copies — seeding and distribution',
  },
];

export function nextBatch(batch) {
  const next = COPY_BATCHES.find((b) => b > batch);
  return next === undefined ? COPY_BATCHES[0] : next;
}

// Exact count from the number box (Merlin Dec 25 2026), clamped to
// the same 1..42 law as the presets.
export function exactCount(count, batch) {
  const n = Math.floor(Number(count));
  if (Number.isFinite(n) && n >= 1) return Math.min(42, n);
  return COPY_BATCHES.includes(batch) ? batch : COPY_BATCHES[2];
}

export function nextMode(modeId) {
  const i = COPY_MODES.findIndex((m) => m.id === modeId);
  return COPY_MODES[(i + 1) % COPY_MODES.length];
}

export function modeById(modeId) {
  return COPY_MODES.find((m) => m.id === modeId) || COPY_MODES[0];
}

// Rotate a #rrggbb colour's hue by degrees. Spectrum copies each
// step around the wheel so a batch reads as a set.
export function hueRotate(hex, degrees) {
  const n = parseInt(String(hex).replace('#', ''), 16);
  if (!Number.isFinite(n)) return hex;
  let r = ((n >> 16) & 255) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d > 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  h = (((h + degrees) % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

// Plan one photocopier run: descriptors for each copy, before any
// body exists. Ring placement keeps copies spread around the hole
// instead of stacked on one point.
export function planCopies({ batch = 12, count, modeId = 'faithful' } = {}) {
  count = exactCount(count, batch);
  const mode = modeById(modeId);
  const plan = [];
  for (let i = 0; i < count; i += 1) {
    plan.push({
      copyIndex: i,
      // even ring, golden-angle offset so successive runs interleave
      angle: (i / count) * Math.PI * 2 + i * 0.618,
      ringFactor: 0.82 + (i % 3) * 0.14, // three staggered rings
      scale: mode.id === 'swarm' ? 0.45 : 1,
      mirror: mode.id === 'mirror',
      hueShift: mode.id === 'spectrum' ? (360 / Math.max(1, count)) * i : 0,
    });
  }
  return plan;
}

let originalSeq = 0;

// Make the copies in the world. The original is the locked tier
// (Data Slab when media is injected). Copies enter on tangential
// safe orbits — a photocopier that feeds its copies straight into
// the hole would be a shredder. Returns { made, refused, bodies }.
export function makeCopies(world, { tierIndex, batch = 12, count, modeId = 'faithful', rng = Math.random } = {}) {
  const tier = TIERS[((tierIndex % TIERS.length) + TIERS.length) % TIERS.length];
  const mode = modeById(modeId);
  const plan = planCopies({ batch, count, modeId });
  const room = Math.max(0, MAX_FIELD_BODIES - world.bodies.length);
  const made = Math.min(plan.length, room);
  const refused = plan.length - made;
  originalSeq += 1;
  const originalId = `original-${originalSeq}`;
  const generation = (world.copyGeneration || 0) + 1;
  world.copyGeneration = generation;
  const bodies = [];
  const baseDist = Math.min(world.width, world.height) * 0.42;
  for (let i = 0; i < made; i += 1) {
    const p = plan[i];
    const dist = baseDist * p.ringFactor;
    const x = world.hole.x + Math.cos(p.angle) * dist;
    const y = world.hole.y + Math.sin(p.angle) * dist;
    const speed = 70 + rng() * 30;
    const body = {
      tierIndex,
      name: tier.name,
      color: p.hueShift ? hueRotate(tier.color, p.hueShift) : tier.color,
      glyph: tier.glyph,
      radius: Math.max(3, tier.radius * p.scale),
      x,
      y,
      vx: -Math.sin(p.angle) * speed,
      vy: Math.cos(p.angle) * speed,
      spin: (rng() - 0.5) * 2,
      angle: rng() * Math.PI * 2,
      // provenance: a copy never pretends to be the original
      isCopy: true,
      copyOf: originalId,
      copyIndex: p.copyIndex,
      copyMode: mode.id,
      copyGeneration: generation,
      copyMirror: p.mirror,
      copyHueShift: p.hueShift,
    };
    world.bodies.push(body);
    world.launched += 1;
    bodies.push(body);
  }
  world.copiesMade = (world.copiesMade || 0) + made;
  return { made, refused, bodies, originalId, generation, mode };
}

// How full the field is, for the readout and the scale law.
export function fieldCapacity(world) {
  const used = world ? world.bodies.length : 0;
  return {
    used,
    max: MAX_FIELD_BODIES,
    full: used >= MAX_FIELD_BODIES,
    fraction: Math.min(1, used / MAX_FIELD_BODIES),
  };
}

// The paper trail: a saveable/shareable record of a copy run —
// what was copied, how, how many made/refused, and the provenance
// line. This is the distribution/preservation half of the tool:
// the manifest travels even when the field is cleared.
export function buildCopyManifest({ originalName, batch, modeId, made, refused, generation, at } = {}) {
  const mode = modeById(modeId);
  return {
    kind: 'olympus-photocopier-manifest',
    version: 1,
    program: '/hitchhikers-guide',
    original: originalName || 'Data Slab',
    mode: mode.id,
    modeBlurb: mode.blurb,
    batchRequested: batch,
    copiesMade: made,
    copiesRefusedAtCapacity: refused,
    generation,
    provenance: 'copies of one original; the original is not among them',
    at: at || null,
  };
}
