// Universal health/shield/stamina/attack (Merlin Dec 21 2026):
// permanent upgrade orbs underground, 30 s rotation, 10/day each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VITALS_TYPES, UPGRADE_DAILY_CAP, UPGRADE_ROTATE_MS, UPGRADE_SPOTS,
  upgradeSpotAt, msToNextRotation, emptyVitals, sanitizeVitals,
  collectUpgrade, damageVitals, healVitals, drainStamina, canSprint,
  tickVitals, respawnVitals, maxHealth, maxShield, maxStamina,
  attackMultiplier, vitalsSummary, dayKeyOf,
} from '../lib/vitals/vitals.js';

const T0 = new Date('2026-12-21T12:00:00').getTime();

test('first shield upgrade grants the shield; later ones raise it permanently', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  assert.equal(maxShield(s), 0);
  const r1 = collectUpgrade(s, 'shield', T0);
  assert.equal(r1.ok, true); assert.equal(r1.firstShield, true);
  assert.equal(maxShield(r1.state), 50);
  assert.equal(r1.state.shield, 50);
  const r2 = collectUpgrade(r1.state, 'shield', T0);
  assert.equal(r2.firstShield, false);
  assert.equal(maxShield(r2.state), 60);
  // permanent: survives sanitize/persist round-trip + respawn
  const back = sanitizeVitals(JSON.parse(JSON.stringify(r2.state)), T0);
  assert.equal(maxShield(back), 60);
  assert.equal(respawnVitals(back, T0).shield, 60);
});

test('health/stamina upgrades raise capacity + regen permanently', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  s = collectUpgrade(s, 'health', T0).state;
  s = collectUpgrade(s, 'stamina', T0).state;
  assert.equal(maxHealth(s), 110);
  assert.equal(maxStamina(s), 110);
  const sum = vitalsSummary(s, T0);
  assert.equal(sum.maxHp, 110); assert.equal(sum.maxStamina, 110);
});

test('mine up to 10/day each type; 11th refused honestly; next day resets', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  for (let i = 0; i < UPGRADE_DAILY_CAP; i++) {
    const r = collectUpgrade(s, 'health', T0);
    assert.equal(r.ok, true); s = r.state;
  }
  assert.equal(s.minedToday.health, 10);
  const refused = collectUpgrade(s, 'health', T0);
  assert.equal(refused.ok, false); assert.equal(refused.reason, 'daily-cap');
  assert.equal(refused.state.upgrades.health, 10); // not eaten, not granted
  // other types still mineable the same day
  assert.equal(collectUpgrade(s, 'attack', T0).ok, true);
  // next local day: ledger resets, permanent levels kept
  const tomorrow = T0 + 24 * 3600 * 1000;
  assert.notEqual(dayKeyOf(tomorrow), dayKeyOf(T0));
  const r = collectUpgrade(s, 'health', tomorrow);
  assert.equal(r.ok, true); assert.equal(r.minedToday, 1); assert.equal(r.level, 11);
});

test('attack boost: +2% permanent each, +100% cap derived', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  assert.equal(attackMultiplier(s), 1);
  s = collectUpgrade(s, 'attack', T0).state;
  assert.ok(Math.abs(attackMultiplier(s) - 1.02) < 1e-9);
  const capped = sanitizeVitals({ ...emptyVitals(), upgrades: { health: 0, shield: 0, stamina: 0, attack: 50 }, day: dayKeyOf(T0) }, T0);
  assert.equal(attackMultiplier(capped), 2);
  const refused = collectUpgrade(capped, 'attack', T0);
  assert.equal(refused.ok, false); assert.equal(refused.reason, 'attack-cap');
});

test('damage: shield absorbs first, then health; death flagged', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  s = collectUpgrade(s, 'shield', T0).state; // shield 50/50
  const r = damageVitals(s, 70, T0);
  assert.equal(r.absorbed, 50); assert.equal(r.hpDamage, 20);
  assert.equal(r.state.shield, 0); assert.equal(r.state.hp, 80); assert.equal(r.dead, false);
  const kill = damageVitals(r.state, 999, T0);
  assert.equal(kill.dead, true); assert.equal(kill.state.hp, 0);
  const healed = healVitals(kill.state, 30, T0);
  assert.equal(healed.state.hp, 30);
});

test('sprint drains stamina, exhaustion locks sprint until recovery', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  s = drainStamina(s, 5, T0); // 10/s derived
  assert.equal(s.stamina, 50); assert.equal(canSprint(s), true);
  s = drainStamina(s, 10, T0);
  assert.equal(s.stamina, 0); assert.equal(s.exhausted, true); assert.equal(canSprint(s), false);
  // regen after 1 s delay; exhausted clears at 20
  s = tickVitals(s, 1, T0 + 500);
  assert.equal(s.stamina, 0); // still inside delay
  s = tickVitals(s, 2, T0 + 2000);
  assert.ok(s.stamina >= 20); assert.equal(s.exhausted, false);
});

test('regen: shield after 5s, health after 8s, upgrades speed both', () => {
  let s = sanitizeVitals(emptyVitals(), T0);
  s = collectUpgrade(s, 'shield', T0).state;
  s = damageVitals(s, 60, T0).state; // shield 0, hp 90
  s = tickVitals(s, 1, T0 + 4000);
  assert.equal(s.shield, 0); assert.equal(s.hp, 90);
  s = tickVitals(s, 1, T0 + 6000);
  assert.ok(s.shield > 0); assert.equal(s.hp, 90); // health delay longer
  s = tickVitals(s, 1, T0 + 9000);
  assert.ok(s.hp > 90);
});

test('orbs: underground Super Speed area, distinct spots, rotate every 30s', () => {
  const superSpeedSpots = [[12, 30], [-18, 45], [25, -10], [-30, -25], [0, 70]];
  for (const type of VITALS_TYPES) {
    for (const spot of UPGRADE_SPOTS[type]) {
      assert.ok(spot[1] < -500, `${type} underground`);
      assert.ok(!superSpeedSpots.some(([x, z]) => x === spot[0] && z === spot[2]), `${type} not on a Super Speed spot`);
    }
    const a = upgradeSpotAt(type, T0);
    const b = upgradeSpotAt(type, T0 + UPGRADE_ROTATE_MS);
    assert.notDeepEqual(a, b, `${type} moves after 30s`);
    assert.equal(upgradeSpotAt(type, T0 + 1000).join(), a.join(), `${type} holds within the window`);
  }
  // no two types share a spot at the same moment
  for (let k = 0; k < 10; k++) {
    const seen = new Set(VITALS_TYPES.map((t) => upgradeSpotAt(t, T0 + k * UPGRADE_ROTATE_MS).join()));
    assert.equal(seen.size, 4);
  }
  assert.ok(msToNextRotation(T0) > 0 && msToNextRotation(T0) <= UPGRADE_ROTATE_MS);
});

test('wiring pins: HUD root, engine orbs, ATTACK multiplier, damage hosts', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(read('app/layout.jsx'), /<VitalsHud \/>/);
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  assert.match(engine, /upgradeSpotAt\(type\)/);
  assert.match(engine, /MirroredRepeatWrapping/);
  assert.match(engine, /PERMANENT UP/);
  assert.match(engine, /onCollectUpgrade/);
  const combat = read('components/combat/useCombatMode.js');
  assert.match(combat, /permanentAttackMultiplier\(\)/);
  assert.match(read('app/skyscraper/components/HamunaptraUniverseScene.jsx'), /damagePlayer\(8\)/);
  // Localized HP deleted (Merlin Dec 21): hosts call the bridge
  // directly, no local pool + event mirror double-count.
  assert.match(read('app/enyo/page.jsx'), /vitalsDamage\(res\.damage\)/);
  assert.match(read('app/hawkins/engine.js'), /vitalsDamage\(n\)/);
  assert.match(read('app/excalibur/scene.js'), /vitalsDamage\(8\)/);
  assert.doesNotMatch(read('app/enyo/page.jsx'), /player\.hp/);
  assert.match(read('lib/world/walk-controls.js'), /olympus:vitals-sprint/);
  assert.match(read('lib/vitals/store.js'), /preferences: \{ vitals: state \}/);
});
