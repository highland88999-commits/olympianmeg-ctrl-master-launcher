// lib/soul-control/population.js
// SOUL POPULATION CONTROL — the state machine (Blade Runner
// round, soul part, Dec 6, 2026).
//
// Hooks into the EXISTING soul ledger: kill paths already call
// recordSoulArrival (lib/land-of-the-dead/souls.js) for every
// death, so this module counts kills off that path —
// recordKillForArrival, called from recordSoulArrival. It never
// changes the ledger's dedupe or arrival behaviour: the arrival
// is recorded exactly as before, and the counting is a
// try/catch-guarded side effect that can never break a kill path.
//
// WHAT COUNTS AS A KILL: an arrival whose kind is NOT 'user'.
// Kind 'user' is a death OF the user (the user dying in a world,
// a Medusa victim's soul copy) — counting those would trip fury
// when the user dies repeatedly, which is the opposite of the
// law. User-vs-user kills carry no killer field in the arrival
// record (dedupe is on kind+name+origin+died_at), so they are
// NOT counted either — a known limit, flagged, not silently
// papered over. Changing the record shape is out of scope.
//
// DEVICE-LOCAL FIRST: state lives in localStorage under
// SOUL_CONTROL_STORAGE_KEY. No new SQL, no new route. The only
// server touch is the existing soul-arrivals route, through the
// existing recordSoulArrival path.
//
// This file is plain JS with no imports beyond constants, so
// node:test can import it with no DOM and no transform, and so
// lib/land-of-the-dead/souls.js can import it without dragging
// in the Mars-2 build engine (lib/mars2/build-mode.js pulls in
// the Mars terrain + world modules — the payout-rate helper that
// needs it lives separately in mars2-rates.js, imported only by
// the caller that already has a build state).

import {
  STAR_COUNT,
  KILLS_PER_STAR,
  KILLS_TO_FILL_STARS,
  ASCENSION_FRACTION,
  FURY_WINDOW_MS,
  FURY_THRESHOLD,
  HEAVEN_PAYOUT_MINUTES,
  HEAVEN_DAILY_CAP_FRACTION,
  HEAVEN_DAILY_MINIMUM,
  MARS2_RESOURCE_IDS,
  HEAVEN_AREAS,
  SOUL_CONTROL_STORAGE_KEY,
} from './constants.js';

// ── State shape (v1) ────────────────────────────────────────────
// {
//   version: 1,
//   totalKills: number,          // every counted kill, ever
//   cycleKills: [{ soulId, name, kind, origin, diedAt, at }],
//                                // kills in the current 500-kill star cycle
//   killTimes: [ms],             // kill timestamps, pruned to the fury window
//   killsByDay: { 'YYYY-MM-DD': n }, // kill volume per user-local day
//   fury: { active: bool, trippedAt: ms|null },
//   ascended: [{ soulId, name, kind, origin, diedAt, heavenRealm, ascendedAt }],
//   heavenPaidByDay: { 'YYYY-MM-DD': n },
//   ascensionCount: number,      // how many times the stars have fired
//   lastAscensionAt: ms|null,
// }
export function emptySoulControlState() {
  return {
    version: 1,
    totalKills: 0,
    cycleKills: [],
    killTimes: [],
    killsByDay: {},
    fury: { active: false, trippedAt: null },
    ascended: [],
    heavenPaidByDay: {},
    ascensionCount: 0,
    lastAscensionAt: null,
  };
}

/** The user-local day string for a timestamp (midnight user time). */
export function localDayString(at = Date.now()) {
  const d = new Date(Number(at) || Date.now());
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function asState(raw) {
  if (!raw || typeof raw !== 'object') return emptySoulControlState();
  const base = emptySoulControlState();
  return {
    ...base,
    ...raw,
    fury: { ...base.fury, ...(raw.fury || {}) },
    cycleKills: Array.isArray(raw.cycleKills) ? raw.cycleKills : [],
    killTimes: Array.isArray(raw.killTimes) ? raw.killTimes : [],
    ascended: Array.isArray(raw.ascended) ? raw.ascended : [],
    killsByDay: raw.killsByDay && typeof raw.killsByDay === 'object' ? raw.killsByDay : {},
    heavenPaidByDay: raw.heavenPaidByDay && typeof raw.heavenPaidByDay === 'object' ? raw.heavenPaidByDay : {},
  };
}

// ── The five stars ──────────────────────────────────────────────
// Pure: where the user stands in the current 500-kill cycle.
export function starsFor(state) {
  const st = asState(state);
  const cycle = Math.min(st.cycleKills.length, KILLS_TO_FILL_STARS);
  const filledStars = Math.floor(cycle / KILLS_PER_STAR);
  return {
    filledStars, // 0..5
    killsIntoStar: cycle - filledStars * KILLS_PER_STAR, // 0..99
    cycleKills: cycle,
    killsToNextStar: filledStars >= STAR_COUNT ? 0 : KILLS_PER_STAR - (cycle - filledStars * KILLS_PER_STAR),
    killsToFill: KILLS_TO_FILL_STARS - cycle,
    totalKills: st.totalKills,
    complete: cycle >= KILLS_TO_FILL_STARS,
  };
}

// ── Omega fury ──────────────────────────────────────────────────
// Pure: kills inside the trailing 10-minute window at nowMs.
export function furyWindowCount(state, nowMs = Date.now()) {
  const st = asState(state);
  const now = Number(nowMs) || Date.now();
  const floor = now - FURY_WINDOW_MS;
  return st.killTimes.filter((t) => Number(t) > floor && Number(t) <= now).length;
}

/** Pure: the fury meter as the display reads it. */
export function furyFor(state, nowMs = Date.now()) {
  const st = asState(state);
  const count = furyWindowCount(st, nowMs);
  return {
    active: st.fury.active === true,
    trippedAt: st.fury.trippedAt || null,
    windowCount: count,
    threshold: FURY_THRESHOLD,
    windowMinutes: FURY_WINDOW_MS / 60000,
  };
}

// ── Ascension ───────────────────────────────────────────────────
// Pure: which of the cycle's souls ascend — every other soul, so
// exactly half ascend and half stay wandering in the Land of the
// Dead. The ascended rotate across heaven's areas, one area per
// ascension batch (ascensionCount picks the area), same
// personality (name/kind/origin carried over), and they cannot
// hurt anyone: they are records, never actors.
export function ascensionFor(cycleKills, ascensionCount, ascendedAt) {
  const area = HEAVEN_AREAS[ascensionCount % HEAVEN_AREAS.length];
  const ascending = [];
  const staying = [];
  for (let i = 0; i < cycleKills.length; i++) {
    const kill = cycleKills[i];
    if (i % 2 === 0) {
      ascending.push({
        soulId: kill.soulId,
        name: kill.name,
        kind: kill.kind,
        origin: kill.origin,
        diedAt: kill.diedAt,
        heavenRealm: area.id,
        heavenRealmName: area.name,
        ascendedAt,
      });
    } else {
      staying.push(kill);
    }
  }
  return { ascending, staying, heavenRealm: area.id, heavenRealmName: area.name };
}

// ── Recording a kill ────────────────────────────────────────────
// Pure: fold one counted kill into state. Returns { state, event }.
// event: { counted, starsFilled, ascended, furyTripped, furyActive }.
//   starsFilled — the 500th kill of the cycle fired the valve:
//     event.ascended lists the souls that rose (half the cycle).
//   furyTripped — this kill pushed the 10-minute window to 40.
//     Fury latches: once active it stays active until the murder
//     drones kill the user (clearFuryOnDroneKill) — the meter
//     does NOT decay with time.
// `soul` is the wandering-soul object recordSoulArrival built
// (id/kind/name/origin/diedAt). `at` defaults to now.
export function recordKill(state, { soul, at = Date.now() } = {}) {
  const st = asState(state);
  const now = Number(at) || Date.now();
  const soulId = soul && typeof soul.id === 'string' ? soul.id : null;
  if (!soulId) return { state: st, event: { counted: false, reason: 'no-soul-id' } };
  if (soul.kind === 'user') return { state: st, event: { counted: false, reason: 'user-death-not-a-kill' } };
  // Same death reported twice (two devices, one canonical record)
  // counts once per cycle — the soul id is already in this cycle.
  if (st.cycleKills.some((k) => k.soulId === soulId)) {
    return { state: st, event: { counted: false, reason: 'already-counted' } };
  }
  if (st.ascended.some((a) => a.soulId === soulId)) {
    return { state: st, event: { counted: false, reason: 'already-ascended' } };
  }

  const kill = {
    soulId,
    name: soul.name || 'A fallen creature',
    kind: soul.kind || 'creature',
    origin: soul.origin || 'unknown',
    diedAt: Number(soul.diedAt) || now,
    at: now,
  };
  const next = {
    ...st,
    totalKills: st.totalKills + 1,
    cycleKills: [...st.cycleKills, kill],
    killTimes: [...st.killTimes.filter((t) => Number(t) > now - FURY_WINDOW_MS), now],
    killsByDay: { ...st.killsByDay, [localDayString(now)]: (st.killsByDay[localDayString(now)] || 0) + 1 },
    fury: { ...st.fury },
  };
  const event = {
    counted: true,
    starsFilled: false,
    ascended: [],
    furyTripped: false,
    furyActive: next.fury.active === true,
  };

  // The five stars fill: half the cycle ascends, the cycle refills.
  if (next.cycleKills.length >= KILLS_TO_FILL_STARS) {
    const { ascending } = ascensionFor(next.cycleKills, st.ascensionCount, now);
    next.ascended = [...st.ascended, ...ascending];
    next.cycleKills = [];
    next.ascensionCount = st.ascensionCount + 1;
    next.lastAscensionAt = now;
    event.starsFilled = true;
    event.ascended = ascending;
  }

  // Omega fury: 40 kills inside the trailing 10 minutes. Latches.
  if (!next.fury.active && furyWindowCount(next, now) >= FURY_THRESHOLD) {
    next.fury = { active: true, trippedAt: now };
    event.furyTripped = true;
    event.furyActive = true;
  }
  return { state: next, event };
}

/**
 * The murder drones killed the user — the ONLY thing that clears
 * fury. Pure: returns { state, wasActive }. The caller then sends
 * the user to the Lake of Fire (see lib/soul-control/dispatch.js).
 */
export function clearFuryOnDroneKill(state, { at = Date.now() } = {}) {
  const st = asState(state);
  const wasActive = st.fury.active === true;
  const now = Number(at) || Date.now();
  return {
    state: {
      ...st,
      killTimes: st.killTimes.filter((t) => Number(t) > now - FURY_WINDOW_MS),
      fury: { active: false, trippedAt: null },
    },
    wasActive,
  };
}

// ── Heaven kills ────────────────────────────────────────────────
// Pure: what one heaven kill pays, from a rates map
// { 'iron-ore': perMin, silicon: perMin, ... } — the caller builds
// the map from its Mars-2 build state (mars2-rates.js), so this
// file never imports the build engine. 10 minutes of total mine
// output, per resource, each at its own rate; floored to whole
// units (the wallet holds whole units).
export function heavenPayoutForRates(ratesByResource) {
  const rates = ratesByResource || {};
  const perResource = {};
  const yields = [];
  for (const id of MARS2_RESOURCE_IDS) {
    const rate = Math.max(0, Number(rates[id]) || 0);
    const qty = Math.floor(rate * HEAVEN_PAYOUT_MINUTES);
    perResource[id] = qty;
    if (qty > 0) yields.push({ id, qty });
  }
  return { perResource, yields };
}

/** Pure: today's paying-heaven-kill cap from today's kill volume. */
export function heavenDailyCap(killsToday) {
  return Math.max(HEAVEN_DAILY_MINIMUM, Math.floor(HEAVEN_DAILY_CAP_FRACTION * Math.max(0, Number(killsToday) || 0)));
}

/** Pure: today's kill volume + paying heaven kills so far. */
export function heavenDayFor(state, at = Date.now()) {
  const st = asState(state);
  const day = localDayString(at);
  const killsToday = st.killsByDay[day] || 0;
  const paidToday = st.heavenPaidByDay[day] || 0;
  return { day, killsToday, paidToday, cap: heavenDailyCap(killsToday), remaining: Math.max(0, heavenDailyCap(killsToday) - paidToday) };
}

/**
 * Record a heaven kill. Pure: returns { state, paid, reason, payout, consumed }.
 *   paid — the kill pays (inside the daily cap).
 *   reason — 'ok' | 'daily-cap' (cap reached; the soul is NOT
 *     consumed and the kill pays nothing — it stays in heaven).
 *   payout — heavenPayoutForRates(ratesByResource) when paid, else null.
 *   consumed — the soul id removed from the ascended roster when
 *     paid. FINAL REMOVAL: a paid heaven kill consumes the soul —
 *     converted into Mars-2 resources, it does NOT return to the
 *     Land of the Dead (it is not re-recorded, and it is gone from
 *     the ascended roster). A soul that was never in this device's
 *     roster (another device's ascension) still pays; there is
 *     simply nothing local to consume.
 * The caller credits payout.yields into the wallet itself
 * (walletAdd from lib/mars2/build-mode.js) — this module never
 * touches the wallet, so the payout stays pure and testable.
 */
export function recordHeavenKill(state, { soulId, ratesByResource, at = Date.now() } = {}) {
  const st = asState(state);
  const now = Number(at) || Date.now();
  const day = localDayString(now);
  const dayInfo = heavenDayFor(st, now);
  if (dayInfo.paidToday >= dayInfo.cap) {
    return { state: st, paid: false, reason: 'daily-cap', payout: null, consumed: false, day: dayInfo };
  }
  const payout = heavenPayoutForRates(ratesByResource);
  const consumed = typeof soulId === 'string' && !!soulId
    ? st.ascended.some((a) => a.soulId === soulId)
    : false;
  return {
    state: {
      ...st,
      ascended: typeof soulId === 'string' && !!soulId
        ? st.ascended.filter((a) => a.soulId !== soulId)
        : st.ascended,
      heavenPaidByDay: { ...st.heavenPaidByDay, [day]: dayInfo.paidToday + 1 },
    },
    paid: true,
    reason: 'ok',
    payout,
    consumed,
    day: { ...dayInfo, paidToday: dayInfo.paidToday + 1, remaining: dayInfo.remaining - 1 },
  };
}

// ── Device-local persistence ────────────────────────────────────
// store defaults to global localStorage when present; pass a fake
// store ({ getItem, setItem }) in tests. Never throws.
function defaultStore() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadSoulControlState(store = defaultStore()) {
  try {
    if (!store || typeof store.getItem !== 'function') return emptySoulControlState();
    const raw = store.getItem(SOUL_CONTROL_STORAGE_KEY);
    if (!raw) return emptySoulControlState();
    return asState(JSON.parse(raw));
  } catch {
    return emptySoulControlState();
  }
}

export function saveSoulControlState(state, store = defaultStore()) {
  try {
    if (!store || typeof store.setItem !== 'function') return false;
    store.setItem(SOUL_CONTROL_STORAGE_KEY, JSON.stringify(asState(state)));
    return true;
  } catch {
    return false;
  }
}

/**
 * THE HOOK — called from recordSoulArrival (lib/land-of-the-dead/
 * souls.js) for every arrival. Loads the device-local control
 * state, counts the kill (non-'user' kinds only, deduped by soul
 * id), saves, and returns the event ({ counted, starsFilled,
 * ascended, furyTripped, furyActive }) so the caller can show the
 * stars filling or fire the fury dispatch. Never throws: a
 * storage failure or a bad soul still returns { counted: false }.
 */
export function recordKillForArrival(soul, { at = Date.now(), store = defaultStore() } = {}) {
  try {
    if (!soul || typeof soul !== 'object') return { counted: false, reason: 'no-soul' };
    const state = loadSoulControlState(store);
    const { state: next, event } = recordKill(state, { soul, at });
    if (event.counted) saveSoulControlState(next, store);
    return event;
  } catch {
    return { counted: false, reason: 'error' };
  }
}

/** Chain law (Merlin Dec 15 2026): killed in Land of the Dead ->
 *  actual model ascends to heaven roster (identity preserved). */
export function ascendSoul(state, soul, at = Date.now()) {
  const st = asState(state);
  if (!soul || !soul.id || st.ascended.some((a) => a.soulId === soul.id)) return st;
  return { ...st, ascended: [...st.ascended, {
    soulId: soul.id, name: soul.name, kind: soul.kind, model: soul.model || null,
    origin: soul.origin, diedAt: soul.diedAt, heavenRealm: HEAVEN_AREAS[0].id, ascendedAt: at,
  }] };
}
export function recordAscension(soul, store = defaultStore()) {
  try { const next = ascendSoul(loadSoulControlState(store), soul); saveSoulControlState(next, store); return next; }
  catch { return null; }
}
