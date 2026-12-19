import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  MAX_VIEWERS, canAcceptViewer, decodeEvent, encodeEvent, eventFromHash,
  eventLink, isRoomCode, makeRoomCode, normalizeEvent, viewerStateCopy,
  viewportChannel,
} from '../lib/persephone/viewport.js';
import { PERSEPHONE_WRAPS } from '../lib/persephone/wraps.js';
import { parseArtistPriceCents, validateArtistTicket, getLegacyTicket } from '../lib/persephone/tickets.js';
import { splitLedger } from '../lib/persephone/ledger.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n += 1; };

// Room codes
ok(isRoomCode(makeRoomCode(() => 0.5)), 'generated code valid');
ok(!isRoomCode('ABC'), 'short code invalid');
ok(!isRoomCode('AB0O12'), 'ambiguous glyphs invalid');

// Event validation
ok(normalizeEvent({ title: 'Set', performer: 'DJ', code: 'ABC234' }).ok, 'valid event');
ok(!normalizeEvent({ title: '', performer: 'DJ', code: 'ABC234' }).ok, 'title required');
ok(!normalizeEvent({ title: 'Set', performer: '', code: 'ABC234' }).ok, 'performer required');

// Link round-trip, unicode, fragment only
const ev = { title: 'Nuit — Été 🎧', performer: 'Persephone & Co', when: 'Tonight 9pm', code: 'K7QX2M' };
const link = eventLink('https://olympusverse.com/', ev);
ok(link.startsWith('https://olympusverse.com/persephone/event#e='), 'event link shape');
ok(!link.includes('?'), 'no query — event never sent to server');
const back = eventFromHash(new URL(link).hash);
ok(back.title === ev.title && back.performer === ev.performer && back.code === ev.code, 'unicode round-trip');
ok(decodeEvent('garbage!!!') === null, 'broken payload null');
ok(eventFromHash('#nothing') === null, 'missing payload null');
ok(encodeEvent({ title: '', performer: '', code: '' }) === null, 'invalid event no link');

// Channel + cap honesty
ok(viewportChannel('k7qx2m') === 'persephone-viewport-K7QX2M', 'channel name');
ok(canAcceptViewer(MAX_VIEWERS - 1) && !canAcceptViewer(MAX_VIEWERS), 'viewer cap');
ok(viewerStateCopy('full', ev).includes(String(MAX_VIEWERS)), 'full copy states cap');
ok(viewerStateCopy('waiting', ev).includes("hasn't gone live"), 'waiting copy honest');

// The artist picks the price — no house catalog, no imposed tiers.
ok(parseArtistPriceCents('') === null, 'empty price is not silently free');
ok(parseArtistPriceCents('0') === 0, 'artist can choose free');
ok(parseArtistPriceCents('12.50') === 1250, 'artist price parses to cents');
ok(parseArtistPriceCents('-5') === null, 'negative price rejected');
ok(validateArtistTicket({ name: 'General', priceCents: 0, qty: 2 }).ok, 'free artist ticket valid');
ok(validateArtistTicket({ name: 'General', priceCents: 3333, qty: 2 }).totalCents === 6666, 'total uses artist price');
ok(!validateArtistTicket({ name: 'General', priceCents: -1, qty: 1 }).ok, 'negative artist price invalid');
ok(getLegacyTicket('ga') && !('priceCents' in getLegacyTicket('ga')), 'legacy id carries no price');

// House cut settled rule: 10% of net + $1/order
const split = splitLedger({ grossCents: 100000, stripeFeesCents: 3200, costsCents: 20000, transactions: 40 });
ok(split.netCents === 76800, 'net = gross - fees - costs');
ok(split.houseCutCents === 7680, 'house 10% of net');
ok(split.platformFeeCents === 4000, '$1 x orders');
ok(split.artistPayoutCents === 76800 - 7680 - 4000, 'artist remainder');

// Wraps package
ok(PERSEPHONE_WRAPS.length === 16, '16 wraps');
ok(new Set(PERSEPHONE_WRAPS.map((w) => w.id)).size === 16, 'wrap ids unique');
ok(PERSEPHONE_WRAPS.every((w) => !/magenta/i.test(w.prompt)), 'no magenta prompts');

// No raw bank storage anywhere in payout panel; legacy purge present
const payout = fs.readFileSync(new URL('../components/persephone/PayoutMethodPanel.jsx', import.meta.url), 'utf8');
ok(!/account_number|routing_number/.test(payout), 'no raw bank fields collected');
ok(payout.includes('removeItem(LEGACY_KEY)'), 'legacy raw record purged');
ok(payout.includes('/wallet'), 'real payouts via wallet/Connect');

// Viewport component honesty pins
const vp = fs.readFileSync(new URL('../components/persephone/Viewport.jsx', import.meta.url), 'utf8');
ok(vp.includes('MAX_VIEWERS') && vp.includes('future build'), 'cap + ingest honesty in UI');
ok(vp.includes('getDisplayMedia') && vp.includes('getUserMedia'), 'screen + camera sources');
ok(vp.includes('RTCPeerConnection'), 'real WebRTC');

console.log(`persephone-viewport ${n}/${n} pass`);
