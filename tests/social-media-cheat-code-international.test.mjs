// INTERNATIONAL mode (Merlin, Dec 27 2026): Canada mode how it
// was, International secondary mode for the rest of the world —
// country selection from the Master World mapping register,
// Canada skipped (already complete), orb icons isolate modes.
// Run: node --test tests/social-media-cheat-code-international.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { INTERNATIONAL_COUNTRIES, INTERNATIONAL_TOTAL_TAGS, getInternationalCountry } from '../lib/social-media-cheat-code/international-index.js';
import { searchInternationalCountries, loadInternationalTags } from '../lib/social-media-cheat-code/international.js';
import { piecesForTags, pieceRangeForTags, pieceCountForTagCount, platformPieces } from '../lib/social-media-cheat-code/platforms.js';
import { sanitizeCheatCodeIntlChecks, sanitizeCheatCodeChecks } from '../lib/social-media-cheat-code/tracking.js';
import { TOTAL_TAGS } from '../lib/social-media-cheat-code/chunks.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

describe('international data (mapping register, Canada skipped)', () => {
  it('251 countries, no Canada, counts reconcile', () => {
    assert.equal(INTERNATIONAL_COUNTRIES.length, 251);
    assert.equal(getInternationalCountry('CA'), null);
    assert.equal(INTERNATIONAL_COUNTRIES.reduce((a, c) => a + c.tagCount, 0), INTERNATIONAL_TOTAL_TAGS);
    assert.equal(new Set(INTERNATIONAL_COUNTRIES.map((c) => c.iso2)).size, 251);
  });
  it('every country loads its tags, well-formed and unique', async () => {
    for (const c of INTERNATIONAL_COUNTRIES) {
      const tags = await loadInternationalTags(c.iso2);
      assert.equal(tags.length, c.tagCount, c.iso2);
      assert.equal(new Set(tags).size, tags.length, c.iso2);
      assert.ok(tags.every((t) => /^#[a-z0-9]+$/.test(t)), c.iso2);
    }
    assert.deepEqual(await loadInternationalTags('CA'), []);
    assert.deepEqual(await loadInternationalTags('ZZ'), []);
  });
  it('divvied smartly: big countries deeper, caps respected', () => {
    const us = getInternationalCountry('US'); const cn = getInternationalCountry('CN');
    assert.ok(cn.tagCount > us.tagCount && us.tagCount > 300);
    assert.ok(INTERNATIONAL_COUNTRIES.every((c) => c.tagCount <= 900));
  });
  it('search is accent-insensitive', () => {
    assert.ok(searchInternationalCountries(INTERNATIONAL_COUNTRIES, 'mexico').some((c) => c.iso2 === 'MX'));
    assert.ok(searchInternationalCountries(INTERNATIONAL_COUNTRIES, 'MX').some((c) => c.iso2 === 'MX'));
    assert.equal(searchInternationalCountries(INTERNATIONAL_COUNTRIES, '').length, 251);
  });
});

describe('pieces + checks stay isolated from Canada', () => {
  it('country tags re-divvy at platform caps; Canada untouched', async () => {
    const mx = await loadInternationalTags('MX');
    assert.equal(piecesForTags(mx, 'facebook').flat().length, mx.length);
    assert.ok(piecesForTags(mx, 'tiktok').every((p) => p.length <= 5));
    assert.equal(pieceCountForTagCount(mx.length, 'facebook'), piecesForTags(mx, 'facebook').length);
    assert.equal(pieceRangeForTags(mx, 'facebook', 0), `1-${Math.min(120, mx.length)}`);
    assert.equal(TOTAL_TAGS, 3098);
    assert.equal(platformPieces('facebook').flat().length, 3098);
  });
  it('intl sanitize keeps only real country/platform/piece checks', () => {
    const sane = sanitizeCheatCodeIntlChecks({
      MX: { facebook: { 0: true, 9999: true, 1: 'yes' }, nope: { 0: true } },
      CA: { facebook: { 0: true } },
      ZZ: { facebook: { 0: true } },
    });
    assert.deepEqual(sane, { MX: { facebook: { 0: true } } });
    assert.equal(sanitizeCheatCodeIntlChecks('x'), null);
    // Canada record shape unchanged
    assert.deepEqual(sanitizeCheatCodeChecks({ facebook: { 0: true } }), { facebook: { 0: true } });
  });
});

describe('room wiring', () => {
  const room = read('components/social-media-cheat-code/CheatCodeRoom.jsx');
  it('orb icons isolate Canada / International, Canada default', () => {
    assert.match(room, /label="Canada"/);
    assert.match(room, /label="International"/);
    assert.match(room, /useState\('canada'\)/);
    assert.match(room, /\/flags\/canada\.png/);
    assert.match(room, /Choose[\s\S]{0,200}country/);
    assert.match(room, /cheat_code_intl_checks/);
  });
  it('route stores intl checks separately, Canada key intact', () => {
    const route = read('app/api/ui-state/route.js');
    assert.match(route, /cheat_code_intl_checks/);
    assert.match(route, /patch\.cheat_code_checks = sane/);
  });
});
