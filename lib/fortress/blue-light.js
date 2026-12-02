// lib/fortress/blue-light.js — the Fortress beacon wrap (Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// The blue light is the beacon: the tall cyan pillar above the crystal
// floor (PlutoWorld.jsx) + its inner core. Both layers wear Merlin's
// third image — deep blue with bright cyan vertical streaks falling
// like rain — "like power from the sky" (his words, Dec 2 ~02:52).
//
//   MIRRORED: the texture tiles with MirroredRepeatWrapping, so the
//     seam never shows around the cylinder.
//   STACKED: two layers of the same image — the outer pillar and the
//     inner core — scrolling at different speeds. The parallax reads
//     as rain-like falling light.
//   SEMI-TRANSPARENT: the same calibration BAR as the crystals —
//     the streaks and the blue read, the light passes through,
//     nothing washes out. The NUMBER differs, because the beam is
//     light: AdditiveBlending stacks front + back of the outer pillar
//     + front + back of the core, ~4 passes. At the crystal 0.85 the
//     beam clipped to a solid white column — washed out, the exact
//     thing the calibration forbids. 0.35 / 0.3 keeps the streaks
//     readable: bright cyan where the streaks are, dim blue between.
//     Judged by eye on the preview screenshots (preview-shot-beacon:
//     0.85 blew out white; the 0.35/0.3 shot reads as falling light).
//   MOVING DOWNWARDS: the texture offset scrolls so the streaks fall
//     from the sky. In three.js, raising offset.y moves the sampled
//     pattern to lower v — and on a cylinder v=0 is the bottom — so
//     the streaks fall. Verified by eye in the preview: two frames
//     2 s apart show the bright streaks lower in the later frame.

import { BLUE_LIGHT_IMAGE } from './frost-textures.js';

/** Blue-light wrap image (re-exported for the world builder). */
export const BLUE_LIGHT_MAP = BLUE_LIGHT_IMAGE;

/** Semi-transparent per layer — see the calibration note above. */
export const BLUE_LIGHT_OPACITY_OUTER = 0.35;
export const BLUE_LIGHT_OPACITY_INNER = 0.3;

// Mirrored tiles around the beam (x) and up its 70 m height (y).
// The outer pillar wraps twice around; the thin inner core once.
export const BLUE_LIGHT_REPEAT_X_OUTER = 2;
export const BLUE_LIGHT_REPEAT_X_INNER = 1;
export const BLUE_LIGHT_REPEAT_Y = 3;

// Scroll speeds in texture-offset units per second. The two layers
// fall at different rates — the parallax is what sells the rain.
export const BLUE_LIGHT_SCROLL_OUTER = 0.12;
export const BLUE_LIGHT_SCROLL_INNER = 0.2;

// Build one beacon layer: mirrored repeat, additive, semi-transparent.
// `repeatX` is 2 for the outer pillar, 1 for the thin inner core;
// `opacity` is 0.35 outer / 0.3 inner (see the calibration note).
export function makeBlueLightMaterial(THREE, loader, repeatX, opacity) {
  const tex = loader.load(BLUE_LIGHT_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, BLUE_LIGHT_REPEAT_Y);
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// Scroll one layer's texture downward by speed * dt. The offset wraps
// mod 1 so the fall loops forever without drifting.
export function scrollBlueLight(material, dt, speed) {
  material.map.offset.y = (material.map.offset.y + speed * dt) % 1;
}
