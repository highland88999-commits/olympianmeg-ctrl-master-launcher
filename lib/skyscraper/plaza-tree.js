// lib/skyscraper/plaza-tree.js
//
// Merlin Dec 20 2026 night: "drop a copy of our Christmas tree
// somewhere in the skyscraper world where everyone can see it".
//
// The copy is THE Olympus tree (lib/seasonal/tree.js
// buildChristmasTree — his geometry, lights, ornaments, presents,
// gold star topper, catalog wraps, twinkle beat), stood in the
// Arrival Plaza left of the Eternal Flame so the spawn view
// (0,-478.3,148 facing -z: flame foreground, OMEGA TOWER behind)
// carries flame centre, tree left, tower behind — one frame.
//
// Placement law (pure, pinned by tests/plaza-christmas-tree):
//  - centre inside the phone-portrait spawn frame: mobile fov 85
//    vertical at 390x844 gives ~22.9deg horizontal half-angle;
//    the tree centre sits ~19.6deg left of forward, and its star
//    ~32deg up against a 42.5deg vertical half-angle.
//  - never blocks the spawn -> flame -> tower-entrance path
//    (x=0): the widest foliage edge stays west of x=-3.
//  - clear of the Eternal Flame hearth and the city NPCs.
//  - seasonal on the same law as the hub tree (treeVisible:
//    Christmas window through Twelfth Night, returns yearly).

import { treeVisible } from '../seasonal/seasons.js';
import { TREE_HEIGHT, TREE_MAX_RADIUS } from '../seasonal/tree.js';

export const PLAZA_TREE_POSITION = [-20, -479.9, 92];
export const PLAZA_TREE_SCALE = 1.3;
export const PLAZA_TREE_LABEL = 'MERRY CHRISTMAS · OLYMPUS';
// Label rides above the star, left of the HUB letters (flame,
// x=0) and below nothing else — no label overlap in spawn frame.
export const PLAZA_TREE_LABEL_Y = -479.9 + TREE_HEIGHT * PLAZA_TREE_SCALE + 3.2;
// PHOTO orb on a post at the tree's spawn-side edge, clear of
// the x=0 path and of the foliage skirt.
export const PLAZA_TREE_PHOTO_ORB = [-6.5, -476.6, 106];

export const SPAWN_POSITION = [0, -478.3, 148];
export const FLAME_POSITION = [0, -479.9, 120];

export function plazaTreeVisible(date = new Date()) {
  return treeVisible(date);
}

export function plazaTreeHeightM() {
  return TREE_HEIGHT * PLAZA_TREE_SCALE;
}

export function plazaTreeRadiusM() {
  return TREE_MAX_RADIUS * PLAZA_TREE_SCALE;
}

// Angle (deg) of the tree centre left of spawn forward (-z).
export function plazaTreeSpawnBearingDeg() {
  const dx = PLAZA_TREE_POSITION[0] - SPAWN_POSITION[0];
  const dz = SPAWN_POSITION[2] - PLAZA_TREE_POSITION[2];
  return Math.atan2(Math.abs(dx), dz) * 180 / Math.PI;
}

// Angle (deg) up from spawn eye to the star topper.
export function plazaTreeStarElevationDeg() {
  const dx = PLAZA_TREE_POSITION[0] - SPAWN_POSITION[0];
  const dz = SPAWN_POSITION[2] - PLAZA_TREE_POSITION[2];
  const dist = Math.hypot(dx, dz);
  const topY = PLAZA_TREE_POSITION[1] + plazaTreeHeightM();
  return Math.atan2(topY - SPAWN_POSITION[1], dist) * 180 / Math.PI;
}

// East edge of the widest foliage — must stay west of the path.
export function plazaTreePathEdgeX() {
  return PLAZA_TREE_POSITION[0] + plazaTreeRadiusM();
}

export function plazaTreeFlameClearanceM() {
  const dx = PLAZA_TREE_POSITION[0] - FLAME_POSITION[0];
  const dz = PLAZA_TREE_POSITION[2] - FLAME_POSITION[2];
  return Math.hypot(dx, dz) - plazaTreeRadiusM();
}
