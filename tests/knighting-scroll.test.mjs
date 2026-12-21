// tests/knighting-scroll.test.mjs — Camelot knighting script on
// a graphic (Merlin, Dec 21 2026): in-world scroll banner behind
// the Round Table + backpack keepsake, exact ceremony words.
// Run: node --test tests/knighting-scroll.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  KNIGHTING_SCRIPT,
  KNIGHTING_SCRIPT_TEXT,
  KNIGHTING_SCROLL_ART,
  KNIGHTING_SCROLL_ID,
  knightingScrollItemInput,
  paintKnightingScroll,
} from '../lib/excalibur/knighting-scroll.js';
import {
  KNIGHT_TITLE,
  grantExcalibur,
  grantKnightingScroll,
  hasKnightingScroll,
  knightingScrollEntry,
} from '../lib/excalibur/core.js';
import { emptyBackpackRecord, sanitizeBackpackRecord } from '../lib/backpack/backpack.js';
import { packItemIconPath } from '../lib/backpack/art.js';
import { trophyDetailFor } from '../lib/backpack/trophies.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('script: exact ceremony words, Defender title verbatim', () => {
  assert.ok(KNIGHTING_SCRIPT_TEXT.includes('You drew the sword.'));
  assert.ok(KNIGHTING_SCRIPT_TEXT.includes(KNIGHT_TITLE));
  assert.equal(KNIGHT_TITLE, 'Defender of Camelot and all its subsidiaries');
  assert.ok(KNIGHTING_SCRIPT_TEXT.includes('the realm is yours to guard'));
  assert.ok(KNIGHTING_SCRIPT[0].includes('KNIGHTING OF CAMELOT'));
  // Stage beats the ceremony actually plays.
  for (const beat of ['hilt', 'Pull', 'Kneel', 'left shoulder', 'RISE']) {
    assert.ok(KNIGHTING_SCRIPT_TEXT.includes(beat), beat);
  }
});

test('painter: draws every script line, mirrored border motif', () => {
  const texts = [];
  const fills = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    createLinearGradient: () => gradient,
    fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, stroke() {},
    fill() { fills.push(this.fillStyle); },
    fillText(text, x, y) { texts.push({ text, x, y, font: this.font }); },
    set fillStyle(v) { this._fill = v; }, get fillStyle() { return this._fill; },
  };
  paintKnightingScroll(ctx, 1536, 864);
  assert.deepEqual(texts.map((t) => t.text), [...KNIGHTING_SCRIPT]);
  for (const t of texts) {
    assert.equal(t.x, 768, 'centred');
    assert.ok(t.y > 200 && t.y < 840, 'inside the border');
  }
  // Border diamonds: many mirrored fills in both heraldic colours.
  assert.ok(fills.filter((f) => f === '#7a1f1f').length > 40);
  assert.ok(fills.filter((f) => f === '#c9a227').length > 40);
});

test('grant: scroll rides with Excalibur, once, never a stack', () => {
  const first = grantExcalibur(emptyBackpackRecord());
  assert.equal(first.granted, true);
  assert.equal(first.scrollGranted, true);
  assert.ok(hasKnightingScroll(first.record));
  const scroll = knightingScrollEntry(first.record);
  assert.equal(scroll.id, KNIGHTING_SCROLL_ID);
  assert.equal(scroll.kind, 'collectible');
  assert.equal(scroll.qty, 1);
  assert.equal(scroll.meta.art, KNIGHTING_SCROLL_ART);
  assert.equal(scroll.meta.title, KNIGHT_TITLE);
  assert.deepEqual(scroll.meta.script, [...KNIGHTING_SCRIPT]);

  const second = grantExcalibur(first.record);
  assert.equal(second.granted, false);
  assert.equal(second.scrollGranted, false);
  assert.equal(second.record.items.filter((e) => e.id === KNIGHTING_SCROLL_ID).length, 1);
  assert.equal(second.record.items.filter((e) => e.id === 'excalibur').length, 1);

  // Meta survives the record sanitize round-trip (account sync).
  const round = sanitizeBackpackRecord(JSON.parse(JSON.stringify(first.record)));
  assert.ok(hasKnightingScroll(round));
  assert.deepEqual(knightingScrollEntry(round).meta.script, [...KNIGHTING_SCRIPT]);
});

test('heal: existing knight gains the scroll without the sword', () => {
  const healed = grantKnightingScroll(emptyBackpackRecord());
  assert.equal(healed.granted, true);
  assert.equal(healed.record.items.filter((e) => e.id === 'excalibur').length, 0);
  const again = grantKnightingScroll(healed.record);
  assert.equal(again.granted, false);
  assert.equal(again.record.items.filter((e) => e.id === KNIGHTING_SCROLL_ID).length, 1);
  // Junk in, still a record out.
  assert.ok(grantKnightingScroll(null).entry);
});

test('keepsake display: icon, detail script, SVG asset on disk', () => {
  const input = knightingScrollItemInput();
  assert.equal(packItemIconPath({ id: input.id, kind: input.kind, meta: input.meta }), KNIGHTING_SCROLL_ART);
  const detail = trophyDetailFor({ kind: 'collectible', meta: input.meta }, null);
  assert.equal(detail, KNIGHTING_SCRIPT_TEXT);
  const asset = new URL(`../public${KNIGHTING_SCROLL_ART}`, import.meta.url);
  assert.ok(existsSync(asset), 'SVG twin ships with the build');
  const svg = readFileSync(asset, 'utf8');
  for (const line of KNIGHTING_SCRIPT) assert.ok(svg.includes(line), line);
  assert.ok(!/disney/i.test(svg), 'original graphic, no Disney assets');
});

test('wiring: in-world banner, opaque plate, backpack graphic', () => {
  const scene = read('app/excalibur/scene.js');
  assert.ok(scene.includes('paintKnightingScroll'), 'scroll painted in-world');
  assert.ok(scene.includes('MirroredRepeatWrapping'), 'mirrored wrap edges');
  assert.ok(scene.includes('back.rotation.y = Math.PI'), 'back face reads true, never mirrored');
  assert.ok(scene.includes('BoxGeometry(12.4, 7.1, 0.18)'), 'opaque plate between faces');
  const page = read('app/excalibur/page.jsx');
  assert.ok(page.includes('grantKnightingScroll'), 'existing knights heal the keepsake');
  assert.ok(page.includes('knighting scroll are in your backpack'));
  const hud = read('components/backpack/BackpackHud.jsx');
  assert.ok(hud.includes('meta.keepsake'), 'keepsake row selectable in realm pack');
  assert.ok(hud.includes('meta.art'), 'keepsake graphic opens in realm pack');
  const profile = read('components/profile/BackpackSection.jsx');
  assert.ok(profile.includes('meta.keepsake'), 'keepsake row selectable in profile');
  assert.ok(profile.includes('meta.art'), 'keepsake graphic opens in profile');
});
