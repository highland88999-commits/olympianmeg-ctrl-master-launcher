// lib/combat/martial-moves.js — taught martial techniques
// (Merlin Dec 29 2026: "teach the characters how to punch,
// how kick, how to roundhouse kick, headbutt, etc" + "with
// good force: weight transfer hips, impact hold,
// knockback/stagger, sound, camera-feel subtle" + spear
// research: two-hand front-third/rear-butt grip, front hand
// steers rear hand drives, shaft slides, staggered stance,
// tip at eyebrow height, lan deflect out / na press down /
// zha straight thrust heels-waist-tip, advance/retreat step,
// feint, sweep/hook, overhand one-hand variant).
//
// Honest note: exact Batman (7V36taT2UVs) / martial
// (9AvgipiGeR0) footage frame pass still owed — form here is
// fundamentals + frame-data craft, not clip-timed exchanges.
//
// Damage law untouched: Merlin's combo 50-200% and built-in
// 200% (martial-arts.js) still set damage. Technique force
// below is DERIVED (ratify): it scales knockback, stagger,
// hitstop, sound and camera feel, and only nudges damage
// inside the combo result via forceFactor (0.85-1.3).
import { frameData, poseTable, spineChain, headLookAt, twoBoneIK } from './conviction.js';
import { PERSONALITY_MOTION } from '../characters/personality-motion.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));

// Frame data per technique: seconds, force (derived),
// reach metres, striking limb. Startup/active/recovery split
// comes from conviction.frameData; impact hold is the active
// plateau where the limb stays extended at full force.
export const MARTIAL_TECHNIQUES = Object.freeze({
  jab:          { label: 'Jab', limb: 'left-hand', seconds: 0.30, force: 0.7, reachM: 2.6 },
  cross:        { label: 'Cross', limb: 'right-hand', seconds: 0.38, force: 1.0, reachM: 2.8 },
  hook:         { label: 'Hook', limb: 'left-hand', seconds: 0.40, force: 1.15, reachM: 2.5 },
  uppercut:     { label: 'Uppercut', limb: 'right-hand', seconds: 0.44, force: 1.25, reachM: 2.4 },
  elbow:        { label: 'Elbow', limb: 'right-arm', seconds: 0.34, force: 1.1, reachM: 2.2 },
  headbutt:     { label: 'Headbutt', limb: 'head', seconds: 0.42, force: 1.2, reachM: 2.1 },
  knee:         { label: 'Knee', limb: 'right-leg', seconds: 0.42, force: 1.2, reachM: 2.4 },
  'front-kick': { label: 'Front kick', limb: 'right-leg', seconds: 0.46, force: 1.15, reachM: 3.1 },
  'side-kick':  { label: 'Side kick', limb: 'right-leg', seconds: 0.50, force: 1.3, reachM: 3.3 },
  roundhouse:   { label: 'Roundhouse kick', limb: 'right-leg', seconds: 0.54, force: 1.45, reachM: 3.3 },
  sweep:        { label: 'Leg sweep', limb: 'right-leg', seconds: 0.52, force: 1.05, reachM: 3.2 },
  'block-counter': { label: 'Block-counter', limb: 'right-hand', seconds: 0.40, force: 1.1, reachM: 2.7 },
});
export const MARTIAL_MOVE_IDS = Object.freeze(Object.keys(MARTIAL_TECHNIQUES));

// Every one of the 59 roster characters mapped to a style.
// Styles differ in combo order + favoured force, never in
// access: every character knows every technique.
const STYLE_BY_ID = {
  striker: ['q020-neo','q040-tifa-lockhart','q014-luke-skywalker','q019-ellen-ripley','q046-jim-hopper','q058-tactical-hitman','q059-tactical-soldier','q053-cybernetic-soldier','q054-cyberpunk-operative','q055-futuristic-female-operative','q056-post-apocalyptic','q052-bounty-hunter','q025-peter-venkman','q026-ray-stantz','q027-egon-spengler','q028-winston-zeddemore','q044-eddie-munson','q045-eleven'],
  brawler: ['q033-hulk','q036-thanos','q004-leatherface','q006-ghostface','q007-chucky','q034-deadpool','q035-wolverine','q001-freddy-krueger','q031-bugs-bunny','q032-tasmanian-devil','q042-the-missing-link','q043-dr-cockroach','q041-b-o-b','q029-slimer','q030-stay-puft','q037-iron-man'],
  heavy: ['q002-jason-voorhees','q003-michael-myers','q008-pinhead','q009-candyman','q010-samara-morgan','q013-darth-vader','q016-emperor-palpatine','q017-t-800-terminator','q018-t-1000','q057-space-marine','q038-cloud-strife','q039-sephiroth','q015-yoda'],
  feral: ['q011-xenomorph','q012-predator','q021-t-rex','q022-swift-raptor','q023-claw-raptor','q024-fang-raptor','q005-pennywise','q047-vecna','q048-demogorgon','q049-demobats','q050-mind-flayer','q051-mind-flayer-hybrid'],
};
export const MARTIAL_STYLES = Object.freeze({
  striker: { label: 'Striker', combo: ['jab','cross','hook','front-kick','roundhouse','uppercut','side-kick','block-counter'] },
  brawler: { label: 'Brawler', combo: ['hook','uppercut','headbutt','elbow','knee','cross','sweep','roundhouse'] },
  heavy:   { label: 'Heavy', combo: ['cross','front-kick','uppercut','side-kick','headbutt','sweep','roundhouse','block-counter'] },
  feral:   { label: 'Feral', combo: ['jab','elbow','knee','sweep','hook','headbutt','roundhouse','cross'] },
});
export function martialStyleFor(characterId) {
  for (const [style, ids] of Object.entries(STYLE_BY_ID)) {
    if (ids.includes(characterId)) return style;
  }
  return 'striker'; // unknown/new characters still taught
}
export function martialStyleCoverage() {
  const mapped = Object.values(STYLE_BY_ID).flat();
  const roster = Object.keys(PERSONALITY_MOTION);
  return { roster: roster.length, mapped: mapped.length,
    missing: roster.filter((id) => !mapped.includes(id)),
    extra: mapped.filter((id) => !roster.includes(id)) };
}
/** Next technique in the character's style combo for a streak. */
export function martialTechniqueFor(characterId, streak = 1) {
  const style = martialStyleFor(characterId);
  const combo = MARTIAL_STYLES[style].combo;
  const id = combo[(Math.max(1, Math.floor(streak) || 1) - 1) % combo.length];
  return { id, style, ...MARTIAL_TECHNIQUES[id] };
}

// Primary-channel key tables: [phase, extension] breakdown
// keys — gather back (negative), strike fast through, IMPACT
// HOLD plateau at full extension, recover. Never linear.
const EXT = {
  jab: [[0,0],[0.22,-0.18],[0.4,1],[0.58,1],[0.8,0.25],[1,0]],
  cross: [[0,0],[0.26,-0.3],[0.46,1],[0.62,1],[0.85,0.2],[1,0]],
  hook: [[0,0],[0.28,-0.45],[0.48,1],[0.62,1],[0.85,0.15],[1,0]],
  uppercut: [[0,0],[0.3,-0.5],[0.5,1],[0.64,1],[0.86,0.15],[1,0]],
  elbow: [[0,0],[0.24,-0.35],[0.42,1],[0.58,1],[0.82,0.2],[1,0]],
  headbutt: [[0,0],[0.3,-0.55],[0.5,1],[0.66,1],[0.88,0.1],[1,0]],
  knee: [[0,0],[0.26,-0.3],[0.46,1],[0.62,1],[0.85,0.15],[1,0]],
  'front-kick': [[0,0],[0.28,-0.35],[0.48,1],[0.64,1],[0.87,0.12],[1,0]],
  'side-kick': [[0,0],[0.3,-0.4],[0.5,1],[0.66,1],[0.88,0.1],[1,0]],
  roundhouse: [[0,0],[0.32,-0.45],[0.54,1],[0.68,1],[0.9,0.08],[1,0]],
  sweep: [[0,0],[0.3,-0.4],[0.52,1],[0.66,1],[0.88,0.1],[1,0]],
  'block-counter': [[0,0],[0.3,-0.2],[0.44,0.15],[0.56,1],[0.7,1],[0.9,0.1],[1,0]],
};

/** Full-body martial pose channels for one technique.
 * Weight transfer: hips (pelvis yaw + lateral/forward shift)
 * drive every strike; spine chain shares twist; head stays
 * look-at target (chin level except the headbutt itself);
 * support leg plants (twoBoneIK reach reported), striking
 * limb extends with impact hold. Guarding = both forearms
 * up, chin tucked, weight centred — block half of
 * block-counter; counter=true strikes out of the block. */
export function martialPose({ move = 'jab', p = 0, guarding = false, counter = false } = {}) {
  const tech = MARTIAL_TECHNIQUES[move] || MARTIAL_TECHNIQUES.jab;
  const phase = clamp(p, 0, 1);
  const fd = frameData(phase);
  const e = poseTable(EXT[move] || EXT.jab, phase);
  const hit = Math.max(0, e), gather = Math.max(0, -e);
  const impactHold = e >= 0.99;
  const rightSide = tech.limb.startsWith('right');
  const dir = rightSide ? -1 : 1; // pelvis turns striking side through
  const legMove = tech.limb.includes('leg');
  const spine = spineChain({ twist: dir * hit * 0.5 - dir * gather * 0.25,
    pitch: hit * (move === 'headbutt' ? 0.42 : legMove ? 0.08 : 0.16) });
  const head = headLookAt({ yaw: -dir * hit * 0.18, pitch: move === 'headbutt' ? -hit * 0.3 : 0,
    torsoPitch: spine.chest.pitch, courage: true });
  const plant = twoBoneIK({ upper: 0.42, fore: 0.42, distance: 0.78 - hit * 0.06 });
  const guard = guarding && !counter;
  const arm = (side) => {
    const striking = (side === 'R') === rightSide && !legMove && move !== 'headbutt';
    if (guard) return { x: 0.85, z: side === 'R' ? -0.25 : 0.25, flex: 1.45 };
    if (!striking) return { x: 0.55 - hit * 0.3, z: side === 'R' ? -0.35 : 0.35, flex: 1.3 };
    if (move === 'hook' || move === 'elbow') return { x: 0.75 * hit - gather * 0.3, z: (side === 'R' ? -1 : 1) * (0.9 * hit), flex: 1.35 - hit * 0.25 };
    if (move === 'uppercut') return { x: -0.35 * gather + 1.15 * hit, z: side === 'R' ? -0.15 : 0.15, flex: 1.3 - hit * 1.05 };
    return { x: -0.3 * gather + 1.35 * hit, z: side === 'R' ? -0.08 : 0.08, flex: 1.25 - hit * 1.1 };
  };
  const leg = (side) => {
    const striking = legMove && (side === 'R') === rightSide;
    if (!striking) return { thigh: hit * 0.12, calf: -hit * 0.18, foot: hit * 0.22, yaw: -dir * hit * (legMove ? 0.5 : 0.15) };
    if (move === 'knee') return { thigh: 1.5 * hit - gather * 0.2, calf: -1.7 * hit, foot: 0.3 * hit, yaw: 0 };
    if (move === 'sweep') return { thigh: 0.35 * hit, calf: -0.1 * hit, foot: 0.2 * hit, yaw: dir * 1.5 * hit };
    if (move === 'roundhouse') return { thigh: 1.25 * hit - gather * 0.25, calf: -0.55 * gather - 0.08 * hit, foot: 0.35 * hit, yaw: dir * 0.9 * hit };
    if (move === 'side-kick') return { thigh: 1.35 * hit, calf: -0.6 * gather - 0.05 * hit, foot: 0.4 * hit, yaw: dir * 0.7 * hit };
    return { thigh: 1.45 * hit - gather * 0.2, calf: -0.85 * gather - 0.06 * hit, foot: 0.45 * hit, yaw: 0 };
  };
  return {
    move, label: tech.label, phase, stage: fd.stage, extension: e,
    impactHold, force: tech.force, seconds: tech.seconds,
    pelvisYaw: dir * hit * 0.42 - dir * gather * 0.18,
    pelvisRoll: (legMove ? dir * hit * 0.16 : dir * hit * 0.07),
    weightShift: { forward: hit * 0.14 * tech.force - gather * 0.05,
      lateral: dir * hit * 0.06 },
    crouchDip: gather * 0.07 + (move === 'sweep' ? hit * 0.16 : hit * 0.02),
    lift: legMove ? hit * 0.03 : hit * 0.012,
    stepIn: hit * (legMove ? 0.1 : 0.3),
    spine, head,
    headPitch: move === 'headbutt' ? hit * 0.5 - gather * 0.25 : head.headPitch,
    armL: arm('L'), armR: arm('R'), legL: leg('L'), legR: leg('R'),
    supportPlant: plant, guarding: guard,
  };
}

/** Impact law (derived, ratify): knockback + stagger +
 * hitstop + sound + subtle camera feel from technique force.
 * Damage itself stays Merlin's combo law; forceFactor only
 * nudges inside it. */
export function martialImpact(move = 'jab', { hit = true, streak = 1 } = {}) {
  const tech = MARTIAL_TECHNIQUES[move] || MARTIAL_TECHNIQUES.jab;
  const f = tech.force;
  if (!hit) return { knockbackM: 0, staggerMs: 0, hitstopMs: 0,
    cameraKick: 0, forceFactor: 1,
    sound: { kind: 'whoosh', freqHz: Math.round(520 / f), gain: 0.12, seconds: 0.14 } };
  return {
    knockbackM: +(0.35 * f * f).toFixed(3),
    staggerMs: Math.round(180 * f + Math.min(6, streak) * 25),
    hitstopMs: Math.round(28 * f),
    cameraKick: +(0.012 * f).toFixed(4), // subtle, never a shake
    forceFactor: +(0.85 + 0.3 * (f - 0.7)).toFixed(3),
    sound: { kind: f >= 1.25 ? 'thud-heavy' : 'thud',
      freqHz: Math.round(150 / f), gain: +(0.25 * f).toFixed(3), seconds: 0.18 },
  };
}

/** NPC/agent choice: close = hands, mid = kicks, hurt or
 * pressured = block-counter. Temperament pace/pressure from
 * the register bias it; rng injectable for tests. */
export function agentMartialDecision({ characterId = null, distanceM = 2,
  streak = 1, healthFrac = 1, rng = Math.random } = {}) {
  const style = martialStyleFor(characterId);
  const t = (PERSONALITY_MOTION[characterId] || {}).temperament || { pace: 0.5, pressure: 0.5 };
  if (healthFrac < 0.3 && rng() < 0.45) return { move: 'block-counter', guarding: true, counter: true, style };
  if (distanceM > 2.9) {
    const kicks = ['front-kick','side-kick','roundhouse','sweep'];
    return { move: kicks[Math.floor(rng() * kicks.length) % kicks.length], guarding: false, counter: false, style };
  }
  if (distanceM < 1.7 && rng() < 0.35 + t.pressure * 0.3) {
    const close = ['elbow','knee','headbutt','uppercut'];
    return { move: close[Math.floor(rng() * close.length) % close.length], guarding: false, counter: false, style };
  }
  const tech = martialTechniqueFor(characterId, streak);
  return { move: tech.id, guarding: false, counter: false, style };
}

// ---- SPEAR (research applied) ----
// Grip: front hand at the front third steers, rear hand at
// the butt drives; shaft slides through the front hand on
// zha. Staggered stance, tip held at eyebrow height.
export const SPEAR_COMBO = Object.freeze([
  'lan', 'zha', 'na', 'zha', 'feint-zha', 'sweep-hook', 'zha', 'overhand',
]);
export const SPEAR_MOVES = Object.freeze({
  lan: { label: 'Lan — deflect out', seconds: 0.40, force: 0.8 },
  na: { label: 'Na — press down', seconds: 0.40, force: 0.85 },
  zha: { label: 'Zha — straight thrust', seconds: 0.44, force: 1.35 },
  'feint-zha': { label: 'Feint into zha', seconds: 0.52, force: 1.3 },
  'sweep-hook': { label: 'Sweep / hook', seconds: 0.50, force: 1.1 },
  overhand: { label: 'Overhand thrust', seconds: 0.48, force: 1.25 },
});
export function spearPose({ step = 0, p = 0, guarding = false, counter = false } = {}) {
  const id = SPEAR_COMBO[((Math.floor(step) || 0) % SPEAR_COMBO.length + SPEAR_COMBO.length) % SPEAR_COMBO.length];
  const move = guarding && !counter ? 'lan' : id;
  const phase = clamp(p, 0, 1);
  const keys = move === 'feint-zha'
    ? [[0,0],[0.25,0.45],[0.42,0.1],[0.62,1],[0.76,1],[1,0]]
    : [[0,0],[0.28,-0.35],[0.5,1],[0.66,1],[0.88,0.1],[1,0]];
  const e = poseTable(keys, phase);
  const hit = Math.max(0, e), gather = Math.max(0, -e);
  const thrust = (move === 'zha' || move === 'feint-zha' || move === 'overhand') ? hit : 0;
  const deflect = move === 'lan' ? hit : 0;
  const press = move === 'na' ? hit : 0;
  const sweep = move === 'sweep-hook' ? hit : 0;
  const oneHand = move === 'overhand';
  return {
    move, label: SPEAR_MOVES[move].label, phase, extension: e,
    impactHold: e >= 0.99, force: SPEAR_MOVES[move].force,
    seconds: SPEAR_MOVES[move].seconds,
    // Grip law: front hand front-third steers, rear butt drives.
    frontGripFrac: 0.34, rearGripFrac: 0.04,
    shaftSlide: thrust * 0.55, // shaft slides through front hand
    tipHeight: 'eyebrow', tipPitch: -press * 0.5 + deflect * 0.12 - thrust * 0.04,
    tipYaw: deflect * 0.85 + sweep * 1.1,
    shaftRoll: sweep * 0.8 + deflect * 0.3,
    oneHand, // overhand variant: rear hand alone drives
    // Heels-waist-tip line on zha: pelvis drives, spine
    // shares, advance step lands with the thrust; lan/na
    // retreat-step to make room for the deflect/press.
    pelvisYaw: -thrust * 0.38 + deflect * 0.2,
    weightShift: { forward: thrust * 0.18 - (deflect + press) * 0.08, lateral: deflect * 0.07 },
    stepIn: thrust * 0.42 - (deflect + press) * 0.25,
    crouchDip: gather * 0.06 + press * 0.08,
    spine: spineChain({ twist: -thrust * 0.45 + deflect * 0.25, pitch: thrust * 0.14 + press * 0.1 }),
    head: headLookAt({ yaw: deflect * 0.2, pitch: 0, courage: true }),
    armFront: { x: 0.95 + thrust * 0.25, z: 0.3 + deflect * 0.5, flex: 0.55 - thrust * 0.3 },
    armRear: oneHand
      ? { x: 0.4 + thrust * 1.0, z: -0.2, flex: 1.1 - thrust * 0.95 }
      : { x: 0.35 + thrust * 0.85, z: -0.3 - deflect * 0.3, flex: 1.25 - thrust * 1.0 },
    legLead: { thigh: 0.35 + thrust * 0.3, calf: -0.3, foot: 0.15 },
    legTrail: { thigh: -0.25 - thrust * 0.2, calf: -0.1, foot: thrust * 0.4 }, // trail heel drives
    supportPlant: twoBoneIK({ upper: 0.42, fore: 0.42, distance: 0.76 }),
  };
}
