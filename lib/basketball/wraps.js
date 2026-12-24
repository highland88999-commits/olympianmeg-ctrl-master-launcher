// lib/basketball/wraps.js — Basketball texture-wrap register.
// Merlin, Dec 23 2026: "Wrap this world and perfect gameplay" +
// "Basketball 3d world characters from character list wraps epic".
// Every surface in the arena wears a catalog wrap, mirrored in
// every edge — sky dome, court paint, lines, hoops, stands,
// jumbotron, spot orbs, the native shooter's kit, ball trail and
// aim arc. Tint rides on top of the wrap, never instead of it.
// The CGI hardwood / crowd / net / ball-leather maps from
// lib/sports/cgi.js stay (they are wraps too, seeded procedural).

import * as THREE from 'three';

export const BASKETBALL_WRAPS = {
  sky: '/textures/games-sports/basketball-background.jpg',
  hero: '/textures/games-sports/basketball-hero.jpg',
  panel: '/textures/games-sports/basketball-panel.jpg',
  orbs: '/textures/games-sports/basketball-orbs.jpg',
  letter: '/textures/games-sports/basketball-letter.jpg',
  line: '/textures/volleyball/volley-court-line.jpg',
  keyPaint: '/textures/dodgeball/dodgeball-court-floor.jpg',
  crowdStand: '/textures/dodgeball/dodgeball-crowd-stand.jpg',
  wallPad: '/textures/dodgeball/dodgeball-wall-padding.jpg',
  jersey: '/textures/dodgeball/dodgeball-jersey-blue.jpg',
  jerseyRed: '/textures/dodgeball/dodgeball-jersey-red.jpg',
  glass: '/textures/blade-runner/kit/kit-elevator-car-glass.jpg',
  iron: '/textures/quidditch/bludger-iron.jpg',
  gold: '/textures/gold/gold-scratched.jpg',
  rim: '/textures/quidditch/hoop-gold.jpg',
  arenaFloor: '/textures/alien-predator/ap-crossover-arena-floor.jpg',
  scoreboard: '/textures/games-sports/rogers-arena-panel.jpg',
  spray: '/textures/perfect-storm/ps-ocean-spray-sheet.jpg',
  cloth: '/textures/agora/tunic-cloth.jpg',
  floodlight: '/textures/sports-complex/complex-floodlight.jpg',
  standFront: '/textures/sports-complex/complex-stand-front.jpg',
};

const cache = new Map();

/** Load a catalog wrap, mirrored in every edge. Null off-browser. */
export function loadBasketballWrap(file, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  if (!cache.has(file)) {
    let tex;
    try {
      tex = new THREE.TextureLoader().load(file);
    } catch {
      return null; // no image loader (node test stub) — bare fallback
    }
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.set(file, tex);
  }
  const tex = cache.get(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** JSX helper: spread onto a meshStandardMaterial / meshBasicMaterial. */
export function wrapProps(file, repeatX = 1, repeatY = 1) {
  const map = loadBasketballWrap(file, repeatX, repeatY);
  return map ? { map } : {};
}
