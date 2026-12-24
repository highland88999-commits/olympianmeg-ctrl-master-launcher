// lib/sports/hockey-arena.js — hockey crowd + arena wrap register.
//
// Merlin, Dec 23 2026: "In hockey, replace the crowd objects with our
// characters and wrap the stands and wrap the components of the
// scoreboard".
//
// Crowd law: every seat belongs to a character from the platform
// roster (lib/characters/roster.js, joined by listEmbodiments). A
// phone-safe number of seats carry the live seated GLB; the rest carry
// that same roster character's preview card. There are no generic
// crowd figures and no crowd-speckle texture left in the arena.
//
// Wrap law: stands and every scoreboard component wear catalog wraps,
// mirrored in every edge. Tint/emissive rides over a wrap, never
// instead of it.

import * as THREE from 'three';

/** Live seated roster GLBs in the crowd. Hockey already carries twelve
 *  player GLBs, so the crowd's live set stays deliberately small and
 *  is spread evenly around the arena; every other seat is still a
 *  named roster character (preview card), never a generic figure. */
export const HOCKEY_CROWD_LIVE_GLB_CAP = 12;

export const HOCKEY_ARENA_WRAPS = {
  standBase: '/textures/music-arena/arena-interior-balconies.jpg',
  standSeats: '/textures/nyc/nyc-yankee-seats.jpg',
  standFascia: '/textures/music-arena/stage-proscenium.jpg',
  standRail: '/textures/nyc/nyc-bridge-steel-blue.jpg',
  standAisle: '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg',
  scoreboardHousing: '/textures/blade-runner/kit/kit-metal-floor-brushed-dark.jpg',
  scoreboardPanel: '/textures/blade-runner/ruin-steel-plates.jpg',
  scoreboardTrim: '/textures/gold/gold-scratched.jpg',
  scoreboardSpeaker: '/textures/blade-runner/kit/kit-metal-ceiling-perforated.jpg',
  scoreboardCable: '/textures/nyc/nyc-bridge-steel-grey.jpg',
  scoreboardMount: '/textures/nyc/nyc-elevated-steel-structure.jpg',
};

/** Tier rows for one stand, front (rink side) to back. `depth` is the
 *  row centre's distance from rink centre along the stand's axis;
 *  `y` is the seat surface the character sits on. */
export const HOCKEY_STAND_ROWS = [
  { depth: 17.4, y: 3.62 },
  { depth: 19.4, y: 4.22 },
  { depth: 21.4, y: 4.82 },
];
export const HOCKEY_END_ROWS = [
  { depth: 33.4, y: 3.62 },
  { depth: 35.4, y: 4.22 },
  { depth: 37.4, y: 4.82 },
];

/**
 * Every crowd seat around the rink: three tiered rows on both long
 * sides and both ends. Pure data so tests pin the count, the tiers
 * and that no seat sits over the ice.
 */
export function hockeyCrowdSpots() {
  const spots = [];
  for (const sx of [-1, 1]) {
    for (const row of HOCKEY_STAND_ROWS) {
      for (let z = -32; z <= 32; z += 2) {
        spots.push({ x: sx * row.depth, y: row.y, z, side: sx < 0 ? 'west' : 'east' });
      }
    }
  }
  for (const sz of [-1, 1]) {
    for (const row of HOCKEY_END_ROWS) {
      for (let x = -17; x <= 17; x += 2) {
        spots.push({ x, y: row.y, z: sz * row.depth, side: sz < 0 ? 'north' : 'south' });
      }
    }
  }
  return spots;
}

/**
 * Assign a roster character to every seat. The stride (17, coprime
 * with the 59-character roster) walks the whole list before repeating,
 * so neighbours are never the same character and every roster
 * character is in the crowd. Live-GLB seats are spread evenly around
 * the arena instead of clustering where the seat list starts.
 */
export function hockeyCrowdAssignments(count, characters, liveCap = HOCKEY_CROWD_LIVE_GLB_CAP) {
  const roster = Array.isArray(characters) ? characters.filter(Boolean) : [];
  const total = Math.max(0, Math.floor(count) || 0);
  if (!roster.length || !total) return [];
  const liveCount = Math.max(0, Math.min(Math.floor(liveCap) || 0, total));
  const live = new Set();
  for (let i = 0; i < liveCount; i++) {
    live.add(Math.floor(((i + 0.5) * total) / liveCount));
  }
  return Array.from({ length: total }, (_, index) => ({
    index,
    character: roster[(index * 17) % roster.length],
    liveGlb: live.has(index),
  }));
}

const textureCache = new Map();

/** Load a catalog wrap, mirrored in every edge. Null off-browser. */
export function loadHockeyArenaWrap(file, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  if (!textureCache.has(file)) {
    let tex;
    try {
      tex = new THREE.TextureLoader().load(file);
    } catch {
      return null;
    }
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    textureCache.set(file, tex);
  }
  const tex = textureCache.get(file).clone();
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** A fresh wrapped standard material (tint rides over the wrap). */
export function hockeyArenaWrapMaterial(file, opts = {}, repeatX = 1, repeatY = 1) {
  const map = loadHockeyArenaWrap(file, repeatX, repeatY);
  return new THREE.MeshStandardMaterial({
    map: map || undefined,
    roughness: 0.85,
    metalness: 0.08,
    ...opts,
  });
}
