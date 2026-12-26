// Arms clipping round (Merlin, Dec 26, 2026, phone footage:
// "Why do the arms go through the character like that? It's not
// just alien"). Root causes pinned here:
//  1. Roster bind poses differ (Tripo A-pose, Mixamo T-pose,
//     later Mixamo already-hanging, one mirrored) — one fixed
//     drop folded arms through ribs. measureArmBind reads each
//     arm; the driver drops only what is missing.
//  2. Mixamo right-arm adapter sign raised instead of lowering.
//  3. Creature drop accumulated down every segment (falloff 0.8)
//     and folded Xenomorph/T-Rex/Mind Flayer arms across the body.
//  4. Seated/drive inherited the guard elbow fold.
import { readFileSync } from 'fs';
import {
  createPoseDriver, measureArmBind, HUMANOID_BONE_MAP, MIXAMO_BONE_MAP,
  CREATURE_TABLES, RELAXED_ARM_DROP, MIXAMO_RELAXED_ARM_DROP,
} from '../lib/kombat/pose-driver.js';

let passed = 0, failed = 0;
const t = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };

function fakeBones(map, positions = {}) {
  const m = new Map();
  for (const [role, name] of Object.entries(map)) {
    const p = positions[role] || { x: 0, y: 0, z: 0 };
    const elements = new Array(16).fill(0);
    elements[12] = p.x; elements[13] = p.y; elements[14] = p.z;
    m.set(name, {
      rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 },
      matrixWorld: { elements }, updateWorldMatrix() {},
    });
  }
  return m;
}

// A-pose (Tripo): elbows already well below shoulders -> small drop.
const aPose = measureArmBind(fakeBones(HUMANOID_BONE_MAP, {
  chest: { x: 0, y: 0.75, z: 0 },
  upperArmL: { x: 0, y: 0.75, z: -0.2 }, foreArmL: { x: 0, y: 0.56, z: -0.31 }, handL: { x: 0, y: 0.46, z: -0.39 },
  upperArmR: { x: 0, y: 0.8, z: 0.14 }, foreArmR: { x: 0, y: 0.61, z: 0.25 }, handR: { x: 0, y: 0.51, z: 0.35 },
}));
t('A-pose bind measured', !!aPose && aPose.L.angle > 0.9);
t('A-pose needs only a gentle drop (old 1.25 folded through ribs)', aPose.L.drop < 0.5 && aPose.R.drop < 0.5);

// T-pose (early Mixamo): arms horizontal -> large drop.
const tPose = measureArmBind(fakeBones(MIXAMO_BONE_MAP, {
  chest: { x: 0, y: 0.73, z: 0 },
  upperArmL: { x: 0, y: 0.78, z: -0.1 }, foreArmL: { x: 0, y: 0.77, z: -0.23 }, handL: { x: 0, y: 0.77, z: -0.35 },
  upperArmR: { x: 0, y: 0.78, z: 0.09 }, foreArmR: { x: 0, y: 0.77, z: 0.22 }, handR: { x: 0, y: 0.77, z: 0.35 },
}));
t('T-pose needs a large drop', tPose.L.drop > 1.1 && tPose.R.drop > 1.1);

// Mirrored bind (q059): left arm on +Z flips raise sign.
const mirrored = measureArmBind(fakeBones(MIXAMO_BONE_MAP, {
  chest: { x: 0, y: 0.68, z: 0 },
  upperArmL: { x: 0, y: 0.7, z: 0.13 }, foreArmL: { x: 0, y: 0.58, z: 0.19 }, handL: { x: 0, y: 0.69, z: 0.17 },
  upperArmR: { x: 0, y: 0.71, z: -0.14 }, foreArmR: { x: 0, y: 0.53, z: -0.22 }, handR: { x: 0, y: 0.37, z: -0.26 },
}));
t('mirrored bind detected (left side +)', mirrored.L.side > 0 && mirrored.R.side < 0);

// Mixamo right arm lowers in relaxed stance (adapter sign).
{
  const bones = fakeBones(MIXAMO_BONE_MAP);
  const d = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed', armBind: tPose });
  d.apply('idle', 0.05, 0, {});
  const rX = bones.get(MIXAMO_BONE_MAP.upperArmR).rotation.x;
  const lX = bones.get(MIXAMO_BONE_MAP.upperArmL).rotation.x;
  t('mixamo both arms lower (real x negative both sides)', rX < -0.8 && lX < -0.8);
}

// Guard elbows less inward than the old fixed fold.
{
  const bones = fakeBones(HUMANOID_BONE_MAP);
  const d = createPoseDriver({ kind: 'humanoid', bones, armBind: aPose });
  d.apply('idle', 0.05, 0, {});
  const zR = bones.get(HUMANOID_BONE_MAP.upperArmR).rotation.z;
  const zL = bones.get(HUMANOID_BONE_MAP.upperArmL).rotation.z;
  t('guard drop is bind-aware gentle', Math.abs(zR) < 0.75 && Math.abs(zL) < 0.75);
}

// Seated starts from hanging arms, not guard fold: forearm flex
// stays seat-level, identical under both stances.
{
  const mk = (stance) => {
    const bones = fakeBones(HUMANOID_BONE_MAP);
    createPoseDriver({ kind: 'humanoid', bones, stance, armBind: aPose }).apply('seated', 0.05, 0, {});
    return bones.get(HUMANOID_BONE_MAP.foreArmR).rotation.x;
  };
  t('seated forearm not guard-folded', Math.abs(mk('guard') - 0.38) < 0.05 && mk('guard') === mk('relaxed'));
}

// Creature overrides + low distal falloff.
t('xenomorph gentle creature drop', CREATURE_TABLES['q011-xenomorph'].armDrop === -0.34);
t('t-rex gentle creature drop', CREATURE_TABLES['q021-t-rex'].armDrop === -0.42);
t('mind flayers gentle creature drop',
  CREATURE_TABLES['q050-mind-flayer'].armDrop === -0.28
  && CREATURE_TABLES['q051-mind-flayer-hybrid'].armDrop === -0.28);
const src = readFileSync('lib/kombat/pose-driver.js', 'utf8');
t('creature drop low distal falloff', src.includes("chainAdd(table.armL, 'raise', armDrop, 0.35)"));
t('fallback drops split by dialect', RELAXED_ARM_DROP < 0.8 && MIXAMO_RELAXED_ARM_DROP > 1.0);
t('glb-fighter measures bind before yaw/scale',
  readFileSync('lib/kombat/glb-fighter.js', 'utf8').includes('measureArmBind(bones)'));

console.log(`arms-clipping-round: PASS ${passed}${failed ? ` FAIL ${failed}` : ''}`);
if (failed) process.exit(1);
