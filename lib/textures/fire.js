// lib/textures/fire.js — the fire wrap (Merlin, Dec 2, 2026).
// Pure module: takes THREE + a TextureLoader so node tests can stub both.
//
// Orange wavy flames — a wrap FOR fire elements. Homes: the Ghost
// Rider's chain flame (the shell that flows outward around the coil)
// and the Rider's own body flames (skull, hands, collar — rising
// licks, see flameRisePose below). Database entry 'fire-flames'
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

import { useEffect, useState } from 'react';
import * as THREE from 'three';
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

// --- the chain flame -------------------------------------------------------
// The fire's home (Merlin, Dec 4, 2026): the flame shell around the
// Ghost Rider's chain. The same fire material, built from an
// already-loaded texture (the scene loads it through the hook and
// falls back to the plain cones until it lands — the burst is never
// blank), and the shell's outward motion: the flame flows OUTWARD
// around the coiled chain during the burst, then dies away with the
// ash — perfectly blended, transparent, never an opaque coat.

/** Outward shell: burst phase (flame expands) and ash phase (it fades). */
export const CHAIN_FLAME_BURST_START_S = 1.4;
export const CHAIN_FLAME_BURST_END_S = 2.4;
export const CHAIN_FLAME_ASH_END_S = 3.4;
/** The shell grows this far out from the coil at full burst. */
export const CHAIN_FLAME_MAX_SCALE = 1.7;

// Build one chain-flame material from an already-loaded fire texture.
// Same calibration as makeFireMaterial (additive, semi-transparent,
// mirrored); the caller owns the texture's load state.
export function makeChainFlameMaterial(THREE, texture, repeatX = FIRE_REPEAT_X) {
  texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.wrapT = THREE.MirroredRepeatWrapping;
  texture.repeat.set(repeatX, FIRE_REPEAT_Y);
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: FIRE_OPACITY,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// The flame shell's motion, pure: `{ scale, fade }` for a burst age in
// seconds. Before the burst the shell sits at 1.0; during the burst
// (1.4–2.4 s) it flows outward to 1.7×; during the ash phase
// (2.4–3.4 s) it dies away to transparent.
export function chainFlameShell(ageS) {
  const age = Math.max(0, Number(ageS) || 0);
  const expand = Math.min(
    1,
    Math.max(0, (age - CHAIN_FLAME_BURST_START_S) / (CHAIN_FLAME_BURST_END_S - CHAIN_FLAME_BURST_START_S)),
  );
  const scale = 1 + (CHAIN_FLAME_MAX_SCALE - 1) * expand;
  const fade = age <= CHAIN_FLAME_BURST_END_S
    ? 1
    : 1 - Math.min(1, (age - CHAIN_FLAME_BURST_END_S) / (CHAIN_FLAME_ASH_END_S - CHAIN_FLAME_BURST_END_S));
  return { scale, fade };
}

// --- the Rider's own flames ------------------------------------------------
// Merlin (Dec 4, 2026): the fire graphic moves UPWARDS from him where
// applicable — skull, body, chain. The footage (Ghost Rider, 2007 —
// Sony Pictures Imageworks, CGW "Blazing Effects"): flames shoot out
// from the skull and hands; more fuel on the sides of the skull, less
// over the eyes; a thin sheeting of fire over the face so the sockets
// stay visible; the fire grows out away from the surface and flares
// up in licks; calm fire flickers gently, angry fire turns violent.
// So each body flame is a lick that rises: it stretches upward and
// thins as it climbs, lifts off its base, then a new lick starts —
// the texture scrolls up underneath it (scrollFire), the shape rises
// with it (this pose). One shared flame material, one scroll.

/** One lick's rise cycle: a tongue climbs, then a new one starts. */
export const BODY_FLAME_CYCLE_S = 1.25;
/** How far a lick lifts off its base at the top of its rise. */
export const BODY_FLAME_LIFT = 0.22;

// A rising flame tongue's pose, pure: `{ rise, scaleY, scaleXZ, lift }`
// for a clock time in seconds and a per-flame phase (0..1). `rise` runs
// 0 → 1 across one cycle, then wraps; the tongue stretches upward
// (scaleY grows) and thins (scaleXZ shrinks) as it climbs, and lifts
// off its base — never a static pulse in place.
export function flameRisePose(timeS, phase = 0, cycleS = BODY_FLAME_CYCLE_S) {
  const rise = (((timeS / cycleS) + phase) % 1 + 1) % 1;
  return {
    rise,
    scaleY: 0.85 + rise * 0.45,
    scaleXZ: 1.15 - rise * 0.3,
    lift: rise * BODY_FLAME_LIFT,
  };
}

// Module-level cache: the fire texture loads once per session,
// however many flames ask for it.
let cachedFireTex = null;

/**
 * useFireTexture() — the shared fire texture, or null until it lands.
 * Null is the honest "not yet" — callers fall back to the plain
 * flame shapes, so a burst never goes blank.
 */
export function useFireTexture() {
  const [tex, setTex] = useState(() => cachedFireTex);

  useEffect(() => {
    if (cachedFireTex) {
      setTex(cachedFireTex);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      FIRE_MAP,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        cachedFireTex = loaded;
        if (!cancelled) setTex(loaded);
      },
      undefined,
      () => { /* load failed — the plain flame fallback stays */ },
    );
    return () => { cancelled = true; };
  }, []);
  return tex;
}
