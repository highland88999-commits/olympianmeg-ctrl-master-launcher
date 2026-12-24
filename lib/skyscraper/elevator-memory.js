// lib/skyscraper/elevator-memory.js — ELEVATOR MEMORY
// (Merlin Dec 23 2026: "make it so the elevator remembers
// where I was even if I reload — link that to my account
// through supabase").
//
// The remembered position is the floor the user is on. It is
// kept on this device (instant on reload, works signed out)
// and in the account's 'elevator' sync bundle in Supabase
// (public.user_sync_state via /api/account-sync — the same
// account-sync system as preferences; no new SQL), so it
// follows the account across devices and reloads.
//
// A realm floor is remembered by SLUG as well as number:
// deleting a program renumbers every realm floor after it
// (Omegalodon 298 -> 297), and the slug resolves back to
// that realm's current floor id on restore. A deleted realm
// falls back to Ground rather than landing on a stranger's
// floor. Ground (0), Eternal Flame (99), Miles' Planet
// (100) and the legacy interior floors (1-98) ride by
// number. Every memory carries a timestamp; when device
// and account disagree, the newer one wins, so a stale
// account copy can never yank the user backwards.

import { realmFloorByFloor, realmFloorBySlug } from './realm-floors.js';

export const ELEVATOR_MEMORY_STORAGE_KEY = 'olympus-elevator-position-v1';
export const ELEVATOR_MEMORY_ACCOUNT_KEY = 'elevator';

function validFloorNumber(f) {
  return Number.isInteger(f) && f >= 0 && f <= 100;
}

/** Memory record for a floor, or null when the floor is not
 *  a place the elevator can remember (unknown realm id). */
export function elevatorMemoryForFloor(floor, at = Date.now()) {
  const realm = realmFloorByFloor(floor);
  if (realm) return { floor: realm.floor, slug: realm.slug, at };
  if (validFloorNumber(floor)) return { floor, slug: null, at };
  return null;
}

/** Normalise an untrusted stored record (device or account)
 *  to { floor, slug, at } with the slug resolved to the
 *  realm's CURRENT floor id, or null when unusable. */
export function normalizeElevatorMemory(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const at = Number(data.at) || 0;
  if (typeof data.slug === 'string' && data.slug) {
    const realm = realmFloorBySlug(data.slug);
    if (!realm) return null; // realm deleted — Ground, not a stranger
    return { floor: realm.floor, slug: realm.slug, at };
  }
  const floor = Number(data.floor);
  if (!validFloorNumber(floor)) return null;
  return { floor, slug: null, at };
}

/** Parse the device copy (JSON string) — null when absent
 *  or corrupt. */
export function parseElevatorMemory(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    return normalizeElevatorMemory(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Device vs account: the newer timestamp wins; a tie keeps
 *  the device copy (same position, no churn). Either side
 *  may be null. Returns the winning record or null. */
export function chooseElevatorMemory(device, account) {
  const d = normalizeElevatorMemory(device);
  const a = normalizeElevatorMemory(account);
  if (!d) return a;
  if (!a) return d;
  return a.at > d.at ? a : d;
}
