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
// spends one charge and ADDS its time onto the running timer.
// ONE ORB = TEN MINUTES (Merlin Dec 28 2026 late: "One orb
// good for ten minutes (update that rule please)") — use
// three, get thirty minutes. Stopping pauses the timer;
// activating again resumes it (and adds another charge if
// held). Nothing is silently eaten by a cap any more: the
// old 180 s charge cap swallowed collects.
//
// 20x and ten minutes per orb are Merlin's numbers. DERIVED
// (flagged for ratify): 100 min max stacked active time (the
// old derived 10-charges-at-once structure, scaled to the
// new orb — activating past it spends nothing), 99 held
// charges max, 5 min orb respawn. The item lives in the
// backpack so it carries across realms and stacks with every
// other item/powerup (Swift 1.35x multiplies on top).
export const SUPER_SPEED_MULT = 20; // Merlin ruling
export const SUPER_SPEED_CHARGE_MS = 600000; // Merlin Dec 28: one orb, ten minutes
export const SUPER_SPEED_MAX_ACTIVE_MS = 6000000; // derived cap: 10 orbs stacked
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
/** Spend one held charge: its ten minutes stack onto the timer. */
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

// AURA FLOW (Merlin Dec 28 2026 late): "make sure the aura
// in super speed flows out of the character at height and
// then upon stopping phases back into the user..." The aura
// is not a pop-in/pop-out shell: starting to run, it flows
// OUT of the body and up to full character height; stopping,
// it phases BACK INTO the user and is gone. Flow is one
// 0..1 envelope the host steps every frame; pose derives
// the capsule's girth, height and opacity from it, so the
// same logic serves every host. Durations DERIVED, flagged
// for Merlin's phone ratify.
export const SUPER_SPEED_AURA_FLOW_OUT_S = 0.45; // derived
export const SUPER_SPEED_AURA_FLOW_BACK_S = 0.6; // derived
export function superSpeedAuraFlow(flow, running, dtSec) {
  const f = Math.min(1, Math.max(0, flow || 0));
  const dt = Math.max(0, dtSec || 0);
  const step = running ? dt / SUPER_SPEED_AURA_FLOW_OUT_S : -dt / SUPER_SPEED_AURA_FLOW_BACK_S;
  return Math.min(1, Math.max(0, f + step));
}
export function superSpeedAuraPose(flow) {
  const f = Math.min(1, Math.max(0, flow || 0));
  const e = 1 - Math.pow(1 - f, 3); // ease-out: bursts out, settles
  return {
    visible: f > 0.001,
    // Inside the body at flow 0, full girth at flow 1.
    scaleXZ: 0.35 + 0.65 * e,
    // Grows UP to full character height as it flows out;
    // the host anchors the base, so height reads as rising.
    scaleY: 0.45 + 0.55 * e,
    opacity: e,
  };
}

// FLASH TRAIL (Merlin Dec 29: run like the Flash — lightning
// trail/aura, speed lines, super-speed orb stronger). Pure
// law the host draws: trail ghosts stretch + brighten with
// speed, lightning arcs crackle around the aura, speed lines
// streak past. Derived numbers, Merlin ratifies by phone.
export function flashTrailLaw({ speedMps = 0, flow = 0 } = {}) {
  const v = Math.max(0, Number(speedMps) || 0);
  const f = Math.min(1, Math.max(0, flow || 0));
  const heat = Math.min(1, v / 60); // 20x walk ~84 m/s = full heat
  return {
    heat,
    ghostCount: Math.round(4 + heat * 8), // of 12 host ghosts
    ghostOpacity: (0.16 + heat * 0.3) * f,
    ghostStretch: 1 + heat * 2.6, // elongated along travel
    arcCount: Math.round(heat * 10), // lightning arcs on aura
    arcOpacity: (0.35 + heat * 0.55) * f,
    speedLineCount: Math.round(heat * 24),
    speedLineLength: 1.2 + heat * 4.2,
    speedLineOpacity: (0.12 + heat * 0.4) * f,
    auraOpacity: (0.38 + heat * 0.34) * f, // stronger orb aura
    auraPulseHz: 16 + heat * 22,
    fovKick: 10 + heat * 12,
  };
}
