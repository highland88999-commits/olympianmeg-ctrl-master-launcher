// lib/hub-reload-guard.js — hub reload-loop crash guard (Merlin,
// Dec 16 2026 footage 04:53: assembling -> landing setup -> white
// flash -> reload, repeat).
//
// Root cause chain: iOS Safari kills the tab under WebGL memory
// pressure and restores it as a FRESH session, so every
// sessionStorage latch (landing setup shown, hub boot count) reset
// and the whole intro + modal replayed into the same memory wall.
// All latches here live in localStorage, which survives a tab kill.
//
// Rules:
//  - Landing setup auto-shows ONCE EVER. Seen is written when it
//    opens (a crash while it is up must not replay it), and again
//    on close/complete. The menu entry still opens it any time.
//  - Nano intro plays on the first hub visit only; after that the
//    hub loads straight into freeroam.
//  - Boots that never reach a stable freeroam are counted across
//    sessions. A second unstable boot arms LITE mode for the next
//    load: capped heavy tiers, DPR 1, no Bloom, no effect videos.
//    Reaching stable freeroam clears the count and disarms lite.

export const LANDING_SETUP_SEEN_KEY = 'olympus:landing-setup-seen:v1';
export const HUB_INTRO_SEEN_KEY = 'olympus:hub-intro-seen:v1';
export const HUB_BOOTS_KEY = 'olympus:hub-boots:v1';
export const HUB_LITE_KEY = 'olympus:hub-lite:v1';
export const HUB_STABLE_EVENT = 'olympus:hub-stable';
export const BOOT_WINDOW_MS = 10 * 60 * 1000;
export const LITE_AFTER_UNSTABLE_BOOTS = 2;

function store(storage) {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readFlag(key, storage) {
  try {
    const s = store(storage);
    return !!s && s.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeFlag(key, storage) {
  try {
    const s = store(storage);
    if (s) s.setItem(key, '1');
  } catch { /* private mode: guard degrades, never breaks */ }
}

export function clearFlag(key, storage) {
  try {
    const s = store(storage);
    if (s) s.removeItem(key);
  } catch { /* ignore */ }
}

export const landingSetupSeen = (storage) => readFlag(LANDING_SETUP_SEEN_KEY, storage);
export const markLandingSetupSeen = (storage) => writeFlag(LANDING_SETUP_SEEN_KEY, storage);
export const hubIntroSeen = (storage) => readFlag(HUB_INTRO_SEEN_KEY, storage);
export const markHubIntroSeen = (storage) => writeFlag(HUB_INTRO_SEEN_KEY, storage);
export const hubLiteArmed = (storage) => readFlag(HUB_LITE_KEY, storage);

/** Record one hub boot. Returns { boots, lite, skipIntro }.
 *  skipIntro: intro already seen once, or this is a repeat unstable
 *  boot — either way load straight into freeroam. */
export function recordHubBoot(now = Date.now(), storage) {
  // Idempotent per page load: child effects (HomeScene lite read)
  // run before parent effects (app/page.jsx), so both may call —
  // only the first counts as the boot.
  if (!storage && typeof window !== 'undefined' && window.__olympusHubBoot) {
    return window.__olympusHubBoot;
  }
  const s = store(storage);
  let boots = [];
  try {
    boots = (JSON.parse((s && s.getItem(HUB_BOOTS_KEY)) || '[]') || [])
      .filter((t) => typeof t === 'number' && now - t < BOOT_WINDOW_MS);
  } catch { boots = []; }
  boots.push(now);
  try { if (s) s.setItem(HUB_BOOTS_KEY, JSON.stringify(boots)); } catch { /* ignore */ }
  const lite = boots.length >= LITE_AFTER_UNSTABLE_BOOTS || hubLiteArmed(storage);
  if (lite) writeFlag(HUB_LITE_KEY, storage);
  const result = { boots: boots.length, lite, skipIntro: lite || hubIntroSeen(storage) };
  if (!storage && typeof window !== 'undefined') window.__olympusHubBoot = result;
  return result;
}

/** Freeroam held steady: the load is healthy. Clear the unstable
 *  boot count and disarm lite for the NEXT load (this load keeps
 *  whatever tier it started with — no mid-flight scene rebuild). */
export function markHubStable(storage) {
  clearFlag(HUB_BOOTS_KEY, storage);
  clearFlag(HUB_LITE_KEY, storage);
  markHubIntroSeen(storage);
}
