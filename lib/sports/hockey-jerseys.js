// lib/sports/hockey-jerseys.js — Hockey jerseys derived from the hoodie shop
// (Merlin, 2026-11-29; Hockey Round 2, order 7).
//
// The jersey designs ARE the hoodie shop's designs: the same 13 Hoodie
// products from lib/olympus/products.js (the store's server-side price
// source of truth — this module takes only id/name/image/blurb, never a
// price). A jersey's identity is its design: the picker shows the real
// preview image + name, the 3D crest wears the design image, and the base
// colour is a deterministic strong colour hashed from the product id so the
// two teams always read apart on the ice.
//
// HARD RULE (Merlin, standing): NEVER use the snowman artwork from his
// Oct 11, 2026 photo — it is his tattoo (little snowman = Miles,
// abominable snowman = his protector), off-limits forever. There is no
// snowman design in the catalog today; isSnowmanDesign() is a permanent
// guard so one can never become a jersey, and the test pins it.
// Pure logic, node-tested.

import { PRODUCTS } from '../olympus/products.js';

// A design whose artwork is the snowman from Merlin's photo. Checked
// against the design name and the image URL so a future addition is
// caught either way.
const SNOWMAN_RE = /snowman/i;

export function isSnowmanDesign(product) {
  if (!product) return false;
  return SNOWMAN_RE.test(String(product.name || '')) || SNOWMAN_RE.test(String(product.image || ''));
}

// The 13 Hoodie designs from the shop, in catalog order. A hoodie whose
// name says "Hoodie" but whose artwork is the snowman is excluded here.
export const HOCKEY_JERSEYS = PRODUCTS
  .filter((p) => p.tag === 'Hoodie' && !isSnowmanDesign(p))
  .map((p) => ({
    productId: p.id, name: p.name, image: p.image, blurb: p.blurb,
    // Round 7: the Hoodie art is BUNDLED same-origin (downloaded from the
    // Printful previews into public/images/hockey-jerseys/). The old
    // runtime CDN load failed silently on Merlin's phone (and a tainted
    // canvas can fail WebGL upload in Safari) — the jerseys wore flat
    // colour / monograms. Same-origin art always lands.
    localImage: `/images/hockey-jerseys/${p.id}.png`,
  }));

/** The art URL a jersey actually wears: bundled local file first. */
export function jerseyArtUrl(design) {
  if (!design || isSnowmanDesign(design)) return null;
  return design.localImage || design.image || null;
}

export function jerseyDesignById(productId) {
  // Round 6: a numeric string ("417458407") is the same pick as the number
  // 417458407. The old strict-equality lookup returned null for a
  // string-typed pick — a null design draws the "?" monogram, which is
  // what Merlin's phone showed. Any path that hands over a string (a
  // picker value, a synced pick, a stored pick) must still find the design.
  const id = typeof productId === 'string' && /^\d+$/.test(productId) ? Number(productId) : productId;
  return HOCKEY_JERSEYS.find((j) => j.productId === id) || null;
}

// Strong, distinct base colours that read at phone distance on the ice.
export const JERSEY_BASE_COLORS = [
  '#2563eb', // royal blue
  '#dc2626', // scarlet
  '#059669', // emerald
  '#d97706', // amber
  '#7c3aed', // violet
  '#0891b2', // teal
  '#db2777', // magenta
  '#ea580c', // blaze orange
  '#4d7c0f', // lime green
  '#1e40af', // navy
];

// What the board calls each jersey colour (Hockey Round 5): the scoreboard
// label follows the design's ACTUAL colour, so the board and the ice agree
// — the board said RED while the away team read TEAL-GREEN (verdict #2) /
// PURPLE (verdict #3) because the label was fixed and the colour was the
// picked design's hash. Unknown hexes fall back to the team slot name.
export const JERSEY_COLOR_NAMES = {
  '#2563eb': 'ROYAL BLUE',
  '#dc2626': 'SCARLET',
  '#059669': 'EMERALD',
  '#d97706': 'AMBER',
  '#7c3aed': 'VIOLET',
  '#0891b2': 'TEAL',
  '#db2777': 'MAGENTA',
  '#ea580c': 'BLAZE',
  '#4d7c0f': 'LIME',
  '#1e40af': 'NAVY',
};

export function teamColorName(hex, fallback = 'BLUE') {
  if (!hex) return fallback;
  return JERSEY_COLOR_NAMES[String(hex).toLowerCase()] || fallback;
}

function hashId(id) {
  if (typeof id === 'number' && Number.isFinite(id)) return id;
  let h = 0;
  for (const ch of String(id ?? '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

export function jerseyBaseColor(design) {
  const colors = JERSEY_BASE_COLORS;
  const i = hashId(design?.productId ?? design?.id ?? 0) % colors.length;
  return colors[i];
}

// The two teams must never wear the same base colour on the ice. Two
// different designs can hash to the same colour, so resolveJerseyColors
// bumps the second team's colour to the next palette entry when they
// collide. Pure + deterministic.
export function resolveJerseyColors(blueDesign, redDesign) {
  const blue = jerseyBaseColor(blueDesign);
  let red = jerseyBaseColor(redDesign);
  if (red === blue) {
    const i = JERSEY_BASE_COLORS.indexOf(red);
    red = JERSEY_BASE_COLORS[(i + 1) % JERSEY_BASE_COLORS.length];
  }
  return { blue, red };
}

// The same hoodie design can never be chosen by both teams.
export function jerseyTaken(designId, otherTeamDesignId) {
  return designId != null && otherTeamDesignId != null && designId === otherTeamDesignId;
}

export function canPickJersey(designId, otherTeamDesignId) {
  return !!jerseyDesignById(designId) && !jerseyTaken(designId, otherTeamDesignId);
}

// Returns the picked design id, or null when the pick is not allowed
// (unknown design, or the other team already wears it).
export function pickJersey(designId, otherTeamDesignId) {
  return canPickJersey(designId, otherTeamDesignId) ? designId : null;
}

// Default picks for a fresh pre-game picker: the first two designs in
// catalog order (different designs by construction).
export function defaultJerseyPicks() {
  return {
    blue: HOCKEY_JERSEYS[0]?.productId ?? null,
    red: HOCKEY_JERSEYS[1]?.productId ?? null,
  };
}
