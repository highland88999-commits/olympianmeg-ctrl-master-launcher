// lib/ships/pods.js — SLEEPING-POD CLAIMS (interiors/consoles
// round, Merlin Dec 8, 2026).
//
// The housing program, adapted into the sleeping-pod/cabin
// consoles: a user claims their pod aboard a ship. Device-local
// first, like the fleet (lib/ships/fleet.js) and the bookmarks
// (lib/solar/systems.js): claims live in localStorage on this
// device. No SQL, no API routes. Pure except for the localStorage
// read/write, which are guarded.
//
// One pod per user per ship — the claim is "my pod aboard this
// ship", not a numbered berth. No pod count is decided here (open
// decisions 9 and 10 stay Merlin's call); claiming a pod never
// invents a cabin number.

import { SHIP_INTERIORS } from './interiors.js';

/** localStorage key for pod claims (device-local). */
export const PODS_STORAGE_KEY = 'ships:pods:v1';

/** An empty pod store. */
export function emptyPods() {
  return { v: 1, claims: [] };
}

/** True when the raw value is a pod store shape. */
export function isPodsShape(raw) {
  return !!raw && typeof raw === 'object' && Array.isArray(raw.claims);
}

/** Clean a raw save into a pod store; unknown ship ids are dropped. */
export function sanitizePods(raw) {
  const claims = isPodsShape(raw) ? raw.claims : [];
  const clean = [];
  for (const entry of claims) {
    if (!entry || typeof entry !== 'object') continue;
    if (!SHIP_INTERIORS[entry.shipId]) continue;
    clean.push({
      shipId: entry.shipId,
      claimedAtMs: Number.isFinite(entry.claimedAtMs) ? entry.claimedAtMs : Date.now(),
    });
  }
  // One claim per ship — the first wins.
  const seen = new Set();
  return { v: 1, claims: clean.filter((c) => (seen.has(c.shipId) ? false : (seen.add(c.shipId), true))) };
}

/** Load pod claims from localStorage; empty when absent or broken. */
export function loadPods() {
  try {
    if (typeof localStorage === 'undefined') return emptyPods();
    const raw = localStorage.getItem(PODS_STORAGE_KEY);
    if (!raw) return emptyPods();
    return sanitizePods(JSON.parse(raw));
  } catch {
    return emptyPods();
  }
}

/** Save pod claims to localStorage; silent when storage is unavailable. */
export function savePods(store) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PODS_STORAGE_KEY, JSON.stringify(sanitizePods(store)));
  } catch {
    // storage unavailable — claims just won't persist on-device
  }
}

/** True when the store holds a pod claim aboard this ship. */
export function hasPod(store, shipId) {
  return !!(store && Array.isArray(store.claims) && store.claims.some((c) => c.shipId === shipId));
}

/** Claim a pod aboard a ship. Returns { store } or { error }
 *  ('unknown-ship' | 'already-claimed'). */
export function claimPod(store, shipId, nowMs = Date.now()) {
  if (!SHIP_INTERIORS[shipId]) return { error: 'unknown-ship' };
  const clean = sanitizePods(store);
  if (hasPod(clean, shipId)) return { error: 'already-claimed' };
  return { store: { v: 1, claims: [...clean.claims, { shipId, claimedAtMs: nowMs }] } };
}

/** Release a pod aboard a ship. Returns { store } (a no-op when
 *  no claim exists). */
export function releasePod(store, shipId) {
  const clean = sanitizePods(store);
  return { store: { v: 1, claims: clean.claims.filter((c) => c.shipId !== shipId) } };
}
