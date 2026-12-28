/*
 * MIDDLE-EARTH — THE HUNT: orc war-bands, combat, loot.
 *
 * Merlin's campaign spine: "objective is hunt orcs". Every pod
 * carries seeded orc war-bands (data.js def.orcs). This module is
 * split the house way — a PURE core (band generation, the orc AI
 * state machine, blade/bow resolution, loot rolls) that node tests
 * exercise directly, and a thin scene layer (procedural orc figure
 * with a GLB slot) that renders what the core decides.
 *
 * THE ORC MODELS: two rigged foundry files land later —
 * 'orc warrior' and 'orc captain' (the staged 'fantasy orc' file,
 * tentatively the captain/brute). ORC_MODELS below is the single
 * registry; until a file arrives the procedural brute IS the orc,
 * and when it does the GLB swaps over it with no code change.
 * Combat never waits on a model: an orc is its state, not its mesh.
 *
 * Combat idiom (house): tap/click with a blade in hand = a swing
 * (arc check, ~2.2 m); tap at range with a bow = a shot down the
 * CHEVRON the backpack law assigns bows (RETICLE_BY_CLASS.bow —
 * imported, never forked; campaign.js/page.jsx read it from the
 * same source).
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

import { ORC_WINDUP_S, ORC_ARM_REST, orcLimbAngles } from './figure-motion.js';
import { ORC_SHARD_ITEM_ID, ORC_SHARD_ITEM_NAME, shardDropFor } from '../../lib/nether-realm/medusa.js';
import { recordSoulArrival } from '../../lib/land-of-the-dead/souls.js';
import { vitalsNow, vitalsDamage, vitalsRespawn } from '../../lib/vitals/bridge.js';

/* ---------------- numbers (the hunt's tuning) ---------------- */

/* No PLAYER_MAX_HP: the player's health is the UNIVERSAL vitals
 * pool (Merlin, Dec 21 2026 — "delete any localized hp and
 * such... this becomes our universal system"). Orc/boss HP
 * below is enemy HP and stays. */
export const BLADE = { dmg: 34, range: 2.2, arcCos: Math.cos(1.22), cooldown: 0.45 }; // ±70°
export const BOW = { dmg: 26, range: 30, arcCos: Math.cos(0.21), cooldown: 0.8 }; // ±12°

/* Crossbow orcs (Merlin, Nov 30: "some of the orcs should have
 * crossbows"). ~1 in 3 warriors fight at RANGE instead of closing
 * to melee: they hold a band of distance, plant, aim with a
 * visible telegraph, and shoot a dodgeable bolt. Captains stay
 * melee. All numbers PROVISIONAL — Merlin's call; they live here
 * and in app/middle-earth/tests/combat.test.mjs, nowhere else. */
export const CROSSBOW = {
  share: 1 / 3,          // share of warriors that carry a crossbow
  holdMinM: 10,          // closer than this, the orc backs away
  holdMaxM: 22,          // farther than this, the orc closes in
  boltDmg: 10,
  boltSpeedMps: 35,      // ~0.43 s to dodge at 15 m
  aimS: 0.9,             // the telegraph: planted, aiming, visible
  cooldownS: 2.6,        // between shots
  backAwayMps: 1.6,      // how fast it yields ground
};

/* Trophy collections for the Shire market (Merlin, Nov 30) —
 * what an orc leaves behind for the forge. */
export const ORC_HIDE_ITEM_ID = 'orc-hide';
export const ORC_HIDE_ITEM_NAME = 'Orc Hide';
export const ORC_TOOTH_ITEM_ID = 'orc-tooth';
export const ORC_TOOTH_ITEM_NAME = 'Orc Tooth';
export const ORC_BONE_ITEM_ID = 'orc-bone';
export const ORC_BONE_ITEM_NAME = 'Orc Bone';

export const ORC_KINDS = {
  warrior: { hp: 80, shield: 8, maxShield: 8, dmg: 8, speed: 3.4, scale: 1, height: 1.75, swingRange: 2.0, alertR: 16, sightR: 26, swingCooldown: 1.1 },
  captain: { hp: 160, shield: 32, maxShield: 32, dmg: 14, speed: 3.1, scale: 1.22, height: 2.05, swingRange: 2.2, alertR: 20, sightR: 34, swingCooldown: 1.3 },
};

/* Blanket-coverage streaming laws (Merlin, 2026-10-24: "all over
 * the map"). Records are cheap data; only orcs inside the working
 * radius get a state + a figure. A dead record refills only once
 * the player has left the immediate area, so nothing pops in
 * underfoot. */
export const ACTIVATE_R = 110;
export const DEACTIVATE_R = 135;
export const RESPAWN_MIN_DIST = 65;
export const SPAWN_SAFE_R = 30; // around the pod spawn point (0, 95)
export const POD_SPAWN = { x: 0, z: 95 };

/* Weapons an orc may drop — modest forge-spirit blades and bows.
 * campaign.js turns these into backpack items, which stamps the
 * reticle by class through the backpack law (blade -> dot,
 * bow -> chevron, spear -> chevron). */
export const ORC_LOOT_WEAPONS = [
  { id: 'orc-cleaver', name: 'Orcish Cleaver', class: 'blade' },
  { id: 'gondorian-shortbow', name: 'Gondorian Shortbow', class: 'bow' },
  { id: 'rohirric-spear', name: 'Rohirric Spear', class: 'spear' },
  { id: 'crude-mace', name: 'Crude Iron Mace', class: 'blunt' },
];

/* ---------------- band generation (LEGACY) ----------------
 * Superseded by spawnField (the blanket field) as the zone's
 * source since 2026-10-24; kept exported for compatibility. */
export function generateBands(seed, cfg, tryPlace) {
  const c = cfg || {};
  const bands = Math.max(0, c.bands | 0);
  const lo = Array.isArray(c.perBand) ? (c.perBand[0] | 0) : 3;
  const hi = Array.isArray(c.perBand) ? (c.perBand[1] | 0) : lo;
  const captainChance = c.captainChance != null ? c.captainChance : 0.25;
  const rng = mulberry32((seed >>> 0) ^ 0x0ac5 ^ 0x9e37);
  const out = [];
  for (let b = 0; b < bands; b++) {
    let cx = 0, cz = 0, placed = false;
    for (let tries = 0; tries < 18 && !placed; tries++) {
      const a = rng() * Math.PI * 2;
      const r = 40 + rng() * 210;
      cx = Math.cos(a) * r; cz = Math.sin(a) * r;
      placed = tryPlace(cx, cz);
    }
    if (!placed) continue;
    const n = lo + Math.floor(rng() * (Math.max(hi - lo, 0) + 1));
    const members = [];
    const hasCaptain = captainChance > 0 && rng() < captainChance;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const rr = 2 + rng() * 7;
      const kind = i === 0 && hasCaptain ? 'captain' : 'warrior';
      members.push({
        kind,
        variant: kind === 'warrior' && rng() < CROSSBOW.share ? 'crossbow' : 'melee',
        x: cx + Math.cos(a) * rr,
        z: cz + Math.sin(a) * rr,
      });
    }
    out.push({ cx, cz, members });
  }
  return out;
}

/* ---------------- blanket spawn field (2026-10-24) ----------------
 * Merlin: "I want more orc spawns. Like all over the map."
 * generateBands (above) placed a few bands near the middle; the
 * field below replaces it as the zone's source: CAMPS distributed
 * across the WHOLE disc (uniform radius, full circle — not near
 * landmarks or beats) plus ROVERS, lone wanderers with a wide
 * home radius that read as war-bands on the move. tryPlace is the
 * zone's clearance predicate; it must ALSO keep records out of
 * the spawn-safe radius (the zone's tryPlace does). A record that
 * cannot place after its tries is skipped — counts are ceilings.
 * cfg: { camps, campSize: [lo, hi], rovers, captainChance,
 *        respawnS } — per-pod character lives in data.js. */
export function spawnField(seed, cfg, tryPlace) {
  const c = cfg || {};
  const rng = mulberry32((seed >>> 0) ^ 0xf13d ^ 0x9e37);
  const records = [];
  const lo = Array.isArray(c.campSize) ? (c.campSize[0] | 0) : 3;
  const hi = Array.isArray(c.campSize) ? (c.campSize[1] | 0) : lo;
  const captainChance = c.captainChance != null ? c.captainChance : 0.3;
  const place = (x, z) => {
    if (Math.hypot(x - POD_SPAWN.x, z - POD_SPAWN.z) < SPAWN_SAFE_R) return false;
    return tryPlace(x, z);
  };
  let id = 0;
  const camps = Math.max(0, c.camps | 0);
  for (let ci = 0; ci < camps; ci++) {
    let cx = 0, cz = 0, placed = false;
    for (let tries = 0; tries < 24 && !placed; tries++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * 285; // uniform over the disc
      cx = Math.cos(a) * r; cz = Math.sin(a) * r;
      placed = place(cx, cz);
    }
    if (!placed) continue;
    const n = lo + Math.floor(rng() * (Math.max(hi - lo, 0) + 1));
    const hasCaptain = captainChance > 0 && rng() < captainChance;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const rr = 2 + rng() * 7;
      const kind = i === 0 && hasCaptain ? 'captain' : 'warrior';
      records.push({
        id: id++, x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr,
        kind,
        variant: kind === 'warrior' && rng() < CROSSBOW.share ? 'crossbow' : 'melee',
        campId: ci, rove: false,
      });
    }
  }
  const rovers = Math.max(0, c.rovers | 0);
  for (let ri = 0; ri < rovers; ri++) {
    let rx = 0, rz = 0, placed = false;
    for (let tries = 0; tries < 24 && !placed; tries++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * 285;
      rx = Math.cos(a) * r; rz = Math.sin(a) * r;
      placed = place(rx, rz);
    }
    if (!placed) continue;
    const kind = rng() < Math.min(0.25, captainChance) ? 'captain' : 'warrior';
    records.push({
      id: id++, x: rx, z: rz,
      kind,
      variant: kind === 'warrior' && rng() < CROSSBOW.share ? 'crossbow' : 'melee',
      campId: -1, rove: true,
    });
  }
  return records;
}

export function createOrc(spec, bandId) {
  const stats = ORC_KINDS[spec.kind] || ORC_KINDS.warrior;
  return {
    kind: spec.kind === 'captain' ? 'captain' : 'warrior',
    variant: spec.variant === 'crossbow' ? 'crossbow' : 'melee',
    bandId: bandId != null ? bandId : -1,
    recordId: spec.id != null ? spec.id : -1,
    x: spec.x, z: spec.z,
    home: { x: spec.x, z: spec.z },
    homeRadius: spec.rove ? 70 : 9, // rovers roam wide; camps hold ground
    rove: !!spec.rove,
    yaw: Math.atan2(spec.x, spec.z),
    hp: stats.hp, maxHp: stats.hp, shield: stats.shield || 0, maxShield: stats.maxShield || 0,
    state: 'idle', // idle | chase | dead
    swingT: 0, windupT: 0, aimT: 0, shootT: 0, wanderT: Math.random() * 2, wanderYaw: 0,
    deathT: 0, flashT: 0,
    task: null, // hunting-party task: { type:'seek', x, z, phase, t, partyId }
    stats,
  };
}

/* A captain's shout: when one orc of a band is alerted (struck or
 * sights the player), its bandmates inside earshot join the hunt. */
export function alertBand(orcs, source) {
  for (const o of orcs) {
    if (o === source || o.state === 'dead') continue;
    if (o.bandId !== source.bandId) continue;
    const d = Math.hypot(o.x - source.x, o.z - source.z);
    if (d <= 18 && o.state === 'idle') o.state = 'chase';
  }
}

/* Hearing (two-way hunt): a loud act at (x, z) — a bow/staff
 * shot, a kill — turns every live orc inside `radius` toward the
 * noise. One that can plausibly SEE the noisemaker (inside
 * sightR x 1.2 with a clear line) joins the chase outright.
 * senses.losClear(ox, oz, tx, tz) is the zone's terrain check. */
export function hearNoise(orcs, x, z, radius, senses) {
  let joined = 0;
  for (const o of orcs) {
    if (o.state === 'dead') continue;
    const dx = x - o.x, dz = z - o.z;
    const d = Math.hypot(dx, dz);
    if (d > radius) continue;
    o.yaw = Math.atan2(dx, dz);
    if (o.state === 'idle' && d <= o.stats.sightR * 1.2
      && (!senses || !senses.losClear || senses.losClear(o.x, o.z, x, z))) {
      o.state = 'chase';
      joined++;
    }
  }
  return joined;
}

/* Alarm: a kill near other orcs raises one — every live orc
 * inside `radius` of the kill (any band) turns and chases. */
export function raiseAlarm(orcs, x, z, radius) {
  let joined = 0;
  for (const o of orcs) {
    if (o.state === 'dead' || o.state === 'chase') continue;
    if (Math.hypot(o.x - x, o.z - z) <= radius) { o.state = 'chase'; joined++; }
  }
  return joined;
}

/**
 * Advance one orc. player = { x, z, alive, quiet?, invisible? } —
 * quiet scales the orc's alert radius (a quiet hero is harder to
 * notice); invisible (the Gondor ring) means the orc cannot sight
 * the player at all, and a chasing orc loses the trail the moment
 * the player turns unseen.
 * senses = { losClear(ox, oz, tx, tz) } — the zone's terrain
 * line-of-sight check (distance + terrain-clearance approximation).
 * Returns events: [{ type: 'hitPlayer', dmg }] | [{ type: 'sighted' }]
 * | [{ type: 'windup' }] | [{ type: 'aiming' }] |
 * [{ type: 'shootBolt', dmg }] — the last two only from crossbow
 * orcs (Merlin, Nov 30): 'aiming' opens the telegraph, 'shootBolt'
 * fires the bolt the page must spawn.
 * Dead orcs tick their deathT (the scene layer fades them).
 *
 * Senses (two-way hunt): an idle orc SIGHTS the player inside
 * sightR, inside a ±60° cone of its facing, with a clear line —
 * it alerts (event) and chases. A hunting-party TASK (seek/search)
 * steers it toward a last-known position instead of its home
 * shuffle; spotting the player mid-task drops the task for a
 * real chase, and a cold trail drops the task for home.
 */
export function stepOrc(orc, dt, player, rng, senses) {
  const events = [];
  if (orc.state === 'dead') { orc.deathT += dt; return events; }
  const dx = player.x - orc.x, dz = player.z - orc.z;
  const dist = Math.hypot(dx, dz);
  if (orc.flashT > 0) orc.flashT -= dt;
  if (orc.swingT > 0) orc.swingT -= dt;
  // A wind-up only lives while the orc is still chasing, the player is
  // still alive, still seen, and the player is still in reach — step
  // out of range mid-wind-up and the blow is cancelled, not banked.
  // Turning unseen (the Gondor ring) cancels it the same way.
  if (orc.windupT > 0 && !(orc.state === 'chase' && player.alive
    && !player.invisible && dist <= orc.stats.swingRange)) {
    orc.windupT = 0;
  }
  // The same cancel law for the crossbow aim: the aim only lives
  // while the orc is still chasing, the player is still alive and
  // seen, and the player is still in the hold band — step out of
  // the band mid-aim and the shot is cancelled, not banked.
  if (orc.aimT > 0 && !(orc.state === 'chase' && player.alive
    && !player.invisible && dist >= CROSSBOW.holdMinM && dist <= CROSSBOW.holdMaxM)) {
    orc.aimT = 0;
  }
  const quiet = player.quiet != null ? player.quiet : 1;
  /* Ring powers (rings.js): foresight stretches the wind-up and
   * the swing cooldown; shadowstep halves the range at which an
   * orc notices the hunter. Both default to 1 — no ring, no
   * change — so every existing caller is untouched. */
  const foresight = player.foresight != null && player.foresight > 0 ? player.foresight : 1;
  const sightMult = player.sightMult != null && player.sightMult > 0 ? player.sightMult : 1;
  const alertR = orc.stats.alertR * quiet * sightMult;

  /* hunting-party task: march to the last-known point, search it,
   * then give up and drift home. */
  if (orc.task && orc.task.type === 'seek') {
    if (player.alive && !player.invisible && dist <= alertR) {
      orc.task = null;
      orc.state = 'chase';
    } else if (orc.task.phase === 'go') {
      const tdx = orc.task.x - orc.x, tdz = orc.task.z - orc.z;
      const td = Math.hypot(tdx, tdz);
      if (td <= 6) {
        orc.task.phase = 'search';
        orc.task.t = 20;
      } else {
        const step = Math.min(orc.stats.speed * 1.15 * dt, td);
        orc.x += (tdx / td) * step;
        orc.z += (tdz / td) * step;
        orc.yaw = Math.atan2(tdx, tdz);
      }
      return events;
    } else {
      orc.task.t -= dt;
      orc.wanderT -= dt;
      if (orc.wanderT <= 0) {
        orc.wanderT = 1.4 + rng() * 2.2;
        orc.wanderYaw = rng() * Math.PI * 2;
      }
      const hx = orc.task.x - orc.x, hz = orc.task.z - orc.z;
      if (Math.hypot(hx, hz) > 14) orc.wanderYaw = Math.atan2(hx, hz);
      orc.x += Math.sin(orc.wanderYaw) * 0.8 * dt;
      orc.z += Math.cos(orc.wanderYaw) * 0.8 * dt;
      orc.yaw = orc.wanderYaw;
      if (orc.task.t <= 0) orc.task = null; // trail cold — drift home
      /* a searcher that spots its quarry drops the search */
      if (player.alive && !player.invisible && dist <= alertR) { orc.task = null; orc.state = 'chase'; }
      return events;
    }
  }

  /* sight: range + cone + line, only from idle — and never an
   * unseen player (the Gondor ring): invisibility is visual,
   * not silence, so noise still draws them (hearNoise below). */
  if (player.alive && !player.invisible && orc.state === 'idle' && dist <= orc.stats.sightR * sightMult) {
    const facing = Math.sin(orc.yaw) * dx + Math.cos(orc.yaw) * dz;
    const cone = dist > 1e-6 ? facing / dist : 1;
    const los = !senses || !senses.losClear || senses.losClear(orc.x, orc.z, player.x, player.z);
    if (cone >= Math.cos(1.05) && los) {
      orc.state = 'chase';
      events.push({ type: 'sighted' });
    }
  }
  if (player.alive && !player.invisible && orc.state === 'idle' && dist <= alertR) {
    orc.state = 'chase';
  }
  if (orc.state === 'chase') {
    if (!player.alive || player.invisible || dist > alertR * 2.6) {
      orc.state = 'idle'; // lost the scent — drift home
    } else if (orc.variant === 'crossbow') {
      orc.yaw = Math.atan2(dx, dz);
      if (dist > CROSSBOW.holdMaxM) {
        // Too far: close to the band edge.
        const step = Math.min(orc.stats.speed * dt, dist - CROSSBOW.holdMaxM);
        orc.x += (dx / dist) * step;
        orc.z += (dz / dist) * step;
      } else if (dist < CROSSBOW.holdMinM) {
        // Too close: yield ground to the band edge.
        const step = Math.min(CROSSBOW.backAwayMps * dt, CROSSBOW.holdMinM - dist);
        orc.x -= (dx / dist) * step;
        orc.z -= (dz / dist) * step;
      } else if (orc.shootT > 0) {
        // Planted in the band, cooling down between shots.
        orc.shootT -= dt;
      } else if (orc.aimT > 0) {
        // Aiming: planted, the telegraph is visible — the shot
        // lands only when the aim finishes, so the player SEES
        // it coming and can step aside.
        orc.aimT -= dt;
        if (orc.aimT <= 0) {
          orc.aimT = 0;
          orc.shootT = CROSSBOW.cooldownS;
          events.push({ type: 'shootBolt', dmg: CROSSBOW.boltDmg });
        }
      } else {
        orc.aimT = CROSSBOW.aimS;
        events.push({ type: 'aiming' });
      }
    } else if (dist > orc.stats.swingRange) {
      const step = Math.min(orc.stats.speed * dt, dist - orc.stats.swingRange * 0.7);
      orc.x += (dx / dist) * step;
      orc.z += (dz / dist) * step;
      orc.yaw = Math.atan2(dx, dz);
    } else {
      orc.yaw = Math.atan2(dx, dz);
      if (orc.windupT > 0) {
        // Winding up: stand and raise the blade. The hit lands only
        // when the wind-up finishes, so the player SEES it coming.
        // Damage, cooldown, and speed are untouched — the blow is
        // delayed by the wind-up, never strengthened.
        orc.windupT -= dt;
        if (orc.windupT <= 0) {
          orc.windupT = 0;
          orc.swingT = orc.stats.swingCooldown * foresight;
          events.push({ type: 'hitPlayer', dmg: orc.stats.dmg });
        }
      } else if (orc.swingT <= 0) {
        orc.windupT = ORC_WINDUP_S * foresight;
        events.push({ type: 'windup' });
      }
    }
  } else {
    /* idle: a slow patrol shuffle around home (rovers roam wide) */
    orc.wanderT -= dt;
    if (orc.wanderT <= 0) {
      orc.wanderT = 1.6 + rng() * 2.6;
      orc.wanderYaw = rng() * Math.PI * 2;
    }
    const hx = orc.home.x - orc.x, hz = orc.home.z - orc.z;
    if (Math.hypot(hx, hz) > (orc.homeRadius || 9)) orc.wanderYaw = Math.atan2(hx, hz);
    orc.x += Math.sin(orc.wanderYaw) * 0.55 * dt;
    orc.z += Math.cos(orc.wanderYaw) * 0.55 * dt;
    orc.yaw = orc.wanderYaw;
  }
  return events;
}

/* ---------------- the hunter (player combat) ---------------- */

/* The hunter carries NO health pool — only weapon timers and the
 * alive flag. Health/shield live in the universal vitals pool
 * (lib/vitals/bridge.js); entering dead respawns that pool. */
export function createHunter() {
  if (vitalsNow().hp <= 0) vitalsRespawn();
  return { bladeT: 0, bowT: 0, alive: true };
}

export function stepHunter(hunter, dt) {
  if (hunter.bladeT > 0) hunter.bladeT -= dt;
  if (hunter.bowT > 0) hunter.bowT -= dt;
}

export function hurtHunter(hunter, dmg) {
  if (!hunter.alive || !(dmg > 0)) return false;
  const res = vitalsDamage(dmg); // universal shield absorbs first
  if (res.dead) {
    hunter.alive = false;
    // The Land of the Dead (Merlin, Nov 16 ~04:17): the hunter's
    // death arrives there too — additive only, the revive flow
    // (reviveHunter) is untouched.
    recordSoulArrival({ kind: 'user', origin: 'middle-earth', diedAt: Date.now() });
    return true;
  }
  return false;
}

export function reviveHunter(hunter) {
  vitalsRespawn(); // universal pool back to full
  hunter.alive = true;
  hunter.bladeT = 0; hunter.bowT = 0;
}

/* Facing convention: yaw such that forward = (sin(yaw), cos(yaw))
 * on the ground plane. The shared walker's yaw runs the opposite
 * way (its forward is (-sin, -cos)), so the page converts with
 * aimYawFromWalker before striking. */
export function aimYawFromWalker(walkerYaw) {
  return walkerYaw + Math.PI;
}

function inArc(px, pz, yaw, tx, tz, range, arcCos) {
  const dx = tx - px, dz = tz - pz;
  const dist = Math.hypot(dx, dz);
  if (dist > range || dist < 1e-6) return { ok: dist <= range, dist };
  const dot = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / dist;
  return { ok: dot >= arcCos, dist };
}

/** One strike with any hand: melee spends bladeT, ranged spends
 * bowT (a staff is a ranged hand — same timer, same law).
 * spec = { dmg, range, arcCos, cooldown }. Returns the target or
 * null (on cooldown, or nothing in the arc). The boss carries
 * stats.scale too, so it strikes like any figure. */
export function strike(hunter, targets, px, pz, yaw, spec, slot) {
  if (!hunter.alive) return null;
  const timer = slot === 'ranged' ? 'bowT' : 'bladeT';
  if (hunter[timer] > 0) return null;
  hunter[timer] = spec.cooldown;
  let best = null, bestD = Infinity;
  for (const o of targets) {
    if (!o || o.state === 'dead') continue;
    const scale = o.stats && o.stats.scale ? o.stats.scale : 1;
    const r = inArc(px, pz, yaw, o.x, o.z, spec.range + scale * 0.3, spec.arcCos);
    if (r.ok && r.dist < bestD) { best = o; bestD = r.dist; }
  }
  return best;
}

/** Blade swing: the nearest living orc inside the arc takes it. */
export function strikeBlade(hunter, orcs, px, pz, yaw) {
  return strike(hunter, orcs, px, pz, yaw, BLADE, 'melee');
}

/** Bow shot: the nearest living orc down the chevron's line. */
export function shootBow(hunter, orcs, px, pz, yaw) {
  return strike(hunter, orcs, px, pz, yaw, BOW, 'ranged');
}

/**
 * Apply damage to an orc. Returns the loot array when this blow
 * kills (possibly empty), or null when the orc stands.
 * rng: the hunt's seeded stream (loot is seeded randomness —
 * real rolls, honestly reported, like the gift tables elsewhere).
 */
export function damageOrc(orc, dmg, rng) {
  if (orc.state === 'dead') return null;
  { const absorbed = Math.min(orc.shield || 0, dmg); orc.shield = (orc.shield || 0) - absorbed; orc.hp -= (dmg - absorbed); } // shield first (creature law)
  orc.flashT = 0.18;
  if (orc.state === 'idle') orc.state = 'chase';
  if (orc.hp > 0) return null;
  orc.hp = 0;
  orc.state = 'dead';
  orc.deathT = 0;
  // The Land of the Dead (Merlin, Nov 16 ~04:17): every orc kill
  // arrives there too — additive only, the loot roll and the pod
  // respawn below are untouched. damageOrc is the single choke
  // point (blade/bow route here only), so this fires once per orc.
  recordSoulArrival({
    kind: 'monster',
    name: orc.kind === 'captain' ? 'Orc captain' : 'Orc warrior',
    origin: 'middle-earth',
    diedAt: Date.now(),
  });
  return rollLoot(orc.kind, rng);
}

/* ---------------- dragon loot (Merlin, Nov 26: "Make the dragons
 * hunt and be billable. They drop dragon scales or fire orbs.")
 * "Billable" reads as killable — hunt them, kill them, they drop
 * loot. The roll lives here beside rollLoot so a dragon kill
 * feeds the SAME backpack path (campaign.js applyLootToRecord)
 * and the same toast as an orc kill; the dragon AI itself lives
 * in dragons.js and only calls this roll. Scales are guaranteed
 * (every dragon leaves scales); Fire Orbs are the rare drop. */
export const DRAGON_SCALE_ITEM_ID = 'dragon-scale';
export const DRAGON_SCALE_ITEM_NAME = 'Dragon Scale';
export const FIRE_ORB_ITEM_ID = 'fire-orb';
export const FIRE_ORB_ITEM_NAME = 'Fire Orb';

export function rollDragonLoot(kind, rng) {
  const loot = [];
  const dragon = kind === 'dragon';
  loot.push({
    id: DRAGON_SCALE_ITEM_ID,
    name: DRAGON_SCALE_ITEM_NAME,
    qty: dragon ? 3 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 2),
  });
  const orbChance = dragon ? 0.6 : 0.4;
  if (rng() < orbChance) {
    loot.push({
      id: FIRE_ORB_ITEM_ID,
      name: FIRE_ORB_ITEM_NAME,
      qty: dragon ? 1 + Math.floor(rng() * 2) : 1,
    });
  }
  loot.push({ id: 'crude-iron', name: 'Crude Iron', qty: dragon ? 2 : 1 + Math.floor(rng() * 2) });
  return loot;
}

export function rollLoot(kind, rng) {
  const loot = [];
  const r = rng();
  // ORC SHARDS (Merlin, 2026-11-15): every orc kill drops shards
  // for Medusa's head upgrades — the shard economy did not exist
  // before this; the drop is built here, in the one loot roll.
  // Warrior 1–2, captain 3–5 (lib/nether-realm/medusa.js).
  loot.push({ id: ORC_SHARD_ITEM_ID, name: ORC_SHARD_ITEM_NAME, qty: shardDropFor(kind, rng) });
  if (kind === 'captain') {
    loot.push({ id: 'crude-iron', name: 'Crude Iron', qty: 2 });
    if (rng() < 0.25) {
      const w = ORC_LOOT_WEAPONS[Math.floor(rng() * ORC_LOOT_WEAPONS.length)];
      loot.push({ weapon: w });
    } else {
      loot.push({ id: 'orcish-scrap', name: 'Orcish Scrap', qty: 2 });
    }
    // Trophy collections for the Shire market (Merlin, Nov 30):
    // a captain always leaves hides, and half the time teeth.
    loot.push({ id: ORC_HIDE_ITEM_ID, name: ORC_HIDE_ITEM_NAME, qty: 2 });
    if (rng() < 0.5) {
      loot.push({ id: ORC_TOOTH_ITEM_ID, name: ORC_TOOTH_ITEM_NAME, qty: 2 });
    }
    return loot;
  }
  if (r < 0.08) {
    const w = ORC_LOOT_WEAPONS[Math.floor(rng() * ORC_LOOT_WEAPONS.length)];
    loot.push({ weapon: w });
  } else if (r < 0.2) {
    loot.push({ id: 'orcish-scrap', name: 'Orcish Scrap', qty: 1 + Math.floor(rng() * 3) });
    loot.push({ id: 'crude-iron', name: 'Crude Iron', qty: 1 + Math.floor(rng() * 2) });
  } else if (r < 0.45) {
    loot.push({ id: 'crude-iron', name: 'Crude Iron', qty: 1 + Math.floor(rng() * 2) });
  } else {
    loot.push({ id: 'orcish-scrap', name: 'Orcish Scrap', qty: 1 + Math.floor(rng() * 3) });
  }
  // Trophy collections for the Shire market (Merlin, Nov 30): one
  // trophy per warrior kill — hide x1 (30%), tooth x2 (35%),
  // bone x1 (35%). Additive: the branches above keep their
  // probabilities exactly.
  const trophy = rng();
  if (trophy < 0.3) {
    loot.push({ id: ORC_HIDE_ITEM_ID, name: ORC_HIDE_ITEM_NAME, qty: 1 });
  } else if (trophy < 0.65) {
    loot.push({ id: ORC_TOOTH_ITEM_ID, name: ORC_TOOTH_ITEM_NAME, qty: 2 });
  } else {
    loot.push({ id: ORC_BONE_ITEM_ID, name: ORC_BONE_ITEM_NAME, qty: 1 });
  }
  return loot;
}

/* ---------------- scene layer ----------------
 * A procedural orc: hunched green brute, crude blade in fist,
 * built from primitives in the house flat style. When the foundry
 * GLB lands at the registry path it swaps over the brute (the
 * brute hides) — combat state is untouched. */

export const ORC_MODELS = {
  warrior: { url: '/models/middle-earth/orc-warrior.glb', height: 1.75 },
  // 'fantasy orc' staged file — tentatively the captain (its pair
  // 'fantasy orc warrior' maps to the warrior seat above).
  captain: { url: '/models/middle-earth/orc-brute.glb', height: 2.05 },
};

function attachOrcModel(R, slot, kind, onArrive) {
  const def = ORC_MODELS[kind];
  if (!def || !slot || typeof window === 'undefined') return null;
  (async () => {
    try {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/examples/jsm/loaders/GLTFLoader.js'),
        import('three/examples/jsm/libs/meshopt_decoder.module.js'),
      ]);
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(def.url);
      const model = gltf.scene;
      const box = new R.Box3().setFromObject(model);
      const size = new R.Vector3(); box.getSize(size);
      const center = new R.Vector3(); box.getCenter(center);
      const fit = def.height / Math.max(size.y, 1e-6);
      model.scale.setScalar(fit);
      model.position.set(-center.x * fit, -box.min.y * fit, -center.z * fit);
      model.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      slot.add(model);
      if (typeof onArrive === 'function') onArrive();
    } catch (e) { /* the brute stays — by design */ }
  })();
  return slot;
}

export function buildOrcFigure(R, orc) {
  const s = orc.stats.scale;
  const captain = orc.kind === 'captain';
  const g = new R.Group();
  g.name = 'orc:' + orc.kind;

  const crossbow = orc.variant === 'crossbow';
  const skin = new R.MeshStandardMaterial({ color: captain ? 0x5c6e3a : crossbow ? 0x4e5e35 : 0x6d8148, flatShading: true, roughness: 1 });
  const dark = new R.MeshStandardMaterial({ color: 0x33302a, flatShading: true, roughness: 1 });
  const iron = new R.MeshStandardMaterial({ color: 0x777d84, flatShading: true, roughness: 0.6, metalness: 0.5 });
  const mats = [skin, dark, iron];

  const body = new R.Group();
  body.rotation.x = 0.16; // the hunch
  g.add(body);
  const torso = new R.Mesh(new R.BoxGeometry(0.62, 0.78, 0.4), dark);
  torso.position.y = 1.05;
  body.add(torso);
  const hips = new R.Mesh(new R.BoxGeometry(0.52, 0.34, 0.36), dark);
  hips.position.y = 0.58;
  body.add(hips);
  const head = new R.Mesh(new R.BoxGeometry(0.34, 0.38, 0.36), skin);
  head.position.set(0, 1.62, 0.1);
  body.add(head);
  const jaw = new R.Mesh(new R.BoxGeometry(0.3, 0.12, 0.3), skin);
  jaw.position.set(0, 1.42, 0.14);
  body.add(jaw);
  /* Limbs hang from pivot groups at the shoulder/hip so they can
   * swing. The offsets are counter-rotated so the REST pose is
   * exactly the old static build: arm boxes centred at y 1.08 with
   * the old -0.35 lean, legs centred at y 0.25, blade in the side
   * -1 fist at its old spot with its old 0.9 tilt (the tilt is split
   * between pivot rest and mesh so it survives the swing). */
  const armPivots = {};
  const legPivots = {};
  for (const side of [-1, 1]) {
    const shoulder = new R.Group();
    shoulder.position.set(side * 0.42, 1.44, 0.06);
    shoulder.rotation.x = ORC_ARM_REST;
    body.add(shoulder);
    const arm = new R.Mesh(new R.BoxGeometry(0.18, 0.72, 0.18), skin);
    arm.position.set(0, -0.338, -0.123);
    shoulder.add(arm);
    const hip = new R.Group();
    hip.position.set(side * 0.17, 0.5, 0);
    g.add(hip);
    const leg = new R.Mesh(new R.BoxGeometry(0.2, 0.5, 0.2), dark);
    leg.position.set(0, -0.25, 0);
    hip.add(leg);
    if (side === -1) { armPivots.blade = shoulder; legPivots.left = hip; }
    else { armPivots.free = shoulder; legPivots.right = hip; }
  }
  if (crossbow) {
    /* The crossbow, in the right fist — wood stock, iron limbs, a
     * taut string. It rides the blade-arm pivot so the aim pose
     * (both arms forward) carries it. Wood and iron only: nothing
     * in it belongs to a later age. */
    const wood = new R.MeshStandardMaterial({ color: 0x6b4a26, flatShading: true, roughness: 1 });
    const stock = new R.Mesh(new R.BoxGeometry(0.09, 0.14, 0.72), wood);
    stock.position.set(-0.02, -0.72, 0.1);
    armPivots.blade.add(stock);
    const limbs = new R.Mesh(new R.BoxGeometry(0.62, 0.05, 0.06), iron);
    limbs.position.set(-0.02, -0.72, 0.42);
    armPivots.blade.add(limbs);
    const string = new R.Mesh(new R.BoxGeometry(0.6, 0.012, 0.012),
      new R.MeshStandardMaterial({ color: 0xd8cfc0, flatShading: true, roughness: 1 }));
    string.position.set(-0.02, -0.72, 0.36);
    armPivots.blade.add(string);
    mats.push(wood);
    /* Quiver of bolts on the back + a rust-red sash — the ranged
     * read at a glance, even before the crossbow is seen. */
    const quiver = new R.Mesh(new R.BoxGeometry(0.16, 0.5, 0.12), dark);
    quiver.position.set(0.2, 1.1, -0.28);
    quiver.rotation.z = 0.2;
    body.add(quiver);
    const sashMat = new R.MeshStandardMaterial({ color: 0x8c2f1d, flatShading: true, roughness: 1 });
    const sash = new R.Mesh(new R.BoxGeometry(0.66, 0.1, 0.44), sashMat);
    sash.position.set(0, 1.18, 0);
    body.add(sash);
    mats.push(sashMat);
  } else {
    /* the crude blade, in the right fist — rides the blade-arm pivot */
    const blade = new R.Mesh(new R.BoxGeometry(0.05, 0.62, 0.14), iron);
    blade.position.set(-0.02, -0.716, 0.037);
    blade.rotation.x = 0.9 - ORC_ARM_REST;
    armPivots.blade.add(blade);
  }
  if (captain) {
    const crest = new R.Mesh(new R.BoxGeometry(0.08, 0.34, 0.4),
      new R.MeshStandardMaterial({ color: 0x8c2f1d, flatShading: true, roughness: 1 }));
    crest.position.set(0, 1.88, 0.06);
    body.add(crest);
    mats.push(crest.material);
    for (const side of [-1, 1]) {
      const pad = new R.Mesh(new R.BoxGeometry(0.3, 0.14, 0.34), iron);
      pad.position.set(side * 0.42, 1.42, 0);
      body.add(pad);
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  g.scale.setScalar(s);

  const slot = new R.Group();
  slot.name = 'orc-model-slot';
  g.add(slot);
  attachOrcModel(R, slot, orc.kind, () => { body.visible = false; });

  /* The hunt marker (Middle-earth fix, 2026-10-25): a small, faint
   * red diamond floating above a live orc. A ~1.8 m dark figure at
   * ~95 m is only a few pixels tall on a phone screen, so distant
   * orcs read as empty ground even though they render fine. The
   * marker is fog-proof and small — a readability aid only: it
   * changes no spawn, ecology, or hunt rule, and it hides once the
   * orc is close enough to see (25 m) or dead. */
  const marker = new R.Mesh(
    new R.OctahedronGeometry(0.55),
    new R.MeshBasicMaterial({ color: crossbow ? 0xffb020 : 0xff5540, transparent: true, opacity: 0.55, fog: false, depthWrite: false })
  );
  marker.name = 'orc-hunt-marker';
  marker.position.y = 2.5;
  g.add(marker);

  /* Render state -> mesh: fall + fade on death, a hit flash,
   * a lurch when it swings (the zone reports swing events), and
   * procedural life — a walk cycle, an idle sway, a wind-up raise
   * (the zone reports wind-up events before the hit lands). The
   * orc has no skeleton: limbs swing on their pivot groups. */
  let swingAnim = 0;
  let walkPhase = 0;
  function update(t, dt, dist) {
    marker.visible = orc.state !== 'dead' && (dist == null || dist > 25);
    marker.position.y = 2.5 + Math.sin(t * 2.1 + orc.home.x) * 0.08;
    if (orc.flashT > 0) {
      const f = Math.min(1, orc.flashT / 0.18);
      for (const m of mats) { if (m.emissive) m.emissive.setRGB(0.5 * f, 0.08 * f, 0.05 * f); }
    } else {
      for (const m of mats) { if (m.emissive) m.emissive.setRGB(0, 0, 0); }
    }
    if (swingAnim > 0) swingAnim = Math.max(0, swingAnim - dt * 3.2);
    body.rotation.x = 0.16 + Math.sin(Math.min(1, swingAnim) * Math.PI) * 0.5;
    if (orc.state !== 'dead') {
      // Travel speed from state: chasing at full stride, task-marching
      // faster, idle shuffling slowly, planted while winding up.
      let moveSpeed = 0;
      if (orc.state === 'chase' && orc.windupT <= 0 && (orc.aimT || 0) <= 0
        && (dist == null || dist > orc.stats.swingRange)) moveSpeed = orc.stats.speed;
      else if (orc.task && orc.task.phase === 'go') moveSpeed = orc.stats.speed * 1.15;
      else if (orc.state === 'idle') moveSpeed = 0.55;
      if (moveSpeed > 0) walkPhase += dt * moveSpeed * 4.4;
      const windupP = orc.windupT > 0 ? 1 - orc.windupT / ORC_WINDUP_S : 0;
      const aimP = (orc.aimT || 0) > 0 ? 1 - orc.aimT / CROSSBOW.aimS : 0;
      const swingP = Math.sin(Math.min(1, swingAnim) * Math.PI);
      const a = orcLimbAngles({ moveSpeed, phase: walkPhase, windupP, aimP, swingP, idleT: t });
      armPivots.blade.rotation.x = a.armBlade;
      armPivots.free.rotation.x = a.armFree;
      legPivots.left.rotation.x = a.legL;
      legPivots.right.rotation.x = a.legR;
    }
    if (orc.state === 'dead') {
      const k = Math.min(1, orc.deathT / 0.7);
      g.rotation.x = -k * (Math.PI / 2) * 0.92;
      const fade = orc.deathT > 1.6 ? Math.max(0, 1 - (orc.deathT - 1.6) / 0.9) : 1;
      g.position.y = (g.userData.groundY || 0) - (orc.deathT > 1.6 ? (orc.deathT - 1.6) * 0.35 : 0);
      g.traverse((o) => {
        if (o.isMesh && o.material) { o.material.transparent = fade < 1; o.material.opacity = fade; }
      });
    } else {
      body.position.y = Math.abs(Math.sin(t * 2.1 + orc.home.x)) * 0.02; // lift-only: feet planted (Dec 28)
    }
  }
  function noteSwing() { swingAnim = 1; }
  // Wind-up needs no latch: the pose reads orc.windupT directly, so
  // the arm rises the moment the AI starts winding up and settles
  // the moment the blow lands or is cancelled.
  function noteWindup() { /* pose follows orc.windupT */ }
  return { group: g, update, noteSwing, noteWindup };
}
