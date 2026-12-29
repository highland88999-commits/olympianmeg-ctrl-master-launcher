// lib/ghost-rider/chain.js
// THE FLAMING CHAIN — the law (Merlin, 2026-11-15 ~02:39; charges
// Dec 5 ~19:43; PERMANENT + ENDLESS Dec 22, 2026).
//
// Win the Rider's battle and the chain is yours: a backpack item
// (kind 'flaming-chain', qty 1, never stacked). THE DEC 22 LAW
// SUPERSEDES CHARGES: the chain is a PERMANENT, ENDLESS weapon.
// No charges are spent, there is no cooldown, and firing it never
// consumes or removes it — held is ready, every time. (The Dec 5
// "10 charges an hour" law is gone; the old charge fields survive
// only as numeric compatibility for old pack records / HUD reads,
// reported full and never decremented.) The server still holds
// only the GRANT (ghost_rider_chains: you won it, proven by the
// battle session) and the incineration records.
//
// REACH + THROW SHAPE (Merlin, Dec 22): the chain extends whatever
// distance is needed, up to 300 m. A throw EXTENDS link by link
// to the target, WRAPS it exactly 3 turns, COMPRESSES tight, and
// HOLDS. On the pull the wrapped end BURNS with character —
// sparks and ash at the target — the coil burns away, and the
// rest of the chain RETRACTS back to the player and is gone.
// It never stays stuck out. chainThrowPlan(distanceM) below is
// the pure timing/shape law the effect animates.
//
// THE EFFECT (CGI — Merlin, Nov 15 ~02:40, split Dec 5 ~19:43):
// the chain extends and wraps around its target — and HOLDS.
// That is the FIRE. Then the user PULLS, and at that same moment
// the wrapped enemy is sent to the Lake of Fire AND turned to ash
// — the send and the ash land together, never one then the other.
// No GLB anywhere in this — the chain and the fire are procedural
// CGI in the scene. The split lives in components/chain/
// useChainThrow.js (throwChain wraps, pullChain burns) and
// components/chain/ChainFx.jsx (phase 'wrap' = extend/wrap/
// compress/hold, phase 'burn' = burn-tip sparks+ash, coil burns
// away, chain retracts).
//
// THE RESPAWN LAW: the incinerated target respawns in hell.
//   · NPCs respawn at the Lake of Fire and roam aimlessly around
//     it (the lake already has its roamers — lib/hell/world.js
//     shades wander the lake disc; an incinerated NPC joins them).
//   · Users respawn in the Lake of Fire and have to find their way
//     from there: the victim's client sees the incineration record,
//     sets the lake-landing flag, and travels to /hell — /hell
//     honours the flag on mount and lands them at the lake's rim.
//
// How a victim's client learns it was burned follows the Medusa
// self-petrify pattern (app/nether-realm/page.jsx): the
// incineration is a shared record (ghost_rider_incinerations,
// staged in supabase/ghost-rider.sql — NOT run), polled by the
// pages where the chain can be used; a fresh record naming you
// moves you. Until the SQL runs, incinerations land as interim
// records on the attacker's device only, clearly labelled —
// nobody is moved by a record the server never saw, and no fake
// respawn is ever shown.
//
// This module is pure except for the guarded localStorage helpers
// at the bottom: no DOM, no three.js, no Supabase — safe to import
// in node for headless testing and in the page/scene loops.

import { REGIONS } from '../hell/world.js';

// The Lake of Fire is the single source of truth in lib/hell/world.js
// (region 'lake-of-fire' at 160, -70, r 70) — re-exported here so the
// chain law is the one import the pages need.
export const LAKE_OF_FIRE = REGIONS.find((r) => r.key === 'lake-of-fire');

// Where an incinerated user lands: the lake's south rim, facing the
// fire (yaw 0 faces north, toward the lake centre at z = -70).
export const LAKE_RESPAWN = { x: 222, z: -70, yaw: Math.PI / 2 }; // east rim, facing fire; old (160,-5) sat in Phlegethon band and trapped victims

// The flag a victim's client sets before travelling to /hell, so
// /hell lands them at the lake instead of the Descent.
export const LAKE_LANDING_KEY = 'olympus:ghost-rider:lake-landing:v1';

// ── The item ───────────────────────────────────────────────────────
export const CHAIN_ITEM_ID = 'flaming-chain';
export const CHAIN_ITEM_NAME = 'Flaming Chain';
// PERMANENT + ENDLESS (Merlin, Dec 22): never spent, never on
// cooldown. CHAIN_MAX_USES / CHAIN_COOLDOWN_MS are legacy numeric
// compatibility only (old records, old HUD reads) — charges are
// always reported full and are never decremented.
export const CHAIN_PERMANENT = true;
export const CHAIN_ENDLESS = true;
export const CHAIN_MAX_USES = 10;
export const CHAIN_COOLDOWN_MS = 0; // no cooldown any more

// The chain's reach (Merlin, Dec 22): it extends whatever distance
// is needed up to 300 m, inside the same ±30° cone. Nearest
// target in reach, one chain around ONE enemy, always. (Medusa's
// gaze is its own law — PETRIFY_RANGE_M in
// lib/nether-realm/medusa.js — same 300 m reach since
// Merlin, Dec 28.)
export const CHAIN_RANGE_M = 300;
export const CHAIN_CONE_DEG = 30;
// The coil wraps the target exactly 3 turns, then compresses.
export const CHAIN_WRAP_TURNS = 3;
// Rendered link budget: interlocking links (Merlin, Dec 29: "the
// chain should be interlocking, but I want its width to be like
// 1/10th of the size"). Width is exactly 1/10 of the Dec 28 epic
// pass, so links are tiny and pitch must shrink with them or the
// line reads as separate beads: pitch = 0.6 x link length, so each
// oval threads through its neighbours (alternating 90-degree
// planes in ChainFx). Links render as ONE InstancedMesh, so a
// 300 m throw can carry thousands of threaded links in one draw.
export const CHAIN_LINK_SPACING_M = 0.044; // near pitch; see chainLinkPitchM

// LINK STYLE (Merlin, Dec 28 2026 late: "thinner, sharper, more
// epic"). The old links were chunky round donuts (tube 0.07 m,
// radius ballooning to 0.52 m at range, 6-sided round section).
// Now: tube less than half as thick, a long narrow oval, and a
// 4-sided DIAMOND cross-section so each link carries a sharp ridge
// that catches the firelight instead of a soft round bead. The
// line tapers from the free hand to a finer tip at the target,
// the coil winds more, smaller links per turn and cinches
// snugger, and the metal burns hotter (emissive up) so the slim
// line still reads epic at 300 m. Pure numbers — ChainFx renders
// exactly this; every host (Skyscraper, Rider world, Hell,
// Nether) shares the one component, so the look lands everywhere.
export const CHAIN_LINK_STYLE = Object.freeze({
  // Extend line (hand -> target) — every width dimension exactly
  // 1/10 of the Dec 28 epic pass (tube 0.032->0.0032, radius
  // 0.11->0.011 base, +0.16->+0.016 by 300 m). Length stays a
  // long oval (ovalLong up) so neighbours can thread.
  extendTubeM: 0.0032,
  extendRadiusBaseM: 0.011,
  extendRadiusRangeM: 0.016,
  ovalNarrow: 0.72, // squeezed across — width law below
  ovalLong: 2.6, // stretched along the throw — threading length
  radialSegments: 4, // diamond section, sharp ridge
  tubularSegments: 12,
  taperHand: 1, // no taper: width is 1/10 everywhere, hand to tip
  taperTip: 1,
  pitchFraction: 0.6, // pitch = 0.6 x link length — threaded overlap
  interlockDeg: 90, // neighbouring links alternate planes 90 degrees
  extendEmissive: 1.6, // readability at range comes from glow, not thickness
  // Coil (the 3-turn wrap) — also 1/10 width, denser wind so the
  // tiny links still thread around the target.
  coilLinksPerTurn: 64,
  coilRadiusM: 0.017,
  coilTubeM: 0.0034,
  coilLooseM: 0.88,
  coilTightM: 0.52,
  coilEmissive: 2.2,
  // Shared metal
  metalness: 0.95,
  roughness: 0.25,
  sparkRadiusM: 0.02,
});

/** Extend-link ring radius for a throw of `distanceM`. Pure. */
export function chainExtendLinkRadiusM(distanceM) {
  const raw = Number(distanceM);
  const dist = Number.isFinite(raw) ? Math.max(0, Math.min(CHAIN_RANGE_M, raw)) : 0;
  return CHAIN_LINK_STYLE.extendRadiusBaseM
    + (dist / CHAIN_RANGE_M) * CHAIN_LINK_STYLE.extendRadiusRangeM;
}

/** Link scale along the line: f 0 = free hand, 1 = target tip. Pure. */
export function chainLinkTaper(f) {
  const t = Number.isFinite(Number(f)) ? Math.min(1, Math.max(0, Number(f))) : 0;
  return CHAIN_LINK_STYLE.taperHand
    + (CHAIN_LINK_STYLE.taperTip - CHAIN_LINK_STYLE.taperHand) * t;
}

/** Overall link WIDTH across the throw (m) — 1/10 of Dec 28. Pure. */
export function chainLinkWidthM(distanceM) {
  return 2 * (chainExtendLinkRadiusM(distanceM) + CHAIN_LINK_STYLE.extendTubeM)
    * CHAIN_LINK_STYLE.ovalNarrow;
}

/** Overall link LENGTH along the throw (m). Pure. */
export function chainLinkLengthM(distanceM) {
  return 2 * (chainExtendLinkRadiusM(distanceM) + CHAIN_LINK_STYLE.extendTubeM)
    * CHAIN_LINK_STYLE.ovalLong;
}

/**
 * Centre-to-centre pitch (m): pitchFraction of link length, so
 * consecutive ovals overlap by 40% of their length and thread
 * through each other (alternating 90-degree planes). Pure.
 */
export function chainLinkPitchM(distanceM) {
  return chainLinkLengthM(distanceM) * CHAIN_LINK_STYLE.pitchFraction;
}
// DEPLOYMENT (Merlin, Dec 28 2026): the chain is a SECONDARY —
// the primary weapon stays in the main (right) hand and the
// chain deploys from the attached FREE (left) hand/arm, never
// the chest/centre. Hosts with a character model resolve the
// live left-hand bone (lib/combat/weapon-grip.js
// handWorldPosition, side CHAIN_FREE_HAND_SIDE); hosts with no
// self model in scene use freeHandChainOrigin below — the same
// left-hand offset from the walker, live, never centre.
export const CHAIN_PRIMARY_SIDE = 'R';
export const CHAIN_FREE_HAND_SIDE = 'L';
// BURN MESSAGE (Merlin, Dec 28 2026): the burn kill message
// shows a couple of seconds — long enough to read, then gone.
// Not instant, not the 5-6 s general notice. Every host's
// chain-burn HUD line clears on exactly this.
export const CHAIN_BURN_MESSAGE_MS = 2500;

/**
 * Free-hand chain origin for a walker { x, z, yaw } (yaw 0 =
 * facing -Z, the findChainTargets convention): 0.48 m to the
 * walker's LEFT (the free hand — primary is right), 0.30 m
 * forward of the body, at hand height 1.05 m. Pure.
 */
export function freeHandChainOrigin(player) {
  const x = player && Number.isFinite(player.x) ? player.x : 0;
  const z = player && Number.isFinite(player.z) ? player.z : 0;
  const yaw = player && Number.isFinite(player.yaw) ? player.yaw : 0;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  // Left of facing: yaw 0 (facing -Z) -> -X.
  const lx = fz;
  const lz = -fx;
  return {
    x: x + lx * 0.48 + fx * 0.3,
    y: 1.05,
    z: z + lz * 0.48 + fz * 0.3,
    side: CHAIN_FREE_HAND_SIDE,
    originKind: 'free-hand',
  };
}
export const CHAIN_MAX_LINKS = 3400; // instanced threaded links (Dec 29 interlock pass)

/**
 * The pure throw plan for a target `distanceM` away (clamped to
 * the 300 m reach). Phases, in order:
 *   extend   — links appear progressively, player → target
 *   wrap     — the coil winds exactly CHAIN_WRAP_TURNS (3) turns
 *   compress — the coil shrinks tight, then HOLDS (the FIRE)
 *   burn-tip — on the pull: the wrapped end burns, sparks + ash
 *   retract  — the rest of the chain pulls back to the player
 * Durations scale with distance. The effect (ChainFx) animates
 * exactly this; nothing here touches the scene.
 */
export function chainThrowPlan(distanceM) {
  const raw = Number(distanceM);
  const dist = Number.isFinite(raw) ? Math.max(0, Math.min(CHAIN_RANGE_M, raw)) : 0;
  const linkCount = Math.min(
    CHAIN_MAX_LINKS,
    Math.max(1, Math.ceil(dist / chainLinkPitchM(dist))),
  );
  const extendMs = Math.round(Math.min(1200, 300 + dist * 3));
  const wrapMs = 700;
  const compressMs = 450;
  const burnTipMs = 900;
  const retractMs = Math.round(Math.min(1000, 250 + dist * 2.5));
  return {
    distanceM: dist,
    rangeM: CHAIN_RANGE_M,
    permanent: true,
    endless: true,
    wrapTurns: CHAIN_WRAP_TURNS,
    turns: CHAIN_WRAP_TURNS,
    linkCount,
    tipBurns: true,
    sparks: true,
    ash: true,
    retracts: true,
    holdAfter: 'compress',
    extendMs,
    wrapMs,
    compressMs,
    burnTipMs,
    retractMs,
    totalMs: extendMs + wrapMs + compressMs + burnTipMs + retractMs,
    phases: [
      { key: 'extend', durationMs: extendMs, linkCount },
      { key: 'wrap', durationMs: wrapMs, turns: CHAIN_WRAP_TURNS },
      { key: 'compress', durationMs: compressMs },
      { key: 'burn-tip', durationMs: burnTipMs, sparks: true, ash: true, tipBurns: true },
      { key: 'retract', durationMs: retractMs, retracts: true },
    ],
  };
}

/** Fresh chain item input for the backpack (permanent + endless). */
export function createChainItem() {
  return {
    id: CHAIN_ITEM_ID,
    kind: 'flaming-chain',
    name: CHAIN_ITEM_NAME,
    meta: {
      chain: {
        charges: CHAIN_MAX_USES, // legacy numeric compat, never spent
        cooldownUntilMs: 0,
        permanent: true,
        endless: true,
      },
    },
  };
}

/**
 * Defensive read of the chain state off a backpack item. The chain
 * is permanent/endless, so any held chain — including an old
 * charge-era record at 0 charges mid-cooldown — reads ready.
 */
export function chainStateOf(item) {
  void item;
  return {
    charges: CHAIN_MAX_USES,
    cooldownUntilMs: 0,
    permanent: true,
    endless: true,
  };
}

/**
 * No-op-ish refresh: nothing to refill any more. An old charge-era
 * record is normalised to the permanent shape once; an already
 * permanent item (or a non-item) comes back unchanged. Pure.
 */
export function refreshChain(item, nowMs = Date.now()) {
  void nowMs;
  if (!item || typeof item !== 'object') return item;
  const c = item.meta && typeof item.meta === 'object' ? item.meta.chain : null;
  if (c && c.permanent === true && c.endless === true && !c.cooldownUntilMs) return item;
  return {
    ...item,
    meta: {
      ...(item.meta || {}),
      chain: {
        charges: CHAIN_MAX_USES,
        cooldownUntilMs: 0,
        permanent: true,
        endless: true,
      },
    },
  };
}

/** Can this chain be used right now? Held is ready — always. */
export function chainUsable(item, nowMs = Date.now()) {
  void nowMs;
  if (!item) return { ok: false, reason: 'no-chain' };
  return {
    ok: true,
    reason: 'ready',
    charges: CHAIN_MAX_USES, // legacy numeric compat
    cooldownRemainingMs: 0,
    permanent: true,
    endless: true,
  };
}

/**
 * "Use" the chain: permanent and endless, so nothing is spent —
 * the item comes back unspent, exactly as held. Kept so existing
 * callers keep their shape; new callers need not call it at all.
 */
export function useChain(item, nowMs = Date.now()) {
  void nowMs;
  return item;
}

/** Plain-words status for the HUD / pack line. No charges wording. */
export function chainStatus(item, nowMs = Date.now()) {
  void nowMs;
  if (!item) {
    return {
      ready: false,
      charges: 0,
      cooldownRemainingMs: 0,
      permanent: true,
      endless: true,
      label: '🔥 Flaming Chain — not held',
    };
  }
  return {
    ready: true,
    charges: CHAIN_MAX_USES, // legacy numeric compat
    cooldownRemainingMs: 0,
    permanent: true,
    endless: true,
    label: `🔥 Flaming Chain — permanent · endless · reaches ${CHAIN_RANGE_M} m, wraps ${CHAIN_WRAP_TURNS} turns, burns and retracts`,
  };
}

/** Legacy helper, kept for old imports: there is no cooldown. */
export function formatCooldown(ms) {
  const total = Math.max(0, Math.ceil(Number(ms || 0) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ── Finding targets ──────────────────────────────────────────────
// The chain takes the NEAREST target inside its range and cone,
// nearest first, capped at `limit` — and the limit is 1: one throw
// is one chain around ONE enemy, at any distance up to 300 m
// (Merlin, Dec 22). Foes are presence
// peers ({ x, z, id, label }); damned are the realm's NPCs
// ({ x, z, id, label }). Both lists may be empty.

function angleTo(ax, az, bx, bz) {
  return Math.atan2(bx - ax, bz - az);
}

/** Smallest absolute angle between two headings, in radians. */
function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/**
 * The nearest targets in front of you inside the chain's reach,
 * nearest first, capped at `limit` (1 — one chain, one enemy).
 * Facing is the walker yaw (0 = -Z). Returns an array of
 * { target, kind: 'user' | 'npc', distanceM } — empty when no
 * soul is in reach.
 */
export function findChainTargets(player, foes, damned, limit = 1) {
  const max = Math.max(0, Math.floor(Number(limit) || 0));
  if (max === 0) return [];
  if (!player || typeof player.x !== 'number' || typeof player.z !== 'number') return [];
  const facing = Math.atan2(-Math.sin(player.yaw || 0), -Math.cos(player.yaw || 0));
  const halfCone = (CHAIN_CONE_DEG * Math.PI) / 180;
  const found = [];
  const consider = (t, kind) => {
    if (!t || typeof t.x !== 'number' || typeof t.z !== 'number') return;
    if (!Number.isFinite(t.x) || !Number.isFinite(t.z)) return;
    if (t.dead || t.burned || t.hidden) return;
    if (player.id && t.id && String(t.id) === String(player.id)) return;
    const d = Math.hypot(t.x - player.x, t.z - player.z);
    if (d > CHAIN_RANGE_M) return;
    const bearing = angleTo(player.x, player.z, t.x, t.z);
    const off = angleDiff(bearing, facing);
    if (off > halfCone * 2) return; // aim assist fallback ring
    found.push({ target: t, kind, distanceM: d, offCone: off > halfCone });
  };
  for (const f of Array.isArray(foes) ? foes : []) consider(f, 'user');
  for (const d of Array.isArray(damned) ? damned : []) consider(d, 'npc');
  // In-cone targets first (nearest), then aim-assist ring (nearest):
  // a soul just off the ±30° cone no longer reads as 'no target'.
  found.sort((a, b) => (a.offCone - b.offCone) || (a.distanceM - b.distanceM));
  return found.slice(0, max);
}

/**
 * The nearest target in front of you inside the chain's reach —
 * the single-target case. Facing is the walker yaw (0 = -Z).
 * Returns { target, kind: 'user' | 'npc', distanceM } or null.
 */
export function findChainTarget(player, foes, damned) {
  const hits = findChainTargets(player, foes, damned, 1);
  return hits.length > 0 ? hits[0] : null;
}

// ── Incineration records ───────────────────────────────────────────
// The shared record of one use: who burned, who held the chain,
// where it happened. The server verifies the caller holds the
// chain (the client never self-grants a wider reach) — the API
// route enforces that from the stored chain state.

export function incinerationRecordFor({ victim, chainer, realm, x, z, kind }) {
  return {
    victim_user_id: victim && victim.id ? String(victim.id) : null,
    victim_name: victim && victim.name ? String(victim.name).slice(0, 80) : 'Traveller',
    victim_kind: kind === 'npc' ? 'npc' : 'user',
    chainer_user_id: chainer && chainer.id ? String(chainer.id) : null,
    chainer_name: chainer && chainer.name ? String(chainer.name).slice(0, 80) : 'Traveller',
    realm: typeof realm === 'string' ? realm : 'hades',
    x: Number(x) || 0,
    y: 0,
    z: Number(z) || 0,
  };
}

/** Defensive parse of a row from the incinerations table. */
export function sanitizeIncineration(row) {
  if (!row || typeof row !== 'object') return null;
  if (!row.id || typeof row.id !== 'string') return null;
  const created = row.created_at ? new Date(row.created_at).getTime() : NaN;
  return {
    id: row.id,
    victim_user_id: typeof row.victim_user_id === 'string' ? row.victim_user_id : null,
    victim_name: typeof row.victim_name === 'string' ? row.victim_name : 'Traveller',
    victim_kind: row.victim_kind === 'npc' ? 'npc' : 'user',
    chainer_user_id: typeof row.chainer_user_id === 'string' ? row.chainer_user_id : null,
    chainer_name: typeof row.chainer_name === 'string' ? row.chainer_name : 'Traveller',
    realm: typeof row.realm === 'string' ? row.realm : 'hades',
    x: Number(row.x) || 0,
    y: Number(row.y) || 0,
    z: Number(row.z) || 0,
    created_at: Number.isFinite(created) ? new Date(created).toISOString() : null,
  };
}

/**
 * A wander target for an incinerated NPC, inside the Lake of Fire
 * disc: the damned roam aimlessly around the lake, never leaving
 * it. rand is () => [0, 1).
 */
export function npcLakeWanderTarget(rand = Math.random) {
  const a = (typeof rand === 'function' ? rand() : Math.random()) * Math.PI * 2;
  const rr = Math.sqrt(typeof rand === 'function' ? rand() : Math.random()) * (LAKE_OF_FIRE.r - 8);
  return { x: LAKE_OF_FIRE.x + Math.cos(a) * rr, z: LAKE_OF_FIRE.z + Math.sin(a) * rr };
}

// ── The lake-landing flag ───────────────────────────────────────────
// A victim's client sets this before travelling to /hell; /hell
// reads it on mount, lands the walker at the lake's rim, and
// clears it. Guarded: safe in Node, safe before mount.

export function setLakeLanding(store) {
  try {
    if (store && typeof store.setItem === 'function') {
      store.setItem(LAKE_LANDING_KEY, JSON.stringify({ at: Date.now() }));
      return true;
    }
  } catch { /* storage unavailable — the travel still happens */ }
  return false;
}

export function consumeLakeLanding(store) {
  try {
    if (!store || typeof store.getItem !== 'function') return false;
    const raw = store.getItem(LAKE_LANDING_KEY);
    if (!raw) return false;
    try {
      if (store.removeItem) store.removeItem(LAKE_LANDING_KEY);
    } catch { /* noop */ }
    return true;
  } catch {
    return false;
  }
}
