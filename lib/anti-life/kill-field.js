// lib/anti-life/kill-field.js — Anti-Life now KILLS, slowly
// (Merlin, Dec 26 2026): "upgrade effect so it slowly kills
// everything in its radius; victims spawn in Land of the Dead
// under Hell; put a portal back to Hell in Land of the Dead."
//
// CORRECTION (Merlin, Dec 27 2026): Lingering Decay is a WEAPON,
// not a suicide pill. The Dec 26 build drained the carrier
// themself — his screenshot showed it draining HIM. The law now:
//   · The WIELDER — the one who took the decay at Anti-Life
//     itself (source 'anti-life') — is NEVER harmed by it. It
//     kills everything ELSE within exactly 35 m of them.
//   · A VICTIM — one who caught it from decayed ground within
//     35 m (source 'contagion') — is what the weapon is killing:
//     they drain through the universal vitals (shield first,
//     then health — lib/vitals/bridge.js vitalsDamage, no second
//     health system, no money invented), and death clears their
//     carrier state and spawns them in the Land of the Dead copy
//     UNDER HELL (floor-drop origin 'hell'), where the Hell
//     portal stands for the way back. A victim who reaches
//     Anti-Life and takes it at the source becomes the wielder.
//   · NPCs/prey within 35 m of a carrier drain in their host
//     worlds (ice hunts already do this) — the weapon kills
//     others, never its wielder, in every host.
//
// How it rides the existing law (lib/anti-life/lingering.js,
// untouched numbers): visiting /anti-life grants the 10-minute
// decay, the carrier's field withers everything within 1 km, and
// passing decayed ground (exactly 35 m spot) infects a fresh carrier.
//
// DERIVED NUMBERS — Merlin to ratify:
//  · KILL_RADIUS_M 35 (Merlin Dec 26: exactly 35 m) — the victim radius matches the existing
//    35 m infection spot: step within 35 m of decayed ground
//    and the effect is on you, draining, wherever you run.
//  · DRAIN_HP_PER_SEC 1.5 — slow: a full 100 HP pool (plus
//    shield first) takes well over a minute to die; leaving is
//    not an escape, the 10-minute timer is the only mercy, and
//    it will kill you before it expires unless you heal.
//  · The victim drain pauses in the Land of the Dead itself
//    (you are already dead there) — everywhere else it runs.
//    Death ends the victim's carrier state. The wielder never
//    drains anywhere, including /anti-life.

import { SPOT_RADIUS_M } from './lingering.js';

export const KILL_RADIUS_M = SPOT_RADIUS_M; // exactly 35, = infection spot
export const DRAIN_HP_PER_SEC = 1.5; // derived, Merlin to ratify
export const KILL_FIELD_EVENT = 'olympus:anti-life-kill-field';
export const DEATH_ORIGIN = 'hell';
export const DEATH_ROUTE = '/land-of-the-dead?from=hell';
export const HELL_ROUTE = '/hell';
export const HELL_PORTAL_NAME = 'HELL';

/** Where the Hell portal stands in the Land of the Dead: east of
 *  the Arrival Field spawn, clear of the floor-drop return portal
 *  (0,-10) and the Pale Gate (0,-230). Walk through it to Hell. */
export const HELL_PORTAL_POS = Object.freeze({ x: 18, z: -14 });
export const HELL_PORTAL_RADIUS_M = 2.4; // derived trigger radius

/** True when this carrier WIELDS the decay: they took it at
 *  Anti-Life itself (source 'anti-life'). The wielder is never
 *  harmed by their own weapon (Merlin, Dec 27 2026). */
export function isWielder(state) {
  return !!state && state.source === 'anti-life';
}

/** True when this carrier is a VICTIM of the weapon: they caught
 *  the decay from decayed ground within 35 m (source
 *  'contagion'). Only victims drain — never the wielder. */
export function isVictim(state) {
  return !!state && state.source === 'contagion';
}

/** True when the drain runs on this route. The Land of the Dead
 *  is exempt — the dead do not die again from decay. */
export function drainRunsOn(pathname) {
  if (typeof pathname !== 'string') return false;
  return pathname !== '/land-of-the-dead';
}

/** Damage for one heartbeat tick of dt seconds. */
export function drainForTick(dtSec) {
  const dt = Math.max(0, Math.min(5, Number(dtSec) || 0));
  return DRAIN_HP_PER_SEC * dt;
}

/** Seconds of drain to kill a pool of hp (+shield first). */
export function secondsToKill(hp, shield = 0) {
  const pool = Math.max(0, Number(hp) || 0) + Math.max(0, Number(shield) || 0);
  return pool / DRAIN_HP_PER_SEC;
}

/** True when (x,z) is inside the Hell portal trigger. */
export function isInHellPortal(x, z, pos = HELL_PORTAL_POS) {
  const dx = Number(x) - pos.x;
  const dz = Number(z) - pos.z;
  return Number.isFinite(dx) && Number.isFinite(dz)
    && dx * dx + dz * dz < HELL_PORTAL_RADIUS_M * HELL_PORTAL_RADIUS_M;
}

/** Broadcast the kill field for worlds with NPCs (ice hunts read
 *  the carrier directly; this event is the same fact for any
 *  other host): everything living within KILL_RADIUS_M of the
 *  carrier drains at DRAIN_HP_PER_SEC. Guarded, Node-safe. */
export function reportKillField(world, x, y, z) {
  try {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return false;
    window.dispatchEvent(new CustomEvent(KILL_FIELD_EVENT, {
      detail: {
        world: String(world), x: Number(x), y: Number(y ?? 0), z: Number(z),
        radiusM: KILL_RADIUS_M, drainHpPerSec: DRAIN_HP_PER_SEC, atMs: Date.now(),
      },
    }));
    return true;
  } catch {
    return false;
  }
}
