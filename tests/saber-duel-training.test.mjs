// Lightsaber duel training (Merlin Dec 28 2026 late).
// Browser sampling of the duel compilation was still running
// in the parent seat — no frame watched here; duel body law
// pinned honestly, clip-timed pass owed.
import assert from 'node:assert';
import { SABER_DUEL_COMBO, saberDuelPose } from '../lib/combat/conviction.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(SABER_DUEL_COMBO.length === 8, 'eight exchanges');
ok(SABER_DUEL_COMBO[2] === 'spin-step' && SABER_DUEL_COMBO[3] === 'lock-shove', 'spin then lock');
for (let s = 0; s < 8; s++) {
  const g = saberDuelPose({ step: s, p: 0.14 });
  const h = saberDuelPose({ step: s, p: 0.5 });
  ok(g.move === SABER_DUEL_COMBO[s] && h.move === SABER_DUEL_COMBO[s], `step ${s} move`);
  ok(h.e > 0.9 && g.e < 0, `step ${s} envelope`);
  ok(Number.isFinite(h.weaponArmX + h.bladeRoll + h.stepIn + h.chestYaw), `step ${s} finite`);
  ok(h.stepIn > 0.1, `step ${s} feet commit`);
  ok(Math.abs(h.chestYaw) < 0.75 && Math.abs(h.pelvisYaw) < 0.55, `step ${s} no spine wring`);
}
ok(saberDuelPose({ step: 0, p: 0.5 }).twoHand === true, 'power cut two-hand');
ok(saberDuelPose({ step: 2, p: 0.5 }).twoHand === false, 'spin frees a hand');
ok(saberDuelPose({ step: 2, p: 0.5 }).flourish === 1, 'spin flourish full');
ok(saberDuelPose({ step: 7, p: 0.5 }).twoHand === false, 'thrust one-hand line');
ok(saberDuelPose({ step: 7, p: 0.5 }).stepIn > 0.4, 'thrust lunge deepest');
ok(saberDuelPose({ step: 3, p: 0.5 }).stepIn > 0.4, 'lock shove drives');
ok(saberDuelPose({ step: 1, p: 0.5 }).chestYaw < -0.4, 'reverse hips flip');
ok(saberDuelPose({ step: 5, p: 0.5 }).crouchDip > 0.12, 'low sweep sinks');
ok(saberDuelPose({ step: 6, p: 0.27 }).weaponArmX > 1.3, 'overhead cock tall');
const guard = saberDuelPose({ guarding: true, p: 0.25 });
ok(guard.move === 'high-guard' && guard.twoHand === true, 'two-hand high guard');
ok(guard.stepIn < 0, 'guard gives ground, never leans away');
ok(Math.abs(guard.bladeRoll) > 0.1, 'guard blade flourishes, never parks');
ok(saberDuelPose({ counter: true, p: 0.5 }).move === 'parry-riposte', 'parry counter');
ok(saberDuelPose({ airborne: true, p: 0.5 }).move === 'vaulting-arc', 'airborne vault');
ok(saberDuelPose({ step: 10, p: 0.5 }).move === SABER_DUEL_COMBO[2], 'step wraps');
ok(saberDuelPose({ step: -1, p: 0.5 }).move === 'thrust-riposte', 'negative wraps');
console.log(`saber-duel-training ${n} checks pass`);
