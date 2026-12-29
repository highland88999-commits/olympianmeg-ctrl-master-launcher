// lib/blade-runner/zombies.js — Blade Runner ZOMBIES mode, pure logic.
//
// Merlin's design (given): an Umbrella Corp building in EVERY city.
// Entering it does NOT trigger anything: go to the TOP FLOOR and
// press the BIG RED BUTTON on the desk — that triggers zombies in
// THAT building, and first you must ESCAPE the building (the horde
// is held until you are out). Pressing another city's button adds
// that building. Merlin (Dec 22, 2026): the wave numbers are PER
// BUILDING — each triggered building pours its own full wave. If
// every user who was active when the button was clicked / the mode
// started dies 5 times each, the mode ends, pending another button
// press. Waves
// are slow, every 10th
// wave is fast; kills earn points; upgrade horns (damage / shield /
// health / etc.) go into the backpack; single-player and multiplayer.
//
// Pure, node-safe, deterministic: no three.js, no DOM, no Date.now()
// except where a caller passes a timestamp in. The scene renders this
// state; it never invents its own numbers.
//
// DERIVED NUMBERS: every balance number below (footprint, wave sizes,
// speeds, health, points, horn odds/effects, timings) is a builder
// derivation, NOT a Merlin ruling. They are gathered in DERIVED_NUMBERS
// so he can retune the whole mode from one table. The only given
// numbers are: 3 cities, slow waves, every 10th wave fast.

import {
  CITIES,
  PLAZA_RADIUS,
  STATIONS,
  cityByKey,
  hashSeed,
  makeCityBuildings,
  megastructureCollisionBoxes,
  mulberry32,
} from './world.js';
import {
  vitalsDamage, vitalsHeal, vitalsRefillShield, vitalsRefillStamina,
} from '../vitals/bridge.js';

export const ZOMBIES_MODE_KEY = 'blade-runner-zombies';

// ---------------------------------------------------------------------------
// Derived balance table — retune here, everything reads from it.
// ---------------------------------------------------------------------------
export const DERIVED_NUMBERS = Object.freeze({
  // Umbrella building (task brief suggested ~28x28, h~90).
  buildingFootprintM: 28,
  buildingHeightM: 90,
  buildingPodiumHeightM: 9,
  sitePreferredCentreDistM: 150,
  siteMinCentreDistM: 105,
  siteMaxCentreDistM: 215,
  siteStationClearanceM: 75,
  // Waves — PER UMBRELLA BUILDING (Merlin, Dec 22, 2026). With
  // one Umbrella building in each of the 3 cities, round 1 is 9
  // per triggered Umbrella building / 27 across the map if all
  // three are triggered. (451 seeded city buildings is the TOTAL
  // across all 3 cities — teal 150 + gold 148 + orange 153, not
  // per city; only the 3 Umbrella buildings pour zombies.)
  // Alive caps are likewise
  // 24 slow / 32 fast per building (72 / 96 across the map).
  slowWaveBase: 9, // round 1 total per building
  slowWavePerRound: 3,
  slowWaveCap: 90,
  fastWaveBase: 18, // round 10 total per building
  fastWavePerTier: 8, // +8 per further fast wave (20, 30, ...)
  fastWaveCap: 70,
  spawnIntervalSlowMs: 1600,
  spawnIntervalFastMs: 900,
  maxAliveSlow: 24, // alive at once per building
  maxAliveFast: 32, // alive at once per building
  intermissionMs: 6000,
  zombieHealthPerRound: 0.12, // +12% health per round past 1 (slow)
  zombieHealthPerFastTier: 0.45, // +45% per fast tier past round 10
  zombieSpeedPerRound: 0.01, // +1%/round, capped below
  zombieSpeedCapMultiplier: 1.35,
  // Player. NO local health/shield/stamina bases: the local
  // player's pools are the UNIVERSAL vitals pool (Merlin,
  // Dec 21 2026 — "delete any localized hp and such").
  playerBaseDamage: 20, // fallback when no weapon damage is supplied
  playerBaseSpeedMps: 4, // matches world.js WALK_SPEED
  // Horns (per horn held; stacking, capped where noted).
  // Health/shield/stamina horns REFILL the universal pools on
  // pickup — they no longer raise local maxes.
  hornDamagePerHorn: 0.15, // +15% damage
  hornHealthPerHorn: 25, // heals 25 universal HP on pickup
  hornSpeedPerHorn: 0.06, // +6% move speed
  hornSpeedCapMultiplier: 1.6,
  hornPointsPerHorn: 0.1, // +10% points per kill
  hornDropChance: Object.freeze({
    'slow-civilian': 0.08,
    'slow-staff': 0.1,
    'slow-heavy': 0.35,
    'fast-runner': 0.12,
    'fast-alpha': 1, // the alpha always drops a horn
  }),
  // Given (Merlin): deaths EACH for every roster user to end mode.
  deathsToEndMode: 5,
  // Multiplayer trigger.
  triggerTtlMs: 2 * 60 * 60 * 1000, // a trigger older than 2h is stale
  triggerFutureSkewMs: 5 * 60 * 1000, // tolerate 5 min clock skew
  vehicleStringMaxLength: 64, // presence `vehicle` string budget
});

const D = DERIVED_NUMBERS;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round2 = (v) => Math.round(v * 100) / 100;

// ---------------------------------------------------------------------------
// Umbrella Corp building sites — one per city, deterministic.
//
// Building generation (world.js): a jittered 34 m grid, footprints
// 14-28 m, plaza r<48 kept open, megastructures at/near the centre,
// station due east at radius 305 (train loop r = city.radius + 45).
// A 28x28 footprint cannot land with zero overlap on that dense grid,
// so the picker scores every candidate ring position by seeded-building
// overlap area (plus a small pull toward mid-city) under hard
// exclusions — plaza, megastructure boxes, station — and reports the
// few seeded buildings it still touches as `suppressedBuildingIds`:
// the scene must hide/skip those ids so the site is truly clear.
// ---------------------------------------------------------------------------

function overlapArea(ax, az, aw, ad, b) {
  const ox = Math.min(ax + aw / 2, b.x + b.w / 2) - Math.max(ax - aw / 2, b.x - b.w / 2);
  const oz = Math.min(az + ad / 2, b.z + b.d / 2) - Math.max(az - ad / 2, b.z - b.d / 2);
  return ox > 0 && oz > 0 ? ox * oz : 0;
}

function resolveCity(cityOrKey) {
  if (typeof cityOrKey === 'string') return cityByKey(cityOrKey);
  if (cityOrKey && typeof cityOrKey === 'object' && cityByKey(cityOrKey.key)) {
    // Prefer the canonical record so cx/cz/radius cannot drift.
    return { ...cityByKey(cityOrKey.key), ...cityOrKey, cx: cityByKey(cityOrKey.key).cx, cz: cityByKey(cityOrKey.key).cz, radius: cityByKey(cityOrKey.key).radius };
  }
  return null;
}

/**
 * The Umbrella site for one city (object or key). Deterministic for the
 * seeded building layout. `buildingsOverride` exists for tests/tools
 * that already generated the city's buildings.
 */
const siteCache = new Map();

export function umbrellaSiteForCity(cityOrKey, buildingsOverride) {
  const city = resolveCity(cityOrKey);
  if (!city) return null;
  // The site search scores thousands of candidates; the seeded layout
  // never changes, so cache per city (override calls bypass it).
  if (!buildingsOverride && siteCache.has(city.key)) return siteCache.get(city.key);
  const buildings = Array.isArray(buildingsOverride) ? buildingsOverride : makeCityBuildings(city);
  const mega = megastructureCollisionBoxes();
  const station = STATIONS.find((s) => s.city === city.key) || null;
  const W = D.buildingFootprintM;

  let best = null;
  for (let r = D.siteMinCentreDistM; r <= D.siteMaxCentreDistM; r += 5) {
    for (let deg = 0; deg < 360; deg += 3) {
      const a = (deg * Math.PI) / 180;
      const x = city.cx + Math.cos(a) * r;
      const z = city.cz + Math.sin(a) * r;
      // Hard exclusions: plaza (footprint edge clear of r=48),
      // megastructure boxes, station ring point to the east.
      if (r - W / 2 < PLAZA_RADIUS + 8) continue;
      if (mega.some((b) => overlapArea(x, z, W, W, b) > 0)) continue;
      const stationDist = station ? Math.hypot(x - station.x, z - station.z) : Infinity;
      if (stationDist < D.siteStationClearanceM) continue;
      let area = 0;
      let count = 0;
      for (const b of buildings) {
        const ov = overlapArea(x, z, W, W, b);
        if (ov > 0) { area += ov; count += 1; }
      }
      // Overlap dominates; mid-city pull and fewer neighbours break ties.
      const score = area + count * 18 + Math.abs(r - D.sitePreferredCentreDistM) * 0.35;
      if (!best || score < best.score - 1e-9) {
        best = { x, z, r, deg, angleRad: a, score, area, count, stationDist };
      }
    }
  }
  if (!best) return null;

  const suppressedBuildingIds = buildings
    .filter((b) => overlapArea(best.x, best.z, W, W, b) > 0)
    .map((b) => b.id);
  // Portal face looks at the city centre. World forward convention:
  // forward(yaw) = (-sin yaw, -cos yaw), so yaw = atan2(-dx, -dz).
  const dx = city.cx - best.x;
  const dz = city.cz - best.z;
  const dist = Math.hypot(dx, dz) || 1;
  const dirX = dx / dist;
  const dirZ = dz / dist;
  const facingYaw = Math.atan2(-dirX, -dirZ);
  const portal = {
    x: round2(best.x + dirX * (W / 2)),
    z: round2(best.z + dirZ * (W / 2)),
    y: 0,
    yaw: facingYaw,
    dirX: round2(dirX),
    dirZ: round2(dirZ),
  };
  const site = {
    id: `umbrella-${city.key}`,
    city: city.key,
    cityName: city.name,
    x: round2(best.x),
    z: round2(best.z),
    w: W,
    d: W,
    h: D.buildingHeightM,
    podiumH: D.buildingPodiumHeightM,
    roofY: D.buildingHeightM,
    centreDist: round2(best.r),
    angleDeg: best.deg,
    angleRad: best.angleRad,
    facingYaw,
    portal,
    // Zombies emerge from the spawn door on the portal face, stepping
    // out toward the centre; entry trigger volume is the portal point.
    spawnDoor: { ...portal },
    spawnPoint: {
      x: round2(best.x + dirX * (W / 2 + 2)),
      z: round2(best.z + dirZ * (W / 2 + 2)),
      y: 0,
      yaw: facingYaw,
    },
    triggerRadiusM: 6, // derived: walk this close to the portal to enter
    overlapArea: round2(best.area),
    suppressedBuildingIds,
    clearOf: {
      plazaEdgeDist: round2(best.r - W / 2 - PLAZA_RADIUS),
      stationDist: round2(best.stationDist),
      megastructureOverlap: 0,
      cityEdgeDist: round2(city.radius - (best.r + W / 2)),
    },
  };
  if (!buildingsOverride) siteCache.set(city.key, site);
  return site;
}

/** All three Umbrella sites, in CITIES order. */
export function umbrellaSites() {
  return CITIES.map((city) => umbrellaSiteForCity(city));
}

export function umbrellaSiteByCityKey(key) {
  return umbrellaSiteForCity(key);
}

// Top floor + desk + big red button (interior local frame, shared by
// lib/blade-runner/interiors.js layout and the runtime press check):
// the crown is y 84..90, so the top floor stands at y 84 and the
// executive desk sits against the far (-z local) wall from the door.
export const UMBRELLA_TOP_FLOOR_Y = 84;
export const UMBRELLA_DESK = Object.freeze({ x: 0, z: -8, y: UMBRELLA_TOP_FLOOR_Y });
export const UMBRELLA_BUTTON_PRESS_RADIUS_M = 3;
export function umbrellaInteriorId(cityKey) {
  return cityByKey(cityKey) ? `umbrella-${cityKey}` : null;
}
export function cityForUmbrellaInterior(buildingId) {
  if (typeof buildingId !== 'string' || !buildingId.startsWith('umbrella-')) return null;
  const key = buildingId.slice('umbrella-'.length);
  return cityByKey(key) ? key : null;
}

// ---------------------------------------------------------------------------
// Zombie types + stats (derived numbers, see DERIVED_NUMBERS).
// surfaceId = the graphics surface that wraps the type.
// ---------------------------------------------------------------------------
export const ZOMBIE_TYPES = Object.freeze({
  'slow-civilian': Object.freeze({ type: 'slow-civilian', name: 'Slow Civilian', fast: false, surfaceId: 'brz-zombie-slow-civilians', baseHealth: 60, speedMps: 1.1, damage: 8, points: 50, attackRangeM: 1.6, attackCooldownMs: 1200, radiusM: 0.45, scale: 1 }),
  'slow-staff': Object.freeze({ type: 'slow-staff', name: 'Umbrella Staff', fast: false, surfaceId: 'brz-zombie-slow-staff', baseHealth: 80, speedMps: 1.3, damage: 10, points: 75, attackRangeM: 1.6, attackCooldownMs: 1100, radiusM: 0.45, scale: 1 }),
  'slow-heavy': Object.freeze({ type: 'slow-heavy', name: 'Heavy', fast: false, surfaceId: 'brz-zombie-slow-heavy', baseHealth: 320, speedMps: 0.8, damage: 22, points: 200, attackRangeM: 2.1, attackCooldownMs: 1600, radiusM: 0.7, scale: 1.35 }),
  'fast-runner': Object.freeze({ type: 'fast-runner', name: 'Runner', fast: true, surfaceId: 'brz-zombie-fast-runners', baseHealth: 70, speedMps: 4.6, damage: 12, points: 100, attackRangeM: 1.7, attackCooldownMs: 800, radiusM: 0.45, scale: 1 }),
  'fast-alpha': Object.freeze({ type: 'fast-alpha', name: 'Alpha', fast: true, surfaceId: 'brz-zombie-fast-alpha', baseHealth: 650, speedMps: 5.4, damage: 30, points: 500, attackRangeM: 2.2, attackCooldownMs: 900, radiusM: 0.75, scale: 1.45 }),
});
export const ZOMBIE_TYPE_KEYS = Object.freeze(Object.keys(ZOMBIE_TYPES));

export function isFastRound(round) {
  const r = Math.floor(Number(round));
  return Number.isFinite(r) && r > 0 && r % 10 === 0;
}

function healthScaleForRound(round) {
  const r = Math.max(1, Math.floor(Number(round) || 1));
  if (isFastRound(r)) return 1 + (r / 10 - 1) * D.zombieHealthPerFastTier + (r - 10) * 0.02;
  return 1 + (r - 1) * D.zombieHealthPerRound;
}

/** Stats for one zombie type in one round (health/speed scale up). */
export function zombieStats(type, round = 1) {
  const base = ZOMBIE_TYPES[type] || ZOMBIE_TYPES['slow-civilian'];
  const r = Math.max(1, Math.floor(Number(round) || 1));
  const speedMult = Math.min(D.zombieSpeedCapMultiplier, 1 + (r - 1) * D.zombieSpeedPerRound);
  const health = Math.round(base.baseHealth * healthScaleForRound(r));
  return {
    ...base,
    round: r,
    health,
    maxHealth: health,
    speedMps: round2(base.speedMps * speedMult),
    // Points stay flat per type — the points horn is the multiplier.
    points: base.points,
  };
}

/** Points for a kill, after the killer's points-horn multiplier. */
export function pointsForKill(type, hornCounts) {
  const base = (ZOMBIE_TYPES[type] || ZOMBIE_TYPES['slow-civilian']).points;
  const mult = playerStats(hornCounts).pointsMultiplier;
  return Math.round(base * mult);
}

// ---------------------------------------------------------------------------
// Waves. Slow rounds: civilians + staff, heavies from round 3.
// Every 10th: runners + one alpha per fast tier. Queue order is a
// deterministic weighted interleave (no clump of heavies up front).
// ---------------------------------------------------------------------------
function interleaveQueue(counts) {
  const remaining = { ...counts };
  const total = Object.values(remaining).reduce((n, v) => n + v, 0);
  const queue = [];
  const emitted = Object.fromEntries(Object.keys(counts).map((k) => [k, 0]));
  for (let i = 0; i < total; i++) {
    let pick = null;
    let pickDeficit = -Infinity;
    for (const key of Object.keys(counts)) {
      if (remaining[key] <= 0) continue;
      // How far behind its fair share this type is.
      const deficit = (counts[key] / total) * (i + 1) - emitted[key];
      // Keep the opener gentle: no heavy/alpha in the first 3 spawns
      // unless nothing else remains.
      const openerPenalty = i < 3 && (key === 'slow-heavy' || key === 'fast-alpha') ? 10 : 0;
      if (deficit - openerPenalty > pickDeficit) { pickDeficit = deficit - openerPenalty; pick = key; }
    }
    queue.push(pick);
    remaining[pick] -= 1;
    emitted[pick] += 1;
  }
  return queue;
}

export function waveComposition(round) {
  const r = Math.max(1, Math.floor(Number(round) || 1));
  const fast = isFastRound(r);
  let counts;
  if (fast) {
    const tier = r / 10;
    const total = Math.min(D.fastWaveCap, D.fastWaveBase + (tier - 1) * D.fastWavePerTier);
    const alphas = Math.min(5, tier);
    counts = { 'fast-runner': total - alphas, 'fast-alpha': alphas };
  } else {
    const total = Math.min(D.slowWaveCap, D.slowWaveBase + (r - 1) * D.slowWavePerRound);
    const heavies = r < 3 ? 0 : Math.min(12, Math.floor((r - 1) * 0.7));
    const staff = Math.round(total * clamp(0.15 + r * 0.015, 0.15, 0.4));
    counts = {
      'slow-civilian': Math.max(0, total - staff - heavies),
      'slow-staff': staff,
      'slow-heavy': heavies,
    };
  }
  const queue = interleaveQueue(counts);
  // `total`/`maxAlive` are PER BUILDING (Merlin, Dec 22, 2026);
  // the *AllBuildings fields are the map-wide sums across every
  // city's Umbrella building.
  const buildingCount = CITIES.length;
  const maxAlivePerBuilding = fast ? D.maxAliveFast : D.maxAliveSlow;
  return {
    round: r,
    fast,
    perBuilding: true,
    buildingCount,
    total: queue.length,
    totalPerBuilding: queue.length,
    totalAllBuildings: queue.length * buildingCount,
    counts,
    countsAllBuildings: Object.fromEntries(
      Object.entries(counts).map(([k, v]) => [k, v * buildingCount])),
    queue,
    spawnIntervalMs: fast ? D.spawnIntervalFastMs : D.spawnIntervalSlowMs,
    maxAlive: maxAlivePerBuilding,
    maxAlivePerBuilding,
    maxAliveAllBuildings: maxAlivePerBuilding * buildingCount,
    healthScale: round2(healthScaleForRound(r)),
  };
}

// ---------------------------------------------------------------------------
// Horns — the upgrades. One horn type per stat; horns stack in the
// backpack (collectible kind, identical meta per type so backpack.js
// itemsStack merges them into one pile per horn).
// ---------------------------------------------------------------------------
export const HORNS = Object.freeze({
  damage: Object.freeze({ horn: 'damage', name: 'Horn of Damage', surfaceId: 'brz-horn-damage', backpackId: 'brz-horn-damage', blurb: '+15% damage per horn' }),
  shield: Object.freeze({ horn: 'shield', name: 'Horn of Shielding', surfaceId: 'brz-horn-shield', backpackId: 'brz-horn-shield', blurb: 'refills your universal shield on pickup' }),
  health: Object.freeze({ horn: 'health', name: 'Horn of Health', surfaceId: 'brz-horn-health', backpackId: 'brz-horn-health', blurb: 'heals 25 health on pickup' }),
  speed: Object.freeze({ horn: 'speed', name: 'Horn of Speed', surfaceId: 'brz-horn-speed', backpackId: 'brz-horn-speed', blurb: '+6% move speed per horn' }),
  points: Object.freeze({ horn: 'points', name: 'Horn of Points', surfaceId: 'brz-horn-points', backpackId: 'brz-horn-points', blurb: '+10% points per kill per horn' }),
  stamina: Object.freeze({ horn: 'stamina', name: 'Horn of Stamina', surfaceId: 'brz-horn-stamina', backpackId: 'brz-horn-stamina', blurb: 'refills your universal stamina on pickup' }),
});
export const HORN_KEYS = Object.freeze(Object.keys(HORNS));

// Weighted drop table (derived): damage/health common, points rarer.
export const HORN_DROP_TABLE = Object.freeze([
  Object.freeze({ horn: 'damage', weight: 24 }),
  Object.freeze({ horn: 'health', weight: 22 }),
  Object.freeze({ horn: 'shield', weight: 20 }),
  Object.freeze({ horn: 'speed', weight: 14 }),
  Object.freeze({ horn: 'stamina', weight: 12 }),
  Object.freeze({ horn: 'points', weight: 8 }),
]);

export function sanitizeHornCounts(raw) {
  const out = {};
  for (const key of HORN_KEYS) {
    const n = Math.floor(Number(raw && raw[key]));
    out[key] = Number.isFinite(n) && n > 0 ? Math.min(999, n) : 0;
  }
  return out;
}

/** Count horns from backpack item entries ({id, qty, meta}). */
export function hornCountsFromBackpackItems(items) {
  const counts = sanitizeHornCounts(null);
  if (!Array.isArray(items)) return counts;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const horn = HORN_KEYS.find((k) => HORNS[k].backpackId === item.id)
      || (item.meta && HORN_KEYS.includes(item.meta.horn) ? item.meta.horn : null);
    if (!horn) continue;
    const qty = Math.floor(Number(item.qty));
    counts[horn] += Number.isFinite(qty) && qty > 0 ? qty : 1;
  }
  return sanitizeHornCounts(counts);
}

/**
 * The backpack item input for one horn (lib/backpack/backpack.js shape:
 * {id, kind, name, qty, meta}). Meta is FIXED per horn type — no
 * timestamps/round — so addItem stacks repeat horns into one pile.
 * kind 'collectible' is in BACKPACK_ITEM_KINDS and stacks by id+meta.
 */
export function hornBackpackItem(horn, qty = 1) {
  const spec = HORNS[horn];
  if (!spec) return null;
  return {
    id: spec.backpackId,
    kind: 'collectible',
    name: spec.name,
    qty: Math.max(1, Math.floor(Number(qty) || 1)),
    meta: {
      source: 'blade-runner-zombies',
      horn: spec.horn,
      surfaceId: spec.surfaceId,
      iconSurfaceId: 'brz-horn-backpack-icons',
      blurb: spec.blurb,
    },
  };
}

/** Derived player stats from horn counts (object) or backpack
 * items. No health/shield/stamina maxes — those pools are
 * universal, never horn-derived locals. */
export function playerStats(hornsOrItems) {
  const counts = Array.isArray(hornsOrItems)
    ? hornCountsFromBackpackItems(hornsOrItems)
    : sanitizeHornCounts(hornsOrItems);
  return {
    hornCounts: counts,
    damageMultiplier: round2(1 + counts.damage * D.hornDamagePerHorn),
    speedMultiplier: round2(Math.min(D.hornSpeedCapMultiplier, 1 + counts.speed * D.hornSpeedPerHorn)),
    speedMps: round2(D.playerBaseSpeedMps * Math.min(D.hornSpeedCapMultiplier, 1 + counts.speed * D.hornSpeedPerHorn)),
    pointsMultiplier: round2(1 + counts.points * D.hornPointsPerHorn),
  };
}

/** Damage one hit deals: weapon damage (or base) x damage horns. */
export function playerHitDamage(hornCounts, weaponDamage) {
  const base = Number.isFinite(Number(weaponDamage)) && Number(weaponDamage) > 0
    ? Number(weaponDamage) : D.playerBaseDamage;
  return Math.round(base * playerStats(hornCounts).damageMultiplier);
}

/**
 * Roll a horn drop with an injected rng() in [0,1). Returns a horn key
 * or null. Two draws: chance gate, then weighted table.
 */
export function rollHornDrop(rng, zombieType) {
  const rand = typeof rng === 'function' ? rng : Math.random;
  const chance = D.hornDropChance[zombieType] ?? 0.08;
  if (rand() >= chance) return null;
  const totalWeight = HORN_DROP_TABLE.reduce((n, e) => n + e.weight, 0);
  let roll = rand() * totalWeight;
  for (const entry of HORN_DROP_TABLE) {
    roll -= entry.weight;
    if (roll < 0) return entry.horn;
  }
  return HORN_DROP_TABLE[HORN_DROP_TABLE.length - 1].horn;
}

/**
 * Deterministic drop for a specific kill — every multiplayer client
 * rolling the same (seed, round, killIndex, type) gets the same horn.
 */
export function hornDropForKill({ seed = '', round = 1, killIndex = 0, zombieType = 'slow-civilian' } = {}) {
  const rng = mulberry32(hashSeed(`${seed}-HORN-${round}-${killIndex}-${zombieType}`));
  return rollHornDrop(rng, zombieType);
}

// ---------------------------------------------------------------------------
// Multiplayer trigger. Pressing the top-floor button starts zombies
// in that building for everyone; pressing another city's button adds
// that building to the same mode. No new server table: the trigger
// rides the existing presence row's `vehicle` string (lib/presence.js
// passes it through verbatim), encoded compactly as
//   <baseVehicle>|brz2.<buildingMask>.<atSec36>.<triggerId>.<deaths>
// e.g. "walker|brz2.3.m3k9x2.ab12cd34ef.2" — well inside 64 chars.
// buildingMask bit i = CITIES[i]'s Umbrella triggered; deaths is the
// SENDER's own death count this mode (each client broadcasts its own,
// so every client can tell when the whole roster has died 5x each).
// brz1 (single city, no deaths) still decodes. Peers merge (earliest
// live trigger is the mode; building masks union) and derive the same
// shared spawn seed, so every client spawns the same waves.
// ---------------------------------------------------------------------------
const CITY_CODES = Object.freeze({ 'teal-city': 't', 'gold-city': 'g', 'orange-city': 'o' });
const CITY_BY_CODE = Object.freeze({ t: 'teal-city', g: 'gold-city', o: 'orange-city' });
const TRIGGER_ID_RE = /^[a-z0-9]{6,16}$/;

export function sanitizeTriggerCities(raw, fallbackCity) {
  const list = Array.isArray(raw) ? raw : [];
  const out = CITIES.map((c) => c.key).filter((k) => list.includes(k));
  if (!out.length && cityByKey(fallbackCity)) out.push(fallbackCity);
  return out;
}
export function triggerBuildingMask(cities) {
  return sanitizeTriggerCities(cities).reduce(
    (mask, k) => mask | (1 << CITIES.findIndex((c) => c.key === k)), 0);
}
export function citiesForBuildingMask(mask) {
  const m = Math.floor(Number(mask));
  if (!Number.isFinite(m) || m < 1 || m > 7) return [];
  return CITIES.filter((c, i) => m & (1 << i)).map((c) => c.key);
}

export function makeTrigger({ cityKey, city, cities, triggeredBy = '', atMs, nonce = '', deaths = 0 } = {}) {
  const key = cityKey || city;
  if (!cityByKey(key)) return null;
  const at = Math.floor(Number(atMs));
  if (!Number.isFinite(at) || at <= 0) return null;
  const by = String(triggeredBy || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  const id = hashSeed(`${key}-${by}-${at}-${nonce}`).toString(36).padStart(6, '0').slice(0, 12);
  return {
    v: 2, id, city: key, cities: sanitizeTriggerCities(cities, key),
    atMs: at, by, deaths: Math.max(0, Math.min(99, Math.floor(Number(deaths) || 0))),
  };
}

export function sanitizeTrigger(raw, nowMs) {
  if (!raw || typeof raw !== 'object') return null;
  if (!cityByKey(raw.city)) return null;
  if (typeof raw.id !== 'string' || !TRIGGER_ID_RE.test(raw.id)) return null;
  const atMs = Math.floor(Number(raw.atMs));
  if (!Number.isFinite(atMs) || atMs <= 0) return null;
  if (Number.isFinite(Number(nowMs))) {
    const now = Number(nowMs);
    if (atMs > now + D.triggerFutureSkewMs) return null;
    if (now - atMs > D.triggerTtlMs) return null;
  }
  const by = typeof raw.by === 'string' ? raw.by.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) : '';
  const deaths = Math.max(0, Math.min(99, Math.floor(Number(raw.deaths) || 0)));
  return {
    v: 2, id: raw.id, city: raw.city,
    cities: sanitizeTriggerCities(raw.cities, raw.city), atMs, by, deaths,
  };
}

export function isTriggerActive(trigger, nowMs) {
  return sanitizeTrigger(trigger, nowMs) !== null;
}

/**
 * Merge two trigger records: the earliest live trigger wins (the first
 * person through the door started it for everyone); ties break on id
 * so every client converges on the same record. Expired records lose.
 */
export function mergeTrigger(current, incoming, nowMs) {
  const a = sanitizeTrigger(current, nowMs);
  const b = sanitizeTrigger(incoming, nowMs);
  if (!a) return b;
  if (!b) return a;
  // Earliest live press is the mode; a later press in another city
  // ADDS its building to the same mode (masks union), it does not
  // start a rival mode.
  const winner = a.atMs !== b.atMs
    ? (a.atMs < b.atMs ? a : b)
    : (a.id <= b.id ? a : b);
  return {
    ...winner,
    cities: sanitizeTriggerCities([...a.cities, ...b.cities], winner.city),
    deaths: a.id === b.id ? Math.max(a.deaths, b.deaths) : winner.deaths,
  };
}

export function mergeTriggers(triggers, nowMs) {
  let winner = null;
  for (const t of Array.isArray(triggers) ? triggers : []) {
    winner = mergeTrigger(winner, t, nowMs);
  }
  return winner;
}

/** Deterministic seed every client derives from the same trigger. */
export function sharedSpawnSeed(trigger) {
  const t = sanitizeTrigger(trigger);
  if (!t) return null;
  return `BRZ-${t.city}-${t.id}-${Math.floor(t.atMs / 1000).toString(36)}`;
}

export function encodeTriggerVehicle(trigger, baseVehicle = 'walker', deaths) {
  const t = sanitizeTrigger(trigger);
  const base = String(baseVehicle || 'walker').split('|')[0].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'walker';
  if (!t) return base;
  const ownDeaths = Math.max(0, Math.min(99, Math.floor(Number(
    deaths != null ? deaths : t.deaths) || 0)));
  const encoded = `${base}|brz2.${triggerBuildingMask(t.cities)}.${Math.floor(t.atMs / 1000).toString(36)}.${t.id}.${ownDeaths}`;
  return encoded.length <= D.vehicleStringMaxLength ? encoded : base;
}

export function decodeTriggerVehicle(vehicle, nowMs) {
  if (typeof vehicle !== 'string' || vehicle.length > D.vehicleStringMaxLength) {
    return { vehicle: typeof vehicle === 'string' ? vehicle.slice(0, 24) : 'walker', trigger: null };
  }
  const [base, payload] = vehicle.split('|');
  const cleanBase = (base || 'walker').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'walker';
  if (!payload) return { vehicle: cleanBase, trigger: null };
  const parts = payload.split('.');
  if (parts[0] === 'brz2') {
    const cities = citiesForBuildingMask(parts[1]);
    if (parts.length !== 5 || !cities.length || !TRIGGER_ID_RE.test(parts[3])) {
      return { vehicle: cleanBase, trigger: null };
    }
    const atSec = parseInt(parts[2], 36);
    if (!Number.isFinite(atSec) || atSec <= 0) return { vehicle: cleanBase, trigger: null };
    const trigger = sanitizeTrigger(
      { v: 2, id: parts[3], city: cities[0], cities, atMs: atSec * 1000, by: '', deaths: parts[4] },
      nowMs,
    );
    return { vehicle: cleanBase, trigger };
  }
  if (parts.length !== 4 || parts[0] !== 'brz1' || !CITY_BY_CODE[parts[1]] || !TRIGGER_ID_RE.test(parts[3])) {
    return { vehicle: cleanBase, trigger: null };
  }
  const atSec = parseInt(parts[2], 36);
  if (!Number.isFinite(atSec) || atSec <= 0) return { vehicle: cleanBase, trigger: null };
  const trigger = sanitizeTrigger(
    { v: 1, id: parts[3], city: CITY_BY_CODE[parts[1]], atMs: atSec * 1000, by: '' },
    nowMs,
  );
  return { vehicle: cleanBase, trigger };
}

/** Winning trigger from presence rows/peers carrying a vehicle string. */
export function triggerFromPresenceRows(rows, nowMs) {
  const found = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const vehicle = row && typeof row === 'object' ? row.vehicle : row;
    const { trigger } = decodeTriggerVehicle(vehicle, nowMs);
    if (trigger) found.push(trigger);
  }
  return mergeTriggers(found, nowMs);
}

// ---------------------------------------------------------------------------
// Session — one zombies run (single or multi). Pure reducer helpers:
// every function returns a NEW session object; inputs are not mutated.
// Time is always passed in (nowMs) so tests and clients agree.
// ---------------------------------------------------------------------------

function makePlayer(playerId, hornCounts, isLocal) {
  const stats = playerStats(hornCounts);
  const player = {
    id: String(playerId),
    hornCounts: stats.hornCounts,
    points: 0,
    diamonds: 0,
    kills: 0,
    deaths: 0,
    downed: false,
  };
  if (!isLocal) {
    // PEER MIRROR ONLY: a remote player's health/shield/stamina
    // as this client last heard them (their own client owns
    // their universal pool). The LOCAL player carries no pool
    // fields at all — theirs is the universal vitals pool.
    player.health = 100;
    player.maxHealth = 100;
    player.shield = 0;
    player.maxShield = 0;
    player.stamina = 100;
    player.maxStamina = 100;
  }
  return player;
}

function isLocalPlayer(session, playerId) {
  return String(playerId) === String(session.localPlayerId);
}

function cloneSession(session) {
  return {
    ...session,
    activeCities: (session.activeCities || [session.city]).slice(),
    roster: (session.roster || Object.keys(session.players || {})).slice(),
    escapePendingCities: (session.escapePendingCities || []).slice(),
    spawnQueue: session.spawnQueue.slice(),
    buildings: (session.buildings || []).map((b) => ({ ...b, queue: b.queue.slice() })),
    zombies: session.zombies.map((z) => ({ ...z })),
    drops: session.drops.map((d) => ({ ...d })),
    players: Object.fromEntries(Object.entries(session.players).map(([k, p]) => [k, { ...p, hornCounts: { ...p.hornCounts } }])),
  };
}

function syncAggregateQueue(session) {
  // Aggregate mirror for HUD/legacy readers; the per-building
  // queues in session.buildings are the law.
  session.spawnQueue = session.buildings.flatMap((b) => b.queue);
  const due = session.buildings.filter((b) => b.queue.length).map((b) => b.nextSpawnAtMs);
  session.nextSpawnAtMs = due.length ? Math.min(...due) : session.waveStartedAtMs;
}

function startWave(session, round, nowMs) {
  const wave = waveComposition(round);
  session.round = round;
  session.fastRound = wave.fast;
  session.phase = 'active';
  // PER BUILDING: each TRIGGERED Umbrella building gets its own
  // full copy of the wave — own queue, own spawn clock, own
  // alive cap (Merlin, Dec 22, 2026). Untriggered buildings pour
  // nothing until somebody presses their top-floor button.
  const active = sanitizeTriggerCities(session.activeCities, session.city);
  session.activeCities = active;
  session.buildings = umbrellaSites()
    .filter((site) => active.includes(site.city))
    .map((site) => ({
    city: site.city,
    siteId: site.id,
    queue: wave.queue.slice(),
    nextSpawnAtMs: nowMs, // first zombie emerges immediately
    spawnedThisWave: 0,
    killedThisWave: 0,
  }));
  session.buildingCount = session.buildings.length;
  session.waveTotalPerBuilding = wave.totalPerBuilding;
  session.waveTotal = wave.totalPerBuilding * session.buildings.length;
  session.maxAlivePerBuilding = wave.maxAlivePerBuilding;
  session.maxAliveAllBuildings = wave.maxAlivePerBuilding * session.buildings.length;
  session.spawnedThisWave = 0;
  session.killedThisWave = 0;
  session.waveStartedAtMs = nowMs;
  session.intermissionEndsAtMs = null;
  syncAggregateQueue(session);
  return session;
}

/**
 * Create a session from a trigger (multiplayer) or a bare city (single).
 * opts: { trigger?, cityKey?, mode?, playerIds?, hornsByPlayer?,
 *         localPlayerId?, startedAtMs } — seed defaults to the
 * trigger's shared seed. localPlayerId (default: first player)
 * is whose damage/heals/refills hit the universal vitals pool;
 * everyone else is a peer mirror.
 */
export function createSession(opts = {}) {
  const trigger = sanitizeTrigger(opts.trigger);
  const cityKey = trigger ? trigger.city : (opts.cityKey || opts.city || 'teal-city');
  const activeCities = sanitizeTriggerCities(
    opts.activeCities || (trigger && trigger.cities), cityKey);
  // Escape-first: the presser's building holds its horde until the
  // presser is out (escapeBuilding). Peers joining over presence do
  // not hold it — they were never inside.
  const escapeCity = opts.escapeCity && activeCities.includes(opts.escapeCity)
    ? opts.escapeCity : null;
  const site = umbrellaSiteForCity(cityKey);
  if (!site) return null;
  const startedAtMs = Number.isFinite(Number(opts.startedAtMs)) ? Number(opts.startedAtMs) : (trigger ? trigger.atMs : 0);
  const seed = typeof opts.seed === 'string' && opts.seed
    ? opts.seed
    : (trigger ? sharedSpawnSeed(trigger) : `BRZ-SOLO-${cityKey}-${startedAtMs}`);
  const playerIds = Array.isArray(opts.playerIds) && opts.playerIds.length ? opts.playerIds : ['player-1'];
  const localPlayerId = String(opts.localPlayerId != null ? opts.localPlayerId : playerIds[0]);
  const players = {};
  for (const pid of playerIds) {
    players[String(pid)] = makePlayer(pid, opts.hornsByPlayer && opts.hornsByPlayer[pid], String(pid) === localPlayerId);
  }
  const session = {
    v: 1,
    id: `brz-session-${hashSeed(seed).toString(36)}`,
    mode: opts.mode === 'multi' || trigger ? 'multi' : 'single',
    localPlayerId,
    city: cityKey,
    activeCities,
    // Roster frozen at click / mode start: the users whose 5 deaths
    // each end the mode. Late joiners play, but are not roster.
    roster: playerIds.map(String),
    escapePendingCities: escapeCity ? [escapeCity] : [],
    endedReason: null,
    siteId: site.id,
    seed,
    triggerId: trigger ? trigger.id : null,
    startedAtMs,
    round: 1,
    fastRound: false,
    phase: 'active',
    spawnQueue: [],
    buildings: [],
    buildingCount: activeCities.length,
    waveTotalPerBuilding: 0,
    maxAlivePerBuilding: 0,
    maxAliveAllBuildings: 0,
    zombies: [],
    drops: [],
    players,
    totalKills: 0,
    totalPoints: 0,
    spawnCounter: 0,
    waveTotal: 0,
    spawnedThisWave: 0,
    killedThisWave: 0,
    waveStartedAtMs: startedAtMs,
    nextSpawnAtMs: startedAtMs,
    intermissionEndsAtMs: null,
    endedAtMs: null,
  };
  return startWave(session, 1, startedAtMs);
}

/** Deterministic emergence point at the spawn door (shared by clients). */
export function spawnPointFor(sessionOrSeed, spawnIndex, cityKeyOverride) {
  const seed = typeof sessionOrSeed === 'string' ? sessionOrSeed : sessionOrSeed && sessionOrSeed.seed;
  const cityKey = cityKeyOverride
    || (sessionOrSeed && typeof sessionOrSeed === 'object' ? sessionOrSeed.city : null);
  const site = cityKey ? umbrellaSiteForCity(cityKey) : null;
  const rng = mulberry32(hashSeed(`${seed}-SPAWN-${cityKey || 'any'}-${spawnIndex}`));
  const lateral = (rng() - 0.5) * 8; // spread across the door face
  const out = rng() * 3;
  if (!site) return { x: lateral, y: 0, z: out, yaw: 0 };
  const { dirX, dirZ } = site.portal;
  // Perpendicular to the facing direction, for the lateral spread.
  const px = -dirZ;
  const pz = dirX;
  return {
    x: round2(site.spawnPoint.x + px * lateral + dirX * out),
    y: 0,
    z: round2(site.spawnPoint.z + pz * lateral + dirZ * out),
    yaw: site.facingYaw,
  };
}

/**
 * Spawn every zombie due at nowMs (interval + max-alive capped).
 * Returns { session, spawned } — spawned may be empty.
 */
export function spawnDue(session, nowMs) {
  const next = cloneSession(session);
  const spawned = [];
  if (next.phase !== 'active') return { session: next, spawned };
  const wave = waveComposition(next.round);
  // Legacy sessions (pre per-building) get their buildings seeded
  // from the aggregate queue's wave so nothing strands.
  if (!next.buildings.length) startWave(next, next.round, next.waveStartedAtMs || nowMs);
  for (const building of next.buildings) {
    // Escape-first: a just-pressed building holds its horde until
    // the presser has escaped it (escapeBuilding releases it).
    if ((next.escapePendingCities || []).includes(building.city)) continue;
    // Each building: own interval clock, own alive cap. One
    // building hitting its cap never starves or feeds another.
    while (
      building.queue.length > 0
      && next.zombies.filter((z) => z.city === building.city).length < wave.maxAlivePerBuilding
      && nowMs >= building.nextSpawnAtMs
    ) {
      const type = building.queue.shift();
      const stats = zombieStats(type, next.round);
      const index = next.spawnCounter;
      const at = spawnPointFor(next, building.spawnedThisWave, building.city);
      const zombie = {
        id: `${next.seed}-${building.city}-r${next.round}-${index}`,
        type,
        surfaceId: stats.surfaceId,
        round: next.round,
        city: building.city,
        siteId: building.siteId,
        buildingId: building.siteId,
        health: stats.health,
        maxHealth: stats.maxHealth,
        speedMps: stats.speedMps,
        damage: stats.damage,
        points: stats.points,
        x: at.x,
        y: at.y,
        z: at.z,
        yaw: at.yaw,
        spawnedAtMs: nowMs,
        spawnIndex: index,
      };
      next.zombies.push(zombie);
      spawned.push(zombie);
      next.spawnCounter += 1;
      next.spawnedThisWave += 1;
      building.spawnedThisWave += 1;
      building.nextSpawnAtMs = nowMs + wave.spawnIntervalMs;
    }
  }
  syncAggregateQueue(next);
  return { session: next, spawned };
}

/** Per-building wave state: alive / queued / remaining per city. */
export function buildingWaveState(session) {
  const wave = waveComposition(session.round || 1);
  return (session.buildings || []).map((b) => {
    const alive = session.zombies.filter((z) => z.city === b.city).length;
    return {
      city: b.city,
      siteId: b.siteId,
      escapePending: (session.escapePendingCities || []).includes(b.city),
      alive,
      queued: b.queue.length,
      remaining: alive + b.queue.length,
      spawnedThisWave: b.spawnedThisWave,
      killedThisWave: b.killedThisWave,
      totalPerBuilding: wave.totalPerBuilding,
      maxAlivePerBuilding: wave.maxAlivePerBuilding,
    };
  });
}

/** Add a city's building to a running mode (its button was pressed).
 * It pours the CURRENT round's full per-building wave. No-op if the
 * building is already in, or the mode has ended (pending a fresh
 * press, which starts a new mode). */
export function addBuildingToSession(session, cityKey, nowMs, { requireEscape = false } = {}) {
  const next = cloneSession(session);
  if (next.phase === 'ended' || !cityByKey(cityKey)) return { session: next, added: false };
  if (next.activeCities.includes(cityKey)) {
    if (requireEscape && !next.escapePendingCities.includes(cityKey)) {
      // Re-press of a live building: nothing new pours.
    }
    return { session: next, added: false };
  }
  const wave = waveComposition(next.round);
  const site = umbrellaSiteForCity(cityKey);
  next.activeCities = sanitizeTriggerCities([...next.activeCities, cityKey], next.city);
  next.buildings.push({
    city: cityKey,
    siteId: site.id,
    queue: wave.queue.slice(),
    nextSpawnAtMs: nowMs,
    spawnedThisWave: 0,
    killedThisWave: 0,
  });
  // Keep buildings in CITIES order for HUD/seed stability.
  next.buildings.sort((a, b) => CITIES.findIndex((c) => c.key === a.city)
    - CITIES.findIndex((c) => c.key === b.city));
  if (requireEscape) next.escapePendingCities.push(cityKey);
  next.buildingCount = next.buildings.length;
  next.waveTotal += wave.totalPerBuilding;
  next.maxAliveAllBuildings += wave.maxAlivePerBuilding;
  syncAggregateQueue(next);
  return { session: next, added: true };
}

/** The presser escaped: release that building's held horde. */
export function escapeBuilding(session, cityKey, nowMs) {
  const next = cloneSession(session);
  if (!next.escapePendingCities.includes(cityKey)) return { session: next, escaped: false };
  next.escapePendingCities = next.escapePendingCities.filter((c) => c !== cityKey);
  const building = next.buildings.find((b) => b.city === cityKey);
  if (building) building.nextSpawnAtMs = Math.min(building.nextSpawnAtMs, nowMs);
  syncAggregateQueue(next);
  return { session: next, escaped: true };
}

/** Death state of the frozen roster (5 deaths each ends the mode). */
export function rosterDeathState(session) {
  const roster = (session.roster && session.roster.length)
    ? session.roster : Object.keys(session.players || {});
  const deaths = {};
  for (const id of roster) {
    const p = session.players && session.players[id];
    deaths[id] = p ? (p.deaths || 0) : 0;
  }
  return {
    roster: roster.slice(),
    deaths,
    deathsToEnd: D.deathsToEndMode,
    allDead5: roster.length > 0
      && roster.every((id) => deaths[id] >= D.deathsToEndMode),
  };
}

function endIfRosterWiped(next, nowMs) {
  if (next.phase !== 'ended' && rosterDeathState(next).allDead5) {
    next.phase = 'ended';
    next.endedAtMs = nowMs;
    next.endedReason = 'all-active-users-died-5-times';
    return true;
  }
  return false;
}

/** Record a roster player's death count (presence peer broadcast:
 * absolute count, monotonic). Ends the mode at 5 each. */
export function recordPlayerDeaths(session, playerId, deaths, nowMs = 0) {
  const next = cloneSession(session);
  const id = String(playerId);
  if (!next.players[id]) {
    // A roster peer this client has no mirror for yet: add the mirror
    // so their deaths count toward the end condition.
    if (!next.roster.includes(id)) return { session: next, recorded: false, modeEnded: false };
    next.players[id] = makePlayer(id, null, id === next.localPlayerId);
  }
  const n = Math.max(0, Math.min(99, Math.floor(Number(deaths) || 0)));
  next.players[id].deaths = Math.max(next.players[id].deaths || 0, n);
  const modeEnded = endIfRosterWiped(next, nowMs);
  return { session: next, recorded: true, modeEnded };
}

export function remainingInWave(session) {
  const queued = session.buildings && session.buildings.length
    ? session.buildings.reduce((n, b) => n + b.queue.length, 0)
    : session.spawnQueue.length;
  return queued + session.zombies.length;
}

export function isWaveCleared(session) {
  return session.phase === 'active' && remainingInWave(session) === 0 && session.spawnedThisWave > 0;
}

/** Move a cleared wave into intermission (or straight to next wave). */
export function advanceWaveIfCleared(session, nowMs, { immediate = false } = {}) {
  const next = cloneSession(session);
  if (!isWaveCleared(next)) return { session: next, advanced: false };
  if (immediate) {
    startWave(next, next.round + 1, nowMs);
  } else {
    next.phase = 'intermission';
    next.intermissionEndsAtMs = nowMs + D.intermissionMs;
  }
  return { session: next, advanced: true };
}

/** Force the next wave now (cleared or not — caller's call). */
export function nextWave(session, nowMs) {
  const next = cloneSession(session);
  if (next.phase === 'ended') return next;
  return startWave(next, next.round + 1, nowMs);
}

/**
 * One logic tick: intermission rollover, cleared-wave detection,
 * due spawns. Returns { session, spawned, events }.
 */
export function stepSession(session, nowMs) {
  let current = cloneSession(session);
  const events = [];
  if (current.phase === 'intermission' && nowMs >= current.intermissionEndsAtMs) {
    startWave(current, current.round + 1, nowMs);
    events.push({ kind: 'wave-started', round: current.round, fast: current.fastRound });
  }
  if (isWaveCleared(current)) {
    const adv = advanceWaveIfCleared(current, nowMs);
    current = adv.session;
    events.push({ kind: 'wave-cleared', round: current.round });
  }
  const { session: afterSpawn, spawned } = spawnDue(current, nowMs);
  return { session: afterSpawn, spawned, events };
}

/**
 * Damage one zombie. On kill: points to the killer (points-horn
 * multiplier applied), deterministic horn drop rolled, drop record
 * left in session.drops for collectDrop. Points are per KILL only —
 * hits that do not kill award nothing.
 */
export function damageZombie(session, zombieId, amount, { playerId, nowMs = 0 } = {}) {
  const next = cloneSession(session);
  const idx = next.zombies.findIndex((z) => z.id === zombieId);
  const dmg = Math.max(0, Number(amount) || 0);
  if (idx < 0 || dmg <= 0 || next.phase === 'ended') {
    return { session: next, killed: false, pointsAwarded: 0, drop: null, zombie: idx >= 0 ? next.zombies[idx] : null };
  }
  const zombie = next.zombies[idx];
  zombie.health -= dmg;
  if (zombie.health > 0) {
    return { session: next, killed: false, pointsAwarded: 0, drop: null, zombie };
  }
  next.zombies.splice(idx, 1);
  const killIndex = next.totalKills;
  next.totalKills += 1;
  next.killedThisWave += 1;
  const home = (next.buildings || []).find((b) => b.city === zombie.city);
  if (home) home.killedThisWave += 1;
  const killer = playerId && next.players[String(playerId)] ? next.players[String(playerId)] : null;
  const pointsAwarded = pointsForKill(zombie.type, killer ? killer.hornCounts : null);
  next.totalPoints += pointsAwarded;
  if (killer) { killer.points += pointsAwarded; killer.kills += 1; }
  let drop = null;
  const horn = hornDropForKill({ seed: next.seed, round: next.round, killIndex, zombieType: zombie.type });
  if (horn) {
    drop = {
      id: `${next.seed}-drop-${killIndex}`,
      horn,
      surfaceId: HORNS[horn].surfaceId,
      x: zombie.x,
      y: zombie.y,
      z: zombie.z,
      droppedAtMs: nowMs,
      fromZombieType: zombie.type,
      backpackItem: hornBackpackItem(horn),
    };
    next.drops.push(drop);
  }
  return { session: next, killed: true, pointsAwarded, drop, zombie: { ...zombie, health: 0 } };
}

/** Collect a horn drop: applies its effect and returns the backpack item to persist. */
export const DIAMOND_POINTS = 25; // derived, Merlin to ratify: collecting a diamond (horn drop) spruces points
export function collectDrop(session, dropId, playerId) {
  const next = cloneSession(session);
  const idx = next.drops.findIndex((d) => d.id === dropId);
  const player = playerId && next.players[String(playerId)] ? next.players[String(playerId)] : null;
  if (idx < 0 || !player || player.downed) {
    return { session: next, collected: false, backpackItem: null, player };
  }
  const [drop] = next.drops.splice(idx, 1);
  player.hornCounts = sanitizeHornCounts({ ...player.hornCounts, [drop.horn]: player.hornCounts[drop.horn] + 1 });
  player.points = (player.points || 0) + DIAMOND_POINTS;
  player.diamonds = (player.diamonds || 0) + 1;
  next.totalPoints = (next.totalPoints || 0) + DIAMOND_POINTS;
  if (isLocalPlayer(next, playerId)) {
    // Health/shield/stamina horns refill the UNIVERSAL pools —
    // they raise no local max (Dec 21 2026).
    if (drop.horn === 'health') vitalsHeal(D.hornHealthPerHorn);
    if (drop.horn === 'shield') vitalsRefillShield();
    if (drop.horn === 'stamina') vitalsRefillStamina();
  } else {
    // Peer mirror only: top the mirrored fields; the peer's own
    // client refills their universal pool.
    if (drop.horn === 'health') player.health = Math.min(player.maxHealth, player.health + D.hornHealthPerHorn);
    if (drop.horn === 'shield') player.shield = player.maxShield;
    if (drop.horn === 'stamina') player.stamina = player.maxStamina;
  }
  return { session: next, collected: true, pointsAwarded: DIAMOND_POINTS, backpackItem: hornBackpackItem(drop.horn), player };
}

/**
 * Damage a player: shield absorbs first, then health. The LOCAL
 * player takes it on the universal vitals pool; a peer takes it
 * on their mirror fields. Death counts 1 toward the roster's
 * 5-deaths-each end condition and the player respawns (the
 * universal pool respawns itself; a peer mirror refills) — unless
 * that death completes 5 each for every roster user, which ends
 * the mode pending another button press.
 */
export function damagePlayer(session, playerId, amount, { nowMs = 0 } = {}) {
  const next = cloneSession(session);
  const player = playerId && next.players[String(playerId)] ? next.players[String(playerId)] : null;
  const dmg = Math.max(0, Number(amount) || 0);
  if (!player || player.downed || dmg <= 0 || next.phase === 'ended') {
    return {
      session: next, player, shieldAbsorbed: 0, healthLost: 0,
      downed: !!(player && player.downed), died: false,
      deaths: player ? (player.deaths || 0) : 0, modeEnded: false,
    };
  }
  let shieldAbsorbed;
  let healthLost;
  if (isLocalPlayer(next, playerId)) {
    const res = vitalsDamage(dmg);
    shieldAbsorbed = res.absorbed;
    healthLost = res.hpDamage;
    if (res.dead) player.downed = true;
  } else {
    shieldAbsorbed = Math.min(player.shield, dmg);
    player.shield -= shieldAbsorbed;
    healthLost = Math.min(player.health, dmg - shieldAbsorbed);
    player.health -= healthLost;
    if (player.health <= 0) {
      player.health = 0;
      player.downed = true;
    }
  }
  const died = !!player.downed;
  let modeEnded = false;
  if (died) {
    player.deaths = (player.deaths || 0) + 1;
    modeEnded = endIfRosterWiped(next, nowMs);
    if (!modeEnded) {
      // Respawn and keep fighting: downed clears, peer mirror refills.
      player.downed = false;
      if (!isLocalPlayer(next, playerId)) {
        player.health = player.maxHealth;
        player.shield = player.maxShield;
        player.stamina = player.maxStamina;
      }
    }
  }
  return {
    session: next, player, shieldAbsorbed, healthLost,
    downed: player.downed, died, deaths: player.deaths || 0, modeEnded,
  };
}

/** Heal a player: local = universal pool, peer = mirror field. */
export function healPlayer(session, playerId, amount) {
  const next = cloneSession(session);
  const player = playerId && next.players[String(playerId)] ? next.players[String(playerId)] : null;
  if (!player || player.downed) return { session: next, player };
  const amt = Math.max(0, Number(amount) || 0);
  if (isLocalPlayer(next, playerId)) vitalsHeal(amt);
  else player.health = clamp(player.health + amt, 0, player.maxHealth);
  return { session: next, player };
}
