// Weapon handling + movement conviction (Merlin Dec 28 2026:
// "fix character weapons handling and make them move with more
// conviction"). Pure-law + fake-bone proof; phone is the verdict.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  strideLaw, accelLean, turnBank, strikeEnvelope, carryLaw,
  armFidgetScale, isProjectileWeaponClass,
} from '../lib/combat/conviction.js';
import { dualWieldPose } from '../lib/combat/dual-wield.js';
import { gaitPose } from '../lib/skyscraper/gait.js';
import { createPoseDriver, HUMANOID_BONE_MAP, movementProfile } from '../lib/kombat/pose-driver.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n += 1; };

// Stride: distance-true, reference walk unchanged, stop settles.
const creep = strideLaw({ speed: 1.2 });
const walk = strideLaw({ speed: 4.2 });
const sprint = strideLaw({ speed: 13 });
ok(Math.abs(walk.ampScale - 1.06) < 0.01 && walk.phaseRate > 9, 'reference walk near personality gait');
ok(creep.phaseRate < walk.phaseRate && walk.phaseRate < sprint.phaseRate, 'cadence grows with speed');
ok(creep.amp < walk.amp && walk.amp < sprint.amp && sprint.amp <= 0.95, 'stride lengthens, capped');
ok(strideLaw({ speed: 0 }).phaseRate === 0, 'stopped: no cycling in place');
ok(strideLaw({}).phaseRate === walk.phaseRate, 'no speed reported = reference walk');
ok(sprint.lean > walk.lean && walk.lean >= 0 && sprint.armSwingScale > 1.5, 'sprint leans + pumps');
ok(accelLean(10).pitch > 0.08 && accelLean(-10).pitch < -0.08 && accelLean(-10).dip > 0, 'launch leans in, brake sits back');
ok(turnBank(2) > 0.08 && turnBank(-2) < -0.08 && Math.abs(turnBank(99)) <= 0.17, 'bank into turn, clamped');

// Strike commitment: gather, overshoot, hold, recover.
ok(strikeEnvelope(0) === 0 && strikeEnvelope(0.28) === -0.5, 'gather loads to -0.5');
ok(strikeEnvelope(0.14) > -0.2, 'gather eases in (slow start)');
ok(strikeEnvelope(0.5) === 1.08 && strikeEnvelope(0.62) === 1, 'overshoot then hold extension');
ok(strikeEnvelope(1) === 0 && strikeEnvelope(0.8) > 0.3, 'smooth recover, not a snap');
let peakAt = 0; for (let p = 0; p <= 1; p += 0.01) if (strikeEnvelope(p) > strikeEnvelope(peakAt)) peakAt = p;
ok(peakAt >= 0.45 && peakAt <= 0.55, 'peak stays in the old strike window');

// Carry: projectile tracks aim, melee ready, never droops.
const aimUp = carryLaw({ weaponClass: 'firearm', lookPitch: 0.6 });
const aimLevel = carryLaw({ weaponClass: 'firearm', lookPitch: 0 });
const aimDown = carryLaw({ weaponClass: 'firearm', lookPitch: -0.6 });
ok(aimUp.upperArmX > aimLevel.upperArmX && aimLevel.upperArmX > aimDown.upperArmX, 'gun arm tracks aim pitch');
ok(aimUp.weaponPitch > 0.5 && aimDown.weaponPitch < -0.5, 'barrel pitch follows look');
ok(aimUp.foreFlex < aimDown.foreFlex, 'elbow straightens aiming up');
const melee = carryLaw({ weaponClass: 'saber', lookPitch: 0 });
ok(melee.upperArmX > 0.6 && melee.foreFlex > 1.1 && !melee.tracksAim, 'melee ready guard, folded elbow');
ok(isProjectileWeaponClass('bow') && !isProjectileWeaponClass('saber'), 'projectile classes');
ok(armFidgetScale({ weaponHeld: true, isWeaponArm: true }) === 0
  && armFidgetScale({ weaponHeld: true, isWeaponArm: false }) === 1, 'weapon arm pinned, free arm alive');

// Fired gun recoils up, never takes the melee plunge.
const shot = dualWieldPose({ ageS: 0.08, weaponClass: 'firearm' });
const gunRest = dualWieldPose({ ageS: 99, weaponClass: 'firearm' });
ok(shot.form === 'recoil' && shot.main.rx > gunRest.main.rx && shot.main.rx < 0.3, 'gun kicks up a bit');
ok(dualWieldPose({ ageS: 0.17 }).main.rx < -1, 'melee arc unchanged without class');
ok(dualWieldPose({ guarding: true, weaponClass: 'firearm', lookPitch: 0.5 }).main.rx > 0.4, 'aimed guard raises barrel');
ok(dualWieldPose({ guarding: true }).main.rx < 0, 'melee guard unchanged');

// Gait layer: smooth cadence, phase continuity, ease-in.
const gWalk = gaitPose({ speedMps: 4, phase: 1 });
const gSprint = gaitPose({ speedMps: 12, phase: 1 });
ok(gSprint.cadence > gWalk.cadence && gSprint.lean > gWalk.lean, 'gait cadence/lean scale with speed');
ok(gaitPose({ speedMps: 0.4, phase: 1 }).lean < gWalk.lean * 0.5, 'start eases in, no snap');
ok(gaitPose({ speedMps: 6, phase: 2, accelMps2: 12 }).lean
  > gaitPose({ speedMps: 6, phase: 2 }).lean, 'launch accel leans in');
ok(gaitPose({ speedMps: 6, phase: 0, yawRate: 2 }).roll > 0.05, 'turn banks');

// Pose driver on fake bones: weapon arm pinned idle, tracks aim,
// stride follows real speed, strike drives pelvis.
function fakeBones() {
  const m = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    m.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  }
  return m;
}
const rot = (b, role, axis) => b.get(HUMANOID_BONE_MAP[role]).rotation[axis];
{
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile: movementProfile({}) });
  let lo = Infinity, hi = -Infinity, freeLo = Infinity, freeHi = -Infinity;
  for (let i = 0; i < 120; i++) {
    d.apply('idle', 0.05, i * 0.05, { weaponHeld: true, weaponCarry: true, weaponClass: 'firearm', weaponSide: 'R', lookPitch: 0 });
    lo = Math.min(lo, rot(bones, 'foreArmR', 'x')); hi = Math.max(hi, rot(bones, 'foreArmR', 'x'));
    freeLo = Math.min(freeLo, rot(bones, 'foreArmL', 'x')); freeHi = Math.max(freeHi, rot(bones, 'foreArmL', 'x'));
  }
  ok(hi - lo < 0.001, 'idle weapon elbow pinned (no fidget wander)');
  ok(freeHi - freeLo > 0.01, 'free elbow still alive');
  d.apply('idle', 0.05, 7, { weaponHeld: true, weaponCarry: true, weaponClass: 'firearm', weaponSide: 'R', lookPitch: 0.7 });
  const upArm = rot(bones, 'upperArmR', 'x');
  d.apply('idle', 0.05, 7.05, { weaponHeld: true, weaponCarry: true, weaponClass: 'firearm', weaponSide: 'R', lookPitch: -0.7 });
  ok(upArm - rot(bones, 'upperArmR', 'x') > 0.5, 'carry arm tracks aim pitch through driver');
}
{
  const splitAt = (speed) => {
    const bones = fakeBones();
    const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile: movementProfile({}) });
    let max = 0;
    for (let i = 0; i < 60; i++) {
      d.apply('walk', 0.033, i * 0.033, { moveDir: 1, speed });
      max = Math.max(max, Math.abs(rot(bones, 'thighL', 'x') - rot(bones, 'thighR', 'x')));
    }
    return max;
  };
  ok(splitAt(13) > splitAt(4.2) * 1.25 && splitAt(4.2) > splitAt(1.2), 'stride split follows real speed');
}
{
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'guard', profile: movementProfile({}) });
  d.apply('punch', 0.01, 0, { actionT: 0.17, actionDur: 0.34, weaponSide: 'R' });
  ok(Math.abs(rot(bones, 'pelvis', 'y')) > 0.1, 'strike drives pelvis (commitment)');
}

// Host wiring receipts.
const nexus = readFileSync('app/skyscraper/components/NexusEngine.jsx', 'utf8');
ok(!nexus.includes('speed: selfMoving ? 4.2'), 'NexusEngine passes real speed, not constant');
ok(nexus.includes('weaponClass: cv ? cv.weaponClass : null'), 'drawn weapon pose is class-aware');
const trav = readFileSync('lib/characters/travelling-embodiment.js', 'utf8');
ok(trav.includes('lookPitch: frame.lookPitch') && trav.includes('weaponHeld: !!frame.weaponHeld'),
  'travelling hosts forward look/weapon ctx');

console.log(`weapon-conviction ${n} checks pass`);
