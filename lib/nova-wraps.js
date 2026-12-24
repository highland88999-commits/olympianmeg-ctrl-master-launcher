// lib/nova-wraps.js — NOVA texture-wrap register (Merlin, Dec 23 2026).
//
// "Wrap every part of it." Every rendered surface in NOVA wears a
// catalog wrap, mirrored in every edge (MirroredRepeatWrapping, set by
// the loader in components/nova/useNovaWrap.js). Pure data so tests can
// pin that each file exists on disk. Planet wraps live on the PLANETS
// register in lib/nova-flight.js (/planets/*.jpg, NASA-derived).
export const NOVA_WRAPS = {
  skyDome: '/textures/god-planets/shared-starfield.jpg',
  galaxyPoints: '/textures/music-arena/arena-nebula.jpg',
  galaxyCore: '/textures/music-arena/arena-singularity.jpg',
  wormholeRing: '/textures/music-arena/arena-digital-rain.jpg',
  wormholeDisc: '/textures/music-arena/arena-nebula.jpg',
  giftBody: '/textures/saber-forge/saber-card-crimson.jpg',
  giftRibbon: '/textures/gold/gold-scratched.jpg',
  interiorShell: '/textures/music-arena/arena-nebula.jpg',
  interiorStar: '/textures/gold/gold-scratched.jpg',
  interiorHalo: '/textures/music-arena/arena-nebula.jpg',
  interiorDust: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  interiorFloor: '/textures/mall/hermes-gold-floor.jpg',
  dockPad: '/textures/rock/obsidian.jpg',
  dockRing: '/textures/music-arena/arena-digital-rain.jpg',
  bikeGlass: '/textures/blade-runner/kit/kit-elevator-car-glass.jpg',
  bikePodShell: '/textures/rock/obsidian.jpg',
  bikeGlow: '/textures/music-arena/arena-digital-rain.jpg',
  riderSuit: '/textures/rock/obsidian.jpg',
  riderHelmet: '/textures/rock/granite.jpg',
  riderVisor: '/textures/blade-runner/kit/kit-elevator-car-glass.jpg',
  riderGlow: '/textures/music-arena/arena-digital-rain.jpg',
  planetHalo: '/textures/music-arena/arena-nebula.jpg',
  laserBeam: '/textures/music-arena/arena-digital-rain.jpg',
  laserFlash: '/textures/music-arena/arena-burning-fractal.jpg',
  explosionFire: '/textures/music-arena/arena-burning-fractal.jpg',
  explosionDebris: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  explosionRing: '/textures/music-arena/arena-digital-rain.jpg',
  salvageIron: '/textures/rock/stone.jpg',
  salvageSilicon: '/textures/rock/granite.jpg',
  salvageTitanium: '/textures/rock/obsidian.jpg',
  salvageIce: '/textures/solar-suite/solar-glacier-ice.jpg',
  salvageRing: '/textures/gold/gold-scratched.jpg',
};
