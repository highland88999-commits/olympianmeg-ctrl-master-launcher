// lib/powerups/superspeed.js — Super Speed powerup (Merlin
// Dec 20 2026 night): "put a super speed power up that allows
// for 20x walking speed to characters who find it (place it
// in the underground. User can drive or walk through it to
// collect it. They activate this power through their backpack
// and it can be used with other items."
//
// STACKABLE (Merlin Dec 21 2026): "The super speed power up
// orb should be stackable - meaning users can collect and use
// more than one at a time, time stacks when used..." Each
// collect adds one held charge (backpack qty). Each ACTIVATE
// spends one charge and ADDS its 60 s onto the running timer
// — use three, get three minutes. Stopping pauses the timer;
// activating again resumes it (and adds another charge if
// held). Nothing is silently eaten by a cap any more: the
// old 180 s charge cap swallowed collects.
//
// 20x is Merlin's number. DERIVED (flagged for ratify):
// 60 s per charge, 600 s max stacked active time (10 charges
// at once — activating past it spends nothing), 99 held
// charges max, 5 min orb respawn. The item lives in the
// backpack so it carries across realms and stacks with every
// other item/powerup (Swift 1.35x multiplies on top).
export const SUPER_SPEED_MULT = 20; // Merlin ruling
export const SUPER_SPEED_CHARGE_MS = 60000; // derived, per charge
export const SUPER_SPEED_MAX_ACTIVE_MS = 600000; // derived cap: stacked timer
export const SUPER_SPEED_MAX_CHARGES = 99; // derived cap: held qty
export const SUPER_SPEED_MAX_CHARGE_MS = SUPER_SPEED_MAX_ACTIVE_MS; // legacy name
export const SUPER_SPEED_RESPAWN_MS = 300000; // derived
export const SUPER_SPEED_ITEM_ID = 'super-speed';

// Normalize any era of the item into { charges, activeMs,
// active }. Legacy items carried one chargeMs pool (up to
// 180 s) and qty 1: a running pool stays running time, a
// stopped pool becomes held charges (rounded up — never
// short-change a collect).
function normalize(it) {
  const meta = (it && it.meta) || {};
  let charges = Number.isFinite(meta.charges) ? Math.max(0, Math.floor(meta.charges)) : null;
  let activeMs = Number.isFinite(meta.activeMs) ? Math.max(0, meta.activeMs) : null;
  if (charges == null || activeMs == null) {
    const pool = Math.max(0, meta.chargeMs || 0);
    if (meta.active) {
      activeMs = pool;
      charges = Math.max(0, (it.qty || 1) - 1);
    } else {
      activeMs = 0;
      charges = pool > 0 ? Math.ceil(pool / SUPER_SPEED_CHARGE_MS) : Math.max(0, it.qty || 0);
    }
  }
  charges = Math.min(SUPER_SPEED_MAX_CHARGES, charges);
  activeMs = Math.min(SUPER_SPEED_MAX_ACTIVE_MS, activeMs);
  return { charges, activeMs, active: !!meta.active && activeMs > 0 };
}
function withState(it, s, now) {
  return {
    ...it,
    qty: s.charges,
    meta: {
      ...it.meta,
      powerup: SUPER_SPEED_ITEM_ID,
      charges: s.charges,
      activeMs: s.activeMs,
      active: !!s.active && s.activeMs > 0,
      // Mirror for older readers: total time owned.
      chargeMs: s.activeMs + s.charges * SUPER_SPEED_CHARGE_MS,
      ...(now ? { collectedAt: now } : {}),
    },
  };
}

export function superSpeedItem(now = Date.now()) {
  return withState({
    uid: `powerup-${SUPER_SPEED_ITEM_ID}`,
    id: SUPER_SPEED_ITEM_ID,
    kind: 'powerup',
    name: 'Super Speed',
    qty: 1,
    meta: { powerup: SUPER_SPEED_ITEM_ID, collectedAt: now },
  }, { charges: 1, activeMs: 0, active: false }, now);
}
export function isSuperSpeedItem(it) {
  return !!(it && it.kind === 'powerup' && it.meta && it.meta.powerup === SUPER_SPEED_ITEM_ID);
}
export function findSuperSpeed(items) {
  return (items || []).find(isSuperSpeedItem) || null;
}
/** Collect (walk or drive through): +1 held charge, qty stacks. */
export function collectSuperSpeed(items, now = Date.now()) {
  const list = [...(items || [])];
  const idx = list.findIndex(isSuperSpeedItem);
  if (idx < 0) return [...list, superSpeedItem(now)];
  const s = normalize(list[idx]);
  s.charges = Math.min(SUPER_SPEED_MAX_CHARGES, s.charges + 1);
  list[idx] = withState(list[idx], s, now);
  return list;
}
/** Spend one held charge: its 60 s stacks onto the timer. */
export function activateSuperSpeed(items) {
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it)) return it;
    const s = normalize(it);
    if (s.charges > 0 && s.activeMs < SUPER_SPEED_MAX_ACTIVE_MS) {
      s.charges -= 1;
      s.activeMs = Math.min(SUPER_SPEED_MAX_ACTIVE_MS, s.activeMs + SUPER_SPEED_CHARGE_MS);
    }
    s.active = s.activeMs > 0;
    return withState(it, s);
  });
}
/** Stop = pause. The stacked timer is kept, never lost. */
export function stopSuperSpeed(items) {
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it)) return it;
    const s = normalize(it);
    s.active = false;
    return withState(it, s);
  });
}
/** Backpack orb: activate/add time; with none held, stop. */
export function toggleSuperSpeed(items) {
  const it = findSuperSpeed(items);
  if (!it) return items || [];
  const s = normalize(it);
  if (s.active && s.charges === 0) return stopSuperSpeed(items);
  return activateSuperSpeed(items);
}
export function setSuperSpeedActive(items, active) {
  if (!active) return stopSuperSpeed(items);
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it)) return it;
    const s = normalize(it);
    if (s.activeMs === 0 && s.charges > 0) {
      s.charges -= 1;
      s.activeMs = SUPER_SPEED_CHARGE_MS;
    }
    s.active = s.activeMs > 0;
    return withState(it, s);
  });
}
/** Drain the running timer; auto-stops at zero. Held charges stay. */
export function drainSuperSpeed(items, dtMs) {
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it)) return it;
    const s = normalize(it);
    if (!s.active) return withState(it, s);
    s.activeMs = Math.max(0, s.activeMs - Math.max(0, dtMs || 0));
    s.active = s.activeMs > 0;
    return withState(it, s);
  });
}
export function superSpeedState(items) {
  const it = findSuperSpeed(items);
  if (!it) return { owned: false, active: false, chargeMs: 0, activeMs: 0, charges: 0, qty: 0, totalMs: 0, mult: 1 };
  const s = normalize(it);
  return {
    owned: s.charges > 0 || s.activeMs > 0,
    active: s.active,
    // chargeMs = time left on the running timer (HUD truth).
    chargeMs: s.activeMs,
    activeMs: s.activeMs,
    charges: s.charges,
    qty: s.charges,
    totalMs: s.activeMs + s.charges * SUPER_SPEED_CHARGE_MS,
    mult: s.active ? SUPER_SPEED_MULT : 1,
  };
}
