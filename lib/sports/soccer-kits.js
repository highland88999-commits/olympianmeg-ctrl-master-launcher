// lib/sports/soccer-kits.js — Soccer kits derived from the hoodie shop
// (Soccer Round 2).
//
// There is NO soccer-kit catalog in the repo, so — exactly like hockey —
// the kits ARE the hoodie shop's designs: the same 13 Hoodie products
// from lib/olympus/products.js. A kit's identity is its design: the
// picker shows the real preview image + name, the 3D crest wears the
// design image, and the base colour is a deterministic strong colour
// hashed from the product id so the two teams always read apart on the
// pitch. The mechanism is lib/sports/hockey-jerseys.js, re-exported
// here under soccer names so the soccer page reads soccer, not hockey.
// If Merlin wants real soccer kits instead, that is a follow-up — the
// picker, the guards and the tests all run through this module, so the
// source of designs swaps in one place.
//
// HARD RULE (Merlin, standing): NEVER use the snowman artwork from his
// Oct 11, 2026 photo — it is his tattoo (little snowman = Miles,
// abominable snowman = his protector), off-limits forever. The guard
// lives in hockey-jerseys.js and is re-exported here; the test pins it.
// Pure logic, node-tested.

import {
  HOCKEY_JERSEYS,
  JERSEY_BASE_COLORS,
  isSnowmanDesign,
  jerseyDesignById,
  jerseyBaseColor,
  resolveJerseyColors,
  jerseyTaken,
  canPickJersey,
  pickJersey,
  defaultJerseyPicks,
} from './hockey-jerseys.js';

export { isSnowmanDesign };

// The 13 Hoodie designs from the shop, in catalog order — the soccer kits.
export const SOCCER_KITS = HOCKEY_JERSEYS;

// Strong, distinct base colours that read at phone distance on the pitch.
export const KIT_BASE_COLORS = JERSEY_BASE_COLORS;

export function kitDesignById(productId) {
  return jerseyDesignById(productId);
}

export function kitBaseColor(design) {
  return jerseyBaseColor(design);
}

// The two teams must never wear the same base colour on the pitch.
export function resolveKitColors(blueDesign, redDesign) {
  return resolveJerseyColors(blueDesign, redDesign);
}

// The same hoodie design can never be chosen by both teams.
export function kitTaken(designId, otherTeamDesignId) {
  return jerseyTaken(designId, otherTeamDesignId);
}

export function canPickKit(designId, otherTeamDesignId) {
  return canPickJersey(designId, otherTeamDesignId);
}

// Returns the picked design id, or null when the pick is not allowed
// (unknown design, or the other team already wears it).
export function pickKit(designId, otherTeamDesignId) {
  return pickJersey(designId, otherTeamDesignId);
}

// Default picks for a fresh pre-game picker: the first two designs in
// catalog order (different designs by construction).
export function defaultKitPicks() {
  return defaultJerseyPicks();
}
