// tests/saber-arcs.test.mjs — lightsaber grip + arc fix
// (Merlin, Dec 28 2026: "lightsaber attacks wonky"). Pins the
// arc law: windup -> strike-through -> follow (never the old
// sin wag retracing one extreme), blade tip never below hand
// height (no floor clip), crossing in front of the torso (no
// through-body), spin yaw unclamped, guard blade up in front
// of the right shoulder (not across the face), hosts compose
// the blade Euler YXZ and Argon's arm signs point out/forward.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { swordPose, bladeDir, SWING_DURATION_S } from '../lib/combat/sword-forms.js';
import { swordOperatorPose, clampSwordBlade } from '../lib/combat/sword-operator.js';
import { dualWieldPose } from '../lib/combat/dual-wield.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const at = (form, t) => swordPose({ form, ageS: SWING_DURATION_S * t });
const FORMS = ['diagonal-right', 'diagonal-left', 'horizontal-spin',
  'leaping-spin', 'overhead-finisher', 'parry-riposte'];

test('every arc: tip stays above hand height, no floor clip', () => {
  for (const form of FORMS) {
    for (let i = 0; i <= 40; i++) {
      const d = bladeDir(at(form, i / 40).blade);
      assert.ok(d.y > 0.2, `${form} t=${i / 40} dir.y ${d.y}`);
      assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-9, 'unit dir');
    }
  }
});

test('diagonals cross once, in front, monotonic windup->follow', () => {
  for (const [form, sgn] of [['diagonal-right', 1], ['diagonal-left', -1]]) {
    const wind = bladeDir(at(form, 0.22).blade);
    const strike = bladeDir(at(form, 0.5).blade);
    const follow = bladeDir(at(form, 0.72).blade);
    assert.ok(wind.x * sgn > 0.3, `${form} cocked to its side ${wind.x}`);
    assert.ok(strike.x * sgn < -0.3, `${form} crossed through ${strike.x}`);
    assert.ok(follow.x * sgn < strike.x * sgn, `${form} follows through, no retrace`);
    assert.ok(strike.z < -0.4, `${form} crossing in front of torso z=${strike.z}`);
    // Monotonic crossing between windup and follow (no wag).
    let prev = wind.x * sgn;
    for (let i = 9; i <= 28; i++) {
      const x = bladeDir(at(form, i / 40).blade).x * sgn;
      assert.ok(x <= prev + 0.03 /* ease bump at windup */, `${form} monotonic at ${i}`);
      prev = x;
    }
  }
});

test('no snap at t=0, arc starts and ends at guard', () => {
  for (const form of FORMS) {
    const a = at(form, 0).blade;
    const b = at(form, 0.03).blade;
    const end = at(form, 1).blade;
    assert.ok(Math.abs(b.rx - a.rx) < 0.05 && Math.abs(b.rz - a.rz) < 0.05,
      `${form} eases out of guard`);
    assert.ok(Math.abs(end.rx-a.rx)<1e-9 && Math.abs(end.ry-a.ry)<1e-9 && Math.abs(end.rz-a.rz)<1e-9, `${form} recovers to guard`);
  }
});

test('spin yaw runs monotonic through the front, unclamped', () => {
  let prev = -Infinity;
  for (let i = 0; i <= 40; i++) {
    const p = at('horizontal-spin', i / 40);
    if (i >= 9 && i <= 28) {
      assert.ok(p.blade.ry > prev, `spin yaw monotonic ${i}`);
      prev = p.blade.ry;
    }
  }
  assert.ok(at('horizontal-spin', 0.22).blade.ry < -2, 'spin cocks behind');
  assert.ok(at('horizontal-spin', 0.72).blade.ry > 2, 'spin carries behind');
  assert.ok(Math.abs(bladeDir(at('horizontal-spin', 0.5).blade).z) > 0.7,
    'mid-spin blade points forward');
  assert.equal(clampSwordBlade({ rx: 9, ry: 9, rz: 9 }).ry, 3.2,
    'blade clamp lets yaw reach pi (arm clamp stalled the spin)');
  const op = swordOperatorPose({ weaponClass: 'saber', step: 2, ageS: 0.27 });
  assert.ok(op.blade && Math.abs(op.blade.ry) > 0.85,
    'operator passes spin blade yaw past the old arm clamp');
});

test('overhead chops through, parry thrusts point-forward', () => {
  assert.ok(at('overhead-finisher', 0.22).blade.rx > 0.3, 'cocked overhead back');
  assert.ok(at('overhead-finisher', 0.72).blade.rx < -1.1, 'chopped through');
  const thrust = bladeDir(at('parry-riposte', 0.5).blade);
  assert.ok(thrust.z < -0.9, `riposte point forward z=${thrust.z}`);
});

test('guard: blade up in front of right shoulder, not across face', () => {
  for (const form of ['guard-high', 'guard-mid', 'guard-low']) {
    const p = swordPose({ form, guarding: true, ageS: 99 });
    const d = bladeDir(p.blade);
    assert.ok(d.y > 0.85 && d.x > 0 && d.x < 0.35 && d.z < 0,
      `${form} dir ${JSON.stringify(d)}`);
    assert.equal(p.arm.x, -0.04);
  }
});

test('combo grip: operator blade present every step, right hand', () => {
  for (let step = 0; step < 8; step++) {
    for (const ageS of [0, 0.08, 0.19, 0.27, 0.38]) {
      const op = swordOperatorPose({ weaponClass: 'saber', step, ageS });
      assert.ok(op.blade && Number.isFinite(op.blade.rx + op.blade.ry + op.blade.rz));
      assert.equal(op.grip.side, 'R');
      assert.ok(bladeDir(op.blade).y > 0.2, `step ${step} age ${ageS} no floor`);
    }
  }
});

test('generic held weapon arcs too (dual-wield fallback)', () => {
  assert.ok(dualWieldPose({ ageS: 0.075 }).main.rx > 0, 'windup cocks up');
  assert.ok(dualWieldPose({ ageS: 0.17 }).main.rx < -1, 'strike through');
  assert.ok(Math.abs(dualWieldPose({ ageS: 0.34 }).main.rx + 0.18) < 1e-9, 'recovers to rest');
});

test('hosts: Nexus blade YXZ + grip attach, Argon arm signs out/forward', () => {
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  assert.match(engine, /swordOp\.blade\.rx, swordOp\.blade\.ry,\s*\n\s*swordOp\.blade\.rz, 'YXZ'/);
  assert.doesNotMatch(engine, /0\.12 \+ swordOp\.arm\.rz/, 'old XYZ arm compose gone');
  assert.match(engine, /attachWeaponToHand/, 'grip still parks on hand bone');
  const argo = read('app/argo/page.jsx');
  assert.equal((argo.match(/armR\.rotation\.z = 0\.32 - pose\.arm\.rz \* 0\.5/g) || []).length, 3,
    'player + pirates + rider arm out-positive');
  assert.doesNotMatch(argo, /armR\.rotation\.z = -0\.5/, 'through-torso anchor gone');
  assert.doesNotMatch(argo, /armR\.rotation\.x = pose\.arm\.rx/, 'back-swing sign gone');
});
