import assert from 'node:assert';
import { GUIDE_DESTINATIONS, destinationSeed, searchDestinations } from '../app/hitchhikers-guide/destinations.js';
import { generateMultiverseWorld, parseWorldParams, worldSharePath } from '../lib/world-engine/multiverse.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Exactly the 32 place/world realms, source order preserved.
const EXPECTED = 'tir-na-nog tlalocan prince-edward-island alberta british-columbia british-columbia-true manitoba new-brunswick northwest-territories nova-scotia nunavut ontario quebec saskatchewan yukon aaru newfoundland-labrador london moscow new-york-city olympus-map-node paris tiangong elysium mount-olympus olympus orun svarga takamagahara valhalla vyraj rem'.split(' ');
ok(GUIDE_DESTINATIONS.length === 32, '32 destinations');
assert.deepStrictEqual(GUIDE_DESTINATIONS.map((d) => d.slug), EXPECTED); n++;
ok(new Set(EXPECTED).size === 32, 'slugs unique');

// Every entry links its existing route and carries a unique seed preset.
// (Route existence verified against head d4f347d2 app tree Dec 29:
// all 32 app/<slug>/page.jsx present — no dead links.)
for (const d of GUIDE_DESTINATIONS) {
  ok(d.route === `/${d.slug}`, `route ${d.slug}`);
  ok(d.name && d.kind, `labelled ${d.slug}`);
  ok(d.seed === destinationSeed(d.slug) && d.seed === `Guide-${d.slug}`, `seed preset ${d.slug}`);
}
ok(new Set(GUIDE_DESTINATIONS.map((d) => d.seed)).size === 32, 'seeds unique');
ok(new Set(GUIDE_DESTINATIONS.map((d) => d.route)).size === 32, 'routes unique');

// Seed presets really grow deterministic worlds through the Guide law.
for (const d of GUIDE_DESTINATIONS) {
  const w = generateMultiverseWorld(d.seed);
  ok(w.seed === d.seed && w.counts.buildings >= 5 && w.counts.friendlies >= 3, `world grows ${d.slug}`);
  assert.deepStrictEqual(generateMultiverseWorld(d.seed).counts, w.counts); n++;
}
ok(worldSharePath('Guide-valhalla') === '/hitchhikers-guide?mode=world&seed=Guide-valhalla', 'seed share path');
ok(parseWorldParams('?mode=index').mode === 'index', 'index deep link parses');
ok(parseWorldParams('?mode=world&seed=Guide-paris').seed === 'Guide-paris', 'preset seed parses');
ok(parseWorldParams('?mode=bogus').mode === 'singularity', 'bogus mode falls back');

// Search: name, slug, kind, diacritics, empty, no-match.
ok(searchDestinations('').length === 32, 'empty search lists all');
ok(searchDestinations('valhalla')[0].slug === 'valhalla', 'search by name');
ok(searchDestinations('quebec')[0].slug === 'quebec', 'search folds diacritics');
ok(searchDestinations('tir')[0].slug === 'tir-na-nog', 'search partial');
ok(searchDestinations('canada').length === 14, 'search by kind: 14 Canada entries');
ok(searchDestinations('city').length === 4, 'search by kind: 4 cities');
ok(searchDestinations('olympus').length === 3, 'search olympus trio');
ok(searchDestinations('zzzz').length === 0, 'no match is empty, not an error');

console.log(`guide-destinations: ${n} checks passed`);
