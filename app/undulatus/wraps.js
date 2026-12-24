// app/undulatus/wraps.js — Undulatus texture-wrap register.
// Merlin, Dec 23 2026: "Give this a wrap job ... and give the elements
// of it a wrap too." Every element of the experience wears a catalog
// wrap, mirrored in every edge (render.js builds a 2x2 flipped tile per
// wrap before patterning, so no seam ever shows): sky and storm sky,
// far clouds, the rippled cloud sea and its crest, power wires and
// poles, golden thermals, the pine treeline, storm wash and rain,
// lightning telegraph and strike, every particle kind, and the
// sky-swimmer itself. Pure data so node tests pin that every file
// exists in public/.

export const UNDULATUS_WRAPS = {
  sky: '/textures/perfect-storm/ps-ocean-calm-sky.jpg',
  stormSky: '/textures/perfect-storm/ps-ocean-storm-sky.jpg',
  farCloud: '/textures/worlds-water-nature/undulatus-background.jpg',
  cloudSea: '/textures/worlds-water-nature/undulatus-hero.jpg',
  ripple: '/textures/worlds-water-nature/undulatus-orbs.jpg',
  crest: '/textures/perfect-storm/ps-ocean-foam-overlay.jpg',
  wire: '/textures/worlds-water-nature/undulatus-panel.jpg',
  pole: '/textures/hub/candycane/candycane-pine-trunk.jpg',
  thermal: '/textures/gold/gold-scratched.jpg',
  trees: '/textures/calendar/calendar-bg-pine-forest.jpg',
  rain: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  boltWarn: '/textures/worlds-water-nature/lightning-bolt-panel.jpg',
  bolt: '/textures/worlds-water-nature/lightning-bolt-hero.jpg',
  swimmer: '/textures/worlds-water-nature/undulatus-orbs.jpg',
  fin: '/textures/worlds-water-nature/undulatus-letter.jpg',
  panel: '/textures/worlds-water-nature/undulatus-panel.jpg',
  particleGold: '/textures/gold/gold-scratched.jpg',
  particleZap: '/textures/worlds-water-nature/lightning-bolt-orbs.jpg',
  particleThread: '/textures/coney-island/slide-water-flow.jpg',
  particleTrail: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  particleBlast: '/textures/worlds-water-nature/lightning-bolt-background.jpg',
};
