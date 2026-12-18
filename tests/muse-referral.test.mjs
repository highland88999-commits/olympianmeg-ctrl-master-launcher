import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  REFERRAL_CODE, JOIN_URL, MUSE_STORE_LISTING, withMuseStore,
  copyReferralCode, MUSE_REFERRAL_WRAPS, wrapBackground,
} from '../lib/muse-referral/referral.js';
import { portalUrlFor, storefrontAt, assignListings } from '../lib/mall/layout.js';

describe('muse-referral tap copy + install', () => {
  it('copy succeeds with clipboard, falls back to select without', async () => {
    let got = null;
    assert.equal(await copyReferralCode({ writeText: async (t) => { got = t; } }), 'copied');
    assert.equal(got, REFERRAL_CODE);
    assert.equal(await copyReferralCode(null), 'select');
    assert.equal(await copyReferralCode({ writeText: async () => { throw new Error('no'); } }), 'select');
  });
  it('page: no auto-redirect, tap code copy+install, continue orb only', () => {
    const page = readFileSync(new URL('../app/muse-referral/page.jsx', import.meta.url), 'utf8');
    assert.doesNotMatch(page, /useEffect/); // nothing fires on load
    assert.doesNotMatch(page, /2500/); // old auto-redirect timer gone
    assert.match(page, /Tap code = copy \+ install/);
    assert.match(page, /copyReferralCode/);
    assert.match(page, /selectNodeContents/); // fallback select
    assert.match(page, /Continue/);
    assert.match(page, /borderRadius: '50%'/); // continue orb
    assert.ok(page.includes('JOIN_URL'));
  });
});

describe('muse store in hermes mall', () => {
  it('house listing first, free/honest, de-duplicated', () => {
    const paid = [{ id: 'a', name: 'A', url: 'https://a.example' }];
    const all = withMuseStore(paid);
    assert.equal(all[0].id, 'house-muse-store');
    assert.equal(all[0].price_label, 'Free');
    assert.equal(all[0].house, true);
    assert.equal(withMuseStore(all).length, 2);
    assert.equal(withMuseStore(null).length, 1);
  });
  it('nearest mall slot is the Muse store; back-wall portal walks to referral', () => {
    const bySlot = assignListings(withMuseStore([]));
    const sf = storefrontAt(0, bySlot);
    assert.equal(sf.name, 'Muse Store — Free');
    assert.equal(sf.placeholder, false);
    assert.equal(portalUrlFor(sf), '/muse-referral');
  });
  it('hermes page + directory wire the house store', () => {
    const page = readFileSync(new URL('../app/hermes/page.jsx', import.meta.url), 'utf8');
    assert.match(page, /withMuseStore\(await getListings\(\)\)/);
    const grid = readFileSync(new URL('../components/hermes/DirectoryGrid.jsx', import.meta.url), 'utf8');
    assert.match(grid, /House store/);
    assert.match(grid, /Enter the Muse Store/);
  });
  it('8 wraps packaged, no magenta', () => {
    assert.equal(MUSE_REFERRAL_WRAPS.length, 8);
    for (const w of MUSE_REFERRAL_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/muse-referral/'), w.id);
      assert.ok(!/magenta/i.test(w.prompt), w.id);
    }
    assert.match(wrapBackground('code-plate').backgroundImage, /muse-referral\/code-plate\.jpg/);
    assert.equal(JOIN_URL, 'https://muse.ai/join');
  });
});
