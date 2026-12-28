// tests/dec28-phone-fixes.test.mjs — Merlin Dec 28 2026 phone
// footage (Skyscraper, Thanos + chain equipped): CHAIN painted
// over SNAP, FIRE over JUMP (FIREP), PHOTO pole/globe flat white
// unwrapped, node tower bases thin floating legs, chain banner
// over the STATS orb. Overall beautiful — preserve, fix overlaps.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HUD_RIGHT, hudRects, rectsOverlap } from '../lib/world/hud-layout.js';
import { controlsLayout, controlsDockExclusions } from '../lib/world/controls-core.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

describe('Dec 28 phone footage fixes', () => {
  it('CHAIN/GAZE clears SNAP, FIRE, AIM, 1ST, GRAPPLE, LOCK, joystick', () => {
    for (const [w, h] of [[390, 844], [390, 730], [320, 568], [360, 640]]) {
      const r = hudRects(w, h);
      for (const k of ['snap', 'fire', 'aim', 'jump', 'reload', 'swap', 'grapple', 'view', 'lock', 'joystick', 'pack', 'attack']) {
        assert.ok(!rectsOverlap(r.secondary, r[k]), `${w}x${h} secondary vs ${k}`);
      }
      // 12 px clear above SNAP's top edge.
      assert.equal(r.snap.y - (r.secondary.y + r.secondary.h), 12);
    }
    assert.equal(HUD_RIGHT.secondary.bottom, 252);
  });

  it('FIRE stacks above JUMP with a gap; Skyscraper JUMP floor aligned', () => {
    const r = hudRects(390, 844);
    assert.ok(!rectsOverlap(r.fire, r.jump));
    assert.equal(r.jump.y - (r.fire.y + r.fire.h), 12);
    const page = read('app/skyscraper/page.jsx');
    assert.ok(page.includes('columnBottom={24}'), 'JUMP floor = HUD jump bottom');
    assert.ok(!page.includes('columnBottom={96}'), 'old FIRE-parking floor gone');
    // A saved/dragged dock orb can never park on FIRE or CHAIN.
    const ex = controlsDockExclusions(controlsLayout({ width: 390, height: 844 }));
    const fire = { x: 390 - 14 - 72, y: 844 - 92 - 72, w: 72, h: 72 };
    const chain = { x: 390 - 182 - 56, y: 844 - 252 - 56, w: 56, h: 56 };
    assert.ok(ex.some((e) => e.x === fire.x && e.y === fire.y && e.w === 72));
    assert.ok(ex.some((e) => e.x === chain.x && e.y === chain.y && e.w === 56));
    assert.ok(page.includes('hideThanosSnap'), 'SNAP never doubled in Skyscraper');
  });

  it('banner stack parks below the measured STATS bottom', () => {
    const vitals = read('components/vitals/VitalsHud.jsx');
    assert.ok(vitals.includes("'--olympus-stats-bottom'"));
    assert.ok(vitals.includes('ref={statsRef}'));
    const page = read('app/skyscraper/page.jsx');
    assert.ok(page.includes('var(--olympus-stats-bottom'));
    assert.ok(!page.includes("top: 'calc(env(safe-area-inset-top, 0px) + 118px)'"),
      'banner no longer guesses 118 over the STATS orb (bottom 124)');
  });

  it('PHOTO pole/globe materials remount when wraps land', () => {
    const src = read('app/skyscraper/components/PlazaEarth.jsx');
    assert.ok(src.includes("key={photoWrap ? 'post-wrapped' : 'post-plain'}"));
    assert.ok(src.includes("key={photoWrap ? 'orb-wrapped' : 'orb-plain'}"));
    // Nebula pole, blue globe, yellow-sun word, downward flow stay.
    assert.ok(src.includes('PHOTO_POLE_WRAP_ID'));
    assert.ok(src.includes('PHOTO_GLOBE_WRAP_ID'));
    assert.ok(src.includes("'water', PHOTO_WRAP_FLOW_SPEED"));
  });

  it('node towers: solid wrapped body on solid wrapped platform', () => {
    const ext = read('app/skyscraper/components/Exterior.jsx');
    assert.ok(ext.includes('platformRadius'));
    assert.ok(ext.includes('baseRadius'));
    assert.ok(ext.includes('cylinderGeometry args={[3.5, baseRadius, bodyHeight, 48]}'));
    assert.ok(ext.includes('cylinderGeometry args={[platformRadius, platformRadius * 1.06, 2, 48]}'));
    assert.ok(!ext.includes('edgesCone'), 'thin cone legs gone');
    assert.equal((ext.match(/wrapTex=\{towerWrapTex\}/g) || []).length, 6,
      '4 towers + 2 tunnels share the one light-loop load (Dec 28)');
  });
});
