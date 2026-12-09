// tests/billboard-ads.test.mjs — Billboard Manager (Merlin, 2026-10-27).
// Run: node tests/billboard-ads.test.mjs (from the repo root).
//
// Rules under test:
// - Numbers are the preset 1–96 run; company 1–80 chars; links https
//   only (http, javascript:, data:, credentials all rejected).
// - Creatives: image ≤ 8 MB, video ≤ 50 MB, storage URLs only.
// - Rotation interval defaults to 15 s, allowed 5–60 s.
// - The live manifest maps onto tower panels by billboard number;
//   an override replaces its number's slot (including stake numbers
//   Merlin explicitly sets) and leaves every other panel on the base
//   assignment. The base assignment itself is untouched (stake still
//   panel 0 in panelsForTower).
// - Rotation: single entry static; multi-entry cycles and clamps
//   when an entry is removed; state is per panel instance.
// - The manager never writes live: no live-write route exists, the
//   queue only stages/sends, and the hub reads the repo manifest.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  isValidBillboardNumber,
  validateCompanyName,
  validateLinkUrl,
  normalizeRotationSeconds,
  creativeKindForMime,
  maxBytesForKind,
  validateAdEntry,
  validateRemovalRow,
  ROTATION_DEFAULT_SECONDS,
  satelliteForBillboard,
  normalizeCompany,
  findOwnershipConflict,
} from '../lib/billboards/validate.js';
import {
  manifestToOverrides,
  manifestHoldings,
  overrideSlotFor,
  applyOverridesToTowerPanels,
  nextRotationIndex,
  clampRotationIndex,
  billboardRotates,
} from '../lib/billboards/overrides.js';
import { panelsForTower, billboardNumberFor } from '../lib/tower-panels.js';
import { STAKE_SLOT } from '../lib/partners.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

const PREFIX = 'https://example.supabase.co/storage/v1/object/public/billboard-creatives/';

// --- validation ---
check('billboard numbers: 1 and 96 valid, 0/97/fractions invalid', () => {
  assert.equal(isValidBillboardNumber(1), true);
  assert.equal(isValidBillboardNumber(96), true);
  assert.equal(isValidBillboardNumber(0), false);
  assert.equal(isValidBillboardNumber(97), false);
  assert.equal(isValidBillboardNumber(1.5), false);
});

check('company names: empty rejected, 80 ok, 81 rejected', () => {
  assert.ok(validateCompanyName('') !== null);
  assert.ok(validateCompanyName('   ') !== null);
  assert.equal(validateCompanyName('Acme'), null);
  assert.equal(validateCompanyName('x'.repeat(80)), null);
  assert.ok(validateCompanyName('x'.repeat(81)) !== null);
});

check('links: https ok; http, javascript:, data:, credentials, bare host rejected', () => {
  assert.equal(validateLinkUrl('https://example.com/page'), null);
  assert.ok(validateLinkUrl('http://example.com') !== null);
  assert.ok(validateLinkUrl('javascript:alert(1)') !== null);
  assert.ok(validateLinkUrl('data:text/html,hi') !== null);
  assert.ok(validateLinkUrl('https://user:pass@example.com') !== null);
  assert.ok(validateLinkUrl('https://') !== null);
  assert.ok(validateLinkUrl('') !== null);
  assert.ok(validateLinkUrl('example.com') !== null);
});

check('rotation interval: default 15, 5–60 allowed, outside rejected', () => {
  assert.equal(ROTATION_DEFAULT_SECONDS, 15);
  assert.equal(normalizeRotationSeconds(undefined), 15);
  assert.equal(normalizeRotationSeconds(5), 15 - 10);
  assert.equal(normalizeRotationSeconds(60), 60);
  assert.equal(normalizeRotationSeconds(4), null);
  assert.equal(normalizeRotationSeconds(61), null);
  assert.equal(normalizeRotationSeconds('abc'), null);
});

check('creative kinds and caps: image 8 MB, video 50 MB', () => {
  assert.equal(creativeKindForMime('image/png'), 'image');
  assert.equal(creativeKindForMime('video/mp4'), 'video');
  assert.equal(creativeKindForMime('application/pdf'), null);
  assert.equal(maxBytesForKind('image'), 8 * 1024 * 1024);
  assert.equal(maxBytesForKind('video'), 50 * 1024 * 1024);
});

check('ad entry validation: valid passes; hotlink and missing creative rejected', () => {
  const good = {
    companyName: 'Acme',
    linkUrl: 'https://acme.example/',
    creativeType: 'image',
    creativeUrl: `${PREFIX}ads/b1-x.png`,
  };
  assert.deepEqual(validateAdEntry(good, PREFIX), []);
  assert.ok(validateAdEntry({ ...good, creativeUrl: 'https://evil.example/x.png' }, PREFIX).length > 0);
  assert.ok(validateAdEntry({ ...good, creativeUrl: '' }, PREFIX).length > 0);
  assert.ok(validateAdEntry({ ...good, creativeType: 'pdf' }, PREFIX).length > 0);
});

check('removal rows validate by number + company + link', () => {
  assert.deepEqual(validateRemovalRow({ billboardNumber: 7, companyName: 'Acme', linkUrl: 'https://acme.example/' }), []);
  assert.deepEqual(validateRemovalRow({ billboardNumber: 96, companyName: 'Acme', linkUrl: 'https://acme.example/' }), []);
  assert.ok(validateRemovalRow({ billboardNumber: 97, companyName: 'Acme', linkUrl: 'https://acme.example/' }).length > 0);
});

// --- manifest mapping ---
const manifest = {
  version: 1,
  billboards: {
    2: {
      intervalSeconds: 20,
      entries: [
        { company: 'Acme', link: 'https://acme.example/', creativeType: 'image', creativeUrl: '/billboards/b2-acme.png' },
        { company: 'Beta', link: 'https://beta.example/', creativeType: 'video', creativeUrl: '/billboards/b2-beta.mp4' },
      ],
    },
    1: {
      intervalSeconds: 15,
      entries: [{ company: 'Solo', link: 'https://solo.example/', creativeType: 'image', creativeUrl: '/billboards/b1-solo.png' }],
    },
    99: { entries: [{ company: 'Ghost', link: 'https://ghost.example/', creativeType: 'image', creativeUrl: '/x.png' }] },
    3: { entries: [{ company: '', link: 'https://bad.example/', creativeType: 'image', creativeUrl: '/x.png' }] },
  },
};

check('manifest mapping: valid billboards kept, bad numbers and empty entries dropped', () => {
  const map = manifestToOverrides(manifest);
  assert.equal(map.size, 2);
  assert.equal(map.get(2).entries.length, 2);
  assert.equal(map.get(2).intervalSeconds, 20);
  assert.equal(map.get(1).entries.length, 1);
  assert.equal(map.has(99), false);
  assert.equal(map.has(3), false);
});

check('base assignment untouched: stake still panel 0 in panelsForTower', () => {
  assert.equal(panelsForTower(0)[0].key, STAKE_SLOT.key);
  assert.equal(billboardNumberFor(0, 0), 1);
  assert.equal(billboardNumberFor(10, 3), 44);
});

check('override application: only the numbered panel changes, base array unmutated', () => {
  const map = manifestToOverrides(manifest);
  const base = panelsForTower(0); // numbers 1–4
  const snapshot = JSON.stringify(base);
  const next = applyOverridesToTowerPanels(base, 0, map);
  assert.equal(JSON.stringify(base), snapshot, 'base array must not mutate');
  assert.equal(next[0].key, 'ad-1', 'billboard 1 (stake number) replaced by explicit override');
  assert.equal(next[0].name, 'Solo');
  assert.equal(next[1].key, 'ad-2', 'billboard 2 replaced');
  assert.equal(next[1].entries.length, 2);
  assert.equal(next[2].key, base[2].key, 'billboard 3 keeps base (its manifest entry was invalid)');
  assert.equal(next[3].key, base[3].key, 'billboard 4 keeps base');
});

check('no overrides returns the same array identity', () => {
  const base = panelsForTower(1);
  assert.equal(applyOverridesToTowerPanels(base, 1, new Map()), base);
  assert.equal(applyOverridesToTowerPanels(base, 1, null), base);
});

check('override slot carries rotation data and the first face', () => {
  const slot = overrideSlotFor(2, manifestToOverrides(manifest).get(2));
  assert.equal(slot.trackingUrl, 'https://acme.example/');
  assert.equal(slot.intervalSeconds, 20);
  assert.equal(slot.entries.length, 2);
  assert.equal(slot.creatives[0].imageUrl, '/billboards/b2-acme.png');
});

// --- rotation ---
check('rotation: single entry static, multi-entry cycles, removal clamps', () => {
  assert.equal(nextRotationIndex(0, 1), 0, 'single entry never advances');
  assert.equal(nextRotationIndex(0, 3), 1);
  assert.equal(nextRotationIndex(2, 3), 0, 'loops back to first');
  assert.equal(clampRotationIndex(2, 2), 0, 'stale index clamps when an entry is removed');
  assert.equal(clampRotationIndex(1, 3), 1);
  assert.equal(billboardRotates({ entries: [{}, {}] }), true);
  assert.equal(billboardRotates({ entries: [{}] }), false);
});

// --- file pins: manager never writes live, hub reads the manifest ---
check('queue route writes no live table (staging only)', () => {
  const src = read('app/api/billboards/queue/route.js');
  assert.ok(!src.includes('billboard_ads'), 'no live billboard table in the queue route');
  assert.ok(src.includes("status', 'staged'") || src.includes('staged'), 'staging exists');
  assert.ok(src.includes("status', 'sent'") || src.includes('sent'), 'send exists');
});

check('manager page: fortune strip 1–96, Add to Queue, Send, Add Ad, not-live copy', () => {
  const src = read('app/ad-spaces/page.jsx');
  assert.ok(src.includes('length: 96') || src.includes('Array.from({ length: 96'), '96 number chips');
  assert.ok(src.includes('ADD TO QUEUE'), 'per-entry Add to Queue button');
  assert.ok(src.includes('SEND TO MUSE'), 'Send button');
  assert.ok(src.includes('ADD AD'), 'Add Ad button under entries');
  assert.ok(src.includes('NOT live yet'), 'plain not-live copy');
  assert.ok(src.includes('Sent to builder — awaiting application'), 'sent status copy');
});

check('hub: HomeScene reads the repo manifest and GodTower rotates + posters video', () => {
  const home = read('components/HomeScene.jsx');
  assert.ok(home.includes('/billboards/manifest.json'), 'manifest fetch');
  assert.ok(home.includes('applyOverridesToTowerPanels'), 'override merge');
  const tower = read('components/GodTower.jsx');
  assert.ok(tower.includes('useRotatingEntry'), 'rotation hook');
  assert.ok(tower.includes('setInterval'), 'per-panel timer');
  assert.ok(tower.includes("creativeType === 'video'"), 'video poster branch');
  assert.ok(tower.includes('videoWidth'), 'poster drawn from video frame');
});

check('console links to the manager; manager is not in the portal registry', () => {
  assert.ok(read('app/console/page.jsx').includes('/ad-spaces'), 'console links to /ad-spaces');
  assert.ok(!read('lib/i18n/satellites.ts').includes('ad-spaces'), 'manager stays unseated');
});

check('migration file exists: queue table + public bucket, no live table', () => {
  const sql = read('supabase/migrations/20261027_billboard_ads.sql');
  assert.ok(sql.includes('billboard_queue'), 'queue table');
  assert.ok(sql.includes('billboard-creatives'), 'creative bucket');
  assert.ok(!sql.includes('CREATE TABLE public.billboard_ads'), 'no live billboard table');
});

// --- ownership cap (Merlin, 2026-10-27 — hard rule) ---
check('ownership cap: satellite mapping is 4 billboards per satellite', () => {
  assert.equal(satelliteForBillboard(1), 0);
  assert.equal(satelliteForBillboard(4), 0);
  assert.equal(satelliteForBillboard(5), 1);
  assert.equal(satelliteForBillboard(44), 10);
  assert.equal(satelliteForBillboard(0), null);
  // Dec 9, 2026: the 44-cap is raised to 96, so boards 45–96 are real
  // boards on satellites 11–23 (tower 11 holds 45–48, …, tower 23
  // holds 93–96); only 97+ is out of range now.
  assert.equal(satelliteForBillboard(45), 11);
  assert.equal(satelliteForBillboard(96), 23);
  assert.equal(satelliteForBillboard(97), null);
  assert.equal(normalizeCompany('  Acme '), 'acme');
});

check('ownership cap: same company, same satellite, different billboard conflicts', () => {
  const holdings = [{ companyName: 'Acme', billboardNumber: 6, house: false }];
  const hit = findOwnershipConflict({ companyName: 'Acme', billboardNumber: 5, holdings, isHouse: false });
  assert.deepEqual(hit, { billboardNumber: 6, satellite: 1 });
});

check('ownership cap: same billboard, different satellite, or house never conflicts', () => {
  const holdings = [
    { companyName: 'Acme', billboardNumber: 6, house: false },
    { companyName: 'Beta', billboardNumber: 7, house: true },
  ];
  // Same billboard as the holding: fine (rotation list).
  assert.equal(findOwnershipConflict({ companyName: 'Acme', billboardNumber: 6, holdings, isHouse: false }), null);
  // Different satellite (billboard 9 is tower 2): fine.
  assert.equal(findOwnershipConflict({ companyName: 'Acme', billboardNumber: 9, holdings, isHouse: false }), null);
  // Placing a house ad never conflicts, even on the same satellite.
  assert.equal(findOwnershipConflict({ companyName: 'Acme', billboardNumber: 7, holdings, isHouse: true }), null);
  // A house holding never blocks a third-party placement.
  assert.equal(findOwnershipConflict({ companyName: 'Beta', billboardNumber: 5, holdings, isHouse: false }), null);
  // Company match is case-insensitive.
  assert.ok(findOwnershipConflict({ companyName: 'ACME', billboardNumber: 5, holdings, isHouse: false }) !== null);
});

check('ownership cap: manifest holdings carry the house flag', () => {
  const manifest = {
    billboards: {
      5: { intervalSeconds: 15, entries: [{ company: 'Acme', link: 'https://a.example', creativeType: 'image', creativeUrl: 'https://x.example/a.png', house: false }] },
      6: { intervalSeconds: 15, entries: [{ company: 'Olympus', link: 'https://olympusverse.com', creativeType: 'image', creativeUrl: 'https://x.example/o.png', house: true }] },
    },
  };
  const holdings = manifestHoldings(manifest);
  assert.equal(holdings.length, 2);
  assert.equal(holdings.find((h) => h.billboardNumber === 6).house, true);
  assert.equal(holdings.find((h) => h.billboardNumber === 5).house, false);
});

check('ownership cap: manager page + route enforce it; migration stores is_house', () => {
  const page = read('app/ad-spaces/page.jsx');
  assert.ok(page.includes('House / demo ad'), 'house checkbox');
  assert.ok(page.includes('one billboard per satellite per advertiser'), 'plain cap message');
  assert.ok(page.includes('SATELLITE'), 'satellite named in the editor header');
  const route = read('app/api/billboards/queue/route.js');
  assert.ok(route.includes('findOwnershipConflict'), 'server cap check');
  assert.ok(route.includes('is_house: isHouse'), 'house flag stored on stage');
  const sql = read('supabase/migrations/20261027_billboard_ads.sql');
  assert.ok(sql.includes('is_house boolean'), 'is_house column');
});

// --- prices: settled rule (Merlin, 2026-10-27) ---
check('prices: manager note states the settled rule exactly, no other rise trigger', () => {
  const page = read('app/ad-spaces/page.jsx');
  assert.ok(page.includes('$10 CAD/month'), 'current rotating price');
  assert.ok(page.includes('$25 CAD/month'), 'current solo price');
  assert.ok(page.includes('1,000,000'), 'single override threshold');
  assert.ok(page.includes('$50 rotating / $200 solo'), 'override prices');
  assert.ok(page.includes('990,000'), 'notice threshold');
  assert.ok(page.includes('in-app pop-up'), 'pop-up notice');
  assert.ok(page.includes('opt out'), 'opt-out chance');
  assert.ok(page.includes('house/demo ads never pay'), 'house ads exempt from paying');
  assert.ok(page.toLowerCase().includes('permanent'), 'permanent except the one override');
  assert.ok(page.includes('billing is not wired into this manager yet'), 'honest: no billing here');
  for (const rel of ['app/ad-spaces/page.jsx', 'app/api/billboards/queue/route.js', 'lib/billboards/validate.js', 'lib/billboards/overrides.js']) {
    const text = read(rel).toLowerCase();
    assert.ok(!text.includes('launch price'), `${rel} must not say launch price`);
    assert.ok(!text.includes('rises as users grow'), `${rel} must not carry the old rise wording`);
    assert.ok(!text.includes('rises later') && !text.includes('price rise'), `${rel} must not promise another rise`);
  }
});

console.log(`billboard-ads: ${passed} checks passed`);
