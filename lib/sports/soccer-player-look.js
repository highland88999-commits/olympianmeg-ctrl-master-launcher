// lib/sports/soccer-player-look.js — procedural soccer-player look:
// fallback body + goalie kit.
//
// CGI, no model files. The Tripo GLB players (lib/sports/player-models.js)
// are single skinned meshes, so the procedural fallback (used when a GLB
// fails to load) gets the same treatment built in: kit torso, shorts,
// socks, head, and — for goalies — a distinct keeper kit. Same ~1.8 m
// height as the GLB players, so nothing about reach or pickup changes.
// Mirrors lib/sports/hockey-player-look.js (Soccer Round 2).
//
// Goalies wear a distinct kit (yellow) — in real soccer the keeper's
// colours must differ from both teams' outfield kits.

import * as THREE from 'three';

const SHORTS_COLOR = '#f8fafc'; // white shorts for outfield players
const SOCKS_COLOR = '#1e293b';
const SKIN_COLOR = '#d9a066';
const HAIR_COLOR = '#1f2937';
export const GOALIE_KIT_COLOR = '#facc15'; // keeper yellow

/**
 * Full procedural soccer player (GLB fallback): kit torso, shorts,
 * socks, head. Same ~1.8 m height as the GLB players.
 *
 * opts:
 *   fabric — a THREE texture for the kit (the seeded weave from
 *     jerseyMaps), so the flat solid reads as cloth under the lights.
 *   emissiveIntensity — 0..1: how much the kit glows in its own
 *     colour, so the team colour reads in the stadium light.
 *   number — shirt number, worn on the chest in white.
 */
export function makeProceduralSoccerPlayer(teamColor, isGoalie = false, opts = {}) {
  const g = new THREE.Group();
  const kitColor = isGoalie ? GOALIE_KIT_COLOR : teamColor;
  const kit = new THREE.MeshStandardMaterial({ color: kitColor, roughness: 0.5 });
  if (opts.fabric) kit.map = opts.fabric;
  if (opts.emissiveIntensity > 0) {
    kit.emissive = new THREE.Color(kitColor);
    kit.emissiveIntensity = opts.emissiveIntensity;
  }
  // The page re-points the kit (colour/fabric/glow) when the picked
  // design changes; the shorts, socks and head are NOT the kit.
  g.userData.jerseyMat = kit;
  const shortsMat = new THREE.MeshStandardMaterial({ color: SHORTS_COLOR, roughness: 0.6 });
  const socksMat = new THREE.MeshStandardMaterial({ color: SOCKS_COLOR, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_COLOR, roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: HAIR_COLOR, roughness: 0.7 });
  // Torso (kit) — proper body (Merlin, Dec 16): tapered elliptical
  // torso, shoulder bar, neck and hips, not a plain capsule/box.
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.33, 0.5, 6, 16),
    kit
  );
  torso.scale.set(1.1, 1, 0.68);
  torso.position.y = 1.08;
  torso.name = 'player-torso';
  g.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 10), kit);
  shoulders.scale.set(1.35, 0.55, 0.7);
  shoulders.position.y = 1.38;
  g.add(shoulders);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), skinMat);
  neck.position.y = 1.5;
  g.add(neck);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), shortsMat);
  hips.scale.set(1.15, 0.7, 0.75);
  hips.position.y = 0.72;
  g.add(hips);
  // Shirt number on the chest (white, on a small plane so it reads
  // at phone distance without a texture atlas). Browser only — node
  // tests run without a document and skip the number, not the player.
  if (Number.isFinite(opts.number) && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const x = c.getContext('2d');
    x.clearRect(0, 0, 128, 128);
    x.fillStyle = '#f8fafc';
    x.font = '800 84px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(opts.number), 64, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const num = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    num.position.set(0, 1.08, 0.36);
    g.add(num);
  }
  // Head + hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
  head.position.y = 1.68;
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.7;
  g.add(hair);
  // Arms (kit sleeves) on shoulder pivots, so the fallback can run too:
  // the pivot sits at the shoulder and the mesh hangs below it.
  const limbs = {};
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.44, 1.32, 0);
    pivot.rotation.z = sx * 0.18;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.3, 4, 10), kit);
    arm.position.set(0, -0.2, 0);
    pivot.add(arm);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 10), skinMat);
    forearm.position.set(0, -0.52, 0.02);
    pivot.add(forearm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skinMat);
    hand.position.set(0, -0.72, 0.03);
    pivot.add(hand);
    g.add(pivot);
    limbs[sx < 0 ? 'lArm' : 'rArm'] = pivot;
  }
  // Shorts
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.34, 10), shortsMat);
  shorts.position.y = 0.62;
  g.add(shorts);
  // Legs + socks + boots on hip pivots (same reason as the arms).
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.17, 0.55, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.24, 4, 10), skinMat);
    thigh.position.set(0, -0.16, 0);
    pivot.add(thigh);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 4, 10), socksMat);
    shin.position.set(0, -0.42, 0);
    pivot.add(shin);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), socksMat);
    boot.position.set(0, -0.50, 0.04);
    pivot.add(boot);
    g.add(pivot);
    limbs[sx < 0 ? 'lLeg' : 'rLeg'] = pivot;
  }
  g.userData.limbs = limbs;
  return g;
}

/**
 * Animate the procedural fallback from a pose computed by
 * lib/sports/soccer-animation.js (the same {bones, hipsDrop} shape as the
 * GLB path). The fallback's limbs hang down (-y) in group space, so a
 * forward/back swing is a rotation.x (NEGATIVE = foot/hand forward — the
 * same sign as the GLB hip/arm swing), and a raise is a rotation.z off the
 * rest out-angle. Returns the hips-bob in metres (the page adds it to the
 * group's y — the GLB path drops the Hips bone instead).
 * Node-testable: operates on plain {rotation} objects.
 */
export function applyProceduralSoccerPose(group, pose) {
  const limbs = group && group.userData ? group.userData.limbs : null;
  if (!limbs || !pose || !pose.bones) return 0;
  const b = pose.bones;
  const get = (name, i) => (b[name] && Number.isFinite(b[name][i]) ? b[name][i] : 0);
  if (limbs.lLeg) limbs.lLeg.rotation.x = get('LeftUpLeg', 2);
  if (limbs.rLeg) limbs.rLeg.rotation.x = get('RightUpLeg', 2);
  if (limbs.lArm) {
    limbs.lArm.rotation.x = get('LeftArm', 2);
    limbs.lArm.rotation.z = -0.18 - get('LeftArm', 0);
  }
  if (limbs.rArm) {
    limbs.rArm.rotation.x = get('RightArm', 2);
    limbs.rArm.rotation.z = 0.18 + get('RightArm', 0);
  }
  // Torso lean (group space: rotation.x POSITIVE = top forward).
  group.rotation.x = -get('Spine', 2) * 0.7;
  return Number.isFinite(pose.hipsDrop) ? pose.hipsDrop : 0;
}
