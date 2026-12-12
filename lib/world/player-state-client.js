// lib/world/player-state-client.js — the browser store + adapter
// registry for the shared player-state record
// (lib/world/player-state.js).
//
// PERSISTENCE (the house pattern — backpack/concourse):
//   · localStorage instantly under 'olympus:world-state:v1'
//     (a signed-out traveller's poses live on this device);
//   · /api/ui-state across logins and devices: when a session
//     exists, the account copy (preferences.world_state) is
//     merged newest-per-world on load and every change is
//     written back debounced. Signed out = local only, no calls.
//   · flush on hide: visibilitychange->hidden, pagehide and
//     beforeunload save every registered adapter and push the
//     account copy with keepalive.
//
// ADAPTERS: a world registers how to read/write its player pose
// once it is ready to accept a restore:
//
//   const unregister = registerWorldAdapter({
//     key: 'zombies',              // whitelisted world key
//     route: '/zombies',           // string | string[] (optional)
//     label: 'Zombies',            // for the BASE orb (optional)
//     base: { x, y, z, yaw, pitch }, // pose or () => pose
//     getPose: () => ({ x, y, z, yaw, pitch }),
//     setPose: (pose, { source }) => { … }, // source: 'restore' | 'base'
//     getExtra: () => ({ … }),     // optional small JSON extras
//     canReturn: true,             // bool | () => bool (optional)
//     returnToBase: (target) => { … }, // optional custom glide;
//                                   // default is setPose(target)
//   });
//
// On registration the saved pose restores immediately (local
// copy). When the account copy lands, a world re-restores ONLY
// if the account entry is newer than what was restored, the
// adapter registered within ACCOUNT_RESTORE_WINDOW_MS, and the
// player has not moved since the restore — a late account reply
// never yanks a player who is already playing. Poses save every
// SAVE_INTERVAL_MS (only when moved), on unregister, and on
// hide/unload.
//
// No React here — components/world/WorldPersistence.jsx is the
// React seat (overlay + useWorldPersistence hook).

import {
  emptyPlayerState,
  isValidWorldKey,
  mergePlayerStates,
  parsePlayerState,
  posesClose,
  returnToBaseTarget,
  sanitizePlayerState,
  sanitizePose,
  upsertWorldState,
} from './player-state.js';

/** localStorage key for the device copy of the record. */
export const WORLD_STATE_STORAGE_KEY = 'olympus:world-state:v1';
/** The /api/ui-state preferences key for the account copy. */
export const WORLD_STATE_UI_STATE_KEY = 'world_state';
/** Debounce for the /api/ui-state write after a change (ms). */
export const WORLD_STATE_SAVE_DEBOUNCE_MS = 1500;
/** How often a registered adapter's pose is saved (ms). */
export const WORLD_STATE_SAVE_INTERVAL_MS = 5000;
/** Account re-restore is only allowed this soon after register. */
export const ACCOUNT_RESTORE_WINDOW_MS = 10000;

let record = null; // null until first local load
let accountLoadPromise = null;
let accountLoaded = false;
let cachedToken = null;
let saveTimer = null;
let hideListenersInstalled = false;

// key -> { adapter, registeredAt, restoredPose, restoredUpdatedAt,
//          lastSavedPose, lastSavedExtraJson, timer, suppressSaveUntil }
const adapters = new Map();
const listeners = new Set();

function emit() {
  for (const fn of [...listeners]) {
    try { fn(); } catch { /* a listener's error is its own */ }
  }
}

/** Subscribe to adapter-registry changes. Returns an unsubscribe. */
export function subscribeWorldAdapters(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function readLocal() {
  try {
    if (typeof localStorage === 'undefined') return emptyPlayerState();
    return parsePlayerState(localStorage.getItem(WORLD_STATE_STORAGE_KEY));
  } catch {
    return emptyPlayerState();
  }
}

function writeLocal() {
  try {
    if (typeof localStorage === 'undefined' || !record) return;
    localStorage.setItem(WORLD_STATE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // storage unavailable/full — poses just won't persist on-device
  }
}

function ensureLoaded() {
  if (!record) record = readLocal();
  installHideListeners();
  return record;
}

/** The current record (loads the device copy on first call). */
export function getWorldStateRecord() {
  return ensureLoaded();
}

/** One world's saved entry, or null. */
export function getSavedWorldEntry(key) {
  if (!isValidWorldKey(key)) return null;
  return ensureLoaded().worlds[key] || null;
}

async function getToken() {
  if (cachedToken) return cachedToken;
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    cachedToken = session?.access_token || null;
    return cachedToken;
  } catch {
    return null;
  }
}

/**
 * Push the record to the account copy now (no-op signed out).
 * `keepalive` is for hide/unload flushes. Returns true on a 2xx.
 */
export async function flushWorldState({ keepalive = false } = {}) {
  ensureLoaded();
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const token = keepalive && cachedToken ? cachedToken : await getToken();
  if (!token) return false;
  try {
    const res = await fetch('/api/ui-state', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ preferences: { [WORLD_STATE_UI_STATE_KEY]: record } }),
      keepalive,
    });
    if (res && res.status === 401) cachedToken = null;
    return !!(res && res.ok);
  } catch {
    return false; // offline — localStorage already holds it
  }
}

function scheduleAccountSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void flushWorldState();
  }, WORLD_STATE_SAVE_DEBOUNCE_MS);
}

function setRecord(next, { save = true } = {}) {
  record = sanitizePlayerState(next);
  writeLocal();
  if (save) scheduleAccountSave();
}

/**
 * Save one world's pose into the record: localStorage instantly,
 * account copy debounced. Returns the stored entry or null.
 */
export function saveWorldPose(key, pose, options = {}) {
  ensureLoaded();
  const existing = record.worlds[key];
  const updatedAt = options.updatedAt === undefined ? Date.now() : options.updatedAt;
  if (existing && !options.force && existing.updatedAt > updatedAt) return existing;
  setRecord(upsertWorldState(record, key, pose, { ...options, updatedAt }));
  return record.worlds[key] || null;
}

function resolveAdapterBase(adapter) {
  try {
    let base = adapter ? adapter.base : null;
    // A base may be a pose, () => pose, or (through the React
    // hook's delegating wrapper) () => (() => pose | pose).
    for (let i = 0; i < 3 && typeof base === 'function'; i += 1) base = base();
    return sanitizePose(base);
  } catch {
    return null;
  }
}

function adapterCanReturn(adapter) {
  try {
    const gate = adapter ? adapter.canReturn : undefined;
    if (typeof gate === 'function') return !!gate();
    return gate !== false;
  } catch {
    return false;
  }
}

function safeGetPose(adapter) {
  try {
    return sanitizePose(adapter.getPose());
  } catch {
    return null;
  }
}

function safeGetExtra(adapter) {
  if (!adapter || typeof adapter.getExtra !== 'function') return undefined;
  try {
    return adapter.getExtra();
  } catch {
    return undefined;
  }
}

function restoreInto(reg, entry) {
  if (!entry) return false;
  const pose = sanitizePose(entry);
  if (!pose) return false;
  try {
    reg.adapter.setPose({ ...pose }, { source: 'restore', entry });
  } catch {
    return false;
  }
  reg.restoredPose = pose;
  reg.restoredUpdatedAt = entry.updatedAt || 0;
  reg.lastSavedPose = pose;
  return true;
}

/**
 * Save a registered adapter's current pose. Skips the write when
 * the player has not moved since the last save (so standing
 * still never refreshes updatedAt and clobbers a newer save from
 * another device). `force` writes regardless.
 */
export function saveWorldAdapter(key, { force = false } = {}) {
  const reg = adapters.get(key);
  if (!reg) return null;
  if (!force && Date.now() < reg.suppressSaveUntil) return getSavedWorldEntry(key);
  const pose = safeGetPose(reg.adapter);
  if (!pose) return null;
  const extra = safeGetExtra(reg.adapter);
  const extraJson = extra === undefined ? null : JSON.stringify(extra);
  const existing = getSavedWorldEntry(key);
  if (
    !force && existing && reg.lastSavedPose &&
    posesClose(pose, reg.lastSavedPose) &&
    extraJson === reg.lastSavedExtraJson
  ) {
    return existing;
  }
  const entry = saveWorldPose(key, pose, {
    base: resolveAdapterBase(reg.adapter) || undefined,
    extra,
    force: true,
  });
  reg.lastSavedPose = pose;
  reg.lastSavedExtraJson = extraJson;
  return entry;
}

function saveAllAdapters() {
  for (const key of [...adapters.keys()]) saveWorldAdapter(key);
}

function installHideListeners() {
  if (hideListenersInstalled || typeof window === 'undefined') return;
  hideListenersInstalled = true;
  const flush = () => {
    saveAllAdapters();
    void flushWorldState({ keepalive: true });
  };
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
  } catch {
    /* best-effort */
  }
}

/**
 * Load the account copy and merge it newest-per-world with the
 * device copy. Signed out = local only (and a later call retries,
 * so signing in mid-session still picks the account copy up).
 * Idempotent while a load is in flight or has succeeded.
 */
export function initWorldState() {
  ensureLoaded();
  if (accountLoaded) return Promise.resolve(record);
  if (accountLoadPromise) return accountLoadPromise;
  accountLoadPromise = (async () => {
    const token = await getToken();
    if (!token) {
      accountLoadPromise = null; // signed out — allow a later retry
      return record;
    }
    try {
      const res = await fetch('/api/ui-state', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (res && res.status === 401) cachedToken = null;
      if (!res || !res.ok) {
        // Route not wired / server error — allow a later retry
        // instead of marking the account copy loaded for good.
        accountLoadPromise = null;
        return record;
      }
      const data = await res.json().catch(() => null);
      const server = data && data.preferences
        ? data.preferences[WORLD_STATE_UI_STATE_KEY]
        : null;
      accountLoaded = true;
      if (!server) {
        // No account copy yet: ours becomes it (when we have one).
        if (Object.keys(record.worlds).length > 0) scheduleAccountSave();
        return record;
      }
      const merged = mergePlayerStates(record, server);
      const serverSane = sanitizePlayerState(server);
      setRecord(merged, {
        save: JSON.stringify(merged) !== JSON.stringify(serverSane),
      });
      // Re-restore adapters whose account entry beat what they
      // restored locally — only inside the window, only unmoved.
      const now = Date.now();
      for (const reg of adapters.values()) {
        const entry = record.worlds[reg.adapter.key];
        if (!entry) continue;
        const accountEntry = serverSane.worlds[reg.adapter.key];
        if (!accountEntry || accountEntry.updatedAt <= reg.restoredUpdatedAt) continue;
        if (entry.updatedAt !== accountEntry.updatedAt) continue;
        if (now - reg.registeredAt > ACCOUNT_RESTORE_WINDOW_MS) continue;
        const current = safeGetPose(reg.adapter);
        const unmoved = !reg.restoredPose ||
          (current && posesClose(current, reg.restoredPose, 0.01));
        if (unmoved) restoreInto(reg, entry);
      }
      return record;
    } catch {
      accountLoadPromise = null; // offline — a later call may retry
      return record;
    }
  })();
  return accountLoadPromise;
}

/**
 * Register a world's pose adapter (see the header for the shape).
 * Restores the saved pose immediately, saves periodically, and
 * returns an unregister function (which saves one last time).
 * Re-registering the same key replaces the old adapter. An
 * invalid adapter registers nothing and returns a no-op.
 */
export function registerWorldAdapter(adapter) {
  if (
    !adapter || !isValidWorldKey(adapter.key) ||
    typeof adapter.getPose !== 'function' ||
    typeof adapter.setPose !== 'function'
  ) {
    return () => {};
  }
  ensureLoaded();
  const previous = adapters.get(adapter.key);
  if (previous) {
    clearInterval(previous.timer);
    adapters.delete(adapter.key);
  }
  const reg = {
    adapter,
    registeredAt: Date.now(),
    restoredPose: null,
    restoredUpdatedAt: 0,
    lastSavedPose: null,
    lastSavedExtraJson: null,
    suppressSaveUntil: 0,
    timer: null,
  };
  adapters.set(adapter.key, reg);

  // Fold the adapter's declared base into a stored entry that
  // lacks one (preserving pose + updatedAt), so return-to-base
  // keeps working even if the adapter later omits `base`.
  const entry = getSavedWorldEntry(adapter.key);
  const base = resolveAdapterBase(adapter);
  if (entry && base && !posesClose(entry.base, base)) {
    setRecord({
      v: record.v,
      worlds: { ...record.worlds, [adapter.key]: { ...entry, base } },
    });
  }

  restoreInto(reg, getSavedWorldEntry(adapter.key));
  reg.timer = setInterval(() => saveWorldAdapter(adapter.key), WORLD_STATE_SAVE_INTERVAL_MS);
  emit();
  void initWorldState();

  return () => {
    if (adapters.get(adapter.key) !== reg) return;
    saveWorldAdapter(adapter.key);
    clearInterval(reg.timer);
    adapters.delete(adapter.key);
    emit();
  };
}

/** All registered adapters, in registration order. */
export function getWorldAdapters() {
  return [...adapters.values()].map((reg) => reg.adapter);
}

function routeMatches(adapter, pathname) {
  if (!adapter || typeof pathname !== 'string') return false;
  if (typeof adapter.matchRoute === 'function') {
    try { return !!adapter.matchRoute(pathname); } catch { return false; }
  }
  const routes = Array.isArray(adapter.route) ? adapter.route : [adapter.route];
  return routes.some((route) => (
    typeof route === 'string' && route.length > 0 &&
    (pathname === route || pathname.startsWith(`${route.replace(/\/$/, '')}/`))
  ));
}

/**
 * The adapter serving `pathname` (longest matching route wins),
 * or null. Adapters without a route never match here — the
 * overlay falls back to the full-viewport-canvas signal for them.
 */
export function getWorldAdapterForRoute(pathname) {
  let best = null;
  let bestLen = -1;
  for (const adapter of getWorldAdapters()) {
    if (!routeMatches(adapter, pathname)) continue;
    const routes = Array.isArray(adapter.route) ? adapter.route : [adapter.route];
    const len = Math.max(0, ...routes.map((r) => (typeof r === 'string' ? r.length : 0)));
    if (len >= bestLen) {
      best = adapter;
      bestLen = len;
    }
  }
  return best;
}

/** True when the BASE orb should offer itself for `key`. */
export function canReturnToBase(key) {
  const reg = adapters.get(key);
  if (!reg || !adapterCanReturn(reg.adapter)) return false;
  return !!returnToBaseTarget(
    ensureLoaded(), key, resolveAdapterBase(reg.adapter),
  );
}

/**
 * Send the player back to `key`'s base: the adapter's custom
 * returnToBase(target) glide when provided, else setPose(target).
 * The base pose is saved as the world's pose either way. Returns
 * the target pose, or null when there is no adapter/base or the
 * adapter's canReturn gate is closed.
 */
export function returnToBase(key) {
  const reg = adapters.get(key);
  if (!reg || !adapterCanReturn(reg.adapter)) return null;
  const target = returnToBaseTarget(
    ensureLoaded(), key, resolveAdapterBase(reg.adapter),
  );
  if (!target) return null;
  let custom = typeof reg.adapter.returnToBase === 'function';
  try {
    // A custom glide returning false means "not handled" (the
    // React hook's delegating wrapper does this when the world
    // provides no glide) — fall back to the instant setPose.
    if (custom && reg.adapter.returnToBase({ ...target }) === false) custom = false;
    if (!custom) reg.adapter.setPose({ ...target }, { source: 'base' });
  } catch {
    return null;
  }
  // Persist the base as the pose. During a custom glide the
  // periodic save is suppressed briefly so mid-glide positions
  // don't overwrite it; one save lands after the glide settles.
  saveWorldPose(key, target, {
    base: target,
    extra: safeGetExtra(reg.adapter),
    force: true,
  });
  reg.lastSavedPose = target;
  if (custom) {
    reg.suppressSaveUntil = Date.now() + 2500;
    setTimeout(() => {
      if (adapters.get(key) === reg) saveWorldAdapter(key, { force: true });
    }, 2600);
  }
  void flushWorldState();
  return target;
}
