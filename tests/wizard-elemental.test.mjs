// tests/wizard-elemental.test.mjs — WIZARD ELEMENTAL POWERS
// (Merlin Dec 23 2026): the seven elements assigned to wizard
// characters only, innate primary leading aura + multiplier,
// earned-orb ledger untouched and honestly displayed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WIZARD_ELEMENTAL_ASSIGNMENTS, WIZARD_CHARACTER_IDS,
  wizardElementalFor, isWizardCharacter, wizardElementalSummary,
  wizardAttunementState, wizardAuraFor,
  effectiveAttunementForCharacter, effectiveAttunementSummary,
} from '../lib/characters/wizard-elemental.js';
import {
  ATTUNEMENT_ELEMENTS, attunementDamageMultiplier, emptyAttunement,
} from '../lib/combat/elemental-attunement.js';
import { CHARACTERS } from '../lib/characters/roster.js';
import { getEmbodiment } from '../lib/characters/embodiment.js';
import { getExtensionCharacter } from '../lib/earth/earth-characters.js';
import { builtinWeaponFor, handlingProfile } from '../lib/combat/martial-arts.js';
import { travellerAbility } from '../lib/characters/travelling-embodiment.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('every assignment is a real element pair with a named power', () => {
  assert.ok(WIZARD_CHARACTER_IDS.length >= 20);
  const primaries = new Set();
  for (const a of Object.values(WIZARD_ELEMENTAL_ASSIGNMENTS)) {
    assert.ok(ATTUNEMENT_ELEMENTS.includes(a.primary), a.characterId);
    assert.ok(ATTUNEMENT_ELEMENTS.includes(a.secondary), a.characterId);
    assert.notEqual(a.primary, a.secondary, a.characterId);
    assert.ok(a.power && a.why && a.kind && a.name, a.characterId);
    primaries.add(a.primary);
  }
  // All seven elements are somebody's primary power.
  assert.deepEqual([...primaries].sort(), [...ATTUNEMENT_ELEMENTS].sort());
});

test('literal wizards and magic wielders carry their elements', () => {
  assert.equal(wizardElementalFor('wizard').primary, 'fire');
  assert.equal(wizardElementalFor('x-me-wizard').primary, 'fire');
  assert.equal(wizardElementalFor('white-wizard').primary, 'frost');
  assert.equal(wizardElementalFor('x-b4-51').primary, 'acid');
  assert.equal(wizardElementalFor('x-b4-62').primary, 'sand');
  assert.equal(wizardElementalFor('x-b4-67').primary, 'poison');
  assert.equal(wizardElementalFor('q016-emperor-palpatine').primary, 'lightning');
  assert.equal(wizardElementalFor('q015-yoda').primary, 'sand');
  assert.equal(wizardElementalFor('q047-vecna').primary, 'shadow');
  assert.equal(wizardElementalFor('q045-eleven').primary, 'lightning');
  assert.equal(wizardElementalFor('x-hawkins-eleven').primary, 'lightning');
  assert.equal(wizardElementalFor('q007-chucky').primary, 'poison');
});

test('non-wizards honestly carry no elemental power', () => {
  for (const id of [
    'q002-jason-voorhees', 'q003-michael-myers', 'q006-ghostface',
    'q011-xenomorph', 'q020-neo', 'q033-hulk', 'q035-wolverine',
    'q036-thanos', 'q037-iron-man', 'q044-eddie-munson',
    'x-me-ranger', 'x-b4-58', null, undefined, 'nope',
  ]) {
    assert.equal(wizardElementalFor(id), null, String(id));
    assert.equal(isWizardCharacter(id), false, String(id));
    assert.equal(wizardAuraFor(id), null, String(id));
  }
});

test('roster and Earth-extension ids in the register all exist', () => {
  const rosterIds = new Set(CHARACTERS.map((c) => c.id));
  for (const id of WIZARD_CHARACTER_IDS) {
    if (id.startsWith('q')) assert.ok(rosterIds.has(id), id);
    if (id.startsWith('x-')) assert.ok(getExtensionCharacter(id), id);
  }
  // Extension records carry the assignment for pickers.
  assert.equal(getExtensionCharacter('x-me-wizard').elemental.primary, 'fire');
  assert.equal(getExtensionCharacter('x-b4-67').elemental.primary, 'poison');
  assert.equal(getExtensionCharacter('x-me-ranger').elemental, null);
});

test('embodiment and traveller ability expose the assignment', () => {
  const palpatine = getEmbodiment('q016-emperor-palpatine');
  assert.equal(palpatine.wizardElemental.primary, 'lightning');
  assert.match(palpatine.wizardElemental.label, /Lightning/);
  assert.equal(getEmbodiment('q002-jason-voorhees').wizardElemental, null);
  const ability = travellerAbility('q015-yoda');
  assert.equal(ability.wizardElemental.primary, 'sand');
  assert.equal(ability.elementalAura.primary.element, 'sand');
  assert.equal(travellerAbility('q035-wolverine').wizardElemental, null);
});

test('innate wizard power leads aura and multiplier with no orbs', () => {
  const effective = effectiveAttunementForCharacter(
    emptyAttunement(), 'q016-emperor-palpatine');
  assert.equal(effective.primary, 'lightning');
  assert.equal(effective.secondary, 'shadow');
  // Primary matching, secondary (shadow) opposing: 1.25 x 0.875.
  assert.equal(attunementDamageMultiplier(effective, 'lightning'), 1.25 * 0.875);
  // Primary opposing, secondary matching: 0.75 x 1.125.
  assert.equal(attunementDamageMultiplier(effective, 'shadow'), 0.75 * 1.125);
  const summary = effectiveAttunementSummary(
    emptyAttunement(), 'q016-emperor-palpatine');
  assert.equal(summary.aura.label, 'Lightning + Shadow attuned');
  assert.equal(summary.wizard.power, 'Force lightning');
  // Honest ledger: innate power is not dressed up as orbs earned.
  assert.equal(summary.totalEarned, 0);
  assert.equal(summary.rows.find((r) => r.element === 'lightning').earned, 0);
  assert.equal(summary.rows.find((r) => r.element === 'lightning').innate, true);
  assert.equal(summary.secondaryProgress.earned, 0);
});

test('earned attunement rides underneath the wizard primary', () => {
  const account = {
    v: 1,
    earned: { fire: 25, frost: 3 },
    primary: 'fire', secondary: 'frost', updatedAt: 7,
  };
  const effective = effectiveAttunementForCharacter(account, 'q015-yoda');
  assert.equal(effective.primary, 'sand');
  assert.equal(effective.secondary, 'fire');
  const same = effectiveAttunementForCharacter(
    { ...account, primary: 'sand', secondary: 'fire' }, 'q015-yoda');
  assert.equal(same.primary, 'sand');
  assert.equal(same.secondary, 'fire');
  // Non-wizard: account unchanged.
  const plain = effectiveAttunementForCharacter(account, 'q035-wolverine');
  assert.equal(plain.primary, 'fire');
  assert.equal(plain.secondary, 'frost');
  assert.equal(plain.earned.fire, 25);
});

test('wizard builtin strike carries the element', () => {
  const yoda = builtinWeaponFor('q015-yoda');
  assert.equal(yoda.element, 'sand');
  assert.equal(yoda.kind, 'ranged');
  assert.match(yoda.label, /Swamp master/);
  const freddy = builtinWeaponFor('q001-freddy-krueger');
  assert.equal(freddy.part, 'claws');
  assert.equal(freddy.element, 'shadow');
  const palpatine = builtinWeaponFor('q016-emperor-palpatine');
  assert.equal(palpatine.label, 'Force lightning');
  assert.equal(palpatine.element, 'lightning');
  assert.equal(builtinWeaponFor('q035-wolverine').element, undefined);
  assert.match(handlingProfile(null, 'q015-yoda').teach, /Sand/);
});

test('wiring: store, travelling aura, backpack panel, Earth picker', () => {
  const store = read('../lib/combat/elemental-attunement-store.js');
  assert.match(store, /effectiveAttunementForCharacter/);
  assert.match(store, /currentWizardElemental/);
  assert.match(store, /olympus\.profileCharacterId/);
  const travelling = read('../lib/characters/travelling-embodiment.js');
  assert.match(travelling, /effectiveAttunementForCharacter\(sanitizeAttunement\(raw\), currentId\)/);
  assert.match(travelling, /wizardElemental/);
  const panel = read('../components/backpack/ElementalAttunementPanel.jsx');
  assert.match(panel, /currentWizardElemental/);
  assert.match(panel, /innate/);
  const picker = read('../components/EarthExtensionPicker.jsx');
  assert.match(picker, /c\.elemental/);
  const state = wizardAttunementState('wizard');
  assert.equal(state.primary, 'fire');
  assert.equal(wizardElementalSummary('wizard').label.includes('Fire'), true);
});
