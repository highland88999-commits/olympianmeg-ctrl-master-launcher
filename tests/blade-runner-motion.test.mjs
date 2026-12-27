// tests/blade-runner-motion.test.mjs — BLADE RUNNER motion + camera
// (Merlin, Dec 6, 2026 — 22 s phone video: the walker never moves and
// the view never turns, although the stick knob displaces and rain +
// trains animate).
//
// ROOT CAUSE, one line: app/blade-runner/page.jsx initialised
// `modeRef = useRef({ current: 'walk' })` — an OBJECT — while every
// consumer expects modeRef.current to be a STRING. On fresh load the
// rig's `mode === 'walk' / 'train' / 'fly'` were ALL false, so no
// branch ran: no lookDx consumption, no movement, no camera set. The
// rig's HUD tick then stored the object as the React mode, which
// blanked the mode label (MODE_LABEL[object] is undefined) and hid
// the FLY + TRAIN orbs (`mode === 'walk'` false in JSX). One bug,
// all five video symptoms.
//
// Covers: the string initialiser, the rig's non-string fallback
// (resolveRigMode), the onHud string guard, the FLY/TRAIN orbs gated
// on the (now string) mode, and the look-hold (yaw accumulates, no
// recenter — the Dec 6 ~05:52 decision, same as Land of the Dead +
// orb spaceship). The live feel — stick press moves the walker, drag
// turns the view, look holds after release — is the headless probe's
// job (~/workspace/blade-runner/br-probe.mjs) + Merlin's phone.
// Run: node --test tests/blade-runner-motion.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { RIG_MODES, resolveRigMode } from '../lib/blade-runner/world.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');

// --- the fix: modeRef initialises as the STRING 'walk' -------------------

test('modeRef initialises as the string walk, not an object', () => {
  assert.ok(
    pageSrc.includes("const modeRef = useRef('walk');"),
    'page.jsx must initialise modeRef with the string',
  );
});

test('no useRef({ current: ... }) wrapper anywhere in app/blade-runner', () => {
  // The wrapper pattern is the bug: useRef already provides .current.
  // Sweep every .jsx/.js in the round's page directory, not just page.jsx.
  const bad = [];
  for (const f of readdirSync('app/blade-runner')) {
    if (!/\.(jsx|js)$/.test(f)) continue;
    const src = readFileSync(`app/blade-runner/${f}`, 'utf8');
    if (/useRef\(\{\s*current:/.test(src)) bad.push(f);
  }
  assert.deepEqual(bad, [], 'no file wraps its useRef initial value in { current: }');
});

// --- resolveRigMode: the rig's guard --------------------------------------

test('resolveRigMode passes the three known modes through', () => {
  assert.deepEqual(RIG_MODES, ['walk', 'train', 'fly']);
  for (const m of ['walk', 'train', 'fly']) {
    assert.equal(resolveRigMode(m), m, `${m} passes through`);
  }
});

test('resolveRigMode treats the Dec 6 bug value as walk', () => {
  // The exact value the old initialiser put in modeRef.current.
  assert.equal(resolveRigMode({ current: 'walk' }), 'walk');
  assert.equal(resolveRigMode({ current: 'fly' }), 'walk');
});

test('resolveRigMode treats every other non-string as walk', () => {
  for (const bad of [null, undefined, 0, 1, true, false, '', 'WALK', 'Walk', 'run', [], {}, NaN]) {
    assert.equal(resolveRigMode(bad), 'walk', `${String(bad)} falls back to walk`);
  }
});

test('the rig reads its mode through resolveRigMode', () => {
  assert.ok(
    sceneSrc.includes('const mode = resolveRigMode(modeRef.current);'),
    'world3d.js must resolve the mode before branching',
  );
  assert.ok(
    sceneSrc.includes('resolveRigMode,'),
    'world3d.js must import resolveRigMode from lib/blade-runner/world',
  );
  // The rig's walk branch is what the fallback lands in: it consumes
  // lookDx, moves the walker, and sets the camera from the yaw.
  assert.ok(sceneSrc.includes("if (mode === 'walk') {"), 'walk branch present');
  assert.ok(sceneSrc.includes("} else if (mode === 'train') {"), 'train branch present');
  assert.ok(sceneSrc.includes("} else if (mode === 'fly') {"), 'fly branch present');
});

// --- onHud: only a known string mode may move the state -------------------

test('onHud ignores a non-string mode instead of storing it', () => {
  const onHud = pageSrc.slice(pageSrc.indexOf('const onHud = useCallback'));
  assert.ok(
    onHud.includes("typeof snap.mode === 'string' && MODE_LABEL[snap.mode]"),
    'onHud must guard snap.mode with a string + known-label check',
  );
  // The guarded block is the ONLY place onHud touches mode state.
  assert.equal((onHud.match(/setMode\(snap\.mode\)/g) || []).length, 1);
  assert.equal((onHud.match(/modeRef\.current = snap\.mode/g) || []).length, 1);
});

// --- the orbs: gated on the (now string) mode, no separate fix needed ----

test('FLY orb renders when mode is walk', () => {
  // Dec 27 2026: the flying car controls live ON the page, not
  // inside the REALM panel (which starts closed — Merlin: "I want
  // my flying car controls back"). Gated on walk + combat off.
  const i = pageSrc.indexOf('ariaLabel="Fly the spinner — call your flying car"');
  assert.ok(i > 0, 'FLY orb present');
  const gate = pageSrc.lastIndexOf("{mode === 'walk' && !combatOn && (", i);
  assert.ok(gate > 0 && i - gate < 700, 'FLY orb is gated on mode === walk, page-level');
  assert.ok(pageSrc.indexOf('</ControlsCore>') < i, 'FLY orb sits after/outside ControlsCore');
});

test('TRAIN orb renders when mode is walk near a station', () => {
  const i = pageSrc.indexOf('Board the train at');
  assert.ok(i > 0, 'TRAIN orb present');
  const gate = pageSrc.lastIndexOf("{mode === 'walk' && nearStation && (", i);
  assert.ok(gate > 0 && i - gate < 300, 'TRAIN orb is gated on mode === walk + nearStation');
});

test('HUD mode label reads from MODE_LABEL with the string mode', () => {
  assert.ok(pageSrc.includes('You are in: {region} · {MODE_LABEL[mode]}'));
  assert.ok(pageSrc.includes("walk: 'WALKING'"), 'WALKING label defined');
});

// --- look-hold: yaw accumulates, nothing recenters ------------------------
// (Merlin, Dec 6 ~05:52: look STAYS where left — no ease-back. The hold
// is the absence of a recenter call, so this is a source check plus the
// probe: drag, release, confirm yaw holds.)

test('walk look accumulates yaw from lookDx and the camera follows it', () => {
  assert.ok(
    sceneSrc.includes('playerRef.current.yaw -= (input.lookDx || 0) * 0.0035 * aimLookScale;'),
    'walk branch subtracts the drag delta (finger-follows; ADS look scale Dec 15)',
  );
  assert.ok(
    sceneSrc.includes('input.lookDx = 0;'),
    'the drag delta is consumed, not re-applied',
  );
  assert.ok(
    sceneSrc.includes("camera.rotation.set(lookPitchRef.current, playerRef.current.yaw, 0, 'YXZ');"),
    'the camera is set from the accumulated yaw AND held pitch every frame (yaw-then-pitch order)',
  );
  assert.ok(
    sceneSrc.includes('lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);'),
    'walk steps the held pitch from the vertical drag',
  );
});

test('walk look pitch holds where left (no recenter on the pitch either)', () => {
  // The pitch is a persistent ref, stepped only by the drag delta and
  // clamped — nothing writes it back toward 0. The probe proves the
  // hold live (vertical drag, wait 2 s, pitch unchanged).
  assert.ok(sceneSrc.includes('const lookPitchRef = useRef(0);'), 'the pitch is a persistent ref');
  assert.ok(!sceneSrc.includes('lookPitchRef.current = 0;'), 'nothing resets the pitch');
});

test('no recenter / ease-back anywhere in the rig or the page', () => {
  for (const [name, src] of [['world3d.js', sceneSrc], ['page.jsx', pageSrc]]) {
    const hits = src.match(/recenter|ease[- ]?back|easeBack|auto[- ]?center|lerp\s*\(/gi) || [];
    assert.deepEqual(hits, [], `no recenter/ease-back/lerp in ${name}`);
  }
});
