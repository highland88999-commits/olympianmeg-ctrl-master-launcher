// lib/hub-loaded.js
// HUB-LOADED SIGNAL — the main hub 3D scene telling the rest of the
// page it finished loading (Merlin, 2026-11-19: "Maybe don't load
// concourse until after the main hub finishes loading" — "That might
// help with the crash"; his diagnosis: "I'm pretty sure it's a
// graphics overload").
//
// The hub scene (components/HomeScene.jsx) fires this once — when its
// Canvas has rendered its first frame, or when the scene cannot start
// at all (WebGL unavailable / context lost / mount error), so the
// gate never dead-locks the menu on a device without 3D. The
// Concourse (components/Concourse.jsx, layout-level) listens and
// mounts the portal menu only after the signal on the hub; anywhere
// else the menu mounts as before (there is no hub to wait for).
//
// A window CustomEvent is the bridge because the two live in
// different trees (layout vs page) — the same pattern as
// `olympus:concourse-open` and UI_SETTINGS_EVENT. Pure helpers, no
// imports, so node tests exercise them directly.

export const HUB_LOADED_EVENT = 'olympus:hub-loaded';

// Which routes ARE the hub scene. '/' was the hub until the Dec 20
// landing flip made it the Omega Tower and moved the hub to /hub —
// a pathname === '/' check alone silently stopped recognising the
// hub, so the Concourse portal videos mounted (and decoded) while
// HomeScene was still assembling: the graphics-overload crash this
// gate exists to prevent (Dec 22 hub crash diagnosis).
export function isHubPathname(pathname) {
  return pathname === '/' || pathname === '/hub';
}

// Fire the signal. Safe to call when window is absent (SSR) — no-op.
// Dispatching twice is harmless: listeners set the same true state.
export function fireHubLoaded() {
  try {
    if (typeof window === 'undefined' || !window.dispatchEvent) return;
    if (typeof CustomEvent === 'undefined') return;
    window.dispatchEvent(new CustomEvent(HUB_LOADED_EVENT));
  } catch {}
}

// Should the Concourse portal menu mount yet? On the hub, only after
// the hub-loaded signal; off the hub, immediately (no hub to wait
// for). Pure, so tests pin it directly.
export function shouldMountConcoursePortals({ hubLoaded, onHub, hubStable = false, openIntent = false }) {
  if (!onHub) return true;
  // A tap is intent and must answer even before the hub-loaded
  // signal (Dec 26 footage: Concourse orb in the Floor Directory
  // on the landing tower, where '/' reads as hub but HomeScene
  // never mounts to fire the signal — the menu never appeared).
  if (openIntent) return true;
  if (!hubLoaded) return false;
  // First frame is not "finished loading": the heavy vista tiers
  // mount at 0.6/2.2/4.2 s after freeroam, so portal videos that
  // start decoding at first frame stack onto that allocation spike.
  // Wait for hub-stable (6 s freeroam held) unless the user has
  // already tapped the Orb / deep-linked — their tap is intent and
  // the menu must answer it.
  return !!hubStable || !!openIntent;
}
