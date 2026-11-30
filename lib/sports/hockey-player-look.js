// lib/sports/hockey-player-look.js — procedural hockey-player look: skates + fallback body.
//
// CGI, no model files. The Tripo GLB players (lib/sports/player-models.js)
// are a single skinned mesh with NO skate meshes, so skates are attached at
// runtime to the foot bones — exact positions, and it works for both the
// field player's stance and the goalie's wider, crouched stance. The
// procedural fallback (used when the GLB fails to load) gets the same
// treatment built in: jersey torso, white helmet, legs, skates, goalie pads.

import * as THREE from 'three';

const SKATE_BOOT_COLOR = '#1f2937'; // dark boot
const SKATE_BLADE_COLOR = '#cbd5e1'; // steel blade
const PANTS_COLOR = '#1e293b';
const HELMET_COLOR = '#f8fafc';
// Hockey Round 4 (Merlin, Nov 29): GLB players wear BLACK helmets — CGI,
// same family as the fallback's white helmet, but black, both teams.
// #111111, not pure black: it catches a highlight so the helmet reads as
// a shape, not a hole.
const BLACK_HELMET_COLOR = '#111111';

// Measured stances (GLB scene space, from the real files): field player feet
// at x ±0.11, ankle y 0.09; goalie feet at x ±0.19, ankle y 0.07. Used only
// when a model has no foot bones at all — the runtime bone read is the truth.
const FALLBACK_FOOT_X = 0.2;
const FALLBACK_ANKLE_HEIGHT = 0.16;

// Hockey Round 4 — helmet geometry (RENDERED metres, i.e. group-local units
// on the outer player group, which is unscaled; the model inside is x1.8).
// Measured from the real GLBs (glb_measure4): field head centre ~y 1.60,
// radius ~0.15; goalie head centre ~y 1.31, radius ~0.16. A 0.207 dome
// centred 0.09 above the head bone covers the whole head with a small
// shell overhang on both files; the front lip reads as a helmet brim.
export const BLACK_HELMET_RADIUS = 0.207;
export const BLACK_HELMET_FLATTEN = 0.88;
export const BLACK_HELMET_RAISE = 0.09;

/**
 * Find a bone by its Mixamo base name, whatever spelling the loader gave
 * it. three.js sanitizes ':' out of node names on load, so the file's
 * 'mixamorig:LeftFoot' arrives as 'mixamorigLeftFoot' — the old code only
 * tried the colon form and NEVER matched, so skates silently took the
 * fallback stance. Try colon, colon-less, then bare.
 */
export function findBone(model, baseName) {
  let found = null;
  model.traverse((o) => {
    if (found) return;
    if (o.name === `mixamorig:${baseName}` || o.name === `mixamorig${baseName}` || o.name === baseName) found = o;
  });
  return found;
}

/**
 * A single ice skate: boot + steel blade. Origin at the ankle; the blade
 * bottom sits at local y = -ankleHeight (the ice), the boot wraps the foot.
 * The blade runs along local +z — the model's forward (toe direction).
 */
export function makeSkate(ankleHeight = FALLBACK_ANKLE_HEIGHT) {
  const g = new THREE.Group();
  const bootMat = new THREE.MeshStandardMaterial({ color: SKATE_BOOT_COLOR, roughness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: SKATE_BLADE_COLOR, roughness: 0.25, metalness: 0.8 });
  const ah = Math.max(0.08, ankleHeight);
  // Boot: from just below the ankle down to the blade holder.
  const bootH = Math.max(0.05, ah - 0.05);
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, bootH, 0.30), bootMat);
  boot.position.set(0, -ah + bootH / 2 + 0.03, 0.02);
  // Steel blade: thin, at ice level.
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.32), bladeMat);
  blade.position.set(0, -ah + 0.025, 0.02);
  g.add(boot, blade);
  return g;
}

/**
 * Attach skates to a loaded GLB player model. `model` must already be added
 * to `group` (the player group, sitting on the ice at y=0) — foot-bone world
 * positions are read at runtime, so the placement is exact whatever the
 * model's bind pose. Returns the skate groups added (2 normally, 0 only if
 * the model has no foot bones AND the fallback stance could not be used).
 */
export function attachSkatesToModel(model, group) {
  group.updateWorldMatrix(true, true);
  const skates = [];
  const bones = [];
  for (const boneName of ['LeftFoot', 'RightFoot']) {
    const bone = findBone(model, boneName);
    if (bone) bones.push(bone);
  }
  if (bones.length === 0) {
    // No foot bones (unexpected rig): fall back to the measured stance.
    for (const sx of [-1, 1]) {
      const skate = makeSkate(FALLBACK_ANKLE_HEIGHT);
      skate.position.set(sx * FALLBACK_FOOT_X, FALLBACK_ANKLE_HEIGHT, 0);
      group.add(skate);
      skates.push(skate);
    }
    return skates;
  }
  for (const bone of bones) {
    const wp = new THREE.Vector3();
    bone.getWorldPosition(wp);
    const lp = group.worldToLocal(wp.clone());
    const skate = makeSkate(lp.y);
    skate.position.set(lp.x, lp.y, lp.z);
    group.add(skate);
    skates.push(skate);
  }
  return skates;
}

/**
 * A black CGI helmet: flattened dome + small front lip. Pure numbers live
 * in BLACK_HELMET_* above so tests can pin them without a renderer.
 */
export function makeBlackHelmet() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BLACK_HELMET_COLOR, roughness: 0.35, metalness: 0.1 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(BLACK_HELMET_RADIUS, 16, 12), mat);
  dome.scale.y = BLACK_HELMET_FLATTEN;
  dome.castShadow = true;
  g.add(dome);
  // Front lip — the model faces local +z (toes point +z), so the lip sits
  // forward of the dome centre.
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.025, 0.12), mat);
  lip.position.set(0, -0.02, BLACK_HELMET_RADIUS * 0.62);
  lip.castShadow = true;
  g.add(lip);
  g.userData.helmetColor = BLACK_HELMET_COLOR;
  return g;
}

/**
 * Attach a black CGI helmet to a loaded GLB player model. The head-bone
 * world position is read at runtime (so the crouched goalie, whose head
 * sits lower and forward, gets its helmet in the right place too) and the
 * helmet is added to the player group at that point, raised to the measured
 * head centre. The pose is static (no animation clips), so the runtime
 * measurement IS the head position at every camera angle and through the
 * goal cinematic. Returns the helmet group, or null if no head bone exists.
 * GLB path only — the procedural fallback keeps its own white helmet.
 */
export function attachHelmetToModel(model, group) {
  group.updateWorldMatrix(true, true);
  const head = findBone(model, 'Head');
  if (!head) return null;
  const wp = new THREE.Vector3();
  head.getWorldPosition(wp);
  const lp = group.worldToLocal(wp.clone());
  const helmet = makeBlackHelmet();
  helmet.position.set(lp.x, lp.y + BLACK_HELMET_RAISE, lp.z);
  group.add(helmet);
  return helmet;
}

/**
 * Full procedural hockey player (GLB fallback): jersey torso, white helmet,
 * dark legs, skates, and — for goalies — wider leg pads. Same ~1.8 m height
 * as the GLB players, so nothing about reach or pickup changes.
 *
 * opts (Hockey Round 2, order 2 — bodies must read at phone distance):
 *   fabric — a THREE texture for the jersey (the seeded weave from
 *     jerseyMaps), so the flat solid reads as cloth under the lights.
 *   emissiveIntensity — 0..1: how much the jersey glows in its own
 *     colour, so the team colour reads in the arena light.
 */
export function makeProceduralHockeyPlayer(teamColor, isGoalie = false, opts = {}) {
  const g = new THREE.Group();
  const jersey = new THREE.MeshStandardMaterial({ color: teamColor, roughness: 0.5 });
  if (opts.fabric) jersey.map = opts.fabric;
  if (opts.emissiveIntensity > 0) {
    jersey.emissive = new THREE.Color(teamColor);
    jersey.emissiveIntensity = opts.emissiveIntensity;
  }
  // The page re-points the jersey (colour/fabric/glow) when the picked
  // design changes; the helmet + pants are NOT the jersey and stay dark.
  g.userData.jerseyMat = jersey;
  const dark = new THREE.MeshStandardMaterial({ color: PANTS_COLOR, roughness: 0.4 });
  const white = new THREE.MeshStandardMaterial({ color: HELMET_COLOR, roughness: 0.3 });
  // Torso (jersey)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(isGoalie ? 0.5 : 0.35, isGoalie ? 0.9 : 0.7, 4, 10),
    jersey
  );
  torso.position.y = isGoalie ? 1.0 : 0.9;
  g.add(torso);
  // Helmet (white — reads as a hockey player at distance)
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), white);
  helmet.position.y = isGoalie ? 1.85 : 1.65;
  g.add(helmet);
  // Legs + skates
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 8), dark);
    leg.position.set(sx * 0.18, 0.42, 0);
    g.add(leg);
    const skate = makeSkate(FALLBACK_ANKLE_HEIGHT);
    skate.position.set(sx * 0.18, FALLBACK_ANKLE_HEIGHT, 0);
    g.add(skate);
  }
  // Goalie leg pads (wider, team color, outside the legs)
  if (isGoalie) {
    for (const sx of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.3), jersey);
      pad.position.set(sx * 0.28, 0.45, 0.02);
      g.add(pad);
    }
  }
  return g;
}
