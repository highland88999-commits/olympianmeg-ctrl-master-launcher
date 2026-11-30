// lib/sports/player-models.js
// Shared Tripo3D rigged player models for the sports games (Merlin, 2026-11-03).
//
// Batch 9: 10 rigged sports players, all Mixamo-rigged (65 joints), plain
// solid jerseys for game-code recoloring. Optimized per the rigged-GLB
// recipe (dequantize → dedup → prune → WebP-1024, NO meshopt).
//
// Usage in a sport's page.jsx:
//   import { loadSportPlayer, SPORT_PLAYER_GLB } from '@/lib/sports/player-models';
//   const playerGroup = await loadSportPlayer('soccer', scene);
//   // Tint the jersey: playerGroup.userData.setTeamColor('#ff0000');

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Hockey Round 3: plain `scene.clone(true)` does NOT work for skinned
// meshes — it shares the original skeleton, whose bones live in the
// never-rendered source scene with identity matrixWorlds, and the
// bindMatrix pair breaks under the 1.8 scale. Every player rendered at
// 0.98 m (raw file height) since Nov 3 because of it. SkeletonUtils.clone
// rebinds each clone to its own bones; measured on the real GLB in node:
// plain clone grounds to 0.978 m, SkeletonUtils clone to 1.761 m.
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// Sport → { field: GLB for outfield players, goalie: GLB for goalies (if any) }
export const SPORT_PLAYER_GLB = {
  soccer: {
    field: '/models/sports/soccer-player.glb',
    goalie: '/models/sports/soccer-goalkeeper.glb',
  },
  hockey: {
    field: '/models/sports/hockey-player.glb',
    goalie: '/models/sports/hockey-goalie.glb',
  },
  volleyball: { field: '/models/sports/volleyball-player.glb' },
  dodgeball: { field: '/models/sports/dodgeball-player.glb' },
  'table-tennis': { field: '/models/sports/table-tennis-player.glb' },
  tennis: { field: '/models/sports/tennis-player.glb' },
  'beer-pong': { field: '/models/sports/beer-pong-player.glb' },
  rugby: { field: '/models/sports/rugby-player.glb' },
  'run-it-straight': { field: '/models/sports/rugby-player.glb' }, // run-it-straight uses rugby-style players
};

// Cache of loaded GLB scenes by URL (clone for each player instance).
const glbCache = new Map();
const loader = new GLTFLoader();

async function loadGlb(url) {
  if (!glbCache.has(url)) {
    glbCache.set(url, loader.loadAsync(url));
  }
  return glbCache.get(url);
}

// The Tripo models are ~1m tall in local units; scale to match the
// procedural player height (~1.8m).
const PLAYER_SCALE = 1.8;

/**
 * Ground a loaded player model: scale to player height, feet on the ice.
 *
 * Hockey Round 3 — the old code did `group.position.y = 0.9` on the
 * comment "the model is centered at origin; bounding box y: -0.5..0.5".
 * That reading was WRONG: the mesh node carries a -90° rotation about X,
 * so local Z (not Y) is the vertical axis — the POSITION accessor's y
 * range (±0.48) is the arm span, not the height. Measured from the real
 * files (hockey-player.glb / hockey-goalie.glb, three.js Box3): the model
 * stands ~0.98 m tall with FEET AT y=0, head at y≈0.98 in scene space.
 * The +0.9 shift floated every player 0.9 m above the ice in every sport
 * that uses this loader (hockey, soccer, dodgeball, tennis, volleyball,
 * run-it-straight) — skates floated with the feet, the stick stayed on
 * the ice, the crest sat at knee height. Ground from the measured bbox
 * instead, so the fix holds whatever the file does.
 */
export function groundPlayerModel(group) {
  group.scale.setScalar(PLAYER_SCALE);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  group.position.y -= box.min.y; // feet to y=0 (a no-op guard when already grounded)
  return group;
}

/**
 * Load a rigged player model for a sport.
 * @param {string} sport - key in SPORT_PLAYER_GLB
 * @param {boolean} isGoalie - use the goalie variant if the sport has one
 * @returns {Promise<THREE.Group>} - the player group, with userData.setTeamColor(hex)
 */
export async function loadSportPlayer(sport, isGoalie = false) {
  const entry = SPORT_PLAYER_GLB[sport];
  if (!entry) throw new Error(`No player model for sport: ${sport}`);
  const url = (isGoalie && entry.goalie) ? entry.goalie : entry.field;
  const gltf = await loadGlb(url);
  // SkeletonUtils.clone, NOT scene.clone(true): a plain clone shares the
  // source skeleton, whose bones live in the never-rendered source scene
  // with identity matrixWorlds — the skinning (and the bbox) then comes
  // out at the raw file height, 0.98 m, no matter what scale is applied.
  // SkeletonUtils.clone rebinds each clone to its own bones.
  const group = cloneSkeleton(gltf.scene);

  // Normalize: scale to player height, feet on ground (see groundPlayerModel).
  groundPlayerModel(group);

  // Jersey recoloring: the models have a single material (plain solid jersey).
  // Clone it per player so teams can tint independently.
  const jerseyMats = [];
  group.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      obj.material = obj.material.clone();
      jerseyMats.push(obj.material);
      obj.castShadow = true;
    }
  });

  group.userData.setTeamColor = (hex) => {
    for (const m of jerseyMats) {
      if (m.color) m.color.set(hex);
    }
  };

  return group;
}

/**
 * Synchronous fallback: returns null if the model isn't cached yet.
 * Use for the first render pass; the async loader fills in on the next frame.
 */
export function getCachedSportPlayer(sport, isGoalie = false) {
  const entry = SPORT_PLAYER_GLB[sport];
  if (!entry) return null;
  const url = (isGoalie && entry.goalie) ? entry.goalie : entry.field;
  const promise = glbCache.get(url);
  // If the promise resolved, we'd need the value — this is a best-effort sync check.
  // In practice, callers should use loadSportPlayer and handle the async.
  return null;
}
