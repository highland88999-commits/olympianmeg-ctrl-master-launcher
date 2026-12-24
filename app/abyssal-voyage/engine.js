/**
 * Abyssal Voyage — pure game logic (no DOM, no network).
 * Endless vertical dive: steer a submersible through rock gates, collect pearls.
 */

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

export const DIFFICULTY = {
  calm: { speed: 130, gap: 220, density: 0.75, pearlRate: 0.55, label: "CALM" },
  abyssal: { speed: 190, gap: 180, density: 1.0, pearlRate: 0.45, label: "ABYSSAL" },
  chaos: { speed: 265, gap: 150, density: 1.35, pearlRate: 0.35, label: "CHAOS" },
};

export const WORLD = { width: 720, height: 960 };

export function createGame(difficultyKey = "abyssal", seed = 1) {
  const d = DIFFICULTY[difficultyKey] || DIFFICULTY.abyssal;
  return {
    difficultyKey,
    diff: d,
    rng: mulberry32(seed),
    seed,
    phase: "title", // title | playing | paused | over
    t: 0,
    depth: 0,
    score: 0,
    pearls: 0,
    hull: 100,
    invuln: 0,
    cleanStreak: 0, // gates cleared without damage (3 = full hull restore)
    bestStreak: 0,
    gatesCleared: 0,
    nearMisses: 0,
    lastGateCenter: WORLD.width / 2,
    player: { x: WORLD.width / 2, y: WORLD.height * 0.72, targetX: WORLD.width / 2, vx: 0, r: 22 },
    obstacles: [], // { x, w, gapY, gapH, passed }
    bits: [], // debris/pearl particles {x,y,vx,vy,kind,r,life}
    nextSpawn: 0.9, // opening grace: read the trench before gate one
    flash: 0,
    causeOfDeath: "",
  };
}

function spawnObstacle(g) {
  const r = g.rng;
  const d = g.diff;
  const w = 90 + r() * 130;
  // Reachable gates: consecutive slot centres never demand more
  // lateral travel than the sub can actually make between gates.
  const travel = Math.max(150, (900 / d.density) * 0.62);
  let center = 40 + w / 2 + r() * (WORLD.width - 80 - w);
  center = Math.max(g.lastGateCenter - travel, Math.min(g.lastGateCenter + travel, center));
  center = Math.max(40 + w / 2, Math.min(WORLD.width - 40 - w / 2, center));
  g.lastGateCenter = center;
  const x = center - w / 2;
  const gapH = d.gap * (0.9 + r() * 0.25);
  // Fair spawn (2026-10-29, Merlin): gates used to spawn at gapY
  // 120-428, already on screen at varying distances — at high
  // speed a near spawn gave under a second of warning before the
  // rock reached the sub. Now every gate starts fully off-screen
  // and scrolls the full distance in, so the warning time is
  // consistent and fair at every speed and depth.
  // Dive direction (2026-10-30, Merlin): the sub dives nose-down,
  // so gates spawn BELOW in the depths and rush UP past the sub —
  // the world rushes up as you fall, like a real dive.
  const gapY = WORLD.height + 120 + r() * 60;
  g.obstacles.push({ x, w, gapY, gapH, passed: false, damaged: false });
  // ambient debris around the gate
  const n = 4 + Math.floor(r() * 6);
  for (let i = 0; i < n; i++) {
    g.bits.push({
      x: x + r() * w,
      y: WORLD.height + 20 + r() * 120,
      vx: (r() - 0.5) * 30,
      vy: -(40 + r() * 60),
      kind: "debris",
      r: 1 + r() * 3,
      life: 3 + r() * 2,
    });
  }
  // maybe a pearl inside the gap
  if (r() < d.pearlRate) {
    g.bits.push({
      x: x + w / 2,
      y: gapY, // pearl rides the slot centre, arriving with its gate
      vx: 0,
      vy: 0,
      kind: "pearl",
      r: 9,
      life: 30,
    });
  }
}

export function circleRect(cx, cy, cr, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(cx, rx + rw));
  const ny = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < cr * cr;
}

/** input: { left:boolean, right:boolean, targetX:number|null, keyboardAxis:-1..1 } */
export function stepGame(g, input, dt) {
  g.t += dt;
  if (g.phase !== "playing") return g;
  const d = g.diff;

  // player steering
  const p = g.player;
  if (input.targetX !== null && input.targetX !== undefined) {
    p.targetX = input.targetX;
  }
  // Smooth, weighty steering: velocity eases toward the pointer or
  // keys instead of snapping, so the sub banks like a real craft
  // while staying precise enough to thread a slot.
  let desiredVx = 0;
  if (input.keyboardAxis) {
    desiredVx = input.keyboardAxis * 620;
    p.targetX = p.x + input.keyboardAxis * 120;
  } else if (p.targetX !== null && p.targetX !== undefined) {
    desiredVx = Math.max(-620, Math.min(620, (p.targetX - p.x) * 6));
  }
  const accel = 2800 * dt;
  p.vx += Math.max(-accel, Math.min(accel, desiredVx - p.vx));
  p.x += p.vx * dt;
  if (p.x < p.r || p.x > WORLD.width - p.r) p.vx = 0;
  p.x = Math.max(p.r, Math.min(WORLD.width - p.r, p.x));

  // depth & difficulty ramp
  g.depth += d.speed * dt * 0.55;
  const speed = d.speed * (1 + Math.min(0.8, g.depth / 9000));

  // spawn gates
  g.nextSpawn -= dt;
  if (g.nextSpawn <= 0) {
    spawnObstacle(g);
    g.nextSpawn = (900 / d.density / speed) * (0.8 + g.rng() * 0.5);
  }

  if (g.invuln > 0) g.invuln -= dt;
  if (g.flash > 0) g.flash -= dt;

  // obstacles rush upward past the sub (dive scroll — the sub falls nose-down)
  for (const o of g.obstacles) {
    o.gapY -= speed * dt;
  }
  g.obstacles = g.obstacles.filter((o) => o.gapY + o.gapH / 2 > -120);

  // pearls / debris drift
  for (const b of g.bits) {
    if (b.kind === "pearl") {
      b.y -= speed * dt; // locked to gate scroll speed at every depth
      const mdx = p.x - b.x, mdy = p.y - b.y;
      const md2 = mdx * mdx + mdy * mdy;
      if (md2 < 110 * 110 && md2 > 1) { // gentle pearl magnet
        const md = Math.sqrt(md2);
        b.x += (mdx / md) * 150 * dt;
        b.y += (mdy / md) * 150 * dt;
      }
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    b.life -= dt;
  }
  g.bits = g.bits.filter((b) => b.life > 0 && b.y > -60);

  // collision with rock above/below the gap
  for (const o of g.obstacles) {
    const topRect = { x: o.x, y: -400, w: o.w, h: o.gapY - o.gapH / 2 + 400 };
    const botRect = { x: o.x, y: o.gapY + o.gapH / 2, w: o.w, h: WORLD.height };
    const hit =
      circleRect(p.x, p.y, p.r * 0.68, topRect.x, topRect.y, topRect.w, topRect.h) ||
      circleRect(p.x, p.y, p.r * 0.68, botRect.x, botRect.y, botRect.w, botRect.h);
    if (hit) o.damaged = true;
    if (hit && g.invuln <= 0) {
      g.hull -= 15;
      g.invuln = 1.25;
      p.vx += (p.x < o.x + o.w / 2 ? -1 : 1) * 260; // bounce off the rock
      g.flash = 0.25;
      g.cleanStreak = 0; // damage breaks the clean streak
      for (let i = 0; i < 14; i++) {
        g.bits.push({
          x: p.x,
          y: p.y,
          vx: (g.rng() - 0.5) * 300,
          vy: (g.rng() - 0.5) * 300,
          kind: "spark",
          r: 1 + g.rng() * 3,
          life: 0.5 + g.rng() * 0.5,
        });
      }
      if (g.hull <= 0) {
        g.hull = 0;
        g.phase = "over";
        g.causeOfDeath = "HULL BREACH";
      }
    }
    // score when a gate is fully cleared
    if (!o.passed && o.gapY + o.gapH / 2 < p.y - p.r) {
      o.passed = true;
      g.gatesCleared += 1;
      const edgeGap = Math.max(o.x - p.x, p.x - (o.x + o.w));
      const nearMiss = !o.damaged && edgeGap > 0 && edgeGap < 58;
      if (nearMiss) { g.nearMisses += 1; g.score += 40; }
      g.score += 25 * (1 + Math.min(8, g.cleanStreak) * 0.25); // combo grows with clean gates
      // Clean streak (2026-10-29, Merlin): three gates cleared
      // without taking damage restores the hull to full — the
      // voyage rewards clean diving.
      if (!o.damaged) g.cleanStreak += 1;
      g.bestStreak = Math.max(g.bestStreak, g.cleanStreak);
      if (g.cleanStreak >= 3) {
        g.cleanStreak = 0;
        if (g.hull < 100) {
          g.hull = 100;
          g.flash = 0; // no red flash on a heal
          for (let i = 0; i < 10; i++) {
            g.bits.push({
              x: p.x + (g.rng() - 0.5) * 60,
              y: p.y + (g.rng() - 0.5) * 60,
              vx: (g.rng() - 0.5) * 60,
              vy: -40 - g.rng() * 40,
              kind: "heal",
              r: 2 + g.rng() * 3,
              life: 0.8 + g.rng() * 0.4,
            });
          }
        }
      }
    }
  }

  // pearl collection
  for (const b of g.bits) {
    if (b.kind !== "pearl") continue;
    const dxp = b.x - p.x;
    const dyp = b.y - p.y;
    if (dxp * dxp + dyp * dyp < (p.r + b.r) * (p.r + b.r)) {
      b.life = 0;
      b.kind = "collected";
      g.pearls += 1;
      g.score += 100;
      g.hull = Math.min(100, g.hull + 4);
    }
  }

  g.score += dt * 5; // survival trickle
  return g;
}

export function depthZone(depth) {
  if (depth < 1500) return "TWILIGHT ZONE";
  if (depth < 4500) return "MIDNIGHT ZONE";
  if (depth < 9000) return "ABYSSAL ZONE";
  return "HADAL TRENCH";
}

export function resetGame(g, seed) {
  const fresh = createGame(g.difficultyKey, seed === undefined ? (g.seed + 1) >>> 0 : seed);
  fresh.phase = "playing";
  return fresh;
}
