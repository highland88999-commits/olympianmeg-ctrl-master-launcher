// Pure-logic tests: house showcase, ambience, presence, sell-picker merge.
// Run: node tests/auction-flaws.test.mjs
import {
  HOUSE_SHOWCASE, houseShowcaseFor, AMBIENCE_TREATMENTS, ambienceTreatment,
  countFreshViewers, presenceLabel, PICKER_CATEGORIES, saberToCreation,
  mergeCreations, sellFormEnabled, endsMinValue,
} from '../app/auction-house/auction.js';
import { AUCTION_WRAPS, auctionWrapStyle } from '../lib/auction/wraps.js';
import { sellerAccountIds } from '../lib/auction/owner-accounts.js';

let passed = 0, failed = 0;
const t = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };

// House showcase: labelled, never biddable/priced
t('showcase nonempty', HOUSE_SHOWCASE.length >= 6);
t('all house-labelled', HOUSE_SHOWCASE.every((h) => h.house === true && /not for sale|Showcase only/i.test(h.blurb)));
t('no prices/bids/sellers', HOUSE_SHOWCASE.every((h) => !('starting_bid_cents' in h) && !('current_bid_cents' in h) && !('seller_id' in h)));
t('category filter', houseShowcaseFor('weapon').every((h) => h.category === 'weapon') && houseShowcaseFor('weapon').length >= 1);
t('all = everything', houseShowcaseFor('all').length === HOUSE_SHOWCASE.length);

// Ambience modes visibly differ
const modes = ['video', 'still', 'off'];
t('three treatments', modes.every((m) => AMBIENCE_TREATMENTS[m]));
t('overlays differ', new Set(modes.map((m) => ambienceTreatment(m).overlay)).size === 3);
t('header filters differ', new Set(modes.map((m) => ambienceTreatment(m).headerFilter)).size === 3);
t('unknown mode falls back', ambienceTreatment('bogus') === AMBIENCE_TREATMENTS.still);

// Presence: real fresh viewers only
const now = 1_000_000_000_000;
const rows = [
  { user_id: 'a', last_seen: new Date(now - 1000).toISOString() },
  { user_id: 'a', last_seen: new Date(now - 2000).toISOString() },
  { user_id: 'b', last_seen: new Date(now - 91_000).toISOString() },
  { user_id: 'c', last_seen: new Date(now - 89_000).toISOString() },
];
t('fresh distinct count', countFreshViewers(rows, now) === 2);
t('non-array = unknown null', countFreshViewers(null, now) === null);
t('label null hides', presenceLabel(null) === null);
t('label singular/plural', presenceLabel(1) === '1 watching now' && presenceLabel(3) === '3 watching now');

// Picker: categories + saber merge + owner union
t('picker includes creature/asset_link', ['creature', 'asset_link', 'weapon'].every((c) => PICKER_CATEGORIES.some((p) => p.value === c)));
const saber = { uid: 'u1', id: 'saber-forge-x', name: 'Dawn Saber', meta: { source: 'saber-forge', saberForge: { crystal: 'amber' } } };
t('saber converts', saberToCreation(saber)?.category === 'weapon' && saberToCreation(saber)?.source === 'saber-forge');
t('non-saber ignored', saberToCreation({ uid: 'x', meta: { source: 'drop' } }) === null);
const server = [
  { id: 'a1', display_name: 'World', category: 'world', is_listed: false, from_other_account: true },
  { id: 'a2', display_name: 'Listed', category: 'object', is_listed: true },
];
const merged = mergeCreations(server, [saber, { uid: 'u2', meta: {} }]);
t('merge: saber + other-account, listed dropped', merged.length === 2 && merged[0].source === 'saber-forge' && merged[1].from_other_account);
const minted = mergeCreations([{ id: 'a3', is_listed: false, generation_params: { backpack_uid: 'u1' } }], [saber]);
t('minted saber not duplicated', minted.length === 1 && minted[0].id === 'a3');
t('sell form gated', !sellFormEnabled({ loading: false, creations: [] }) && sellFormEnabled({ loading: false, creations: [{}] }) && !sellFormEnabled({ loading: true, creations: [{}] }));

// Owner union: Merlin both accounts, general user own only
t('owner union', sellerAccountIds({ id: 'm1', email: 'highland88999@gmail.com' }, ['m1', 'm2']).sort().join() === 'm1,m2');
t('general user own only', sellerAccountIds({ id: 'g1', email: 'someone@example.com' }, ['m1', 'm2']).join() === 'g1');

// datetime-local min + wraps registry
t('ends min format', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(endsMinValue(now)));
t('12 wraps', AUCTION_WRAPS.length === 12);
t('wrap paths + fallback', AUCTION_WRAPS.every((w) => w.path.startsWith('/textures/auction/') && w.fallback));
t('wrap style layers fallback', auctionWrapStyle('lot-card').backgroundImage.includes('url(/textures/auction/lot-card.jpg)'));

console.log(`auction-flaws: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
