// Earth 2 dino death — pure helpers (Merlin, Dec 5 + Dec 7, 2026).
//
// The Dec 6 in-between push already put the body straight to the
// Land of the Dead (vanish on kill, soul via the ledger) and the
// respawn somewhere else (chooseRespawnAnchor over every creature's
// anchor). This file holds the three pieces that were still missing
// from the death moment, so they are unit-testable without the scene:
//
//   (b) the bone pile lands clear of the body, not under its feet;
//   (3) the walker's collision circle covers the whole body, so the
//       eye can never clip inside the neck or tail;
//   (4) the home-base respawn is only revealed once the ground
//       around it has streamed in.
//
// Node-safe: no DOM, no three.js.

import { chunksAround } from './terrain-streaming.js';

// How far from the death spot the bone pile lands (m). The pile
// used to spawn at the exact death position — under the dino's
// feet, partly clipped into the body and the ground. Three metres
// puts it in the open, clear of a Stego's 4.5 m half-length, and
// still close enough to walk to.
export const BONE_DROP_CLEAR_M = 3;

// Where the bone pile lands: BONE_DROP_CLEAR_M from the death spot,
// perpendicular to the walker-to-death direction — to the side of
// the body, in the open, not under the feet and not on the far side
// of the carcass. The side (left/right) comes from rng so a pile
// does not always favour one side. Pure: same inputs, same output.
export function boneDropPoint(deathPos, walkerPos, rng = Math.random) {
  const dx = deathPos.x - walkerPos.x;
  const dz = deathPos.z - walkerPos.z;
  const len = Math.hypot(dx, dz);
  // Walker standing on the death spot (point-blank kill): no
  // direction to be perpendicular to — drop it due north instead.
  const ux = len > 1e-6 ? dx / len : 0;
  const uz = len > 1e-6 ? dz / len : 1;
  const side = rng() < 0.5 ? 1 : -1;
  // Perpendicular: (-uz, ux), flipped by the chosen side.
  const px = -uz * side;
  const pz = ux * side;
  return {
    x: deathPos.x + px * BONE_DROP_CLEAR_M,
    z: deathPos.z + pz * BONE_DROP_CLEAR_M,
  };
}

// The walker's collision radius around a live dino. scaleM is the
// body length (scaleBasis 'length'), so half the length covers the
// whole animal. The old radius (scaleM * 0.36) left the neck/head
// and tail outside the circle — the walker's eye could clip inside
// them, and a predator charging the walker walked its body into the
// camera. Minimum 1 m so a small animal still keeps the walker out.
export function dinoBodyRadius(scaleM) {
  return Math.max(1.0, scaleM * 0.5);
}

// Has the ground around a respawn point caught up? True when the
// centre terrain chunk and the first ring (9 chunks) are all in the
// loaded set. The terrain builds 2 chunks a frame, centre-first,
// so the near ground arrives in ~5 frames; the wide distant view
// after a home-base teleport was the camera looking out over an
// area whose near chunks had not arrived yet. loadedKeys is the
// terrain chunk map (or a set) — anything with .has(key).
export function respawnNearReady(loadedKeys, x, z) {
  const near = chunksAround(x, z).slice(0, 9);
  for (const c of near) {
    if (!loadedKeys.has(c.key)) return false;
  }
  return true;
}
