// lib/textures/fire.js — the fire wrap (Merlin, Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Orange wavy flames — a wrap FOR fire elements. Home is TBD (Merlin
// did not name where the fire lives yet), so nothing in any world
// uses this yet; this module is the ready-to-wire helper for the
// future build that gives fire a home. Database entry 'fire-flames'
// (lib/textures/catalog.js).
//
//   SEMI-TRANSPARENT: the same calibration bar as the crystals —
//     the flames read and the light passes through, not washed out.
//     Fire is light, so the material keeps AdditiveBlending (it
//     never darkens what is behind it), like the Fortress beacon.
//     One layer only (no stacking yet), opacity 0.8 — judged by eye
//     on the preview: at 0.55 the flames read pale peach against the
//     dark sky; at 0.8 the orange reads and the flame tongues show,
//     the dark gaps stay dark, nothing clips to white.
//   VERTICAL LIGHT MOTION: the light inside the wrap moves
//     VERTICALLY — rising/flickering upward like real flames.
//     "Vertical Light motion should make it feel alive" (his words,
//     Dec 2 ~03:04). The texture scrolls UP (offset.y falls — the
//     mirror of the beacon's downward fall) at FIRE_SCROLL_UP
//     offset units per second, and the opacity breathes with a slow
//     flicker (FIRE_FLICKER_SPEED, FIRE_FLICKER_AMPLITUDE) so the
//     flames feel alive rather than looped. Direction verified by
//     eye in the preview: two frames 2 s apart show the bright
//     flame tongues higher in the later frame.

import { texturePath } from './catalog.js';

/** Fire wrap image (database entry 'fire-flames'). */
export const FIRE_MAP = texturePath('fire-flames');

/** Semi-transparent wrap opacity (one additive layer; see above). */
export const FIRE_OPACITY = 0.8;

// The flame band tiles mirrored across an element (repeatX, default
// 2) and once up its height (repeatY 1) — the image is a wide banner.
export const FIRE_REPEAT_X = 2;
export const FIRE_REPEAT_Y = 1;

/** Rising scroll speed, texture-offset units per second. */
export const FIRE_SCROLL_UP = 0.15;

/** Flicker: opacity breathes at ~1 Hz, ±12% around the base. */
export const FIRE_FLICKER_SPEED = 6;
export const FIRE_FLICKER_AMPLITUDE = 0.12;

// Build one fire-wrap material. `repeatX` is 2 by default (the band
// tiles mirrored across the element); pass 1 for a single banner.
export function makeFireMaterial(THREE, loader, repeatX = FIRE_REPEAT_X) {
  const tex = loader.load(FIRE_MAP);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, FIRE_REPEAT_Y);
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: FIRE_OPACITY,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// Animate the fire: scroll the flames UPWARD (offset.y falls — the
// mirror of the beacon's downward fall) and breathe the opacity so
// the flames flicker. `timeS` is the running clock in seconds; the
// motion is a pure function of (dt, timeS), so it is testable.
export function scrollFire(material, dt, timeS) {
  material.map.offset.y =
    (((material.map.offset.y - FIRE_SCROLL_UP * dt) % 1) + 1) % 1;
  material.opacity =
    FIRE_OPACITY * (1 + FIRE_FLICKER_AMPLITUDE * Math.sin(timeS * FIRE_FLICKER_SPEED));
}
