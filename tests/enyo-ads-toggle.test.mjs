// tests/enyo-ads-toggle.test.mjs — CoD-faithful ADS scheme, Dec 3 2026.
//
// Merlin's pick (Dec 3 ~16:23): the CoD way, not his literal scheme.
//   1. AIM is tap-to-toggle: every press flips ADS on/off (pure flip — no
//      press-duration measurement, so it cannot misread a tap as a hold on
//      a slow frame rate). ADS engages on press, so holding still aims
//      while held and stays on after release until the next tap.
//   2. Right side of the screen drags to aim, hip and ADS (already built —
//      the canvas look role; pinned here so it never regresses).
//   3. Joystick stays live while ADS at x0.55 move (already built — pinned).
//   4. A second plain-circle FIRE orb, upper-left, visible ONLY while ADS;
//      left index fires while the right thumb aims. Same weapon, same
//      setFiring path as the right FIRE orb.
//   5. 1-tap ADS on the right FIRE orb: NOT built (optional, skipped —
//      it would desync the AIM latch; the toggle + left FIRE already
//      deliver the CoD posture).
//   6. Tap-anywhere-to-fire: NOT built — no CoD footage shows it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { aimTapEnd, createAimState, setAimInput, setSprintHeld } from '../lib/enyo/aim.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/enyo/page.jsx'), 'utf8');
const code = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

// --- Pure toggle rule (lib/enyo/aim.js) ------------------------------------
// Pure flip: every press toggles, with NO press-duration measurement. A
// tap's touchstart/touchend can be processed seconds apart under a slow
// frame rate (headless runs ~2 fps; CDP-injected events get frame-bound
// timestamps there), so any duration threshold misreads taps as holds
// (probe-debug3/4, Dec 3). ADS engages on press and flips on release.
test('toggle: press from hip latches ADS on', () => {
  assert.deepEqual(aimTapEnd(false), { aiming: true, latched: true });
});

test('toggle: press while latched turns ADS off', () => {
  assert.deepEqual(aimTapEnd(true), { aiming: false, latched: false });
});

test('toggle: flipping twice returns to hip', () => {
  assert.deepEqual(aimTapEnd(aimTapEnd(false).latched), { aiming: false, latched: false });
});

test('toggle: no duration threshold exists to misread a tap', () => {
  assert.equal(aimTapEnd.length, 1, 'aimTapEnd takes only the latch — no heldMs');
});

// --- Wiring (app/enyo/page.jsx, source-level) ------------------------------
test('toggle: AIM orb flips the latch on release, no timing involved', () => {
  assert.ok(code.includes('aimTapEnd,'), 'aimTapEnd must be imported from lib/enyo/aim');
  const aimBlock = code.slice(code.indexOf('aria-label="Aim down sights"') - 1400, code.indexOf('aria-label="Aim down sights"'));
  // Pure flip: the release resolves via aimTapEnd(latched) with no press
  // duration — no Date.now(), no e.timeStamp, no startT anywhere.
  assert.ok(aimBlock.includes('aimTapEnd(aimToggleRef.current.latched)'), 'release flips the latch via aimTapEnd');
  assert.ok(!aimBlock.includes('Date.now()'), 'tap timing must not use Date.now()');
  assert.ok(!aimBlock.includes('timeStamp'), 'tap timing must not use event timeStamps');
  assert.ok(!aimBlock.includes('startT'), 'no press-start bookkeeping');
  assert.ok(aimBlock.includes('aimToggleRef.current.latched = r.latched'), 'latch follows the resolution');
  assert.ok(aimBlock.includes('engineRef.current?.setAiming(r.aiming)'), 'stance follows the resolution');
});

test('toggle: latch tracks the held input, not the stance (sprint must not desync it)', () => {
  // Sprint dips the stance but the input stays held and ADS re-engages
  // when the sprint ends — clearing the latch on the dip would leave the
  // next AIM tap turning ADS "on" while it is already on (a dead tap).
  // The engine reports (aiming, aimHeld); the latch clears only when the
  // input itself is gone (death).
  assert.ok(code.includes('cb.aim?.(aim.aiming, aim.aimHeld)'), 'engine reports the held input, not just the stance');
  assert.ok(code.includes('if (!held) aimToggleRef.current.latched = false;'), 'latch clears only when the aim input is gone');
  assert.ok(!code.includes('if (!aiming) aimToggleRef.current.latched = false;'), 'a stance dip alone must not clear the latch');
});

test('toggle: sprint dips ADS but the input stays held and ADS re-engages', () => {
  const s = createAimState();
  setAimInput(s, true);
  assert.equal(s.aiming, true);
  setSprintHeld(s, true);
  assert.equal(s.aiming, false, 'sprint cancels ADS');
  assert.equal(s.aimHeld, true, 'the aim input stays held through the sprint');
  setSprintHeld(s, false);
  assert.equal(s.aiming, true, 'ADS re-engages when the sprint ends');
});

test('toggle: menu teaches tap-to-aim, not hold', () => {
  assert.ok(code.includes('tap AIM to aim (tap again to leave)'), 'menu must teach the toggle');
  assert.ok(!code.includes('hold AIM to aim'), 'old hold wording must be gone');
});

test('left fire: exactly one upper-left FIRE orb, visible only while ADS', () => {
  assert.equal((code.match(/aria-label="Fire left"/g) || []).length, 1, 'one left FIRE orb');
  const block = src.slice(src.indexOf('aria-label="Fire left"') - 900, src.indexOf('aria-label="Fire left"'));
  assert.ok(block.includes('left-5 top-[26%]'), 'upper-left placement');
  assert.ok(block.includes("aiming ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'"), 'visible only while ADS');
  assert.ok(block.includes('transition-opacity'), 'fades, never unmounts mid-touch');
});

test('left fire: same fire path as the right FIRE orb', () => {
  const block = src.slice(src.indexOf('aria-label="Fire left"') - 900, src.indexOf('aria-label="Fire left"'));
  assert.ok(block.includes("onTouchStart={() => engineRef.current?.setFiring(true)}"), 'fires on press');
  assert.ok(block.includes("onTouchEnd={() => engineRef.current?.setFiring(false)}"), 'stops on release');
  assert.ok(block.includes("onTouchCancel={() => engineRef.current?.setFiring(false)}"), 'stops on cancel');
  assert.ok(block.includes("touchAction: 'none'"), 'browser must not steal the touch');
});

test('right aim: right side of the screen drags to aim, hip and ADS', () => {
  // Canvas touchstart: bottom-left quadrant is the joystick, everything
  // else becomes the look role (right side included), at ADS x0.6.
  assert.ok(code.includes('if (p.x < p.w * 0.45 && p.y > p.h * 0.45 && !joy.active)'), 'joystick zone stays bottom-left');
  assert.ok(code.includes("touches.set(t.identifier, { role: 'look', x: p.x, y: p.y })"), 'other touches drag to look');
  assert.ok(code.includes('const sens = 0.0048 * lookScale(aim);'), 'touch look steadies while ADS');
});

test('joystick: movement stays live while ADS', () => {
  assert.ok(code.includes('if (joy.active) {'), 'joystick feeds movement');
  assert.ok(code.includes('const speed = (sprinting ? SPRINT : WALK) * moveSpeedScale(aim);'), 'ADS slows (x0.55) but never locks movement');
});

test('no tap-anywhere-to-fire: canvas touches never fire the weapon', () => {
  const touchStart = src.slice(src.indexOf('function onTouchStart(e)'), src.indexOf('function onTouchMove(e)'));
  assert.ok(!touchStart.includes('tryFire'), 'canvas touchstart must not shoot');
  assert.ok(!touchStart.includes('setFiring'), 'canvas touchstart must not hold the trigger');
});

test('no 1-tap ADS: holding FIRE does not scope in', () => {
  const setFiring = src.slice(src.indexOf('setFiring(v) {'), src.indexOf('setAiming(v) {'));
  assert.ok(!setFiring.includes('setAimInput'), 'FIRE must not engage ADS (optional 1-tap ADS skipped by choice)');
  assert.ok(!setFiring.includes('aimTapEnd'), 'FIRE must not touch the AIM latch');
});
