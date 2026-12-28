// Merlin Dec 28 2026: blue graphic border wrap on the
// tower title + lightning door frames, correct from the
// centre vertical axis, out and down into the ground.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  FRAME_BORDER_FILE, FRAME_BORDER_WIDTH, FRAME_BORDER_GROUND_RUN,
  frameBorderPathS, frameBorderSegments, frameBorderOuter, frameBorderWidthFor,
} from '../lib/skyscraper/frame-border-wrap.js';
const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

describe('frame border wrap (Merlin Dec 28 2026)', () => {
  it('graphic staged, border width = old city frame width', () => {
    assert.ok(statSync(join(ROOT, 'public', FRAME_BORDER_FILE.slice(1))).size > 50000);
    assert.equal(FRAME_BORDER_WIDTH, 0.7);
    // City door 5.7 wide + borders = old frame outer 7.1.
    assert.equal(frameBorderOuter(5.7, 5.9).width, 7.1);
  });
  it('mirror law: s depends on |x|, centre axis s=0', () => {
    assert.equal(frameBorderPathS(2.85, 0), 0);
    assert.equal(frameBorderPathS(2.85, -2), frameBorderPathS(2.85, 2));
    assert.equal(frameBorderPathS(2.85, 2.85), 2.85);
  });
  it('path grows out, then down, then along the ground', () => {
    const corner = frameBorderPathS(2.85, 2.85, 0, 0);
    const foot = frameBorderPathS(2.85, 2.85, 5.95, 0);
    const apron = frameBorderPathS(2.85, 2.85, 5.95, FRAME_BORDER_GROUND_RUN);
    assert.ok(corner < foot && foot < apron);
    assert.equal(apron - foot, FRAME_BORDER_GROUND_RUN);
  });
  it('door segments: no bottom bar, sides into ground + apron', () => {
    const segs = frameBorderSegments(5.7, 5.9, {
      bottom: false, groundDrop: 0.05, groundRun: FRAME_BORDER_GROUND_RUN,
    });
    assert.equal(segs.filter((s) => s.kind === 'bottom').length, 0);
    assert.equal(segs.filter((s) => s.kind === 'top').length, 2);
    assert.equal(segs.filter((s) => s.kind === 'side').length, 2);
    assert.equal(segs.filter((s) => s.kind === 'ground').length, 2);
    for (const side of segs.filter((s) => s.kind === 'side')) {
      // Inner edge flush with door edge, foot at the ground.
      assert.equal(Math.abs(side.x) - side.w / 2, 2.85);
      assert.ok(Math.abs((side.y - side.h / 2) - -3.0) < 1e-9);
      assert.ok(side.sBottom > side.sTop);
    }
    for (const g of segs.filter((s) => s.kind === 'ground')) {
      assert.equal(g.sFar - g.sNear, FRAME_BORDER_GROUND_RUN);
    }
    // Left/right mirror: same s ranges both sides.
    const tops = segs.filter((s) => s.kind === 'top');
    assert.equal(tops[0].sOuter, tops[1].sOuter);
    assert.equal(tops[0].x, -tops[1].x);
  });
  it('title segments: full border, flush with the plate', () => {
    const segs = frameBorderSegments(34.1, 8.5, {});
    assert.equal(segs.length, 6); // top x2, bottom x2, side x2
    for (const side of segs.filter((s) => s.kind === 'side')) {
      assert.ok(Math.abs(Math.abs(side.x) - side.w / 2 - 17.05) < 1e-9);
    }
  });
  it('wired: every door face + title front/back, old frame gone', () => {
    const door = read('app/skyscraper/components/LightningDoor.jsx');
    assert.match(door, /FrameBorderWrap/);
    assert.match(door, /bottom=\{false\}/);
    const sign = read('app/skyscraper/components/OmegaTowerSign.jsx');
    assert.equal((sign.match(/<FrameBorderWrap/g) || []).length, 2);
    const ext = read('app/skyscraper/components/Exterior.jsx');
    assert.ok(!ext.includes('doorWrapMat'));
    assert.match(ext, /groundDrop=\{0\}/); // cloud door foot at ground
    const wrap = read('app/skyscraper/components/FrameBorderWrap.jsx');
    assert.match(wrap, /MirroredRepeatWrapping/);
    assert.match(wrap, /IGNORE_FrameBorderWrap/);
  });
  it('all-frames sweep: border scales, never swallows the face', () => {
    assert.equal(frameBorderWidthFor(34.1, 20), 0.7);
    assert.equal(frameBorderWidthFor(2, 1), 0.08);
    assert.ok(frameBorderWidthFor(16, 9) < 9 / 2);
    const segs = frameBorderSegments(16, 9, { border: 0.25 });
    for (const side of segs.filter((x) => x.kind === 'side')) {
      assert.ok(Math.abs(Math.abs(side.x) - side.w / 2 - 8) < 1e-9);
    }
  });
  it('all-frames sweep wired: panels, windows, portals, hub', () => {
    const hosts = [
      'app/skyscraper/components/AdPanel.jsx',
      'app/skyscraper/components/CityViewWindow.jsx',
      'app/skyscraper/components/Elevator.jsx',
      'app/skyscraper/components/TowerHall.jsx',
      'components/GodTower.jsx',
      'components/FrameBorderWrap.jsx',
    ];
    for (const h of hosts) assert.match(read(h), /FrameBorderWrap/, h);
    const ext = read('app/skyscraper/components/Exterior.jsx');
    // Billboard, Hermes display, Hermes mouth, Miles, Vortex.
    assert.ok((ext.match(/<FrameBorderWrap/g) || []).length >= 5);
    const wrap = read('app/skyscraper/components/FrameBorderWrap.jsx');
    assert.match(wrap, /geometryCache/); // 96 hub panels share
    assert.match(wrap, /border = undefined/);
  });
});
