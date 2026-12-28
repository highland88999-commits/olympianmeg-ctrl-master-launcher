// lib/nether-realm/medusa.js
// MEDUSA'S LAIR — the law (Merlin, 2026-11-15 ~02:06).
//
// A 3D lair for Medusa inside Hades (route /nether-realm — there is
// no app/hades/). Enter, cut off her head, acquire it; use it on a
// foe to turn them to stone — the victim wakes in the Lake of Fire
// in Hell (Merlin, Dec 4 ~23:53 — the old 100 m Dutchman wake is
// superseded), their statue remains PERMANENTLY where the head was
// used, a solid monument. The statue IS the victim's own model
// wrapped in the granite stone texture (Merlin, Dec 4 ~23:55) —
// never a generic cone + sphere. One head per user, enforced by the
// medusa_heads table (one row per user); statues live in
// medusa_statues so every statue stands for everyone.
//
// MERLIN'S DECISIONS (baked in, not provisional):
//   · REUSABLE (Nov 15 ~02:08) — one head, use it as often as you like.
//   · PERMANENT (Dec 22, 2026) — like the flaming chain, the head
//     is a permanent weapon: using it never consumes, spends, or
//     removes it. HEAD_PERMANENT below is the law; no use path
//     decrements or deletes the item (verified by grep Dec 22 —
//     the only removeItem near the head spends orc shards on an
//     upgrade, never the head itself).
//   · UPGRADE (Nov 15 ~02:11) — starts at 1 victim per use; FLAT 20
//     orc shards per upgrade, +1 victim each, up to 5 victims max
//     (4 upgrades, 80 shards total). Level persists in medusa_heads.
//   · CGI (Nov 15 ~02:09) — the whole lair is procedural CGI, no
//     Tripo, no paid assets. The head is a HELD WEAPON (head +
//     snakes, in-hand), not just a carried item.
//   · MOVEMENT (Nov 15 ~02:10) — everyone moving in the lair uses
//     the Middle-earth avatar movement system (heroMotionPose step
//     rhythm, foot-in-front-of-the-other). Speeds are ME's own:
//     foot walk 10 m/s, foot sprint 18 m/s (app/middle-earth/
//     riding.js). The render side imports heroMotionPose /
//     heroPhaseRate from app/middle-earth/figure-motion.js; this
//     module only carries the numbers + the law.
//   · SNAKES (Nov 15 ~02:10) — EACH snake gets its OWN motion agent
//     (pure function of snake index + device clock + head state),
//     own phase/rhythm/behaviour, never in lockstep.
//
// PROVISIONAL (his call later): Hades-only use; foes = other users
// in Hades (presence sector 'hades', lib/presence.js — the shared
// DB-polling presence client; no new table for foes). The head
// petrifies user-run characters TODAY (Dec 5 ~06:00, verified):
// the shades in Asphodel/Elysium/Tartarus are scenery and Medusa
// herself is the blade boss — neither is in the foe set. Whether
// the head should petrify shades or Medusa is his call, not this
// round's; the statue renderer is already generic (model_kind)
// so it holds for any model once targeting extends.
//
// This module is pure: no DOM, no three.js, no Supabase — safe to
// import in node for headless testing and in the page/scene loops.
// Boss mutation follows the Middle-earth orc style (damageOrc
// mutates the orc and returns the events); everything else returns
// new values.

import { MEDUSA_LAIR } from './world.js';
import { MARS_MINE_MATERIAL_IDS } from '../economy/materials.js';
import { recordSoulArrival } from '../land-of-the-dead/souls.js';
import { creatureVitalsFor, damageCreature, respawnCreature } from '../combat/creature-vitals.js';

// ── The lair ─────────────────────────────────────────────────────
// The lair's place lives in world.js (the layout file, single
// source of truth) — re-exported here so the law module is the
// one import the page and scene need. Southwest of the map,
// clear of the spawn (0,160), Asphodel (-160,-70), the Gates
// (0,70) and the river band — a marked disc, not a walled room,
// so the walker can always step back out.
export { MEDUSA_LAIR };

export const MEDUSA_POS = { x: MEDUSA_LAIR.x, z: MEDUSA_LAIR.z };

// ME foot speeds (app/middle-earth/riding.js: foot walk 10 m/s,
// foot sprint 18 m/s) — the lair walks at ME pace, not Hades'
// 8/14. Outside the lair disc Hades keeps its own speeds.
export const LAIR_WALK_MPS = 10;
export const LAIR_RUN_MPS = 18;

// ── The boss ─────────────────────────────────────────────────────
// 60 HP: five hits with the default blade (12, the short sword's
// rating — equippedDamageForSlot's fallback in the page), two with
// a 34-damage ME blade. She MUST reform so every user can earn
// their one head: 45 s, the same number as the Middle-earth orc
// respawn (page.jsx respawnS || 45) and Hollow Earth's RESPAWN_S.
// Boss-tier creature law (Merlin Dec 21): demon species, boss tier
// floors health at 320 with a 35% shield — derived, retune in
// lib/combat/creature-vitals.js.
export const MEDUSA_VITALS = creatureVitalsFor({ species: 'demon', sizeM: 2.6, tier: 'boss' });
export const MEDUSA_MAX_HP = MEDUSA_VITALS.maxHp;
export const MEDUSA_REFORM_S = 45;
export const MEDUSA_DEFAULT_DMG = 12;

export function createMedusaBoss(nowMs = Date.now()) {
  return {
    state: 'alive', // 'alive' | 'dead'
    ...creatureVitalsFor({ species: 'demon', sizeM: 2.6, tier: 'boss' }),
    hits: 0,
    deadAtMs: null,
    reformAtMs: null,
    createdAtMs: nowMs,
  };
}

/**
 * One strike on Medusa. Mutates the boss (orc style) and returns
 * { damage, killed }. A dead boss takes no more damage; the kill
 * stamps the reform clock — she is back, whole, REFORM_S later.
 */
export function strikeMedusa(boss, dmg, nowMs = Date.now()) {
  if (!boss || boss.state !== 'alive') return { damage: 0, killed: false };
  const damage = Math.max(0, Math.floor(Number(dmg) || 0));
  damageCreature(boss, damage, nowMs); // shield first
  boss.hits += 1;
  if (boss.hp > 0) return { damage, killed: false };
  boss.state = 'dead';
  boss.deadAtMs = nowMs;
  boss.reformAtMs = nowMs + MEDUSA_REFORM_S * 1000;
  // The Land of the Dead (Merlin, Nov 16 ~04:17): Medusa's fall
  // arrives there too — additive only, the 45 s reform clock above
  // is untouched. Guarded by `boss.state !== 'alive'`, so this fires
  // once per kill.
  recordSoulArrival({ kind: 'boss', name: 'Medusa', origin: 'nether-realm', diedAt: nowMs });
  return { damage, killed: true };
}

/**
 * Advance the boss clock: a dead Medusa whose reform time has
 * passed comes back alive at full HP. Returns 'reformed' or null.
 */
export function tickMedusa(boss, nowMs = Date.now()) {
  if (!boss || boss.state !== 'dead') return null;
  if (nowMs < (boss.reformAtMs || 0)) return null;
  boss.state = 'alive';
  respawnCreature(boss);
  boss.hits = 0;
  boss.deadAtMs = null;
  boss.reformAtMs = null;
  return 'reformed';
}

/** Seconds until she reforms (0 when alive). */
export function reformInS(boss, nowMs = Date.now()) {
  if (!boss || boss.state !== 'dead') return 0;
  return Math.max(0, Math.ceil(((boss.reformAtMs || 0) - nowMs) / 1000));
}

// ── The head (backpack item + held weapon) ───────────────────────
export const HEAD_ITEM_ID = 'medusa-head';
export const HEAD_ITEM_NAME = "Medusa's Head";
// PERMANENT (Merlin, Dec 22): held is ready, forever — petrifying
// never consumes or removes the head.
export const HEAD_PERMANENT = true;

/** Plain-words status for the HUD / pack line. */
export function medusaHeadStatus(held) {
  return held
    ? { ready: true, permanent: true, label: "🐍 Medusa's Head — permanent · petrifies, never consumed" }
    : { ready: false, permanent: true, label: "🐍 Medusa's Head — not held" };
}

/** The backpack item entry for an earned head (kind 'medusa-head',
 *  qty 1, never stacked — the dino law, lib/backpack/backpack.js). */
export function medusaHeadItem(earnedAtIso) {
  return {
    id: HEAD_ITEM_ID,
    kind: 'medusa-head',
    name: HEAD_ITEM_NAME,
    qty: 1,
    meta: {
      source: 'medusa-lair',
      reusable: true,
      permanent: true,
      earnedAt: earnedAtIso || new Date().toISOString(),
    },
  };
}

/** Plain-English display name for a signed-in user object. */
export function displayNameFor(user) {
  if (!user) return 'Traveller';
  const meta = user.user_metadata || {};
  const named = meta.full_name || meta.name || '';
  if (typeof named === 'string' && named.trim()) return named.trim().slice(0, 24);
  const email = typeof user.email === 'string' ? user.email : '';
  if (email.includes('@')) return email.split('@')[0].slice(0, 24) || 'Traveller';
  return 'Traveller';
}

// ── Petrify ──────────────────────────────────────────────────────
// RANGE (Merlin, Dec 28 — gaze reach same as the chain):
// 300 m (Nov 15 it grew 15 m → 50 m; now 300 m, matching
// CHAIN_RANGE_M). The gaze is a ranged stare, not a blade and
// not an arrow. The cone
// stays ±0.42 rad (~24°): wider than the bow's ±12° (0.21),
// narrower than the blade's ±70° (1.22). A foe must be in front
// of the holder, inside the cone, inside the range.
export const PETRIFY_RANGE_M = 300;
export const PETRIFY_ARC_HALF_RAD = 0.42;
export const PETRIFY_ARC_COS = Math.cos(PETRIFY_ARC_HALF_RAD);

// The victim wakes in the Lake of Fire in Hell (Merlin, Dec 4
// ~23:53). The old 100 m Dutchman wake ("The Dutchman rises
// again, 100 m from the wreck") is SUPERSEDED — a petrified
// victim lands where the flaming chain sends its victims
// (lib/ghost-rider/chain.js setLakeLanding + travel('/hell',
// 'the Lake of Fire')). The statue still stands where they fell.
export const PETRIFY_RESPAWN = Object.freeze({ route: '/hell', place: 'the Lake of Fire' });

// A statue is solid: the walker cannot step within this radius
// of one. Statues are monuments, not scenery to walk through.
export const STATUE_SOLID_RADIUS_M = 1.4;

/**
 * Foes inside the petrify cone, nearest first, capped at `limit`
 * (the holder's victims-per-use). Foes are { id, x, z } — the
 * holder's yaw follows the HADES walker convention
 * (forward = (-sin yaw, -cos yaw), lib/nether-realm/world.js),
 * NOT the Middle-earth aim convention.
 */
export function foesInPetrifyCone(px, pz, yaw, foes, limit = 1) {
  // Ceiling: five statues one hit (MAX_VICTIMS_PER_USE below).
  const max = Math.min(5, Math.max(0, Math.floor(Number(limit) || 0)));
  if (max === 0) return [];
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const out = [];
  for (const f of foes || []) {
    if (!f || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
    const dx = f.x - px;
    const dz = f.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > PETRIFY_RANGE_M || dist < 1e-6) continue;
    const dot = (fx * dx + fz * dz) / dist;
    if (dot < PETRIFY_ARC_COS) continue;
    out.push({ foe: f, dist });
  }
  out.sort((a, b) => a.dist - b.dist);
  return out.slice(0, max).map((o) => o.foe);
}

// ── The crumble shot ──────────────────────────────────────────
// A user SHOOTING a statue crumbles it — the ONLY way a statue
// goes away (Merlin, Dec 4 ~23:53). No expiry, no despawn, no
// other removal path: the row is deleted by the crumble route
// and only there. The shot follows the Middle-earth bow's law
// (app/middle-earth/orcs.js BOW: 30 m, ±12° / arcCos 0.21,
// cooldown 0.8 s) — the same numbers, so a bow in Hades behaves
// like a bow in Middle-earth. The numbers are pinned equal to
// BOW's by tests/medusa-persistence-crumble.test.mjs.
export const CRUMBLE_SHOT_RANGE_M = 30;
export const CRUMBLE_SHOT_ARC_COS = Math.cos(0.21);
export const CRUMBLE_SHOT_COOLDOWN_S = 0.8;

/**
 * Statues inside the bow's shot cone, nearest first, capped at
 * `limit`. Same aim convention as the petrify cone (forward =
 * (-sin yaw, -cos yaw), lib/nether-realm/world.js).
 */
export function statuesInBowCone(px, pz, yaw, statues, limit = 1) {
  const max = Math.max(0, Math.floor(Number(limit) || 0));
  if (max === 0) return [];
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const out = [];
  for (const s of statues || []) {
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
    const dx = s.x - px;
    const dz = s.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist > CRUMBLE_SHOT_RANGE_M || dist < 1e-6) continue;
    const dot = (fx * dx + fz * dz) / dist;
    if (dot < CRUMBLE_SHOT_ARC_COS) continue;
    out.push({ statue: s, dist });
  }
  out.sort((a, b) => a.dist - b.dist);
  return out.slice(0, max).map((o) => o.statue);
}

// The crumble reward (Merlin, Dec 4 ~23:53): shooting a statue
// crumbles it and the shooter collects exactly 3 of ONE randomly
// selected Mars 2 mining resource. The SERVER picks the resource
// (the client never chooses); the client credits it the way Mars 2
// mining credits a yield (materialItemFor + addItem). One statue
// crumbles once — the row is gone after the delete, so the reward
// can never be collected twice from the same stone.
export const CRUMBLE_REWARD_QTY = 3;

/** One random Mars 2 mining resource id (rng injectable for tests). */
export function randomCrumbleMaterialId(rng = Math.random) {
  const roll = typeof rng === 'function' ? rng : Math.random;
  const ids = MARS_MINE_MATERIAL_IDS;
  return ids[Math.floor(roll() * ids.length) % ids.length];
}

// The statue is the victim's own MODEL (Merlin, Dec 4 ~23:55) —
// the record carries which model was killed so the render wears
// the granite on that model's own geometry. 'robed' is a user-run
// character (the presence peer figure); 'shade' is a Hades shade
// (the shared ShadeFigure shape). A kind the renderer does not
// know never reaches a record: the creator falls back to 'robed',
// the server drops it (cleanAppearance) and the reader drops it
// (sanitizeStatue) — so a statue never renders as the wrong
// model. Medusa herself has no branch yet: her figure is a
// bespoke multi-part component and the head cannot target her
// today — that is the open follow-up, not a silent fallback.
export const STATUE_MODEL_KINDS = Object.freeze(['robed', 'shade']);
export const DEFAULT_STATUE_MODEL_KIND = 'robed';

/** The model kind for a victim, or the default when unknown. */
export function modelKindFor(victim) {
  const kind = victim && typeof victim.modelKind === 'string' ? victim.modelKind : '';
  return STATUE_MODEL_KINDS.includes(kind) ? kind : DEFAULT_STATUE_MODEL_KIND;
}

// ── Medusa's gaze petrifies the walker ───────────────────────
// (Merlin, Dec 5 ~05:08): when the walker stands in Medusa's
// gaze, the walker turns to stone — their statue stands where
// they fell and they wake in the Lake of Fire (PETRIFY_RESPAWN
// above), the same door every petrify victim travels. The gaze
// is the SAME cone as the head's (Dec 28: 300 m, ±0.42
// rad / ~24° — same reach as the chain). Only
// the direction differs: the head gazes where its holder faces;
// Medusa gazes where SHE faces.
// Her facing (HADES walker convention, forward =
// (-sin yaw, -cos yaw)): she glides a 6 m patrol ring around
// MEDUSA_POS, facing along the tangent (app/nether-realm/
// world3d.js MedusaFigure). From her live position alone:
// patrol angle a = atan2(z - MEDUSA_POS.z, x - MEDUSA_POS.x);
// tangent facing (-sin a, cos a) → yaw = π - a.
/**
 * Medusa's facing yaw (HADES walker convention) from her live
 * patrol position alone. At the ring centre (reduced motion —
 * she never leaves it) the angle reads 0 and the yaw is π,
 * which is the facing the scene renders there too.
 */
export function medusaFacingYaw(mx, mz) {
  const a = Math.atan2(Number(mz) - MEDUSA_POS.z, Number(mx) - MEDUSA_POS.x);
  return Math.PI - a;
}

/**
 * True when the walker (wx, wz) stands in Medusa's gaze:
 * inside PETRIFY_RANGE_M (300 m) and in front of where she
 * faces (±PETRIFY_ARC_HALF_RAD, ~24°). Whether she is alive
 * is the caller's check — a dead Medusa has no head to gaze
 * with — this is the geometry only. A walker standing exactly
 * on her is in the gaze: she is right there.
 */
export function walkerInMedusaGaze(wx, wz, mx, mz) {
  const dx = Number(wx) - Number(mx);
  const dz = Number(wz) - Number(mz);
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
  const dist = Math.hypot(dx, dz);
  if (dist > PETRIFY_RANGE_M) return false;
  if (dist < 1e-6) return true;
  const yaw = medusaFacingYaw(mx, mz);
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  return (fx * dx + fz * dz) / dist >= PETRIFY_ARC_COS;
}

/** The statue record the API stores (one row per petrify). The
 * model kind rides inside victim_appearance (jsonb) — the table
 * has no model column, and the appearance is the record's free
 * description of the victim. */
export function statueRecordFor({ victim, petrifier, x, z, nowMs = Date.now() }) {
  const appearance = (victim && victim.appearance && typeof victim.appearance === 'object')
    ? { ...victim.appearance }
    : {};
  appearance.model_kind = modelKindFor(victim);
  return {
    victim_user_id: victim && victim.id ? String(victim.id) : null,
    victim_name: victim && victim.name ? String(victim.name).slice(0, 24) : 'Traveller',
    victim_appearance: appearance,
    petrifier_user_id: petrifier && petrifier.id ? String(petrifier.id) : null,
    petrifier_name: petrifier && petrifier.name ? String(petrifier.name).slice(0, 24) : 'Traveller',
    realm: 'hades',
    x: Number(x) || 0,
    y: 0,
    z: Number(z) || 0,
    created_at: new Date(nowMs).toISOString(),
  };
}

/** Coerce a server statue row into a renderable statue, or null. */
export function sanitizeStatue(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const x = Number(raw.x);
  const z = Number(raw.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const appearance = raw.victim_appearance && typeof raw.victim_appearance === 'object' ? raw.victim_appearance : {};
  const modelKind = typeof appearance.model_kind === 'string' ? appearance.model_kind : '';
  // A kind the renderer does not know is dropped here, not
  // rendered as the wrong model (see STATUE_MODEL_KINDS). Rows
  // written before model kinds existed carry no kind and read as
  // 'robed' — the user figure, the only model the head could kill
  // when they were written.
  if (modelKind !== '' && !STATUE_MODEL_KINDS.includes(modelKind)) return null;
  return {
    id: typeof raw.id === 'string' ? raw.id : `${raw.victim_user_id || 'statue'}-${raw.created_at || ''}`,
    victim_user_id: raw.victim_user_id != null ? String(raw.victim_user_id) : null,
    victim_name: typeof raw.victim_name === 'string' && raw.victim_name ? raw.victim_name.slice(0, 24) : 'Traveller',
    victim_appearance: appearance,
    model_kind: modelKind === '' ? DEFAULT_STATUE_MODEL_KIND : modelKind,
    petrifier_user_id: raw.petrifier_user_id != null ? String(raw.petrifier_user_id) : null,
    petrifier_name: typeof raw.petrifier_name === 'string' && raw.petrifier_name ? raw.petrifier_name.slice(0, 24) : 'Traveller',
    realm: typeof raw.realm === 'string' ? raw.realm : 'hades',
    x,
    y: Number(raw.y) || 0,
    z,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : null,
    interim: raw.interim === true,
  };
}

/**
 * The canonical server-ledger record for one petrification
 * (Merlin, Dec 4 ~23:56 — "Their soul copy still goes to the
 * land of the dead"). Both devices that witness the same death
 * (the petrifier's, the victim's) build THIS record from the
 * same statue row, so the server keeps one soul per death:
 * kind + name + origin + the statue's own created_at as died_at.
 * A robed (user) kill arrives as kind 'user'; a shade kill as
 * kind 'creature' (the Land of the Dead kinds).
 */
export function soulArrivalForStatue(s) {
  if (!s || typeof s !== 'object') return null;
  const name = typeof s.victim_name === 'string' && s.victim_name ? s.victim_name.slice(0, 24) : 'Traveller';
  const diedAt = typeof s.created_at === 'string' && s.created_at ? s.created_at : new Date().toISOString();
  const kind = s.model_kind === 'shade' ? 'creature' : 'user';
  return { kind, name, origin: 'nether-realm', died_at: diedAt };
}

/** True when (x, z) would step inside a statue's solid radius. */
export function blockedByStatue(x, z, statues) {
  for (const s of statues || []) {
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) continue;
    if (Math.hypot(x - s.x, z - s.z) < STATUE_SOLID_RADIUS_M) return true;
  }
  return false;
}

// ── Upgrades ─────────────────────────────────────────────────────
// FLAT 20 orc shards per upgrade (Merlin, Nov 15 ~02:11) — +1
// victim each, up to 5 victims max (4 upgrades, 80 shards total).
export const UPGRADE_SHARD_COST = 20;
export const MAX_UPGRADE_LEVEL = 4;
export const MAX_VICTIMS_PER_USE = 5;

/** Victims one use petrifies at this upgrade level (level 0 = 1). */
export function victimsPerUse(level) {
  const l = Math.max(0, Math.floor(Number(level) || 0));
  return Math.min(MAX_VICTIMS_PER_USE, 1 + l);
}

/** Shards the next upgrade costs — flat 20 at every tier. */
export function upgradeCostFor(level) {
  if (Math.floor(Number(level) || 0) >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_SHARD_COST;
}

/** Can this level buy the next upgrade with this many shards? */
export function canUpgrade(level, shardsHeld) {
  const l = Math.floor(Number(level) || 0);
  if (l >= MAX_UPGRADE_LEVEL) return { ok: false, reason: 'max' };
  const shards = Math.max(0, Math.floor(Number(shardsHeld) || 0));
  if (shards < UPGRADE_SHARD_COST) return { ok: false, reason: 'need-shards' };
  return { ok: true, reason: null };
}

// ── Orc shards (the minimal shard economy) ───────────────────────
// VERIFIED (Nov 15 ~02:09): orc shards did NOT exist — Middle-earth
// orc loot was weapons, crude iron and orcish scrap only
// (app/middle-earth/orcs.js rollLoot). So the drop is built here,
// as part of this work: every orc kill drops shards — a warrior
// 1–2, a captain 3–5 — into the backpack as a stacking material
// ('orc-shard', via the generic loot path, lootItemInputs). At
// ~1.5 shards per warrior kill, the full 80-shard ladder is about
// fifty warrior kills, or a dozen captains' worth.
export const ORC_SHARD_ITEM_ID = 'orc-shard';
export const ORC_SHARD_ITEM_NAME = 'Orc Shard';

/** Shards one orc kill drops (rng: the hunt's seeded stream). */
export function shardDropFor(kind, rng) {
  const roll = typeof rng === 'function' ? rng : Math.random;
  if (kind === 'captain') return 3 + Math.floor(roll() * 3);
  return 1 + Math.floor(roll() * 2);
}

// ── Snake motion agents ──────────────────────────────────────────
// One agent per snake: a pure function of (snake index, device
// clock, head state) — the operator-agent pattern (pure functions
// of place/kind/device clock, lib/afterlife/operators.js). Each
// snake carries its own phase, rhythm and behaviour, so the snakes
// NEVER move in lockstep: one coils, one sways, one strikes
// forward, one rests, each on its own clock. The conductor
// (headSnakesPose) composes them into the head's overall pose.
// The same agents drive Medusa's own head-snakes in the lair.
//
// Phase offsets use the golden angle (2.399963 rad): an
// irrational step, so no two snakes' phases ever re-align.
// Frequencies differ per snake (0.7–1.6 Hz band); behaviours
// cycle coil/sway/strike/rest down the head.
export const MEDUSA_SNAKE_COUNT = 7;
export const SNAKE_BEHAVIOURS = ['coil', 'sway', 'strike', 'rest'];
export const SNAKE_HEAD_STATES = ['idle', 'aiming', 'firing', 'sheathed'];
const GOLDEN_ANGLE = 2.399963;

function snakeFrequencyHz(index) {
  return 0.7 + ((index * 0.37) % 0.9);
}

function snakePhaseOffset(index) {
  return index * GOLDEN_ANGLE;
}

function snakeBehaviour(index) {
  return SNAKE_BEHAVIOURS[index % SNAKE_BEHAVIOURS.length];
}

/**
 * One snake's pose for one frame.
 *   index: which snake on the head (0..count-1)
 *   nowMs: the device clock (ms) — the only clock
 *   state: 'idle' | 'aiming' | 'firing' | 'sheathed'
 * Returns { behaviour, swayX, swayY, coil, strike, yaw, pitch } —
 * all radians / 0..1 envelopes, ready for the render loop to
 * apply to that snake's pivot. Pure: same inputs, same pose.
 *
 * State law: idle = each snake its own behaviour at full life;
 * aiming = snakes lean forward, strike bias rises; firing = every
 * snake strikes at once (the gaze leaves the head); sheathed =
 * nearly still, slow breathing only.
 */
export function snakePoseFor({ index = 0, nowMs = Date.now(), state = 'idle' } = {}) {
  const i = Math.max(0, Math.floor(Number(index) || 0));
  const t = Number(nowMs) / 1000;
  const behaviour = snakeBehaviour(i);
  const freq = snakeFrequencyHz(i);
  const phase = t * freq * Math.PI * 2 + snakePhaseOffset(i);
  const s = Math.sin(phase);
  const s2 = Math.sin(phase * 0.5 + 1.3);

  let swayX = 0;
  let swayY = 0;
  let coil = 0;
  let strike = 0;
  if (behaviour === 'coil') {
    coil = 0.5 + 0.5 * s;
    swayX = s * 0.35;
    swayY = s2 * 0.12;
  } else if (behaviour === 'sway') {
    swayX = s * 0.6;
    swayY = s2 * 0.25;
    coil = 0.15 + 0.1 * s;
  } else if (behaviour === 'strike') {
    // A strike is a pulse, not a wave: forward only, then settle.
    strike = Math.pow(Math.max(0, s), 3);
    swayX = s * 0.2;
    coil = 0.1;
  } else {
    // 'rest': nearly still — slow breathing, nothing more.
    swayX = Math.sin(t * 0.5 + snakePhaseOffset(i)) * 0.05;
    swayY = Math.sin(t * 0.4 + snakePhaseOffset(i)) * 0.03;
    coil = 0.05;
  }

  // State envelopes.
  if (state === 'aiming') {
    strike = Math.min(1, strike + 0.45);
    swayX *= 0.7;
  } else if (state === 'firing') {
    strike = 1;
    coil = Math.min(1, coil + 0.3);
  } else if (state === 'sheathed') {
    swayX *= 0.15;
    swayY *= 0.15;
    coil *= 0.3;
    strike = 0;
  }

  return {
    behaviour,
    swayX,
    swayY,
    coil,
    strike,
    yaw: swayX * 0.5,
    pitch: -strike * 0.5 + swayY * 0.3,
  };
}

/**
 * The conductor: every snake's pose at this clock + state, plus
 * the head's own pose (the mean of the snakes, damped — the head
 * follows its snakes, it does not lead them). Returns
 * { snakes: [...], headTilt, headBob, meanStrike }.
 */
export function headSnakesPose({ count = MEDUSA_SNAKE_COUNT, nowMs = Date.now(), state = 'idle' } = {}) {
  const n = Math.max(1, Math.floor(Number(count) || 1));
  const snakes = [];
  for (let i = 0; i < n; i += 1) {
    snakes.push(snakePoseFor({ index: i, nowMs, state }));
  }
  let meanSwayX = 0;
  let meanStrike = 0;
  for (const p of snakes) {
    meanSwayX += p.swayX;
    meanStrike += p.strike;
  }
  meanSwayX /= n;
  meanStrike /= n;
  const t = Number(nowMs) / 1000;
  return {
    snakes,
    headTilt: meanSwayX * 0.3,
    headBob: Math.sin(t * 1.1) * 0.02 + meanStrike * 0.05,
    meanStrike,
  };
}
