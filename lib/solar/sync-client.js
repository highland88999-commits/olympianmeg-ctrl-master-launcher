// lib/solar/sync-client.js
// SOLAR SUITE ROUND 3 — client half of server storage.
//
// The server is the source of truth; the device store
// (solar:systems:v1) is a cache that keeps working offline and
// before the migration runs. syncSystems() is the whole dance:
// pull the owner's server systems, merge with the device copy
// (union, newest wins, nothing dropped), push up whatever the
// server is missing — which is also the first-load migration of
// Round 1-2 device systems. Every outcome is reported honestly:
// 'synced', 'pending' (table not live yet), 'signed-out', or
// 'offline'. Nothing here fakes success.

import { loadSystems, saveSystems } from './systems.js';
import { mergeSystems, systemsNeedingPush, boundaryEntry } from './sync.js';

let cachedToken = null;
let cachedUserId = null;

async function getSession() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    cachedToken = (session && session.access_token) || null;
    cachedUserId = (session && session.user && session.user.id) || null;
    return session;
  } catch {
    cachedToken = null;
    cachedUserId = null;
    return null;
  }
}

async function api(path, { method = 'GET', body = null, auth = false } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (auth) {
    if (!cachedToken) await getSession();
    if (!cachedToken) return { status: 'signed-out' };
    headers.Authorization = `Bearer ${cachedToken}`;
  }
  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { status: 'offline' };
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (res.status === 401) { cachedToken = null; cachedUserId = null; }
  if (data && data.pending) return { status: 'pending', message: data.message };
  if (!res.ok || !data || data.ok !== true) {
    return { status: 'error', message: (data && data.message) || 'Solar system storage could not be reached.' };
  }
  return { status: 'ok', data };
}

/**
 * Full sync: pull mine, merge with device, push what's missing,
 * save the merged cache. Returns { status, systems, pushed,
 * message? } — systems is always the merged device list, so the
 * suite renders the same whether the server answered or not.
 */
export async function syncSystems() {
  const device = loadSystems().systems;
  const session = await getSession();
  if (!session) return { status: 'signed-out', systems: device, pushed: 0 };

  const mine = await api('/api/solar-systems?mine=1', { auth: true });
  if (mine.status !== 'ok') {
    return { status: mine.status, systems: device, pushed: 0, message: mine.message };
  }
  const serverSystems = mine.data.systems || [];
  const merged = mergeSystems(device, serverSystems);
  saveSystems({ v: 1, systems: merged });

  const toPush = systemsNeedingPush(merged, serverSystems, cachedUserId);
  let pushed = 0;
  if (toPush.length > 0) {
    const saved = await api('/api/solar-systems', {
      method: 'POST', auth: true, body: { systems: toPush },
    });
    if (saved.status !== 'ok') {
      return { status: saved.status, systems: merged, pushed: 0, message: saved.message };
    }
    pushed = toPush.length;
  }
  return { status: 'synced', systems: merged, pushed };
}

/** Push one system up after a birth or an alter. Honest status. */
export async function pushSystem(system) {
  if (!system) return { status: 'error' };
  const stamped = { ...system, updatedAtMs: Date.now() };
  const saved = await api('/api/solar-systems', {
    method: 'POST', auth: true, body: { system: stamped },
  });
  return { status: saved.status === 'ok' ? 'synced' : saved.status, message: saved.message };
}

/** Load one system by id for a share link (anyone may read). */
export async function fetchSharedSystem(systemId) {
  const result = await api(`/api/solar-systems?id=${encodeURIComponent(systemId)}`);
  if (result.status === 'ok') return { status: 'ok', system: result.data.system };
  return result;
}

/**
 * The boundary registry for the warp search: every system the
 * server knows, as minimal boundary entries. Falls back to an
 * empty list (device-known systems only) when pending/offline.
 */
export async function fetchBoundaries() {
  const result = await api('/api/solar-systems?boundaries=1');
  if (result.status !== 'ok') return { status: result.status, boundaries: [] };
  const boundaries = (result.data.boundaries || [])
    .map(boundaryEntry).filter(Boolean);
  return { status: 'ok', boundaries };
}

/** Plain-words sync status for the panel. */
export function syncStatusLine(result) {
  if (!result) return '';
  switch (result.status) {
    case 'synced':
      return result.pushed > 0
        ? `Saved to your account (${result.pushed} system${result.pushed === 1 ? '' : 's'} moved up). Share links work anywhere.`
        : 'Saved to your account. Share links work anywhere.';
    case 'pending':
      return 'Server storage is not live yet — systems are safe on this device and will move up when it is.';
    case 'signed-out':
      return 'Sign in and your systems save to your account, so share links work anywhere.';
    case 'offline':
      return 'Offline — systems are safe on this device and will sync when you reconnect.';
    default:
      return result.message || 'Systems are safe on this device.';
  }
}
