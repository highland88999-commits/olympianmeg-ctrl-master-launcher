// tests/skyscraper-hermes-portal.test.mjs
// Pins the Hermes Mall portal on the Skyscraper plaza (Merlin,
// Dec 28 2026): the digital display states the mall's intent
// (trade · travel · knowledge), the portal wrap matches the mall
// graphic/theme (gold light-streaks floor + lava border +
// magenta neon, through lib/mall/wraps.js — never bare strings),
// and tap OR walk-through goes to /hermes. The old silver box /
// green "HERMES UPLINK TERMINAL" / dead setActivePlot('HERMES')
// must not come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  HERMES_PORTAL_ROUTE,
  HERMES_PORTAL_PLOT,
  HERMES_PORTAL_HALO,
  HERMES_PORTAL_DISPLAY,
  HERMES_PORTAL_WRAP,
  HERMES_PORTAL_GEO,
  isWithinHermesPortal,
} from '../lib/skyscraper/hermes-portal.js';
import { MALL_MAGENTA } from '../lib/mall/layout.js';
import {
  MALL_FLOOR_TEXTURE_ID,
  MALL_BORDER_TEXTURE_ID,
  mallFloorTexturePath,
  mallBorderTexturePath,
} from '../lib/mall/wraps.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exterior = read('app/skyscraper/components/Exterior.jsx');

test('destination is /hermes for click and pass-through alike', () => {
  assert.equal(HERMES_PORTAL_ROUTE, '/hermes');
  assert.match(exterior, /window\.location\.assign\(HERMES_PORTAL_ROUTE\)/);
  // Tap: the portal group carries the pointer handler.
  assert.match(exterior, /onPointerDown=\{\(e\) => \{ e\.stopPropagation\(\); enter\(\); \}\}/);
  // Pass-through: camera entering the local volume fires enter().
  assert.match(exterior, /isWithinHermesPortal\(local\)\) enter\(\)/);
  // One fire only — no double navigation.
  assert.match(exterior, /if \(firedRef\.current\) return;/);
});

test('digital display shows the Hermes mall intent', () => {
  assert.equal(HERMES_PORTAL_DISPLAY.title, 'HERMES MALL');
  assert.equal(HERMES_PORTAL_DISPLAY.intent, 'TRADE · TRAVEL · KNOWLEDGE');
  const copy = [
    HERMES_PORTAL_DISPLAY.title,
    HERMES_PORTAL_DISPLAY.intent,
    ...HERMES_PORTAL_DISPLAY.lines,
    HERMES_PORTAL_DISPLAY.cta,
  ].join(' ').toLowerCase();
  for (const word of ['trade', 'travel', 'knowledge', 'mall', '/hermes']) {
    assert.ok(copy.includes(word), `display copy missing "${word}"`);
  }
  // Exterior paints exactly the spec copy, both faces.
  for (const field of ['title', 'intent', 'lines', 'cta']) {
    assert.ok(
      exterior.includes(`HERMES_PORTAL_DISPLAY.${field}`),
      `Exterior never paints display.${field}`,
    );
  }
  assert.equal(HERMES_PORTAL_HALO.text, 'HERMES MALL');
  assert.equal(HERMES_PORTAL_PLOT.mapName, 'Hermes Mall');
});

test('portal wrap matches the mall graphic and theme', () => {
  // Body/membrane/platform: the mall concourse floor graphic.
  assert.equal(HERMES_PORTAL_WRAP.bodyTextureId, MALL_FLOOR_TEXTURE_ID);
  assert.equal(HERMES_PORTAL_WRAP.bodyTexturePath, mallFloorTexturePath());
  // Trim: the mall lava-crack border graphic.
  assert.equal(HERMES_PORTAL_WRAP.borderTextureId, MALL_BORDER_TEXTURE_ID);
  assert.equal(HERMES_PORTAL_WRAP.borderTexturePath, mallBorderTexturePath());
  // Neon + sign ground: the mall magenta on the mall sign ground.
  assert.equal(HERMES_PORTAL_WRAP.accent, MALL_MAGENTA);
  assert.equal(HERMES_PORTAL_HALO.color, MALL_MAGENTA);
  assert.equal(HERMES_PORTAL_PLOT.mapColor, MALL_MAGENTA);
  assert.equal(HERMES_PORTAL_WRAP.signBackground, '#0b0714');
  // Loaded through the mall wrap loaders (mirrored every edge).
  // The platform under the portal wears the ONE shared Omega
  // platform graphic (Merlin Dec 28 2026, all platforms share).
  assert.match(exterior, /mallFloorTexture\(THREE, loader, HERMES_PORTAL_WRAP\.bodyTexturePath/);
  assert.match(exterior, /mallBorderTexture\(THREE, loader, HERMES_PORTAL_WRAP\.borderTexturePath/);
  assert.match(exterior, /material=\{sharedPlatformMat\}/);
  assert.ok(!exterior.includes('platformWrap'));
});

test('pass-through volume: inside the mouth fires, outside never does', () => {
  const g = HERMES_PORTAL_GEO;
  assert.equal(isWithinHermesPortal({ x: 0, y: 1.7, z: 0 }), true);
  assert.equal(isWithinHermesPortal({ x: g.passHalfW, y: g.passMaxY, z: g.passHalfDepth }), true);
  assert.equal(isWithinHermesPortal({ x: -g.passHalfW, y: 0, z: -g.passHalfDepth }), true);
  // Beside the posts, above the display, short of / past the
  // membrane, underground and on the tower floors: no fire.
  assert.equal(isWithinHermesPortal({ x: g.passHalfW + 0.1, y: 1.7, z: 0 }), false);
  assert.equal(isWithinHermesPortal({ x: 0, y: g.passMaxY + 0.1, z: 0 }), false);
  assert.equal(isWithinHermesPortal({ x: 0, y: 1.7, z: g.passHalfDepth + 0.1 }), false);
  assert.equal(isWithinHermesPortal({ x: 0, y: -70, z: 0 }), false);
  assert.equal(isWithinHermesPortal({ x: 0, y: 478, z: 0 }), false);
  assert.equal(isWithinHermesPortal(null), false);
  assert.equal(isWithinHermesPortal({ x: NaN, y: 1, z: 0 }), false);
  // The membrane exactly fills the mouth between the posts and
  // the pass volume matches it — no sliver, no early fire.
  assert.equal(g.membraneW, g.passHalfW * 2);
  assert.equal(g.postX - g.postW / 2, g.passHalfW);
  assert.equal(g.membraneH, g.passMaxY);
});

test('the dead uplink terminal is gone from the plaza', () => {
  assert.ok(!exterior.includes('HERMES UPLINK TERMINAL'));
  assert.ok(!exterior.includes("setActivePlot('HERMES')"));
  assert.ok(!exterior.includes('Hermes Uplink'));
  // The membrane keeps its PORTAL_ name so the engine wall test
  // (isWallHitName) never blocks walking through it.
  assert.match(exterior, /name="PORTAL_Hermes"/);
  assert.match(exterior, /<HermesMallPortal \/>/);
});
