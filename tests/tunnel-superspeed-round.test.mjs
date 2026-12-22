// Tunnel inside-lane climb + stackable Super Speed
// (Merlin Dec 21 2026): "This tunnel won't let me go up it.
// The super speed power up orb should be stackable - meaning
// users can collect and use more than one at a time, time
// stacks when used..."
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNNELS, tunnelPoint, tunnelCapture } from '../lib/skyscraper/tunnel.js';
import { tunnelDeckAt, tunnelDeckGroundY } from '../lib/skyscraper/ramp.js';
import {
  SUPER_SPEED_CHARGE_MS, SUPER_SPEED_MAX_ACTIVE_MS, SUPER_SPEED_MAX_CHARGES,
  collectSuperSpeed, activateSuperSpeed, stopSuperSpeed, toggleSuperSpeed,
  drainSuperSpeed, superSpeedState,
} from '../lib/powerups/superspeed.js';

// Walker origin on the inside deck at curve u (deck + 1.6).
function onDeck(tunnel, u) {
  const p = tunnelPoint(u);
  return [tunnel.origin[0] + p[0], tunnel.origin[1] + p[1] - 0.6 + 1.6, tunnel.origin[2] + p[2]];
}

test('deck ground: steep inside lane climbs both tunnels', () => {
  for (const t of TUNNELS) {
    for (const u of [0.05, 0.2, 0.35, 0.424, 0.55, 0.75, 0.95]) {
      const [x, y, z] = onDeck(t, u);
      const hit = tunnelDeckAt(x, y, z);
      assert.ok(hit, `${t.id} u=${u} on deck`);
      assert.equal(hit.tunnel, t.id);
      assert.ok(Math.abs(hit.deckY + 1.6 - y) < 2.5, `${t.id} u=${u} deckY tracks walker`);
    }
    // Steepest point really is high above the entrance.
    const [, ySteep] = onDeck(t, 0.424);
    assert.ok(ySteep > t.origin[1] + 80, `${t.id} steep deck is a climb`);
  }
});

test('deck ground: never under the elevated tube, never shell, never off-deck', () => {
  const t = TUNNELS[1]; // underworld
  const [x, y, z] = onDeck(t, 0.5);
  assert.equal(tunnelDeckGroundY(x, t.origin[1] + 1.6, z), null, 'passing underneath');
  assert.equal(tunnelDeckGroundY(x, y + 16, z), null, 'outside shell top');
  assert.equal(tunnelDeckGroundY(x + 40, y, z), null, 'off the deck laterally');
  assert.ok(tunnelDeckGroundY(x + 13, y - 8, z) != null, 'deck edge/under-deck rescue climbs out');
  assert.equal(tunnelDeckGroundY(0, -478.3, 148), null, 'plaza spawn');
});

test('walk sim: climbs the steep lane on foot, both directions', () => {
  for (const t of TUNNELS) {
    for (const dir of [1, -1]) {
      let u = dir > 0 ? 0.02 : 0.98;
      let [x, y, z] = onDeck(t, u);
      let peak = y;
      for (let i = 0; i < 60 * 300; i++) {
        u += dir * (6 / 60) / 1592; // ~6 m/s along the tube
        if (u < 0 || u > 1) break;
        const p = tunnelPoint(u);
        x = t.origin[0] + p[0]; z = t.origin[2] + p[2];
        const deckY = tunnelDeckGroundY(x, y, z);
        assert.ok(deckY != null, `${t.id} dir=${dir} lost deck at u=${u.toFixed(3)}`);
        const target = deckY + 1.6;
        y += (target - y) * (1 - Math.exp(-30 / 60)); // engine on-deck rate
        peak = Math.max(peak, y);
      }
      assert.ok(peak > t.origin[1] + 200, `${t.id} dir=${dir} reached the high deck`);
    }
  }
});

test('capture carries travel direction; backing out is not entry', () => {
  const o = TUNNELS[1].origin;
  const fwd = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, 1]);
  assert.equal(fwd.mode, 'inside'); assert.equal(fwd.direction, 1);
  const back = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, -1]);
  assert.equal(back.direction, -1);
});

test('super speed stackable: collect qty, use many, time stacks', () => {
  let items = [];
  items = collectSuperSpeed(items, 1);
  items = collectSuperSpeed(items, 2);
  items = collectSuperSpeed(items, 3);
  let s = superSpeedState(items);
  assert.equal(s.charges, 3); assert.equal(s.qty, 3);
  assert.equal(items[0].qty, 3, 'backpack qty stacks');
  items = activateSuperSpeed(items);
  s = superSpeedState(items);
  assert.equal(s.active, true); assert.equal(s.activeMs, SUPER_SPEED_CHARGE_MS);
  assert.equal(s.charges, 2);
  items = activateSuperSpeed(items); // use another at the same time
  s = superSpeedState(items);
  assert.equal(s.activeMs, 2 * SUPER_SPEED_CHARGE_MS, 'time stacks');
  assert.equal(s.charges, 1);
  items = drainSuperSpeed(items, 30000);
  assert.equal(superSpeedState(items).activeMs, 90000);
  items = toggleSuperSpeed(items); // orb with one held: adds it
  s = superSpeedState(items);
  assert.equal(s.activeMs, 150000); assert.equal(s.charges, 0);
  items = toggleSuperSpeed(items); // none held: orb stops/pauses
  s = superSpeedState(items);
  assert.equal(s.active, false); assert.equal(s.activeMs, 150000, 'paused time kept');
  items = toggleSuperSpeed(items); // resume
  assert.equal(superSpeedState(items).active, true);
  items = stopSuperSpeed(items);
  assert.equal(superSpeedState(items).active, false);
  assert.equal(superSpeedState(items).totalMs, 150000);
});

test('super speed caps derived: active stack cap spends nothing, held cap', () => {
  let items = [];
  for (let i = 0; i < 15; i++) items = collectSuperSpeed(items, i);
  for (let i = 0; i < 15; i++) items = activateSuperSpeed(items);
  const s = superSpeedState(items);
  assert.equal(s.activeMs, SUPER_SPEED_MAX_ACTIVE_MS);
  assert.equal(s.charges, 15 - SUPER_SPEED_MAX_ACTIVE_MS / SUPER_SPEED_CHARGE_MS,
    'activating past the cap spends no charge');
  let many = [];
  for (let i = 0; i < SUPER_SPEED_MAX_CHARGES + 20; i++) many = collectSuperSpeed(many, i);
  assert.equal(superSpeedState(many).charges, SUPER_SPEED_MAX_CHARGES);
});

test('super speed legacy item migrates, never short-changed', () => {
  const legacyStopped = [{ uid: 'powerup-super-speed', id: 'super-speed', kind: 'powerup',
    name: 'Super Speed', qty: 1, meta: { powerup: 'super-speed', chargeMs: 180000, active: false } }];
  assert.equal(superSpeedState(legacyStopped).charges, 3);
  const legacyRunning = [{ uid: 'powerup-super-speed', id: 'super-speed', kind: 'powerup',
    name: 'Super Speed', qty: 1, meta: { powerup: 'super-speed', chargeMs: 45000, active: true } }];
  const s = superSpeedState(legacyRunning);
  assert.equal(s.active, true); assert.equal(s.activeMs, 45000);
  const collected = collectSuperSpeed(legacyRunning, 9);
  assert.equal(superSpeedState(collected).charges, 1);
  assert.equal(superSpeedState(collected).activeMs, 45000, 'running timer untouched by collect');
});

import { stepLightcycleRed, lightcycleColor, formatRedTimer, LIGHTCYCLE_RED_MS } from '../lib/skyscraper/lightcycle.js';
import { WALK_SPEED as SKY_WALK, BIKE_MAX_SPEED } from '../lib/skyscraper/movement.js';
import { LOOP_TUNING } from '../lib/perfect-storm/loop.js';
import { WALK_SPEED as SHARED_WALK } from '../lib/world/walk-controls.js';
import { WALK_SPEED_MPS as E2_WALK, TRAVEL_SPEED_MPS } from '../lib/earth2/world.js';

test('lightcycle red: underground entry 10 min, revert, no reload retrigger', () => {
  let s = stepLightcycleRed({ until: 0, underground: false }, true, 1000);
  assert.equal(s.red, true);
  assert.equal(s.until, 1000 + LIGHTCYCLE_RED_MS);
  assert.equal(lightcycleColor(s, 2000), '#ff1a1a');
  // Still underground at expiry: normal, no extension.
  s = stepLightcycleRed(s, true, 1000 + LIGHTCYCLE_RED_MS + 1);
  assert.equal(s.red, false);
  assert.equal(lightcycleColor(s, 1000 + LIGHTCYCLE_RED_MS + 1), '#00ffff');
  // Leave + re-enter: triggers again.
  s = stepLightcycleRed(s, false, 700000);
  s = stepLightcycleRed(s, true, 701000);
  assert.equal(s.red, true);
  assert.equal(formatRedTimer(599000), '9:59');
  assert.equal(formatRedTimer(600000), '10:00');
});

test('double speed every realm: base laws 2x total', () => {
  assert.equal(SKY_WALK, 13); // was 6.5
  assert.equal(BIKE_MAX_SPEED, 60); // was 30 (2x total, not 1.5x then 2x)
  assert.equal(SHARED_WALK, 20); // was 10
  assert.equal(E2_WALK, 12); assert.equal(TRAVEL_SPEED_MPS, 52);
  assert.equal(LOOP_TUNING.boatMaxSpeed, 14); // Perfect Storm boat was 7
  assert.equal(LOOP_TUNING.boostMult, 2.5); // his boost multiplier unchanged
});
