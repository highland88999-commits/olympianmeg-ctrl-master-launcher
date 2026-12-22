// tests/gta-treatment.test.mjs — GTA worlds treatment (Dec 12, 2026;
// universal ControlsCore template Dec 21, 2026): camera ease-back law
// (pure), plus source pins that all three GTA worlds (Mega City,
// Truman, Babel district) carry persistence + BASE, the ControlsCore
// joystick/JUMP/INFO/CHARACTER with realm orbs inside REALM, the
// scene context guard, and no rectangle exit/mission controls or
// deleted per-page touch/info controls beside the core.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GTA_LOOK_HOLD_MS, wrapAngle, camYawBehindHeading, easeCamYaw, shouldEaseCam,
} from '../lib/gta/camera.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const PAGES = [
  { page: 'app/mega-city/page.jsx', scene: 'app/mega-city/gta-scene.js', key: 'mega-city', world: 'mega-city' },
  { page: 'app/truman/page.jsx', scene: 'app/truman/gta-scene.js', key: 'truman', world: 'truman' },
  { page: 'app/babel/page-gta.jsx', scene: 'app/babel/gta-scene.js', key: 'babel-gta', world: 'babel-district' },
];

test('wrapAngle wraps to [-PI, PI)', () => {
  assert.equal(wrapAngle(0), 0);
  assert.ok(Math.abs(wrapAngle(Math.PI * 3) + Math.PI) < 1e-9);
  assert.ok(Math.abs(wrapAngle(-Math.PI * 1.5) - Math.PI / 2) < 1e-9);
  assert.equal(wrapAngle(NaN), 0);
});

test('centred camera sits behind the heading', () => {
  // Heading PI = walking -z; camera yaw 0 looks -z (spawn law).
  assert.ok(Math.abs(camYawBehindHeading(Math.PI)) < 1e-9);
  assert.ok(Math.abs(Math.abs(camYawBehindHeading(0)) - Math.PI) < 1e-9);
});

test('easeCamYaw closes the arc and snaps when centred', () => {
  let yaw = 1.2;
  for (let i = 0; i < 600; i++) yaw = easeCamYaw(yaw, Math.PI, 1 / 60);
  assert.ok(Math.abs(yaw) < 0.001);
  assert.equal(easeCamYaw(0.5, Math.PI, 0), 0.5); // dt 0 holds
});

test('easeCamYaw takes the shortest arc across the wrap', () => {
  // Target behind heading 0.1 is ~-3.04; from +3.0 the short way is
  // forward through PI, not backwards through 0.
  const next = easeCamYaw(3.0, 0.1, 1 / 60);
  assert.ok(next > 3.0, `expected yaw to increase past 3.0, got ${next}`);
});

test('shouldEaseCam: forward travel only, never during a manual look', () => {
  assert.equal(shouldEaseCam({ moveY: 1, playerSpeed: 6, now: 5000, holdUntil: 0 }), true);
  assert.equal(shouldEaseCam({ moveY: -1, playerSpeed: 6, now: 5000, holdUntil: 0 }), false);
  assert.equal(shouldEaseCam({ moveY: 0, playerSpeed: 6, now: 5000, holdUntil: 0 }), false);
  assert.equal(shouldEaseCam({ moveY: 1, playerSpeed: 0, now: 5000, holdUntil: 0 }), false);
  assert.equal(shouldEaseCam({ inVehicle: true, vehicleSpeed: 20, now: 5000, holdUntil: 0 }), true);
  assert.equal(shouldEaseCam({ inVehicle: true, vehicleSpeed: -5, now: 5000, holdUntil: 0 }), false);
  assert.equal(shouldEaseCam({
    moveY: 1, playerSpeed: 6, now: 1000, holdUntil: 1000 + GTA_LOOK_HOLD_MS,
  }), false);
});

for (const { page, scene, key, world } of PAGES) {
  test(`${key}: page carries persistence + BASE, ControlsCore, realm orbs`, () => {
    const src = read(page);
    assert.ok(src.includes('useWorldPersistence'), 'no persistence adapter');
    assert.ok(src.includes(`key: '${key}'`), 'adapter key missing');
    assert.ok(src.includes("from '@/components/world/ControlsCore'"), 'no ControlsCore');
    assert.ok(src.includes(`<ControlsCore world="${world}"`), 'core world key missing');
    assert.ok(src.includes('infoTitle='), 'core INFO title missing');
    assert.ok(src.includes('onMove={(x, y)'), 'core joystick not wired');
    assert.ok(src.includes('inp.touch.joyX = x') && src.includes('inp.touch.joyY = y'),
      'core joystick does not write the scene touch vector');
    assert.ok(src.includes('onJump={()'), 'core JUMP not wired');
    assert.ok(src.includes('onCharacterPick={(id) => sceneRef.current?.setWalkerCharacter(id)}'),
      'core character pick not wired to the scene walker');
    assert.ok(src.includes('<OrbLabel>INTERACT</OrbLabel>'), 'INTERACT realm orb missing');
    assert.ok(src.includes('label="EXIT"'), 'exit orb missing');
    assert.ok(!src.includes('EXIT CITY') && !src.includes('EXIT TOWN')
      && !src.includes('EXIT BABEL'), 'rectangle exit button remains');
    assert.ok(src.includes('controlsBottom + 76'), 'radio lift missing');
    // Deleted per-page controls never sit beside the core.
    assert.ok(!src.includes('<TouchControls'), 'old touch stick/buttons remain');
    assert.ok(!src.includes('GtaInfoBlock') && !src.includes('useGtaInfoFade')
      && !src.includes('GtaMissionOrbs'), 'old info/mission-orb pieces remain');
    assert.ok(!src.includes("from '@/components/characters/CharacterPicker'"),
      'page CharacterPicker remains beside the core picker');
  });

  test(`${key}: scene carries guard, ease-back, pose API`, () => {
    const src = read(scene);
    assert.ok(src.includes('guardCanvasContext'), 'scene context guard missing');
    assert.ok(src.includes('contextGuard.isLost()'), 'loop does not freeze on context loss');
    assert.ok(src.includes('shouldEaseCam'), 'camera ease-back missing');
    assert.ok(src.includes('getPose()'), 'getPose missing');
    assert.ok(src.includes('setPose(pose)'), 'setPose missing');
    assert.ok(src.includes('getSpawn()'), 'getSpawn missing');
    assert.ok(src.includes('getCamPitch()'), 'getCamPitch missing');
  });
}

test('hud treatment pieces: plain circle orbs, dead exports deleted', () => {
  const src = read('lib/gta/hud.jsx');
  assert.ok(src.includes('export function GtaOrb'), 'realm orb missing');
  assert.ok(src.includes("borderRadius: '50%'"));
  assert.ok(!src.includes('boxShadow'), 'orbs must not glow');
  // Zero consumers after the universal-template conversion.
  for (const dead of ['export function TouchControls', 'export function GtaInfoBlock',
    'export function GtaMissionOrbs', 'export function useGtaInfoFade', 'GTA_INFO_FADE_MS']) {
    assert.ok(!src.includes(dead), `${dead} should be deleted`);
  }
});
