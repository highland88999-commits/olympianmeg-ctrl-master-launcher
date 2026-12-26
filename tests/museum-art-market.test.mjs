// tests/museum-art-market.test.mjs
// Museum three pages (Merlin, Dec 26 2026): page 1 all graphics
// expanding down, page 2 upload art earning the portion of the
// $1-per-10 dollar relative to downloads, page 3 non-AI art at the
// artist's price, Olympus 3% / artist 97%, no $1 fee, no minimum,
// share link per piece. SQL staged, not run — API honest offline.
// Run: node tests/museum-art-market.test.mjs (from the repo root).
import {
  artistShareForDownloads, nonAiSplit, parsePriceToCents, formatCents,
  pieceSlug, isValidSlug, sharePath, validatePiece,
  ARTIST_CENTS_PER_DOWNLOAD, PLATFORM_FEE_CENTS, PAGE_BY_WING,
} from '../lib/museum/art-market.js';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- Page 2: portion of the dollar per 10 ---
t('one download earns 10c (1 of 10)', ARTIST_CENTS_PER_DOWNLOAD === 10);
t('1 of 10 = $0.10', artistShareForDownloads(1) === 10);
t('3 of 10 = $0.30', artistShareForDownloads(3) === 30);
t('all 10 = the whole dollar', artistShareForDownloads(10) === 100);
t('0 downloads = 0', artistShareForDownloads(0) === 0);
t('25 downloads = $2.50 across packs', artistShareForDownloads(25) === 250);

// --- Page 3: 97/3, no $1 fee, no minimum ---
t('no platform fee', PLATFORM_FEE_CENTS === 0);
const ten = nonAiSplit(1000);
t('$10: artist 970', ten.artistCents === 970);
t('$10: Olympus 30', ten.olympusCents === 30);
t('$10: fee 0', ten.platformFeeCents === 0);
t('shares sum to price', ten.artistCents + ten.olympusCents === 1000);
t('1 cent: artist keeps the cent (no minimum)', nonAiSplit(1).artistCents === 1 && nonAiSplit(1).olympusCents === 0);
t('free: all zero', nonAiSplit(0).artistCents === 0 && nonAiSplit(0).olympusCents === 0);
t('$12.50 split', nonAiSplit(1250).artistCents === 1212 && nonAiSplit(1250).olympusCents === 38);

// --- Artist picks the price ---
t('empty price rejected, never silently free', !parsePriceToCents('').ok);
t('missing price rejected', !parsePriceToCents(undefined).ok);
t('0 typed on purpose is free', parsePriceToCents('0').ok && parsePriceToCents('0').cents === 0);
t('12.50 -> 1250', parsePriceToCents('12.50').cents === 1250);
t('$7 -> 700', parsePriceToCents('$7').cents === 700);
t('negative rejected', !parsePriceToCents('-5').ok);
t('letters rejected', !parsePriceToCents('abc').ok);
t('formatCents', formatCents(970) === '$9.70' && formatCents(5) === '$0.05');

// --- Share links ---
t('slug readable + suffix', pieceSlug('My Sunset!', 'abc123') === 'my-sunset-abc123');
t('slug valid', isValidSlug('my-sunset-abc123'));
t('slug rejects path tricks', !isValidSlug('../etc') && !isValidSlug('a/b'));
t('page 2 share path', sharePath({ wing: 'credits', slug: 'x-1' }) === '/museum?page=2&piece=x-1');
t('page 3 share path', sharePath({ wing: 'nonai', slug: 'x-1' }) === '/museum?page=3&piece=x-1');
t('wing pages', PAGE_BY_WING.credits === 2 && PAGE_BY_WING.nonai === 3);

// --- Upload validation ---
const owner = 'user-123';
const good = {
  wing: 'credits', title: 'Sunset', description: '',
  storage_path: `museum-art/${owner}/abc.jpg`, content_type: 'image/jpeg',
};
t('credits piece valid, no price', validatePiece(good, owner).ok && validatePiece(good, owner).value.price_cents === null);
t('other user folder rejected', !validatePiece({ ...good, storage_path: 'museum-art/someone-else/abc.jpg' }, owner).ok);
t('title required', !validatePiece({ ...good, title: ' ' }, owner).ok);
t('nonai needs price', !validatePiece({ ...good, wing: 'nonai', non_ai_attested: true }, owner).ok);
t('nonai needs attestation', !validatePiece({ ...good, wing: 'nonai', price: '10' }, owner).ok);
const nonai = validatePiece({ ...good, wing: 'nonai', price: '10', non_ai_attested: true }, owner);
t('nonai valid at artist price', nonai.ok && nonai.value.price_cents === 1000);
t('nonai free valid', validatePiece({ ...good, wing: 'nonai', price: '0', non_ai_attested: true }, owner).ok);

// --- Wiring pins ---
const page = read('app/museum/page.jsx');
t('page nav three pages', /Page 1 · Museum/.test(page) && /Page 2 · Your Art/.test(page) && /Page 3 · Non-AI Art/.test(page));
t('swipe turns pages', /onTouchStart/.test(page) && /onTouchEnd/.test(page));
t('graphics wall expands down', /All Olympus graphics/.test(page) && /IntersectionObserver/.test(page) && /Show more graphics/.test(page));
t('page 2 explains portion of the dollar', /portion of that dollar/.test(page) && /3 of 10 earns \$0\.30/.test(page));
t('page 3 explains 97/3 no fee no minimum', /keep 97%/.test(page) && /do not\s+collect the \$1\.00 fee/.test(page) && /no\s+minimum/.test(page));
t('share link copy on tiles', /Copy share link/.test(page));
t('no coming-soon placeholder', !/coming soon|under construction/i.test(page));

const graphicsRoute = read('app/api/museum/graphics/route.js');
t('graphics route reads the catalog', /TEXTURE_DATABASE/.test(graphicsRoute));
t('graphics route leaves missing files unhung', /existsSync/.test(graphicsRoute));

const redeem = read('app/api/gallery/redeem/route.js');
t('catalog graphics redeem 1 credit', /textureById/.test(redeem));
const download = read('app/api/gallery/download/[token]/route.js');
t('download serves catalog + hung pieces', /textureById/.test(download) && /ITEMS\.find/.test(download));

const artRedeem = read('app/api/museum/art/redeem/route.js');
t('page 2 spends gallery credit', /gallery_credit_apply/.test(artRedeem));
t('page 2 settles artist portion', /settleCreditDownload/.test(artRedeem));
const checkout = read('app/api/museum/art/checkout/route.js');
t('page 3 checkout stamps museum-nonai', /museum-nonai/.test(checkout));
t('checkout price from piece row', /unit_amount: split\.priceCents/.test(checkout));
const webhook = read('app/api/gallery/webhook/route.js');
t('webhook settles non-AI sale', /settleNonAiSale/.test(webhook));
t('webhook claws back refund', /reverseNonAiSale/.test(webhook));

const sql = read('supabase/museum-art-market.sql');
t('SQL staged not run note', /STAGED, NOT RUN/.test(sql));
t('SQL RLS on both tables', /museum_art_pieces enable row level security/.test(sql) && /museum_art_sales enable row level security/.test(sql));
t('SQL platform fee pinned 0', /platform_fee_cents = 0/.test(sql));
t('SQL private bucket', /'museum-art', 'museum-art', false/.test(sql));
t('SQL no minimum price', /price_cents >= 0/.test(sql) && !/price_cents >= [1-9]/.test(sql));

const server = read('lib/museum/art-server.js');
t('honest offline message names the wait', /waiting on Merlin/.test(server));
t('artist wallet credit program', /museum-art/.test(server));

t('upload-url route exists', existsSync(join(root, 'app/api/museum/art/upload-url/route.js')));
t('art route exists', existsSync(join(root, 'app/api/museum/art/route.js')));

console.log(`museum-art-market: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
