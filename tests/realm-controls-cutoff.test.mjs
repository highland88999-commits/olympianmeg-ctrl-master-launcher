// Realm controls cutoff (Merlin Dec 29 2026 screenshot): the
// Skyscraper driving OFF + GRID orbs were clipped in half — the
// REALM panel was 72 wide, the two-orb row is 132. The panel rect
// must fit the row whole at phone sizes, stay clear of every fixed
// control, and never leave the viewport, portrait and compact.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { controlsLayout, REALM_PANEL_MAX_WIDTH } from '../lib/world/controls-core.js';

const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const ROW = 56 + 20 + 56; // OFF + gap + GRID
const PAD = 8; // panel padding 4 + 4

for (const [w, h] of [[320, 700], [360, 740], [390, 844], [430, 932], [844, 390], [700, 320], [568, 320]]) {
  test(`realm panel fits orbs whole, no cutoff/overlap ${w}x${h}`, () => {
    const l = controlsLayout({ width: w, height: h });
    const p = l.rects.realmPanel;
    // On-screen, fully.
    assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= w && p.y + p.h <= h, JSON.stringify(p));
    assert.ok(p.w <= REALM_PANEL_MAX_WIDTH);
    // At >=360 wide the whole two-orb row fits inside the panel;
    // at 320 the panel is the full clear width and host rows wrap.
    if (w >= 360) assert.ok(p.w >= ROW + PAD, `panel ${p.w} < row ${ROW + PAD}`);
    else assert.ok(p.w >= 56 + PAD, 'single orb fits whole when wrapped');
    // Clear of every fixed control the panel could cover.
    for (const k of ['character', 'grapple', 'view', 'aim', 'realm', 'info', 'joystick', 'snap']) {
      assert.equal(overlap(p, l.rects[k]), false, `realmPanel/${k} ${JSON.stringify(p)} vs ${JSON.stringify(l.rects[k])}`);
    }
  });
}

test('panel shrink-wraps right-anchored; driving row wraps', () => {
  const core = readFileSync(new URL('../components/world/ControlsCore.jsx', import.meta.url), 'utf8');
  assert.match(core, /width: 'max-content', maxWidth: R\.realmPanel\.w/);
  assert.match(core, /right: layout\.width - \(R\.realmPanel\.x \+ R\.realmPanel\.w\)/);
  const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /flexWrap: 'wrap', justifyContent: 'center'/);
});
