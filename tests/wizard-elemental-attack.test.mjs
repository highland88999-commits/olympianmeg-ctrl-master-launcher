// tests/wizard-elemental-attack.test.mjs — WIZARD ANY-WEAPON
// ELEMENTAL + STAFF ORBS + POISON DRAIN (Merlin Dec 23 2026):
// "When wizards attack with any weapon, they cast elemental
// damage. Staffs shoot elemental orbs that cause severe
// damage. Poison slowly takes health, configure element type
// and effect." Elements = the multiverse orbs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ELEMENT_EFFECTS, applyElementalEffect, clearElementalEffects,
  describeElementEffect, elementalEffectFor, elementalModifiers,
  hasElementalEffect, tickElementalEffects,
} from '../lib/combat/elemental-effects.js';
import {
  ATTUNEMENT_DEFS, ATTUNEMENT_ELEMENTS,
} from '../lib/combat/elemental-attunement.js';
import {
  STAFF_ORB_LAW, WIZARD_ELEMENTAL_DAMAGE_FRAC,
  isWizardStaffAttack, stampWizardElementalAttack,
  wizardElementalSummary,
} from '../lib/characters/wizard-elemental.js';
import { handlingProfile } from '../lib/combat/martial-arts.js';
import {
  creatureVitalsFor, damageCreature, respawnCreature, tickCreature,
} from '../lib/combat/creature-vitals.js';
import { fireIntervalMs } from '../lib/combat/core.js';
import {
  ELEMENTAL_ORB_WRAP_SPECS, elementalOrbWrapSpec, projectileWrapSpec,
} from '../lib/combat/projectile-wraps.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };
const eq = (a, b, msg) => { assert.equal(a, b, msg); n += 1; };

// --- Element type + effect configured for every multiverse orb
eq(Object.keys(ELEMENT_EFFECTS).length, 7, 'all 7 multiverse elements configured');
for (const el of ATTUNEMENT_ELEMENTS) {
  const cfg = elementalEffectFor(el);
  ok(cfg, `${el} has a configured effect`);
  eq(cfg.element, el, `${el} config names its element`);
  ok(cfg.label && cfg.describe.length > 20, `${el} effect labelled + described`);
  ok(cfg.durationMs > 0 && cfg.tickMs > 0 && cfg.maxStacks >= 1, `${el} timing sane`);
  ok(describeElementEffect(el).includes(ATTUNEMENT_DEFS[el].label), `${el} describe line`);
  eq(ELEMENTAL_ORB_WRAP_SPECS[el].accent, ATTUNEMENT_DEFS[el].color,
    `${el} orb wrap wears the orb colour`);
}
eq(elementalEffectFor('plasma'), null, 'unknown element honestly has no effect');
eq(describeElementEffect('plasma'), null, 'unknown element no describe');

// --- Poison slowly takes health (Merlin's ruling) ---
const poison = ELEMENT_EFFECTS.poison;
eq(poison.kind, 'dot', 'poison is a drain, not a burst');
ok(poison.bypassShield, 'venom takes health past the shield');
ok(poison.durationMs >= 8000, 'poison drain is SLOW (long duration)');
ok(poison.dotFracOfHit / (poison.durationMs / 1000) <= 0.11,
  'poison per-second drain is slow');
ok(ELEMENT_EFFECTS.fire.durationMs < poison.durationMs, 'fire burns faster than poison');
eq(ELEMENT_EFFECTS.lightning.chainFrac, 0.5, 'lightning chains at half (Excalibur fraction)');
ok(ELEMENT_EFFECTS.frost.moveSlowFrac > 0, 'frost slows movement');
ok(ELEMENT_EFFECTS.shadow.damageDealtMult < 1, 'shadow weakens');
ok(ELEMENT_EFFECTS.sand.accuracyMult < 1, 'sand blinds');
eq(ELEMENT_EFFECTS.acid.shieldMult, 2, 'acid melts shields double');

// Venom ticking on a creature: health falls slowly, shield untouched.
{
  const c = creatureVitalsFor({ species: 'demogorgon' });
  c.id = 'test-venom';
  const hp0 = c.hp; const shield0 = c.shield;
  ok(shield0 > 0, 'demogorgon carries a shield for the bypass proof');
  const verdict = applyElementalEffect(c, 'poison', { hitDamage: 40, now: 1000 });
  ok(verdict.applied && verdict.stacks === 1, 'venom applied');
  tickCreature(c, 0.5, 1500);
  eq(c.hp, hp0, 'no drain before the first slow tick');
  tickCreature(c, 0.5, 2000);
  ok(c.hp < hp0, 'first venom tick took health');
  eq(c.shield, shield0, 'venom bypassed the shield');
  const perTick = hp0 - c.hp;
  ok(perTick <= 40 * 0.11, `slow tick (${perTick}) not a burst`);
  for (let t = 3000; t <= 9000; t += 1000) tickCreature(c, 1, t);
  ok(Math.abs((hp0 - c.hp) - 40 * poison.dotFracOfHit) < 0.01,
    'full drain = configured fraction of the hit');
  ok(!hasElementalEffect(c, 'poison', 9500), 'venom expires');
  // Stacks + refresh + cap.
  applyElementalEffect(c, 'poison', { hitDamage: 40, now: 20000 });
  applyElementalEffect(c, 'poison', { hitDamage: 40, now: 21000 });
  const third = applyElementalEffect(c, 'poison', { hitDamage: 40, now: 22000 });
  eq(third.stacks, 3, 'venom stacks');
  eq(applyElementalEffect(c, 'poison', { hitDamage: 40, now: 23000 }).stacks, 3,
    'venom stack cap holds');
  respawnCreature(c);
  eq(c.hp, c.maxHp, 'respawn refills');
  ok(!hasElementalEffect(c, 'poison', 24000), 'respawn stands clean of venom');
}
// Drain can kill; dead targets take no new effects.
{
  const c = creatureVitalsFor({ species: 'rat' });
  applyElementalEffect(c, 'poison', { hitDamage: 100, now: 0 });
  for (let t = 1000; t <= 8000 && !c.dead; t += 1000) tickCreature(c, 1, t);
  ok(c.dead && c.hp === 0, 'slow venom can finish a target');
  eq(applyElementalEffect(c, 'fire', { hitDamage: 10, now: 9000 }).applied, false,
    'dead target takes no effect');
}
// Acid melts shields double; frost/shadow/sand modifiers read.
{
  const c = creatureVitalsFor({ species: 'demogorgon' });
  const shield0 = c.shield;
  damageCreature(c, 10, 1000, null, { shieldMult: 2 });
  eq(c.shield, shield0 - 20, 'acid shieldMult eats double shield');
  applyElementalEffect(c, 'frost', { hitDamage: 20, now: 1000 });
  applyElementalEffect(c, 'shadow', { hitDamage: 20, now: 1000 });
  applyElementalEffect(c, 'sand', { hitDamage: 20, now: 1000 });
  const mods = elementalModifiers(c, 1500);
  ok(mods.moveSlowFrac >= 0.35, 'chill slows');
  ok(mods.damageDealtMult < 1 && mods.accuracyMult < 1, 'drain + grit-blind read');
  eq(mods.active.length, 3, 'three live effects listed');
  const neutral = elementalModifiers({}, 1500);
  eq(neutral.damageDealtMult, 1, 'no effects = neutral, never a tax');
  clearElementalEffects(c);
  eq(elementalModifiers(c, 1500).active.length, 0, 'cleanse wipes effects');
  const events = tickElementalEffects({ elementalEffects: {} }, 0);
  eq(events.length, 0, 'empty bag ticks empty');
}

// --- Any weapon in a wizard's hands casts elemental damage ---
const blade = { equipped: true, name: 'Sword', weaponClass: 'blade', hand: 'melee', damage: 20, range: 3.2, cone: 0.85, spendsAmmo: false };
{
  const stamped = stampWizardElementalAttack(blade, 'wizard'); // Grey Pilgrim fire/lightning
  eq(stamped.element, 'fire', 'wizard blade casts fire');
  eq(stamped.secondaryElement, 'lightning', 'undertow rides along');
  ok(stamped.damage > blade.damage, 'elemental portion adds damage');
  ok(Math.abs(stamped.elementalDamage - 20 * WIZARD_ELEMENTAL_DAMAGE_FRAC) < 1e-9,
    'elemental portion is the configured fraction');
  eq(stamped.elemental.effect.effectId, 'burn', 'configured effect stamped for the host');
  eq(stamped.hand, 'melee', 'blade stays a blade');
  eq(blade.damage, 20, 'input profile never mutated');
}
for (const cls of ['firearm', 'bow', 'spear', 'blunt', 'saber', 'cane', 'native']) {
  const p = { equipped: true, weaponClass: cls, hand: 'ranged', damage: 20, range: 30, cone: 0.4, spendsAmmo: true };
  const stamped = stampWizardElementalAttack(p, 'q016-emperor-palpatine');
  eq(stamped.element, 'lightning', `wizard ${cls} casts lightning`);
  ok(stamped.damage > 20, `wizard ${cls} damage carries the element`);
}
// Poison wizard: Yaga-Vey / Chucky / Candyman cast venom.
eq(stampWizardElementalAttack(blade, 'x-b4-67').elemental.effect.effectId, 'venom',
  'Yaga-Vey weapon casts venom');
eq(stampWizardElementalAttack(blade, 'q007-chucky').element, 'poison',
  'Chucky weapon casts poison');
// Non-wizards honestly cast nothing; utility casts nothing.
eq(stampWizardElementalAttack(blade, 'q002-jason-voorhees'), blade,
  'non-wizard profile unchanged');
eq(stampWizardElementalAttack(blade, null), blade, 'no character, no cast');
const portal = { equipped: true, weaponClass: 'native', damage: 0, utility: true };
eq(stampWizardElementalAttack(portal, 'wizard'), portal, 'utility weapon casts nothing');
const unequipped = { equipped: false, weaponClass: null, damage: 20 };
eq(stampWizardElementalAttack(unequipped, 'wizard'), unequipped,
  'unequipped native is not a weapon cast');

// --- Staffs shoot elemental orbs, severe damage ---
const staff = { equipped: true, name: 'Wizard Staff', weaponClass: 'staff', hand: 'melee', damage: 15, range: 3.6, cone: 0.85, spendsAmmo: false };
{
  ok(isWizardStaffAttack(staff, 'wizard'), 'wizard staff is an orb caster');
  ok(!isWizardStaffAttack(staff, 'q002-jason-voorhees'), 'non-wizard staff stays melee');
  const orb = stampWizardElementalAttack(staff, 'wizard');
  eq(orb.hand, 'ranged', 'staff orb is ranged, not a swing');
  eq(orb.range, STAFF_ORB_LAW.rangeM, 'orb range from the law');
  ok(orb.range > 30, 'orb flies far past melee reach');
  eq(orb.projectileKind, 'elemental-orb', 'orb projectile kind');
  eq(orb.orb.element, 'fire', 'orb wears the wizard element');
  eq(orb.orb.color, ATTUNEMENT_DEFS.fire.color, 'orb colour is the element colour');
  ok(orb.orb.severe && orb.weaponDamage >= 40,
    `severe damage floor (weaponDamage ${orb.weaponDamage})`);
  ok(orb.damage > orb.weaponDamage, 'elemental portion rides the orb too');
  eq(orb.spendsAmmo, false, 'the cast is endless, no ammo');
  eq(fireIntervalMs(orb), STAFF_ORB_LAW.intervalMs, 'cast beat honoured');
  const yagaOrb = stampWizardElementalAttack(staff, 'x-b4-67');
  eq(yagaOrb.orb.element, 'poison', 'Yaga-Vey staff shoots poison orbs');
  eq(yagaOrb.elemental.effect.effectId, 'venom', 'poison orb lands the slow drain');
  const bigStaff = stampWizardElementalAttack({ ...staff, damage: 30 }, 'wizard');
  eq(bigStaff.weaponDamage, 30 * STAFF_ORB_LAW.damageMult, 'stronger staff, stronger orb');
}
// Handling teaches it; summary carries the effect config.
{
  const staffEntry = { kind: 'weapon', name: 'Wizard Staff', meta: { weaponClass: 'staff', damage: 15 } };
  const h = handlingProfile(staffEntry, 'wizard');
  ok(h.staffOrb && h.mode === 'ranged' && h.boom, 'handling: wizard staff = orb caster');
  ok(h.teach.includes('elemental orbs'), 'handling teaches the orb cast');
  const bladeEntry = { kind: 'weapon', name: 'Sword', meta: { weaponClass: 'blade', damage: 20 } };
  const hb = handlingProfile(bladeEntry, 'wizard');
  eq(hb.element, 'fire', 'handling: wizard blade carries fire');
  ok(hb.teach.includes('elemental power'), 'handling teaches the cast');
  const hj = handlingProfile(bladeEntry, 'q002-jason-voorhees');
  ok(!hj.element, 'handling: Jason blade carries nothing');
  const summary = wizardElementalSummary('x-b4-67');
  eq(summary.effect.effectId, 'venom', 'summary carries configured effect');
  ok(summary.effectLabel.includes('slowly takes health'), 'summary says poison drains slowly');
}
eq(projectileWrapSpec('elemental-orb').label, 'Elemental orb', 'orb wrap spec exists');
eq(elementalOrbWrapSpec('poison').accent, ATTUNEMENT_DEFS.poison.color, 'poison orb wrap colour');
eq(elementalOrbWrapSpec('plasma').label, 'Elemental orb', 'unknown element orb falls back honestly');

// --- Wiring pins: one stamp place, flagship host lands + ticks ---
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const useCombat = read('components/combat/useCombatMode.js');
ok(useCombat.includes('stampWizardElementalAttack'), 'useCombatMode stamps wizard casts');
eq((useCombat.match(/stampWizard\(stampAttunement/g) || []).length, 2,
  'FIRE + saber abilities both cast');
const page = read('app/skyscraper/page.jsx');
ok(page.includes('applyElementalEffect(best.d'), 'skyscraper lands the effect on hit');
ok(page.includes('tickCreature(copy'), 'skyscraper ticks the drain');
ok(page.includes('profile.elemental.staffOrb'), 'skyscraper orb fx for staff casts');
const panel = read('components/backpack/ElementalAttunementPanel.jsx');
ok(panel.includes('Any weapon you attack with casts'), 'backpack panel teaches the cast');
ok(panel.includes('shoots severe'), 'backpack panel teaches staff orbs');

console.log(`wizard-elemental-attack PASS ${n}`);
