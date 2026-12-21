// Sentinel dragons + heavy gait + multitouch (Merlin Dec 20 2026 night).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DRAGON_SENTINEL_ROSTER, createDragonSentinels, damageDragonSentinel,
  dragonMayKill, fastestRoute, activateDragonSentinels,
  recallDragonSentinels, stepDragonSentinel, dragonPose,
  DRAGON_STRIKE_RANGE_M,
} from '../lib/sentinels/dragon-sentinels.js';
import { gaitPose, isHeavyCharacter, turnSpeedFactor } from '../lib/skyscraper/gait.js';
import { createPointerOwner, createPointerOwnership } from '../lib/world/pointer-ownership.js';
import { walkStep } from '../lib/skyscraper/movement.js';

const FLOOR = -478.3;

test('roster: Mordor guardian dragons, ARES agent-run, invulnerable', () => {
  const dragons = createDragonSentinels();
  assert.equal(dragons.length, 3);
  assert.deepEqual(dragons.map((d) => d.name), ['Ashmaw', 'Sootwing', 'Pyrelord']);
  for (const d of dragons) {
    assert.match(d.model, /\/models\/middle-earth\/(dragon|fell-beast)\.glb/);
    assert.match(d.agentId, /^ares-sentinel-/);
    assert.match(d.agentLabel, /ARES AGENT/);
    assert.equal(d.state, 'idle');
    assert.equal(d.invulnerable, true);
  }
  assert.equal(DRAGON_SENTINEL_ROSTER.length, 3);
});

test('invulnerable: every damage path answers zero', () => {
  const [d] = createDragonSentinels();
  for (const amount of [20, 60, 10000, 0]) {
    const v = damageDragonSentinel(d, amount);
    assert.equal(v.damage, 0);
    assert.equal(v.invulnerable, true);
  }
});

test('idle dragons never move, never kill', () => {
  const [d] = createDragonSentinels();
  const { dragon, event } = stepDragonSentinel(d, [0, FLOOR, 148], 0.05, FLOOR);
  assert.deepEqual(dragon.pos, d.perch);
  assert.equal(event, null);
  assert.equal(dragonMayKill(d, 'self'), false);
});

test('fastest route: straight line, climb only to clear the tower', () => {
  // Plaza to plaza: one straight waypoint.
  const straight = fastestRoute([-27, FLOOR, 98], [0, FLOOR, 148], FLOOR);
  assert.equal(straight.length, 1);
  // Across the tower box: climb waypoint above clearance, then dive.
  const over = fastestRoute([0, FLOOR, 58], [0, FLOOR, -60], FLOOR);
  assert.equal(over.length, 2);
  assert.ok(over[0].y > FLOOR + 14, 'climbs clear of the tower');
  assert.deepEqual([over[1].x, over[1].z], [0, -60]);
});

test('hunt: fastest physical route to live target, kill only target, once', () => {
  let dragons = activateDragonSentinels(createDragonSentinels(), 'self');
  assert.ok(dragons.every((d) => d.state === 'hunt' && d.targetId === 'self'));
  assert.equal(dragonMayKill(dragons[0], 'self'), true);
  assert.equal(dragonMayKill(dragons[0], 'companion-1'), false, 'ignores others');
  assert.equal(dragonMayKill(dragons[0], 'peer-9'), false, 'ignores peers');

  // Target moves while hunted — dragon re-routes to live position.
  let target = [0, FLOOR + 1.2, 148];
  let kills = 0;
  let d = dragons[0];
  for (let i = 0; i < 600 && kills === 0; i++) {
    if (i === 60) target = [30, FLOOR + 1.2, 120]; // target flees sideways
    const r = stepDragonSentinel(d, target, 0.05, FLOOR);
    d = r.dragon;
    if (r.event === 'kill-target') kills++;
  }
  assert.equal(kills, 1, 'exactly one kill event');
  assert.ok(Math.hypot(d.pos[0] - target[0], d.pos[2] - target[2]) <= DRAGON_STRIKE_RANGE_M + 2);
  assert.equal(d.state, 'return', 'heads home after the kill');
  // No second kill from the same dragon.
  const again = stepDragonSentinel(d, target, 0.05, FLOOR);
  assert.notEqual(again.event, 'kill-target');
});

test('return: flies home and perches idle', () => {
  let [d] = activateDragonSentinels(createDragonSentinels(), 'self');
  d = { ...d, pos: [40, FLOOR + 20, 40] };
  [d] = recallDragonSentinels([d]);
  let perched = false;
  for (let i = 0; i < 900 && !perched; i++) {
    const r = stepDragonSentinel(d, null, 0.05, FLOOR);
    d = r.dragon;
    if (r.event === 'perched') perched = true;
  }
  assert.equal(perched, true);
  assert.equal(d.state, 'idle');
  assert.deepEqual(d.pos, d.perch);
});

test('pose: idle breathes, hunt is ferocious', () => {
  const [d] = createDragonSentinels();
  const idle = dragonPose(d, 1.3);
  const hunt = dragonPose({ ...d, state: 'hunt' }, 1.3);
  assert.ok(Math.abs(hunt.wingFlap) > Math.abs(idle.wingFlap));
  assert.equal(hunt.glow, 1);
});

test('heavy gait: Hulk/Thanos slower cadence, bigger swing, wide stance', () => {
  assert.equal(isHeavyCharacter('q033-hulk'), true);
  assert.equal(isHeavyCharacter('q036-thanos'), true);
  assert.equal(isHeavyCharacter('q001-neo'), false);
  const heavy = gaitPose({ speedMps: 6.5, tSeconds: 0.4, heavy: true });
  const light = gaitPose({ speedMps: 6.5, tSeconds: 0.4, heavy: false });
  assert.ok(heavy.cadence < light.cadence);
  assert.ok(Math.abs(heavy.armSwing) > Math.abs(light.armSwing));
  assert.ok(heavy.armSpread > light.armSpread);
  const sprint = gaitPose({ speedMps: 20, tSeconds: 0.4, heavy: true });
  assert.equal(sprint.sprinting, true);
  assert.ok(sprint.lean > heavy.lean, 'sprint leans into it');
});

test('jump orientation: rising arms up, falling lean in, landing squash', () => {
  const rising = gaitPose({ airborne: true, vy: 8, heavy: true });
  const falling = gaitPose({ airborne: true, vy: -8, heavy: true });
  assert.ok(rising.armSwing < -2, 'arms thrown up rising');
  assert.ok(falling.lean > rising.lean, 'leans into landing');
  const landed = gaitPose({ speedMps: 0, landedAgoMs: 110, heavy: true });
  assert.ok(landed.squash < 0.9, 'knees take the landing');
  const settled = gaitPose({ speedMps: 0, landedAgoMs: 500, heavy: true });
  assert.equal(settled.squash, 1);
});

test('turn speed: no sideways slide, shuffle through a 180', () => {
  assert.equal(turnSpeedFactor(0, 0), 1);
  assert.ok(turnSpeedFactor(0, Math.PI) <= 0.2);
  assert.ok(turnSpeedFactor(0, Math.PI / 2) > 0.4);
  const walked = walkStep({ heading: 0, anchorHeading: null, anchorRel: null },
    { x: 1, y: 0 }, 0.016, 'turn-run', 1);
  assert.ok(Number.isFinite(walked.desired), 'walkStep reports desired heading');
});

test('multitouch: joystick + orbs + look held at once, none cancels another', () => {
  const own = createPointerOwnership();
  assert.equal(own.claim('joystick', 11), true);
  assert.equal(own.claim('look', 12), true, 'swipe-look second finger');
  assert.equal(own.claim('fire', 13), true, 'FIRE third finger');
  assert.equal(own.claim('jump', 14), true, 'orb tap fourth finger');
  assert.equal(own.activeCount(), 4);
  // A stray finger cannot steal or cancel the joystick.
  assert.equal(own.claim('joystick', 99), false);
  assert.equal(own.release('joystick', 99), false);
  assert.equal(own.owns('joystick', 11), true);
  // Releasing look leaves joystick + fire untouched.
  assert.equal(own.release('look', 12), true);
  assert.equal(own.owns('joystick', 11), true);
  assert.equal(own.owns('fire', 13), true);
  assert.equal(own.controlFor(13), 'fire');

  const single = createPointerOwner();
  assert.equal(single.claim(7), true);
  assert.equal(single.claim(8), false);
  assert.equal(single.release(8), false);
  assert.equal(single.release(7), true);
});

test('wiring pins: no isPrimary gate on orbs, look owns its pointer', () => {
  const dock = readFileSync(new URL('../components/world/useOrbDock.js', import.meta.url), 'utf8');
  assert.ok(!dock.includes('isPrimary === false'), 'orb dock must not gate non-primary fingers');
  const stick = readFileSync(new URL('../components/world/WalkJoystick.jsx', import.meta.url), 'utf8');
  assert.match(stick, /onPointerCancel=\{\(e\) => \{ if \(activeRef\.current === e\.pointerId\)/);
  const engine = readFileSync(new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
  assert.match(engine, /lookDragRef\.current = \{ id: e\.pointerId/);
  assert.match(engine, /SentinelDragon/);
  assert.ok(!engine.includes('>SENTINEL {'), 'red sentinel placeholders replaced');
  const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /furyHunt=\{furyHunt\}/);
  assert.match(page, /damageDragonSentinel/);
});

import { createJumpStreak, pressJumpStreak, landJumpStreak, jumpStreakBrokenByPause, JUMP_VELOCITY, JUMP_APEX_M } from '../lib/skyscraper/movement.js';
test('jump streak: 15x, double 2x height, triple 3x, triple carries', () => {
  let st = createJumpStreak();
  let r = pressJumpStreak(st, { airborne: false, now: 1000 });
  assert.equal(r.streak, 1); assert.ok(Math.abs(r.launchVelocity - JUMP_VELOCITY) < 1e-9);
  r = pressJumpStreak(r.state, { airborne: true, vy: 2, now: 1400 });
  assert.equal(r.streak, 2); assert.equal(r.mult, 2);
  assert.ok(Math.abs(r.launchVelocity - JUMP_VELOCITY * Math.SQRT2) < 1e-9);
  r = pressJumpStreak(r.state, { airborne: true, vy: 1, now: 1800 });
  assert.equal(r.streak, 3); assert.equal(r.mult, 3);
  // subsequent air jumps carry triple
  r = pressJumpStreak(r.state, { airborne: true, vy: 0, now: 2200 });
  assert.equal(r.streak, 3); assert.equal(r.mult, 3);
  // land + quick re-jump carries triple
  st = landJumpStreak(r.state, 3000);
  r = pressJumpStreak(st, { airborne: false, now: 3300 });
  assert.equal(r.streak, 3); assert.equal(r.mult, 3);
  assert.ok(JUMP_APEX_M > 7.6 && JUMP_APEX_M < 7.7);
});
test('jump streak breaks on landing pause and plummet press', () => {
  let r = pressJumpStreak(createJumpStreak(), { airborne: false, now: 0 });
  r = pressJumpStreak(r.state, { airborne: true, vy: 1, now: 400 });
  r = pressJumpStreak(r.state, { airborne: true, vy: 1, now: 800 });
  const landed = landJumpStreak(r.state, 2000);
  assert.equal(jumpStreakBrokenByPause(landed, 2400), false);
  assert.equal(jumpStreakBrokenByPause(landed, 2600), true);
  const afterPause = pressJumpStreak(landed, { airborne: false, now: 2600 });
  assert.equal(afterPause.streak, 1);
  const plummet = pressJumpStreak(r.state, { airborne: true, vy: -12, now: 900 });
  assert.equal(plummet.broke, true); assert.equal(plummet.launchVelocity, 0);
});

import { rampGroundY, rampLocalY, collisionAppliesAtY, walkGroundTargetY, deckYAtZ } from '../lib/skyscraper/ramp.js';
import { tunnelCapture } from '../lib/skyscraper/tunnel.js';
test('ramp: underground + surface entrances rise smoothly both ways, no wedge lip', () => {
  // underworld tunnel origin [-300,-550,200], surface [300,-479.9,-200]
  let prev = -Infinity;
  for (let z = -48; z <= 24; z += 4) {
    const y = rampGroundY(-300, 200 + z);
    assert.ok(y != null, `ramp underfoot z=${z}`);
    assert.ok(y >= prev - 1e-9, 'monotonic rise');
    assert.ok(y - prev < 1.2 || prev === -Infinity, 'no step lip');
    prev = y;
  }
  assert.ok(rampGroundY(300, -200 + 10) != null);
  assert.equal(rampGroundY(0, 0), null); // plaza: no ramp
  assert.equal(rampLocalY(20, 0), null); // outside lane
  assert.ok(Math.abs(deckYAtZ(180) - 4) < 0.5); // deck rises to curve point
});
test('collision + walk ground: underground never blocked/snapped to city', () => {
  assert.equal(collisionAppliesAtY(-548.3), false);
  assert.equal(collisionAppliesAtY(-478.3), true);
  assert.equal(walkGroundTargetY(-548.3, false), -548.3); // Super Speed on foot underground
  assert.equal(walkGroundTargetY(-478.3, false), -478.3);
  assert.equal(walkGroundTargetY(1.7, false), 1.7);
});
test('tunnel capture both ways at crawl heading', () => {
  const fwd = tunnelCapture([-300, -549, 190], [0, 0, 1]);
  assert.ok(fwd && fwd.mode === 'inside' && fwd.tunnel === 'underworld');
  const rev = tunnelCapture([-300, -549, 190], [0, 0, -1]);
  assert.ok(rev && rev.mode === 'inside');
});
