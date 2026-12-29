// lib/social-media-cheat-code/user-state.js
// WHERE YOU LEFT OFF (Merlin, Dec 28 2026): "user state
// persistence for that program using supabase sql so that
// whenever they load back in from any computer, it loads back
// to the page and settings they left off."
//
// One record per account in public.cheat_code_user_state
// (supabase/cheat-code-user-state.sql — written, NOT run until
// Merlin's green light), served by /api/cheat-code/state.
// localStorage is the instant cache + guest record; the DB wins
// on login, same law as the checks. Checks themselves already
// persist via /api/ui-state and are NOT duplicated here.
//
// Saved: mode, country, platform, piece (the page), view and
// gatekeeper (the settings). NEVER saved: the per-visit prompt
// dismissal (returns every visit by design), picker/search
// transients, copied messages.

import { PLATFORM_IDS, getPlatform, platformPieceCount } from './platforms.js';
import { getInternationalCountry } from './international-index.js';

export const CHEAT_CODE_USER_STATE_LS_KEY = 'olympus.cheatCodeUserState.v1';

export const CHEAT_CODE_USER_STATE_DEFAULTS = {
  mode: 'canada',
  countryIso: 'US',
  platformId: 'facebook',
  pieceIndex: 0,
  view: 'third',
  gatekeeperId: null,
};

// Clean a client/DB-supplied state. Returns null when the input
// is not an object at all (the route rejects that with a 400);
// otherwise every field falls back to a safe default and the
// piece is clamped inside the real piece count for that
// mode/country/platform — a stale index can never land the
// user on a piece that does not exist.
export function sanitizeCheatCodeUserState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const mode = value.mode === 'international' ? 'international' : 'canada';
  const country = getInternationalCountry(
    typeof value.countryIso === 'string' ? value.countryIso.toUpperCase() : '',
  );
  const countryIso = country ? country.iso2 : CHEAT_CODE_USER_STATE_DEFAULTS.countryIso;
  const platformId = PLATFORM_IDS.includes(value.platformId)
    ? value.platformId
    : CHEAT_CODE_USER_STATE_DEFAULTS.platformId;
  const pieceCount = mode === 'international' && country
    ? Math.ceil(country.tagCount / getPlatform(platformId).cap)
    : platformPieceCount(platformId);
  const rawIndex = Math.floor(Number(value.pieceIndex));
  const pieceIndex = Number.isFinite(rawIndex)
    ? Math.min(Math.max(rawIndex, 0), Math.max(pieceCount - 1, 0))
    : 0;
  const view = value.view === 'first' ? 'first' : 'third';
  const gatekeeperId = typeof value.gatekeeperId === 'string'
    && /^[a-z0-9][a-z0-9-]{0,63}$/.test(value.gatekeeperId)
    ? value.gatekeeperId
    : null;
  return { mode, countryIso, platformId, pieceIndex, view, gatekeeperId };
}

export function loadLocalUserState() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CHEAT_CODE_USER_STATE_LS_KEY);
    if (!raw) return null;
    return sanitizeCheatCodeUserState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalUserState(state) {
  try {
    if (typeof localStorage === 'undefined') return;
    const sane = sanitizeCheatCodeUserState(state);
    if (sane) localStorage.setItem(CHEAT_CODE_USER_STATE_LS_KEY, JSON.stringify(sane));
  } catch {}
}
