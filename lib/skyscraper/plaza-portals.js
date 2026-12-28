// Plaza portals (Merlin, Dec 28 2026): destinations + wraps for
// the Skyscraper plaza nodes. Each tap goes straight to the real
// program — no uplink scene in between. Merlin Dec 28 2026:
// "Make sure these are all wrapped" — every portal below carries
// a collection graphic for its body and/or platform; Exterior
// applies them mirrored on every edge, emissive so they read in
// the dark city. Graphics are existing catalog files (verified
// in repo), never invented paths.
export const PLAZA_PORTALS = Object.freeze({
  // Camelot knighting program; wrapped in lightning graphics.
  excalibur: Object.freeze({
    route: '/excalibur',
    halo: 'EXCALIBUR · CAMELOT',
    wrap: '/textures/worlds-water-nature/lightning-bolt-hero.jpg',
    wrapAlt: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
  }),
  // Miles: same surface video as his vault planet in /hub
  // (lib/miles-vault/surface.js), tap goes to that planet.
  // Platform wears his vault hero graphic.
  miles: Object.freeze({
    route: '/hub',
    halo: 'ONLY MY SON MAY ENTER HERE.',
    platformWrap: '/textures/worlds-gods-heroes/miles-vault-hero.jpg',
  }),
  // Anubis statue + platform in Hamunaptra's own graphics.
  hamunaptra: Object.freeze({
    route: '/hamunaptra',
    halo: 'CITY OF THE DEAD',
    wrap: '/textures/hamunaptra/anubis-boss.jpg',
    wrapAlt: '/textures/hamunaptra/gold-pile.jpg',
    platformWrap: '/textures/hamunaptra/pyramid-stone.jpg',
  }),
  // Ice crystal core + platform in the Ice Dragon graphic.
  dragon: Object.freeze({
    route: '/ice-dragon',
    halo: 'THE ICE DRAGON',
    wrap: '/images/ice-dragon/bg.webp',
    platformWrap: '/images/ice-dragon/bg.webp',
  }),
  // Forest renamed Middle Earth (Merlin, Dec 28 2026). Tree
  // already wears canopy + bark; platform gets the map graphic.
  middleEarth: Object.freeze({
    route: '/middle-earth', halo: 'MIDDLE EARTH', mapName: 'Middle Earth',
    platformWrap: '/art/middle-earth/middle-earth.jpg',
  }),
  // Billboard face is the video; pole + platform wear the
  // request-billboard graphics.
  billboards: Object.freeze({
    route: '/request-billboard',
    halo: 'BILLBOARD REQUEST',
    wrap: '/textures/ad-spaces/request-billboard-panel.jpg',
    platformWrap: '/textures/ad-spaces/request-billboard-backdrop.jpg',
  }),
  // Descension disc + ring: lightning orbs (kept, wrapped).
  descension: Object.freeze({
    halo: 'DESCENSION PORTAL',
    wrap: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
  }),
  // Hermes: mall graphic (lib/skyscraper/hermes-portal) — body,
  // trim, membrane, display and platform already wrapped.
  hermes: Object.freeze({ route: '/hermes' }),
  // Store: platform hero plate; Midas statue wears it gold-tinted.
  store: Object.freeze({
    route: '/store',
    wrap: '/textures/store/hero-plate.jpg',
    platformWrap: '/textures/store/hero-plate.jpg',
  }),
  // Omega Arch: arch + membrane + platform in Omega graphics.
  omega: Object.freeze({
    wrap: '/textures/hub-olympus-omega/omega-hero.jpg',
    membraneWrap: '/textures/hub-olympus-omega/omega-background.jpg',
    platformWrap: '/textures/hub-olympus-omega/omega-background.jpg',
  }),
  // Colosseum node: rings/base/core/platform in Colosseum
  // graphics, flowing downward (Merlin Dec 28 2026).
  colosseum: Object.freeze({
    wrap: '/textures/worlds-cities-places/colosseum-orbs.jpg',
    wrapAlt: '/textures/rock/sandstone.jpg',
    platformWrap: '/textures/worlds-cities-places/colosseum-hero.jpg',
  }),
  // Saber Forge: blades red/blue glow (Merlin Dec 27), hilts in
  // knurled saber-body graphic, platform galaxy (Dec 27).
  saber: Object.freeze({
    wrap: '/textures/saber-forge/saber-body-knurled.webp',
    platformWrap: '/art/star-wars/galaxy.jpg',
  }),
});
