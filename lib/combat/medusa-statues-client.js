// lib/combat/medusa-statues-client.js — asking the account
// about creature statues (Merlin, Dec 28 2026: NPC statues
// persist across sessions; a direct hit crumbles one for
// everyone, pieces on the ground 3 s, then gone).
//
//   · Signed in: /api/medusa/creature-statues is the record —
//     statues load on realm entry, petrify writes them, a
//     crumble stamps crumbled_at server-side so the statue
//     stays gone for every player and session.
//   · Signed out or offline: statues keep standing on THIS
//     device (localStorage, owned by the host) and the result
//     is labelled source:'device' with the note naming the
//     real reason — sign in, or the shared record unreachable.
//     The persist SQL ran Dec 28 2026; no note blames it.
//     A device crumble leaves a tombstone so it stays gone
//     here even if the shared row stands. Device statues
//     recorded signed-out are PROMOTED to the shared record
//     on the next signed-in load, so "device only" is a
//     waiting room, never a life sentence.
//
// Pure of DOM/storage/supabase imports (token + fetch
// injected) so node:test drives every branch, mirroring
// lib/combat/medusa-gaze-client.js. The host owns persisting
// the device state these helpers return.

import {
  STATUE_API_PATH, STATUE_DEVICE_NOTE, STATUE_MAX_PER_GAZE,
  STATUE_OFFLINE_NOTE, cleanStatueRealm, creatureStatueRow,
  mergeCreatureStatues,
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

function deviceResult(statues, device, note = STATUE_DEVICE_NOTE) {
  return {
    ok: true,
    source: 'device',
    note,
    statues,
    device,
  };
}

// Why a write fell back to the device: no session (or the
// server rejected it) means sign in; anything else means
// the shared record could not be reached.
function fallbackNote(token, res) {
  if (!token || (res && res.status === 401)) return STATUE_DEVICE_NOTE;
  return STATUE_OFFLINE_NOTE;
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
  if (!cleanRealm) return { ok: false, source: 'device', note: null, statues: [], device };
  const { res, body, token } = await callApi({
    getToken, fetchImpl, method: 'GET',
    path: `${STATUE_API_PATH}?realm=${encodeURIComponent(cleanRealm)}`,
  });
  if (res && res.status === 200 && body && body.ok === true && Array.isArray(body.statues)) {
    // Promote device-only statues (recorded signed-out or
    // offline) to the shared record now that a session is
    // here — otherwise they stay device-only forever and
    // the banner keeps coming back. A device statue already
    // standing server-side at the same place is the same
    // statue: drop the device copy, never double it.
    const server = mergeCreatureStatues([body.statues], device.crumbledIds);
    const deviceOnly = mergeCreatureStatues([device.statues], device.crumbledIds)
      .filter((s) => String(s.id).startsWith('device-'));
    let nextDevice = device;
    let promoted = [];
    let note = null;
    if (deviceOnly.length) {
      const alreadyShared = (s) => server.some((r) => r.creature_kind === s.creature_kind
        && Math.abs(r.x - s.x) < 0.01 && Math.abs(r.z - s.z) < 0.01);
      const waiting = deviceOnly.filter((s) => !alreadyShared(s));
      const settled = deviceOnly.filter(alreadyShared);
      if (token && waiting.length) {
        for (let i = 0; i < waiting.length; i += STATUE_MAX_PER_GAZE) {
          const chunk = waiting.slice(i, i + STATUE_MAX_PER_GAZE);
          const rows = chunk.map((s) => creatureStatueRow({
            realm: cleanRealm, creatureKind: s.creature_kind,
            name: s.name, pos: s.pos, heading: s.heading,
            appearance: s.victim_appearance,
            petrifierName: s.petrifier_name,
          })).filter(Boolean);
          const post = await callApi({
            getToken: async () => token, fetchImpl, method: 'POST',
            path: STATUE_API_PATH, body: { realm: cleanRealm, statues: rows },
          });
          if (post.res && post.res.status === 200 && post.body
            && post.body.ok === true && Array.isArray(post.body.statues)) {
            promoted = [...promoted, ...post.body.statues];
            settled.push(...chunk);
          } else {
            note = fallbackNote(token, post.res);
            break;
          }
        }
      } else if (waiting.length) {
        note = STATUE_DEVICE_NOTE;
      }
      if (settled.length) {
        const gone = new Set(settled.map((s) => s.id));
        nextDevice = {
          statues: mergeCreatureStatues([device.statues], [...gone]),
          crumbledIds: device.crumbledIds || [],
        };
      }
    }
    return {
      ok: true,
      source: 'account',
      note,
      statues: mergeCreatureStatues(
        [nextDevice.statues, server, promoted], device.crumbledIds),
      device: nextDevice,
    };
  }
  // The load read is public — failing it is never a sign-in
  // problem, only an unreachable shared record.
  return deviceResult(
    mergeCreatureStatues([device.statues], device.crumbledIds),
    device, STATUE_OFFLINE_NOTE);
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
    return { ok: false, source: 'device', note: null, statues: [], device };
  }
  const { res, body, token } = await callApi({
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
  return deviceResult(
    mergeCreatureStatues([local], device.crumbledIds),
    nextDevice, fallbackNote(token, res));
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
  if (!statueId) return { ok: false, source: 'device', note: null, device };
  const nextDevice = {
    statues: mergeCreatureStatues([device.statues], [statueId]),
    crumbledIds: [...new Set([...(device.crumbledIds || []), statueId])],
  };
  if (statueId.startsWith('device-')) {
    // A device statue crumbling needs no banner: nobody else
    // ever saw it stand, and now it is gone here too.
    return { ok: true, source: 'device', note: null, device: nextDevice };
  }
  const { res, body, token } = await callApi({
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
  return {
    ok: true, source: 'device',
    note: fallbackNote(token, res), device: nextDevice,
  };
}
