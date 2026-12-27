// lib/god-realms/planet-portals.js — THE planet portal
// register (Merlin Dec 25 2026, main elevator system):
// every program portal standing on a god planet comes from
// this one explicit list and nowhere else. All program
// portals were CLEARED from all 24 god planets (including
// the Ares Sports Complex entrance), then ONLY Merlin's
// placements were populated here — Dec 24 list first (46),
// Dec 25 2026 22:34 expanded list (74), and his Dec 26
// 2026 12:41 round-2 list below (199 placed, max
// 14 per planet; batch 4 adds /the-afterlife to Hell (14);
// Annwn no longer carries /annwn itself,
// Hermes carries /keepsake singular now). His Delete and
// Undecided buckets are recorded at the foot of this file
// (Dec 26 tacos unify: /vault's Athena placement is inherited
// by /profile, the one roof; /user-profile, /creator, /vault
// and /profile leave the undecided bucket — Merlin to ratify
// the inheritance). Dec 26 batch 2: Kur planet renamed
// Heaven (display name only, id/route stay kur) holding
// /maya-sky + the heaven realms; Yomi gains his six +
// /oblivion and is PIN-locked whole; /forge renamed Code
// Editor on Utilities (14 — /oracle held, it would be 15th);
// /ghost-rider to Hell; staging-artifact placements synced
// (communiverse, auction-house, attractions-complex,
// ice-monster, mars-moon, planet-x, erebus, saber-forge,
// sound-studio). /skyscraper stays alive unplaced (landing
// house), /liquid-gold PIN-locked unplaced, /planet-surface
// is the world-engine foundation (no placement), /playbook
// lives in Alexandria, /air-hockey through Sports Complex,
// /muse-referral stays in /hermes. Dec 26 batch 4: /the-afterlife
// (contents replaced from Merlin's The-Afterlife repo) stands on
// Hell as its 14th portal, at the cap, and leaves the undecided
// bucket (199 placed, 197 renderable). Deleted entry points:
// /tools, /styx, /mount-doom, /lightning-bolt.
// exactly as sorted — sorting only: no route is deleted
// and no undecided program stands on a planet until he
// says so. /lightning-bolt sat in both buckets; Merlin
// ruled Delete wins (Dec 26) and it is deleted.
// GOD_MENUS, hub satellites, direct routes
// and directory search are untouched: programs stay
// reachable everywhere else exactly as before.
//
// Placed exactly as Merlin sorted them but with no
// app route yet: /mars-1. (Earth 4 renamed Earth 3 Dec 26
// 2026 — /earth-3 is that world now, one Earth 3, no duplicate;
// Earth 1, the cars-and-missiles world, stands on Hestia beside
// the Statue of Liberty.)
// Registered placed-but-no-route and excluded from
// rendering (no dead portals) until Merlin rules on
// them. Renderable placements: 197.
//
// Pure module: no JSX, no THREE, no DOM at import time.

// Merlin's placements, exact order, sole assignment source.
// Gods not listed with routes are EMPTY after the clear.
const PLACEMENTS = Object.freeze({
  Annwn: [
    '/communiverse', '/aquarium', '/atlantis-2', '/flying-dutchman', '/perfect-storm',
    '/abyssal-voyage', '/tidal-rush', '/water-slide', '/battleship',
    '/aethelgard', '/swamp-run', '/blade-runner', '/earth-2', '/jupiter-2'],
  Aphrodite: [
    '/agora', '/auction-house', '/sentinels', '/omega-comms', '/phone-home', '/affiliates',
    '/magic-mirror', '/nexus-vortex', '/achievements'],
  Apollo: [
    '/holoframe', '/music', '/live-recordings', '/nexus-symbiote',
    '/persephone', '/social-media-cheat-code', '/light-particle-engine',
    '/hyperion-gravitas', '/maestro', '/to-infinity-and-beyond',
    '/convergence', '/pearl', '/tree', '/northern-lights'],
  Ares: [
    '/colosseum', '/kombat', '/enyo', '/hollow-earth', '/star-wars',
    '/middle-earth', '/raptor-rush', '/chess', '/hamunaptra', '/alien',
    '/predator', '/alien-predator', '/zeus-v-hades', '/hawkins'],
  Artemis: [
    '/argo', '/starforge', '/neon-void', '/omega-pinball', '/dk-hero',
    '/orbital-ascent', '/astra', '/starblood', '/tornado',
    '/arachnid-weaver', '/undulatus', '/collapse-run', '/sports-complex',
    '/excalibur'],
  Athena: [
    '/profile', '/wallet', '/request-billboard', '/dream-engine',
    '/venus-wifi', '/order-67', '/ar', '/cloud-gaming', '/console'],
  Dionysus: [
    '/solar-suite', '/earth-3', '/mars-1', '/mars-2',
    '/jupiter-1', '/nova', '/sun-base', '/earth-walk', '/moon', '/myriad',
    '/babel', '/mega-city', '/hub'],
  Diyu: [
    '/omega-500', '/shadow-realm', '/neon-racer', '/checker-tracks',
    '/quidditch', '/training-ground', '/tetrus', '/monopoly', '/life',
    '/zeus-protocol', '/labyrinth', '/krampus', '/trampoline', '/iq-test'],
  Duat: [
    '/grief-gully', '/social-assistance', '/housing', '/resume',
    '/job-board', '/education', '/business-services'],
  Hades: [],
  Helheim: [
    '/hercules', '/meet-the-gods'],
  Hell: [
    '/hell', '/diyu', '/nether-realm', '/helheim', '/kur', '/naraka',
    '/xibalba', '/yomi', '/duat', '/mictlan', '/nav', '/ghost-rider',
    '/land-of-the-dead', '/the-afterlife'],
  Hephaestus: [
    '/vortex', '/world-engine', '/geometry-engine',
    '/nexus-model-generation', '/saber-forge', '/sound-studio'],
  Hermes: [
    '/alexandria', '/hermes', '/store', '/fortress-of-solitude',
    '/greeting-globes', '/keepsake', '/museum', '/referral-system',
    '/olympus-b2b'],
  Hestia: [
    '/statue-of-liberty', '/earth-1', '/attractions-complex', '/ice-monster',
    '/truman', '/new-earth', '/mars-moon', '/planet-x', '/erebus'],
  Kur: [
    '/maya-sky', '/tir-na-nog', '/tlalocan', '/aaru', '/elysium',
    '/orun', '/svarga', '/takamagahara', '/valhalla', '/vyraj',
    '/tiangong', '/mount-olympus', '/olympus'],
  Mictlan: [],
  Naraka: [],
  Nav: [
    '/aetheris', '/olympus-aetheris', '/waste-extraction',
    '/mordor-smelting', '/aura-genesis', '/lit-roads', '/beyond-the-gods',
    '/renewal', '/renewal-plan'],
  Orun: [
    '/trifold'],
  Plutus: [],
  Utilities: [
    '/cloud-phone', '/browsers-castle', '/notepad', '/calculator',
    '/calendar', '/compass', '/weather', '/journal', '/earth-bolt',
    '/hygieia', '/terminal', '/plutus', '/privacy', '/forge'],
  Xibalba: [
    '/beehive', '/beekeeper'],
  Yomi: [
    '/ad-spaces', '/miles-vault', '/hive', '/olympus-energy', '/ares',
    '/oblivion', '/data-management', '/housing-architecture',
    '/nv2-video-library', '/hephaestus', '/blueprint-protocol',
    '/architectural-legacy'],
});

// Placed by Merlin but with no app route today — held out
// of rendering, never a dead doorway. Flagged for Merlin.
export const PLACED_NO_ROUTE =
  Object.freeze(['/mars-1']);

export const PLANET_PORTAL_MAX = 14;

// Merlin Dec 26 2026: the Kur planet is renamed Heaven.
// Display name only — the god id, slug, route (/god-realm/kur)
// and the /kur realm itself stay exactly as they were, so no
// link breaks. (The /heaven realm is a different program and
// stays unplaced; Merlin to rule if that ever changes.)
export const PLANET_DISPLAY_NAMES = Object.freeze({ Kur: 'Heaven' });

/** Planet display name for a god id (Heaven for Kur). */
export function planetDisplayName(god) {
  return PLANET_DISPLAY_NAMES[god] || god;
}

// Portal title overrides where the program's name is not its
// route prettified (/forge is the Code Editor, Dec 26 2026;
// the route stays /forge so bookmarks keep landing).
export const PORTAL_TITLE_OVERRIDES = Object.freeze({
  '/forge': 'Code Editor',
});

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
    name: planetDisplayName(god),
    slug: god.toLowerCase(),
    // Apollo keeps its historic realm route.
    realmRoute: god === 'Apollo' ? '/apollo-realm' : `/god-realm/${god.toLowerCase()}`,
    placed: Object.freeze([...routes]),
    portals: Object.freeze(routes
      .filter((route) => !PLACED_NO_ROUTE.includes(route))
      .map((route) => Object.freeze({
        key: route.replace(/^\//, ''),
        route,
        title: PORTAL_TITLE_OVERRIDES[route] || prettifyRoute(route),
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

// Merlin's sorting buckets (Dec 26 2026 12:41), exact order.
// DELETE_BUCKET is his delete list — recorded, NOT executed:
// routes stay live until he orders deletion (/lightning-bolt
// left it Dec 26: ordered, deleted). UNDECIDED stands on no
// planet (/liquid-gold PIN-locked awaiting his placement,
// /oracle held by the Utilities cap, /mars held by the
// Dionysus cap). Neither bucket renders a portal.
export const DELETE_BUCKET = Object.freeze([]);
// Executed Dec 26 2026 on Merlin's word ('The word'): the
// Delete-13 routes are deleted, entry points and registries.
// Shared pieces that other programs stand on stay (the Molly
// PIN gate behind Yomi/Ares, lib/earth4 internals).
export const DELETED_ROUTES = Object.freeze([
  '/bearth', '/molly', '/omega', '/world-nexus',
  '/omega-mansion', '/prime', '/olympus-eclipse', '/project-khaos',
  '/artemis-hub', '/omega-hub', '/underworld-awakening', '/omega-postal',
  '/lightning-bolt']);
export const UNDECIDED_BUCKET = Object.freeze([
  '/liquid-gold', '/loki', '/mars', '/hitchhikers-guide',
  '/languages', '/olympian-education', '/agent-forge',
  '/apollo-realm', '/guillotine',
  '/rogers-arena', '/persymphony', '/coney-island', '/underworld',
  '/merlin-mandates', '/oracle', '/cerberus', '/the-big-bang',
  '/prometheus', '/t-1000', '/ice-dragon', '/anti-life',
  '/meaning-of-life']);
