// tests/ui-declutter.test.mjs
// UI declutter (2026-09-29): launcher shell declutter + transport controls.
//
// Static source assertions for Merlin's 4 directives:
//   1. Transport controls: slim prev/next row directly above the collapsed
//      radio bar (RadioBar.jsx), safe-area aware.
//   2. Floating video button = the single program home; no other program
//      entry points in the shell (page.jsx).
//   3. Homepage restored toward the original composition (no portal gate
//      field; orbit rings visual-only).
//   4. Portals declutter: SpacePortalGates removed from the interface; the
//      original launch-travel portal effects stay.
// Plus: the waste-extraction FEED/SIGNAL label collision fix.
//
// Run: node --test tests/ui-declutter.test.mjs  (from the repo root)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync('app/page.jsx', 'utf8');
// Phase 2b (2026-09-30): the home 3D scene was code-split out of app/page.jsx
// into components/HomeScene.jsx. Scene assertions read the scene file.
const scene = readFileSync('components/HomeScene.jsx', 'utf8');
const radioBar = readFileSync('components/radio/RadioBar.jsx', 'utf8');
const rings = readFileSync('components/GodOrbitRings.jsx', 'utf8');
const waste = readFileSync('app/waste-extraction/page.jsx', 'utf8');

test('1. transport strip: prev/next buttons exist above the collapsed bar', () => {
  assert.ok(radioBar.includes("aria-label=\"Previous track\""), 'previous button present');
  assert.ok(radioBar.includes("aria-label=\"Next track\""), 'next button present');
  assert.ok(radioBar.includes('Track transport'), 'transport group labeled');
});

test('1. transport strip uses the real prev control from the radio provider', () => {
  assert.ok(radioBar.includes('next, prev, toggleShuffle'), 'prev destructured from useRadio');
  assert.ok(radioBar.includes('onClick={prev}'), 'previous button wired to prev');
});

test('1. transport strip renders only when the library sheet is closed', () => {
  assert.ok(radioBar.includes('{!sheetOpen && ('), 'strip hidden while sheet open');
});

test('1. transport strip sits above the safe-area-padded bar', () => {
  const stripIdx = radioBar.indexOf('Track transport');
  const barIdx = radioBar.indexOf('COLLAPSED — slim bar');
  assert.ok(stripIdx > -1 && barIdx > -1 && stripIdx < barIdx,
    'strip is positioned above the collapsed bar in the source order');
  assert.ok(radioBar.includes("paddingBottom: 'env(safe-area-inset-bottom)'"),
    'bar keeps safe-area clearance below the strip');
});

test('2/4. portal gate field is gone from the interface', () => {
  assert.ok(!page.includes('SpacePortalGates'), 'no SpacePortalGates in page.jsx');
  assert.ok(!page.includes("from '@/components/SpacePortalGates'"), 'no portal import in page.jsx');
});

test('2/4. launch-travel portals (the original portals) are preserved', () => {
  assert.ok(scene.includes('portalTex={kingHoleTex}'), 'travel portal texture still wired');
  assert.ok(scene.includes('payloadTex={payloadTex}'), 'travel payload portal still wired');
});

test('2. orbit rings are visual-only: no launcher passed from the shell', () => {
  // Hub rework (2026-09-30): rings render with no launcher at all — the
  // shell passes no launcher, not even satIndex. Launching lives in the
  // satellite menu.
  // ANGLE-VIEW GATE (Merlin, Dec 9, 2026): the rings now take the
  // angle-view ref so the billboard tilt gates on the button — a ref,
  // not a launcher, so the no-launcher rule still holds.
  const tag = scene.match(/<GodOrbitRings[^>]*>/);
  assert.ok(tag, 'rings render in the scene');
  assert.ok(!/onLaunch|canLaunch|satIndex/.test(tag[0]),
    'no launcher props on the rings');
});

test('2. orbit nodes never launch without an explicit launcher', () => {
  // Hub rework (2026-09-30): the rings file carries no launch wiring at all —
  // there is no onLaunch to guard; nodes cannot launch, period.
  assert.ok(!rings.includes('onLaunch'), 'no onLaunch wiring in the rings');
});

test('2. floating video button menu is the single program launcher', () => {
  assert.ok(page.includes('<SatelliteMenu'), 'satellite menu rendered from the floating button');
  // Planet lists (2026-12-06): the menu launches through handleMenuLaunch,
  // the one menu-to-satellite function — planet: dives go to pickJupiter/
  // pickMars, everything else delegates to launchPocketUniverse.
  assert.ok(page.includes('onLaunch={handleMenuLaunch}'),
    'menu launches through the one menu-to-satellite function');
  assert.ok(page.includes('launchPocketUniverse(route, key, pos)'),
    'non-planet launches still delegate to launchPocketUniverse');
});

test('2. stake.com native ad inventory is untouched', () => {
  assert.ok(page.includes('onLaunchExternal'), 'tower ad panels still wired');
});

test('5. waste-extraction is a fullscreen 3D world, feeds preserved in INFO', () => {
  // Legacy holoframe viewport converted Dec 22 — FEED/SIGNAL boxed
  // labels are gone with the frame; no label collision can recur.
  assert.ok(waste.includes('RenewalWorldPage'), 'fullscreen Renewal world');
  assert.ok(waste.includes('slug="waste-extraction"'), 'extraction world slug');
  assert.ok(waste.includes('FEEDS'), 'legacy feeds preserved in INFO');
  assert.ok(!waste.includes('SIM SIGNAL'), 'boxed signal pill deleted');
});
