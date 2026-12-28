// tests/weapon-grip.test.mjs — the held-weapon grip attach
// (Merlin, Dec 28 2026, phone footage: Thanos in the Skyscraper,
// saber/gun floating beside his hand). Three measured causes:
//   1. the drawn weapon sat at a FIXED avatar-local offset while
//      the model's arm hangs/counter-rotates/breathes away from it;
//   2. the relaxed stance dropped the weapon arm to the hip even
//      with a weapon drawn (weaponHeld only pinned walk swing);
//   3. the pose driver pinned the LOADOUT's weapon hand (Thanos:
//      left gauntlet) while the primary is held in the main
//      (right) hand — the wrong arm was posed for the weapon.
// Run: node tests/weapon-grip.test.mjs (from the repo root)
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {
  attachWeaponToHand, findArmBones, HAND_BONE_NAMES,
} from '../lib/combat/weapon-grip.js';
import {
  createPoseDriver, HUMANOID_BONE_MAP, movementProfile,
} from '../lib/kombat/pose-driver.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n += 1; };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: got ${a}, want ${b} ± ${tol}`);

// ---- bone attach: grip lands on the fist, wherever the hand is ----
function rig({ handName = 'R_Hand', foreName = 'R_Forearm' } = {}) {
  // avatar (heading) -> gait group -> model host -> bones;
  // weapon is a gait-group child, exactly as in NexusEngine.
  const avatar = new THREE.Group();
  avatar.position.set(10, 2, -5);
  avatar.rotation.y = 0.7;
  const gait = new THREE.Group();
  gait.position.y = 0.03;
  avatar.add(gait);
  const host = new THREE.Group();
  host.rotation.y = Math.PI; // modelYawOffset in the host
  gait.add(host);
  const fore = new THREE.Object3D();
  fore.name = foreName;
  fore.position.set(-0.45, 1.25, 0.1);
  const hand = new THREE.Object3D();
  hand.name = handName;
  hand.position.set(-0.48, 0.98, -0.18); // host space (yaw pi flips x/z)
  host.add(fore, hand);
  const weapon = new THREE.Group();
  weapon.position.set(0.48, 1.05, -0.35); // the old fixed offset
  gait.add(weapon);
  avatar.updateMatrixWorld(true);
  return { avatar, gait, host, fore, hand, weapon };
}
{
  const { gait, host, fore, hand, weapon } = rig();
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host, side: 'R' }),
    'attach lands on a Tripo hand bone');
  // Weapon world pos == fist centre: wrist + palm reach along
  // elbow->wrist, NOT the old fixed offset.
  const wp = weapon.getWorldPosition(new THREE.Vector3());
  const hp = hand.getWorldPosition(new THREE.Vector3());
  const ep = fore.getWorldPosition(new THREE.Vector3());
  const foreLen = hp.distanceTo(ep);
  const fist = hp.clone().add(hp.clone().sub(ep).normalize()
    .multiplyScalar(Math.min(0.12, foreLen * 0.28)));
  near(wp.distanceTo(fist), 0, 1e-6, 'grip origin is the fist centre');
  ok(wp.distanceTo(hp) > 0.02, 'grip is past the wrist bone, in the fist');
  // Move the hand (arm swing / chest counter-rotation): the grip
  // follows the bone, it does not stay at the fixed point.
  hand.position.set(-0.3, 1.4, -0.5);
  fore.position.set(-0.42, 1.3, -0.05);
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host, side: 'R' }),
    're-attach after the arm moves');
  const wp2 = weapon.getWorldPosition(new THREE.Vector3());
  const hp2 = hand.getWorldPosition(new THREE.Vector3());
  ok(wp2.distanceTo(hp2) < 0.13, 'grip followed the moved hand');
  ok(wp2.distanceTo(wp) > 0.2, 'grip actually moved with the arm');
}
{
  // Mixamo dialect names resolve too.
  const { gait, host, weapon } = rig({
    handName: 'mixamorigRightHand', foreName: 'mixamorigRightForeArm',
  });
  ok(findArmBones(host, 'R')?.hand.name === 'mixamorigRightHand', 'mixamo hand found');
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host }), 'mixamo attach lands');
}
{
  // No hand bone (creature chain / billboard / capsule): honest
  // false, weapon untouched — the host fallback stands.
  const { gait, host, weapon } = rig({ handName: 'bone_12', foreName: 'bone_11' });
  const before = weapon.position.clone();
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host }) === false,
    'no hand bone -> false');
  ok(weapon.position.equals(before), 'weapon untouched without a hand bone');
  ok(attachWeaponToHand({}) === false, 'empty call -> false');
  ok(HAND_BONE_NAMES.R.includes('R_Hand') && HAND_BONE_NAMES.L.includes('L_Hand'),
    'both hands named');
}
{
  // Character swap: the cached bone leaves the host with the old
  // model; the next attach must find the NEW model's hand, never
  // park the weapon on the detached skeleton.
  const { gait, host, hand, weapon } = rig();
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host }), 'first model attach');
  host.remove(hand);
  const hand2 = new THREE.Object3D();
  hand2.name = 'R_Hand';
  hand2.position.set(-0.2, 0.6, 0.3);
  host.add(hand2);
  ok(attachWeaponToHand({ weapon, parent: gait, modelRoot: host }), 'swap re-attach');
  const wp = weapon.getWorldPosition(new THREE.Vector3());
  ok(wp.distanceTo(hand2.getWorldPosition(new THREE.Vector3())) < 0.13,
    'grip on the new model hand after swap');
}

// ---- pose driver: carry pose + main-hand override ----
function fakeBones() {
  const m = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    m.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  }
  return m;
}
const rot = (bones, role, axis) => bones.get(HUMANOID_BONE_MAP[role]).rotation[axis];
const profile = movementProfile({ characterId: 'q036-thanos' });
{
  // Drawn primary, relaxed stance: weapon arm CARRIES (forward,
  // elbow folded), free arm hangs. Without weaponCarry the old
  // hang stands (hosts that render no weapon are untouched).
  const bones = fakeBones();
  const d = createPoseDriver({
    kind: 'humanoid', bones, stance: 'relaxed', profile, weaponSide: 'L',
  });
  d.apply('idle', 0.05, 1, { weaponHeld: true, weaponCarry: true, weaponSide: 'R', weaponClass: 'saber' });
  ok(rot(bones, 'upperArmR', 'x') > 0.4,
    `carry: main arm forward (x=${rot(bones, 'upperArmR', 'x').toFixed(2)})`);
  ok(rot(bones, 'foreArmR', 'x') > 0.8,
    `carry: main elbow folded (x=${rot(bones, 'foreArmR', 'x').toFixed(2)})`);
  ok(Math.abs(rot(bones, 'upperArmL', 'x')) < 0.2,
    'carry: free (left) arm still hangs, gauntlet side not posed for the weapon');
  d.apply('idle', 0.05, 1, { weaponHeld: true });
  ok(rot(bones, 'upperArmL', 'x') > 0.4 || Math.abs(rot(bones, 'upperArmR', 'x')) < 0.2,
    'no weaponCarry opt-in: legacy hang/loadout-side behaviour stands');
  d.apply('idle', 0.05, 1, {});
  ok(Math.abs(rot(bones, 'upperArmR', 'x')) < 0.2
    && Math.abs(rot(bones, 'upperArmL', 'x')) < 0.2,
  'unarmed idle: both arms hang');
}
{
  // Firearm carry: further forward, straighter elbow than melee
  // (aimed gun, recoil only — Dec 26 law).
  const melee = fakeBones();
  createPoseDriver({ kind: 'humanoid', bones: melee, stance: 'relaxed', profile })
    .apply('idle', 0.05, 1, { weaponHeld: true, weaponCarry: true, weaponClass: 'blade' });
  const gun = fakeBones();
  createPoseDriver({ kind: 'humanoid', bones: gun, stance: 'relaxed', profile })
    .apply('idle', 0.05, 1, { weaponHeld: true, weaponCarry: true, weaponClass: 'firearm' });
  ok(rot(gun, 'upperArmR', 'x') > rot(melee, 'upperArmR', 'x'),
    'firearm arm reaches further forward than melee carry');
  ok(rot(gun, 'foreArmR', 'x') < rot(melee, 'foreArmR', 'x'),
    'firearm elbow straighter than melee guard fold');
}
{
  // Walk with a carried weapon: weapon arm stays in carry (no
  // counter-swing), free arm swings.
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile });
  let wLo = Infinity, wHi = -Infinity, oLo = Infinity, oHi = -Infinity;
  for (let i = 0; i < 60; i++) {
    d.apply('walk', 0.05, i * 0.05, {
      moveDir: 1, speed: 4.2, weaponHeld: true, weaponCarry: true, weaponSide: 'R', weaponClass: 'saber',
    });
    wLo = Math.min(wLo, rot(bones, 'upperArmR', 'x'));
    wHi = Math.max(wHi, rot(bones, 'upperArmR', 'x'));
    oLo = Math.min(oLo, rot(bones, 'upperArmL', 'x'));
    oHi = Math.max(oHi, rot(bones, 'upperArmL', 'x'));
  }
  ok(wHi - wLo < 0.05, `walk carry arm steady (range ${(wHi - wLo).toFixed(3)})`);
  ok(oHi - oLo > 0.2, `walk free arm swings (range ${(oHi - oLo).toFixed(3)})`);
  ok(wLo > 0.4, 'walk carry stays forward, never drops to the hip');
}

// ---- wiring: Skyscraper attaches after posing, main hand ----
{
  const src = readFileSync('app/skyscraper/components/NexusEngine.jsx', 'utf8');
  ok(src.includes("from '@/lib/combat/weapon-grip'"), 'NexusEngine imports the grip attach');
  ok(src.includes('attachWeaponToHand({'), 'NexusEngine attaches the drawn weapon');
  ok(src.includes('weaponCarry: true'), 'NexusEngine opts into the carry pose');
  ok(src.includes("weaponSide: 'R'"), 'primary posed in the main (right) hand');
  const poseAt = src.indexOf('weaponCarry: true');
  const attachAt = src.indexOf('attachWeaponToHand({');
  ok(attachAt > poseAt, 'attach runs after the pose update, not before');
  ok(src.includes('offhandWeaponRef.current.visible = false'),
    'one-weapon law: free hand still holds nothing');
}

console.log(`weapon-grip ${n} checks pass`);
