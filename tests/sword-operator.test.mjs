// tests/sword-operator.test.mjs — main-character sword operation
// + black-figure fix (Merlin, Dec 28 2026 footage): lightsaber
// grip/combos for the main characters, Argon cutlass combos in
// every realm, arm never through the body, and the untamed-Tripo
// black silhouette killed at the shared character loader.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SABER_WIELDERS, isSaberWielder, operatorStyleFor,
  swordOperatorPose, clampSwordArm,
} from '../lib/combat/sword-operator.js';
import { SWORD_STYLES } from '../lib/argon/sword-styles.js';
import { tameTripoMaterials } from '../lib/characters/tame-materials.js';
import { formsForStyle } from '../lib/training-ground/styles.js';
import { createPoseDriver, HUMANOID_BONE_MAP } from '../lib/kombat/pose-driver.js';

test('saber wielders + any drawn lightsaber run Saber Flow', () => {
  for (const id of SABER_WIELDERS) {
    assert.ok(isSaberWielder(id), id);
    assert.equal(operatorStyleFor({ characterId: id, weaponClass: 'saber' }).styleKey,
      'saber-flow', id);
  }
  // The blade dictates the forms, whoever holds it.
  assert.equal(operatorStyleFor({ characterId: 'q033-hulk', weaponClass: 'saber' }).styleKey,
    'saber-flow');
  // Steel keeps the character's Argon style (cutlass combos travel).
  assert.equal(operatorStyleFor({ characterId: null, weaponClass: 'blade' }).styleKey,
    'cutlass-boarding');
  assert.equal(operatorStyleFor({ characterId: 'q039-sephiroth', weaponClass: 'blade' }).styleKey,
    'rapier-duelist');
  // Firearms recoil, they do not fence.
  assert.equal(operatorStyleFor({ characterId: 'q014-luke-skywalker', weaponClass: 'firearm' }), null);
  assert.equal(swordOperatorPose({ weaponClass: 'firearm', ageS: 0.1 }), null);
});

test('combo cycles the style moves and swings each move form', () => {
  for (const styleKey of Object.keys(SWORD_STYLES)) {
    const forms = [];
    for (let step = 0; step < 4; step++) {
      const pose = swordOperatorPose({
        weaponClass: 'blade', styleKey, step, ageS: 0.19,
      });
      assert.equal(pose.styleKey, styleKey);
      assert.equal(pose.move.id, SWORD_STYLES[styleKey].combo[step].id);
      assert.equal(pose.form, SWORD_STYLES[styleKey].combo[step].form,
        `${styleKey} step ${step} swings the move form, not a generic cycle`);
      assert.ok(pose.phase > 0.5, 'mid-swing phase');
      assert.equal(pose.grip.side, 'R', 'one weapon, main hand');
      assert.equal(pose.grip.twoHand, false);
      forms.push(pose.form);
    }
    assert.ok(new Set(forms).size >= 3, `${styleKey} combo varies`);
    // Wrap: step 4 is step 0 again.
    assert.equal(swordOperatorPose({ weaponClass: 'blade', styleKey, step: 4, ageS: 0.1 }).move.id,
      SWORD_STYLES[styleKey].combo[0].id);
  }
  // Cutlass specifics the generic cycle used to get wrong.
  assert.equal(swordOperatorPose({ weaponClass: 'blade', styleKey: 'cutlass-boarding', step: 2, ageS: 0.1 }).move.id,
    'pommel-check');
  assert.equal(swordOperatorPose({ weaponClass: 'blade', styleKey: 'cutlass-boarding', step: 3, ageS: 0.1 }).form,
    'horizontal-spin');
});

test('guard heights are per style, two hands on the one hilt', () => {
  const high = swordOperatorPose({ characterId: 'q013-darth-vader', weaponClass: 'saber', guarding: true });
  const low = swordOperatorPose({ weaponClass: 'blade', styleKey: 'cutlass-boarding', guarding: true });
  assert.equal(high.form, 'guard-high');
  assert.equal(low.form, 'guard-low');
  assert.ok(high.arm.y > low.arm.y);
  assert.equal(high.grip.twoHand, true);
  assert.equal(high.grip.side, 'R');
});

test('arm never through the body: offsets clamped every form', () => {
  for (const styleKey of Object.keys(SWORD_STYLES)) {
    for (let step = 0; step < 8; step++) {
      for (const ageS of [0, 0.1, 0.19, 0.3, 0.38]) {
        const { arm } = swordOperatorPose({ weaponClass: 'saber', styleKey, step, ageS });
        assert.ok(arm.x >= -0.34 && arm.x <= 0.24, `x ${arm.x}`);
        assert.ok(arm.z <= 0.02, `fist never behind torso plane, z ${arm.z}`);
        assert.ok(Math.abs(arm.rz) <= 1.75);
      }
    }
  }
  assert.deepEqual(clampSwordArm({ x: 9, y: 9, z: 9, rx: 9, ry: 9, rz: 9 }),
    { x: 0.24, y: 0.34, z: 0.02, rx: 0.35, ry: 0.85, rz: 1.55 });
});

test('operator forms are the forms Training drills', () => {
  const saberForms = formsForStyle('saber');
  const bladeForms = formsForStyle('blade');
  for (let step = 0; step < 4; step++) {
    const s = swordOperatorPose({ weaponClass: 'saber', step, ageS: 0.1 });
    assert.ok(saberForms.includes(s.form), `saber ${s.form} drilled`);
    const b = swordOperatorPose({ weaponClass: 'blade', styleKey: 'cutlass-boarding', step, ageS: 0.1 });
    assert.ok(bladeForms.includes(b.form) || b.form === 'parry-riposte',
      `blade ${b.form} drilled`);
  }
});

test('black figure: tame kills metal-black and black-on-texture', () => {
  const mat = (over) => ({
    isMeshStandardMaterial: true, metalness: 1, roughness: 1,
    map: {}, needsUpdate: false,
    color: { r: 0, g: 0, b: 0, setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; } },
    ...over,
  });
  const mats = [mat(), mat({ metalness: 0.1, color: { r: 0.8, g: 0.2, b: 0.2, setRGB() {} } })];
  const root = { traverse(fn) { for (const m of mats) fn({ isMesh: true, material: m }); } };
  tameTripoMaterials(root);
  assert.equal(mats[0].metalness, 0, 'metal with no env map = pitch black');
  assert.ok(mats[0].roughness <= 0.92);
  assert.deepEqual([mats[0].color.r, mats[0].color.g, mats[0].color.b], [1, 1, 1],
    'black color over a diffuse map erases the texture');
  assert.equal(mats[1].metalness, 0.1, 'authored diffuse untouched');
  assert.equal(mats[1].color.r, 0.8);
});

test('wiring: loader tames, hosts operate, Argon figure readable', () => {
  const fighter = readFileSync(new URL('../lib/kombat/glb-fighter.js', import.meta.url), 'utf8');
  assert.match(fighter, /tameTripoMaterials\(model\)/,
    'shared character loader tames at load (black-figure root)');
  const engine = readFileSync(
    new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
  assert.match(engine, /swordOperatorPose/);
  assert.match(engine, /selfHandle\.update\('sword'/, 'main character fences, not punches');
  assert.match(engine, /attachWeaponToHand/, 'grip still parked on the hand bone');
  assert.match(engine, /tameTripoMaterials\(obj\)/, 'demogorgon tamed too');
  const driver = readFileSync(new URL('../lib/kombat/pose-driver.js', import.meta.url), 'utf8');
  assert.match(driver, /pose === 'sword'/);
  const argo = readFileSync(new URL('../app/argo/page.jsx', import.meta.url), 'utf8');
  assert.match(argo, /function figureMat/, 'Argon body not the near-black hull map');
  assert.match(argo, /const mat = figureMat\(loader, accent\)/);
  assert.match(argo, /pirate\.swingStep/, 'pirates cycle their combo');
  assert.doesNotMatch(argo, /step: pirate\.slot/, 'no fixed form by slot');
});

test('pose driver sword branch moves the weapon arm, finite + floored', () => {
  const bones = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    bones.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  }
  const driver = createPoseDriver({ kind: 'humanoid', bones, stance: 'relaxed' });
  const op = swordOperatorPose({
    characterId: 'q014-luke-skywalker', weaponClass: 'saber', step: 0, ageS: 0.19,
  });
  const out = driver.apply('sword', 0.016, 1, { weaponSide: 'R', sword: op });
  assert.ok(out.lift >= 0);
  const arm = bones.get('R_Upperarm').rotation;
  assert.ok(Math.abs(arm.x) + Math.abs(arm.z) > 0.3, 'weapon arm fences');
  for (const b of bones.values()) {
    for (const v of Object.values(b.rotation)) assert.ok(Number.isFinite(v));
  }
  // Guard set differs from the swing (two-hand block read).
  const guard = swordOperatorPose({
    characterId: 'q014-luke-skywalker', weaponClass: 'saber', guarding: true,
  });
  driver.apply('sword', 0.016, 1.1, { weaponSide: 'R', sword: { ...guard, guarding: true } });
  assert.ok(Number.isFinite(bones.get('R_Forearm').rotation.x));
});
