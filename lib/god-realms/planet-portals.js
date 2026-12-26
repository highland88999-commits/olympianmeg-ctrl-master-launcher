// lib/god-realms/planet-portals.js — THE planet portal
// register (Merlin Dec 25 2026, main elevator system):
// every program portal standing on a god planet comes from
// this one explicit list and nowhere else. All program
// portals were CLEARED from all 24 god planets (including
// the Ares Sports Complex entrance), then ONLY Merlin's
// placements were populated here — Dec 24 list first (46),
// Dec 25 2026 22:34 expanded list (74), and his Dec 26
// 2026 12:41 round-2 list below (167 placed, max
// 14 per planet; Annwn no longer carries /annwn itself,
// Hermes carries /keepsake singular now). His Delete and
// Undecided buckets are recorded at the foot of this file
// (Dec 26 tacos unify: /vault's Athena placement is inherited
// by /profile, the one roof; /user-profile, /creator, /vault
// and /profile leave the undecided bucket — Merlin to ratify
// the inheritance).
// exactly as sorted — sorting only: no route is deleted
// and no undecided program stands on a planet until he
// says so. /lightning-bolt appears in BOTH buckets in his
// list; kept in both, flagged for his ruling.
// GOD_MENUS, hub satellites, direct routes
// and directory search are untouched: programs stay
// reachable everywhere else exactly as before.
//
// Placed exactly as Merlin sorted them but with no
// app route yet: /earth-3, /mars-1.
// Registered placed-but-no-route and excluded from
// rendering (no dead portals) until Merlin rules on
// them. Renderable placements: 165.
//
// Pure module: no JSX, no THREE, no DOM at import time.

// Merlin's placements, exact order, sole assignment source.
// Gods not listed with routes are EMPTY after the clear.
const PLACEMENTS = Object.freeze({
  Annwn: [
    '/aquarium', '/atlantis-2', '/flying-dutchman', '/perfect-storm',
    '/abyssal-voyage', '/tidal-rush', '/water-slide', '/battleship',
    '/aethelgard', '/swamp-run', '/blade-runner', '/earth-2', '/jupiter-2'],
  Aphrodite: [
    '/agora', '/sentinels', '/omega-comms', '/phone-home', '/affiliates',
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
    '/solar-suite', '/earth-3', '/earth-4', '/mars-1', '/mars-2',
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
    '/xibalba', '/yomi', '/duat', '/mictlan', '/nav', '/land-of-the-dead'],
  Hephaestus: [
    '/vortex', '/world-engine', '/geometry-engine',
    '/nexus-model-generation'],
  Hermes: [
    '/alexandria', '/hermes', '/store', '/fortress-of-solitude',
    '/greeting-globes', '/keepsake', '/museum', '/referral-system',
    '/olympus-b2b'],
  Hestia: [
    '/statue-of-liberty', '/truman', '/new-earth'],
  Kur: [],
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
    '/hygieia', '/terminal', '/plutus', '/privacy'],
  Xibalba: [
    '/beehive', '/beekeeper'],
  Yomi: [
    '/ad-spaces', '/miles-vault', '/hive', '/olympus-energy', '/ares'],
});

// Placed by Merlin but with no app route today — held out
// of rendering, never a dead doorway. Flagged for Merlin.
export const PLACED_NO_ROUTE =
  Object.freeze(['/earth-3', '/mars-1']);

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

// Merlin's sorting buckets (Dec 26 2026 12:41), exact order.
// DELETE_BUCKET is his delete list — recorded, NOT executed:
// routes stay live until he orders deletion. UNDECIDED stands
// on no planet. Neither bucket renders a portal.
export const DELETE_BUCKET = Object.freeze([
  '/bearth', '/lightning-bolt', '/molly', '/omega', '/world-nexus',
  '/omega-mansion', '/prime', '/olympus-eclipse', '/project-khaos',
  '/artemis-hub', '/omega-hub', '/underworld-awakening', '/omega-postal']);
export const UNDECIDED_BUCKET = Object.freeze([
  '/skyscraper', '/data-management', '/liquid-gold', '/loki', '/mars',
  '/mars-moon', '/mount-doom', '/planet-surface', '/erebus', '/maya-sky',
  '/housing-architecture', '/nv2-video-library', '/hitchhikers-guide',
  '/languages', '/olympian-education', '/auction-house',
  '/agent-forge', '/hephaestus', '/saber-forge', '/forge',
  '/blueprint-protocol', '/tools', '/architectural-legacy',
  '/the-afterlife', '/apollo-realm', '/styx', '/guillotine',
  '/ghost-rider', '/attractions-complex', '/oblivion', '/sound-studio',
  '/rogers-arena', '/persymphony', '/coney-island', '/underworld',
  '/merlin-mandates', '/air-hockey', '/playbook', '/oracle',
  '/lightning-bolt', '/communiverse', '/cerberus', '/planet-x',
  '/the-big-bang', '/prometheus', '/muse-referral', '/t-1000',
  '/ice-monster', '/ice-dragon', '/anti-life', '/meaning-of-life']);
