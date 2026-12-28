// Universal sword forms + NYC/Paris NPC 100 + no flat cars
// (Merlin Dec 21 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SWORD_FORMS, COMBO_FORMS, isSwordClass, swordFormFor, swordPose,
} from '../lib/combat/sword-forms.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('all swords same: blade and saber share the form law', () => {
  assert.ok(isSwordClass('blade') && isSwordClass('saber'));
  assert.ok(!isSwordClass('firearm') && !isSwordClass('blunt'));
  const combat = read('components/combat/useCombatMode.js');
  assert.ok(combat.includes('isSwordClass(liveProfile.weaponClass)'));
  assert.ok(combat.includes('isSwordClass(liveEntry.meta.weaponClass)'));
  assert.ok(!combat.includes("weaponClass === 'saber'"), 'no saber-only path');
});

test('forms cover guards, swings, blocks, spins', () => {
  const kinds = new Set(SWORD_FORMS.map((f) => f.kind));
  for (const k of ['guard', 'swing', 'block', 'spin']) assert.ok(kinds.has(k), k);
  assert.deepEqual(COMBO_FORMS.map((_, i) => swordFormFor('light', i)), [...COMBO_FORMS]);
  assert.equal(swordFormFor('heavy'), 'overhead-finisher');
  assert.equal(swordFormFor('jump'), 'leaping-spin');
  assert.equal(swordFormFor('parry'), 'parry-riposte');
  assert.equal(swordFormFor('spin'), 'horizontal-spin');
  const block = swordPose({ guarding: true, ageS: 99 });
  assert.equal(block.form, 'block');
  const spin = swordPose({ move: 'light', step: 2, ageS: 0.19 });
  assert.equal(spin.form, 'horizontal-spin');
  assert.ok(Math.abs(spin.bodyYaw) > 1, 'spin turns the body');
  const diag = swordPose({ move: 'light', step: 0, ageS: 0.19 });
  assert.ok(diag.phase > 0.9 && diag.blade.rz > 0.2, 'diagonal crossed through at mid-swing (arc, not wag)');
});

test('NYC + Paris NPCs have 100 health', () => {
  for (const f of ['lib/nyc/street.js', 'components/nyc/NycScene.jsx',
    'components/paris/ParisScene.jsx']) {
    const src = read(f);
    assert.ok(!/hp: (30|60)\b/.test(src), `${f} no old NPC hp`);
    assert.ok(src.includes('100'), f);
  }
});

test('no flat cars: scenes render the model pool, not box bodies', () => {
  for (const f of ['components/nyc/NycScene.jsx', 'components/paris/ParisScene.jsx']) {
    const src = read(f);
    assert.ok(src.includes('createVehicleModelPool'), f);
    assert.ok(src.includes('vehiclePool.update'), f);
    assert.ok(!src.includes('vehicleBodyByType'), `${f} flat bodies gone`);
    assert.ok(!src.includes('parkedBodyByType'), `${f} flat parked gone`);
  }
});
