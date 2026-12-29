// Axe fighting form (Merlin Dec 28 2026 late). Clip fetch
// blocked (YouTube 429) — form from axe fundamentals, pinned.
import assert from 'node:assert';
import { AXE_COMBO, axeCombatPose } from '../lib/combat/conviction.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(AXE_COMBO.length === 7, 'seven-move combo');
ok(AXE_COMBO[0] === 'overhead' && AXE_COMBO[5] === 'hook-pull', 'chop first, hook late');
for (let s = 0; s < 7; s++) {
  const g = axeCombatPose({ step: s, p: 0.14 }); // gather
  const h = axeCombatPose({ step: s, p: 0.5 });  // strike
  ok(g.move === AXE_COMBO[s] && h.move === AXE_COMBO[s], `step ${s} move`);
  ok(h.e > 0.9 && g.e < 0, `step ${s} envelope gather->strike`);
  ok(Number.isFinite(h.weaponArmX + h.axeRoll + h.gripSlide), `step ${s} finite`);
  ok(h.stepIn > 0.1, `step ${s} steps in`);
}
const oh = axeCombatPose({ step: 0, p: 0.27 });
ok(oh.weaponArmX > 1.4, 'overhead gather tall');
ok(Math.abs(axeCombatPose({ step: 0, p: 0.5 }).axeRoll) < 0.01, 'overhead edge vertical');
ok(axeCombatPose({ step: 1, p: 0.5 }).chestYaw > 0.5, 'diagonal hips unwind');
ok(axeCombatPose({ step: 2, p: 0.5 }).chestYaw < -0.4, 'backhand hips reverse');
ok(axeCombatPose({ step: 3, p: 0.5 }).axeRoll > 1.2, 'sweep edge level');
ok(axeCombatPose({ step: 4, p: 0.5 }).crouchDip > 0.12, 'leg chop sinks');
ok(axeCombatPose({ step: 5, p: 0.5 }).axeRoll > 1.8, 'hook beard turns in');
ok(axeCombatPose({ step: 6, p: 0.5 }).gripSlide < 0, 'haft-butt choked grip');
ok(axeCombatPose({ step: 0, p: 0.5 }).gripSlide > 0.3, 'chop slides to pommel');
const guard = axeCombatPose({ guarding: true });
ok(guard.move === 'haft-block' && guard.gripSlide < 0, 'haft block choked');
ok(axeCombatPose({ counter: true, p: 0.5 }).move === 'counter', 'counter chop');
ok(axeCombatPose({ step: 9, p: 0.5 }).move === AXE_COMBO[2], 'step wraps');
ok(axeCombatPose({ step: -1, p: 0.5 }).move === 'haft-butt', 'negative wraps');
console.log(`axe-fighting ${n} checks pass`);
