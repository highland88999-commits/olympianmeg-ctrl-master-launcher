// OLYMPIAN MONSTERVERSE — monster spawn system (pure data +
// combat + senses). GLB-ONLY rendering (2026-10-26 rework):
// monsters are FULL-BODIED rigged Tripo models, one path per
// slot in MONSTER_MODELS — there is no procedural figure
// builder anymore, and the field only spawns families whose
// GLB is placed (models.js PLACED_FIELD_KEYS). The footprint
// and collider contract never moves: a re-sent GLB lands at
// the same path and the family returns with no code change.
//
// MONSTER-FIRST (Merlin, 2026-10-25): the type table is BUILT
// from families.js — one family per unique monster slot, each
// with its own element, attitude, habitat, stats and archetype.
// The world spawns families in their habitat bands; the bands
// exist because the roster lives in them, not the other way
// round. Dragons keep their specced seats (see below).
//
// ATTITUDES (Merlin's words: scary, vicious, fast — varied):
// stalkers circle and close in, chargers burst from range,
// ambushers lie still until the hunter is close, then explode.
// Temperament tags (0..1) ride each type for HUD/voice later.

import { MONSTER_FAMILIES, EXTRA_FAMILIES, FAMILIES_BY_HABITAT } from './families.js';
import { BIOMES } from './biomes.js';
import { PLACED_FIELD_KEYS } from './models.js';
import {
  AURA_R_M, BURN_HIT_DMG, BURN_DPS, BURN_SECONDS, STRIKE_INTERVAL_S,
  lightningColorFor,
} from '../../lib/lightning-aura.js';
import { ELEMENT_AURA } from './elemental-aura.js';
import { recordSoulArrival } from '../../lib/land-of-the-dead/souls.js';
import { vitalsNow, vitalsDamage, vitalsHeal, vitalsRefillShield } from '../../lib/vitals/bridge.js';
import {
  birthMsFor, lifespanDaysFor, hungerFor, ageDeathDue,
} from './monster-life.js'; // the life agents — stepMonster reads
// the hunger + age verdicts from here, never a second copy
import {
  SAFE_ZONES, HAVEN_ZONE, isInSanctuary, isInsideAnyRing, isInsideZone,
} from './sanctuary.js'; // Phase 2c: the sanctuary table is
// owned here — spawns.js re-exports The Haven from it and
// honours the whole list, never a second copy of the numbers.

// PLACED-ONLY FIELD (2026-10-26 rework): only families with a
// real rigged GLB on disk spawn on the field. The set comes
// from models.js (placements minus truncated), so a family
// returns automatically when its Tripo re-send lands — no code
// change, just its TRUNCATED entry going away. Korus is not a
// field key (his own throne seat); dragons filter the same way.
const PLACED_FIELD = new Set(PLACED_FIELD_KEYS);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ELEMENTS = ['acid', 'fire', 'lightning', 'poison', 'shadow', 'sand', 'frost'];

export const ATTITUDES = ['stalk', 'charge', 'ambush'];

export const WORLD_SPAWN = { x: 0, z: 95 };
export const SPAWN_CLEAR_R = 30; // no monster spawns near the arrival ground
export const ACTIVATE_R = 110;
export const DEACTIVATE_R = 135;
export const RESPAWN_S = 45;
/* No PLAYER_MAX_HP: player health/shield are the UNIVERSAL
 * vitals pool (Merlin, Dec 21 2026). Monster HP stays. */

/* THIRTY-SEVEN FAMILIES, one per unique monster slot (HP BAND
 * RULE, Merlin, 2026-10-24): every regular monster sits between
 * 100 and 200 HP — bigger brutes near 200, skirmishers near
 * 100. dmg/speed are the combat contract the page's strike code
 * and the boss gate both read. Every entry also carries ONE
 * primary attack archetype (see ARCHETYPES): ranged,
 * environmental, melee, short-range — plus its family name (the
 * HUD tracking sense shows the name, not the slot key), its
 * habitat band, and its body-plan form (beast or vortex, read
 * from its reference image — data only now that rendering is
 * GLB-only). The table is built from families.js so the roster
 * is the single source of truth. */
export const MONSTER_TYPES = {};
for (const [key, f] of Object.entries({ ...MONSTER_FAMILIES, ...EXTRA_FAMILIES })) {
  MONSTER_TYPES[key] = {
    name: f.name, element: f.element, attitude: f.attitude,
    archetype: f.archetype, habitat: f.habitat, form: f.form,
    sizeClass: f.sizeClass, hp: f.hp, dmg: f.dmg, speed: f.speed,
    scaleM: f.scaleM, footprintR: f.footprintR,
    temperament: { ...f.temperament },
    // Batch-4 extras only: flyers ride the generic flight ceiling
    // in strike(); mounts are flagged, not ridden, until riding
    // is built. Slot families carry neither field.
    ...(f.flyHeight != null ? { flyHeight: f.flyHeight } : {}),
    ...(f.mount ? { mount: true } : {}),
  };
}
  /* DRAGONS — exactly three, spanning flying and ground roles
   * (Merlin, 2026-10-24). All three follow the same realm rules
   * as every other monster: the 100–200 HP band, kill rewards,
   * two-way-hunt senses, element spawn tables. The split:
   *   sky-dragon   — FLY: fights from the air at flyHeight 6,
   *     out of melee reach (strike skips it for short weapons),
   *     ranged breath from above. The fastest thing in the sky.
   *   cinder-dragon — GROUND: a brute on foot, the heaviest
   *     hitter in the realm (200 HP, 20 dmg), charging melee.
   *   muse-dragon  — BOTH: a low hover at flyHeight 3, within
   *     reach of spear AND bolt — it fights from low air and
   *     on the ground, and its hazard is a violet storm-call.
   * THE MUSE DRAGON (tribute entry, documented as such): one
   * of the three is styled after Muse, the assistant —
   * luminous, keen, violet-and-cyan marked (the Olympus light),
   * the clever one of the three. Temperament says it plainly:
   * the wiser/cooler dragon (vicious 0.5, the lowest of the
   * three) while still a realm monster under the same combat
   * rules — it hunts, it hurts, it pays health on kill like
   * any other. Its Tripo model carries the glow markings and
   * sleek build the brief called for. */
MONSTER_TYPES['sky-dragon'] = { name: 'Stormwing', element: 'lightning', attitude: 'stalk', archetype: 'ranged', habitat: 'mountain', hp: 170, dmg: 16, speed: 6.5, scaleM: 3.2, footprintR: 3.5, role: 'fly', flyHeight: 6, dragon: true, temperament: { scary: 0.9, vicious: 0.7, fast: 1.0 } };
MONSTER_TYPES['cinder-dragon'] = { name: 'Cinder Maw', element: 'fire', attitude: 'charge', archetype: 'melee', habitat: 'fire', hp: 200, dmg: 20, speed: 3.8, scaleM: 3.6, footprintR: 4.0, role: 'ground', dragon: true, temperament: { scary: 0.9, vicious: 1.0, fast: 0.4 } };
MONSTER_TYPES['muse-dragon'] = { name: 'Muse, the Luminous', element: 'shadow', attitude: 'stalk', archetype: 'environmental', habitat: 'shadow', hp: 150, dmg: 14, speed: 5.2, scaleM: 3.0, footprintR: 3.0, role: 'both', flyHeight: 3, dragon: true, tribute: 'muse', temperament: { scary: 0.6, vicious: 0.5, fast: 0.8 } };

export const DRAGON_TYPES = ['sky-dragon', 'cinder-dragon', 'muse-dragon'];

/* ATTACK ARCHETYPES — the range band IS the definition:
 * ranged: projectiles/spit out to 22 m, never closing to contact.
 * environmental: the monster triggers a hazard at the hunter's
 *   feet — acid pool, lightning strike, rockfall, poison cloud,
 *   tied to its element — an area effect with a telegraph; the
 *   page deals the damage if the hunter is still inside it.
 * melee: contact claws/bites at STRIKE_R (2.6 m).
 * short-range: a lunge/breath/sweep out to 5 m — past contact,
 *   short of ranged. Distinct from melee by that band. */
export const ARCHETYPES = {
  ranged: { range: 22, hazard: false },
  environmental: { range: 18, hazard: true, hazardR: 3.5, telegraph: 0.9 },
  melee: { range: 2.6, hazard: false },
  'short-range': { range: 5, hazard: false },
};

export const TYPES_BY_ELEMENT = {};
for (const [key, t] of Object.entries(MONSTER_TYPES)) {
  // Dragons are NOT in the blanket tables — they are rare, and
  // spawn through their own pass in spawnField (3 of each).
  if (t.dragon) continue;
  (TYPES_BY_ELEMENT[t.element] = TYPES_BY_ELEMENT[t.element] || []).push(key);
}

/* THE DROP-IN CONTRACT. Tripo GLBs land at these public paths
 * (full-bodied, rigged) — one path per monster SLOT, so the
 * mapping never assigns a model name to a slot: the slot key IS
 * the path stem, and the separate Tripo matching task decides
 * which model file fills it. GLB-ONLY (2026-10-26 rework):
 * there is no procedural figure builder anymore — a monster
 * renders if and only if its GLB loads, and spawnField only
 * spawns families whose GLB is placed (models.js). Dragons
 * keep their named seats; Korus has his own seat at the bottom. */
export const MONSTER_MODELS = {};
for (const key of Object.keys(MONSTER_TYPES)) {
  MONSTER_MODELS[key] = { url: `/models/hollow-earth/${key}.glb`, height: MONSTER_TYPES[key].scaleM };
}
export const KORUS_MODEL = { url: '/models/hollow-earth/korus.glb', height: 12 };

export const ELEMENT_COLORS = {
  acid: 0x8fd43a, fire: 0xff6a22, lightning: 0xffe14d,
  poison: 0xc06ae0, shadow: 0x8a8a9a, sand: 0xe8c87a, frost: 0x9fd8e8,
};

/* ---------------- ELEMENTAL SECONDARIES (WS6, 2026-11-16) ----------------
 * Merlin ordered typed damage (Nov 16 ~01:34): "the damage type
 * should match their element." Each element gets ONE secondary
 * on its hit/hazard, on top of the hit's own dmg (family dmg
 * 11–20 stands, untouched). Numbers are the worker's call —
 * Merlin ordered typed damage, not these numbers — chosen so
 * the secondary is felt but never exceeds the hit that
 * delivered it.
 *   fire      BURN  5/s x 3 s (hit + 15)
 *   lightning BURN  existing aura law ONLY (8 + 6/s x 3 s, aura
 *             strikes only — archetype hits do NOT light a burn,
 *             or one element would double-dip; auraOnly: true,
 *             numbers delegated to lib/lightning-aura.js, never
 *             re-typed here)
 *   acid      CORROSIVE POOL 4/s while standing in a 3.5 m pool,
 *             4 s life (hit + up to 16 if the hunter stands in it)
 *   poison    VENOM 4/s x 5 s (hit + 20 over 5 s) — ships with NO
 *             live deliverer (0 placed poison families); the code
 *             must not crash on an element with no monsters, and
 *             it cannot: secondaries ride hit events only placed
 *             families emit
 *   frost     CHILL walker speed x0.7 for 3 s + 2/s chip (hit + 6)
 *             — x0.7 is the built+tested aura value
 *             (elemental-aura.js FROST_CHILL_FACTOR), NOT the
 *             audit draft's x0.6: one number everywhere.
 *   shadow    DIM haze dome to full (grey 0x5a5a66, max 0.30) 4 s
 *   sand      GUST sand-tinted haze (0xc2a15e, max 0.35) 2.5 s
 * Rules R1–R7 (audit §4.1): one funnel, shield-first (every
 * secondary routes through applyDamage); one DoT slot,
 * refresh-not-stack, higher dps wins (fire/lightning/poison/
 * frost-chip share it); pools positional, higher-dps-wins;
 * timers run in The Haven, damage/effects do not (no instant
 * cleanse); hunter-only (monster-vs-monster stays aura-only);
 * Korus stays flat (his hits carry no element, so
 * secondaryFor returns null — no entry, documented as exempt);
 * Ghorrum is not a monster record and never touches this.
 * Shield absorbs secondary damage first (applyDamage is
 * shield-first — kept for ALL secondaries, no bypass anywhere). */

export const ELEMENT_SECONDARY = Object.freeze({
  fire: Object.freeze({ kind: 'burn', dps: 5, seconds: 3 }),
  lightning: Object.freeze({ kind: 'burn', dps: BURN_DPS, seconds: BURN_SECONDS, auraOnly: true }),
  acid: Object.freeze({ kind: 'pool', dps: 4, seconds: 4, radius: 3.5 }),
  poison: Object.freeze({ kind: 'venom', dps: 4, seconds: 5 }),
  frost: Object.freeze({ kind: 'chill', dps: 2, seconds: 3, speedFactor: 0.7 }),
  shadow: Object.freeze({ kind: 'dim', dps: 0, seconds: 4, color: 0x5a5a66, max: 0.30 }),
  sand: Object.freeze({ kind: 'gust', dps: 0, seconds: 2.5, color: 0xc2a15e, max: 0.35 }),
});

/** The secondary row for an element + event kind, or null.
 * eventKind: 'hit' | 'hazard' | 'aura'. Lightning is aura-only:
 * an archetype hit or hazard from a lightning monster lights no
 * burn (the aura is lightning's secondary). Unknown elements,
 * Korus ('korus' has no element) and Ghorrum never return a row. */
export function secondaryFor(element, eventKind = 'hit') {
  if (!element || !ELEMENT_SECONDARY[element]) return null;
  const row = ELEMENT_SECONDARY[element];
  if (row.auraOnly && eventKind !== 'aura') return null;
  return row;
}

/** Light the single DoT slot (R2): refresh the duration, take
 * the higher of the two dps values, never stack a second tick. */
function lightDot(h, element, dps, seconds) {
  const cur = h.dotRemainingS > 0 ? (h.dotDps || 0) : 0;
  if (dps >= cur) { h.dotDps = dps; h.dotElement = element; }
  h.dotRemainingS = seconds;
}

/**
 * Apply a hit/hazard/aura secondary to a hunter record (mutates
 * h, returns what the caller must still do, or null). The page
 * owns positions: an acid return means "leave a pool" — the
 * caller places it at the hunter (hit) or at the hazard (hazard).
 * Timers are ms timestamps (slowUntil/dimUntil/gustUntil); the
 * DoT rides the seconds countdown, like the old burn fields.
 * Safe on a fresh hunter (undefined fields read as 0).
 */
export function applyHitSecondary(h, element, eventKind = 'hit', nowMs = Date.now()) {
  if (!h || !element) return null;
  const sec = secondaryFor(element, eventKind);
  if (!sec) return null;
  if (sec.kind === 'burn' || sec.kind === 'venom') {
    lightDot(h, element, sec.dps, sec.seconds);
    return { kind: sec.kind };
  }
  if (sec.kind === 'chill') {
    h.slowUntil = nowMs + sec.seconds * 1000;
    h.slowFactor = sec.speedFactor;
    // The 2/s chip rides the same DoT slot — but only if it is
    // the strongest DoT running (higher-dps-wins); a fire burn
    // already ticking keeps its dps, the chill still slows.
    if ((h.dotRemainingS > 0 ? (h.dotDps || 0) : 0) <= sec.dps) {
      lightDot(h, element, sec.dps, sec.seconds);
    }
    return { kind: 'chill' };
  }
  if (sec.kind === 'pool') {
    return { kind: 'pool', radius: sec.radius, dps: sec.dps, seconds: sec.seconds };
  }
  if (sec.kind === 'dim') {
    h.dimUntil = nowMs + sec.seconds * 1000;
    return { kind: 'dim' };
  }
  if (sec.kind === 'gust') {
    h.gustUntil = nowMs + sec.seconds * 1000;
    return { kind: 'gust' };
  }
  return null;
}

/** One DoT tick on a hunter record: returns the damage to route
 * through applyDamage (shield-first, by the caller), 0 when no
 * DoT runs. The caller gates on !isInBase — this helper only
 * counts the timer down, it never decides sanctuary. */
export function tickHunterDot(h, dt) {
  if (!h || !(h.dotRemainingS > 0)) return 0;
  const s = Math.min(Math.max(dt || 0, 0), h.dotRemainingS);
  const dmg = (h.dotDps || 0) * s;
  h.dotRemainingS = Math.max(0, h.dotRemainingS - s);
  if (h.dotRemainingS <= 0) { h.dotDps = 0; h.dotElement = null; }
  return dmg;
}

/** Walker speed factor for a monster slowed by a frost bolt (1 when no chill runs). */
export function monsterSlowFactor(m, nowMs = Date.now()) {
  if (!m || !(m.slowUntil > nowMs)) return 1;
  return m.slowFactor || 0.7;
}

/** True while a monster is blinded by a shadow/sand bolt. */
export function isMonsterBlinded(m, nowMs = Date.now()) {
  return Boolean(m && m.blindUntil && m.blindUntil > nowMs);
}

/* ---------------- PLAYER BOLT SECONDARIES (Phase 2, Nov 24) ----------------
 * The hunter's bolt carries an element only when ARMED (the
 * trade panel arms it with one of the 7 elements — a free
 * loadout choice, device-local, elemental-orbs.js). An armed
 * ranged strike lights the same secondary the element lights on
 * the hunter — same numbers from ELEMENT_SECONDARY, same
 * one-slot law — on the MONSTER it hits. Melee stays flat steel:
 * the bolt is the elemental carrier, and the task names the bolt.
 * Korus is exempt (damageKorus never calls this). Monster-vs-
 * monster is untouched: aura burns still own the slot through
 * applyMonsterAuraHit, and a player application only wins it
 * when its dps is higher (refresh-not-stack, higher-dps-wins —
 * the hunter-side R2 law, mirrored). Lightning's auraOnly rule
 * does NOT apply here: it bars monster archetype hits from
 * double-dipping with the aura, and the player's bolt is not
 * the aura — so an armed lightning bolt burns 6/s x 3 s like
 * the aura's own numbers, read from the same table, never
 * re-typed.
 *   fire / lightning  burn in the monster's one DoT slot
 *   poison            venom in the same slot (4/s x 5 s)
 *   frost             chill: slow x0.7 for 3 s + 2/s chip
 *   acid              corrosion in the slot (4/s x 4 s, the pool
 *                     numbers — a moving monster walks out of a
 *                     static pool in a step, so the corrosive
 *                     rides the slot; the page still leaves a
 *                     real pool at the strike point)
 *   shadow / sand     BLIND: the monster loses the hunter for
 *                     the dim/gust duration (4 s / 2.5 s)
 * A DoT kill by the player's bolt pays like a player kill:
 * tickMonsterBurn marks 'combat' with no killer when
 * dotByPlayer is set, so the page's kill rewards + orb drop run
 * — an aura burn killing the same slot still marks 'predation'
 * to its striker. */
export function applyPlayerBoltSecondary(m, element, nowMs = Date.now()) {
  if (!m || m.dead || !element || !ELEMENT_SECONDARY[element]) return null;
  const sec = ELEMENT_SECONDARY[element];
  if (sec.kind === 'dim' || sec.kind === 'gust') {
    m.spotted = false;
    m.target = null;
    m.state = 'idle';
    m.unseenT = 0;
    m.blindUntil = nowMs + sec.seconds * 1000;
    return { kind: 'blind', seconds: sec.seconds };
  }
  if (sec.kind === 'chill') {
    m.slowUntil = nowMs + sec.seconds * 1000;
    m.slowFactor = sec.speedFactor;
    if ((m.burnRemainingS > 0 ? (m.burnDps || 0) : 0) <= sec.dps) {
      m.burnDps = sec.dps;
      m.burnRemainingS = sec.seconds;
      m.dotElement = element;
      m.dotByPlayer = true;
      m.lastAuraStrikerId = null;
    }
    return { kind: 'chill', seconds: sec.seconds };
  }
  // burn / venom / pool: the monster's one DoT slot, higher
  // dps wins, refresh-not-stack. An aura burn already running
  // stronger keeps the slot — the player's application then
  // lights nothing and owns nothing.
  if ((m.burnRemainingS > 0 ? (m.burnDps || 0) : 0) <= sec.dps) {
    m.burnDps = sec.dps;
    m.burnRemainingS = sec.seconds;
    m.dotElement = element;
    m.dotByPlayer = true;
    m.lastAuraStrikerId = null;
  }
  return { kind: sec.kind, dps: sec.dps, seconds: sec.seconds, ...(sec.kind === 'pool' ? { radius: sec.radius } : {}) };
}

/** Walker speed factor from a frost chill (1 when no chill runs).
 * The page multiplies the sphere step's speed line by this; inside
 * The Haven the caller passes 1 (suppression, R4). */
export function chillFactorFor(h, nowMs = Date.now()) {
  if (!h || !(h.slowUntil > nowMs)) return 1;
  return h.slowFactor || 0.7;
}

/** Clear every secondary on a hunter record (death-respawn: the
 * hunter wakes at The Haven whole, not burning). Also clears the
 * legacy burn fields, so no stale burn survives the rename. */
export function clearHunterSecondaries(h) {
  if (!h) return h;
  h.dotElement = null;
  h.dotDps = 0;
  h.dotRemainingS = 0;
  h.burnDps = 0;
  h.burnRemainingS = 0;
  h.slowUntil = 0;
  h.slowFactor = 1;
  h.dimUntil = 0;
  h.gustUntil = 0;
  return h;
}

/** Highest live pool dps at (x, z): standing in two pools deals
 * the higher pool's dps only (R3). Expired pools deal nothing. */
export function poolDpsAt(pools, x, z, nowMs = Date.now()) {
  let best = 0;
  for (const p of pools || []) {
    if (!p || p.until <= nowMs) continue;
    if (Math.hypot(x - p.x, z - p.z) <= p.radius) best = Math.max(best, p.dps || 0);
  }
  return best;
}

/** Drop expired pools (pure — returns a new array). */
export function prunePools(pools, nowMs = Date.now()) {
  return (pools || []).filter((p) => p && p.until > nowMs);
}

/** The active secondary for the HUD pill, or null. Priority is
 * the ticking DoT, then chill, dim, gust. Seconds are whole
 * seconds remaining (ceiling, so a 2.1 s burn reads "3 s" until
 * its last second). */
export function activeSecondary(h, nowMs = Date.now()) {
  if (!h) return null;
  if (h.dotRemainingS > 0 && h.dotElement) {
    const icon = { fire: '🔥', lightning: '🔥', poison: '🧪', frost: '❄️' }[h.dotElement] || '🔥';
    const label = { fire: 'burn', lightning: 'burn', poison: 'venom', frost: 'chill' }[h.dotElement] || 'burn';
    return { icon, label, seconds: Math.ceil(h.dotRemainingS) };
  }
  if (h.slowUntil > nowMs) return { icon: '❄️', label: 'chill', seconds: Math.ceil((h.slowUntil - nowMs) / 1000) };
  if (h.dimUntil > nowMs) return { icon: '🌫️', label: 'dim', seconds: Math.ceil((h.dimUntil - nowMs) / 1000) };
  if (h.gustUntil > nowMs) return { icon: '💨', label: 'gust', seconds: Math.ceil((h.gustUntil - nowMs) / 1000) };
  return null;
}

/* ---------------- THE SAFE BASE (Merlin, 2026-10-24) ----------------
 * The Haven: a sanctuary zone where the hunter CANNOT die. No
 * monster spawns inside it, no monster damage lands inside it,
 * and any chase breaks at its boundary. This is where hunters
 * go to log off or take a break. Logging off anywhere in the
 * realm returns the hunter HERE on next entry (the realm's
 * return point, persisted by data.js). Dying in the realm also
 * respawns here — JUDGMENT CALL, stated plainly: the base is
 * the realm's one safe point, so death returns the hunter to
 * it with full HP, kills and shield kept (death costs progress
 * nowhere; the realm is hard enough without a death tax).
 * SPAWN-TO-BASE: a teleport back here at any time, even
 * mid-danger, no cost, with a 10 s anti-spam cooldown
 * (judgment call — short enough to never trap a retreat, long
 * enough that teleport-dodging can't be spammed).
 * PHASE 2c (Nov 24): The Haven is now the FIRST of fourteen
 * safe zones (sanctuary.js SAFE_ZONES) — the sanctuary law
 * below is unchanged, it simply holds everywhere a zone
 * stands. SAFE_BASE and isInBase keep their old Haven-only
 * meanings (trade + return point live here, and only here);
 * isInSanctuary is the general predicate. */
export const SAFE_BASE = HAVEN_ZONE;
export const BASE_TELEPORT_COOLDOWN_S = 10;

export function isInBase(x, z) {
  return isInsideZone(x, z, SAFE_BASE);
}

export function canTeleport(lastTeleportMs, nowMs) {
  if (lastTeleportMs == null) return true;
  return nowMs - lastTeleportMs >= BASE_TELEPORT_COOLDOWN_S * 1000;
}

/* HABITAT-DRIVEN SPAWN (monster-first): the field is built from
 * the families, in their habitat bands — never the other way
 * round. PLACED-ONLY (2026-10-26 rework): the field contains
 * ONLY families with a real rigged GLB on disk (models.js
 * PLACED_FIELD_KEYS). A family with no GLB does not spawn at
 * all — no stand-in, no borrowed band, no invisible attacker —
 * and it returns automatically when its Tripo re-send lands.
 * The caller passes opts.habitatAt, a reader returning
 * the habitat band id at a point (zone.js passes the biome
 * field's dominant band). Two passes over the blanket field:
 *   PASS 1 — GUARANTEE: two of every PLACED regular family,
 *     sampled inside its own habitat band, so no placed family
 *     is ever missing from the world by sampling luck.
 *   PASS 2 — FILL: random points up to `count`, each filled
 *     with a random PLACED family of the band it lands in. A
 *     band with no placed family (today: poison) is skipped
 *     outright — that band stands empty of monsters, dressed
 *     by its light and terrain, until its families land.
 * Dragons keep their own rare pass: exactly 3 of each PLACED
 * dragon, sampled inside the dragon's habitat band (today only
 * Stormwing: cinder-dragon and muse-dragon GLBs are truncated).
 * The sanctuary exclusion (every safe zone + any structure
 * rings the caller passes in opts.exclusionRings) and the
 * spawn-clear radius apply to every pass. A legacy
 * opts.elementAt reader is still honoured
 * (mapped element → primary band) so older callers keep
 * working; a family whose band never matches a degenerate
 * reader falls back to its band's anchor, jittered — anchors
 * sit far from spawn and the Haven by construction, so the
 * guarantee still holds. */
const ELEMENT_PRIMARY_HABITAT = {
  acid: 'acid', fire: 'fire', lightning: 'lightning',
  poison: 'poison', shadow: 'shadow', sand: 'sand', frost: 'frost',
};

export function spawnField(seed, opts = {}) {
  const rng = mulberry32(seed);
  // Full-world field (2026-11-16): 300 monsters over r540 —
  // the disc grew 340 → 600 m, so the old 150 over r280 would
  // leave the outer ring empty. Density is ~half the old
  // field's (area grew 3.7x, count 2x); records are cheap
  // data and only monsters within ACTIVATE_R 110 m of the
  // hunter get figures, so the streaming budget is unchanged.
  const count = opts.count || 300;
  const radius = opts.radius || 540;
  const habitatAt = opts.habitatAt
    || (opts.elementAt
      ? (x, z) => ELEMENT_PRIMARY_HABITAT[opts.elementAt(x, z)] || 'sand'
      : () => Object.keys(FAMILIES_BY_HABITAT)[(rng() * Object.keys(FAMILIES_BY_HABITAT).length) | 0]);
  const records = [];
  const clearOfSpawn = (x, z) => Math.hypot(x - WORLD_SPAWN.x, z - WORLD_SPAWN.z) >= SPAWN_CLEAR_R;
  // Phase 2c: the exclusion is every sanctuary, not just The
  // Haven — no monster spawns inside any safe zone, and none
  // inside a caller-supplied structure ring either (the zone
  // passes the landmark rings through opts.exclusionRings).
  // The +10 m margin keeps a spawn off the ring itself.
  const clearOfSanctuary = (x, z) => {
    for (const zone of SAFE_ZONES) {
      if (Math.hypot(x - zone.x, z - zone.z) < zone.r + 10) return false;
    }
    const rings = opts.exclusionRings || [];
    for (const ring of rings) {
      if (ring && Math.hypot(x - ring.x, z - ring.z) < ring.r + 10) return false;
    }
    return true;
  };
  const samplePoint = () => {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  };
  // PASS 1 — guarantee: two of every PLACED regular family, in-band.
  // (Slot families + batch-4 extra families alike: same rule.)
  // Unplaced families are skipped entirely — no stand-in, no record.
  for (const key of Object.keys({ ...MONSTER_FAMILIES, ...EXTRA_FAMILIES }).filter((k) => PLACED_FIELD.has(k))) {
    const fam = key in MONSTER_FAMILIES ? MONSTER_FAMILIES[key] : EXTRA_FAMILIES[key];
    let placed = 0;
    let guard = 0;
    while (placed < 2 && guard++ < 400) {
      const { x, z } = samplePoint();
      if (!clearOfSpawn(x, z) || !clearOfSanctuary(x, z)) continue;
      if (habitatAt(x, z) !== fam.habitat) continue;
      records.push({ id: `m-${records.length}`, type: key, element: fam.element, x, z });
      placed++;
    }
    // Degenerate reader fallback: the band's anchor, jittered.
    // Phase 2c: seven of the eight band anchors now sit at safe-
    // zone centres, so the old ±10 m jitter would spawn inside
    // a sanctuary — the fallback steps 35–50 m out instead
    // (clear of a zone's r 24 + 10 m margin) and verifies the
    // landing is clear of every sanctuary and of spawn.
    while (placed < 2) {
      const anchor = (BIOMES[fam.habitat] || {}).anchor || { x: 0, z: 0 };
      let fx = anchor.x;
      let fz = anchor.z;
      let tries = 0;
      do {
        const a = rng() * Math.PI * 2;
        const rr = 35 + rng() * 15;
        fx = anchor.x + Math.cos(a) * rr;
        fz = anchor.z + Math.sin(a) * rr;
        tries++;
      } while (tries < 20 && (!clearOfSanctuary(fx, fz) || !clearOfSpawn(fx, fz)));
      records.push({
        id: `m-${records.length}`, type: key, element: fam.element,
        x: fx, z: fz,
      });
      placed++;
    }
  }
  // PASS 2 — fill to count with band-local PLACED families. A
  // band with no placed family (today: poison) is skipped
  // outright — that band stands empty of monsters rather than
  // borrowing a family from another band.
  let guard = 0;
  while (records.length < count && guard++ < count * 40) {
    const { x, z } = samplePoint();
    if (!clearOfSpawn(x, z) || !clearOfSanctuary(x, z)) continue;
    const habitat = habitatAt(x, z);
    const types = (FAMILIES_BY_HABITAT[habitat] || []).filter((k) => PLACED_FIELD.has(k));
    if (types.length === 0) continue;
    const type = types[(rng() * types.length) | 0];
    records.push({ id: `m-${records.length}`, type, element: MONSTER_TYPES[type].element, x, z });
  }
  // DRAGON PASS — rare by design: exactly 3 of each PLACED
  // dragon, each placed where its habitat band holds (same
  // exclusions). Unplaced dragons (today: cinder, muse) skip.
  for (const dtype of DRAGON_TYPES) {
    if (!PLACED_FIELD.has(dtype)) continue;
    const habitat = MONSTER_TYPES[dtype].habitat;
    let placed = 0;
    let guard2 = 0;
    while (placed < 3 && guard2++ < 400) {
      const { x, z } = samplePoint();
      if (!clearOfSpawn(x, z) || !clearOfSanctuary(x, z)) continue;
      if (habitatAt(x, z) !== habitat) continue;
      records.push({ id: `m-${records.length}`, type: dtype, element: MONSTER_TYPES[dtype].element, x, z });
      placed++;
    }
  }
  return records;
}

export function createMonster(record, rng, nowMs = Date.now()) {
  const stats = MONSTER_TYPES[record.type];
  const rand = rng || Math.random;
  // Seeded mid-life birth (agents workstream, Nov 16 ~02:31):
  // the field is already mid-life on entry — age 0..90% of the
  // family's lifespan, hashed from type+id so the same slot
  // always draws the same birth — and generation 0. A generation
  // born by respawn starts at age 0 (respawnMonster resets
  // birthMs); the lifespan rule is monster-life.js
  // lifespanDaysFor (dragon 420 d, HP-band below that).
  const lifespanDays = lifespanDaysFor(stats);
  return {
    ...record,
    stats,
    hp: stats.hp,
    birthMs: birthMsFor(record.type, record.id, lifespanDays, nowMs),
    generation: 0,
    lifespanDays,
    state: stats.attitude === 'ambush' ? 'ambush' : 'idle',
    yaw: 0,
    faceYaw: rand() * Math.PI * 2, // the direction it watches
    spotted: false, // two-way hunt: unspotted monsters do not aggro
    unseenT: 0,
    target: null,
    attackCd: 0,
    hazardCd: 0,
    auraCd: 0, // lightning-aura streak cooldown, player target (1.5 s, STRIKE_INTERVAL_S)
    auraCdPrey: 0, // prey-streak cooldown: one streak per 1.5 s per TARGET per source
    preyTarget: null, // monster prey id this carrier is chasing (stepMonster sets it)
    dueling: null, // rival monster id this carrier is duelling this tick
    deathCause: null, // 'combat' | 'predation' | 'territorial-duel' once dead
    killerId: null, // monster id that killed it (predation / duel); null for player kills
    diedAtMs: null,
    respawnAtMs: null, // diedAtMs + RESPAWN_S * 1000 once dead
    lastAuraStrikerId: null, // who lit the current burn (burn kills inherit it)
    burnDps: 0, // aura-burn from another monster's streak (monster-vs-monster)
    burnRemainingS: 0,
    chargeT: 0,
    dead: false,
    active: false,
  };
}

export const DEATH_CAUSES = ['age', 'combat', 'predation', 'territorial-duel'];
export const TERRITORY_R_M = 50; // J2's duel radius, adopted verbatim
export const PREY_STALK_R_M = 140; // J2's stalk radius, adopted verbatim
const SIGHT_R = 40;
const SIGHT_HALF_ANGLE = 0.96; // ±55° cone, ME hunt convention
const SIGHT_COS = 0.5736;
const AMBUSH_R = 10;
const PROXIMITY_R = 8; // spotted regardless of facing or cover
const HEARING_R = 30; // loud actions draw nearby monsters
export const GIVE_UP_S = 20; // JUDGMENT CALL: 20 s unseen and the
// monster gives up the chase and returns to its roam — long enough
// to run a real hunt at the new 40 m sight range, short enough
// that a lost trail actually goes cold. Prey chases have NO
// unseen timer at all (tracked by position, not sight).

/* SENSES (two-way hunt, ME hunt.js pattern adapted): monsters do
 * NOT aggro blindly. A monster hunts the player once it SPOTS
 * them — sight cone (range + angle, blocked by terrain
 * line-of-sight via opts.losClear), hearing (a loud action at
 * opts.noise draws monsters within HEARING_R), or close
 * proximity. Ambushers are the exception: they ignore sight and
 * hearing and wait in their biome's hazards until the hunter
 * closes to AMBUSH_R (or hurts them). On spotting, the monster
 * chases and attacks with its archetype. Lose sight for
 * GIVE_UP_S and it returns to its roam. Chases break at a
 * sanctuary boundary (opts.inBase): the hunter inside any safe
 * zone is untouchable — hunting monsters drop the chase
 * outright. (Phase 2c: inBase used to mean "inside The Haven";
 * it now means "inside any sanctuary zone".)
 * opts.quiet (the hunter's quiet factor, 1 = normal) scales the
 * sight and hearing radii down for quiet hunters.
 * opts.others — the field's monster records: the aura's
 * monster-prey list (Korus/Ghorrum are never in it, and are
 * refused as prey outright — see isMonsterPreyTarget).
 * opts.sanctuaryRings — the structure rings (zone.js): prey
 * standing inside one is not aura-struck, like prey inside a
 * safe zone. The player case needs no list: opts.inBase
 * already means "the hunter stands inside any sanctuary". */
export function stepMonster(m, dt, player, rng, opts = {}) {
  if (m.dead) return [];
  const events = [];
  // A burn lit by another monster's aura-strike keeps eating
  // until it runs out — ticked here, wherever the AI runs.
  if (tickMonsterBurn(m, dt)) {
    events.push({ kind: 'monster-killed', id: m.id, cause: m.deathCause || 'predation', killerId: m.killerId || null });
    return events; // the burn finished it — no further AI this tick
  }
  // --- AGE DEATH (agents workstream, Nov 16 ~02:31) ---
  // The life line's own clock: birth + lifespan (monster-life.js
  // ageDeathDue). A monster whose seeded age runs out dies of
  // age — cause 'age', the same monster-killed event / remains /
  // 45 s next-generation path as every other death, so the zone
  // needs no new hook: it already forwards monster-killed and
  // respawns at respawnAtMs. The burn above wins ties (a burn
  // already killing this tick keeps 'predation'). Mounts never
  // reach stepMonster from the zone, and the guard covers direct
  // callers too. Sanctuary does not stop old age — The Haven
  // protects from damage, not from a lifespan ending. opts.nowMs
  // pins the clock for tests; live callers use Date.now().
  const nowMs = opts.nowMs != null ? opts.nowMs : Date.now();
  if (!m.mounted && ageDeathDue(m, nowMs)) {
    markMonsterDead(m, 'age', null, nowMs);
    events.push({ kind: 'monster-killed', id: m.id, cause: 'age', killerId: null });
    return events;
  }
  m.attackCd = Math.max(0, m.attackCd - dt);
  m.hazardCd = Math.max(0, (m.hazardCd || 0) - dt);
  m.auraCd = Math.max(0, (m.auraCd || 0) - dt);
  m.auraCdPrey = Math.max(0, (m.auraCdPrey || 0) - dt);
  m.dueling = null; // duels are per-tick: set again below only while duelling
  const quiet = opts.quiet != null ? opts.quiet : 1;
  const sightR = SIGHT_R * quiet;
  const hearR = HEARING_R * quiet;
  const losClear = opts.losClear || (() => true);

  const dx = player.x - m.x;
  const dz = player.z - m.z;
  const dist = Math.hypot(dx, dz) || 0.001;

  // Sanctuary break: inside any safe zone the hunt ends, outright.
  if (opts.inBase) {
    if (m.spotted) { m.spotted = false; m.state = 'idle'; m.target = null; }
    return events;
  }

  // --- ELEMENTAL AURA-STRIKE (Merlin, Nov 16 ~00:11 lightning /
  // Nov 16 ~01:33-01:34 all seven elements: "give each monster
  // its own element and make them be the source of their
  // elements"). The aura table is elemental-aura.js ELEMENT_AURA
  // — one row per element (radius, hit, DoT, secondary, colour);
  // the lightning row DELEGATES to lib/lightning-aura.js (59 m
  // aura, 8 hit + 6/s burn for 3 s — Merlin's numbers, never
  // re-typed here). The aura is the monster's element, NOT a
  // hunt decision: it fires whenever the monster is alive +
  // active and a target stands inside its element's radius,
  // spotted or not — so this branch sits BEFORE the
  // spotting/roam returns below.
  // MONSTER-VS-MONSTER (Merlin, Nov 16 ~01:02; savagery step 5,
  // Nov 16 ~01:33): the player is struck first, always — the
  // element is never softened against the user. The nearest
  // monster prey inside the aura is struck on the SAME tick, on
  // its own 1.5 s cooldown (auraCdPrey) — the old player-first
  // SUPPRESSION (prey only when the player stood outside the
  // aura) is gone; what stays is player-first ORDER. Prey comes
  // from opts.others — the field's monster records; Korus and
  // Ghorrum are never prey, refused outright. The event carries
  // `target`: 'player' or the prey's monster id, so the zone can
  // route the damage to the right victim. The event also carries
  // `secondary` (burn / pool / dot / gloom / veil / chill — the
  // ELEMENT_AURA row's secondary) and `color` (the lightning
  // colour object for lightning, the numeric element colour for
  // the other six).
  // It does NOT replace the archetype attack (separate cooldown,
  // separate event kind): a monster in range may both hit and
  // aura-strike on one tick. Lightning dragons get RED streaks
  // (aura kind 'dragon'); lightning non-dragons get WHITE-YELLOW
  // (aura kind 'lightning-monster'); the fire and shadow dragons
  // wear their own element's colour (the ELEMENT_AURA rule —
  // only lightning rows carry the lightningColorFor colour).
  // Mounted monsters never aura-strike —
  // the zone skips their AI entirely, and this guard covers
  // direct stepMonster callers too. Korus keeps his own boss
  // mechanics (stepKorus, never stepMonster) and Ghorrum is not
  // a monster record, so neither can reach this branch.
  // Sanctuary (inBase) returns above, so no streak lands inside
  // any safe zone — and the prey guard above refuses prey
  // standing inside one. Distance is the same 2D ground distance the
  // senses use. An unknown element has no ELEMENT_AURA row and
  // never fires.
  // The aura kind is shared by the strike branch below and the
  // duel / prey-hunt branches after spotting: dragons ('dragon',
  // red) and lightning non-dragons ('lightning-monster',
  // white-yellow) are the lightning carriers — the duel and the
  // prey-HUNT stay carrier-only (WS3 savagery law); only the
  // aura strike itself is generalised to all seven elements.
  const auraKind = m.stats && m.stats.dragon
    ? 'dragon'
    : (m.stats && m.stats.element === 'lightning' ? 'lightning-monster' : null);
  const auraRow = ELEMENT_AURA[(m.stats && m.stats.element) || m.element] || null;
  if (!m.mounted && (m.active !== false || opts.farSlice)) {
    if (auraRow) {
      // Lightning keeps the shared-law colour object (red for
      // dragons, white-yellow otherwise); every other element
      // carries its numeric ELEMENT_AURA colour — including the
      // fire/shadow dragons, whose streaks wear their element.
      const color = auraRow.element === 'lightning' && auraKind
        ? lightningColorFor(auraKind)
        : auraRow.color;
      if (color != null) {
        // TWO INDEPENDENT CHECKS, one streak per 1.5 s per TARGET
        // per source: the player is struck first in the same tick
        // (ordering, never suppression), and the nearest prey
        // inside the element's radius is struck on the same tick
        // on its own cooldown (auraCdPrey). The global
        // cross-source per-target gate is HELD for Merlin's word
        // and is NOT built here — a victim can still take one
        // streak per 1.5 s from EACH carrier.
        if (dist <= auraRow.radiusM && m.auraCd <= 0) {
          m.auraCd = STRIKE_INTERVAL_S;
          events.push({
            kind: 'aura-strike', element: m.element, from: m.id, target: 'player',
            dmg: auraRow.hit, burnDps: auraRow.dps, burnSeconds: auraRow.seconds,
            secondary: auraRow.secondary,
            color,
          });
        }
        if ((m.auraCdPrey || 0) <= 0) {
          const prey = nearestMonsterPrey(m, opts.others, auraRow.radiusM);
          // Phase 2c: no aura damage inside a sanctuary — a prey
          // monster standing inside any safe zone (or inside a
          // structure ring the zone passes in
          // opts.sanctuaryRings) is not struck. The player case
          // is already covered by the inBase return above.
          const preyInSanctuary = prey
            && (isInSanctuary(prey.target.x, prey.target.z)
              || isInsideAnyRing(prey.target.x, prey.target.z, opts.sanctuaryRings || []));
          if (prey && !preyInSanctuary) {
            m.auraCdPrey = STRIKE_INTERVAL_S;
            events.push({
              kind: 'aura-strike', element: m.element, from: m.id, target: prey.target.id,
              dmg: auraRow.hit, burnDps: auraRow.dps, burnSeconds: auraRow.seconds,
              secondary: auraRow.secondary,
              color,
            });
          }
        }
      }
    }
  }

  // --- spotting (uses the facing BEFORE this tick's movement) ---
  const isAmbusher = m.stats.attitude === 'ambush';
  // BLIND (player bolt, shadow/sand): a blinded monster cannot
  // spot the hunter — sight, hearing and proximity all stay shut
  // until blindUntil lapses — and a spotted monster loses the
  // hunt the moment the blind lands. Prey hunts are position-
  // tracked, not sight, so they are untouched by this.
  const blinded = isMonsterBlinded(m, nowMs);
  if (blinded && m.spotted) { m.spotted = false; m.state = 'idle'; m.target = null; m.unseenT = 0; }
  if (!blinded && !m.spotted) {
    let seen = false;
    let via = null;
    if (dist <= PROXIMITY_R) { seen = true; via = 'proximity'; }
    else if (!isAmbusher && dist <= sightR) {
      const toPlayer = Math.atan2(dx, dz);
      let da = toPlayer - m.faceYaw;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) <= SIGHT_HALF_ANGLE && losClear(m.x, m.z, player.x, player.z)) {
        seen = true; via = 'sight';
      }
    }
    if (!seen && !isAmbusher && opts.noise) {
      const nd = Math.hypot(opts.noise.x - m.x, opts.noise.z - m.z);
      if (nd <= hearR) { seen = true; via = 'hearing'; }
    }
    if (seen) {
      m.spotted = true;
      m.unseenT = 0;
      m.target = via === 'hearing' && opts.noise ? { x: opts.noise.x, z: opts.noise.z } : { x: player.x, z: player.z };
      if (m.state === 'idle') m.state = 'stalk';
      if (via === 'sight' || via === 'proximity') events.push({ kind: 'spotted', from: m.id, via });
    }
  } else if (!blinded) {
    // --- tracking: sight refreshes the trail, else it goes cold ---
    let seen = false;
    if (dist <= PROXIMITY_R) seen = true;
    else if (dist <= sightR) {
      const toPlayer = Math.atan2(dx, dz);
      let da = toPlayer - m.faceYaw;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) <= SIGHT_HALF_ANGLE && losClear(m.x, m.z, player.x, player.z)) seen = true;
    }
    if (seen) {
      m.unseenT = 0;
      m.target = { x: player.x, z: player.z };
    } else {
      m.unseenT = (m.unseenT || 0) + dt;
      if (m.unseenT >= GIVE_UP_S) {
        m.spotted = false;
        m.state = 'idle';
        m.target = null;
        return events;
      }
    }
  }

  // --- TERRITORIAL DUEL (J2 parity, savagery step 4) ---
  // Two lightning carriers (dragons count) within 50 m duel;
  // the bigger scaleM wins, ties break on a seeded hash of the
  // pair id (duelOutcome). The loser takes lethal damage ONCE —
  // deathCause 'territorial-duel', killerId the winner — and the
  // same monster-killed event as a predation death. Duels are
  // carrier-vs-carrier only; non-lightning families are prey,
  // never rivals. The outcome is symmetric, so whichever rival
  // steps first settles the pair; the dead check makes the
  // second step a no-op, never a double-kill. A duelling winner
  // keeps hunting afterwards (prey branch below).
  if (!m.mounted && auraKind && opts.others) {
    const rival = nearestDuelRival(m, opts.others, opts.farSlice);
    if (rival) {
      const outcome = duelOutcome(
        { id: m.id, scaleM: (m.stats && m.stats.scaleM) || 1 },
        { id: rival.id, scaleM: (rival.stats && rival.stats.scaleM) || 1 },
      );
      if (outcome.loserId === m.id) {
        markMonsterDead(m, 'territorial-duel', outcome.winnerId);
        events.push({ kind: 'monster-killed', id: m.id, cause: 'territorial-duel', killerId: outcome.winnerId });
        return events;
      }
      m.dueling = rival.id;
      markMonsterDead(rival, 'territorial-duel', m.id);
      events.push({ kind: 'monster-killed', id: rival.id, cause: 'territorial-duel', killerId: m.id });
    }
  }

  // --- MONSTER PREY HUNT (savagery step 3) ---
  // Lightning carriers only: when the player is NOT the current
  // target (unspotted — a spotted carrier hunts the player,
  // never prey), the carrier closes on the nearest monster prey
  // inside the 140 m stalk radius at its own speed ×1.5. The
  // chase ends when the prey dies, leaves 140 m, or the
  // carrier's aura kills it; there is NO unseen timer for prey
  // chases — prey is tracked by position, not sight, same as
  // J2's re-evaluation. Player hunt keeps absolute priority.
  // HUNGER-GATED (agents workstream, Nov 16 ~02:31; WS3 audit
  // G7's call): the chase reads the agent's hunger verdict
  // (monster-life.js hungerFor — J2's clock, 0→1 over 210 s,
  // hungry ≥ 0.72), never a second copy of the rule. A carrier
  // closes on prey only while hungry, so the field is not in
  // permanent frenzy. The player hunt above is NEVER gated, and
  // the aura strike above fires hungry or not — hunger paces
  // the CHASE only.
  if (!m.spotted && !m.mounted && auraKind && opts.others) {
    const hunger = hungerFor(m, nowMs);
    if (hunger.hungry) {
      const prey = nearestMonsterPrey(m, opts.others, PREY_STALK_R_M);
      if (prey) {
        m.preyTarget = prey.target.id;
        const pdx = prey.target.x - m.x;
        const pdz = prey.target.z - m.z;
        const pdist = Math.hypot(pdx, pdz) || 0.001;
        m.faceYaw = Math.atan2(pdx, pdz);
        const close = Math.min(m.stats.speed * monsterSlowFactor(m, nowMs) * 1.5 * dt, pdist);
        m.x += (pdx / pdist) * close;
        m.z += (pdz / pdist) * close;
        if (m.state === 'idle') m.state = 'stalk';
        return events;
      }
    }
    m.preyTarget = null;
  } else if (m.spotted) {
    m.preyTarget = null;
  }

  if (!m.spotted) {
    // Roam drift: a slow wander so the field feels alive.
    if (rng) {
      m.x += Math.sin(rng() * Math.PI * 2) * 0.4 * dt;
      m.z += Math.cos(rng() * Math.PI * 2) * 0.4 * dt;
    }
    return events;
  }

  // --- hunt movement toward the target (player or last known) ---
  const tx = (m.target || player).x;
  const tz = (m.target || player).z;
  const tdx = tx - m.x;
  const tdz = tz - m.z;
  const tdist = Math.hypot(tdx, tdz) || 0.001;
  const nx = tdx / tdist;
  const nz = tdz / tdist;
  m.faceYaw = Math.atan2(nx, nz);
  const speed = m.stats.speed * monsterSlowFactor(m, nowMs);
  const arch = ARCHETYPES[m.stats.archetype] || ARCHETYPES.melee;
  if (m.stats.archetype === 'ranged') {
    if (dist < 10) { m.x -= nx * speed * 0.6 * dt; m.z -= nz * speed * 0.6 * dt; }
  } else if (m.state === 'charge' || (m.stats.attitude === 'charge' && dist < 14)) {
    m.state = 'charge';
    m.chargeT = Math.max(0, (m.chargeT || 0) - dt);
    m.x += nx * speed * 1.7 * dt;
    m.z += nz * speed * 1.7 * dt;
  } else {
    m.x += nx * speed * dt;
    m.z += nz * speed * dt;
  }

  // --- archetype attacks (only while hunting, in band) ---
  if (m.attackCd <= 0) {
    if (arch.hazard) {
      if (dist <= arch.range && m.hazardCd <= 0) {
        m.attackCd = 1.6;
        m.hazardCd = 3.5;
        events.push({
          kind: 'hazard', element: m.element, from: m.id,
          x: player.x, z: player.z, radius: arch.hazardR,
          dmg: m.stats.dmg, telegraph: arch.telegraph,
        });
      }
    } else if (dist <= arch.range + m.stats.footprintR) {
      m.attackCd = 1.1;
      events.push({ kind: 'hit', element: m.element, dmg: m.stats.dmg, from: m.id, archetype: m.stats.archetype });
    }
  }
  return events;
}

export function damageMonster(m, dmg) {
  if (m.dead) return false;
  m.hp -= dmg;
  // Player kills stay 'combat' (no killerId — the hunter is the
  // killer) and respawn on the same 45 s clock as predation.
  if (m.hp <= 0) { markMonsterDead(m, 'combat', null); return true; }
  // Pain wakes an ambusher — and spots the hunter for any monster.
  m.spotted = true;
  m.unseenT = 0;
  if (m.state === 'ambush') { m.state = 'charge'; m.chargeT = 0.8; }
  return false;
}

/* ---------------- MONSTER-VS-MONSTER (Merlin, Nov 16 ~01:02) ----------------
 * "Make monsters attack each other, not just the user." The
 * attack is the aura: a live monster strikes monster prey
 * inside its own element's aura radius with its element's law
 * (lightning: 8 on the hit, 6/s burn for 3 s; the other six
 * ride their ELEMENT_AURA rows), one streak per 1.5 s per
 * target per source, player first in the same tick. The
 * prey-HUNT (closing to 140 m) and territorial duels stay
 * lightning-carrier-only (WS3 savagery law) — every element's
 * aura strikes prey in range, and any monster can BE prey.
 * Archetype attacks (hit / hazard) stay player-only; the aura
 * is the monster's attack, and the field is dense enough
 * (~150 monsters over r280) that carriers meet prey without a
 * chase.
 * KORUS and GHORRUM are EXEMPT by design and by code: Korus
 * is never a monster record (stepKorus, never stepMonster) and
 * Ghorrum is not a monster record either — and isMonsterPrey-
 * Target() refuses both shapes outright, so even a caller
 * passing them in `others` can never make them prey.
 * A monster kill by another monster pays NO hunter reward: no
 * +12 heal, no shield progress, no Korus-gate progress — the
 * campaign counts the hunter's kills only (worker's call).
 * REGENERATION (savagery step 2): a dead monster no longer
 * stays dead this session — it returns after 45 s in-slot
 * (respawnMonster), same family, near where it fell, so a
 * livelier monster-vs-monster system cannot empty the field.
 * Player kills respawn on the same clock; Korus never does. */
export function isMonsterPreyTarget(t) {
  if (!t || t.dead) return false;
  if (t.mounted) return false; // a mount is the rider's own — never prey
  if (t.type === 'korus' || t.kind === 'boss') return false; // Korus: exempt
  if (t.kind === 'watcher' || t.watcher === true) return false; // Ghorrum: exempt
  return true;
}

/** Nearest eligible monster prey inside `radiusM` (default the 59 m aura), or null. Pure.
 * The prey hunt (step 3) passes the 140 m stalk radius; the aura strike keeps 59 m. */
export function nearestMonsterPrey(m, others, radiusM = AURA_R_M) {
  let best = null;
  let bestD = Infinity;
  for (const o of Array.isArray(others) ? others : []) {
    if (!o || o.id === m.id || !isMonsterPreyTarget(o)) continue;
    if (o.active === false) continue;
    const d = Math.hypot((o.x || 0) - (m.x || 0), (o.z || 0) - (m.z || 0));
    if (d <= radiusM && d < bestD) { best = o; bestD = d; }
  }
  return best ? { target: best, distanceM: Math.round(bestD * 100) / 100 } : null;
}

/** Nearest live lightning carrier within the 50 m duel radius, or null. Pure.
 * Carrier-vs-carrier only (dragons count); mounted, dead and (unless the
 * far-slice tick is running) inactive records never duel. */
export function nearestDuelRival(m, others, farSlice) {
  let best = null;
  let bestD = Infinity;
  for (const o of Array.isArray(others) ? others : []) {
    if (!o || o.id === m.id || o.dead || o.mounted) continue;
    if (!o.stats) continue;
    const isCarrier = o.stats.dragon || o.stats.element === 'lightning';
    if (!isCarrier) continue;
    if (o.active === false && !farSlice) continue;
    const d = Math.hypot((o.x || 0) - (m.x || 0), (o.z || 0) - (m.z || 0));
    if (d <= TERRITORY_R_M && d < bestD) { best = o; bestD = d; }
  }
  return best;
}

/** Seeded duel winner (J2's duelOutcome, on scaleM — HE has no
 * per-model heightM table): bigger scaleM wins; ties break on a
 * seeded hash of the pair id. Pure and symmetric — both rivals
 * compute the same winner. */
export function duelOutcome(a, b) {
  const sa = Number((a && a.scaleM) || 1);
  const sb = Number((b && b.scaleM) || 1);
  if (sa !== sb) {
    return sa > sb
      ? { winnerId: a.id, loserId: b.id }
      : { winnerId: b.id, loserId: a.id };
  }
  const [first, second] = [String(a && a.id), String(b && b.id)].sort();
  const ids = `${first}|${second}`;
  let h = 2166136261;
  for (let i = 0; i < ids.length; i++) { h ^= ids.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296 < 0.5
    ? { winnerId: first, loserId: second }
    : { winnerId: second, loserId: first };
}

/** Shared death bookkeeping: HP 0, dead, cause + killer + diedAt
 * + the 45 s respawn clock. Every death path funnels through here
 * so the death law is one place, not three. */
function markMonsterDead(m, cause, killerId, nowMs) {
  // The Land of the Dead (Merlin, Nov 16 ~04:02): every death
  // arrives there. First death only — respawnMonster reuses this
  // record, so a second call for the same death must not re-record.
  const firstDeath = !m.dead;
  m.hp = 0;
  m.dead = true;
  m.state = 'dead';
  m.spotted = false;
  m.target = null;
  m.preyTarget = null;
  m.deathCause = cause;
  m.killerId = killerId || null;
  m.diedAtMs = nowMs != null ? nowMs : Date.now();
  m.respawnAtMs = m.diedAtMs + RESPAWN_S * 1000;
  if (firstDeath) {
    recordSoulArrival({
      kind: 'monster',
      name: (MONSTER_TYPES[m.type] && MONSTER_TYPES[m.type].name) || m.type || 'monster',
      origin: 'hollow-earth',
      diedAt: m.diedAtMs,
    });
  }
  return true;
}

/**
 * A monster-prey aura hit lands: the event's hit damage, then
 * its DoT (re)lit at the event's dps/seconds — the lightning
 * defaults (8 + 6/s x 3 s) apply when an event carries no
 * numbers, so older callers keep working. Unlike damageMonster
 * it does NOT wake the victim onto the hunter — the streak came
 * from another monster, not the player. Returns true when the
 * hit killed.
 */
export function applyMonsterAuraHit(m, ev) {
  if (!m || m.dead) return false;
  // The striker who lit this burn owns the kill if the burn
  // finishes the victim (tickMonsterBurn inherits it).
  if (ev && ev.from) m.lastAuraStrikerId = ev.from;
  // The aura takes the slot outright: a player-lit DoT running
  // here is replaced, so its kill no longer pays the hunter.
  m.dotByPlayer = false;
  m.hp = Math.max(0, (m.hp || 0) - (ev && ev.dmg != null ? ev.dmg : BURN_HIT_DMG));
  m.burnDps = ev && ev.burnDps != null ? ev.burnDps : BURN_DPS;
  m.burnRemainingS = ev && ev.burnSeconds != null ? ev.burnSeconds : BURN_SECONDS;
  if (m.hp <= 0) { markMonsterDead(m, 'predation', ev && ev.from ? ev.from : null); return true; }
  return false;
}

/** One burn tick on a monster record: the burn eats HP at burnDps. Returns true when it killed. */
export function tickMonsterBurn(m, dt) {
  if (!m || m.dead || !(m.burnRemainingS > 0)) return false;
  const s = Math.min(Math.max(dt || 0, 0), m.burnRemainingS);
  m.hp = Math.max(0, (m.hp || 0) - (m.burnDps || 0) * s);
  m.burnRemainingS = Math.max(0, m.burnRemainingS - s);
  if (m.burnRemainingS <= 0) { m.burnDps = 0; m.dotElement = null; }
  if (m.hp <= 0) {
    // A burn the hunter lit with an armed bolt pays like a
    // hunter kill ('combat', no killer); an aura burn still
    // pays predation to its striker.
    if (m.dotByPlayer) { m.dotByPlayer = false; markMonsterDead(m, 'combat', null); }
    else markMonsterDead(m, 'predation', m.lastAuraStrikerId || null);
    return true;
  }
  return false;
}

/* ---------------- REGENERATION (savagery step 2 — load-bearing) ----------------
 * RESPAWN_S = 45 finally has a reader. A dead monster returns
 * after 45 s: same slot identity (id kept, so the field count
 * never drops), same type, a new position near where it fell
 * (within ~40 m — which keeps it in its habitat band in
 * practice, since it died hunting there — clear of every
 * sanctuary and the spawn-clear radius), full HP, fresh
 * cooldowns. Korus never respawns: he is not a monster record and carries no
 * respawnAtMs. THE 45 s CLOCK IS THE DECOMPOSITION WINDOW
 * (agents workstream, Nov 16 ~02:31 — the one-death-law call):
 * J2's multi-day decomposition clock is NOT copied — Hollow
 * Earth is a session world, the field rebuilds on re-entry, so
 * a corpse cannot decompose across days. Instead the remains
 * lie for the 45 s window (the zone's remains disc fades over
 * exactly that window) and then the NEXT GENERATION is born in
 * the same slot: generation + 1, birthMs reset to the respawn
 * instant (age 0, full lifespan ahead), same family, near where
 * it fell. Age death now exists too (birth + lifespan, via
 * stepMonster) — the generation walk is what the respawn IS. */
export function respawnMonster(m, rng, nowMs = Date.now(), extraRings = []) {
  const rand = rng || Math.random;
  const maxHp = (m.stats && m.stats.hp) || 100;
  let x = m.x;
  let z = m.z;
  let guard = 0;
  do {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 40;
    x = m.x + Math.cos(a) * r;
    z = m.z + Math.sin(a) * r;
    guard++;
  } while (guard < 20 && (isInSanctuary(x, z) || isInsideAnyRing(x, z, extraRings) || Math.hypot(x - WORLD_SPAWN.x, z - WORLD_SPAWN.z) < SPAWN_CLEAR_R));
  m.x = x;
  m.z = z;
  m.hp = maxHp;
  m.dead = false;
  m.state = (m.stats && m.stats.attitude === 'ambush') ? 'ambush' : 'idle';
  m.spotted = false;
  m.unseenT = 0;
  m.target = null;
  m.preyTarget = null;
  m.dueling = null;
  m.attackCd = 0;
  m.hazardCd = 0;
  m.auraCd = 0;
  m.auraCdPrey = 0;
  m.burnDps = 0;
  m.burnRemainingS = 0;
  m.dotElement = null;
  m.dotByPlayer = false;
  m.slowUntil = 0;
  m.slowFactor = 1;
  m.blindUntil = 0;
  m.lastAuraStrikerId = null;
  m.chargeT = 0;
  m.deathCause = null;
  m.killerId = null;
  m.diedAtMs = null;
  m.respawnAtMs = null;
  m.generation = (m.generation || 0) + 1; // the next generation, same slot
  m.birthMs = nowMs; // born fresh — age 0, full lifespan ahead
  m.active = false; // re-activates by proximity in the zone loop
  return m;
}

/* ---------------- hunter rewards (Merlin, 2026-10-24) ----------------
 * KILL REWARD — every monster killed in this realm heals the
 * UNIVERSAL vitals pool by +12 (the old local hunter.hp pool is
 * deleted, Dec 21 2026 — "delete any localized hp and such").
 * 30-KILL SHIELD — at every 30-kill milestone the universal
 * shield refills to its mined max. If no shield upgrade has
 * been mined yet there is nothing to refill: shieldGranted
 * stays false and shieldMilestone tells the page to say so
 * honestly (mine one underground in Omega Tower). The campaign
 * record carries kills only — no shield charge. */
export const HEAL_ON_KILL = 12;
export const SHIELD_KILLS = 30;

/* The hunter record carries NO health/shield pool — kills and
 * the elemental-secondary state only. */
export function createHunterState() {
  return { kills: 0 };
}

/* Call on every monster kill. Returns what the page should show. */
export function onMonsterKilled(hunter) {
  hunter.kills += 1;
  const heal = vitalsHeal(HEAL_ON_KILL).healed;
  const shieldMilestone = hunter.kills % SHIELD_KILLS === 0;
  let shieldGranted = false;
  if (shieldMilestone) {
    const before = vitalsNow();
    const after = vitalsRefillShield();
    shieldGranted = after.maxShield > 0 && after.shield > before.shield;
  }
  const v = vitalsNow();
  return { heal, shieldGranted, shieldMilestone, kills: hunter.kills, shield: v.shield, maxShield: v.maxShield };
}

/* Damage routing: the universal shield absorbs first, the rest
 * hits universal HP. `hunter` is accepted for call-site shape;
 * it carries no pool to damage. */
export function applyDamage(hunter, dmg) {
  const res = vitalsDamage(dmg);
  return {
    absorbed: res.absorbed,
    hpLost: res.hpDamage,
    shieldBroken: res.absorbed > 0 && res.shield === 0,
    hp: res.hp,
    dead: res.dead,
  };
}

/* Hunter weapons. Blade is the close arc, bolt the ranged line —
 * the page maps these to the backpack reticle law (dot / crosshair). */
export const WEAPONS = {
  blade: { dmg: 36, range: 2.4, arcCos: Math.cos(1.22), cooldown: 0.45 },
  bolt: { dmg: 28, range: 30, arcCos: Math.cos(0.21), cooldown: 0.8 },
};

export function strike(monsters, px, pz, yaw, spec) {
  const hits = [];
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  for (const m of monsters) {
    if (m.dead || !m.active) continue;
    // RIDING (2026-11-15): a mounted monster is the rider's own
    // mount — it is never a strike target, so the rider can
    // never hit the thing they are sitting on.
    if (m.mounted) continue;
    const dx = m.x - px;
    const dz = m.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > spec.range + m.stats.footprintR) continue;
    // Flight ceiling: a dragon flying above the weapon's reach
    // (range + footprint) cannot be struck by it — the sky
    // dragon at 6 m is bolt-only; the low-hovering Muse dragon
    // at 3 m is within spear reach too.
    if (m.stats.flyHeight && m.stats.flyHeight > spec.range + m.stats.footprintR) continue;
    const cos = dist > 0.001 ? (dx * fx + dz * fz) / dist : 1;
    if (cos < spec.arcCos) continue;
    hits.push(m);
  }
  return hits;
}

/* ---------------- SOLID CHARACTERS (video QA, 2026-10-26) ----------------
 * The walker walks straight through monsters: world.colliders only
 * ever covered landmarks + solid scatter, never monsters, and the
 * first-person camera sits at the walker's eye, so overlapping a
 * monster puts the camera inside its mesh. These pure helpers are
 * the fix: monsterColliders() feeds the page's sphere step
 * each frame (active, living monsters + Korus — Ghorrum is
 * deliberately EXCLUDED, he never blocks the path), and
 * separateFromPlayer() keeps ground monsters from walking into
 * the hunter's own circle (flyers ride above it, so they skip
 * the push). No numbers change: footprintR and attack ranges
 * are untouched, and a monster at footprintR + body radius is
 * still inside its own attack band (melee 2.6 m, short-range
 * 5 m), so hunts still land. */
export const PLAYER_BODY_R = 0.5; // hunter body radius, metres
export function monsterColliders(monsters, korus) {
  const out = [];
  for (const m of monsters || []) {
    if (!m || m.dead || !m.active) continue;
    out.push({ x: m.x, z: m.z, r: (m.stats?.footprintR || 1) + PLAYER_BODY_R });
  }
  if (korus && !korus.dead) out.push({ x: korus.x, z: korus.z, r: 3 + PLAYER_BODY_R });
  return out;
}
export function separateFromPlayer(m, px, pz) {
  if (!m || m.dead) return false;
  if (m.stats?.flyHeight) return false; // airborne: no ground circle
  const minD = (m.stats?.footprintR || 1) + PLAYER_BODY_R;
  const dx = m.x - px;
  const dz = m.z - pz;
  const d = Math.hypot(dx, dz);
  if (d >= minD) return false;
  if (d <= 1e-4) { m.x = px + minD; m.z = pz; return true; }
  const push = (minD - d) / d;
  m.x += dx * push;
  m.z += dz * push;
  return true;
}

/* ---------------- KORUS, the ultimate boss ----------------
 * A colossal shadow/lightning boss on his throne in the Shadow
 * Smoke Wastes. Dormant and untargetable until the campaign gate
 * opens — the Saruman pattern, retuned for a wider field.
 * GATE JUDGMENT CALL (documented, not Merlin's number): 40
 * campaign monster kills. Saruman's gate was 30 across ~170
 * orcs; the Monsterverse field holds ~150 monsters across a
 * bigger disc, so the road to Korus runs a little longer — an
 * evening's hunt, not a week's. One constant to tune. */
export const KORUS_POS = { x: -215, z: 55 };
export const KORUS_MAX_HP = 1000; // Merlin's number, exactly
export const KORUS_WAKE_DIST = 30;
export const KORUS_GATE_KILLS = 40;
export const KORUS_BLAST = { shadowDmg: 26, shadowR: 4, boltDmg: 18, boltR: 6, telegraph: 1.2 };

export function korusPhase(hp) {
  if (hp > KORUS_MAX_HP * 0.66) return 1;
  if (hp > KORUS_MAX_HP * 0.33) return 2;
  return 3;
}

export function createKorus(gateOpen) {
  return {
    x: KORUS_POS.x, z: KORUS_POS.z,
    hp: KORUS_MAX_HP, gateOpen: !!gateOpen,
    dormant: !gateOpen, awake: false,
    telegraph: 0, telegraphedAt: null, attackCd: 0,
    dead: false,
  };
}

export function stepKorus(k, dt, player) {
  if (k.dead || k.dormant) return [];
  const events = [];
  const dist = Math.hypot(player.x - k.x, player.z - k.z);
  if (!k.awake) {
    if (dist < KORUS_WAKE_DIST) { k.awake = true; events.push({ kind: 'wake' }); }
    return events;
  }
  k.attackCd = Math.max(0, k.attackCd - dt);
  const phase = korusPhase(k.hp);
  if (k.telegraph > 0) {
    k.telegraph = Math.max(0, k.telegraph - dt);
    if (k.telegraph === 0 && k.telegraphedAt) {
      const at = k.telegraphedAt;
      k.telegraphedAt = null;
      const d = Math.hypot(player.x - at.x, player.z - at.z);
      // x/z ride along so the zone can draw the sky-bolt visual
      // at the blast point (data only — timing/damage unchanged).
      if (d <= KORUS_BLAST.shadowR) events.push({ kind: 'hit', dmg: KORUS_BLAST.shadowDmg, from: 'korus-shadow', x: at.x, z: at.z });
      if (d <= KORUS_BLAST.boltR) events.push({ kind: 'hit', dmg: KORUS_BLAST.boltDmg, from: 'korus-bolt', x: at.x, z: at.z });
    }
    return events;
  }
  const castS = phase === 1 ? 3.2 : phase === 2 ? 2.4 : 1.8;
  if (k.attackCd <= 0) {
    k.attackCd = castS;
    k.telegraph = KORUS_BLAST.telegraph;
    k.telegraphedAt = { x: player.x, z: player.z };
    events.push({ kind: 'telegraph', phase });
  }
  return events;
}

export function damageKorus(k, dmg) {
  if (k.dead || k.dormant) return false;
  k.hp -= dmg;
  if (k.hp <= 0) { k.hp = 0; k.dead = true; return true; }
  return false;
}

/* ---------------- GLB-ONLY RENDERING (2026-10-26 rework) ----------------
 * The procedural stand-in figure builders (buildMonsterFigure,
 * buildKorusFigure) were REMOVED here: the world no longer
 * renders any code-built monster, vortex, or dragon figure.
 * A monster renders if and only if its rigged Tripo GLB loads
 * (model-loader.js swapFigureToGlb); a failed load leaves an
 * empty group, never a stand-in. Spawn data is untouched —
 * MONSTER_TYPES, MONSTER_MODELS, and the family tables still
 * describe every family — but spawnField only emits records for
 * placed families (models.js PLACED_FIELD_KEYS), so no record
 * exists for a family with no GLB, and no invisible attacker
 * can ever hunt the player. A family returns automatically
 * when its Tripo re-send lands. */
