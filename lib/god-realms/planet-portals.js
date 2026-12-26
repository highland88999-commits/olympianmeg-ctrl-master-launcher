// lib/god-realms/planet-portals.js — THE planet portal
// register (Merlin Dec 25 2026, main elevator system):
// every program portal standing on a god planet comes from
// this one explicit list and nowhere else. All program
// portals were CLEARED from all 24 god planets (including
// the Ares Sports Complex entrance), then ONLY Merlin's
// placements were populated here — Dec 24 list first (46),
// updated Dec 25 2026 22:34 with his expanded list (74
// placed, max 14 per planet; /atlantis swapped for
// /atlantis-2 on Annwn, /heaven dropped from Aphrodite).
// GOD_MENUS, hub satellites, direct routes
// and directory search are untouched: programs stay
// reachable everywhere else exactly as before.
//
// Dionysus carries /earth-3 and /mars-1 and Hermes
// carries /keepsakes exactly as Merlin placed them, but
// none of those routes exists in app/ yet (/keepsake
// singular does), so they are registered placed-but-
// no-route and excluded from rendering (no dead portals)
// until Merlin rules on them. Renderable placements: 71.
//
// Pure module: no JSX, no THREE, no DOM at import time.

// Merlin's placements, exact order, sole assignment source.
// Gods not listed with routes are EMPTY after the clear.
const PLACEMENTS = Object.freeze({
  Annwn: ['/annwn', '/aquarium', '/atlantis-2', '/flying-dutchman',
    '/perfect-storm', '/abyssal-voyage', '/tidal-rush', '/water-slide',
    '/battleship', '/aethelgard', '/swamp-run', '/blade-runner',
    '/earth-2', '/jupiter-2'],
  Aphrodite: ['/agora', '/magic-mirror'],
  Apollo: ['/holoframe', '/music', '/live-recordings',
    '/social-media-cheat-code', '/light-particle-engine',
    '/hyperion-gravitas', '/maestro', '/to-infinity-and-beyond',
    '/convergence', '/pearl', '/northern-lights'],
  Ares: ['/colosseum', '/kombat', '/enyo', '/hollow-earth',
    '/star-wars', '/middle-earth', '/raptor-rush', '/chess',
    '/hamunaptra', '/alien', '/predator', '/alien-predator',
    '/zeus-v-hades', '/hawkins'],
  Artemis: ['/argo', '/starforge', '/neon-void', '/omega-pinball',
    '/dk-hero', '/orbital-ascent', '/astra', '/starblood',
    '/tornado', '/arachnid-weaver'],
  Athena: ['/venus-wifi', '/order-67'],
  Dionysus: ['/earth-3', '/earth-4', '/mars-1', '/mars-2',
    '/jupiter-1', '/nova', '/sun-base'],
  Diyu: ['/omega-500'],
  Duat: [],
  Hades: [],
  Helheim: [],
  Hell: [],
  Hephaestus: [],
  Hermes: ['/alexandria', '/hermes', '/store',
    '/fortress-of-solitude', '/greeting-globes', '/keepsakes',
    '/museum'],
  Hestia: [],
  Kur: [],
  Mictlan: [],
  Naraka: [],
  Nav: [],
  Orun: [],
  Plutus: [],
  Utilities: ['/notepad', '/calculator', '/calendar', '/compass',
    '/earth-bolt', '/hygieia'],
  Xibalba: [],
  Yomi: [],
});

// Placed by Merlin but with no app route today — held out
// of rendering, never a dead doorway. Flagged for Merlin.
export const PLACED_NO_ROUTE =
  Object.freeze(['/earth-3', '/mars-1', '/keepsakes']);

export const PLANET_PORTAL_MAX = 14;

export function prettifyRoute(route) {
  return String(route || '').replace(/^\//, '').split('-').filter(Boolean)
    .map((w) => (w.length <= 2 ? w.toUpperCase()
      : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

/** The 24 god planets in directory order, each with its
 *  placed routes, renderable portals and held routes. */
export const PLANET_PORTALS = Object.freeze(
  Object.entries(PLACEMENTS).map(([god, routes]) => Object.freeze({
    god,
    slug: god.toLowerCase(),
    // Apollo keeps its historic realm route.
    realmRoute: god === 'Apollo' ? '/apollo-realm' : `/god-realm/${god.toLowerCase()}`,
    placed: Object.freeze([...routes]),
    portals: Object.freeze(routes
      .filter((route) => !PLACED_NO_ROUTE.includes(route))
      .map((route) => Object.freeze({
        key: route.replace(/^\//, ''),
        route,
        title: prettifyRoute(route),
      }))),
    heldNoRoute: Object.freeze(routes.filter((route) => PLACED_NO_ROUTE.includes(route))),
  }))
);

const BY_GOD = new Map(PLANET_PORTALS.map((p) => [p.god.toLowerCase(), p]));

/** Register entry for a god name in any case, or null. */
export function planetPortalsForGod(god) {
  return BY_GOD.get(String(god || '').toLowerCase()) || null;
}

/** Renderable portals standing on one god planet. */
export function portalsOnPlanet(god) {
  const entry = planetPortalsForGod(god);
  return entry ? entry.portals : [];
}

/** Which god planet holds a program route, or null when it
 *  stands on no planet (still reachable by search/direct). */
export function planetHoldingRoute(route) {
  const clean = String(route || '').split(/[?#]/)[0];
  for (const entry of PLANET_PORTALS) {
    if (entry.portals.some((p) => p.route === clean)) return entry;
  }
  return null;
}

export const PLACED_PORTAL_COUNT =
  PLANET_PORTALS.reduce((n, p) => n + p.placed.length, 0);
export const RENDERABLE_PORTAL_COUNT =
  PLANET_PORTALS.reduce((n, p) => n + p.portals.length, 0);
