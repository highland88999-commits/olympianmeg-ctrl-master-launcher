// tests/character-personality-motion.test.mjs
// Personality + motion register (Merlin Dec 23 2026: YouTube
// "<character> fight scenes" research — personality and motion
// from the clips is how our characters move and behave).
// Run: node tests/character-personality-motion.test.mjs
import { CHARACTERS } from '../lib/characters/roster.js';
import {
  PERSONALITY_MOTION, personalityMotionFor,
} from '../lib/characters/personality-motion.js';
import { getLoadout } from '../lib/kombat/loadouts.js';
import {
  movementProfile, createPoseDriver, HUMANOID_BONE_MAP,
} from '../lib/kombat/pose-driver.js';
import { temperamentFor } from '../lib/kombat/temperament.js';
import {
  signatureMoveFor, martialMoveForStreak, builtinWeaponFor,
} from '../lib/combat/martial-arts.js';
import { getEmbodiment } from '../lib/characters/embodiment.js';

let passed = 0; let failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}
const inRange = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;

// --- register covers the roster exactly -------------------------
const keys = Object.keys(PERSONALITY_MOTION);
t('register has 59 entries', keys.length === 59);
t('roster has 59 characters', CHARACTERS.length === 59);
for (const c of CHARACTERS) {
  t(`${c.id}: in register`, !!PERSONALITY_MOTION[c.id]);
}
for (const k of keys) {
  t(`${k}: is a roster character`, CHARACTERS.some((c) => c.id === k));
}

// --- every entry is complete and sourced ------------------------
for (const c of CHARACTERS) {
  const e = PERSONALITY_MOTION[c.id];
  for (const f of ['personality', 'idle', 'locomotion', 'fight',
    'signature', 'hit', 'win', 'never']) {
    t(`${c.id}: ${f} written`, typeof e[f] === 'string' && e[f].length > 8);
  }
  t(`${c.id}: youtube source recorded`,
    Array.isArray(e.youtube) && e.youtube.length >= 1
    && e.youtube.every(([title, url]) => title.length > 3
      && /^https:\/\/(www\.)?youtube\.com\//.test(url)));
  const m = e.motion;
  t(`${c.id}: gaitHz sane`, inRange(m.gaitHz, 0.5, 4.7));
  t(`${c.id}: gaitAmp sane`, inRange(m.gaitAmp, 0.03, 0.7));
  t(`${c.id}: lean sane`, inRange(m.lean, -0.1, 0.4));
  t(`${c.id}: crouch sane`, inRange(m.crouch, 0, 0.32));
  t(`${c.id}: sway sane`, inRange(m.sway, 0, 0.11));
  t(`${c.id}: bob sane`, inRange(m.bobAmp, 0, 0.07) && inRange(m.bobHz, 0.5, 4.4));
  t(`${c.id}: armSwing sane`, inRange(m.armSwing, 0, 0.55));
  t(`${c.id}: weaponRaise 0..1`, inRange(m.weaponRaise, 0, 1));
  t(`${c.id}: still 0..1`, inRange(m.still, 0, 1));
  t(`${c.id}: headTilt sane`, inRange(m.headTilt, 0, 0.6));
  t(`${c.id}: headScan sane`, inRange(m.headScan, 0, 0.6));
  t(`${c.id}: idleGesture 0..1`, inRange(m.idleGesture, 0, 1));
  t(`${c.id}: strikeSpeed sane`, inRange(m.strikeSpeed, 0.4, 2));
  t(`${c.id}: hitFlinch sane`, inRange(m.hitFlinch, 0.05, 1.6));
  t(`${c.id}: winEnergy 0..1`, inRange(m.winEnergy, 0, 1));
  const tp = e.temperament;
  t(`${c.id}: temperament 0..1`,
    inRange(tp.pace, 0, 1) && inRange(tp.pressure, 0, 1)
    && inRange(tp.savagery, 0, 1));
}

// --- register is authoritative in movementProfile ---------------
for (const c of CHARACTERS) {
  const lo = getLoadout(CHARACTERS.find((x) => x.id === c.id)
    && (getEmbodiment(c.id) || {}).kombatId);
  const p = movementProfile(lo);
  const m = PERSONALITY_MOTION[c.id].motion;
  t(`${c.id}: profile wears register gait`, p.gaitHz === m.gaitHz
    && p.still === m.still && p.winEnergy === m.winEnergy
    && p.strikeSpeed === m.strikeSpeed && p.hitFlinch === m.hitFlinch);
}

// --- signature contrasts (the personality reads) -----------------
const prof = (id) => movementProfile(getLoadout(getEmbodiment(id).kombatId));
t('jason slower hands than chucky',
  prof('q002-jason-voorhees').strikeSpeed < prof('q007-chucky').strikeSpeed);
t('michael stiller than deadpool',
  prof('q003-michael-myers').still > prof('q034-deadpool').still + 0.5);
t('deadpool gestures, jason does not',
  prof('q034-deadpool').idleGesture > 0.8
  && prof('q002-jason-voorhees').idleGesture === 0);
t('bugs celebrates, jason leaves',
  prof('q031-bugs-bunny').winEnergy > 0.65
  && prof('q002-jason-voorhees').winEnergy < 0.15);
t('ghostface flinches like a person, t-800 shrugs',
  prof('q006-ghostface').hitFlinch > prof('q017-t-800-terminator').hitFlinch + 0.7);
t('yoda strikes faster than vader',
  prof('q015-yoda').strikeSpeed > prof('q013-darth-vader').strikeSpeed + 0.8);
t('tifa fastest hands in the roster',
  CHARACTERS.every((c) => prof(c.id).strikeSpeed
    <= prof('q040-tifa-lockhart').strikeSpeed + 0.2));
t('slimer and b.o.b. hover/squash',
  prof('q029-slimer').hover > 0.1 && prof('q041-b-o-b').squash > 0.05);
t('michael head tilt beats vader',
  prof('q003-michael-myers').headTilt > prof('q013-darth-vader').headTilt + 0.15);
t('eleven stillness mirrors vecna, both hand-raise',
  prof('q045-eleven').still > 0.85 && prof('q047-vecna').still > 0.7
  && prof('q045-eleven').weaponRaise > 0.8);

// --- temperament wears the register ------------------------------
t('jason: slow pace, maximum pressure',
  temperamentFor('jason-voorhees').pace < 0.3
  && temperamentFor('jason-voorhees').fury >= 0.95);
t('tifa pace beats thanos pace',
  temperamentFor('tifa-lockhart').pace > temperamentFor('thanos').pace + 0.4);
t('b.o.b. gentle, demogorgon savage',
  temperamentFor('bob-blob').savagery < 0.45
  && temperamentFor('demogorgon').savagery >= 0.95);
t('bugs retaliatory: low pressure, fast counter pace',
  temperamentFor('bugs-bunny').fury < 0.55
  && temperamentFor('bugs-bunny').pace >= 0.68);

// --- martial arts: signature + body weapons ----------------------
t('eleven signature is telekinesis',
  /Telekinesis/.test(signatureMoveFor('q045-eleven').label));
t('finisher streak throws the signature move',
  martialMoveForStreak(5, 'q035-wolverine').label === 'Claw cross-slash');
t('early streak keeps the taught cycle',
  martialMoveForStreak(1, 'q035-wolverine').id === 'jab');
t('eleven body weapon is ranged telekinesis',
  builtinWeaponFor('q045-eleven').kind === 'ranged');
t('demogorgon body weapon is the petal mouth',
  builtinWeaponFor('q048-demogorgon').part === 'petal-mouth');
t('taz body weapon is the tornado',
  /Tornado/.test(builtinWeaponFor('q032-tasmanian-devil').label));

// --- embodiment exposes personality ------------------------------
for (const c of CHARACTERS) {
  const e = getEmbodiment(c.id);
  t(`${c.id}: embodiment personality present`,
    !!e.personality && e.personality.signature.length > 3);
}

// --- pose driver actually performs the personality ---------------
function fakeBones() {
  const bones = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    bones.set(name, {
      rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 },
    });
  }
  return bones;
}
function driverFor(id) {
  const bones = fakeBones();
  const driver = createPoseDriver({
    kind: 'humanoid', bones, profile: prof(id), weaponSide: 'R',
  });
  return { bones, driver };
}
{
  // win: deadpool arms high, jason arms stay down
  const dp = driverFor('q034-deadpool');
  dp.driver.apply('win', 0.05, 1.0, {});
  const dpRaise = dp.bones.get('R_Upperarm').rotation.z; // R-arm raise = negative z
  const js = driverFor('q002-jason-voorhees');
  js.driver.apply('win', 0.05, 1.0, {});
  const jsRaise = js.bones.get('R_Upperarm').rotation.z;
  t('win pose: deadpool celebrates, jason does not', dpRaise < jsRaise - 0.8);
}
{
  // hit: ghostface spine folds far more than the t-800
  const gf = driverFor('q006-ghostface');
  gf.driver.apply('hit', 0.01, 0, {});
  gf.driver.apply('hit', 0.12, 0.12, {});
  const gfFold = Math.abs(gf.bones.get('Spine01').rotation.z);
  const t8 = driverFor('q017-t-800-terminator');
  t8.driver.apply('hit', 0.01, 0, {});
  t8.driver.apply('hit', 0.12, 0.12, {});
  const t8Fold = Math.abs(t8.bones.get('Spine01').rotation.z);
  t('hit pose: ghostface flinches, t-800 shrugs', gfFold > t8Fold + 0.15);
}
{
  // idle: freddy gesturing forearm moves; michael stays statue
  const range = (id) => {
    const { bones, driver } = driverFor(id);
    let lo = 1e9; let hi = -1e9;
    for (let i = 0; i <= 40; i++) {
      driver.apply('idle', 0.05, i * 0.05, {});
      const v = bones.get('R_Forearm').rotation.x;
      lo = Math.min(lo, v); hi = Math.max(hi, v);
    }
    return hi - lo;
  };
  t('idle: freddy claw arm alive, michael statue',
    range('q001-freddy-krueger') > range('q003-michael-myers') + 0.15);
}
{
  // strike tempo: tifa punch completes its envelope sooner
  const armAt = (id, at) => {
    const { bones, driver } = driverFor(id);
    driver.apply('punch', 0.01, 0, {});
    driver.apply('punch', at, at, {});
    return bones.get('R_Upperarm').rotation.x;
  };
  t('strike tempo: tifa arm already extended where jason winds up',
    armAt('q040-tifa-lockhart', 0.16) > armAt('q002-jason-voorhees', 0.16) + 0.3);
}

console.log(`character-personality-motion: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
