// tests/earth2-vehicle-summon.test.mjs
// VEHICLE SUMMONING (Merlin, Dec 5, 2026): leave a machine
// anywhere — even in your base — and call it back IN FRONT OF
// YOU. The machine lands parked in front of the walker, facing
// away, ready to board; it stays where summoned until moved.
// The pure law lives in lib/earth2/vehicles.js; the scene wires
// it to the live walker, the ledger and the water/ground in front.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  summonSpotFor,
  summonVehicleState,
  chooseSummonTarget,
  loadLastDrivenVehicleId,
  saveLastDrivenVehicleId,
  SUMMON_LAST_DRIVEN_KEY,
} from '../lib/earth2/vehicles.js';

const here = dirname(fileURLToPath(import.meta.url));
const scene = readFileSync(join(here, '..', 'components', 'earth2', 'Earth2World.jsx'), 'utf8');

describe('summonSpotFor — in front of the walker, facing away', () => {
  it('lands a machine radius + 4 m ahead, facing away from the walker', () => {
    // Walker at the origin facing north (yaw 0 → forward −Z).
    const spot = summonSpotFor({ x: 0, z: 0, yaw: 0 }, { radius: 3 });
    assert.equal(spot.distanceM, 7);
    assert.ok(Math.abs(spot.x - 0) < 1e-9, 'straight ahead, no sideways drift');
    assert.ok(Math.abs(spot.z - (-7)) < 1e-9, '7 m ahead of the walker');
    assert.ok(Math.abs(spot.heading - Math.PI) < 1e-9, 'facing away (yaw + π)');
  });
  it('follows the walker yaw, and scales with the machine', () => {
    // Facing east (yaw −π/2 → forward +X).
    const spot = summonSpotFor({ x: 10, z: 10, yaw: -Math.PI / 2 }, { radius: 5 });
    assert.equal(spot.distanceM, 9);
    assert.ok(Math.abs(spot.x - 19) < 1e-9, '9 m east');
    assert.ok(Math.abs(spot.z - 10) < 1e-9, 'no north/south drift');
    assert.ok(Math.abs(spot.heading - Math.PI / 2) < 1e-9, 'facing east, away from the walker');
    // A radius-less spec falls back to 3 m.
    const fallback = summonSpotFor({ x: 0, z: 0, yaw: 0 }, null);
    assert.equal(fallback.distanceM, 7);
  });
});

describe('summonVehicleState — the same machine, parked at the spot', () => {
  it('moves the machine to the spot and clears motion, keeping the rest', () => {
    const state = {
      slug: 'rover', x: 500, z: -300, heading: 1.2, speed: 12, alt: 3, vspeed: 1,
      integrity: 80, claimedBy: 'user-1', claimedAt: 123, awaySince: 456, garaged: true,
    };
    const next = summonVehicleState(state, { x: 7, z: -7, heading: Math.PI });
    assert.equal(next.x, 7);
    assert.equal(next.z, -7);
    assert.equal(next.heading, Math.PI);
    assert.equal(next.speed, 0, 'a parked machine never inherits motion');
    assert.equal(next.alt, 0);
    assert.equal(next.vspeed, 0);
    assert.equal(next.garaged, false, 'she is on the surface now, not in the garage');
    assert.equal(next.integrity, 80, 'damage rides along');
    assert.equal(next.claimedBy, 'user-1', 'ownership rides along');
    assert.equal(next.awaySince, 456, 'the away stamp rides along untouched');
    assert.equal(state.x, 500, 'the old state is untouched (pure)');
  });
});

describe('chooseSummonTarget — last driven first, else nearest, never a wreck', () => {
  const mk = (id, x, z, extra = {}) => ({ id, state: { x, z, ...extra }, spec: { radius: 3 } });
  const walker = { x: 0, z: 0 };
  it('picks the last-driven machine when it answers', () => {
    const a = mk('fleet:rover-1', 100, 0);
    const b = mk('fleet:rover-2', 20, 0);
    assert.equal(chooseSummonTarget([a, b], walker, 'fleet:rover-1'), a);
  });
  it('falls back to the nearest when the last-driven is gone or already here', () => {
    const a = mk('fleet:rover-1', 100, 0);
    const b = mk('fleet:rover-2', 20, 0);
    const c = mk('fleet:rover-3', 50, 0);
    assert.equal(chooseSummonTarget([a, b, c], walker, 'fleet:gone'), b);
    assert.equal(chooseSummonTarget([a, b, c], walker, null), b);
    // The last-driven machine is already here (5 m away): the
    // nearest OTHER machine answers instead.
    const here = mk('fleet:rover-1', 5, 0);
    assert.equal(chooseSummonTarget([here, b, c], walker, 'fleet:rover-1'), b);
  });
  it('never summons a wreck or a ditched VTOL', () => {
    const wreck = mk('fleet:rover-1', 100, 0, { wrecked: true });
    const ditched = mk('fleet:vtol-1', 20, 0, { ditched: true });
    const ok = mk('fleet:rover-2', 200, 0);
    assert.equal(chooseSummonTarget([wreck, ditched, ok], walker, 'fleet:rover-1'), ok);
    assert.equal(chooseSummonTarget([wreck, ditched], walker, null), null);
  });
  it('returns null when nothing answers, or everything is already here', () => {
    assert.equal(chooseSummonTarget([], walker, null), null);
    assert.equal(chooseSummonTarget([mk('fleet:rover-1', 5, 0)], walker, null), null);
    assert.equal(chooseSummonTarget([mk('fleet:rover-1', 10, 0)], walker, null), null, 'exactly 10 m is already here');
    assert.ok(chooseSummonTarget([mk('fleet:rover-1', 10.1, 0)], walker, null), 'just past 10 m answers');
  });
});

describe('last-driven memory (device local)', () => {
  it('remembers the machine across loads, and clears on null', () => {
    // The lib reads globalThis.localStorage; node has none by
    // default, so a stub stands in for the device store.
    const store = new Map();
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: (k) => { store.delete(k); },
    };
    try {
      assert.equal(loadLastDrivenVehicleId(), null, 'nothing remembered yet');
      saveLastDrivenVehicleId('fleet:rover-1');
      assert.equal(loadLastDrivenVehicleId(), 'fleet:rover-1');
      assert.equal(store.get(SUMMON_LAST_DRIVEN_KEY), 'fleet:rover-1');
      saveLastDrivenVehicleId(null);
      assert.equal(loadLastDrivenVehicleId(), null);
      assert.ok(!store.has(SUMMON_LAST_DRIVEN_KEY), 'clearing removes the key');
    } finally {
      delete globalThis.localStorage;
    }
  });
  it('survives a missing store without throwing', () => {
    delete globalThis.localStorage;
    assert.equal(loadLastDrivenVehicleId(), null);
    saveLastDrivenVehicleId('fleet:rover-1'); // must not throw
  });
});

describe('summon wiring in the scene', () => {
  it('imports the summon law and wires a SUMMON orb on foot only', () => {
    assert.ok(scene.includes('summonSpotFor,'), 'the scene must import the spot law');
    assert.ok(scene.includes('chooseSummonTarget,'), 'the scene must import the pick law');
    assert.ok(scene.includes('summonVehicleRef.current = () => summonVehicle();'), 'the orb must call the summon');
    assert.ok(scene.includes('key="vehicle-summon-btn"'), 'the SUMMON orb must exist');
    assert.ok(scene.includes('aria-label="Summon your vehicle — it pulls up in front of you"'),
      'the orb must say what it does');
    const orb = scene.slice(scene.indexOf('key="vehicle-summon-btn"'));
    assert.ok(orb.includes('rounded-full'), 'Circle Orb Controls Law: the orb is a circle, never a rectangle');
    assert.ok(orb.includes('SUMMON'), 'the orb must read SUMMON');
  });
  it('remembers the machine on board and on step-out', () => {
    assert.ok(scene.includes('lastDrivenVehicleRef.current = id;'), 'board and exit must remember the machine');
    assert.ok(scene.includes('saveLastDrivenVehicleId(id);'), 'the memory must persist device-locally');
    assert.ok(scene.includes('loadLastDrivenVehicleId()'), 'the memory must load on entry');
  });
  it('refuses honestly when driving, building, wrecked, or with no water for a boat', () => {
    const fn = scene.slice(scene.indexOf('function summonVehicle()'));
    assert.ok(fn.includes("noticeRef.current('🚗 You are already driving — step out first.');"), 'driving refuses');
    assert.ok(fn.includes("noticeRef.current('🔨 Finish building first — then summon.');"), 'building refuses');
    assert.ok(fn.includes('if (!st || st.wrecked || st.ditched) continue;'), 'wrecks and ditched VTOLs never answer');
    assert.ok(fn.includes('No machine of yours to summon — drive one first, then call it back.'),
      'no machine of yours says so');
    assert.ok(fn.includes('No water in front of you — the River Runner needs somewhere to float.'),
      'a boat with no water in front refuses honestly');
    assert.ok(fn.includes('waterDepthAt(wx, wz) >= BOAT_MIN_DEPTH_M'), 'the boat scans forward for depth');
    assert.ok(fn.includes('No clear ground in front of you — step into the open and call again.'),
      'a fully blocked ring refuses honestly');
  });
  it('only my machines answer: fleet claims and parcel titles', () => {
    const fn = scene.slice(scene.indexOf('function summonVehicle()'));
    assert.ok(fn.includes('st.claimedBy === myKey'), 'a fleet machine answers only its claimer');
    assert.ok(fn.includes('parcelVehicleIsMine(parcelIdForParcelVehicleId(id))'),
      'a parcel vehicle answers only its title holder');
    assert.ok(fn.includes('vehicleStatesRef.current[target.id] = summonVehicleState(target.state, spot);'),
      'the summon writes the new state');
    assert.ok(fn.includes('saveVehicleStates(vehicleStatesRef.current);'), 'the summon persists');
  });
});
