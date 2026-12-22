// Camera law + Eternal Flame cutscene (Merlin Dec 21 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createCameraState, dragCamera, dampCamera, cameraRelativeMove,
  turnHeadingToward, cameraPose, toggleViewMode, deoverlapLabels,
  searchPanelClearsStats, SEARCH_PANEL_TOP_PX, PLAYER_OPACITY_THIRD,
} from '../lib/world/camera-law.js';
import { createPointerOwnership } from '../lib/world/pointer-ownership.js';
import {
  flameCutsceneAt, flameCutsceneTimeline, flameOrbCentre,
  FLAME_CUTSCENE_MAX_MS, FLAME_HEARTHS,
} from '../lib/skyscraper/eternal-flame-cutscene.js';

test('ricochet kill: drag look persists, nothing recenters on foot', () => {
  let s = createCameraState();
  s = dragCamera(s, 195, 0, 390); // half-screen right
  assert.ok(Math.abs(s.yaw + Math.PI / 2) < 1e-9, 'drag right looks right 90°');
  // Simulate 10 s of frames with no input: yaw must not drift home.
  let live = createCameraState();
  for (let i = 0; i < 600; i++) live = dampCamera(live, s, 1 / 60);
  assert.ok(Math.abs(live.yaw - s.yaw) < 0.01, 'look stays where left');
  const src = readFileSync(new URL('../lib/world/camera-law.js', import.meta.url), 'utf8');
  assert.ok(!/recenterLookOffset\s*\(/.test(src), 'camera law never recenters');
});

test('holding stick right runs camera-right forever, no spiral', () => {
  const camYaw = 0.7;
  let heading = camYaw;
  for (let i = 0; i < 600; i++) {
    const m = cameraRelativeMove(camYaw, { x: 1, y: 0 });
    heading = turnHeadingToward(heading, m.desiredHeading, 1 / 60);
    assert.ok(Math.abs(m.desiredHeading - (camYaw - Math.PI / 2)) < 1e-9);
  }
  assert.ok(Math.abs(heading - (camYaw - Math.PI / 2)) < 0.01);
  // Stick up = camera forward even after camera dragged around.
  const m2 = cameraRelativeMove(Math.PI, { x: 0, y: 1 });
  assert.ok(m2.vz > 0, 'camera facing +Z, stick up runs +Z');
});

test('ADS steadies look + slows move (Enyo scales); view toggle', () => {
  const s = createCameraState();
  const hip = dragCamera(s, 100, 0, 400);
  const ads = dragCamera(s, 100, 0, 400, { ads: true });
  assert.ok(Math.abs(ads.yaw) < Math.abs(hip.yaw));
  assert.ok(cameraRelativeMove(0, { x: 0, y: 1 }, { ads: true }).speed
    < cameraRelativeMove(0, { x: 0, y: 1 }).speed);
  assert.equal(toggleViewMode('third'), 'first');
  assert.equal(toggleViewMode('first'), 'third');
});

test('third person semi-transparent + backpack visible; first hides body', () => {
  const p = { x: 0, y: -478.3, z: 148 };
  const third = cameraPose(p, createCameraState());
  assert.equal(third.playerOpacity, PLAYER_OPACITY_THIRD);
  assert.equal(third.backpackVisible, true);
  assert.ok(third.position.z > p.z, 'camera behind player at yaw 0');
  assert.ok(third.position.x !== p.x, 'shoulder offset clears aim line');
  const first = cameraPose(p, createCameraState({ viewMode: 'first' }));
  assert.equal(first.bodyVisible, false);
  assert.equal(first.playerOpacity, 0);
  const ads = cameraPose(p, createCameraState(), { adsBlend: 1 });
  assert.ok(ads.playerOpacity < third.playerOpacity);
  assert.ok(Math.hypot(ads.position.x - p.x, ads.position.z - p.z)
    < Math.hypot(third.position.x - p.x, third.position.z - p.z), 'ADS pulls in');
});

test('multitouch pointer ownership: look + joystick + fire coexist', () => {
  const own = createPointerOwnership();
  assert.ok(own.claim('joystick', 1));
  assert.ok(own.claim('look', 2));
  assert.ok(own.claim('fire', 3));
  assert.ok(own.claim('aim', 4));
  assert.equal(own.activeCount(), 4);
  assert.ok(!own.claim('look', 9), 'second finger cannot hijack look');
  own.release('fire', 3);
  assert.ok(own.owns('look', 2) && own.owns('joystick', 1), 'release never cancels others');
});

test('labels de-overlap by lane; search panel clears stats', () => {
  const lifts = deoverlapLabels([
    { id: 'a', y: 2.1 }, { id: 'b', y: 2.1 }, { id: 'c', y: 2.1 }, { id: 'd', y: 4 },
  ]);
  assert.equal(new Set([lifts.get('a'), lifts.get('b'), lifts.get('c')]).size, 3);
  assert.equal(lifts.get('d'), 0);
  assert.ok(searchPanelClearsStats());
  assert.ok(SEARCH_PANEL_TOP_PX >= 112);
});

test('flame cutscene: walk -> gesture -> rise -> suck -> transport, both hearths', () => {
  for (const hearth of ['ground', 'crown']) {
    const h = FLAME_HEARTHS[hearth];
    const from = [h.stand[0] + 14, h.stand[1], h.stand[2] + 10];
    const tl = flameCutsceneTimeline(Math.hypot(14, 10));
    assert.ok(tl.totalMs <= FLAME_CUTSCENE_MAX_MS);
    assert.equal(flameCutsceneAt(10, { hearth, from }).phase, 'walk');
    assert.equal(flameCutsceneAt(tl.walkMs + 10, { hearth, from }).phase, 'gesture');
    const gesture = flameCutsceneAt(tl.walkMs + 800, { hearth, from });
    assert.ok(gesture.sorcererArm < -1, 'sorcerer gestures arms up');
    assert.equal(flameCutsceneAt(tl.walkMs + tl.gestureMs + 10, { hearth, from }).phase, 'rise');
    const suck = flameCutsceneAt(tl.totalMs - 100, { hearth, from });
    assert.equal(suck.phase, 'suck');
    assert.ok(suck.playerScale < 0.2, 'shrinks into the orb');
    const done = flameCutsceneAt(tl.totalMs + 1, { hearth, from });
    assert.equal(done.phase, 'transport');
    assert.equal(done.done, true);
    assert.deepEqual(done.player, flameOrbCentre(hearth, 1));
  }
});

test('flame failsafe: skip jumps to suck; cap always transports, no trap', () => {
  const skipped = flameCutsceneAt(0, { hearth: 'ground', from: [0, -478.3, 160], skip: true });
  assert.equal(skipped.phase, 'suck');
  assert.equal(flameCutsceneAt(FLAME_CUTSCENE_MAX_MS + 60000, { hearth: 'crown' }).done, true);
  assert.equal(flameCutsceneAt(NaN, { hearth: 'ground' }).phase, 'walk');
});

test('tower wiring: no walking recenter, view orb + SKIP present', () => {
  const engine = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
  assert.ok(engine.includes('cameraRelativeMove'), 'engine uses camera-relative move');
  assert.ok(engine.includes('flameCutsceneAt'), 'engine plays cutscene');
  const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
  assert.ok(page.includes('onToggleView'), 'view toggle orb wired');
  assert.ok(page.includes('SKIP'), 'cutscene SKIP orb');
  assert.ok(page.includes('FLAME_CUTSCENE_FAILSAFE_MS'), 'failsafe timer wired');
});
