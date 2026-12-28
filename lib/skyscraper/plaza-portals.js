// Plaza portals (Merlin, Dec 28 2026): destinations + wraps for
// the Skyscraper plaza nodes. Each tap goes straight to the real
// program — no uplink scene in between. Merlin Dec 28 2026:
// "Make sure these are all wrapped" — every portal below carries
// a collection graphic for its body and/or platform; Exterior
// applies them mirrored on every edge, emissive so they read in
// the dark city. Graphics are existing catalog files (verified
// in repo), never invented paths.
// Merlin Dec 28 2026 (later): ALL /skyscraper platforms share
// ONE graphic — the Omega Arch platform wrap (Omega repo
// graphics pulled in the Dec 28 footage batch). Every
// platformWrap below is that shared file; portal bodies keep
// their own wraps. Exterior/DiscoveryRings draw it from the
// one cached load in lib/skyscraper/shared-platform.js.
import { SHARED_PLATFORM_WRAP } from './shared-platform.js';

export const PLAZA_PORTALS = Object.freeze({
  // Camelot knighting program; wrapped in lightning graphics.
  excalibur: Object.freeze({
    route: '/excalibur',
    halo: 'EXCALIBUR · CAMELOT',
    wrap: '/textures/worlds-water-nature/lightning-bolt-hero.jpg',
    wrapAlt: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Miles: same surface video as his vault planet in /hub
  // (lib/miles-vault/surface.js), tap goes to that planet.
  // Platform wears the shared Omega platform graphic.
  miles: Object.freeze({
    route: '/hub',
    halo: 'ONLY MY SON MAY ENTER HERE.',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Anubis statue in Hamunaptra's own graphics; base +
  // platform wear the shared Omega platform graphic.
  hamunaptra: Object.freeze({
    route: '/hamunaptra',
    halo: 'CITY OF THE DEAD',
    wrap: '/textures/hamunaptra/anubis-boss.jpg',
    wrapAlt: '/textures/hamunaptra/gold-pile.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Ice crystal core in the Ice Dragon graphic; platform
  // wears the shared Omega platform graphic.
  dragon: Object.freeze({
    route: '/ice-dragon',
    halo: 'THE ICE DRAGON',
    wrap: '/images/ice-dragon/bg.webp',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Forest renamed Middle Earth (Merlin, Dec 28 2026). Tree
  // wears canopy + bark; platform the shared Omega graphic.
  middleEarth: Object.freeze({
    route: '/middle-earth', halo: 'MIDDLE EARTH', mapName: 'Middle Earth',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Billboard face is the video; pole wears the request-
  // billboard graphic, platform the shared Omega graphic.
  billboards: Object.freeze({
    route: '/request-billboard',
    halo: 'BILLBOARD REQUEST',
    wrap: '/textures/ad-spaces/request-billboard-panel.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Descension disc + ring: lightning orbs (kept, wrapped).
  descension: Object.freeze({
    halo: 'DESCENSION PORTAL',
    wrap: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
  }),
  // Hermes: mall graphic (lib/skyscraper/hermes-portal) — body,
  // trim, membrane, display wrapped; platform shared Omega.
  hermes: Object.freeze({ route: '/hermes', platformWrap: SHARED_PLATFORM_WRAP }),
  // Store: Midas statue wears the hero plate gold-tinted;
  // platform wears the shared Omega platform graphic.
  store: Object.freeze({
    route: '/store',
    wrap: '/textures/store/hero-plate.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Omega Arch: arch + membrane + platform in Omega graphics
  // — this platform wrap IS the shared platform graphic.
  omega: Object.freeze({
    wrap: '/textures/hub-olympus-omega/omega-hero.jpg',
    membraneWrap: '/textures/hub-olympus-omega/omega-background.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Colosseum node: rings/core in Colosseum graphics flowing
  // downward; base + platform shared Omega (Dec 28 2026).
  colosseum: Object.freeze({
    wrap: '/textures/worlds-cities-places/colosseum-orbs.jpg',
    wrapAlt: '/textures/rock/sandstone.jpg',
    coreWrap: '/textures/worlds-cities-places/colosseum-hero.jpg',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
  // Saber Forge: blades red/blue glow (Merlin Dec 27), hilts in
  // knurled saber-body graphic, platform shared Omega.
  saber: Object.freeze({
    wrap: '/textures/saber-forge/saber-body-knurled.webp',
    platformWrap: SHARED_PLATFORM_WRAP,
  }),
});
