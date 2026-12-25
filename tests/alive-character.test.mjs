// Alive layer (Merlin Dec 25 2026 phone footage: characters acted
// dead/stiff). A still character must visibly breathe/shift idle,
// and walking must counter-rotate pelvis/shoulders with arm swing
// and bob — measured on fake bones through the real driver.
import { readFileSync } from 'fs';
import { createPoseDriver, HUMANOID_BONE_MAP, movementProfile } from '../lib/kombat/pose-driver.js';

let passed = 0, failed = 0;
const t = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };
function fakeBones() {
  const m = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    m.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  }
  return m;
}
const rot = (bones, role, axis) => bones.get(HUMANOID_BONE_MAP[role]).rotation[axis];
function rangeOver(driver, bones, pose, seconds, ctx, role, axis) {
  let lo = Infinity, hi = -Infinity;
  const steps = Math.round(seconds / 0.05);
  for (let i = 0; i <= steps; i++) {
    driver.apply(pose, 0.05, i * 0.05, ctx);
    const v = rot(bones, role, axis);
    lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  return hi - lo;
}

// Stillest profile in the register spirit: Pinhead-like.
const stillProfile = {
  ...movementProfile({ characterId: 'q003-michael-myers' }),
  still: 0.95, idleGesture: 0, bobAmp: 0.003, sway: 0.005,
  headScan: 0.05, headTilt: 0.08, armSwing: 0.07,
};
{
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile: stillProfile });
  t('still idle chest breathes visibly', rangeOver(d, bones, 'idle', 6, {}, 'chest', 'z') > 0.012);
  t('still idle weight shifts (pelvis roll)', rangeOver(d, bones, 'idle', 8, {}, 'pelvis', 'x') > 0.02);
  t('still idle head scans', rangeOver(d, bones, 'idle', 6, {}, 'head', 'y') > 0.03);
  t('still idle arms drift, not locked', rangeOver(d, bones, 'idle', 6, {}, 'upperArmL', 'x') > 0.02);
  t('still idle elbows move', rangeOver(d, bones, 'idle', 6, {}, 'foreArmR', 'x') > 0.015);
}
{
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile: stillProfile });
  let pelvisYaw = 0, chestYaw = 0, armSwing = 0, counter = 0, lifts = [];
  for (let i = 0; i < 80; i++) {
    const out = d.apply('walk', 0.05, i * 0.05, { moveDir: 1, speed: 4 });
    pelvisYaw = Math.max(pelvisYaw, Math.abs(rot(bones, 'pelvis', 'y')));
    chestYaw = Math.max(chestYaw, Math.abs(rot(bones, 'chest', 'y')));
    armSwing = Math.max(armSwing, Math.abs(rot(bones, 'upperArmL', 'x') - 0.06));
    if (Math.sign(rot(bones, 'pelvis', 'y')) !== Math.sign(rot(bones, 'chest', 'y'))
      && Math.abs(rot(bones, 'pelvis', 'y')) > 0.03) counter++;
    lifts.push(out.lift);
  }
  t('walk pelvis rotates', pelvisYaw > 0.07);
  t('walk shoulders counter-rotate', chestYaw > 0.09 && counter > 10);
  t('walk arm swing has a floor even for still ones', armSwing > 0.12);
  t('walk bob is visible', Math.max(...lifts) - Math.min(...lifts) > 0.02);
  t('walk lift never negative', Math.min(...lifts) >= 0);
}
{
  // Blend: first walk frame is partial, gait builds; stopping eases.
  const bones = fakeBones();
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', profile: stillProfile });
  for (let i = 0; i < 20; i++) d.apply('idle', 0.05, i * 0.05, {});
  d.apply('walk', 0.05, 1, { moveDir: 1, speed: 4 });
  const firstSplit = Math.abs(rot(bones, 'thighL', 'x') - rot(bones, 'thighR', 'x'));
  let laterSplit = 0;
  for (let i = 0; i < 40; i++) {
    d.apply('walk', 0.05, 1 + i * 0.05, { moveDir: 1, speed: 4 });
    laterSplit = Math.max(laterSplit, Math.abs(rot(bones, 'thighL', 'x') - rot(bones, 'thighR', 'x')));
  }
  t('walk eases in (first frame partial, full gait later)', firstSplit < laterSplit * 0.75 && laterSplit > 0.5);
}
t('travelling embodiment passes real speed to the driver',
  readFileSync('lib/characters/travelling-embodiment.js', 'utf8').includes('speed: Number.isFinite(frame.speed)'));
console.log(`alive-character: PASS ${passed}${failed ? ` FAIL ${failed}` : ''}`);
if (failed) process.exit(1);
