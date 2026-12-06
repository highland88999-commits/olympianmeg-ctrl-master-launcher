// lib/sentinels/roster.js — the Sentinels roster, device-local only.
//
// Joining the order is a local promise, not an account: the roster lives in
// this device's localStorage and nowhere else. No fetch, no Supabase, no
// server call — a member list the user can see on this device only.
//
// Storage shape: [{ name: string, joinedAt: string (ISO date) }]
// Key versioned (v1) so a future shape change can migrate cleanly.
export const SENTINELS_ROSTER_KEY = 'sentinels-roster-v1';

export const SENTINELS_MAX_NAME_LENGTH = 40;

function readStored() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SENTINELS_ROSTER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry) =>
        entry &&
        typeof entry.name === 'string' &&
        typeof entry.joinedAt === 'string',
    );
  } catch {
    return [];
  }
}

function writeStored(roster) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SENTINELS_ROSTER_KEY, JSON.stringify(roster));
  } catch {
    // Storage full or unavailable (private mode): the roster simply
    // does not persist on this device. Nothing else breaks.
  }
}

export function loadRoster() {
  return readStored();
}

export function normalizeMemberName(name) {
  return typeof name === 'string' ? name.trim().slice(0, SENTINELS_MAX_NAME_LENGTH) : '';
}

export function isMember(name, roster) {
  const clean = normalizeMemberName(name);
  if (!clean) return false;
  const list = Array.isArray(roster) ? roster : readStored();
  return list.some((entry) => entry.name.toLowerCase() === clean.toLowerCase());
}

/** Join the order. Returns the updated roster. A name already on the roster joins once. */
export function joinOrder(name) {
  const clean = normalizeMemberName(name);
  if (!clean) return readStored();
  const roster = readStored();
  if (isMember(clean, roster)) return roster;
  const next = [...roster, { name: clean, joinedAt: new Date().toISOString() }];
  writeStored(next);
  return next;
}

/** Leave the order. Returns the updated roster. */
export function leaveOrder(name) {
  const clean = normalizeMemberName(name);
  if (!clean) return readStored();
  const roster = readStored();
  const next = roster.filter((entry) => entry.name.toLowerCase() !== clean.toLowerCase());
  writeStored(next);
  return next;
}
