// lib/nano-loading.js — nano-tech scene assembly (Merlin, Dec 16 2026).
//
// "Instead of loading everything in as it does an orbit round in the
// hub before going to the spawn point, what if we rendered
// everything using nano tech... red and silver nanobots crawl over
// the scene and then fit into place."
//
// THE MATH. Every bot owns one TARGET point sampled on a scene
// silhouette surface (sphere / torus ring / tower box / portal arch).
// Bots spawn on a shell around the player (or screen edges in 2D),
// then flow to their target along a curved path: position =
// lerp(start, target, easeInOutCubic(localT)) + perpendicular crawl
// wobble that decays as the bot arrives, so the swarm reads as
// crawling over the forming surface, not flying in straight lines.
// Arrival is STAGGERED by target distance from the assembly origin
// (near geometry fits first, far geometry last — the scene builds
// outward from the player). Once fitted, a bot holds its plate for
// a beat, then shrinks/dissolves into the final material.
//
// Pure + deterministic (seeded RNG): the same seed always assembles
// the same swarm, so tests can pin the math and the phone renders
// exactly what the probe measured. No THREE import — plain arrays,
// the components own the rendering (instanced mesh in 3D, canvas 2D
// on portal entry).
//
// PERF BUDGET. One instanced draw call in 3D (two materials via
// instance colour), one canvas pass in 2D. Bot count by device tier:
// low 700 / mid 1400 / high 2400. Per-frame CPU is O(n) simple math
// (~2400 bots worst case, well under 1 ms). Reduced motion or a
// failed context falls back to a plain fade — never a stuck loader.

export const NANO_DURATION_MS = 2800; // hub assembly, skippable on input
export const NANO_PORTAL_MS = 2800; // portal-entry crawl, then dissolve
export const NANO_RED = '#c8102e';
export const NANO_SILVER = '#d7dde6';
export const NANO_GOLD = '#f5c542';
export const NANO_BLUE = '#2e7fff';
export const NANO_COLOURS = { red: NANO_RED, silver: NANO_SILVER, gold: NANO_GOLD, blue: NANO_BLUE };

// Deterministic RNG (mulberry32) — same seed, same swarm.
export function nanoRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

// Device tier → bot budget. Phones with little memory get the low
// tier; the assembly still reads, just with bigger plates.
export function nanoBotCount(env = {}) {
  const mem = typeof env.deviceMemory === 'number' ? env.deviceMemory : null;
  const cores = typeof env.hardwareConcurrency === 'number' ? env.hardwareConcurrency : null;
  const dpr = typeof env.devicePixelRatio === 'number' ? env.devicePixelRatio : 1;
  if (env.reducedMotion) return 0;
  if ((mem !== null && mem <= 2) || (cores !== null && cores <= 2)) return 350;
  if ((mem !== null && mem >= 8) && (cores === null || cores >= 8) && dpr <= 2) return 1200;
  return 700;
}

export function nanoEnv() {
  if (typeof window === 'undefined') return {};
  return {
    deviceMemory: typeof navigator !== 'undefined' ? navigator.deviceMemory : undefined,
    hardwareConcurrency: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined,
    devicePixelRatio: window.devicePixelRatio,
    reducedMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  };
}

// --- Surface sampling -------------------------------------------------
// Each sampler returns [x, y, z] on the silhouette surface. Fibonacci
// sphere gives even coverage with no pole clumping; the jitter keeps
// plates from reading as a perfect lattice.

export function sampleSphere(center, radius, i, n, rng) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - ((i + 0.5) / Math.max(1, n)) * 2;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = golden * i + (rng() - 0.5) * 0.05;
  return [
    center[0] + Math.cos(theta) * r * radius,
    center[1] + y * radius,
    center[2] + Math.sin(theta) * r * radius,
  ];
}

export function sampleTorus(center, ringRadius, tubeRadius, rng) {
  const a = rng() * Math.PI * 2;
  const b = rng() * Math.PI * 2;
  const rr = ringRadius + Math.cos(b) * tubeRadius;
  return [
    center[0] + Math.cos(a) * rr,
    center[1] + Math.sin(b) * tubeRadius,
    center[2] + Math.sin(a) * rr,
  ];
}

// Tower / pillar silhouette: bots plate the four faces of a tall box.
export function sampleBox(center, half, height, rng) {
  const face = Math.floor(rng() * 4);
  const u = (rng() * 2 - 1) * half;
  const y = rng() * height;
  if (face === 0) return [center[0] + u, center[1] + y, center[2] + half];
  if (face === 1) return [center[0] + u, center[1] + y, center[2] - half];
  if (face === 2) return [center[0] + half, center[1] + y, center[2] + u];
  return [center[0] - half, center[1] + y, center[2] + u];
}

// Portal arch silhouette (2D or 3D): two posts + lintel arc.
export function sampleArch(width, height, rng) {
  const t = rng();
  if (t < 0.36) return [-width / 2, rng() * height, 0];
  if (t < 0.72) return [width / 2, rng() * height, 0];
  const a = Math.PI * rng(); // lintel arc, left post to right post
  return [Math.cos(a) * (width / 2), height + Math.sin(a) * width * 0.22, 0];
}

// Hub assembly targets: the silhouettes the player actually sees at
// spawn — Earth globe, Mars, the god-tower ring, system rings, sun.
// Weights favour near/big geometry. Anchors mirror lib/god-orbits.js
// (ORBIT_CENTER [0,35,-80], EARTH [0,-30,-80] r55, MARS r45,
// towers ring ~150) — passed in so this module stays dependency-free.
export function hubNanoTargets(count, anchors, rng) {
  const targets = [];
  const weights = [
    ['earth', 0.34], ['towers', 0.30], ['mars', 0.14],
    ['rings', 0.12], ['sun', 0.10],
  ];
  let assigned = 0;
  weights.forEach(([kind, w], wi) => {
    const n = wi === weights.length - 1 ? count - assigned : Math.round(count * w);
    assigned += n;
    for (let i = 0; i < n; i += 1) {
      if (kind === 'earth') targets.push(sampleSphere(anchors.earth, anchors.earthRadius, i, n, rng));
      else if (kind === 'mars') targets.push(sampleSphere(anchors.mars, anchors.marsRadius, i, n, rng));
      else if (kind === 'sun') targets.push(sampleSphere(anchors.sun, anchors.sunRadius, i, n, rng));
      else if (kind === 'rings') targets.push(sampleTorus(anchors.mars, 52 + Math.floor(rng() * 11) * 4, 0.55, rng));
      else {
        const spot = anchors.towers[Math.floor(rng() * anchors.towers.length)];
        targets.push(sampleBox(spot, 3.2, 46, rng));
      }
    }
  });
  return targets;
}

// --- Swarm construction + per-frame state -----------------------------
// A bot: start (shell around origin), target (surface point), delay
// (stagger by distance), phase (crawl wobble), red flag, size.
// stateAt(bot, tMs, durationMs) → {pos, scale, fitted, alpha}.
// Timeline per bot (local t in [0,1] after its delay):
//   0.00–0.72  flow/crawl to target (easeInOutCubic + wobble decay)
//   0.72–0.88  fitted plate hold (tiny settle pulse)
//   0.88–1.00  dissolve into the material (scale + alpha → 0)

export function buildSwarm(targets, origin, rng, shellRadius = 26) {
  const maxDist = targets.reduce((m, t) => Math.max(m, dist(origin, t)), 1);
  return targets.map((target) => {
    const kr = rng();
    const kind = kr < 0.34 ? 'red' : kr < 0.60 ? 'silver' : kr < 0.82 ? 'gold' : 'blue';
    // Start shell: random direction from origin, biased toward the
    // player's side so bots stream past the camera into place.
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(rng() * 2 - 1);
    const r = shellRadius * (0.55 + rng() * 0.7);
    const start = [
      origin[0] + Math.sin(phi) * Math.cos(theta) * r,
      origin[1] + Math.cos(phi) * r * 0.6,
      origin[2] + Math.sin(phi) * Math.sin(theta) * r,
    ];
    const d = dist(origin, target) / maxDist; // 0 near → 1 far
    return {
      start,
      target,
      delay: d * 0.34 + rng() * 0.08, // near geometry fits first
      phase: rng() * Math.PI * 2,
      red: kind === 'red', kind,
      size: 0.16 + rng() * 0.22, // TINY bots (Merlin Dec 16: huge plates filled screen)
    };
  });
}

export function dist(a, b) {
  const dx = a[0] - b[0]; const dy = a[1] - b[1]; const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

const FLOW_END = 0.72;
const HOLD_END = 0.88;

export function botStateAt(bot, tMs, durationMs) {
  const global = clamp01(tMs / Math.max(1, durationMs));
  const span = 1 - bot.delay;
  const local = clamp01((global - bot.delay) / Math.max(0.0001, span));
  if (local <= 0) return { pos: bot.start, scale: bot.size, fitted: false, alpha: 1, local };
  if (local < FLOW_END) {
    const f = easeInOutCubic(local / FLOW_END);
    // Crawl wobble: perpendicular sine, amplitude decays to zero on
    // arrival so plates land exactly on the surface point.
    const wob = Math.sin(bot.phase + local * 22) * (1 - f) * 0.5;
    const wob2 = Math.cos(bot.phase * 1.7 + local * 17) * (1 - f) * 0.5;
    return {
      pos: [
        bot.start[0] + (bot.target[0] - bot.start[0]) * f + wob,
        bot.start[1] + (bot.target[1] - bot.start[1]) * f + wob2,
        bot.start[2] + (bot.target[2] - bot.start[2]) * f + wob * 0.6,
      ],
      scale: bot.size * (0.7 + 0.3 * f),
      fitted: false,
      alpha: 1,
      local,
    };
  }
  if (local < HOLD_END) {
    const settle = 1 + Math.sin(((local - FLOW_END) / (HOLD_END - FLOW_END)) * Math.PI) * 0.18;
    return { pos: bot.target, scale: bot.size * settle, fitted: true, alpha: 1, local };
  }
  const d = (local - HOLD_END) / (1 - HOLD_END);
  return {
    pos: bot.target,
    scale: bot.size * (1 - easeOutCubic(d)),
    fitted: true,
    alpha: 1 - d,
    local,
  };
}

// Assembly progress 0→1 for HUD/labels: fraction of bots fitted.
export function assemblyProgress(swarm, tMs, durationMs) {
  if (!swarm.length) return 1;
  let fitted = 0;
  for (const bot of swarm) if (botStateAt(bot, tMs, durationMs).fitted) fitted += 1;
  return fitted / swarm.length;
}

// 2D portal variant: bots start at screen edges, targets plate a
// portal arch centred on screen. Same timeline math, z ignored.
export function buildPortalSwarm(count, width, height, rng) {
  const archW = Math.min(width * 0.52, 340);
  const archH = Math.min(height * 0.58, 560);
  const cx = width / 2;
  const cy = height * 0.78; // arch base, lintel arc stays in frame
  const targets = [];
  for (let i = 0; i < count; i += 1) {
    const p = sampleArch(archW, archH, rng);
    targets.push([cx + p[0], cy - p[1], 0]);
  }
  const origin = [cx, cy - archH / 2, 0];
  const swarm = buildSwarm(targets, origin, rng, Math.max(width, height) * 0.55);
  // Re-seat starts on the screen edges (crawl in from the frame).
  swarm.forEach((bot) => {
    const edge = Math.floor(rng() * 4);
    if (edge === 0) bot.start = [rng() * width, -12, 0];
    else if (edge === 1) bot.start = [rng() * width, height + 12, 0];
    else if (edge === 2) bot.start = [-12, rng() * height, 0];
    else bot.start = [width + 12, rng() * height, 0];
  });
  return swarm;
}
