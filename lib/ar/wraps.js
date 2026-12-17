// lib/ar/wraps.js — AR graphic wrap registries (art in bundle;
// procedural gradients carry the look until returned art drops in).
const w = (id, surface, path, size, prompt) => ({ id, surface, path, size, prompt });
const tail = ', original art only, no text/logos/watermarks, no magenta';

export const AR_UNIVERSAL_WRAPS = [
  w('ar-backdrop', 'AR index backdrop', 'public/textures/ar/ar-backdrop.jpg', '1170x2340', 'phone window opening onto many small glowing worlds, calm dark centre' + tail),
  w('ar-header', 'AR index header band', 'public/textures/ar/ar-header.jpg', '2048x512', 'golden portal ring over a starfield band, calm centre for title' + tail),
  w('ar-title-letters', 'AR title letter wrap', 'public/textures/ar/ar-title-letters.webp', '2048x512', 'molten gold and cyan starlight gradient for letter fill, seamless' + tail),
  w('ar-panel', 'AR info panel tile', 'public/textures/ar/ar-panel.webp', '1024x1024', 'dark indigo panel tile, faint portal-ring pinstripe, seamless, calm centre for text' + tail),
  w('ar-orb-camera', 'camera orb face', 'public/textures/ar/ar-orb-camera.png', '1024x1024', 'golden camera lens orb face on transparent background, soft glow' + tail),
  w('ar-orb-motion', 'motion orb face', 'public/textures/ar/ar-orb-motion.png', '1024x1024', 'cyan gyroscope rings orb face on transparent background' + tail),
  w('ar-orb-exit', 'exit orb face', 'public/textures/ar/ar-orb-exit.png', '1024x1024', 'silver doorway orb face on transparent background' + tail),
  w('ar-orb-place', 'place orb face', 'public/textures/ar/ar-orb-place.png', '1024x1024', 'golden location pin over floor rings orb face on transparent background' + tail),
  w('ar-toggle-orb', 'AR toggle orb face (top-right)', 'public/textures/ar/ar-toggle-orb.png', '1024x1024', 'Olympus AR toggle orb: gold omega ring with the letters AR built into the graphic, deep violet orb, glowing gold when on, transparent background' + tail),
];
export const AR_EARTH2_WRAPS = [
  w('ar-earth2-backdrop', 'Earth 2 AR backdrop', 'public/textures/ar/earth2-backdrop.jpg', '1170x2340', 'primeval fern forest at dawn with distant longneck silhouette, calm dark centre' + tail),
  w('ar-earth2-header', 'Earth 2 AR header', 'public/textures/ar/earth2-header.jpg', '2048x512', 'green canopy band with gold parcel boundary glow, calm centre' + tail),
  w('ar-earth2-orb-trex', 'T-Rex orb face', 'public/textures/ar/earth2-orb-trex.png', '1024x1024', 'friendly T-Rex head orb face on transparent background' + tail),
  w('ar-earth2-orb-parcel', 'parcel orb face', 'public/textures/ar/earth2-orb-parcel.png', '1024x1024', 'golden parcel plot marker orb face on transparent background' + tail),
  w('ar-earth2-parcel-sign', 'parcel sign face', 'public/textures/ar/earth2-parcel-sign.webp', '1024x640', 'carved wooden parcel sign with gold omega, calm centre' + tail),
  w('ar-earth2-ground', 'AR ground ring tile', 'public/textures/ar/earth2-ground.webp', '1024x1024', 'mossy earth tile with faint gold survey lines, seamless' + tail),
  w('ar-earth2-card', 'Earth 2 AR card tile', 'public/textures/ar/earth2-card.webp', '1024x640', 'dark green card tile, fern pinstripe, calm centre for text' + tail),
  w('ar-earth2-poster', 'Earth 2 AR portal poster', 'public/textures/ar/earth2-poster.jpg', '1280x720', 'T-Rex standing in a cosy living room beside a glowing parcel marker' + tail),
];
export const AR_MONSTERVERSE_WRAPS = [
  w('ar-monster-backdrop', 'Monsterverse AR backdrop', 'public/textures/ar/monster-backdrop.jpg', '1170x2340', 'hollow-earth crystal cavern with titan silhouettes, calm dark centre' + tail),
  w('ar-monster-header', 'Monsterverse AR header', 'public/textures/ar/monster-header.jpg', '2048x512', 'violet cavern band with amber crystal glow, calm centre' + tail),
  w('ar-monster-orb-lizard', 'Titan Lizard orb face', 'public/textures/ar/monster-orb-lizard.png', '1024x1024', 'titan lizard head with glowing dorsal plates orb face on transparent background' + tail),
  w('ar-monster-orb-ape', 'Ape Titan orb face', 'public/textures/ar/monster-orb-ape.png', '1024x1024', 'great ape titan face orb on transparent background' + tail),
  w('ar-monster-crystal', 'hollow crystal texture', 'public/textures/ar/monster-crystal.webp', '1024x1024', 'cyan hollow-earth crystal facet texture, seamless' + tail),
  w('ar-monster-ground', 'AR ground ring tile', 'public/textures/ar/monster-ground.webp', '1024x1024', 'dark cavern stone tile with amber veins, seamless' + tail),
  w('ar-monster-card', 'Monsterverse AR card tile', 'public/textures/ar/monster-card.webp', '1024x640', 'dark violet card tile, crystal pinstripe, calm centre for text' + tail),
  w('ar-monster-poster', 'Monsterverse AR portal poster', 'public/textures/ar/monster-poster.jpg', '1280x720', 'room-sized titan lizard and ape titan facing off over a coffee table, moth light above' + tail),
];
export const AR_BLADERUNNER_WRAPS = [
  w('ar-blade-backdrop', 'Blade Runner AR backdrop', 'public/textures/ar/blade-backdrop.jpg', '1170x2340', 'rainy neon city street at night, teal and rose signs, calm dark centre' + tail),
  w('ar-blade-header', 'Blade Runner AR header', 'public/textures/ar/blade-header.jpg', '2048x512', 'neon rain band with spinner silhouette, calm centre' + tail),
  w('ar-blade-orb-spinner', 'spinner orb face', 'public/textures/ar/blade-orb-spinner.png', '1024x1024', 'hovering spinner vehicle orb face on transparent background' + tail),
  w('ar-blade-orb-neon', 'neon orb face', 'public/textures/ar/blade-orb-neon.png', '1024x1024', 'cyan neon sign orb face on transparent background' + tail),
  w('ar-blade-sign', 'holo sign face', 'public/textures/ar/blade-sign.webp', '1024x640', 'original holographic advertisement panel, abstract shapes, calm centre' + tail),
  w('ar-blade-ground', 'AR ground ring tile', 'public/textures/ar/blade-ground.webp', '1024x1024', 'wet dark pavement tile with neon reflections, seamless' + tail),
  w('ar-blade-card', 'Blade Runner AR card tile', 'public/textures/ar/blade-card.webp', '1024x640', 'dark blue-black card tile, rain pinstripe, calm centre for text' + tail),
  w('ar-blade-poster', 'Blade Runner AR portal poster', 'public/textures/ar/blade-poster.jpg', '1280x720', 'spinner hovering in a rainy living room under neon sign glow' + tail),
];
export const AR_ALL_WRAPS = [...AR_UNIVERSAL_WRAPS, ...AR_EARTH2_WRAPS, ...AR_MONSTERVERSE_WRAPS, ...AR_BLADERUNNER_WRAPS];
