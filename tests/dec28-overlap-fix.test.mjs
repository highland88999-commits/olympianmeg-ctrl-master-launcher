// Dec 28 footage overlaps (Merlin): GRIP/THROW/SPIN saber row
// touching ATTACK, MOUNT projected onto CHARACTER + name, banner
// text truncated with ellipsis, character menu behind controls.
// Law: plain circle orbs at the edges, smallest tappable
// footprint, scene centre clear, no overlaps — portrait and
// landscape, 320-430 wide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  HUD_RIGHT, hudRects, saberRects, mountRect, bannerRect, rectsOverlap,
} from '../lib/world/hud-layout.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const PORTRAIT = [[320, 640], [360, 740], [375, 667], [390, 844], [430, 932]];
const LANDSCAPE = [[844, 390], [667, 375], [932, 430]];

test('saber row: 44px orbs, 8px clear of ATTACK, clear of left column + banner', () => {
  assert.equal(HUD_RIGHT.saber.size, 44);
  for (const [w, h] of [...PORTRAIT, ...LANDSCAPE]) {
    const r = hudRects(w, h);
    for (const s of saberRects(w)) {
      assert.ok(!rectsOverlap(s, r.attack), `${w}x${h} saber/attack`);
      assert.ok(!rectsOverlap(s, r.pack), `${w}x${h} saber/pack`);
      assert.ok(!rectsOverlap(s, r.banner), `${w}x${h} saber/banner`);
      if (w <= 430) {
        assert.ok(!rectsOverlap(s, r.directory), `${w}x${h} saber/directory`);
        assert.ok(!rectsOverlap(s, r.character), `${w}x${h} saber/character`);
        assert.ok(!rectsOverlap(s, r.message), `${w}x${h} saber/message`);
      }
    }
    // Row hugs the right column: nearest orb ends 8px from ATTACK.
    const [nearest] = saberRects(w);
    assert.equal(r.attack.x - (nearest.x + nearest.w), 8);
  }
  // 320 wide: leftmost saber orb starts x=94, clear of 14..70 column.
  assert.equal(saberRects(320)[2].x, 94);
});

test('MOUNT fixed slot never overlaps CHARACTER/NEXUS/joystick/SNAP', () => {
  for (const [w, h] of PORTRAIT) {
    const r = hudRects(w, h);
    assert.equal(r.mount.x, 14, `${w} mount at left edge`);
    for (const k of ['character', 'nexus', 'joystick', 'snap', 'directory', 'secondary']) {
      assert.ok(!rectsOverlap(r.mount, r[k]), `${w}x${h} mount/${k}`);
    }
  }
  for (const [w, h] of LANDSCAPE) {
    const m = mountRect(w, h);
    const joystick = { x: 10, y: h - 10 - 96, w: 96, h: 96 }; // compact core
    const snap = { x: w / 2 - 28, y: h - 10 - 56, w: 56, h: 56 };
    assert.ok(!rectsOverlap(m, joystick), `${w}x${h} mount/joystick`);
    assert.ok(!rectsOverlap(m, snap), `${w}x${h} mount/snap`);
    assert.equal(m.y + m.h, h - 10, 'mount on bottom edge row');
  }
});

test('banner slot between columns, above saber row, wraps full text', () => {
  for (const [w] of [...PORTRAIT, ...LANDSCAPE]) {
    const b = bannerRect(w);
    if (w <= 430) {
      assert.ok(b.x >= 84 && b.x + b.w <= w - 84, `${w} banner between columns`);
    }
    assert.ok(b.y + b.h <= HUD_RIGHT.saber.top, `${w} banner above saber row`);
  }
  const page = read('../app/skyscraper/page.jsx');
  const stack = page.split('Pill stack')[1].split('furyHunt')[0];
  assert.doesNotMatch(stack, /textOverflow: 'ellipsis'/);
  assert.doesNotMatch(stack, /whiteSpace: 'nowrap'/);
  assert.match(stack, /overflowWrap: 'break-word'/);
  assert.match(page, /min\(340px, calc\(100vw - 168px\)\)/);
});

test('scene centre clear: saber/mount/banner avoid centre box', () => {
  for (const [w, h] of [...PORTRAIT, ...LANDSCAPE]) {
    const centre = { x: w * 0.4, y: h * 0.4, w: w * 0.2, h: h * 0.2 };
    for (const s of saberRects(w)) assert.ok(!rectsOverlap(s, centre), `${w}x${h} saber centre`);
    assert.ok(!rectsOverlap(mountRect(w, h), centre), `${w}x${h} mount centre`);
    // Banner is transient top-centre text: portrait it clears the
    // centre box; landscape it stays in the top band above centre.
    if (h > w) assert.ok(!rectsOverlap(bannerRect(w), centre), `${w}x${h} banner centre`);
    else assert.ok(bannerRect(w).y + bannerRect(w).h <= h / 2, `${w}x${h} banner top band`);
  }
});

test('character menu in front: portal to body, z 12000, panelStyle honoured', () => {
  const picker = read('../components/characters/CharacterPicker.jsx');
  assert.match(picker, /createPortal\(rosterPanel, document\.body\)/);
  assert.match(picker, /zIndex: 12000/);
  assert.match(picker, /\.\.\.\(panelStyle \|\| \{\}\)/);
  assert.match(picker, /from 'react-dom'/);
});

test('MOUNT is a fixed HUD slot, not world-projected', () => {
  const engine = read('../app/skyscraper/components/NexusEngine.jsx');
  assert.match(engine, /<Html fullscreen zIndexRange=\{\[90, 0\]\}/);
  assert.match(engine, /clamp\(14px, calc\(100vw - 549px\), 118px\)/);
  assert.match(engine, /clamp\(10px, calc\(100dvh - 432px\), 208px\)/);
  assert.doesNotMatch(engine, /Html position=\{\[-3\.6, 2\.7, 0\]\}/);
});
