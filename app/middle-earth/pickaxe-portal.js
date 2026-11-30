/* THE PICKAXE PORTAL (Merlin, Nov 29 ~20:30).
 *
 * A user without the pickaxe hits a mineable Dwarven-ring wall in
 * Moria with no way forward. This module is the bridge:
 *   - the PROMPT gate: the prompt + portal appear only while the
 *     user does NOT carry the pickaxe (hasPickaxe is the gate —
 *     a user who holds it never sees either, in Moria or anywhere
 *     else a Dwarven ring wall stands; the five walls are all in
 *     Moria — buildMineableWall is called nowhere else);
 *   - the RETURN record: agreeing stores the wall that fired the
 *     prompt in sessionStorage (the training ground's return
 *     pattern, lib/training-ground/return.js — single-use, the
 *     Middle-earth entry consumes it and spawns the walker at
 *     that wall's return spot);
 *   - the RETURN SPOT: 2.5 m outside the alcove mouth, facing
 *     the wall — inside the MINE prompt's 3.5 m reach, so the user
 *     lands with the pickaxe in hand and the wall ready to mine.
 *
 * Pure: no DOM, no React — node tests drive this module directly.
 * The only browser touch is the optional `storage` argument, which
 * callers pass as window.sessionStorage (tests pass a fake). */

import {
  MORIA_WALL_IDS,
  MORIA_WALL_OUTLINE_M,
  MORIA_ALCOVES,
  MORIA_CHEST_SPOTS,
} from './moria.js';

/** Where the pending return is kept for the trip to Mars 2. */
export const MORIA_PICKAXE_RETURN_KEY = 'moria-pickaxe-return';

/** How far outside the alcove mouth the return drops the walker (m). */
export const MORIA_PICKAXE_RETURN_STANDOFF_M = 2.5;

/** The pickaxe portal's own walk-through mouth (m). The shared
 * training-portal mouth is 2.2 m — but the return spot stands
 * 2.5 m from the wall's centre and the wall's rock face sits
 * 0.35 m proud of that centre, so a wall-flush portal seat lands
 * 2.15 m from the walker — INSIDE the shared 2.2 m mouth, and
 * the walker would be sucked to Mars 2 on the first frame after
 * Agree, without walking a step (proven in the headless probe:
 * the URL flipped ~3 s after Agree with no joystick input).
 * The pickaxe mouth is 1.2 m instead: the portal still stands at
 * the wall face, the prompt orb clears on the first frame, and
 * the user walks ~1 m up to the ring and steps through it — the
 * "walk over it and through" Merlin ordered. The return spot
 * itself stays at 2.5 m: it must stay inside the MINE prompt's
 * 3.5 m reach, so moving the walker farther out is not the fix. */
export const PICKAXE_PORTAL_TRIGGER_R_M = 1.2;

/** True when `wallId` is one of the five mineable Moria walls. */
export function isMoriaWallId(wallId) {
  return typeof wallId === 'string' && MORIA_WALL_IDS.includes(wallId);
}

/** The ring behind a wall (null when the wall holds no ring). */
export function moriaWallRingId(wallId) {
  const spot = MORIA_CHEST_SPOTS.find((s) => s.wallId === wallId);
  return spot ? spot.ringId : null;
}

/**
 * Where the return drops the walker for a wall: 2.5 m outside the
 * alcove mouth, facing the wall. Yaw convention (verified from the
 * teleports): 0 = north (-z), -π/2 = east (+x), π/2 = west (-x),
 * π = south (+z) — forward is (-sin yaw, 0, -cos yaw).
 * Returns { x, z, yaw } or null when the wall is unknown.
 */
export function moriaWallReturnSpot(wallId) {
  const alcove = Object.values(MORIA_ALCOVES).find((a) => a.wallId === wallId);
  if (!alcove || !alcove.wall || typeof alcove.wall.x !== 'number' || typeof alcove.wall.z !== 'number') return null;
  const { x, z } = alcove.wall;
  const d = MORIA_PICKAXE_RETURN_STANDOFF_M;
  switch (alcove.mouth) {
    case 'south': return { x, z: z + d, yaw: 0 };
    case 'north': return { x, z: z - d, yaw: Math.PI };
    case 'west': return { x: x - d, z, yaw: -Math.PI / 2 };
    case 'east': return { x: x + d, z, yaw: Math.PI / 2 };
    default: return null;
  }
}

/** Remember which wall fired the prompt, for the return trip. */
export function storeMoriaPickaxeReturn(wallId, storage) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  if (!isMoriaWallId(wallId)) return false;
  try {
    storage.setItem(MORIA_PICKAXE_RETURN_KEY, wallId);
    return true;
  } catch {
    return false;
  }
}

/** Read the pending return wall (null when nothing was stored or invalid). */
export function readMoriaPickaxeReturn(storage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(MORIA_PICKAXE_RETURN_KEY);
    return isMoriaWallId(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Forget the pending return — the return consumes it (single-use). */
export function clearMoriaPickaxeReturn(storage) {
  if (!storage || typeof storage.removeItem !== 'function') return false;
  try {
    storage.removeItem(MORIA_PICKAXE_RETURN_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * The prompt gate: the PICKAXE prompt (and the portal behind it)
 * appears only while the user does NOT carry the pickaxe, the wall
 * still stands, the walker is within the wall's outline range
 * (MORIA_WALL_OUTLINE_M, 6 m), and no pickaxe portal is already
 * up. A user who holds the pickaxe never sees it — in Moria or
 * anywhere else a Dwarven ring wall stands.
 */
export function shouldShowPickaxePortal({ hasPickaxe, wallBroken, distM, portalUp }) {
  if (hasPickaxe) return false;
  if (wallBroken) return false;
  if (portalUp) return false;
  if (typeof distM !== 'number' || !Number.isFinite(distM)) return false;
  return distM <= MORIA_WALL_OUTLINE_M;
}

/* ---------------- the prompt's words ----------------
 * Plain words, three parts: WHAT to do, WHERE to do it, and HOW
 * TO COME BACK. The first mine in each Mars 2 area is free
 * (lib/mars2/build-mode.js — the first mine in an area stakes a
 * free claim). */

export const PICKAXE_PORTAL_KICKER = 'MORIA — THE DWARVEN RINGS';
export const PICKAXE_PORTAL_TITLE = 'No pickaxe yet';
export const PICKAXE_PORTAL_AGREE_LABEL = 'Open the portal to Mars 2';
export const PICKAXE_PORTAL_DECLINE_LABEL = 'Not now';

/** The dialog body. ringName is the ring behind this wall. */
export function pickaxePortalBody(ringName) {
  const ring = ringName || 'Dwarven ring';
  return `This wall opens only to a pickaxe — and you don't carry one yet. WHAT: build your first mine on Mars 2 — any area will do. WHERE: Mars 2, in the Iron Flats, the Silica Dunes, the Titanium Ridge or the Ice Cap — the first mine in each area is free. HOW TO COME BACK: when the pickaxe is yours, open the build panel on Mars 2 and tap "Return to Moria" — you'll land back here, in front of this wall, ready to mine for the ${ring}.`;
}
