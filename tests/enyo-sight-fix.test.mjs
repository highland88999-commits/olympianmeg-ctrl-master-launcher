// tests/enyo-sight-fix.test.mjs — Enyo sight-fix round, Dec 3 2026.
//
// Merlin's phone verdict: holding AIM brings up a SOLID RED DISC that hides
// the target. The old SMG lens was an opaque 0xff2222 disc at the rear of a
// CAPPED red-dot tube; the marksman ocular was an opaque 0x1a2a3a disc behind
// a capped scope tube; the rifle rear peep was a solid box. All three sights
// must be see-through: glass lens only, reticle only, target visible.
//
// These are source-level checks (makeViewmodel needs three.js + document, so
// it cannot run under node --test). Comment lines are stripped before the
// "old code is gone" assertions, so the fix comments that NAME the old hex
// values do not trip them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/enyo/page.jsx'), 'utf8');
const code = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

test('sight: no opaque red lens disc remains (SMG)', () => {
  assert.ok(!code.includes('0xff2222'), 'opaque red lens material must be gone');
  assert.ok(!code.includes('MeshBasicMaterial({ color: 0xff2222 })'));
});

test('sight: no opaque dark ocular disc remains (marksman)', () => {
  assert.ok(!code.includes('0x1a2a3a'), 'opaque ocular disc material must be gone');
});

test('sight: SMG red-dot is an open tube + transparent glass + red dot only', () => {
  assert.ok(code.includes('cylZOpen(0.03, 0.03, 0.1)'), 'red-dot tube must be open-ended');
  assert.ok(
    code.includes("MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.15, depthWrite: false })"),
    'lens must be transparent glass (opacity 0.15, no depth write)',
  );
  assert.ok(code.includes('cylZ(0.003, 0.003, 0.002)'), 'only solid element is the tiny red dot');
});

test('sight: open-tube helper really is open-ended and double-sided', () => {
  assert.ok(code.includes('new THREE.CylinderGeometry(r1, r2, len, seg || 12, 1, true)'), 'openEnded=true');
  assert.ok(code.includes('darkDS.side = THREE.DoubleSide'), 'tube interior must render');
  assert.ok(code.includes('polyDS.side = THREE.DoubleSide'), 'ocular interior must render');
});

test('sight: marksman scope is open + glass lens + crosshair, no filled disc', () => {
  assert.ok(code.includes('cylZOpen(0.04, 0.04, 0.3)'), 'scope tube must be open-ended');
  assert.ok(code.includes('cylZOpen(0.055, 0.045, 0.1)'), 'objective bell must be open-ended');
  assert.ok(code.includes('cylZOpen(0.035, 0.04, 0.08)'), 'ocular must be open-ended');
  assert.ok(
    code.includes("MeshBasicMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.12, depthWrite: false })"),
    'ocular lens must be transparent glass (opacity 0.12)',
  );
  assert.ok(code.includes('box(0.085, 0.002, 0.001)'), 'crosshair horizontal bar present');
  assert.ok(code.includes('box(0.002, 0.085, 0.001)'), 'crosshair vertical bar present');
});

test('sight: rifle rear peep is a see-through ring, not a solid box', () => {
  assert.ok(code.includes('TorusGeometry(0.022, 0.006, 8, 24)'), 'rear peep must be a ring');
  assert.ok(!code.includes('box(0.05, 0.05, 0.02), dark, 0, 0.12, 0.16'), 'solid peep box must be gone');
  assert.ok(code.includes('box(0.015, 0.05, 0.015), dark, 0, 0.125, -0.42'), 'front post unchanged');
});

test('sight: no filled opaque disc anywhere in the sight picture', () => {
  // Every lens/ocular in the viewmodel is transparent glass now; the only
  // opaque sight elements are the thin reticle dot / crosshair bars / ring.
  const opaqueLens = /MeshBasicMaterial\(\{ color: 0x[0-9a-f]{6} \}\)/g;
  const hits = [...code.matchAll(opaqueLens)].map((m) => m[0]);
  assert.deepEqual(
    hits.sort(),
    [
      'MeshBasicMaterial({ color: 0x0a0a0a })',
      'MeshBasicMaterial({ color: 0x0a0a0a })',
      'MeshBasicMaterial({ color: 0xff3333 })',
    ].sort(),
    `only the crosshair bars + red dot may be opaque sight fills, got: ${hits.join(', ')}`,
  );
});

test('fire: exactly one FIRE orb, with touch-cancel + no browser touch hijack', () => {
  assert.equal((code.match(/aria-label="Fire"/g) || []).length, 1, 'one FIRE button, no duplicate');
  const fireBlock = src.slice(src.indexOf('aria-label="Fire"') - 700, src.indexOf('aria-label="Fire"'));
  assert.ok(fireBlock.includes("onTouchCancel={() => engineRef.current?.setFiring(false)}"), 'FIRE needs onTouchCancel');
  assert.ok(fireBlock.includes("onTouchStart={() => engineRef.current?.setFiring(true)}"), 'FIRE touch-start fires');
  assert.ok(fireBlock.includes("onTouchEnd={() => engineRef.current?.setFiring(false)}"), 'FIRE touch-end stops');
  assert.ok(fireBlock.includes("touchAction: 'none'"), 'FIRE must not let the browser steal the touch');
  assert.ok(fireBlock.includes('active:scale-95'), 'FIRE press must read visibly');
});

test('fire: AIM orb is the CoD toggle (tap latches, hold aims), with cancel + visible press', () => {
  const aimBlock = src.slice(src.indexOf('aria-label="Aim down sights"') - 1400, src.indexOf('aria-label="Aim down sights"'));
  assert.ok(aimBlock.includes('aimTapEnd(aimToggleRef.current.latched'), 'tap resolves via aimTapEnd');
  assert.ok(aimBlock.includes('aimToggleRef.current.latched = false'), 'cancel clears the latch');
  assert.ok(aimBlock.includes("touchAction: 'none'"));
});
