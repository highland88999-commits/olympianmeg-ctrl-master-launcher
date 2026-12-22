// tests/saber-combat.test.mjs — lightsaber attack types
// (Merlin, Dec 16 2026): Battlefront II move options mapped to
// crystal styles in the universal combat orb + zombie forms.
// Run: node --test tests/saber-combat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SABER_STYLES, createSaberState, saberAbility, saberDeflect,
  saberExhausted, saberGuardTick, saberParryReady, saberScaledProfile,
  saberStyleFor, saberSwing,
} from '../lib/combat/saber.js';
import { __resetVitalsMemory, vitalsSpendStamina, vitalsNow } from '../lib/vitals/bridge.js';
// Stamina is the universal pool now: reset it per test.

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('eight crystal styles, three abilities each, original names', () => {
  const styles = Object.values(SABER_STYLES);
  assert.equal(styles.length, 8);
  for (const s of styles) {
    assert.equal(s.abilities.length, 3, s.name);
    for (const a of s.abilities) {
      assert.ok(a.cooldownMs > 0 && a.label && a.kind, a.id);
    }
  }
  const kinds = new Set(styles.flatMap((s) => s.abilities.map((a) => a.kind)));
  for (const k of ['throw', 'dash', 'spin', 'push', 'pull', 'grip', 'lightning', 'mind', 'repulse', 'rush']) {
    assert.ok(kinds.has(k), k);
  }
  assert.equal(saberStyleFor({ meta: { saberForge: { crystal: 'frost' } } }).name, 'Tempest');
  assert.equal(saberStyleFor(null).name, 'Guardian');
});

test('combo chain scales up, heavy/jump/parry hit harder, stamina gates', () => {
  __resetVitalsMemory();
  const s = createSaberState(0);
  const scales = [0, 400, 800, 1200].map((t) => saberSwing(s, 'light', t).scale);
  assert.ok(scales[3] > scales[0], 'finisher harder');
  const s2 = createSaberState(0);
  assert.ok(saberSwing(s2, 'heavy', 0).scale > 1.8);
  assert.ok(saberSwing(createSaberState(0), 'jump', 0).scale > 1.4);
  __resetVitalsMemory();
  vitalsSpendStamina(vitalsNow().stamina - 5); // universal pool down to 5
  const s3 = createSaberState(0);
  assert.equal(saberSwing(s3, 'light', 0).ok, false);
  assert.ok(saberExhausted(s3, 100), 'winded at zero stamina');
});

test('guard drains, deflect stamps clash, parry window opens', () => {
  __resetVitalsMemory();
  const s = createSaberState(0);
  const before = s.stamina;
  saberGuardTick(s, true, 1000);
  assert.ok(s.stamina < before, 'guard drains stamina');
  assert.ok(saberDeflect(s, 2000));
  assert.ok(saberParryReady(s, 2100));
  assert.ok(!saberParryReady(s, 3000));
});

test('abilities: cooldown, charges, rage buff, scaled profile', () => {
  __resetVitalsMemory();
  const s = createSaberState(0);
  const tempest = SABER_STYLES.frost;
  assert.ok(saberAbility(s, tempest, 'tempest-spin', 0).ok);
  assert.equal(saberAbility(s, tempest, 'tempest-spin', 1000).ok, false, 'cooldown holds');
  assert.ok(saberAbility(s, tempest, 'tempest-spin', 10000).ok, 'cooldown ends');
  const sage = createSaberState(0);
  for (let i = 0; i < 3; i++) assert.ok(saberAbility(sage, SABER_STYLES.verdant, 'sage-dash', i * 100).ok);
  assert.equal(saberAbility(sage, SABER_STYLES.verdant, 'sage-dash', 400).ok, false, 'charges spent');
  const p = saberScaledProfile({ damage: 28, range: 3, cone: 0.8 }, { scale: 2, rangeM: 22, coneRad: 0.16, kind: 'throw' });
  assert.equal(p.damage, 56); assert.equal(p.range, 22); assert.equal(p.saberMove, 'throw');
});

test('orb wiring: ability orbs, stamina bar, GUARD label, hook casts', () => {
  const hud = read('components/combat/AttackOrbCombat.jsx');
  const hook = read('components/combat/useCombatMode.js');
  assert.ok(hud.includes('saber-stamina') && hud.includes('GUARD') && hud.includes('onSaberAbility'));
  assert.ok(hook.includes('saberAbilityFire') && hook.includes('saberSwing') && hook.includes('airborne'));
});

test('zombie proper forms: face, hands, feet, silhouettes, lunge', () => {
  const scene = read('components/blade-runner/ZombiesScene.jsx');
  for (const mark of ['jaw hanging slack', 'clawed hands', 'slow-heavy', 'Attack lunge', 'shamble hunch']) {
    assert.ok(scene.includes(mark), mark);
  }
});
