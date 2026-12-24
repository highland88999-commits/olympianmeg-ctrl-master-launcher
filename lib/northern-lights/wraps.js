// lib/northern-lights/wraps.js — Northern Lights texture-wrap
// register (Merlin, Dec 23 2026: "Wrap this world and fix the camera
// controls"). Every surface in the lookout wears a catalog wrap,
// mirrored in every edge — night sky, moon, snow field and mounds,
// deck and rails, lamp, telescopes, mountains and caps, pines and
// trunks, falling snow and stars. The aurora ribbons keep their
// procedural gradient canvas (also mirrored both axes). Pure data so
// node tests pin that every file exists in public/.

export const NORTHERN_LIGHTS_WRAPS = {
  sky: '/textures/christmas-light-drive/night-sky.jpg',
  moon: '/planets/moon.jpg',
  snowGround: '/textures/fortress/snow.jpg',
  snowMound: '/textures/hub/snowman/snowman-snow.jpg',
  deckWood: '/textures/blade-runner/kit/kit-wood-floor-dark-oak.jpg',
  railWood: '/textures/blade-runner/kit/kit-wood-wall-worn-timber.jpg',
  lampPole: '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg',
  lampGlobe: '/textures/christmas-light-drive/tree-bauble.jpg',
  scopeTube: '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg',
  scopeLegs: '/textures/blade-runner/ruin-weathered-wood.jpg',
  scopeLens: '/textures/blade-runner/kit/kit-elevator-car-glass.jpg',
  mountainRock: '/textures/fortress/mountain-blue-rock.jpg',
  mountainCap: '/textures/fortress/snow.jpg',
  pine: '/textures/hub/snowman/snowman-pine.jpg',
  pineTrunk: '/textures/hub/snowman/snowman-pine-trunk.jpg',
  snowfall: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  starlight: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
};
