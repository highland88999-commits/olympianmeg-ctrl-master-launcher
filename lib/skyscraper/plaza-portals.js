// Plaza portals (Merlin, Dec 28 2026): destinations for the
// Skyscraper plaza nodes. Each tap goes straight to the real
// program — no uplink scene in between.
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
  miles: Object.freeze({ route: '/hub', halo: 'ONLY MY SON MAY ENTER HERE.' }),
  hamunaptra: Object.freeze({ route: '/hamunaptra', halo: 'CITY OF THE DEAD' }),
  dragon: Object.freeze({ route: '/ice-dragon', halo: 'THE ICE DRAGON' }),
  // Forest renamed Middle Earth (Merlin, Dec 28 2026).
  middleEarth: Object.freeze({
    route: '/middle-earth', halo: 'MIDDLE EARTH', mapName: 'Middle Earth',
  }),
  billboards: Object.freeze({
    route: '/request-billboard', halo: 'BILLBOARD REQUEST',
  }),
});
