// lib/trampoline/engine.js — Trampoline platform-jump game logic.
// Pure (no DOM, no canvas): seeded platform generation, bounce
// physics, star collection, sky-gate victory, fall defeat. The page
// (app/trampoline/page.jsx) only draws this state and feeds input.
//
// World units are metres. y grows UP. The bouncer starts on a big
// ground trampoline; every landing bounces (trampolines bounce
// higher, gold mats highest, springs launch). Climb to the sky gate
// at GOAL_HEIGHT to win; fall below the camera floor to lose. No
// barriers: the sides wrap around (house no-barriers law).

export const WORLD = Object.freeze({
  width: 36, // metres across; x wraps at the edges
  gravity: 26, // m/s^2, snappy arcade fall
  moveAccel: 60,
  moveMax: 15,
  airDrag: 0.35, // per-second velocity retention factor exponent
  goalHeight: 240,
  fallLimit: 32, // fall this far below your peak and the run ends
});

export const BOUNCE = Object.freeze({
  platform: 21, // wooden/stone/cloud platform landing
  trampoline: 30,
  gold: 40,
  spring: 48,
  ground: 30,
});

// mulberry32 — same seeded PRNG family as the labyrinth.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KINDS = [
  { kind: 'platform-wood', weight: 34 },
  { kind: 'platform-stone', weight: 18 },
  { kind: 'cloud', weight: 14 },
  { kind: 'trampoline', weight: 22 },
  { kind: 'gold', weight: 5 },
  { kind: 'spring', weight: 7 },
];

export function bounceVelocity(kind) {
  if (kind === 'trampoline' || kind === 'ground') return BOUNCE.trampoline;
  if (kind === 'gold') return BOUNCE.gold;
  if (kind === 'spring') return BOUNCE.spring;
  return BOUNCE.platform;
}

/** Highest a bounce of this kind can carry the bouncer (metres). */
export function bounceReach(kind) {
  const v = bounceVelocity(kind);
  return (v * v) / (2 * WORLD.gravity);
}

function pickKind(rng, height) {
  // Gold mats and springs get a little more common up high, where
  // the gaps grow — the climb stays possible, never a dead end.
  const boost = Math.min(6, height / 40);
  let total = 0;
  const weights = KINDS.map((k) => {
    const w = k.weight + (k.kind === 'gold' || k.kind === 'spring' ? boost : 0);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < KINDS.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return KINDS[i].kind;
  }
  return 'platform-wood';
}

/**
 * Generate the full climb: platforms from the ground to just past
 * the sky gate. Gaps are always within a plain platform bounce
 * (reach ~8.5m; gaps cap at 6.5m and shrink near the gate), so the
 * route is provably climbable with no special bounce required.
 */
export function generateClimb(seed = 1) {
  const rng = makeRng(seed);
  const platforms = [
    { id: 0, kind: 'ground', x: WORLD.width / 2, y: 0, w: 14 },
  ];
  const stars = [];
  let y = 0;
  let x = WORLD.width / 2;
  let id = 1;
  while (y < WORLD.goalHeight + 4) {
    const difficulty = Math.min(1, y / WORLD.goalHeight);
    const gap = 3.2 + rng() * (2.2 + difficulty * 1.1); // 3.2..6.5
    y += gap;
    // Drift sideways, but never further than a bounce can travel.
    x += (rng() - 0.5) * 22;
    x = Math.max(3, Math.min(WORLD.width - 3, x));
    const kind = pickKind(rng, y);
    const w = kind === 'spring' ? 2.6 : kind === 'gold' ? 4.2 : 4.6 + rng() * 2.4;
    platforms.push({ id: id++, kind, x, y, w });
    if (rng() < 0.42) {
      stars.push({ id: stars.length, x, y: y + 2.6 + rng() * 2, collected: false });
    }
  }
  return { platforms, stars, goalY: WORLD.goalHeight };
}

export function createGame(seed = 1) {
  const climb = generateClimb(seed);
  return {
    seed,
    platforms: climb.platforms,
    stars: climb.stars,
    goalY: climb.goalY,
    player: { x: WORLD.width / 2, y: 1, vx: 0, vy: BOUNCE.ground, r: 0.9 },
    peakY: 1,
    bounces: 0,
    starsCollected: 0,
    time: 0,
    phase: 'playing', // playing | victory | defeat
    lastBounceKind: 'ground',
  };
}

/** Score is derived from the run's real numbers only. */
export function scoreOf(game) {
  return Math.floor(game.peakY) + game.starsCollected * 25;
}

function wrapX(x) {
  const w = WORLD.width;
  return ((x % w) + w) % w;
}

/** Shortest horizontal distance on the wrap-around world. */
export function wrappedDx(a, b) {
  let d = Math.abs(a - b) % WORLD.width;
  if (d > WORLD.width / 2) d = WORLD.width - d;
  return d;
}

/**
 * Advance the game. input: { left, right } booleans (steering).
 * Returns events that happened this step: 'bounce:<kind>', 'star',
 * 'victory', 'defeat' — the page turns them into sound/haptics.
 */
export function step(game, dt, input = {}) {
  const events = [];
  if (game.phase !== 'playing') return events;
  const safeDt = Math.max(0, Math.min(dt, 1 / 30));
  if (safeDt === 0) return events;
  game.time += safeDt;
  const p = game.player;
  const prevY = p.y;

  if (input.left) p.vx -= WORLD.moveAccel * safeDt;
  if (input.right) p.vx += WORLD.moveAccel * safeDt;
  if (!input.left && !input.right) {
    p.vx *= Math.pow(WORLD.airDrag, safeDt);
  }
  p.vx = Math.max(-WORLD.moveMax, Math.min(WORLD.moveMax, p.vx));
  p.vy -= WORLD.gravity * safeDt;
  p.x = wrapX(p.x + p.vx * safeDt);
  p.y += p.vy * safeDt;
  if (p.y > game.peakY) game.peakY = p.y;

  // Landing: only while falling, feet crossing a platform top.
  if (p.vy <= 0) {
    for (const plat of game.platforms) {
      if (plat.y > prevY || plat.y < p.y - 0.001) continue;
      if (wrappedDx(p.x, plat.x) <= plat.w / 2 + p.r * 0.5) {
        p.y = plat.y;
        p.vy = bounceVelocity(plat.kind);
        game.bounces += 1;
        game.lastBounceKind = plat.kind;
        events.push(`bounce:${plat.kind}`);
        break;
      }
    }
  }

  // Stars.
  for (const star of game.stars) {
    if (star.collected) continue;
    if (Math.abs(star.y - p.y) < 1.6 && wrappedDx(star.x, p.x) < 1.6) {
      star.collected = true;
      game.starsCollected += 1;
      events.push('star');
    }
  }

  // Sky gate victory / fall defeat. The camera floor only ever
  // rises (peak-based), so falling behind is a real defeat — but
  // the ground trampoline can never be fallen past at the start.
  if (p.y >= game.goalY) {
    game.phase = 'victory';
    events.push('victory');
  } else if (game.peakY > 20 && p.y < game.peakY - WORLD.fallLimit) {
    game.phase = 'defeat';
    events.push('defeat');
  } else if (p.y < -6) {
    game.phase = 'defeat';
    events.push('defeat');
  }
  return events;
}
