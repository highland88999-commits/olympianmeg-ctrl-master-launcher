import assert from 'node:assert';
import { MARTIAL_TECHNIQUES, MARTIAL_MOVE_IDS, martialStyleFor,
  martialStyleCoverage, martialTechniqueFor, martialPose,
  martialImpact, agentMartialDecision, SPEAR_COMBO, spearPose }
  from '../lib/combat/martial-moves.js';

let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// All 59 roster characters mapped to a style, no extras.
const cov = martialStyleCoverage();
ok(cov.roster === 59, `roster 59 got ${cov.roster}`);
ok(cov.mapped === 59 && cov.missing.length === 0 && cov.extra.length === 0,
  `coverage ${JSON.stringify(cov)}`);
for (const id of ['q020-neo','q033-hulk','q002-jason-voorhees','q048-demogorgon'])
  ok(['striker','brawler','heavy','feral'].includes(martialStyleFor(id)), id);
ok(martialStyleFor('unknown-new') === 'striker', 'new chars taught');

// Every asked technique exists.
for (const m of ['jab','cross','hook','uppercut','front-kick','side-kick',
  'roundhouse','headbutt','elbow','knee','sweep','block-counter'])
  ok(MARTIAL_TECHNIQUES[m], m);

// Pose: gather -> impact hold -> recover, hips drive, head up.
for (const m of MARTIAL_MOVE_IDS) {
  const g = martialPose({ move: m, p: 0.28 });
  const hit = [0.5, 0.56, 0.62].map((p) => martialPose({ move: m, p }));
  const rec = martialPose({ move: m, p: 1 });
  ok(hit.some((h) => h.impactHold), `${m} impact hold`);
  ok(Math.abs(rec.extension) < 0.05, `${m} recovers`);
  const h = hit[1];
  ok(Math.abs(h.pelvisYaw) > 0.1 || m === 'headbutt', `${m} hip weight transfer`);
  ok(h.weightShift.forward > 0, `${m} weight forward`);
  ok(h.supportPlant.planted, `${m} support foot planted`);
  ok(h.spine.waist.yaw + h.spine.spine.yaw + h.spine.chest.yaw !== 0, `${m} spine chain`);
}
// Roundhouse leg truly swings round; headbutt head drives.
ok(Math.abs(martialPose({ move: 'roundhouse', p: 0.6 }).legR.yaw) > 0.5, 'roundhouse yaw');
ok(martialPose({ move: 'headbutt', p: 0.58 }).headPitch > 0.4, 'headbutt head');
ok(martialPose({ move: 'jab', p: 0.5 }).armL.flex < 0.4, 'jab extends');
ok(martialPose({ move: 'jab', p: 0.5, guarding: true }).guarding, 'guard');
// Style combos differ and cycle.
ok(martialTechniqueFor('q040-tifa-lockhart', 1).id === 'jab', 'striker opens jab');
ok(martialTechniqueFor('q033-hulk', 1).id === 'hook', 'brawler opens hook');
ok(martialTechniqueFor('q033-hulk', 9).id === 'hook', 'combo cycles');

// Force: roundhouse > jab knockback/stagger/sound/camera.
const j = martialImpact('jab'), r = martialImpact('roundhouse');
ok(r.knockbackM > j.knockbackM && r.staggerMs > j.staggerMs, 'force ordering');
ok(r.cameraKick > 0 && r.cameraKick < 0.03, 'camera subtle');
ok(r.sound.kind === 'thud-heavy' && j.sound.kind === 'thud', 'sound weight');
ok(martialImpact('jab', { hit: false }).sound.kind === 'whoosh', 'miss whoosh');
ok(r.forceFactor > j.forceFactor, 'derived damage nudge');

// Agent decisions by distance/health.
ok(agentMartialDecision({ distanceM: 3.4, rng: () => 0 }).move === 'front-kick', 'agent kick range');
ok(['elbow','knee','headbutt','uppercut'].includes(
  agentMartialDecision({ distanceM: 1.2, rng: () => 0 }).move), 'agent close');
ok(agentMartialDecision({ distanceM: 2, healthFrac: 0.2, rng: () => 0 }).move === 'block-counter', 'agent hurt counters');

// Spear: lan/na/zha/feint/sweep/overhand, grip + slide + tip.
ok(SPEAR_COMBO.includes('lan') && SPEAR_COMBO.includes('na'), 'lan na in combo');
const zha = spearPose({ step: 1, p: 0.58 });
ok(zha.move === 'zha' && zha.impactHold, 'zha impact hold');
ok(zha.shaftSlide > 0.4, 'shaft slides through front hand');
ok(zha.frontGripFrac > 0.3 && zha.rearGripFrac < 0.1, 'front third / rear butt');
ok(zha.tipHeight === 'eyebrow' && zha.stepIn > 0.3, 'tip eyebrow, advance step');
const lan = spearPose({ step: 0, p: 0.58 });
ok(lan.move === 'lan' && lan.tipYaw > 0.6 && lan.stepIn < 0, 'lan deflect out + retreat');
const na = spearPose({ step: 2, p: 0.58 });
ok(na.move === 'na' && na.tipPitch < -0.4, 'na press down');
ok(spearPose({ step: 7, p: 0.58 }).oneHand, 'overhand one-hand');
ok(spearPose({ step: 4, p: 0.35 }).extension < spearPose({ step: 4, p: 0.68 }).extension, 'feint then thrust');
ok(spearPose({ step: 0, p: 0.5, guarding: true }).move === 'lan', 'guard is lan');

console.log(`martial-moves ${n} checks pass`);
