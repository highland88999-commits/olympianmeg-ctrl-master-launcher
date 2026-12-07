// tests/blade-runner-orb.test.mjs — BLADE RUNNER ORB SPACESHIP
// (Merlin, Dec 6, 2026 — "Need an orb to call in here like from
// mars 2"). Summon, fly, land, look-hold: the Mars 2 orb spaceship
// adapted for Blade Runner (gunmetal + gold, 2049 palette).
// Run: node --test tests/blade-runner-orb.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  ORB_CLIMB_MPS,
  ORB_HOVER_M,
  ORB_MAX_ALT_M,
  ORB_RADIUS_M,
  ORB_REST_M,
  ORB_TOP_SPEED_MPS,
  dismountOrb,
  orbGaze,
  orbIsLanded,
  orbSpawn,
  orbSpeedKmh,
  orbStep,
  summonOrbState,
} from '../lib/blade-runner/orb.js';
import { clampLookPitch, applyLookOffset, LOOK_HOLD_PITCH_MAX } from '../lib/look-hold.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const orbSrc = readFileSync('app/blade-runner/OrbCraft.jsx', 'utf8');
const orbLibSrc = readFileSync('lib/blade-runner/orb.js', 'utf8');

// --- identity --------------------------------------------------------------

test('orb files exist', () => {
  assert.ok(existsSync('lib/blade-runner/orb.js'));
  assert.ok(existsSync('app/blade-runner/OrbCraft.jsx'));
  assert.equal(ORB_RADIUS_M, 2.5, 'the same roomy bubble as Mars 2');
  assert.equal(ORB_TOP_SPEED_MPS, 40, 'the Mars 2 cruise — 144 km/h');
});

// --- summon ----------------------------------------------------------------

test('orbSpawn: parked, not summoned, centre resting one radius up', () => {
  const s = orbSpawn(10, 20);
  assert.equal(s.mode, 'grounded');
  assert.equal(s.x, 10);
  assert.equal(s.z, 20);
  assert.equal(s.y, ORB_REST_M);
  assert.equal(s.speed, 0);
  assert.equal(s.summoned, false);
  assert.equal(s.landed, false);
});

test('summonOrbState: at the walker’s feet, facing the walker’s way, rising', () => {
  const s = summonOrbState(-345, 420, Math.PI / 2);
  assert.equal(s.summoned, true);
  assert.equal(s.mode, 'climbing');
  assert.equal(s.x, -345);
  assert.equal(s.z, 420);
  assert.equal(s.yaw, Math.PI / 2);
});

// --- fly -------------------------------------------------------------------

const idle = { fwd: 0, turn: 0, up: false, down: false, liftOff: false, land: false };

function stepToFlying() {
  let s = summonOrbState(0, 0, 0);
  for (let i = 0; i < 60; i++) s = orbStep(s, idle, 1 / 60);
  return s;
}

test('summon rises on its own to hover, then hands over to flying', () => {
  let s = summonOrbState(0, 0, 0);
  assert.equal(s.mode, 'climbing');
  s = orbStep(s, idle, 0.1);
  assert.ok(s.y > ORB_REST_M, 'rises with no input — no runway');
  s = stepToFlying();
  assert.equal(s.mode, 'flying');
  assert.ok(s.y >= ORB_HOVER_M);
});

test('throttle: push up to go faster, pull back to slow, release holds speed', () => {
  let s = stepToFlying();
  s = orbStep(s, { ...idle, fwd: 1 }, 1);
  assert.ok(s.speed > 0 && s.speed <= ORB_TOP_SPEED_MPS);
  const cruise = s.speed;
  s = orbStep(s, idle, 1);
  assert.equal(s.speed, cruise, 'release holds the cruise');
  s = orbStep(s, { ...idle, fwd: -1 }, 1);
  assert.ok(s.speed < cruise, 'pull back slows down');
  // Top speed caps: full throttle for a long cruise (dt clamps to
  // 0.05 inside orbStep, so 150 frames at 0.4 m/s per frame).
  s = stepToFlying();
  for (let i = 0; i < 150; i++) s = orbStep(s, { ...idle, fwd: 1 }, 0.05);
  assert.equal(s.speed, ORB_TOP_SPEED_MPS);
});

test('turn: stick left/right turns the orb (the drag never steers)', () => {
  let s = stepToFlying();
  const yaw0 = s.yaw;
  s = orbStep(s, { ...idle, turn: 1 }, 1);
  assert.ok(s.yaw < yaw0, 'stick right turns right (yaw decreases)');
  const yawRight = s.yaw;
  s = orbStep(s, { ...idle, turn: -1 }, 1);
  assert.ok(s.yaw > yawRight, 'stick left turns back');
  assert.ok(Math.abs(s.yaw - yaw0) < 1e-9, 'one left cancels one right');
  // The orb advances along its heading, never sideways.
  const before = { x: s.x, z: s.z };
  s = orbStep(s, { ...idle, fwd: 1 }, 1);
  const moved = Math.hypot(s.x - before.x, s.z - before.z);
  assert.ok(moved > 0, 'throttle moves the orb forward');
});

test('RISE / SINK climb and descend; release holds height', () => {
  let s = stepToFlying();
  const y0 = s.y;
  s = orbStep(s, { ...idle, up: true }, 1);
  assert.ok(s.y > y0, 'RISE climbs');
  const held = s.y;
  s = orbStep(s, idle, 1);
  assert.ok(Math.abs(s.y - held) < 1, 'release holds the height');
  // SINK is damped like the climb — hold it until the descent bites.
  for (let i = 0; i < 20; i++) s = orbStep(s, { ...idle, down: true }, 0.05);
  assert.ok(s.y < held, 'SINK descends');
});

test('altitude bounds: never through the ground, never past the haze ceiling', () => {
  let s = stepToFlying();
  for (let i = 0; i < 120; i++) s = orbStep(s, { ...idle, down: true }, 0.5);
  assert.ok(s.y >= ORB_REST_M, 'never sinks through the street');
  s = stepToFlying();
  // 800 frames at dt 0.05 is 40 s of climb at 12 m/s — past the ceiling.
  for (let i = 0; i < 800; i++) s = orbStep(s, { ...idle, up: true }, 0.05);
  assert.equal(s.y, ORB_MAX_ALT_M, 'haze ceiling holds');
  assert.ok(s.y > 190, 'ceiling clears the blimp and the tallest tower');
});

test('cross-city cruise: the far city is reachable in one cruise', () => {
  // Teal City (-650, 420) to Gold City (650, 420): ~1300 m apart.
  // 800 frames at dt 0.05 is 40 s of sim — ~1500 m at cruise.
  let s = stepToFlying();
  s = { ...s, x: -650, z: 420, yaw: -Math.PI / 2 }; // face +X (east)
  for (let i = 0; i < 800; i++) s = orbStep(s, { ...idle, fwd: 1 }, 0.05);
  assert.ok(s.x > 600, `reached Gold City airspace, x=${s.x.toFixed(0)}`);
  assert.ok(Math.abs(s.z - 420) < 1, 'held its line across the wasteland');
});

test('orbSpeedKmh: 40 m/s reads 144 km/h, clamped, NaN-safe', () => {
  assert.equal(orbSpeedKmh(40), 144);
  assert.equal(orbSpeedKmh(0), 0);
  assert.equal(orbSpeedKmh(999), 144);
  assert.equal(orbSpeedKmh(NaN), 0);
});

// --- land ------------------------------------------------------------------

test('LAND auto-lands, then the walker steps out beside the orb', () => {
  let s = stepToFlying();
  s = orbStep(s, { ...idle, fwd: 1 }, 2); // cruising
  assert.ok(s.speed > 0);
  let landed = null;
  for (let i = 0; i < 400 && !landed; i++) {
    s = orbStep(s, { ...idle, land: i === 0 }, 0.05);
    if (orbIsLanded(s)) landed = s;
  }
  assert.ok(landed, 'auto-landing touches down');
  assert.equal(landed.mode, 'grounded');
  assert.equal(landed.y, ORB_REST_M);
  assert.ok(landed.speed < 0.5);
  const spot = dismountOrb(landed);
  const d = Math.hypot(spot.x - landed.x, spot.z - landed.z);
  assert.ok(Math.abs(d - 2.5) < 1e-9, 'steps out 2.5 m to the side');
  assert.equal(spot.heading, landed.yaw, 'facing the same way the orb faces');
});

test('orbIsLanded is false while flying or still fast', () => {
  assert.equal(orbIsLanded(stepToFlying()), false);
  assert.equal(orbIsLanded(orbSpawn(0, 0)), false, 'parked is not landed');
});

// --- look-hold ---------------------------------------------------------------

test('look-hold: pitch clamps to the hub ±84°, never past vertical', () => {
  assert.equal(LOOK_HOLD_PITCH_MAX, Math.PI / 2 - 0.1);
  assert.equal(clampLookPitch(99), LOOK_HOLD_PITCH_MAX);
  assert.equal(clampLookPitch(-99), -LOOK_HOLD_PITCH_MAX);
  assert.equal(clampLookPitch(NaN), 0);
});

test('orbGaze matches the look-hold identity: offset on the heading = rig gaze', () => {
  // The ShipRig identity lib/look-hold.js proves, in the orb's own
  // formula: orbGaze(yaw, lookYaw, lookPitch) ===
  // applyLookOffset(dir(yaw, 0), lookYaw, lookPitch).
  const close = (a, b) => Math.abs(a - b) < 1e-12;
  for (const [yaw, ly, lp] of [
    [0, 0, 0],
    [0.7, 0.4, 0.3],
    [-1.2, -0.9, -1.0],
    [2.5, Math.PI, LOOK_HOLD_PITCH_MAX],
    [0, 0, -LOOK_HOLD_PITCH_MAX],
  ]) {
    const g = orbGaze(yaw, ly, lp);
    const base = { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) };
    const held = applyLookOffset(base, ly, lp);
    assert.ok(close(g.x, held.x) && close(g.y, held.y) && close(g.z, held.z),
      `gaze mismatch at yaw=${yaw} lookYaw=${ly} lookPitch=${lp}`);
    assert.ok(Math.abs(Math.hypot(g.x, g.y, g.z) - 1) < 1e-12, 'gaze is unit');
  }
  // 0/0 is the bare heading.
  assert.deepEqual(orbGaze(0, 0, 0), { x: -0, y: 0, z: -1 });
});

// --- wiring (source pins) ----------------------------------------------------

test('page: ORB orb on the HUD in walk mode, RISE / SINK / LAND in orb mode', () => {
  assert.match(pageSrc, /fn="orbit"[^>]*ariaLabel="Call in the orb"/);
  assert.match(pageSrc, /summonOrbState\(playerRef\.current\.x, playerRef\.current\.z, playerRef\.current\.yaw\)/);
  assert.match(pageSrc, /orb: 'RIDING THE ORB'/);
  assert.match(pageSrc, /mode === 'orb'[\s\S]*?ariaLabel="Climb higher in the orb"/);
  assert.match(pageSrc, /mode === 'orb'[\s\S]*?ariaLabel="Sink lower in the orb"/);
  assert.match(pageSrc, /mode === 'orb'[\s\S]*?ariaLabel="Land the orb"/);
  assert.match(pageSrc, /key === 'o' && modeRef\.current === 'walk'\) summonOrb\(\)/);
  assert.match(pageSrc, /key === 'o' && modeRef\.current === 'orb'\) landOrb\(\)/);
  assert.match(pageSrc, /get orb\(\) \{ return \{ \.\.\.orbRef\.current \}; \}/);
  assert.match(pageSrc, /summonOrb\(\) \{ summonOrb\(\); \}/);
  assert.match(pageSrc, /landOrb\(\) \{ landOrb\(\); \}/);
  assert.match(pageSrc, /lookDy: 0/);
  assert.match(pageSrc, /inputRef\.current\.lookDy \+= e\.clientY - dragRef\.current\.lastY/);
  assert.match(pageSrc, /inputRef\.current\.lookDy \+= t\.clientY - l\.lastY/);
});

test('page: the ORB orb is a plain circle orb in gold, not a rectangle', () => {
  const orbLine = pageSrc.split('\n').find((l) => l.includes('fn="orbit"'));
  assert.ok(orbLine, 'ORB orb line present');
  assert.match(orbLine, /<OrbButton fn="orbit" ariaLabel="Call in the orb" accent=\{ORB_ACCENT\}/);
  assert.ok(!/rounded|className/.test(orbLine), 'no rectangle classes on the ORB orb');
});

test('scene: OrbRig owns the orb camera, HUD reads the orb', () => {
  assert.match(sceneSrc, /import \{ OrbModel, OrbRig \} from '\.\/OrbCraft';/);
  assert.match(sceneSrc, /<OrbModel orbRef=\{orbRef\} \/>/);
  assert.match(sceneSrc, /<OrbRig inputRef=\{inputRef\} modeRef=\{modeRef\} orbRef=\{orbRef\} playerRef=\{playerRef\} onOrbLand=\{onOrbLand\} buildings=\{allBuildings\} \/>/);
  assert.match(sceneSrc, /else if \(mode === 'orb'\) \{[\s\S]*?OrbRig owns the camera/);
  assert.match(sceneSrc, /mode === 'orb' \? Math\.round\(orbRef\.current\.y\)/);
  assert.match(sceneSrc, /mode === 'orb' \? Math\.round\(orbRef\.current\.speed \* 3\.6\)/);
});

test('rig: look-hold via lib/look-hold.js, damped via planet-walker, no recenter', () => {
  assert.match(orbSrc, /import \{ clampLookPitch \} from '@\/lib\/look-hold';/);
  assert.match(orbSrc, /import \{ dampLookAngle \} from '@\/lib\/planet-walker';/);
  assert.match(orbSrc, /lookPitchTarget\.current = clampLookPitch\(/);
  assert.match(orbSrc, /lookYaw\.current = dampLookAngle\(lookYaw\.current, lookYawTarget\.current, dt\)/);
  assert.match(orbSrc, /camera\.position\.set\(next\.x, next\.y, next\.z\)/);
  assert.match(orbSrc, /const gaze = orbGaze\(next\.yaw, lookYaw\.current, lookPitch\.current\)/);
  assert.ok(!/recenterLookOffset/.test(orbSrc), 'no ease-back: the look stays where left');
  assert.ok(!/planet-walker\.js/.test(orbLibSrc), 'pure module — no rig imports');
});

test('skin: gunmetal + gold, not Mars red', () => {
  assert.match(orbSrc, /color="#d4af37"/, 'gold equator ring');
  assert.match(orbSrc, /color="#1a2027"/, 'gunmetal platform');
  assert.ok(!/#ff6a4a|#ff4a2a|#e07840/.test(orbSrc), 'no Mars red/orange in the orb skin');
  assert.ok(!/CRYSTAL_FROST|frostTex/.test(orbSrc), 'no Mars frost wrap on this orb');
});
