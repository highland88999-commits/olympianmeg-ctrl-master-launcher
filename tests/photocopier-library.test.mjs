// Photocopier library law (Merlin, Dec 25 2026): library shareable
// to friends/Agora/Alexandria, SKU per copy, SQL inventory, black
// hole spits one out per transaction and notifies the seller.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  baseSku, copySku, copySkus, validateStock, validateDestinations,
  inventoryState, agoraPostFor, spitOutNotice, listingVisibleTo, publicListing,
} from '../lib/photocopier/library.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0;
const ok = (cond, name) => { assert(cond, name); pass += 1; };

// Merlin's example: 8 tomatoes, sell them, Agora.
const v = validateStock({
  title: 'Tomatoes', kind: 'physical', quantity: 8, price_gold: 5,
  destinations: ['agora'],
});
ok(v.ok && v.value.quantity === 8 && v.value.price_gold === 5, '8 tomatoes stock');
ok(v.value.destinations.join() === 'agora', 'shared to Agora');
const sku = baseSku('Tomatoes', 'a1b2c3d4');
ok(sku === 'OLY-TOMATOES-A1B2C3', `base sku readable: ${sku}`);
const skus = copySkus(sku, 8);
ok(skus.length === 8 && skus[0].endsWith('-001') && skus[7].endsWith('-008'), 'each copy own SKU');
ok(new Set(skus).size === 8, 'SKUs unique');
ok(copySku(sku, 8, 8) === skus[7], 'serial law');

// Validation honesty.
ok(!validateStock({ title: '', quantity: 8 }).ok, 'nameless refused');
ok(!validateStock({ title: 'X', quantity: 0 }).ok, 'zero refused');
ok(!validateStock({ title: 'X', quantity: 10000 }).ok, 'over cap refused');
ok(!validateStock({ title: 'X', quantity: 1, price_gold: -1 }).ok, 'negative price refused');
ok(validateStock({ title: 'X', quantity: 1 }).value.price_gold === 0, 'free default');
ok(validateDestinations(['agora', 'mars', 'friends']).join() === 'friends,agora', 'destinations filtered');
ok(validateDestinations([]).length === 0, 'private library is a choice');

// Inventory: hole holds, spits, sold out.
const full = inventoryState({ quantity_total: 8, quantity_available: 8 });
ok(full.available === 8 && full.spitOut === 0 && !full.soldOut, 'hole holds 8');
const mid = inventoryState({ quantity_total: 8, quantity_available: 3 });
ok(mid.spitOut === 5 && /3 of 8/.test(mid.label), 'five spit out');
const empty = inventoryState({ quantity_total: 8, quantity_available: 0 });
ok(empty.soldOut && /spit out all 8/.test(empty.label), 'sold out named');

// Agora announcement carries SKU + honest count + shelf pointer.
const post = agoraPostFor({
  title: 'Tomatoes', description: 'Vine ripe.', sku,
  quantity_total: 8, quantity_available: 8, price_gold: 5,
});
ok(/8 available/.test(post.title) && post.body.includes(sku), 'agora post names stock + sku');
ok(post.body.includes('hitchhikers-guide'), 'agora post points at shelf');

// Seller notified on every spit; buyer receipt names the SKU.
const notice = spitOutNotice({
  item: { title: 'Tomatoes' }, copy: { sku: skus[0] }, remaining: 7, buyerName: 'Brooke',
});
ok(/spit out a Tomatoes/.test(notice.seller.title) && notice.seller.body.includes(skus[0]), 'seller notified');
ok(/7 left/.test(notice.seller.body), 'remaining named');
const last = spitOutNotice({ item: { title: 'Tomatoes' }, copy: { sku: skus[7] }, remaining: 0 });
ok(/sold out/.test(last.seller.body), 'last spit says sold out');
ok(notice.buyer.body.includes(skus[0]), 'buyer receipt SKU');

// Visibility: owner, public shelves, friends only when friend.
const agoraItem = { owner_id: 'me', destinations: ['agora'] };
ok(listingVisibleTo(agoraItem, { viewerId: 'anyone' }), 'agora public');
ok(listingVisibleTo({ owner_id: 'me', destinations: ['alexandria'] }, {}), 'alexandria public');
ok(listingVisibleTo({ owner_id: 'me', destinations: [] }, { viewerId: 'me' }), 'owner sees private');
ok(!listingVisibleTo({ owner_id: 'me', destinations: [] }, { viewerId: 'you' }), 'private hidden');
ok(listingVisibleTo({ owner_id: 'me', destinations: ['friends'] }, { viewerId: 'you', isFriend: true }), 'friend sees');
ok(!listingVisibleTo({ owner_id: 'me', destinations: ['friends'] }, { viewerId: 'you', isFriend: false }), 'stranger does not');
ok(publicListing({ ...agoraItem, quantity_total: 8, quantity_available: 8 }).inventory_label.includes('8 of 8'), 'public listing label');

// SQL staged, NOT run: file exists, atomic spit, RLS deny-all.
const sql = fs.readFileSync(path.join(ROOT, 'supabase/photocopier-library.sql'), 'utf8');
ok(sql.includes('STAGED, NOT RUN'), 'sql says not run');
ok(sql.includes('photocopier_spit_out') && sql.includes('for update'), 'atomic spit row-lock');
ok(sql.includes('photocopier_return_copy'), 'compensation return');
ok((sql.match(/enable row level security/g) || []).length === 3, 'RLS all tables');
ok(!/create policy/i.test(sql), 'no public policies');
ok(sql.includes("destinations <@ array['friends', 'agora', 'alexandria']"), 'destination law in sql');

// API + UI wiring pins.
const route = fs.readFileSync(path.join(ROOT, 'app/api/hitchhikers-guide/library/route.js'), 'utf8');
ok(route.includes("rpc('photocopier_spit_out'"), 'route spits via rpc');
ok(route.includes('photocopier_return_copy'), 'route returns copy on settlement failure');
ok(route.includes("from('agora_posts')"), 'agora share posts');
ok(route.includes("kind: 'photocopier_spit_out'"), 'seller notification kind');
ok(route.includes('offline'), 'honest offline until SQL runs');
const page = fs.readFileSync(path.join(ROOT, 'app/hitchhikers-guide/page.jsx'), 'utf8');
ok(page.includes('Library') && page.includes('Stock') && page.includes('Agora'), 'guide library panel');
ok(page.includes('8 tomatoes'), 'tomato example in plain words');
ok(page.includes('spitVisual'), 'hole visibly spits');
const alex = fs.readFileSync(path.join(ROOT, 'app/alexandria/page.tsx'), 'utf8');
ok(alex.includes('Photocopier shelf') && alex.includes('destination=alexandria'), 'alexandria shelf wired');

console.log(`photocopier-library PASS ${pass}`);
