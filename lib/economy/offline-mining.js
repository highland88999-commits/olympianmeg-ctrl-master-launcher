// lib/economy/offline-mining.js
// OFFLINE MINING — shared helper (Merlin, Dec 6, 2026).
//
// One rule, every world that mines: a mine claimed by a user keeps
// working while they are away, at 1/8th live speed, and NEVER past
// its cap. The cap is per-tier and rises with each upgrade — the
// caller passes the CURRENT tier's cap, so an upgrade mid-absence
// raises the ceiling for the remainder.
//
// World-agnostic on purpose: Mars 2 calls these with its own rate
// and cap tables (lib/mars2/build-mode.js MINE_OUTPUT_PER_MIN /
// MINE_CAPACITY); the Jupiter 1 helium mines of the spacecraft
// push call the SAME functions with helium's rate/cap table, and
// nothing here changes. No world ids, no Mars constants, no DOM,
// no React — pure, node-safe, tests drive it directly.

/** Offline mining runs at 1/8th live speed (Merlin, Dec 6, 2026). */
export const OFFLINE_RATE_DIVISOR = 8;

/**
 * Credit offline accrual for ONE mine.
 *
 *   ratePerMin — the mine's live output per minute at its CURRENT
 *     tier (crew included: the caller folds crew into the rate, the
 *     same number the live tick uses).
 *   cap — the mine's CURRENT tier cap. The accrual stops here, never
 *     past it, however long the absence.
 *   accrued — what the mine already holds (unbanked).
 *   lastSeenMs — epoch ms the mine was last known ticking (the
 *     newest stamp known: local or server — see latestLastSeen).
 *   nowMs — epoch ms of the reopen (defaults to now).
 *
 * Returns { credited, accrued, lastSeenMs } — accrued is the new
 * holding (still capped), lastSeenMs is nowMs (the clock restarts
 * at the reopen, so the same span can never pay twice).
 * Zero or negative elapsed time credits nothing; a mine already
 * at its cap credits zero.
 */
export function offlineAccrual({ ratePerMin, cap, accrued, lastSeenMs, nowMs = Date.now() }) {
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const start = Number.isFinite(lastSeenMs) ? lastSeenMs : now;
  const elapsedMin = Math.max(0, (now - start) / 60000);
  const rate = Math.max(0, Number(ratePerMin) || 0);
  const capNum = Math.max(0, Number(cap) || 0);
  const have = Math.max(0, Number(accrued) || 0);
  const room = Math.max(0, capNum - have);
  const credited = Math.min(room, (rate * elapsedMin) / OFFLINE_RATE_DIVISOR);
  return { credited, accrued: have + credited, lastSeenMs: now };
}

/**
 * The newest last-seen stamp known for a mine — local or server,
 * whichever is later. The anti-double-credit anchor: the reopen
 * credits once from this stamp, and the clock restarts there, so
 * the same absence can never pay on two devices. Missing or
 * invalid stamps are ignored; null when neither side knows one.
 */
export function latestLastSeen(localMs, serverMs) {
  const known = [localMs, serverMs].filter((v) => Number.isFinite(v));
  if (known.length === 0) return null;
  return Math.max(...known);
}
