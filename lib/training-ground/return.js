// lib/training-ground/return.js — THE TRAINING GROUND'S WAY HOME
// (Merlin, Nov 28 ~16:59–17:00).
//
// The training ground lives OUTSIDE of all realms — a standalone
// pocket space. The user enters through a summoned portal and
// leaves through a Leave/exit that returns them to where they came
// from, mirroring the Land of the Dead's return-portal pattern
// (lib/world/floor-drop.js): the origin travels in the URL
// (?from=<route>) AND in sessionStorage, the return consumes it
// (single-use), and a missing origin falls back to Middle-earth —
// the only place the portal can be summoned from — so the user is
// never stranded.
//
// The origin here is a ROUTE, not a realm key (the floor drop's
// origin is a portal-registry key); it is validated as an internal
// path starting with '/' and never '//'.
//
// Pure: no DOM, no React — node tests drive this module directly.
// The only browser touch is the optional `storage` argument, which
// callers pass as window.sessionStorage (tests pass a fake).

/** The training ground's route. */
export const TRAINING_GROUND_ROUTE = '/training-ground';

/** Where the training origin is kept for the return trip. */
export const TRAINING_GROUND_STORAGE_KEY = 'training-ground-origin';

/** Where the return goes when no origin survived the trip: the only
 *  place the portal can be summoned from. */
export const TRAINING_GROUND_FALLBACK_ROUTE = '/middle-earth';

/** Radius of the return disc on the training ground's floor (m) —
 *  the floor-drop return radius, same shape. */
export const TRAINING_GROUND_RETURN_RADIUS = 2.2;

/** True when `route` is an internal path (starts with one '/'). */
export function isValidReturnRoute(route) {
  return typeof route === 'string' && route.startsWith('/') && !route.startsWith('//');
}

/** The `from` value of a "?from=<route>" query string (null when
 *  absent or not an internal path). */
export function trainingOriginFromSearch(search) {
  if (typeof search !== 'string' || !search) return null;
  const query = search.startsWith('?') ? search.slice(1) : search;
  try {
    const params = new URLSearchParams(query);
    const from = params.get('from');
    return isValidReturnRoute(from) ? from : null;
  } catch {
    return null;
  }
}

/** Remember the origin for the return trip (call on entry). */
export function storeTrainingOrigin(origin, storage) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  if (!isValidReturnRoute(origin)) return false;
  try {
    storage.setItem(TRAINING_GROUND_STORAGE_KEY, origin);
    return true;
  } catch {
    return false;
  }
}

/** Read a stored origin (null when nothing was stored or invalid). */
export function readStoredTrainingOrigin(storage) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(TRAINING_GROUND_STORAGE_KEY);
    return isValidReturnRoute(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Forget the stored origin — the return consumes it (single-use). */
export function clearTrainingOrigin(storage) {
  if (!storage || typeof storage.removeItem !== 'function') return false;
  try {
    storage.removeItem(TRAINING_GROUND_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve the origin on arrival in the training ground. URL first
 * (survives reloads and shared links), then sessionStorage (survives
 * the navigation even if the URL is ever stripped).
 */
export function resolveTrainingOrigin(search, storage) {
  return trainingOriginFromSearch(search) || readStoredTrainingOrigin(storage);
}

/** Where the Leave/exit returns the user: the origin route, or
 *  Middle-earth when no origin survived. */
export function returnRouteForTrainingOrigin(origin) {
  return isValidReturnRoute(origin) ? origin : TRAINING_GROUND_FALLBACK_ROUTE;
}

/** The destination for an entry: the training ground, carrying `from`. */
export function trainingDestination(from) {
  if (isValidReturnRoute(from)) return `${TRAINING_GROUND_ROUTE}?from=${encodeURIComponent(from)}`;
  return TRAINING_GROUND_ROUTE;
}
