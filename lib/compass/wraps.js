// lib/compass/wraps.js — Compass wrap registry (epic round).
// Catalog checked first: only blade-runner-proj-compass (projection
// art, wrong surface) and orb-compass (Perfect Storm orb face) exist;
// no compass-page art. Procedural brass/night fallbacks render in code
// until the graphics package (~/workspace/your_files/compass-graphics/)
// returns — flip ready:true per surface on delivery. Never magenta
// (magenta means "wrap me"), never bare white.

const T = '/textures/compass/';

function wrap(file, fallback, group, label, type) {
  return {
    path: `${T}${file}`,
    fallback,
    group,
    label,
    type,
    status: 'missing',
    ready: false,
    catalogId: file.replace(/\.[^.]+$/, ''),
  };
}

export const COMPASS_WRAPS = {
  'compass-backdrop': wrap('compass-backdrop.jpg', '#081426', 'Page', 'deep night-sky page backdrop, faint star chart, calm centre', 'backdrop'),
  'compass-dial-face': wrap('compass-dial-face.jpg', '#0b1c33', 'Dial', 'dark navy enamel dial face inside a brass rim, centre calm for the rose', 'dial face'),
  'compass-brass-rose': wrap('compass-brass-rose.png', '#b08a3e', 'Dial', 'antique brass compass rose, eight points, transparent ground, no letters', 'rose overlay'),
  'compass-brass-rim': wrap('compass-brass-rim.jpg', '#8a6a2e', 'Dial', 'brushed antique brass ring band, seamless, engraved ticks', 'rim band'),
  'compass-glow-stars': wrap('compass-glow-stars.png', '#1b2f52', 'Dial', 'soft glowing star field overlay, transparent ground, sparse', 'overlay'),
  'compass-needle': wrap('compass-needle.png', '#c0392b', 'Dial', 'red and ivory compass needle, transparent ground, pointing up', 'needle overlay'),
  'compass-target-arrow': wrap('compass-target-arrow.png', '#f0b429', 'Dial', 'golden target arrow with soft glow, transparent ground, pointing up', 'arrow overlay'),
  'compass-panel': wrap('compass-panel.jpg', '#10233f', 'Page', 'dark navy panel tile with thin brass pinstripe edge', 'panel tile'),
  'compass-orb-fullscreen': wrap('compass-orb-fullscreen.webp', '#16294a', 'Page', 'fullscreen orb face, plain disc, corner brackets', 'orb face'),
  'compass-menu-row': wrap('compass-menu-row.webp', '#10233f', 'Page', 'program menu row, brass rose on night navy, no text', 'menu row'),
};

export const COMPASS_WRAP_GROUPS = ['Page', 'Dial'];

/** Wrap for a surface ID — unknown IDs get safe night navy, never white. */
export function compassWrap(id) {
  return COMPASS_WRAPS[id] || { path: null, fallback: '#0b1c33', ready: false };
}
