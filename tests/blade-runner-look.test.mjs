// tests/blade-runner-look.test.mjs — BLADE RUNNER look fix (Merlin, Dec 6, 2026).
// The look-drag fix: the whole canvas is the look area, orb touches never
// turn the view, and the vertical drag is a held pitch (±84°, like the hub).
// Pure-function tests for lib/blade-runner/look.js, plus source pins for
// the wiring the node tests cannot run (page.jsx handlers, world3d.js rig).
// The behaviour itself is proven by the headless probe (br-probe.mjs,
// CDP touch): upper drag turns + holds, orb tap fires + no turn, orb drag
// no turn, vertical drag pitches + holds, diagonal drag turns both,
// compass heading changes on turn (walk + fly).
// Run: node --test tests/blade-runner-look.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LOOK_RAD_PER_PX,
  flyPitchLookOffset,
  isOrbTouch,
  lookPitchStep,
} from '../lib/blade-runner/look.js';
import { LOOK_HOLD_PITCH_MAX } from '../lib/look-hold.js';
import { yawToHeadingDeg } from '../lib/blade-runner/world.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');

// --- lookPitchStep: drag up looks up, clamped ±84° --------------------------

test('lookPitchStep: drag up (negative lookDy) raises the pitch', () => {
  assert.equal(LOOK_RAD_PER_PX, 0.0035, 'the pitch factor is the rig yaw factor');
  // An 80 px upward drag: -(-80) * 0.0035 = +0.28 rad.
  assert.ok(Math.abs(lookPitchStep(0, -80) - 0.28) < 1e-12, 'up 80 px -> +0.28 rad');
  assert.ok(Math.abs(lookPitchStep(0.1, -80) - 0.38) < 1e-12, 'steps accumulate from the held pitch');
});

test('lookPitchStep: drag down lowers the pitch', () => {
  assert.ok(Math.abs(lookPitchStep(0, 80) + 0.28) < 1e-12, 'down 80 px -> -0.28 rad');
  assert.ok(Math.abs(lookPitchStep(-0.1, 80) + 0.38) < 1e-12, 'steps accumulate downward too');
});

test('lookPitchStep: clamps at the hub ±84° (LOOK_HOLD_PITCH_MAX)', () => {
  assert.equal(lookPitchStep(1.4, -80), LOOK_HOLD_PITCH_MAX, 'cannot pitch past straight up');
  assert.equal(lookPitchStep(-1.4, 80), -LOOK_HOLD_PITCH_MAX, 'cannot pitch past straight down');
  assert.equal(lookPitchStep(LOOK_HOLD_PITCH_MAX, -1000), LOOK_HOLD_PITCH_MAX, 'held at the top');
  assert.equal(lookPitchStep(-LOOK_HOLD_PITCH_MAX, 1000), -LOOK_HOLD_PITCH_MAX, 'held at the bottom');
});

test('lookPitchStep: NaN-safe', () => {
  assert.equal(lookPitchStep(NaN, -80), 0.28, 'a poisoned pitch restarts from level');
  assert.equal(lookPitchStep(0.2, NaN), 0.2, 'a poisoned delta leaves the pitch alone');
  assert.equal(lookPitchStep(NaN, NaN), 0, 'both poisoned -> level');
});

// --- flyPitchLookOffset: the chase camera tilts by the held pitch -----------

test('flyPitchLookOffset: zero at level, up raises the target', () => {
  assert.equal(flyPitchLookOffset(0, 9), 0, 'level pitch, no offset');
  // tan(0.28) * 9 ≈ 2.6 m — the view pitch IS the held pitch over 9 m.
  assert.ok(Math.abs(flyPitchLookOffset(0.28, 9) - Math.tan(0.28) * 9) < 1e-12);
  assert.ok(flyPitchLookOffset(0.28, 9) > 2.5 && flyPitchLookOffset(0.28, 9) < 2.7);
  assert.ok(flyPitchLookOffset(-0.28, 9) < -2.5 && flyPitchLookOffset(-0.28, 9) > -2.7, 'down lowers it');
});

test('flyPitchLookOffset: clamps the pitch first, so the offset stays finite', () => {
  const atMax = Math.tan(LOOK_HOLD_PITCH_MAX) * 9;
  assert.ok(Math.abs(flyPitchLookOffset(1.6, 9) - atMax) < 1e-9, 'a pitch past the clamp reads as the clamp');
  assert.ok(Number.isFinite(flyPitchLookOffset(10, 9)), 'never infinite');
  assert.equal(flyPitchLookOffset(0.28, NaN), 0, 'a poisoned distance is no offset');
});

// --- isOrbTouch: a touch starting on a button belongs to that button --------

test('isOrbTouch: true only for a target inside a button', () => {
  const onButton = { closest: (sel) => (sel === 'button' ? { tagName: 'BUTTON' } : null) };
  const onCanvas = { closest: () => null };
  assert.equal(isOrbTouch(onButton), true, 'on an orb -> the orb owns the touch');
  assert.equal(isOrbTouch(onCanvas), false, 'on bare canvas -> the look owns the touch');
  assert.equal(isOrbTouch({}), false, 'a target without closest is never an orb touch');
  assert.equal(isOrbTouch(null), false, 'a null target is never an orb touch');
  assert.equal(isOrbTouch(undefined), false, 'an undefined target is never an orb touch');
});

// --- compass heading in fly mode: the same pure function, spinner yaw ------
// The rig's HUD snap carries headingDeg: yawToHeadingDeg(viewYaw), and in
// fly mode viewYaw IS the spinner's yaw (world3d.js) — so the compass
// reads the spinner's heading. These pin the mapping at the values the
// probe turns through: spawn faces west (270°), a right turn swings the
// heading toward north.

test('compass heading in fly mode reads the spinner yaw', () => {
  assert.equal(yawToHeadingDeg(Math.PI / 2), 270, 'spawn yaw faces west (the 87 s video)');
  // An 80 px right drag in fly turns the spinner -0.176 rad (80 * 0.0022):
  // heading = -(yaw) -> 270° + 10.1° ≈ 280.1°, ~10° toward north.
  // (Finger-follows, Dec 7: the old +0.176 was the inverted sign — a
  // right drag turned the spinner toward south, 259.9°.)
  assert.ok(
    Math.abs(yawToHeadingDeg(Math.PI / 2 - 0.176) - 280.1) < 0.1,
    'an 80 px right drag in fly turns the spinner ~10° toward north',
  );
  assert.equal(yawToHeadingDeg(0), 0, 'yaw 0 is north');
  assert.equal(yawToHeadingDeg(-Math.PI / 2), 90, 'yaw -PI/2 is east');
});

// --- wiring pins (source checks; the probe proves the behaviour) -----------

test('page: the look touch handlers live on the canvas wrapper, not a zone div', () => {
  assert.ok(!pageSrc.includes('br-look-debug'), 'the debug readout is gone entirely');
  assert.ok(!pageSrc.includes('logDebug'), 'no debug logging calls remain');
  assert.ok(!pageSrc.includes('debugRef'), 'no debug ref remains');
  assert.ok(!pageSrc.includes('onCanvasTouchStart'), 'the logging-only canvas touch handlers are gone');
  assert.ok(!pageSrc.includes('h-[45%] w-[55%]'), 'the bottom-right 45% look div is gone');
  assert.ok(
    pageSrc.includes("onTouchStart={onLookStart}"),
    'the wrapper carries the look touch handlers',
  );
  assert.ok(
    pageSrc.includes('isOrbTouch(e.target)'),
    'a look drag refuses a touch that starts on a button',
  );
  assert.ok(
    pageSrc.includes("import { isOrbTouch } from '@/lib/blade-runner/look';"),
    'the orb guard comes from the look lib',
  );
  // The orb test's pins: both lookDy accumulation lines stay byte-identical.
  assert.match(pageSrc, /inputRef\.current\.lookDy \+= e\.clientY - dragRef\.current\.lastY/);
  assert.match(pageSrc, /inputRef\.current\.lookDy \+= t\.clientY - l\.lastY/);
});

test('world3d: the rig steps a held pitch in walk / train / fly', () => {
  assert.ok(
    sceneSrc.includes('lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);'),
    'walk / train / fly step the held pitch from the vertical drag',
  );
  assert.ok(
    sceneSrc.includes("camera.rotation.set(lookPitchRef.current, playerRef.current.yaw, 0, 'YXZ');"),
    'walk applies yaw + pitch, yaw-then-pitch order',
  );
  assert.ok(
    sceneSrc.includes("camera.rotation.set(lookPitchRef.current, lookYaw + trainLookRef.current, 0, 'YXZ');"),
    'train applies the same pitch under its look offset',
  );
  assert.ok(
    sceneSrc.includes('flyPitchLookOffset(lookPitchRef.current, 9)'),
    'fly tilts the chase lookAt by the held pitch over the 9 m chase',
  );
  assert.ok(
    sceneSrc.includes('cameraRef.current.rx = camera.rotation.x;'),
    'the probe hook exposes the live camera pitch',
  );
  // The compass test's pin: the snap still carries the heading from viewYaw.
  assert.ok(sceneSrc.includes('headingDeg: yawToHeadingDeg(viewYaw)'), 'the snap carries the heading');
});
