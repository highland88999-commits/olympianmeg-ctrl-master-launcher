// tests/soccer-kits.test.mjs — Soccer Round 2: kit selection from the
// hoodie shop. The same design can never be worn by both teams, and the
// snowman artwork can never become a kit. Mirrors
// tests/hockey-jerseys.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOCCER_KITS,
  KIT_BASE_COLORS,
  canPickKit,
  defaultKitPicks,
  isSnowmanDesign,
  kitBaseColor,
  kitDesignById,
  kitTaken,
  pickKit,
  resolveKitColors,
} from '../lib/sports/soccer-kits.js';

test('kit list is the real hoodie shop: 13 Hoodie designs, in catalog order', () => {
  assert.equal(SOCCER_KITS.length, 13);
  assert.equal(SOCCER_KITS[0].name, 'Rose Gold Hoodie');
  assert.equal(SOCCER_KITS[12].name, 'Balance the Scales Hoodie');
  for (const k of SOCCER_KITS) {
    assert.ok(k.productId, k.name);
    assert.match(k.image, /^https:\/\/files\.cdn\.printful\.com\//);
    assert.equal(typeof k.blurb, 'string');
  }
  // No prices ride along — the kit module never touches the store's price.
  assert.ok(!SOCCER_KITS.some((k) => 'price' in k || 'priceCents' in k));
});

test('snowman guard: no snowman design in the kit list, and the guard catches one', () => {
  assert.ok(!SOCCER_KITS.some((k) => /snowman/i.test(k.name)));
  assert.equal(isSnowmanDesign({ name: 'Little Snowman Hoodie', image: 'x.png' }), true);
  assert.equal(isSnowmanDesign({ name: 'Dawn Hoodie', image: 'https://example.com/snowman_preview.png' }), true);
  assert.equal(isSnowmanDesign({ name: 'Dawn Hoodie', image: 'https://example.com/dawn.png' }), false);
  assert.equal(isSnowmanDesign(null), false);
});

test('same design cannot be picked by both teams', () => {
  const [first] = SOCCER_KITS;
  assert.equal(kitTaken(first.productId, first.productId), true);
  assert.equal(kitTaken(first.productId, SOCCER_KITS[1].productId), false);
  assert.equal(canPickKit(first.productId, first.productId), false);
  assert.equal(canPickKit(first.productId, SOCCER_KITS[1].productId), true);
  assert.equal(pickKit(first.productId, first.productId), null);
  assert.equal(pickKit(first.productId, SOCCER_KITS[1].productId), first.productId);
  assert.equal(pickKit('no-such-design', SOCCER_KITS[1].productId), null);
});

test('default picks are two different designs', () => {
  const picks = defaultKitPicks();
  assert.notEqual(picks.blue, picks.red);
  assert.ok(kitDesignById(picks.blue), 'blue pick is a real design');
  assert.ok(kitDesignById(picks.red), 'red pick is a real design');
});

test('the two teams always read apart on the pitch', () => {
  const picks = defaultKitPicks();
  const colors = resolveKitColors(kitDesignById(picks.blue), kitDesignById(picks.red));
  assert.notEqual(colors.blue, colors.red);
  // Every design resolves to a real base colour.
  for (const k of SOCCER_KITS) {
    const c = kitBaseColor(k);
    assert.ok(KIT_BASE_COLORS.includes(c), `${k.name} base colour ${c} is in the palette`);
    assert.match(c, /^#[0-9a-f]{6}$/);
  }
});
