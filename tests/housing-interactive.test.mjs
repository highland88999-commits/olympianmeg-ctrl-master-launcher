// tests/housing-interactive.test.mjs — Housing interactive suite.
// Run: node --test tests/housing-interactive.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FINDER_QUESTIONS, finderToSearch, matchListings, budgetCap,
  toggleShortlist, toggleCompare, MAX_COMPARE,
  makeSavedSearch, checkSavedSearch, checklistFor, affordability,
} from '../lib/housing/interactive.js';
import { HOUSING_WRAPS, housingWrap, wrapBackground } from '../lib/housing/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = readFileSync(join(ROOT, 'app/housing/page.jsx'), 'utf8');

const rental = (id, extra = {}) => ({
  id, title: `Place ${id}`, section: 'rentals', type: 'house',
  price: { min: 1200, unit: 'monthly' }, beds: 3, baths: 1, sqft: 1100,
  location: { city: 'Redwater', region: 'AB', country: 'Canada' },
  distanceKm: 4, source: 'test', url: 'https://example.com', ...extra,
});

test('finder has 4 plain questions and maps to search controls', () => {
  assert.equal(FINDER_QUESTIONS.length, 4);
  const applied = finderToSearch({ need: 'rentals', beds: '3', budget: 'mid', distance: '25' });
  assert.deepEqual(applied, { section: 'rentals', beds: '3', maxPrice: '1600', radiusId: '25' });
  assert.equal(budgetCap('rentals', '0'), null);
  assert.equal(finderToSearch({ need: 'bogus' }).section, 'real-estate');
});

test('matchListings drops over-cap and under-beds only when stated', () => {
  const answers = { need: 'rentals', beds: '3', budget: 'mid', distance: '25' };
  const out = matchListings(answers, [
    rental('ok'),
    rental('dear', { price: { min: 3000, unit: 'monthly' } }),
    rental('small', { beds: 1 }),
    rental('noprice', { price: null }),
    rental('wrong', { section: 'real-estate' }),
  ]);
  const ids = out.map((m) => m.listing.id);
  assert.ok(ids.includes('ok'));
  assert.ok(!ids.includes('dear'));
  assert.ok(!ids.includes('small'));
  assert.ok(!ids.includes('wrong'));
  const noprice = out.find((m) => m.listing.id === 'noprice');
  assert.ok(noprice, 'unstated price is kept, never treated as zero');
  assert.ok(noprice.reasons.some((r) => /Price not listed/.test(r)));
  assert.ok(out[0].reasons.length > 0);
});

test('shortlist snapshots survive and toggle off', () => {
  let list = toggleShortlist([], rental('a'));
  assert.equal(list.length, 1);
  assert.equal(list[0].title, 'Place a');
  assert.ok(list[0].savedAt);
  list = toggleShortlist(list, rental('a'));
  assert.equal(list.length, 0);
});

test('compare caps at 3 and refuses the 4th without swapping', () => {
  let compare = [];
  for (const id of ['a', 'b', 'c']) compare = toggleCompare(compare, id).compare;
  const refused = toggleCompare(compare, 'd');
  assert.equal(refused.refused, true);
  assert.deepEqual(refused.compare, ['a', 'b', 'c']);
  assert.equal(MAX_COMPARE, 3);
  assert.deepEqual(toggleCompare(compare, 'b').compare, ['a', 'c']);
});

test('saved-search alert flags only unseen ids, in-page honesty', () => {
  const saved = makeSavedSearch({ section: 'rentals', place: 'Redwater', beds: '3' }, ['a', 'b']);
  assert.match(saved.name, /Rentals near Redwater, 3\+ bd/);
  const { newIds, updated } = checkSavedSearch(saved, [rental('a'), rental('c')]);
  assert.deepEqual(newIds, ['c']);
  assert.ok(updated.seenIds.includes('c'));
  assert.ok(updated.lastCheckedAt >= saved.lastCheckedAt);
  assert.match(PAGE, /No email or text alerts; this page is the alert/);
  assert.match(PAGE, /nothing is emailed or texted/);
});

test('checklist asks instead of inventing; affordability is a guideline', () => {
  const items = checklistFor(rental('x', { price: null }));
  assert.ok(items.some((i) => /Ask the source for the price/.test(i.label)));
  assert.ok(items.some((i) => i.id === 'utilities'));
  assert.ok(checklistFor(rental('y', { section: 'temporary' })).some((i) => i.id === 'cancel'));
  assert.equal(affordability(1200, ''), null);
  const ok = affordability(900, 3200);
  assert.equal(ok.withinGuideline, true);
  const over = affordability(1600, 3200);
  assert.equal(over.pct, 50);
  assert.match(over.label, /guideline, not a rule/);
});

test('12 wraps registered, procedural fallback wired', () => {
  assert.equal(HOUSING_WRAPS.length, 12);
  for (const w of HOUSING_WRAPS) {
    assert.ok(w.planned_path.startsWith('public/textures/housing/'));
    assert.ok(!/magenta/i.test(w.prompt));
    assert.ok(wrapBackground(w.id).backgroundImage.includes('linear-gradient'));
  }
  assert.equal(housingWrap('nope'), null);
});

test('page: circle orbs, sources behind INFO, expandable cards, no rectangles', () => {
  assert.match(PAGE, /data-testid="housing-info"/);
  assert.match(PAGE, /showInfo \? \(/);
  assert.match(PAGE, /data-testid="guided-finder"/);
  assert.match(PAGE, /data-testid="shortlist-panel"/);
  assert.match(PAGE, /data-testid="compare-panel"/);
  assert.match(PAGE, /data-testid="saved-searches-panel"/);
  assert.match(PAGE, /borderRadius: '50%'/);
  assert.ok(!PAGE.includes('styles.button'), 'no rectangle button styles');
  assert.ok(!PAGE.includes('linkButton'), 'no rectangle link buttons');
  assert.ok(!PAGE.includes('tabActive'), 'section tabs are orbs now');
  // Existing housing-graphics contract kept.
  assert.match(PAGE, /data-testid="housing-background"/);
  assert.match(PAGE, /section-image-\$\{s\.id\}/);
  assert.match(PAGE, /listing-thumb-\$\{listing\.id\}/);
});
