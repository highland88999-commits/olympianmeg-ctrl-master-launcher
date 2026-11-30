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

// Hockey Round 4 — jersey vs pants split. The Tripo players are ONE mesh
// with ONE material, so the whole body is one flat team colour and the thin
// legs sit in the torso's shadow and read dark on a phone. The legs get
// their own material (same team colour, same emissive path) so the pants
// are a first-class team-coloured part. Material index 0 is the jersey
// (torso/arms/head), index 1 is the pants (legs).
export const JERSEY_MATERIAL_INDEX = 0;
export const PANTS_MATERIAL_INDEX = 1;

// Leg bones, by normalized name (the 'mixamorig' prefix and an optional ':'
// stripped — three.js sanitizes ':' out of node names on load, so the file's
// 'mixamorig:LeftUpLeg' arrives as 'mixamorigLeftUpLeg').
const LEG_BONE_NAMES = new Set([
  'LeftUpLeg', 'RightUpLeg',
  'LeftLeg', 'RightLeg',
  'LeftFoot', 'RightFoot',
  'LeftToeBase', 'RightToeBase',
  'LeftToe_End', 'RightToe_End',
]);

export function normalizeBoneName(name) {
  return String(name || '').replace(/^mixamorig:?/i, '');
}

export function isLegBoneName(name) {
  return LEG_BONE_NAMES.has(normalizeBoneName(name));
}

/**
 * Split one skinned mesh into jersey + pants material groups.
 * Per triangle, the majority vote of its vertices' DOMINANT skin bone
 * decides: leg bone -> pants (material 1), anything else -> jersey
 * (material 0). Split by bone, not by height — a height cut would slice
 * mid-thigh (thigh tops reach y 0.57 raw, overlapping the hips region),
 * while the bone split puts the seam at the hip joint, the natural
 * waistband. Only the index order changes; skinIndex/skinWeight/UVs/
 * normals are untouched, so skinning is identical. Idempotent: a mesh
 * that already carries the two groups is left alone. The split runs once
 * on the cached source geometry, so every SkeletonUtils clone inherits it
 * (groups live on the shared geometry).
 */
export function splitSkinnedMeshMaterials(mesh) {
  if (!mesh || !mesh.isSkinnedMesh) return false;
  const geo = mesh.geometry;
  if (!geo || geo.groups.length >= 2) return false;
  const pos = geo.attributes.position;
  const sIdx = geo.attributes.skinIndex;
  const sW = geo.attributes.skinWeight;
  if (!pos || !sIdx || !sW) return false;
  const skeleton = mesh.skeleton;
  if (!skeleton || !skeleton.bones) return false;
  const isLegBone = skeleton.bones.map((b) => isLegBoneName(b.name));

  const isLegVertex = (vi) => {
    let bi = 0;
    let bw = -1;
    for (let j = 0; j < 4; j++) {
      const w = sW.getComponent(vi, j);
      if (w > bw) { bw = w; bi = sIdx.getComponent(vi, j); }
    }
    return !!isLegBone[bi];
  };

  const index = geo.index;
  const triCount = index ? index.count / 3 : pos.count / 3;
  const jersey = [];
  const pants = [];
  for (let t = 0; t < triCount; t++) {
    let legVotes = 0;
    for (let k = 0; k < 3; k++) {
      const vi = index ? index.getX(t * 3 + k) : t * 3 + k;
      if (isLegVertex(vi)) legVotes++;
    }
    const bucket = legVotes >= 2 ? pants : jersey;
    for (let k = 0; k < 3; k++) bucket.push(index ? index.getX(t * 3 + k) : t * 3 + k);
  }
  if (pants.length === 0 || jersey.length === 0) return false;
  const ArrayType = pos.count > 65535 ? Uint32Array : Uint16Array;
  // setIndex MUST get a BufferAttribute — a bare TypedArray is stored
  // raw as geo.index and the renderer then sees no .count / .array.
  geo.setIndex(new THREE.BufferAttribute(new (index ? index.array.constructor : ArrayType)([...jersey, ...pants]), 1));
  geo.clearGroups();
  geo.addGroup(0, jersey.length, JERSEY_MATERIAL_INDEX);
  geo.addGroup(jersey.length, pants.length, PANTS_MATERIAL_INDEX);
  // Both groups start from the same base material; loadSportPlayer clones
  // them per player, so the two stay independent from then on.
  const base = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  mesh.material = [base, base];
  return true;
}

// Per-player team materials: [jersey, pants], cloned from the base so each
// player tints independently. Pure helpers, unit-tested.
export function makeTeamMaterials(baseMaterial) {
  return [baseMaterial.clone(), baseMaterial.clone()];
}

export function applyTeamColor(materials, hex) {
  for (const m of materials) {
    if (m && m.color) m.color.set(hex);
  }
}

export function applyTeamEmissive(materials, hex, intensity) {
  for (const m of materials) {
    if (m && m.emissive) {
      m.emissive.set(hex);
      m.emissiveIntensity = intensity;
    }
  }
}

async function loadGlb(url) {
  if (!glbCache.has(url)) {
    glbCache.set(url, loader.loadAsync(url).then((gltf) => {
      // Round 4: split every skinned mesh into jersey + pants once, here,
      // on the cached source — all clones inherit the split geometry.
      gltf.scene.traverse((o) => {
        if (o.isSkinnedMesh) splitSkinnedMeshMaterials(o);
      });
      return gltf;
    }));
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
  // Clone it per player so teams can tint independently. Round 4: the mesh
  // carries [jersey, pants] after the split — clone each element, so the
  // pants stay their own material and follow the team colour too.
  const teamMats = [];
  group.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material = obj.material.map((m) => m.clone());
        teamMats.push(...obj.material);
      } else {
        obj.material = obj.material.clone();
        teamMats.push(obj.material);
      }
      obj.castShadow = true;
    }
  });

  group.userData.setTeamColor = (hex) => {
    applyTeamColor(teamMats, hex);
  };

  // Round 4: glow both materials (jersey + pants) in the team colour.
  // The page used to traverse and set emissive on every mesh material —
  // that silently skips a material ARRAY, so the loader owns the emissive
  // now. Exposed for the page's applyJerseyToGroup.
  group.userData.setTeamEmissive = (hex, intensity) => {
    applyTeamEmissive(teamMats, hex, intensity);
  };

  // Debug/probe handle: the two team materials, [jersey, pants].
  group.userData.teamMaterials = teamMats;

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
