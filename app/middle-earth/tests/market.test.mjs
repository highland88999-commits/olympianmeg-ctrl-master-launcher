// Middle-earth — the Shire Market: forge catalogue, affordability,
// shield math, market record.
// Run: node app/middle-earth/tests/market.test.mjs (from the repo root).
// Numbers here are PROVISIONAL (Merlin's call) — pinned in
// app/middle-earth/market.js; a cost change updates both files.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  absorbShield,
  applyMarketForgeToRecord,
  applyShieldMaterialsToRecord,
  createMarket,
  marketAffordability,
  marketRecipes,
  marketWeaponItemFor,
  nextShieldRecipe,
  recipeById,
  recordMarketForge,
  sanitizeMarketState,
  shieldPoolForTier,
  shieldRegen,
} from '../market.js';
import { addItem, countItem, createItem, emptyBackpackRecord } from '../../../lib/backpack/backpack.js';

function richRecord() {
  let r = emptyBackpackRecord();
  for (const [id, qty] of [
    ['orc-hide', 40], ['orc-tooth', 40], ['orc-bone', 40],
    ['crude-iron', 40], ['orcish-scrap', 40],
    ['dragon-scale', 20], ['fire-orb', 10],
  ]) {
    r = addItem(r, createItem({ id, kind: 'material', name: id, qty }), 0);
  }
  return r;
}

describe('the Shire market catalogue', () => {
  it('shelves six forged weapons and three shield steps, ids unique', () => {
    const recipes = marketRecipes();
    assert.equal(recipes.length, 9);
    assert.equal(new Set(recipes.map((r) => r.id)).size, 9);
    assert.equal(recipes.filter((r) => r.kind === 'weapon').length, 6);
    assert.equal(recipes.filter((r) => r.kind === 'shield').length, 3);
  });

  it('finds recipes by id — weapons, shield steps, unknown is null', () => {
    assert.equal(recipeById('shire-blade').damage, 46);
    assert.equal(recipeById('galadhrim-bow').weaponClass, 'bow');
    assert.equal(recipeById('shield-t2').tier, 2);
    assert.equal(recipeById('shield-t2').requiresTier, 1);
    assert.equal(recipeById('no-such-recipe'), null);
    assert.equal(recipeById(null), null);
  });

  it('keeps every forged weapon above the native it replaces (heroes: melee 30/36/44, bows 26/34)', () => {
    for (const w of marketRecipes().filter((r) => r.kind === 'weapon')) {
      assert.ok(w.damage > (w.weaponClass === 'bow' ? 34 : 44), `${w.id} dmg ${w.damage}`);
    }
  });
});

describe('shield tiers', () => {
  it('pools 0 / 40 / 90 / 150 by tier', () => {
    assert.equal(shieldPoolForTier(0), 0);
    assert.equal(shieldPoolForTier(1), 40);
    assert.equal(shieldPoolForTier(2), 90);
    assert.equal(shieldPoolForTier(3), 150);
  });

  it('offers the next shield step, and nothing at tier 3', () => {
    assert.equal(nextShieldRecipe(createMarket()).id, 'shield-t1');
    assert.equal(nextShieldRecipe({ shieldTier: 1 }).id, 'shield-t2');
    assert.equal(nextShieldRecipe({ shieldTier: 3 }), null);
  });
});

describe('market affordability', () => {
  it('passes a rich pack, and names every shortfall when poor', () => {
    const rich = richRecord();
    const blade = recipeById('shire-blade');
    assert.deepEqual(marketAffordability(rich, 1000, blade, null), { ok: true, missing: [] });
    const poor = emptyBackpackRecord();
    const a = marketAffordability(poor, 0, blade, null);
    assert.equal(a.ok, false);
    const ids = a.missing.map((m) => m.item);
    assert.ok(ids.includes('gold'), 'gold shortfall named');
    assert.ok(ids.includes('orc-hide'), 'hide shortfall named');
    assert.ok(ids.includes('crude-iron'), 'iron shortfall named');
    assert.equal(a.missing.find((m) => m.item === 'gold').need, 25);
    assert.equal(a.missing.find((m) => m.item === 'orc-hide').held, 0);
  });

  it('gates shield steps on the current tier', () => {
    const rich = richRecord();
    const t2 = recipeById('shield-t2');
    assert.equal(marketAffordability(rich, 1000, t2, { shieldTier: 0 }).ok, false);
    assert.equal(marketAffordability(rich, 1000, t2, { shieldTier: 1 }).ok, true);
  });
});

describe('forging a weapon', () => {
  it('spends the loot, shelves the weapon with its damage, and stamps the reticle law', () => {
    const rich = richRecord();
    const blade = recipeById('gondorian-longsword');
    const { ok, record, missing } = applyMarketForgeToRecord(rich, blade, 'idem-1');
    assert.equal(ok, true);
    assert.deepEqual(missing, []);
    assert.equal(countItem(record, 'orc-hide'), 40 - 4);
    assert.equal(countItem(record, 'orc-tooth'), 40 - 6);
    assert.equal(countItem(record, 'crude-iron'), 40 - 6);
    const made = record.items.find((i) => i.id === 'gondorian-longsword');
    assert.ok(made, 'weapon shelved');
    assert.equal(made.meta.damage, 56);
    assert.equal(made.meta.weaponClass, 'blade');
    assert.deepEqual(made.meta.reticle, { style: 'dot' });
    assert.equal(made.meta.source, 'shire-market-forge');
    assert.ok(record.forgeKeys.includes('idem-1'), 'idemKey recorded');
  });

  it('leaves the pack untouched when the loot is short', () => {
    const poor = emptyBackpackRecord();
    const { ok, record, missing } = applyMarketForgeToRecord(poor, recipeById('shire-blade'));
    assert.equal(ok, false);
    assert.ok(missing.length > 0);
    assert.equal(record.items.length, 0);
  });

  it('mints a bow with the chevron reticle', () => {
    const item = marketWeaponItemFor(recipeById('mirkwood-bow'));
    assert.equal(item.meta.weaponClass, 'bow');
    assert.equal(item.meta.damage, 38);
    assert.deepEqual(item.meta.reticle, { style: 'chevron' });
  });
});

describe('shield steps', () => {
  it('spend the loot and record no backpack item', () => {
    const rich = richRecord();
    const { ok, record } = applyShieldMaterialsToRecord(rich, recipeById('shield-t1'), 'idem-s1');
    assert.equal(ok, true);
    assert.equal(countItem(record, 'orc-hide'), 40 - 8);
    assert.equal(record.items.find((i) => i.id === 'shield-t1'), undefined);
    assert.ok(record.forgeKeys.includes('idem-s1'));
  });
});

describe('shield runtime math', () => {
  it('absorbs fully, then partially, then nothing when the pool is dry', () => {
    assert.deepEqual(absorbShield(40, 25), { absorbed: 25, remaining: 0, pool: 15 });
    assert.deepEqual(absorbShield(15, 30), { absorbed: 15, remaining: 15, pool: 0 });
    assert.deepEqual(absorbShield(0, 10), { absorbed: 0, remaining: 10, pool: 0 });
  });

  it('regens 2/s only after 5 s without a hit, capped at the pool', () => {
    assert.equal(shieldRegen(10, 40, 10, 4000), 10);
    assert.equal(shieldRegen(10, 40, 10, 5000), 30);
    assert.equal(shieldRegen(39, 40, 10, 9000), 40);
    assert.equal(shieldRegen(40, 40, 10, 9000), 40);
  });
});

describe('market record', () => {
  it('starts with no shield and no forges, and records them', () => {
    const m = createMarket();
    assert.equal(m.shieldTier, 0);
    const afterWeapon = recordMarketForge(m, recipeById('shire-blade'));
    assert.equal(afterWeapon.forged['shire-blade'], 1);
    const afterShield = recordMarketForge(afterWeapon, recipeById('shield-t1'));
    assert.equal(afterShield.shieldTier, 1);
    assert.equal(afterShield.forged['shire-blade'], 1);
    // a shield step never lowers the tier
    assert.equal(recordMarketForge(afterShield, recipeById('shield-t1')).shieldTier, 1);
  });

  it('sanitizes junk: tier clamped 0..3, forged counts kept', () => {
    const s = sanitizeMarketState({ shieldTier: 9, forged: { a: 2, b: 'x' }, extra: true });
    assert.equal(s.shieldTier, 3);
    assert.deepEqual(s.forged, { a: 2 });
    assert.equal(sanitizeMarketState(null).shieldTier, 0);
    assert.equal(sanitizeMarketState({ shieldTier: -1 }).shieldTier, 0);
  });
});
