// lib/skyscraper/eternal-flame-base.js
//
// Merlin Dec 28 2026: wrap the BASE of the Eternal Flame (the hub
// portal flame in the Skyscraper / landing) in the flame graphic,
// moving DOWNWARD like the Fortress of Solitude light beam — the
// same treatment as the PHOTO sign (lib/skyscraper/photo-wrap.js).
// Base/plinth only: the flame itself (golden centre orb, gyro
// rings, arch, sparkles, HUB letters) is untouched.
//
// Graphic: catalog 'fire-flames' (/textures/fire/fire.jpg), the
// house flame wrap. Its usual motion is rising (lib/textures/
// fire.js); here Merlin's Dec 28 order overrides that for this
// base only — the pattern falls, at the Fortress beam rate
// (lib/wraps/flow.js BEAM_FLOW_SPEED, 0.12 offset units/s).
// Mirrored in every edge (wrap law); emissive glow on the wrap;
// the plain black plinth stands until the graphic lands and if
// it ever fails to load — never a hole, never a dead flame.
import { BEAM_FLOW_SPEED, scrollGraphic } from '../wraps/flow.js';

export const ETERNAL_FLAME_BASE_WRAP_ID = 'fire-flames';
export const ETERNAL_FLAME_BASE_WRAP_FILE = '/textures/fire/fire.jpg';
export const ETERNAL_FLAME_BASE_FLOW_DIRECTION = 'down';
export const ETERNAL_FLAME_BASE_FLOW_SPEED = BEAM_FLOW_SPEED; // Fortress beam rate

// The two plinth tiers exactly as they stood plain (geometry,
// position, plain material) plus their wrap repeat. The flame
// banner is wide (1170x234), so the tall lower tier tiles 2x2
// and the short upper rim 4x1 to keep the tongues undistorted.
export const ETERNAL_FLAME_BASE_TIERS = [
  {
    name: 'lower',
    position: [0, 2, 0],
    geometry: [3, 4, 4, 8],
    repeat: [2, 2],
    plainColor: '#0a0a0a',
    metalness: 0.9,
    roughness: 0.1,
    emissiveIntensity: 0.9,
  },
  {
    name: 'upper',
    position: [0, 4.5, 0],
    geometry: [2.5, 3, 1, 8],
    repeat: [4, 1],
    plainColor: '#111111',
    metalness: 0.8,
    roughness: 0.4,
    emissiveIntensity: 0.75,
  },
];

/** Scroll one base tier's flame graphic DOWNWARD at the Fortress
 *  beam rate. 'water' is the flow law's downward direction
 *  (lib/wraps/flow.js: offset.y rising = pattern falls), the
 *  same call the PHOTO sign makes; the graphic itself is flame,
 *  not water. Null-safe: a tier still on its plain fallback has
 *  no texture to scroll. */
export function scrollEternalFlameBase(tex, dt) {
  const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (!step) return;
  scrollGraphic(tex, step, 'water', ETERNAL_FLAME_BASE_FLOW_SPEED);
}
