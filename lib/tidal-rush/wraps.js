// lib/tidal-rush/wraps.js — Tidal Rush texture-wrap register.
// Merlin, Dec 23 2026: "Wrap this world and make it a full screen
// experience. (Keep it simple)". Every surface in the scene wears a
// catalog wrap, mirrored in every edge — sea, sky, islands, buoys,
// start arch, boost orbs, spray, jet skis and riders. Pure data so
// node tests pin that every file exists in public/.

export const TIDAL_WRAPS = {
  sea: '/textures/ocean/ocean.jpg',
  sky: '/textures/perfect-storm/ps-ocean-calm-sky.jpg',
  sand: '/textures/coney-island/beach-sand.jpg',
  island: '/textures/coney-island/slide-jungle-env.jpg',
  islandShade: '/textures/alien-predator/ap-predator-jungle-canopy.jpg',
  buoy: '/textures/perfect-storm/ps-boat-raft-buoys-floats.jpg',
  archPost: '/textures/gold/gold-scratched.jpg',
  archBanner: '/textures/coney-island/gate-arch.jpg',
  orb: '/textures/coney-island/slide-water-flow.jpg',
  orbHalo: '/textures/perfect-storm/ps-ocean-foam-overlay.jpg',
  spray: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  hull: '/textures/perfect-storm/ps-boat-hull.jpg',
  deck: '/textures/perfect-storm/ps-boat-deck-plating.jpg',
  rider: '/textures/perfect-storm/ps-crew-oilskins.jpg',
};
