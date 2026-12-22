// lib/world/world-sound.js — Merlin Dec 21 2026: sounds OFF in all
// WORLDS only — not every realm/program. The music function stays,
// tool/commerce/social programs keep their sounds, and holo-call
// voice is a function, not a world sound (flagged for Merlin: if he
// wants call voice muted in worlds too, one line flips it).
// Reversible: localStorage 'olympus-world-sounds-off' — default ON
// (muted in worlds) per Merlin's order; '0' turns world sounds back.
import { DIRECTORY } from '../skyscraper/tower-directory.js';

export const WORLD_SOUND_KEY = 'olympus-world-sounds-off';
export const WORLD_SOUND_EVENT = 'olympus:world-sound';

// Worlds = the tower's World floors + God Gateway floors, plus the
// tower landing and the hub (both immersive worlds, not programs).
const WORLD_ROUTES = new Set(['/', '/skyscraper', '/hub']);
for (const e of DIRECTORY) {
  if (e.type === 'World floor' || e.type === 'Gateway floor') WORLD_ROUTES.add(e.route);
}
// Music and call surfaces are never world-sound muted, even if a
// future directory entry reclassifies them.
const NEVER_MUTE = ['/music', '/phone-home', '/omega-comms', '/sound-studio', '/persymphony'];

export function isWorldRoute(pathname) {
  const p = String(pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  if (NEVER_MUTE.some((r) => p === r || p.startsWith(r + '/'))) return false;
  if (WORLD_ROUTES.has(p)) return true;
  // Sub-rooms of a world (e.g. /earth-2/ar) are still that world.
  for (const r of WORLD_ROUTES) {
    if (r !== '/' && p.startsWith(r + '/')) return true;
  }
  return false;
}

export function worldSoundsOff(storage) {
  try {
    const s = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!s) return true;
    return s.getItem(WORLD_SOUND_KEY) !== '0';
  } catch { return true; }
}

export function setWorldSoundsOff(off, storage) {
  try {
    const s = storage || (typeof window !== 'undefined' ? window.localStorage : null);
    if (s) s.setItem(WORLD_SOUND_KEY, off ? '1' : '0');
  } catch { /* private mode: session-only */ }
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(WORLD_SOUND_EVENT, { detail: { off: !!off } }));
    }
  } catch { /* no window */ }
  return !!off;
}

/** The one question every sound path asks. */
export function shouldMuteWorldSound(pathname, storage) {
  return isWorldRoute(pathname) && worldSoundsOff(storage);
}
