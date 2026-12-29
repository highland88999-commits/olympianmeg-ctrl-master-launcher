// lib/world-engine/multiverse.js
// The Multiverse world law (Merlin, Dec 29 2026): mass creation and
// distribution of random worlds from the Hitchhiker's Guide — one
// unified program. A seed grows a whole populated world: landmasses
// and terrain, roads between settlements, buildings, characters
// (friendlies and foes, each with a health bar), animals and flora.
// Same seed, same world, on every screen — so a world distributes as
// a link: /hitchhikers-guide?mode=world&seed=Amber-Lagoon-742
//
// Pure — no I/O, no THREE, no DOM. The 3D view
// (app/hitchhikers-guide/world3d.js) renders exactly what this law
// generates; nothing is invented in the renderer. Substreams are
// namespaced per system (land / roads / buildings / life) so adding
// draws to one system never re-rolls the others.

export const WORLD_SIZE = 480; // metres, square, centred on origin
export const WATER_LEVEL = 0;

const BIOMES = [
  { id: 'verdant', name: 'Verdant', ground: '#3f7d3a', high: '#8a9a5b', sand: '#d9c58a', water: '#1d6f8e', sky: '#0b2239', fog: '#123a52', tree: '#2e6b34', roof: '#8a4b2f' },
  { id: 'arid', name: 'Arid', ground: '#b98d4f', high: '#8a6a42', sand: '#e3c98f', water: '#2a7f9e', sky: '#2a1a08', fog: '#4a3319', tree: '#6b7d3a', roof: '#a85f33' },
  { id: 'frozen', name: 'Frozen', ground: '#cfe3ea', high: '#ffffff', sand: '#e8f2f5', water: '#3a7ca5', sky: '#10233a', fog: '#274b63', tree: '#2f5d50', roof: '#5d3a4a' },
  { id: 'volcanic', name: 'Volcanic', ground: '#4a3a36', high: '#6e4a3a', sand: '#7a5a48', water: '#8e3a1d', sky: '#1a0b08', fog: '#3a1d12', tree: '#5d2f24', roof: '#2f2f3a' },
  { id: 'fungal', name: 'Fungal', ground: '#4a5d7d', high: '#7d5d9e', sand: '#b8a8d9', water: '#2a4a8e', sky: '#120b2a', fog: '#2a1d52', tree: '#9e5dc9', roof: '#3a7d8e' },
  { id: 'crystal', name: 'Crystal', ground: '#5d8e9e', high: '#c9e8f2', sand: '#e8f5f8', water: '#1d5d8e', sky: '#081a2a', fog: '#173a52', tree: '#8ed9e8', roof: '#7d5dc9' },
];
export const MULTIVERSE_BIOMES = BIOMES;

const SETTLEMENT_A = ['Port', 'Fort', 'New', 'Old', 'High', 'Low', 'East', 'West', 'North', 'South'];
const SETTLEMENT_B = ['Haven', 'Reach', 'Falls', 'Gate', 'Watch', 'Landing', 'Hollow', 'Crossing', 'Spire', 'Rest'];
const PERSON = ['Ada', 'Bram', 'Cleo', 'Dain', 'Elif', 'Finn', 'Gaia', 'Hugo', 'Ines', 'Joren', 'Kira', 'Liam', 'Mira', 'Nils', 'Oona', 'Pavel', 'Rhea', 'Soren', 'Tara', 'Ulf', 'Vera', 'Wren', 'Yara', 'Zeke'];
const FRIENDLY_KINDS = ['Guide', 'Trader', 'Healer', 'Scout', 'Bard', 'Smith', 'Farmer', 'Sailor'];
const FOE_KINDS = ['Raider', 'Stalker', 'Brute', 'Hexer', 'Marauder', 'Wraith'];
const ANIMAL_KINDS = ['Grazer', 'Hopper', 'Longneck', 'Shellback', 'Prowler', 'Skitter'];
const BUILDING_KINDS = ['house', 'hall', 'tower', 'shop', 'barn', 'shrine'];

// --- deterministic RNG, namespaced substreams -------------------------
function xmur3(str) {
  for (var i = 0, h = 1779033703 ^ str.length; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}
function mulberry32(a) {
  return function () {
    var t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedRng(seed, stream = '') {
  const rand = mulberry32(xmur3(`${seed}::${stream}`)());
  return {
    next: () => rand(),
    range: (min, max) => min + rand() * (max - min),
    int: (min, max) => min + Math.floor(rand() * (max - min + 1)),
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
    chance: (p) => rand() < p,
  };
}

const r2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function normalizeSeed(seed) {
  const s = String(seed == null ? '' : seed).trim().replace(/\s+/g, '-').slice(0, 64);
  return s || 'Amber-Lagoon-742';
}

const SEED_A = ['Amber', 'Azure', 'Coral', 'Crimson', 'Emerald', 'Golden', 'Ivory', 'Jade', 'Lunar', 'Solar', 'Velvet', 'Obsidian', 'Crystal', 'Silent', 'Radiant', 'Scarlet', 'Cobalt', 'Opal', 'Onyx', 'Pearl'];
const SEED_B = ['Meadow', 'Harbor', 'Summit', 'Canyon', 'Lagoon', 'Forest', 'Desert', 'Tundra', 'Reef', 'Vale', 'Peak', 'Shore', 'Grove', 'Falls', 'Dune', 'Isle'];
export function mintMultiverseSeed(random = Math.random) {
  const a = SEED_A[Math.floor(random() * SEED_A.length)];
  const b = SEED_B[Math.floor(random() * SEED_B.length)];
  return `${a}-${b}-${Math.floor(100 + random() * 900)}`;
}

// --- distribution: seed in the URL ------------------------------------
export function worldSharePath(seed) {
  return `/hitchhikers-guide?mode=world&seed=${encodeURIComponent(normalizeSeed(seed))}`;
}
export function parseWorldParams(search) {
  const q = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const m = q.get('mode');
  return { mode: m === 'world' || m === 'index' ? m : 'singularity', seed: q.get('seed') ? normalizeSeed(q.get('seed')) : null };
}
/** Local gallery of seeds (device only — labelled as such in the UI). */
export function addToGallery(gallery, seed) {
  const s = normalizeSeed(seed);
  const list = Array.isArray(gallery) ? gallery.filter((g) => g && g.seed !== s) : [];
  return [{ seed: s }, ...list];
}

// --- terrain law --------------------------------------------------------
/** Analytic height (metres) at x,z. Landmasses are gaussian rises;
 *  hills are a few seeded sine waves. Water sits at WATER_LEVEL. */
export function heightAt(world, x, z) {
  let h = -6;
  for (const m of world.landmasses) {
    const dx = x - m.x; const dz = z - m.z;
    const d2 = (dx * dx + dz * dz) / (m.radius * m.radius);
    if (d2 < 4) h += m.height * Math.exp(-d2 * 1.6);
  }
  const hill = world.hills;
  h += hill.amp * Math.sin(x * hill.fx + hill.px) * Math.cos(z * hill.fz + hill.pz);
  h += hill.amp * 0.5 * Math.sin((x + z) * hill.fx * 0.6 + hill.pz);
  return h;
}
export const isLand = (world, x, z) => heightAt(world, x, z) > WATER_LEVEL + 0.4;

function findLandSpot(world, rng, near, spread, tries = 60) {
  for (let i = 0; i < tries; i++) {
    const x = clamp(near.x + rng.range(-spread, spread), -WORLD_SIZE / 2 + 8, WORLD_SIZE / 2 - 8);
    const z = clamp(near.z + rng.range(-spread, spread), -WORLD_SIZE / 2 + 8, WORLD_SIZE / 2 - 8);
    if (isLand(world, x, z)) return { x: r2(x), z: r2(z) };
  }
  return null;
}

// --- the generator -------------------------------------------------------
export function generateMultiverseWorld(rawSeed) {
  const seed = normalizeSeed(rawSeed);
  const land = seedRng(seed, 'land');
  const biome = land.pick(BIOMES);
  const landmassCount = land.int(3, 6);
  const landmasses = [];
  for (let i = 0; i < landmassCount; i++) {
    landmasses.push({
      x: r2(i === 0 ? land.range(-40, 40) : land.range(-WORLD_SIZE / 2 + 60, WORLD_SIZE / 2 - 60)),
      z: r2(i === 0 ? land.range(-40, 40) : land.range(-WORLD_SIZE / 2 + 60, WORLD_SIZE / 2 - 60)),
      radius: r2(land.range(70, 150)),
      height: r2(land.range(14, 30)),
    });
  }
  const world = {
    seed, biome, size: WORLD_SIZE, waterLevel: WATER_LEVEL, landmasses,
    hills: { amp: r2(land.range(0.8, 2.2)), fx: r2(land.range(0.012, 0.03)), fz: r2(land.range(0.012, 0.03)), px: r2(land.range(0, 6.28)), pz: r2(land.range(0, 6.28)) },
    settlements: [], roads: [], buildings: [], characters: [], animals: [], flora: [],
  };

  // Settlements on land, spread apart.
  const settleRng = seedRng(seed, 'settlements');
  const wanted = settleRng.int(3, 5);
  for (let i = 0; i < wanted; i++) {
    const anchor = landmasses[i % landmasses.length];
    const spot = findLandSpot(world, settleRng, anchor, anchor.radius * 0.45);
    if (!spot) continue;
    if (world.settlements.some((s) => Math.hypot(s.x - spot.x, s.z - spot.z) < 70)) continue;
    world.settlements.push({ id: `s${i}`, name: `${settleRng.pick(SETTLEMENT_A)} ${settleRng.pick(SETTLEMENT_B)}`, x: spot.x, z: spot.z });
  }
  if (!world.settlements.length) {
    const c = landmasses[0];
    world.settlements.push({ id: 's0', name: 'First Landing', x: c.x, z: c.z });
  }

  // Roads: each settlement links to its nearest neighbour (a network,
  // never a dead end for all). Waypoints bow sideways, seeded.
  const roadRng = seedRng(seed, 'roads');
  const linked = new Set();
  for (const s of world.settlements) {
    let best = null; let bestD = Infinity;
    for (const o of world.settlements) {
      if (o === s) continue;
      const d = Math.hypot(o.x - s.x, o.z - s.z);
      if (d < bestD) { bestD = d; best = o; }
    }
    if (!best) continue;
    const key = [s.id, best.id].sort().join('-');
    if (linked.has(key)) continue;
    linked.add(key);
    const bow = roadRng.range(-0.22, 0.22);
    const points = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mx = s.x + (best.x - s.x) * t;
      const mz = s.z + (best.z - s.z) * t;
      const px = -(best.z - s.z); const pz = best.x - s.x;
      const len = Math.hypot(px, pz) || 1;
      const off = Math.sin(t * Math.PI) * bow * bestD;
      points.push({ x: r2(mx + (px / len) * off), z: r2(mz + (pz / len) * off) });
    }
    world.roads.push({ from: s.name, to: best.name, points });
  }

  // Buildings clustered in settlements, on land, never overlapping.
  const buildRng = seedRng(seed, 'buildings');
  for (const s of world.settlements) {
    const count = buildRng.int(6, 12);
    let placed = 0; let guard = 0;
    while (placed < count && guard++ < 120) {
      const spot = findLandSpot(world, buildRng, s, 34, 12);
      if (!spot) continue;
      if (world.buildings.some((b) => Math.hypot(b.x - spot.x, b.z - spot.z) < 9)) continue;
      const kind = buildRng.pick(BUILDING_KINDS);
      world.buildings.push({
        kind, settlement: s.name, x: spot.x, z: spot.z,
        w: r2(buildRng.range(4, kind === 'hall' ? 11 : 8)),
        d: r2(buildRng.range(4, 8)),
        h: r2(kind === 'tower' ? buildRng.range(12, 22) : buildRng.range(3.5, 8)),
        rot: r2(buildRng.range(0, Math.PI)),
      });
      placed++;
    }
  }

  // Life: characters (friendlies in settlements, foes out on the land),
  // animals roaming, flora scattered. Every soul carries health.
  const life = seedRng(seed, 'life');
  let cid = 0;
  for (const s of world.settlements) {
    const folk = life.int(3, 6);
    for (let i = 0; i < folk; i++) {
      const spot = findLandSpot(world, life, s, 26, 20);
      if (!spot) continue;
      const maxHealth = life.int(60, 100);
      world.characters.push({
        id: `c${cid++}`, name: life.pick(PERSON), kind: life.pick(FRIENDLY_KINDS),
        faction: 'friendly', home: s.name, x: spot.x, z: spot.z,
        health: maxHealth, maxHealth, speed: r2(life.range(1.2, 2.2)), wander: life.int(8, 20),
        hue: life.int(0, 360),
      });
    }
  }
  const foeCount = life.int(6, 12);
  for (let i = 0; i < foeCount; i++) {
    const anchor = life.pick(landmasses);
    const spot = findLandSpot(world, life, anchor, anchor.radius * 0.8);
    if (!spot) continue;
    const maxHealth = life.int(50, 140);
    world.characters.push({
      id: `c${cid++}`, name: `${life.pick(PERSON)} the ${life.pick(FOE_KINDS)}`, kind: 'Foe',
      faction: 'foe', home: 'the wilds', x: spot.x, z: spot.z,
      health: maxHealth, maxHealth, speed: r2(life.range(2.0, 3.4)), wander: life.int(14, 30),
      hue: life.int(0, 40),
    });
  }
  const animalCount = life.int(14, 26);
  for (let i = 0; i < animalCount; i++) {
    const anchor = life.pick(landmasses);
    const spot = findLandSpot(world, life, anchor, anchor.radius * 0.85);
    if (!spot) continue;
    const maxHealth = life.int(30, 90);
    world.animals.push({
      id: `a${i}`, kind: life.pick(ANIMAL_KINDS), x: spot.x, z: spot.z,
      health: maxHealth, maxHealth, speed: r2(life.range(1.4, 3.0)), wander: life.int(12, 34),
      scale: r2(life.range(0.7, 1.8)), hue: life.int(0, 360),
    });
  }
  const floraCount = life.int(120, 220);
  for (let i = 0; i < floraCount; i++) {
    const anchor = life.pick(landmasses);
    const spot = findLandSpot(world, life, anchor, anchor.radius * 0.95, 8);
    if (!spot) continue;
    if (world.buildings.some((b) => Math.hypot(b.x - spot.x, b.z - spot.z) < 5)) continue;
    world.flora.push({ kind: life.chance(0.78) ? 'tree' : 'rock', x: spot.x, z: spot.z, scale: r2(life.range(0.7, 1.9)), rot: r2(life.range(0, 6.28)) });
  }

  // Spawn: beside the first settlement, on land.
  const home = world.settlements[0];
  world.spawn = { x: home.x, z: home.z };
  world.name = `${seed.split('-').slice(0, 2).join(' ')} — ${biome.name} world`;
  world.counts = {
    landmasses: world.landmasses.length, settlements: world.settlements.length,
    roads: world.roads.length, buildings: world.buildings.length,
    friendlies: world.characters.filter((c) => c.faction === 'friendly').length,
    foes: world.characters.filter((c) => c.faction === 'foe').length,
    animals: world.animals.length, flora: world.flora.length,
  };
  return world;
}

// --- living step (pure): wander, foe pursuit, health -------------------
export function healthFraction(e) {
  if (!e || !e.maxHealth) return 0;
  return clamp(e.health / e.maxHealth, 0, 1);
}
export function healthColor(e) {
  const f = healthFraction(e);
  return f > 0.55 ? '#35e065' : f > 0.28 ? '#ffb02e' : '#ff4040';
}

/** Advance agents one step. `state` maps id -> {x,z,tx,tz,health,cool}.
 *  Returns { state, playerDamage } — foes in reach bite on a cooldown.
 *  No barriers: agents roam the whole world; water just slows them. */
export function stepAgents(world, state, player, dt, rngNext) {
  const next = { ...state };
  let playerDamage = 0;
  const agents = [...world.characters, ...world.animals];
  for (const a of agents) {
    const cur = next[a.id] || { x: a.x, z: a.z, tx: a.x, tz: a.z, health: a.health, cool: 0 };
    if (cur.health <= 0) { next[a.id] = cur; continue; }
    const foe = a.faction === 'foe';
    const distPlayer = player ? Math.hypot(player.x - cur.x, player.z - cur.z) : Infinity;
    let tx = cur.tx; let tz = cur.tz;
    if (foe && distPlayer < 26) { tx = player.x; tz = player.z; }
    else if (Math.hypot(tx - cur.x, tz - cur.z) < 1.5) {
      const ang = rngNext() * Math.PI * 2;
      const rad = rngNext() * a.wander;
      tx = clamp(a.x + Math.cos(ang) * rad, -WORLD_SIZE / 2, WORLD_SIZE / 2);
      tz = clamp(a.z + Math.sin(ang) * rad, -WORLD_SIZE / 2, WORLD_SIZE / 2);
    }
    const dx = tx - cur.x; const dz = tz - cur.z;
    const len = Math.hypot(dx, dz);
    let x = cur.x; let z = cur.z;
    if (len > 0.4 && !(foe && distPlayer < 2.2)) {
      const wet = heightAt(world, cur.x, cur.z) <= WATER_LEVEL ? 0.45 : 1;
      const step = Math.min(len, a.speed * wet * dt);
      x += (dx / len) * step; z += (dz / len) * step;
    }
    let cool = Math.max(0, (cur.cool || 0) - dt);
    if (foe && distPlayer < 2.4 && cool <= 0) { playerDamage += 6; cool = 1.1; }
    next[a.id] = { x: r2(x), z: r2(z), tx: r2(tx), tz: r2(tz), health: cur.health, cool: r2(cool) };
  }
  return { state: next, playerDamage };
}

/** Player attack: foes (never friendlies/animals) in range take damage. */
export function applyAttack(world, state, player, range = 4.5, damage = 34) {
  const next = { ...state };
  const hit = [];
  for (const c of world.characters) {
    if (c.faction !== 'foe') continue;
    const cur = next[c.id] || { x: c.x, z: c.z, health: c.health };
    if (cur.health <= 0) continue;
    if (Math.hypot(player.x - cur.x, player.z - cur.z) <= range) {
      const health = Math.max(0, cur.health - damage);
      next[c.id] = { ...cur, health };
      hit.push({ id: c.id, name: c.name, health, down: health <= 0 });
    }
  }
  return { state: next, hit };
}
