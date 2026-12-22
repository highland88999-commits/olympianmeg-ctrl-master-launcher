// tests/elemental-attunement.test.mjs — ELEMENTAL ATTUNEMENT
// (Merlin approved, Dec 22 2026): earned Monsterverse orb =
// permanent attunement, one primary, secondary unlocked later,
// aura/abilities travel every world, backpack shows it, matching
// element stronger / opposing weaker. Pins the pure law
// (lib/combat/elemental-attunement.js), its separation from the
// spendable Hollow Earth wallet, and the wiring anchors
// (backpack panel, stats HUD, combat profile, ui-state route,
// travelling aura ring).
// Run: node --test tests/elemental-attunement.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ATTUNEMENT_DEFS, ATTUNEMENT_ELEMENTS, ATTUNEMENT_MULTIPLIERS,
  OPPOSITE_ELEMENT, SECONDARY_UNLOCK_TOTAL_EARNED,
  attunementBreakdown, attunementDamageMultiplier, attunementSummary,
  attunedDamage, auraFor, earnAttunement, elementRelation,
  emptyAttunement, equipPrimary, equipSecondary, isUnlocked,
  mergeAttunement, sanitizeAttunement, secondaryProgress,
  secondaryUnlocked, totalEarned, unlockedElements,
} from '../lib/combat/elemental-attunement.js';
import { ORB_ELEMENTS, createWallet, addOrb, spendOrbs } from '../app/hollow-earth/elemental-orbs.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

function earn(state, element, count = 1, now = 1000) {
  const v = earnAttunement(state, element, count, now);
  assert.equal(v.ok, true, `earn ${element}`);
  return v.state;
}

test('element table mirrors the Hollow Earth orb wallet exactly', () => {
  assert.deepEqual([...ATTUNEMENT_ELEMENTS],
    ['acid', 'fire', 'lightning', 'poison', 'shadow', 'sand', 'frost']);
  for (const el of ATTUNEMENT_ELEMENTS) {
    assert.equal(ATTUNEMENT_DEFS[el].label, ORB_ELEMENTS[el].label, el);
    assert.equal(ATTUNEMENT_DEFS[el].icon, ORB_ELEMENTS[el].icon, el);
    assert.equal(ATTUNEMENT_DEFS[el].color, ORB_ELEMENTS[el].color, el);
    assert.equal(ATTUNEMENT_DEFS[el].hex, ORB_ELEMENTS[el].hex, el);
  }
});

test('first orb unlocks forever and auto-equips primary; later orbs only grow lifetime', () => {
  const first = earnAttunement(emptyAttunement(), 'fire', 1, 100);
  assert.equal(first.ok, true);
  assert.equal(first.firstUnlock, true);
  assert.equal(first.autoEquipped, true);
  assert.equal(first.state.primary, 'fire');
  assert.equal(isUnlocked(first.state, 'fire'), true);
  assert.equal(isUnlocked(first.state, 'frost'), false);

  const more = earnAttunement(first.state, 'fire', 4, 200);
  assert.equal(more.firstUnlock, false);
  assert.equal(more.autoEquipped, false);
  assert.equal(more.state.earned.fire, 5);
  assert.equal(totalEarned(more.state), 5);
  assert.deepEqual(unlockedElements(more.state), ['fire']);
});

test('lifetime earned is separate from the spendable wallet — spending never un-attunes', () => {
  // Same collect event feeds both ledgers; spending the wallet
  // to zero leaves the attunement untouched.
  let wallet = createWallet();
  let attunement = emptyAttunement();
  for (let i = 0; i < 5; i += 1) {
    wallet = addOrb(wallet, 'acid');
    attunement = earn(attunement, 'acid');
  }
  wallet = spendOrbs(wallet, 5);
  assert.equal(wallet.acid, 0);
  assert.equal(attunement.earned.acid, 5);
  assert.equal(isUnlocked(attunement, 'acid'), true);
  assert.equal(attunement.primary, 'acid');
});

test('earn refuses unknown elements and non-positive counts, state unchanged', () => {
  const base = earn(emptyAttunement(), 'sand');
  for (const [el, n] of [['water', 1], [null, 1], ['fire', 0], ['fire', -3]]) {
    const v = earnAttunement(base, el, n, 500);
    assert.equal(v.ok, false, `${el}/${n}`);
    assert.deepEqual(v.state, sanitizeAttunement(base));
  }
});

test('secondary slot unlocks at the derived threshold, exactly once flagged', () => {
  let s = earn(emptyAttunement(), 'fire', SECONDARY_UNLOCK_TOTAL_EARNED - 1);
  assert.equal(secondaryUnlocked(s), false);
  assert.deepEqual(secondaryProgress(s), {
    earned: SECONDARY_UNLOCK_TOTAL_EARNED - 1,
    needed: SECONDARY_UNLOCK_TOTAL_EARNED,
    remaining: 1,
    unlocked: false,
  });
  const crossing = earnAttunement(s, 'frost', 1, 2000);
  assert.equal(crossing.secondaryJustUnlocked, true);
  s = crossing.state;
  assert.equal(secondaryUnlocked(s), true);
  assert.equal(earnAttunement(s, 'frost', 1, 3000).secondaryJustUnlocked, false);
  // Derived number pinned for Merlin to ratify/retune in one place.
  assert.equal(SECONDARY_UNLOCK_TOTAL_EARNED, 20);
});

test('equip primary: locked refused, swap with secondary, clear works', () => {
  let s = earn(emptyAttunement(), 'fire', 10);
  s = earn(s, 'frost', 10); // 20 total: secondary slot open
  assert.equal(equipPrimary(s, 'acid').reason, 'locked');
  assert.equal(equipPrimary(s, 'water').reason, 'unknown-element');
  s = equipSecondary(s, 'frost').state;
  assert.equal(s.secondary, 'frost');
  const swapped = equipPrimary(s, 'frost');
  assert.equal(swapped.ok, true);
  assert.equal(swapped.state.primary, 'frost');
  assert.equal(swapped.state.secondary, 'fire'); // swapped, not dropped
  const cleared = equipPrimary(swapped.state, null);
  assert.equal(cleared.state.primary, null);
  assert.equal(cleared.state.secondary, 'fire');
});

test('equip secondary: slot gate, element gate, same-as-primary refused', () => {
  let s = earn(emptyAttunement(), 'fire', 3);
  s = earn(s, 'sand', 3); // 6 total, slot still locked
  assert.equal(equipSecondary(s, 'sand').reason, 'secondary-locked');
  s = earn(s, 'fire', 14); // 20 total
  assert.equal(equipSecondary(s, 'acid').reason, 'locked');
  assert.equal(equipSecondary(s, 'fire').reason, 'same-as-primary');
  assert.equal(equipSecondary(s, 'water').reason, 'unknown-element');
  const ok = equipSecondary(s, 'sand');
  assert.equal(ok.ok, true);
  assert.equal(ok.state.secondary, 'sand');
  assert.equal(equipSecondary(ok.state, null).state.secondary, null);
});

test('opposite pairs are symmetric; poison has none (derived, flagged)', () => {
  assert.equal(OPPOSITE_ELEMENT.fire, 'frost');
  assert.equal(OPPOSITE_ELEMENT.lightning, 'shadow');
  assert.equal(OPPOSITE_ELEMENT.acid, 'sand');
  assert.equal(OPPOSITE_ELEMENT.poison, null);
  for (const el of ATTUNEMENT_ELEMENTS) {
    const opp = OPPOSITE_ELEMENT[el];
    if (opp) assert.equal(OPPOSITE_ELEMENT[opp], el, el);
  }
  assert.equal(elementRelation('fire', 'fire'), 'matching');
  assert.equal(elementRelation('fire', 'frost'), 'opposing');
  assert.equal(elementRelation('fire', 'sand'), 'neutral');
  assert.equal(elementRelation('poison', 'acid'), 'neutral');
  assert.equal(elementRelation('fire', null), null);
  assert.equal(elementRelation(null, 'fire'), null);
});

test('damage: matching stronger, opposing weaker, secondary half strength', () => {
  let s = earn(emptyAttunement(), 'fire', 10);
  s = earn(s, 'lightning', 10);
  s = equipSecondary(s, 'lightning').state; // primary fire, secondary lightning
  assert.equal(attunementDamageMultiplier(s, 'fire'), ATTUNEMENT_MULTIPLIERS.primaryMatching);
  assert.equal(attunementDamageMultiplier(s, 'frost'), ATTUNEMENT_MULTIPLIERS.primaryOpposing);
  assert.equal(attunementDamageMultiplier(s, 'lightning'), ATTUNEMENT_MULTIPLIERS.secondaryMatching);
  assert.equal(attunementDamageMultiplier(s, 'shadow'), ATTUNEMENT_MULTIPLIERS.secondaryOpposing);
  assert.equal(attunementDamageMultiplier(s, 'sand'), 1);
  // Derived numbers pinned.
  assert.equal(ATTUNEMENT_MULTIPLIERS.primaryMatching, 1.25);
  assert.equal(ATTUNEMENT_MULTIPLIERS.primaryOpposing, 0.75);
  assert.equal(ATTUNEMENT_MULTIPLIERS.secondaryMatching, 1.125);
  assert.equal(ATTUNEMENT_MULTIPLIERS.secondaryOpposing, 0.875);
  assert.equal(attunedDamage(20, s, 'fire'), 25);
  assert.equal(attunedDamage(20, s, 'frost'), 15);
  assert.equal(attunedDamage(0, s, 'fire'), 0);
  const bd = attunementBreakdown(s, 'frost');
  assert.equal(bd.primary.relation, 'opposing');
  assert.equal(bd.secondary.relation, 'neutral');
  assert.equal(bd.multiplier, 0.75);
});

test('no known target element or no attunement is exactly neutral', () => {
  const s = earn(emptyAttunement(), 'fire', 5);
  for (const target of [null, undefined, 'water', '']) {
    assert.equal(attunementDamageMultiplier(s, target), 1, String(target));
  }
  assert.equal(attunementDamageMultiplier(emptyAttunement(), 'fire'), 1);
  assert.equal(attunementDamageMultiplier(null, 'fire'), 1);
});

test('sanitize enforces invariants and never throws on junk', () => {
  assert.deepEqual(sanitizeAttunement(null), emptyAttunement());
  assert.deepEqual(sanitizeAttunement('junk'), emptyAttunement());
  const s = sanitizeAttunement({
    earned: { fire: 3.9, frost: -2, water: 99 },
    primary: 'frost', // not unlocked -> dropped
    secondary: 'fire', // slot locked (3 < 20) -> dropped
    updatedAt: 42,
  });
  assert.equal(s.earned.fire, 3);
  assert.equal(s.earned.frost, 0);
  assert.equal(s.primary, null);
  assert.equal(s.secondary, null);
  assert.equal(s.updatedAt, 42);
  const dup = sanitizeAttunement({
    earned: { fire: 25 }, primary: 'fire', secondary: 'fire', updatedAt: 1,
  });
  assert.equal(dup.secondary, null); // never the same element twice
});

test('merge: lifetime counts take the max, equip follows the newer copy', () => {
  const device = earn(emptyAttunement(), 'fire', 12, 100);
  let account = earn(emptyAttunement(), 'frost', 9, 200);
  account = equipPrimary(account, 'frost', 300).state;
  const merged = mergeAttunement(device, account);
  assert.equal(merged.earned.fire, 12); // never un-earned
  assert.equal(merged.earned.frost, 9);
  assert.equal(merged.primary, 'frost'); // newer equip choice
  assert.equal(totalEarned(merged), 21);
  assert.equal(secondaryUnlocked(merged), true);
  // Merge is order-independent for counts.
  assert.deepEqual(mergeAttunement(account, device).earned, merged.earned);
});

test('aura + summary read for HUDs', () => {
  assert.equal(auraFor(emptyAttunement()), null);
  let s = earn(emptyAttunement(), 'frost', 10);
  assert.equal(auraFor(s).label, 'Frost attuned');
  assert.equal(auraFor(s).color, ATTUNEMENT_DEFS.frost.color);
  s = earn(s, 'fire', 10);
  s = equipSecondary(s, 'fire').state;
  const aura = auraFor(s);
  assert.equal(aura.label, 'Frost + Fire attuned');
  assert.equal(aura.secondary.element, 'fire');
  const summary = attunementSummary(s);
  assert.equal(summary.rows.length, 7);
  assert.equal(summary.rows.find((r) => r.element === 'frost').slot, 'primary');
  assert.equal(summary.rows.find((r) => r.element === 'fire').slot, 'secondary');
  assert.equal(summary.rows.find((r) => r.element === 'acid').unlocked, false);
  assert.equal(summary.totalEarned, 20);
});

test('wiring anchors: backpack, stats HUD, combat, ui-state, travelling aura', () => {
  const pack = read('../components/backpack/BackpackHud.jsx');
  assert.match(pack, /ElementalAttunementPanel/);
  const panel = read('../components/backpack/ElementalAttunementPanel.jsx');
  assert.match(panel, /equipPrimaryElement/);
  assert.match(panel, /equipSecondaryElement/);
  assert.match(panel, /useElementalAttunement/);

  const stats = read('../components/vitals/VitalsHud.jsx');
  assert.match(stats, /useElementalAttunement/);
  assert.match(stats, /aura\.label/);

  const combat = read('../components/combat/useCombatMode.js');
  assert.match(combat, /targetElement/);
  assert.match(combat, /stampAttunement\(fireProfile, targetElementRef\.current\)/);
  assert.match(combat, /currentAttunementMultiplier/);

  const route = read('../app/api/ui-state/route.js');
  assert.match(route, /'elemental_attunement' in prefs/);
  assert.match(route, /sanitizeAttunement\(raw\)/);

  const store = read('../lib/combat/elemental-attunement-store.js');
  assert.match(store, /earnElementalOrb/);
  assert.match(store, /ATTUNEMENT_UI_STATE_KEY/);
  assert.match(store, /mergeAttunement/);

  const traveller = read('../lib/characters/travelling-embodiment.js');
  assert.match(traveller, /elemental-aura-/);
  assert.match(traveller, /ATTUNEMENT_STORAGE_KEY/);
});
