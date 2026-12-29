// lib/world-engine/seed-gallery.js — Hitchhiker seed gallery law
// (Merlin, Dec 29 2026: "Create the seed gallery and get it
// finished"). Cross-device: signed-in accounts keep their
// worlds in public.hitchhiker_seed_gallery via
// /api/hitchhiker/seeds; the device gallery merges in on first
// sync so nothing saved locally is lost. Guests stay device-
// only and the UI says so honestly. Pure + deterministic.

import { normalizeSeed } from './multiverse.js';

export const SEED_GALLERY_MAX = 200; // derived cap, Merlin to ratify

/** One gallery entry from any source, sanitized. Null if junk. */
export function sanitizeSeedEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.seed !== 'string' || !raw.seed.trim()) return null;
  const seed = normalizeSeed(raw.seed);
  if (!seed) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  const savedAt = typeof raw.savedAt === 'string' && !Number.isNaN(Date.parse(raw.savedAt))
    ? new Date(raw.savedAt).toISOString() : null;
  return { seed, name, savedAt };
}

/** Sanitize a whole list: dedupe by seed (newest wins), newest
 *  first, capped. Entries without savedAt sort last, stable. */
export function sanitizeSeedGallery(raw) {
  if (!Array.isArray(raw)) return [];
  const bySeed = new Map();
  for (const item of raw) {
    const entry = sanitizeSeedEntry(item);
    if (!entry) continue;
    const prev = bySeed.get(entry.seed);
    if (!prev || (entry.savedAt || '') > (prev.savedAt || '')) bySeed.set(entry.seed, entry);
  }
  return [...bySeed.values()]
    .sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''))
    .slice(0, SEED_GALLERY_MAX);
}

/** Merge device + account galleries: union by seed, newest
 *  savedAt wins, name from whichever side has one. This is the
 *  migration: device worlds join the account, never dropped. */
export function mergeSeedGalleries(device, account) {
  const merged = new Map();
  for (const entry of [...sanitizeSeedGallery(account), ...sanitizeSeedGallery(device)]) {
    const prev = merged.get(entry.seed);
    if (!prev) { merged.set(entry.seed, entry); continue; }
    const newer = (entry.savedAt || '') > (prev.savedAt || '') ? entry : prev;
    const older = newer === entry ? prev : entry;
    merged.set(entry.seed, { ...newer, name: newer.name || older.name });
  }
  return sanitizeSeedGallery([...merged.values()]);
}

/** Add/refresh one seed at the top. */
export function upsertSeed(gallery, seed, name = '', nowIso = new Date().toISOString()) {
  return sanitizeSeedGallery([{ seed, name, savedAt: nowIso }, ...sanitizeSeedGallery(gallery)]);
}

/** Remove one seed. */
export function removeSeed(gallery, seed) {
  const s = normalizeSeed(seed);
  return sanitizeSeedGallery(gallery).filter((g) => g.seed !== s);
}
