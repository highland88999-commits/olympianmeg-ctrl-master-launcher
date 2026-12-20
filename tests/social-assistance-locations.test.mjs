// tests/social-assistance-locations.test.mjs — Country → province/state
// → city/town cascade, researched official programs (Dec 19, 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTRIES, TOTAL_COUNTRIES, TOTAL_PROGRAMS, TOTAL_REGIONS,
  citiesFor, countryById, locationCounts, programsForLocation,
  regionById, regionsFor, searchPrograms,
} from '../lib/social-assistance/locations.js';
import { CATEGORIES } from '../lib/social-assistance/data.js';
import { SOCIAL_ASSISTANCE_WRAPS } from '../lib/social-assistance/wraps.js';

const CATS = new Set(CATEGORIES.map((c) => c.id));

test('world coverage: 82 countries, 76 regions, 349 programs', () => {
  assert.equal(TOTAL_COUNTRIES, 82);
  assert.equal(TOTAL_REGIONS, 76);
  assert.equal(TOTAL_PROGRAMS, 349);
  assert.equal(COUNTRIES[0].id, 'canada');
  assert.equal(COUNTRIES[1].id, 'united-states');
});

test('Canada: federal + all 10 provinces + 3 territories', () => {
  const regions = regionsFor('canada');
  assert.equal(regions.length, 13);
  assert.deepEqual(regions.map((r) => r.code),
    ['BC', 'AB', 'SK', 'MB', 'ON', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU']);
  for (const r of regions) {
    assert.ok(r.programs.length >= 4, `${r.id} has programs`);
    assert.ok(r.startHereUrl.startsWith('http'), `${r.id} official start`);
  }
  // Alberta federal+provincial stack preserved from the original 34.
  assert.equal(programsForLocation('canada', 'alberta').length, 21);
  assert.equal(programsForLocation('canada', null).length, 11);
});

test('United States: federal + all 50 states + DC, 3 flagships each', () => {
  const regions = regionsFor('united-states');
  assert.equal(regions.length, 51);
  for (const r of regions) {
    assert.equal(r.programs.length, 3, `${r.id} cash/food/health`);
    assert.deepEqual(r.programs.map((p) => p.category).sort(), ['food', 'health', 'income']);
  }
  assert.equal(programsForLocation('united-states', 'california').length, 16);
});

test('UK nations, Australia states, EU majors, global starting points', () => {
  assert.deepEqual(regionsFor('united-kingdom').map((r) => r.id),
    ['england', 'scotland', 'wales', 'northern-ireland']);
  assert.equal(regionsFor('australia').length, 8);
  for (const id of ['ireland', 'new-zealand', 'germany', 'france', 'spain',
    'italy', 'netherlands', 'sweden', 'poland', 'switzerland']) {
    assert.ok(countryById(id)?.programs.length >= 3, `${id} flagship programs`);
  }
  const startingOnly = COUNTRIES.filter((c) => c.startingPointOnly);
  assert.equal(startingOnly.length, 62);
  for (const c of startingOnly) {
    assert.equal(c.programs.length, 0);
    assert.ok(c.startHereUrl.startsWith('http'), `${c.id} official starting point`);
    assert.match(c.startHere, /not listed here yet/, `${c.id} honest gap`);
  }
});

test('every program: unique id, real category, official link, plain fields', () => {
  const ids = new Set();
  for (const c of COUNTRIES) {
    const all = [...c.programs, ...c.regions.flatMap((r) => r.programs || [])];
    for (const p of all) {
      assert.ok(!ids.has(p.id), `duplicate ${p.id}`);
      ids.add(p.id);
      assert.ok(CATS.has(p.category), `${p.id} category`);
      assert.ok(p.name && p.what && p.who && p.apply && p.source, `${p.id} fields`);
      assert.ok(p.url.startsWith('http'), `${p.id} official url`);
      // No invented amounts in researched entries (original 34 keep
      // their verified eligibility thresholds, tested separately).
      if (!/^(ca|ab|us)-/.test(p.id) || p.id.startsWith('us-') && p.level === 'region') {
        assert.ok(!/\$\d/.test(`${p.what} ${p.who} ${p.apply}`), `${p.id} no amounts`);
      }
    }
  }
  assert.equal(ids.size, 349);
});

test('cascade: country → region → city, category and search filters', () => {
  assert.equal(regionById('canada', 'ontario')?.name, 'Ontario');
  assert.equal(regionById('canada', 'california'), null);
  assert.ok(citiesFor('alberta').includes('Edmonton'));
  // City free text never hides country/province help.
  assert.equal(programsForLocation('canada', 'alberta', 'Redwater').length, 21);
  assert.equal(programsForLocation('canada', 'alberta', 'Nowhere Town').length, 21);
  const food = programsForLocation('united-states', 'texas', 'Houston', 'food');
  assert.ok(food.length >= 2 && food.every((p) => p.category === 'food'));
  const counts = locationCounts('canada', 'british-columbia');
  assert.equal(counts.total, 16);
  assert.ok(counts.byCategory.income >= 2);
  const found = searchPrograms(programsForLocation('canada', 'alberta'), 'child benefit');
  assert.ok(found.some((p) => p.id === 'ca-ccb'));
  assert.deepEqual(programsForLocation('nope'), []);
});

test('wrap registry: 12 surfaces, planned paths, fallbacks', () => {
  assert.equal(SOCIAL_ASSISTANCE_WRAPS.length, 12);
  const ids = new Set(SOCIAL_ASSISTANCE_WRAPS.map((w) => w.id));
  assert.equal(ids.size, 12);
  for (const w of SOCIAL_ASSISTANCE_WRAPS) {
    assert.ok(w.planned_path.startsWith('public/textures/social-assistance/'));
    assert.ok(w.fallback_base && w.prompt && !/magenta/i.test(w.prompt));
  }
});
