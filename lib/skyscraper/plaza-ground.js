// lib/skyscraper/plaza-ground.js — Skyscraper plaza ground truth
// (Merlin, Dec 28 2026: "no characters/companions walk through
// floor").
//
// The bug: plaza ground was a flat level per storey (city -480,
// cloud 0, underworld -550) and companions simply copied the
// PLAYER's height. The plot platforms stand 0.75 m proud of the
// city floor in four 0.125 m treads (Exterior.jsx Plot: group
// y -479.75, layer tops -479.25 - i*0.125), so every character,
// companion, peer and training dummy that crossed a plot walked
// straight through its slab, and the Demogorgon dummies floated
// at eye height (-478.3) over the street.
//
// This module is the one ground law for the plaza: base level +
// stepped plot slabs + tunnel ramp + tunnel deck, sampled at
// the BODY's own (x, z). Player, companions, dummies, peers and
// the grapple host all read it, so nobody sinks through a
// platform, stair tread, ramp or deck, and nobody floats over
// the street. Plot list mirrors the <Plot> mounts in
// app/skyscraper/components/Exterior.jsx — keep them in step.

import { maxGroundY, surfaceGroundY } from '../world/ground-plant.js';
import { rampGroundYAt, tunnelDeckGroundY } from './ramp.js';

export const PLAZA_CLOUD_FLOOR_Y = 0;
export const PLAZA_CITY_FLOOR_Y = -480;
export const PLAZA_UNDERWORLD_FLOOR_Y = -550;

// Exterior.jsx Plot geometry constants.
export const PLOT_BLOCK_M = 100;
export const PLOT_ROAD_M = 12;
export const PLOT_GROUP_Y = -479.75;
export const PLOT_STEP_COUNT = 4;
export const PLOT_STEP_HEIGHT_M = 0.5 / PLOT_STEP_COUNT; // 0.125
export const PLOT_STEP_OUT_M = 0.8;
export const PLOT_SLAB_TOP_Y = PLOT_GROUP_Y + 0.5; // -479.25

// Every <Plot> mount in Exterior.jsx (gridX, gridZ, span).
export const PLAZA_PLOTS = Object.freeze([
  { name: 'NodeAlpha', gridX: -6, gridZ: -6 },
  { name: 'NodeBeta', gridX: 6, gridZ: 6 },
  { name: 'NodeGamma', gridX: -6, gridZ: 6 },
  { name: 'NodeDelta', gridX: 6, gridZ: -6 },
  { name: 'RestrictedArea', gridX: 0, gridZ: -4 },
  { name: 'Vortex', gridX: 0, gridZ: 4 },
  { name: 'BillboardMatrix', gridX: -4, gridZ: 0 },
  { name: 'UnderworldGate', gridX: 2, gridZ: 0 },
  { name: 'Hamunaptra', gridX: -1, gridZ: 0 },
  { name: 'MiddleEarth', gridX: 4, gridZ: 0 },
  { name: 'Apparel', gridX: -3, gridZ: -3 },
  { name: 'SaberForge', gridX: 3, gridZ: -3 },
  { name: 'Colosseum', gridX: -4, gridZ: 4, spanX: 2, spanZ: 2 },
  { name: 'OmegaArch', gridX: 4, gridZ: 4 },
  { name: 'HermesLink', gridX: -3, gridZ: 3 },
  { name: 'Excalibur', gridX: 3, gridZ: 3 },
  { name: 'IceDragon', gridX: 0, gridZ: 6 },
  { name: 'MilesRoom', gridX: 0, gridZ: -6 },
]);

/** Stepped slab surfaces for one plot, widest/lowest tread
 *  included: surfaceGroundY takes the highest tread underfoot,
 *  so feet climb the four steps instead of clipping the slab. */
export function plotSurfaces(plot) {
  const spanX = plot.spanX || 1;
  const spanZ = plot.spanZ || 1;
  const cx = plot.gridX * PLOT_BLOCK_M + ((spanX - 1) * PLOT_BLOCK_M) / 2;
  const cz = plot.gridZ * PLOT_BLOCK_M + ((spanZ - 1) * PLOT_BLOCK_M) / 2;
  const parcelW = spanX * PLOT_BLOCK_M - PLOT_ROAD_M;
  const parcelD = spanZ * PLOT_BLOCK_M - PLOT_ROAD_M;
  const out = [];
  for (let i = 0; i < PLOT_STEP_COUNT; i++) {
    out.push({
      x: cx,
      z: cz,
      halfX: (parcelW + i * PLOT_STEP_OUT_M * 2) / 2,
      halfZ: (parcelD + i * PLOT_STEP_OUT_M * 2) / 2,
      y: PLOT_SLAB_TOP_Y - i * PLOT_STEP_HEIGHT_M,
    });
  }
  return out;
}

const ALL_PLOT_SURFACES = PLAZA_PLOTS.flatMap(plotSurfaces);

/** Plot slab top (stepped) at (x, z), or null over the street. */
export function plazaPlotGroundY(x, z) {
  return surfaceGroundY(x, z, ALL_PLOT_SURFACES);
}

/** Flat base floor for a reference height: which storey of the
 *  plaza the body is on (cloud / city / underworld). */
export function plazaBaseFloorY(refY) {
  const y = Number.isFinite(refY) ? refY : PLAZA_CITY_FLOOR_Y + 1.7;
  if (y > -200) return PLAZA_CLOUD_FLOOR_Y;
  if (y < -500) return PLAZA_UNDERWORLD_FLOOR_Y;
  return PLAZA_CITY_FLOOR_Y;
}

/**
 * THE plaza ground at a body's own (x, z): highest of base
 * floor, stepped plot slab (city level), tunnel entrance ramp
 * and inside-tunnel deck. `refY` is the body's current height
 * (eye or feet — only its storey and deck window matter), so a
 * companion beside its owner on a different surface plants on
 * ITS surface, and a body under an elevated tube is never
 * lifted onto the deck (tunnelDeckGroundY's own window law).
 */
export function plazaGroundYAt(x, z, refY) {
  const base = plazaBaseFloorY(refY);
  const deckRefY = Number.isFinite(refY) ? refY : base + 1.7;
  const candidates = [base, rampGroundYAt(x, deckRefY, z)];
  if (base === PLAZA_CITY_FLOOR_Y) candidates.push(plazaPlotGroundY(x, z));
  const streetY = maxGroundY(candidates, base);
  // On the tunnel deck the deck IS the ground, overriding the
  // level band (Dec 28 tunnel law): max(band, deck) lifted a
  // companion to city level inside the underworld tube once
  // the deck climbed past y=-500. But the deck window also
  // matches the axis line extended BEHIND the mouth (the
  // SaberForge plot sits on it), where the slab/street is the
  // real floor — so the deck only overrides when it runs well
  // below the street ground AND the body is actually at deck
  // height. Otherwise the highest surface underfoot wins.
  const deckY = tunnelDeckGroundY(x, deckRefY, z);
  if (deckY != null && deckY < streetY - 2
      && Math.abs(deckRefY - (deckY + 1.6)) <= 6) return deckY;
  return deckY != null ? Math.max(streetY, deckY) : streetY;
}
