// lib/combat/medusa-statues-client.js — asking the account
// about creature statues (Merlin, Dec 28 2026: NPC statues
// persist across sessions; a direct hit crumbles one for
// everyone, pieces on the ground 3 s, then gone).
//
//   · Signed in: /api/medusa/creature-statues is the record —
//     statues load on realm entry, petrify writes them, a
//     crumble stamps crumbled_at server-side so the statue
//     stays gone for every player and session.
//   · Signed out, offline, or the SQL not run yet (route
//     answers 503 statue_sql_waiting): statues keep standing
//     on THIS device (localStorage, owned by the host) and
//     the result is labelled source:'device' with
//     STATUE_DEVICE_NOTE — honest, never pretending a device
//     statue is shared. A device crumble leaves a tombstone
//     so it stays gone here even if the shared row stands.
//
// Pure of DOM/storage/supabase imports (token + fetch
// injected) so node:test drives every branch, mirroring
// lib/combat/medusa-gaze-client.js. The host owns persisting
// the device state these helpers return.

import {
  STATUE_API_PATH, STATUE_DEVICE_NOTE, STATUE_MAX_PER_GAZE,
  cleanStatueRealm, creatureStatueRow, mergeCreatureStatues,
} from './medusa-statues.js';

async function callApi({ getToken, fetchImpl, method, path, body }) {
  const doFetch = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
  if (!doFetch) return { res: null, body: null, token: null };
  let token = null;
  try { token = getToken ? await getToken() : null; } catch { token = null; }
  if (method !== 'GET' && !token) return { res: null, body: null, token: null };
  try {
    const res = await doFetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const parsed = res ? await res.json().catch(() => null) : null;
    return { res, body: parsed, token };
  } catch {
    return { res: null, body: null, token };
  }
}

function deviceResult(statues, device) {
  return {
    ok: true,
    source: 'device',
    note: STATUE_DEVICE_NOTE,
    statues,
    device,
  };
}

/**
 * Load a realm's standing statues on entry. Server list when
 * reachable (merged over the device list, tombstones
 * honoured); the labelled device list otherwise.
 * device: { statues, crumbledIds } from parseStatueDeviceState.
 */
export async function loadCreatureStatues({
  realm, getToken, fetchImpl, device = { statues: [], crumbledIds: [] },
} = {}) {
  const cleanRealm = cleanStatueRealm(realm);
  if (!cleanRealm) return { ok: false, source: 'device', note: STATUE_DEVICE_NOTE, statues: [], device };
  const { res, body } = await callApi({
    getToken, fetchImpl, method: 'GET',
    path: `${STATUE_API_PATH}?realm=${encodeURIComponent(cleanRealm)}`,
  });
  if (res && res.status === 200 && body && body.ok === true && Array.isArray(body.statues)) {
    return {
      ok: true,
      source: 'account',
      note: null,
      statues: mergeCreatureStatues([device.statues, body.statues], device.crumbledIds),
      device,
    };
  }
  return deviceResult(
    mergeCreatureStatues([device.statues], device.crumbledIds), device);
}

/**
 * Record one gaze's new creature statues (up to five).
 * rows: creatureStatueRow inputs (or ready rows). On the
 * account path the server rows (real ids) come back; on the
 * device path each statue gets a device id and joins the
 * device state the host must persist.
 */
export async function recordCreatureStatues({
  realm, statues, getToken, fetchImpl,
  device = { statues: [], crumbledIds: [] }, nowMs = Date.now(),
} = {}) {
  const cleanRealm = cleanStatueRealm(realm);
  const rows = (statues || []).slice(0, STATUE_MAX_PER_GAZE)
    .map((s) => creatureStatueRow({ realm: cleanRealm, ...s }))
    .filter(Boolean);
  if (!cleanRealm || !rows.length) {
    return { ok: false, source: 'device', note: STATUE_DEVICE_NOTE, statues: [], device };
  }
  const { res, body } = await callApi({
    getToken, fetchImpl, method: 'POST', path: STATUE_API_PATH,
    body: { realm: cleanRealm, statues: rows },
  });
  if (res && res.status === 200 && body && body.ok === true && Array.isArray(body.statues)) {
    return {
      ok: true,
      source: 'account',
      note: null,
      statues: mergeCreatureStatues([body.statues], device.crumbledIds),
      device,
    };
  }
  const local = rows.map((row, i) => ({
    ...row,
    id: `device-${cleanRealm}-${nowMs}-${i}`,
    created_at: new Date(nowMs).toISOString(),
  }));
  const nextDevice = {
    statues: mergeCreatureStatues([device.statues, local], device.crumbledIds),
    crumbledIds: device.crumbledIds || [],
  };
  return deviceResult(mergeCreatureStatues([local], device.crumbledIds), nextDevice);
}

/**
 * Crumble one statue after a player's direct hit. The host
 * starts the 3 s pieces locally at the hit either way; this
 * makes it stick: server stamp when reachable (404 = already
 * gone, still a success — it stays gone), device tombstone
 * otherwise.
 */
export async function crumbleCreatureStatue({
  id, getToken, fetchImpl, device = { statues: [], crumbledIds: [] },
} = {}) {
  const statueId = typeof id === 'string' ? id : '';
  if (!statueId) return { ok: false, source: 'device', note: STATUE_DEVICE_NOTE, device };
  const nextDevice = {
    statues: mergeCreatureStatues([device.statues], [statueId]),
    crumbledIds: [...new Set([...(device.crumbledIds || []), statueId])],
  };
  if (statueId.startsWith('device-')) {
    return { ok: true, source: 'device', note: STATUE_DEVICE_NOTE, device: nextDevice };
  }
  const { res, body } = await callApi({
    getToken, fetchImpl, method: 'DELETE',
    path: `${STATUE_API_PATH}?id=${encodeURIComponent(statueId)}`,
  });
  if (res && body && body.ok === true) {
    return { ok: true, source: 'account', note: null, device: nextDevice };
  }
  if (res && res.status === 404) {
    // Already crumbled by another player: gone is gone.
    return { ok: true, source: 'account', note: null, alreadyGone: true, device: nextDevice };
  }
  return { ok: true, source: 'device', note: STATUE_DEVICE_NOTE, device: nextDevice };
}
