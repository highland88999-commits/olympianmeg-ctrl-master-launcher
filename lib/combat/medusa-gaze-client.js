// lib/combat/medusa-gaze-client.js — asking the account before
// the gaze fires (Merlin, Dec 28 2026: the 10-uses-per-rolling-
// 10-minutes limit is PER ACCOUNT in Supabase, not just device).
//
// The universal combat hook (components/combat/useCombatMode.js)
// calls spendGazeUseAccountFirst() on every GAZE secondary fire:
//   · Signed in: POST /api/combat/medusa-gaze with the Supabase
//     bearer token. The server counts the account's rolling
//     window across ALL devices and spends atomically
//     (supabase/medusa-gaze-uses.sql). Its verdict is final —
//     a 429 refusal means no gaze, however fresh this device is.
//   · Signed out, offline, or the SQL not run yet (route answers
//     503 gaze_sql_waiting): fall back to the device-local window
//     (lib/combat/medusa-gaze.js) and say so — source:'device',
//     note names the limit honestly. The fallback still enforces
//     10/10 min on this device; it just cannot see other devices.
//
// Pure of DOM/storage/supabase imports (token + fetch injected)
// so node:test drives every branch. The hook owns persistence
// of the device window and the orb snapshot.

import {
  GAZE_MAX_USES, GAZE_WINDOW_MS, formatGazeCooldown,
  gazeLimitSnapshot, trySpendGazeUse,
} from './medusa-gaze.js';

export const GAZE_API_PATH = '/api/combat/medusa-gaze';

export const GAZE_DEVICE_NOTE =
  'Gaze limit is on this device only — sign in and the '
  + '10-per-10-minutes limit follows your account.';
export const GAZE_SQL_WAITING_NOTE =
  'Gaze limit is on this device only for now — the account '
  + 'limit waits on supabase/medusa-gaze-uses.sql.';
export const GAZE_OFFLINE_NOTE =
  'Gaze limit is on this device only — the account limit '
  + 'could not be reached (offline?).';

/** Snapshot shape the orb face reads, tagged with its source. */
export function tagGazeSnapshot(snapshot, source, note = null) {
  return { ...snapshot, source, note };
}

/**
 * Age a server snapshot to `nowMs` without another request:
 * remaining holds, the retry countdown ticks down, and once it
 * elapses at least one slot is honestly free again (the exact
 * count is re-read on the next spend / peek).
 */
export function ageGazeSnapshot(server, nowMs = Date.now()) {
  if (!server || !Number.isFinite(server.atMs)) return null;
  const elapsed = Math.max(0, nowMs - server.atMs);
  const retryInMs = Math.max(0, (server.retryInMs || 0) - elapsed);
  let remaining = Math.max(0, Math.min(GAZE_MAX_USES, server.remaining ?? GAZE_MAX_USES));
  if (remaining === 0 && retryInMs === 0 && (server.retryInMs || 0) > 0) {
    remaining = 1; // the oldest use has left the window
  }
  return tagGazeSnapshot({
    limit: GAZE_MAX_USES,
    windowMs: GAZE_WINDOW_MS,
    used: GAZE_MAX_USES - remaining,
    remaining,
    retryInMs,
    ready: remaining > 0,
    label: remaining > 0
      ? `${remaining}/${GAZE_MAX_USES}`
      : formatGazeCooldown(retryInMs),
  }, 'account', null);
}

function snapshotFromServer(body, nowMs) {
  return ageGazeSnapshot({
    remaining: body.remaining,
    retryInMs: body.retryInMs,
    atMs: nowMs,
  }, nowMs);
}

/**
 * Spend one gaze use, account first.
 *   getToken: async () => access_token | null
 *   fetchImpl: fetch-shaped (injected for tests)
 *   localUses: this device's persisted window (ms timestamps)
 * Returns { ok, source:'account'|'device', snapshot, localUses,
 * note } — localUses is the (possibly updated) device window the
 * caller must persist. On an account spend the use is ALSO
 * mirrored into the device window, so a later offline fallback
 * on this device never under-counts what this device fired.
 * On an account refusal nothing is spent anywhere.
 */
export async function spendGazeUseAccountFirst({
  getToken, fetchImpl, localUses = [], nowMs = Date.now(),
} = {}) {
  const doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  let token = null;
  try { token = getToken ? await getToken() : null; } catch { token = null; }

  if (token && doFetch) {
    let res = null;
    let body = null;
    try {
      res = await doFetch(GAZE_API_PATH, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      body = res ? await res.json().catch(() => null) : null;
    } catch { res = null; body = null; }

    if (res && body && (res.status === 200 || res.status === 429)
        && typeof body.ok === 'boolean'
        && Number.isFinite(body.remaining)) {
      const snapshot = snapshotFromServer(body, nowMs);
      if (!body.ok) {
        return { ok: false, source: 'account', snapshot, localUses, note: null };
      }
      const mirrored = trySpendGazeUse(localUses, nowMs);
      return {
        ok: true, source: 'account', snapshot,
        localUses: mirrored.ok ? mirrored.uses : localUses,
        note: null,
      };
    }
    // 401 (session gone), 503 (SQL waiting / service down), 5xx,
    // or an unreadable body: honest device fallback, labelled.
    const note = body && body.code === 'gaze_sql_waiting'
      ? GAZE_SQL_WAITING_NOTE : GAZE_OFFLINE_NOTE;
    return deviceSpend(localUses, nowMs, note);
  }

  return deviceSpend(localUses, nowMs, GAZE_DEVICE_NOTE);
}

function deviceSpend(localUses, nowMs, note) {
  const spend = trySpendGazeUse(localUses, nowMs);
  return {
    ok: spend.ok,
    source: 'device',
    snapshot: tagGazeSnapshot(spend.snapshot, 'device', note),
    localUses: spend.uses,
    note,
  };
}

/**
 * Read-only account snapshot for the orb face (no use spent).
 * Returns the tagged snapshot, or null when signed out / offline /
 * SQL waiting — the caller then shows the device window, labelled.
 */
export async function peekGazeAccount({ getToken, fetchImpl, nowMs = Date.now() } = {}) {
  const doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  let token = null;
  try { token = getToken ? await getToken() : null; } catch { token = null; }
  if (!token || !doFetch) return null;
  try {
    const res = await doFetch(GAZE_API_PATH, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res || res.status !== 200) return null;
    const body = await res.json().catch(() => null);
    if (!body || body.ok !== true || !Number.isFinite(body.remaining)) return null;
    return snapshotFromServer(body, nowMs);
  } catch { return null; }
}

/** Device-window snapshot, honestly labelled (orb face default). */
export function deviceGazeSnapshot(localUses, nowMs = Date.now()) {
  return tagGazeSnapshot(
    gazeLimitSnapshot(localUses, nowMs), 'device', GAZE_DEVICE_NOTE);
}
