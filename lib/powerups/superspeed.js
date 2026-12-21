// lib/powerups/superspeed.js — Super Speed powerup (Merlin
// Dec 20 2026 night): "put a super speed power up that allows
// for 20x walking speed to characters who find it (place it
// in the underground. User can drive or walk through it to
// collect it. They activate this power through their backpack
// and it can be used with other items."
//
// 20x is Merlin's number. DERIVED (flagged for ratify):
// 60 s charge per collect, 180 s cap, 5 min respawn. The
// charge lives on the backpack item so it carries across
// realms and stacks with every other item/powerup (Swift
// 1.35x multiplies on top — nothing here cancels anything).
export const SUPER_SPEED_MULT = 20; // Merlin ruling
export const SUPER_SPEED_CHARGE_MS = 60000; // derived
export const SUPER_SPEED_MAX_CHARGE_MS = 180000; // derived
export const SUPER_SPEED_RESPAWN_MS = 300000; // derived
export const SUPER_SPEED_ITEM_ID = 'super-speed';

export function superSpeedItem(now = Date.now()) {
  return {
    uid: `powerup-${SUPER_SPEED_ITEM_ID}`,
    id: SUPER_SPEED_ITEM_ID,
    kind: 'powerup',
    name: 'Super Speed',
    qty: 1,
    meta: { powerup: SUPER_SPEED_ITEM_ID, chargeMs: SUPER_SPEED_CHARGE_MS, active: false, collectedAt: now },
  };
}
export function isSuperSpeedItem(it) {
  return !!(it && it.kind === 'powerup' && it.meta && it.meta.powerup === SUPER_SPEED_ITEM_ID);
}
export function findSuperSpeed(items) {
  return (items || []).find(isSuperSpeedItem) || null;
}
/** Collect (walk or drive through): new item, or recharge. */
export function collectSuperSpeed(items, now = Date.now()) {
  const list = [...(items || [])];
  const idx = list.findIndex(isSuperSpeedItem);
  if (idx < 0) return [...list, superSpeedItem(now)];
  const it = list[idx];
  list[idx] = { ...it, meta: { ...it.meta,
    chargeMs: Math.min(SUPER_SPEED_MAX_CHARGE_MS, (it.meta.chargeMs || 0) + SUPER_SPEED_CHARGE_MS),
    collectedAt: now } };
  return list;
}
/** Backpack ACTIVATE/STOP. No charge = cannot activate. */
export function toggleSuperSpeed(items) {
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it)) return it;
    const active = !it.meta.active && (it.meta.chargeMs || 0) > 0;
    return { ...it, meta: { ...it.meta, active } };
  });
}
export function setSuperSpeedActive(items, active) {
  return (items || []).map((it) => isSuperSpeedItem(it)
    ? { ...it, meta: { ...it.meta, active: !!active && (it.meta.chargeMs || 0) > 0 } } : it);
}
/** Drain charge while active; auto-stops at zero. */
export function drainSuperSpeed(items, dtMs) {
  return (items || []).map((it) => {
    if (!isSuperSpeedItem(it) || !it.meta.active) return it;
    const chargeMs = Math.max(0, (it.meta.chargeMs || 0) - Math.max(0, dtMs || 0));
    return { ...it, meta: { ...it.meta, chargeMs, active: chargeMs > 0 } };
  });
}
export function superSpeedState(items) {
  const it = findSuperSpeed(items);
  if (!it) return { owned: false, active: false, chargeMs: 0, mult: 1 };
  const active = !!it.meta.active && (it.meta.chargeMs || 0) > 0;
  return { owned: true, active, chargeMs: it.meta.chargeMs || 0, mult: active ? SUPER_SPEED_MULT : 1 };
}
