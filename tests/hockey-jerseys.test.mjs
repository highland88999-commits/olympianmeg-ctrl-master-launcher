// tests/hockey-jerseys.test.mjs — Hockey Round 2, order 7: jersey selection
// from the hoodie shop. The same design can never be worn by both teams,
// and the snowman artwork can never become a jersey.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOCKEY_JERSEYS,
  JERSEY_BASE_COLORS,
  canPickJersey,
  defaultJerseyPicks,
  isSnowmanDesign,
  jerseyBaseColor,
  jerseyDesignById,
  jerseyTaken,
  pickJersey,
  resolveJerseyColors,
} from '../lib/sports/hockey-jerseys.js';

test('jersey list is the real hoodie shop: 13 Hoodie designs, in catalog order', () => {
  assert.equal(HOCKEY_JERSEYS.length, 13);
  assert.equal(HOCKEY_JERSEYS[0].name, 'Rose Gold Hoodie');
  assert.equal(HOCKEY_JERSEYS[12].name, 'Balance the Scales Hoodie');
  for (const j of HOCKEY_JERSEYS) {
    assert.ok(j.productId, j.name);
    assert.match(j.image, /^https:\/\/files\.cdn\.printful\.com\//);
    assert.equal(typeof j.blurb, 'string');
  }
  // No prices ride along — the jersey module never touches the store's price.
  assert.ok(!HOCKEY_JERSEYS.some((j) => 'price' in j || 'priceCents' in j));
});

test('snowman guard: no snowman design in the jersey list, and the guard catches one', () => {
  assert.ok(!HOCKEY_JERSEYS.some((j) => /snowman/i.test(j.name)));
  assert.equal(isSnowmanDesign({ name: 'Little Snowman Hoodie', image: 'x.png' }), true);
  assert.equal(isSnowmanDesign({ name: 'Dawn Hoodie', image: 'https://example.com/snowman_preview.png' }), true);
  assert.equal(isSnowmanDesign({ name: 'Dawn Hoodie', image: 'https://example.com/dawn.png' }), false);
  assert.equal(isSnowmanDesign(null), false);
});

test('same design cannot be picked by both teams', () => {
  const first = HOCKEY_JERSEYS[0].productId;
  const second = HOCKEY_JERSEYS[1].productId;
  assert.equal(canPickJersey(first, second), true);
  assert.equal(canPickJersey(first, first), false);
  assert.equal(jerseyTaken(first, first), true);
  assert.equal(jerseyTaken(first, second), false);
  assert.equal(pickJersey(first, first), null);
  assert.equal(pickJersey(first, second), first);
  // Unknown design ids are never pickable.
  assert.equal(canPickJersey(999999999, null), false);
  assert.equal(canPickJersey(null, null), false);
});

test('base colours are deterministic and the two teams always differ', () => {
  const a = HOCKEY_JERSEYS[0];
  const b = HOCKEY_JERSEYS[1];
  assert.equal(jerseyBaseColor(a), jerseyBaseColor(a));
  assert.ok(JERSEY_BASE_COLORS.includes(jerseyBaseColor(a)));
  // Designs 2 and 4 hash to the same palette colour — the resolver must
  // still split them apart.
  const colliding = HOCKEY_JERSEYS.filter((j) => jerseyBaseColor(j) === jerseyBaseColor(HOCKEY_JERSEYS[1]));
  assert.ok(colliding.length >= 2, `expected a colour collision in the catalog, got ${colliding.length}`);
  const resolved = resolveJerseyColors(HOCKEY_JERSEYS[1], colliding[1]);
  assert.notEqual(resolved.blue, resolved.red);
  assert.ok(JERSEY_BASE_COLORS.includes(resolved.blue));
  assert.ok(JERSEY_BASE_COLORS.includes(resolved.red));
});

test('default picks are two different real designs', () => {
  const d = defaultJerseyPicks();
  assert.notEqual(d.blue, d.red);
  assert.ok(jerseyDesignById(d.blue));
  assert.ok(jerseyDesignById(d.red));
  assert.equal(canPickJersey(d.blue, d.red), true);
  assert.equal(canPickJersey(d.red, d.blue), true);
});
