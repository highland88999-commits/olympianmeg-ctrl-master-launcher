// lib/god-realms/apollo.js — APOLLO god-planet realm data (Merlin, Dec 10, 2026).
//
// Round 1 test realm (green-lit Dec 10 ~10:42): the Apollo realm holds the
// programs its god menu already holds — nothing invented. The portal list
// derives from the live Apollo menu in lib/god-menus.js (GOD_MENUS), so
// the realm and the Concourse can never drift apart: add a program to
// Apollo's menu and it gains a portal here.
//
// Titles are the Concourse display names (lib/i18n/locales/en.json,
// `sat.<key>.title`), copied here so this module stays node-testable
// (the locale JSON is read by the test, which asserts every title
// matches it). `music` has no title in en.json yet — the Concourse
// shows its raw key, and the realm does the same, honestly, until
// someone gives it a display name.
//
// Routes are `/${key}` for all 15 — verified by the test against the
// program registry (lib/i18n/satellites.ts) and against the app dirs
// (app/<key>/page.jsx exists for each).
//
// Q7 NOTE: "realm" is already taken by the 24 portal realms
// (lib/portal/realms.js), but Apollo is NOT one of them — there is no
// Apollo portal realm, so the Apollo god-planet realm collides with
// nothing. The 12 underworld gods DO share names with portal realms;
// that call is Merlin's, stored in needs-his-word.md, before those
// 12 are built.
//
// Pure module: no JSX, no document/window access at import time.

import { GOD_MENUS } from '../god-menus.js';

/** The god whose planet this realm lives inside. */
export const APOLLO_GOD = 'APOLLO';

/** The realm's route — the hub enters it here, the exit orb leaves from here. */
export const APOLLO_REALM_ROUTE = '/apollo-realm';

/** Display titles, exactly as the Concourse shows them (en.json). */
export const APOLLO_TITLES = {
  maestro: 'Piano Player',
  persymphony: 'Music Arena',
  convergence: 'Audio Field',
  'nexus-symbiote': 'Point-Cloud Art',
  loki: 'Ambience',
  'hyperion-gravitas': 'Projection Lab',
  'light-particle-engine': 'Particle Lab',
  vortex: 'Vortex Generator',
  'statue-of-liberty': 'Liberty',
  'architectural-legacy': 'Era Gallery',
  't-1000': 'Liquid Metal Dome',
  pearl: 'Observatory',
  museum: 'Museum',
  'sound-studio': 'Sound Studio',
  // No `sat.music.title` in en.json yet — the Concourse shows the raw
  // key `music`, and the realm shows the same until it gets a name.
  music: 'music',
};

/** Program routes, one per key. */
export const APOLLO_ROUTES = {
  maestro: '/maestro',
  persymphony: '/persymphony',
  convergence: '/convergence',
  'nexus-symbiote': '/nexus-symbiote',
  loki: '/loki',
  'hyperion-gravitas': '/hyperion-gravitas',
  'light-particle-engine': '/light-particle-engine',
  vortex: '/vortex',
  'statue-of-liberty': '/statue-of-liberty',
  'architectural-legacy': '/architectural-legacy',
  't-1000': '/t-1000',
  pearl: '/pearl',
  museum: '/museum',
  'sound-studio': '/sound-studio',
  music: '/music',
};

/** The live Apollo god menu (the single source for which programs belong here). */
export function apolloMenu() {
  const menu = GOD_MENUS.find((m) => m.god === APOLLO_GOD);
  if (!menu) throw new Error('god-realms/apollo: no APOLLO menu in GOD_MENUS');
  return menu;
}

/**
 * The realm's portals, in menu order: one per Apollo program.
 * Throws (loudly, at build/test time) if a menu key has no title or
 * route here, instead of rendering a nameless or dead doorway.
 */
export function apolloPortals() {
  return apolloMenu().satellites.map((key) => {
    const title = APOLLO_TITLES[key];
    const route = APOLLO_ROUTES[key];
    if (!title || !route) {
      throw new Error(`god-realms/apollo: menu key "${key}" has no title/route`);
    }
    return { key, title, route };
  });
}

/** Radius of the portal ring around the spawn plaza, in metres. */
export const APOLLO_PORTAL_RING_RADIUS = 30;

/** Where the walker arrives: plaza centre, facing portal 0 (straight ahead, -Z). */
export const APOLLO_SPAWN = { x: 0, z: 0, yaw: 0 };

/**
 * Standing positions for the 15 portal doorways: evenly spaced on the
 * ring, each facing the plaza centre so the walker reads every name
 * from spawn. `normal` points at the centre — the approach side for
 * portalCrossing (positive signed distance = outside, i.e. the plaza
 * side). `ry` turns the frame's local +Z toward the centre, so the
 * doorway and its label face the walker. Portal 0 sits straight ahead
 * of spawn, at -Z.
 */
export function apolloPortalLayout() {
  const portals = apolloPortals();
  const n = portals.length;
  return portals.map((portal, i) => {
    const theta = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const x = APOLLO_PORTAL_RING_RADIUS * Math.cos(theta);
    const z = APOLLO_PORTAL_RING_RADIUS * Math.sin(theta);
    return {
      ...portal,
      x,
      z,
      normal: { x: -Math.cos(theta), z: -Math.sin(theta) },
      // Local +Z after rotation.y = ry maps to (sin ry, cos ry) in
      // (x, z); atan2 picks the ry whose +Z is the centre direction.
      ry: Math.atan2(-Math.cos(theta), -Math.sin(theta)),
    };
  });
}
