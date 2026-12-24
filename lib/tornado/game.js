// lib/tornado/game.js — Tornado 3D speed-bike world logic (pure, tested).
// Merlin, Dec 23 2026: "Convert this to a 3d world. Users ride speed
// bikes and avoid tornados. Getting sucked up into a tornado initiates
// our transportation system and they get sent to a random world."
import { REALM_ROUTES } from '../skyscraper/realm-routes.js';

export const WORLD_R = 420; // storm plains radius, metres
export const TORNADO_COUNT = 5;
export const CAPTURE_R = 13; // sucked up inside this distance
export const PULL_R = 46; // wind drags the bike inside this distance
export const NEAR_MISS_R = 30;
export const BIKE_TOP_MS = 42; // ~151 km/h
export const BIKE_BOOST_MS = 58;

// Not worlds: account/utility/commerce pages a tornado should not drop
// a rider into. Everything else in the realm register is fair game.
export const NON_WORLD = new Set([
  'tornado', 'privacy', 'profile', 'user-profile', 'wallet', 'store',
  'affiliates', 'achievements', 'ad-spaces', 'console', 'tools',
  'notepad', 'journal', 'compass', 'muse-referral', 'olympus-b2b',
  'job-board', 'housing', 'cloud-phone', 'cloud-gaming', 'phone-home',
  'omega-comms', 'live-recordings', 'nv2-video-library', 'terminal',
  'agent-engine', 'agent-forge', 'geometry-engine', 'light-particle-engine',
  'world-engine', 'nexus-codex', 'blueprint-protocol', 'merlin-mandates',
  'meaning-of-life', 'olympian-education', 'rem', 'trifold', 'music',
  'alexandria', 'agora', 'auction-house', 'keepsake', 'creator',
]);

export function randomWorldRoutes() {
  return REALM_ROUTES.filter((r) => !NON_WORLD.has(r));
}

export function pickRandomWorld(rng = Math.random, exclude = 'tornado') {
  const pool = randomWorldRoutes().filter((r) => r !== exclude);
  const key = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  return { key, title: key.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') };
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTornadoes(rng, count = TORNADO_COUNT) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + rng() * 0.8;
    const dist = 130 + rng() * 220;
    out.push({
      x: Math.cos(ang) * dist, z: Math.sin(ang) * dist,
      heading: rng() * Math.PI * 2,
      speed: 5 + rng() * 5, // m/s ground track
      turn: (rng() - 0.5) * 0.22, // rad/s wander
      height: 95 + rng() * 45,
      phase: rng() * Math.PI * 2,
      nearMissArmed: true,
    });
  }
  return out;
}

// Tornadoes wander the plains and turn back before the rim — no walls,
// they simply curve home (no-barriers law: the rider is never clamped
// by a wall either; the plains wrap by steering the storm, not fencing).
export function stepTornado(t, dt, timeS) {
  t.heading += Math.sin(timeS * 0.13 + t.phase) * t.turn * dt * 4;
  const d = Math.hypot(t.x, t.z);
  if (d > WORLD_R - 70) {
    const home = Math.atan2(-t.z, -t.x);
    let diff = home - t.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    t.heading += diff * Math.min(1, dt * 0.7);
  }
  t.x += Math.cos(t.heading) * t.speed * dt;
  t.z += Math.sin(t.heading) * t.speed * dt;
  return t;
}

export function createBike() {
  return { x: 0, z: 60, heading: -Math.PI / 2, speed: 0, lean: 0 };
}

// input: { throttle -1..1, steer -1..1, boost bool }
export function stepBike(bike, input, dt) {
  const top = input.boost ? BIKE_BOOST_MS : BIKE_TOP_MS;
  if (input.throttle > 0) bike.speed += 16 * input.throttle * dt;
  else if (input.throttle < 0) bike.speed += 26 * input.throttle * dt;
  else bike.speed -= bike.speed * 0.35 * dt; // coast down
  bike.speed = Math.max(0, Math.min(top, bike.speed));
  const steerRate = 1.15 * Math.min(1, bike.speed / 14 + 0.15);
  bike.heading += input.steer * steerRate * dt;
  bike.lean += ((input.steer * Math.min(1, bike.speed / 30)) - bike.lean) * Math.min(1, dt * 6);
  bike.x += Math.cos(bike.heading) * bike.speed * dt;
  bike.z += Math.sin(bike.heading) * bike.speed * dt;
  return bike;
}

// Wind field: inside PULL_R the storm drags the bike toward the funnel
// and around it; inside CAPTURE_R the rider is sucked up.
export function windOnBike(bike, tornadoes, dt) {
  let nearest = Infinity;
  let captured = null;
  for (const t of tornadoes) {
    const dx = t.x - bike.x; const dz = t.z - bike.z;
    const d = Math.hypot(dx, dz);
    nearest = Math.min(nearest, d);
    if (d < CAPTURE_R) captured = t;
    if (d < PULL_R && d > 0.01) {
      const pull = (1 - d / PULL_R) ** 2 * 30; // m/s^2-ish drag
      bike.x += (dx / d) * pull * dt;
      bike.z += (dz / d) * pull * dt;
      // tangential swirl around the funnel
      bike.x += (-dz / d) * pull * 0.8 * dt;
      bike.z += (dx / d) * pull * 0.8 * dt;
    }
  }
  return { nearest, captured };
}

export const TORNADO_WRAPS = {
  sky: '/textures/perfect-storm/ps-ocean-storm-sky.jpg',
  ground: '/textures/solar-suite/solar-meadow-grass.jpg',
  road: '/textures/omega-500/track-storm-coast-road.jpg',
  rock: '/images/tornado/tile.webp',
  barn: '/textures/coney-island/boardwalk-planks.jpg',
  roof: '/textures/coney-island/carousel-canopy.jpg',
  tree: '/textures/coney-island/beach-sand.jpg',
  debris: '/textures/coney-island/bumper-cars.jpg',
  bike: '/textures/coney-island/cyclone-seat.jpg',
  rider: '/textures/coney-island/cyclone-rails.jpg',
};
