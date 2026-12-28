// lib/skyscraper/hermes-portal.js — the Hermes portal on the
// Skyscraper city plaza (Merlin, Dec 28 2026).
//
// What it was: a plain silver box under a green "HERMES UPLINK
// TERMINAL" halo. Tapping it set activePlot 'HERMES', which no
// branch in app/skyscraper/page.jsx renders (HermesScene is
// imported there but never mounted) — a dead portal that said
// nothing about where it led.
//
// What it is now: the Hermes MALL portal. Its digital display
// states the mall's intent — trade, travel, knowledge — its
// frame/membrane/platform wear the mall's own graphic (the gold
// light-streaks concourse floor, lib/mall/wraps.js) trimmed in
// the mall's magenta neon (MALL_MAGENTA, lib/mall/layout.js),
// and tapping it OR walking through its membrane goes straight
// to /hermes, the mall itself. No intermediate terminal scene,
// no iframe, no dead state.
//
// Pure module: no DOM, no three.js, no React — the Exterior
// component turns this spec into meshes, node tests pin it.

import { MALL_MAGENTA } from '../mall/layout.js';
import {
  MALL_FLOOR_TEXTURE_ID,
  MALL_BORDER_TEXTURE_ID,
  mallFloorTexturePath,
  mallBorderTexturePath,
} from '../mall/wraps.js';

/** Where the portal goes — click and pass-through alike. */
export const HERMES_PORTAL_ROUTE = '/hermes';

/** Plot identity on the plaza + minimap. */
export const HERMES_PORTAL_PLOT = Object.freeze({
  name: 'HermesLink',
  mapName: 'Hermes Mall',
  mapColor: MALL_MAGENTA,
});

/** The scrolling halo over the portal. */
export const HERMES_PORTAL_HALO = Object.freeze({
  text: 'HERMES MALL',
  color: MALL_MAGENTA,
});

/**
 * The digital display's copy, top to bottom: the mall's name,
 * its intent in three words (trade / travel / knowledge — the
 * directory's shops, journeys and learning shelves), what
 * walking in means, and the way in. The Exterior canvas paints
 * exactly these lines; nothing is hard-coded there.
 */
export const HERMES_PORTAL_DISPLAY = Object.freeze({
  title: 'HERMES MALL',
  intent: 'TRADE · TRAVEL · KNOWLEDGE',
  lines: Object.freeze([
    'A mall of storefronts across the multiverse —',
    'shop the trade rows, plan the journey,',
    'browse the knowledge shelves.',
  ]),
  cta: 'TAP OR WALK THROUGH  >  /hermes',
});

/**
 * The wrap: the portal wears the mall it leads to. Body,
 * membrane and platform take the concourse floor graphic (gold
 * light streaks on dark ground); the trim takes the mall's
 * lava-crack border graphic; the neon accent is the mall
 * magenta. Paths come through lib/mall/wraps.js (and so the
 * texture catalog), never bare strings. Mirrored on every edge
 * by the loaders there — the standing wrap rule.
 */
export const HERMES_PORTAL_WRAP = Object.freeze({
  bodyTextureId: MALL_FLOOR_TEXTURE_ID,
  bodyTexturePath: mallFloorTexturePath(),
  borderTextureId: MALL_BORDER_TEXTURE_ID,
  borderTexturePath: mallBorderTexturePath(),
  accent: MALL_MAGENTA,
  signBackground: '#0b0714', // the mall storefront-sign ground
  titleColor: '#ffd76a', // the gold of the concourse streaks
});

/**
 * Portal geometry (metres, local to the plot group): an open
 * gateway — two posts, a top beam carrying the display, and a
 * translucent membrane between the posts. Nothing solid blocks
 * the mouth (no-barrier law): the membrane is the pass-through
 * volume, named PORTAL_Hermes so the engine's wall test
 * (lib/skyscraper/movement.js isWallHitName) never stops a
 * walker on it.
 */
export const HERMES_PORTAL_GEO = Object.freeze({
  postX: 6, // posts stand at x = ±postX
  postW: 1.2,
  postH: 13,
  beamY: 13.4,
  displayW: 13.2,
  displayH: 4.6,
  displayY: 10.6,
  membraneW: 10.8,
  membraneH: 8.2,
  membraneY: 4.1,
  // Pass-through volume: inside the posts, under the display,
  // within this depth of the membrane plane.
  passHalfW: 5.4,
  passMaxY: 8.2,
  passHalfDepth: 1.6,
});

/**
 * Is a point (portal-local {x, y, z}) inside the pass-through
 * volume? The Exterior component feeds it the camera's local
 * position each frame; entering the volume is walking through
 * the portal and fires the /hermes travel once.
 */
export function isWithinHermesPortal(local) {
  if (!local) return false;
  const { x, y, z } = local;
  if (![x, y, z].every(Number.isFinite)) return false;
  return (
    Math.abs(x) <= HERMES_PORTAL_GEO.passHalfW &&
    y >= 0 &&
    y <= HERMES_PORTAL_GEO.passMaxY &&
    Math.abs(z) <= HERMES_PORTAL_GEO.passHalfDepth
  );
}
