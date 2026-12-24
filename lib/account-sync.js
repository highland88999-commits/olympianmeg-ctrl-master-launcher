// lib/account-sync.js — ACCOUNT SYNC (Dec 20): per-user JSON bundles
// for the device-first apps (notepad, calendar, business-services,
// education, housing, job-board), stored in public.user_sync_state
// (supabase/account-sync.sql) behind /api/account-sync.
//
// Saved on this device and synced to your account when signed in.
// The device copy is always kept; sync is silent and best-effort —
// signed out, setup pending (SQL not run yet), or offline all fall
// back to the device copy with no error shown and nothing fake-saved.
//
// Pure helpers (allowlist, size cap, merges) are dependency-free and
// unit-tested (tests/account-sync.test.mjs). The client load/save
// functions lazy-import the Supabase browser client so this module
// stays importable from Node tests and the API route.

export const ACCOUNT_SYNC_KEYS = Object.freeze([
  'notepad',
  'calendar',
  'business-services',
  'education',
  'housing',
  'job-board',
  'guillotine',
  'preferences',
  'elevator',
]);

export const ACCOUNT_SYNC_MAX_BYTES = 512 * 1024;

export function isAccountSyncKey(key) {
  return typeof key === 'string' && ACCOUNT_SYNC_KEYS.includes(key);
}

export function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Byte length of a value as JSON (what the 512KB cap measures). */
export function accountSyncByteLength(data) {
  try {
    return new TextEncoder().encode(JSON.stringify(data)).length;
  } catch {
    return Infinity;
  }
}

/**
 * Validate an untrusted sync payload.
 *   { ok: true } | { ok: false, status, error }
 */
export function validateAccountSyncPayload(key, data) {
  if (!isAccountSyncKey(key)) {
    return { ok: false, status: 400, error: 'Unknown sync key.' };
  }
  if (!isPlainObject(data)) {
    return { ok: false, status: 400, error: 'Sync data must be an object.' };
  }
  if (accountSyncByteLength(data) > ACCOUNT_SYNC_MAX_BYTES) {
    return { ok: false, status: 413, error: 'Sync data is too large (512KB cap).' };
  }
  return { ok: true };
}

/** True when a Supabase/PostgREST error means user_sync_state is absent. */
export function isMissingSyncTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return code === '42P01' || code === 'PGRST205' || /does not exist|schema cache/i.test(msg);
}

// --- merge helpers ----------------------------------------------------------
// All merges are pure: inputs are never mutated. Union semantics mean
// an item deleted on one device can reappear from another device's
// older copy until that device syncs the deletion — the honest cost
// of never losing a saved item to a stale overwrite.

function itemKey(item) {
  if (item && typeof item === 'object') {
    if (item.id != null) return `id:${item.id}`;
    try { return `json:${JSON.stringify(item)}`; } catch { return null; }
  }
  return `${typeof item}:${String(item)}`;
}

/** Union of two arrays (ids or entries), local order first, deduped. */
export function unionArray(local, server) {
  const out = [];
  const seen = new Set();
  for (const list of [local, server]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const k = itemKey(item);
      if (k === null || seen.has(k)) continue;
      seen.add(k);
      out.push(item);
    }
  }
  return out;
}

/**
 * Merge two plain objects key by key: arrays union, nested objects
 * merge recursively (checklists), scalars keep the local value when
 * present. Used for the suite bundles (shortlist/compare/checklists/
 * reminders/saved-searches/tracker keyed by their localStorage keys).
 */
export function mergeSuiteBundle(local, server) {
  const a = isPlainObject(local) ? local : {};
  const b = isPlainObject(server) ? server : {};
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const lv = a[key];
    const sv = b[key];
    if (Array.isArray(lv) || Array.isArray(sv)) {
      out[key] = unionArray(lv, sv);
    } else if (isPlainObject(lv) || isPlainObject(sv)) {
      out[key] = mergeSuiteBundle(
        isPlainObject(lv) ? lv : {},
        isPlainObject(sv) ? sv : {}
      );
    } else {
      out[key] = lv !== undefined ? lv : sv;
    }
  }
  return out;
}

function noteStamp(note) {
  const t = Number(note && (note.updatedAt || note.createdAt)) || 0;
  return Number.isFinite(t) ? t : 0;
}

/**
 * Merge notepad notes by id — the newer updatedAt/createdAt wins.
 * Sorted newest first, matching the page's list order.
 */
export function mergeNotes(local, server) {
  const byId = new Map();
  for (const list of [server, local]) {
    if (!Array.isArray(list)) continue;
    for (const note of list) {
      if (!note || typeof note !== 'object' || note.id == null) continue;
      const prev = byId.get(note.id);
      if (!prev || noteStamp(note) >= noteStamp(prev)) byId.set(note.id, note);
    }
  }
  return [...byId.values()].sort((x, y) => noteStamp(y) - noteStamp(x));
}

/** Union two date-keyed maps ({ 'YYYY-MM-DD': [items] }) by item id. */
export function unionDateMap(local, server) {
  const a = isPlainObject(local) ? local : {};
  const b = isPlainObject(server) ? server : {};
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    out[key] = unionArray(a[key], b[key]);
  }
  return out;
}

/**
 * Merge calendar bundles { events, tasks, prefs, updatedAt }.
 * A strictly newer server stamp wins whole (its deletions count);
 * otherwise events and tasks union by id and local prefs stand.
 */
export function mergeCalendarBundle(local, server) {
  const a = isPlainObject(local) ? local : {};
  const b = isPlainObject(server) ? server : {};
  const localStamp = Number(a.updatedAt) || 0;
  const serverStamp = Number(b.updatedAt) || 0;
  if (serverStamp > localStamp && (b.events || b.tasks || b.prefs)) {
    return {
      events: isPlainObject(b.events) ? b.events : {},
      tasks: isPlainObject(b.tasks) ? b.tasks : {},
      prefs: isPlainObject(b.prefs) ? b.prefs : (isPlainObject(a.prefs) ? a.prefs : {}),
      updatedAt: serverStamp,
    };
  }
  return {
    events: unionDateMap(a.events, b.events),
    tasks: unionDateMap(a.tasks, b.tasks),
    prefs: isPlainObject(a.prefs) ? a.prefs : (isPlainObject(b.prefs) ? b.prefs : {}),
    updatedAt: Math.max(localStamp, serverStamp),
  };
}

// --- client load/save -------------------------------------------------------
// Silent device fallback: every failure path resolves null (load) or
// false (save) and never throws. loadAccountSync distinguishes
// "signed in, nothing stored yet" ({}) from "unavailable" (null) so
// pages only start pushing after a successful load — a local subset
// can never overwrite the account bundle sight-unseen.

async function sessionToken() {
  try {
    const { supabase } = await import('./supabase');
    const { data } = await supabase.auth.getSession();
    return (data && data.session && data.session.access_token) || null;
  } catch {
    return null;
  }
}

/**
 * Load this account's bundle for `key`.
 * Returns the stored object, {} when signed in with nothing stored
 * yet, or null when signed out / setup pending / unreachable.
 */
export async function loadAccountSync(key) {
  if (!isAccountSyncKey(key)) return null;
  try {
    const token = await sessionToken();
    if (!token) return null;
    const res = await fetch(`/api/account-sync?key=${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    if (!json || !json.ok) return null;
    if (json.data == null) return {};
    return isPlainObject(json.data) ? json.data : null;
  } catch {
    return null;
  }
}

const SAVE_DEBOUNCE_MS = 800;
const pendingSaves = new Map(); // key -> { data, timer, resolvers }

/**
 * Save this account's bundle for `key`, debounced per key so rapid
 * edits collapse into one PUT. Resolves true only when the server
 * accepted it; false on any fallback (signed out, setup pending…).
 */
export function saveAccountSync(key, data) {
  if (!validateAccountSyncPayload(key, data).ok) return Promise.resolve(false);
  return new Promise((resolve) => {
    const prev = pendingSaves.get(key);
    if (prev) clearTimeout(prev.timer);
    const resolvers = prev ? [...prev.resolvers, resolve] : [resolve];
    const timer = setTimeout(async () => {
      pendingSaves.delete(key);
      let ok = false;
      try {
        const token = await sessionToken();
        if (token) {
          const res = await fetch(`/api/account-sync?key=${encodeURIComponent(key)}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ data }),
          });
          ok = res.ok;
        }
      } catch {
        ok = false;
      }
      for (const r of resolvers) r(ok);
    }, SAVE_DEBOUNCE_MS);
    pendingSaves.set(key, { data, timer, resolvers });
  });
}
