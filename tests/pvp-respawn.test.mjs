// PvP respawn law (Merlin Dec 28 2026): killed by another
// player -> respawn 400 m from the kill spot, same realm, no
// reload. Heat-system death (Sentinels/Omega Fury/Ice Dragon)
// is a separate path and must never be rerouted here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PVP_RESPAWN_DISTANCE_M, classifyDeath, pvpRespawnPoint,
  sanitizeAttribution, isPlayerAttribution,
} from '../lib/vitals/pvp-respawn.js';
import { executePvpRespawn } from '../lib/vitals/pvp-respawn-client.js';
import {
  damageVitals, emptyVitals, respawnVitals, sanitizeVitals,
} from '../lib/vitals/vitals.js';
import {
  vitalsDamage, vitalsDamageByPlayer, vitalsNow, __resetVitalsMemory,
} from '../lib/vitals/bridge.js';

const KILL = { x: 100, y: 5, z: -40 };

test('distance law is 400 m and the ring point honours it exactly', () => {
  assert.equal(PVP_RESPAWN_DISTANCE_M, 400);
  const p = pvpRespawnPoint({ killSpot: KILL, killerPos: { x: 90, y: 5, z: -40 } });
  assert.ok(Math.abs(p.distanceM - 400) < 1e-6);
  // Straight away from the killer (killer west -> respawn east).
  assert.ok(p.x > KILL.x + 399);
  assert.equal(p.y, 5);
  assert.equal(p.safeGround, true);
});

test('safe-ground hooks steer the ring, never shrink it', () => {
  // East half is water; the picker must rotate, still 400 m out.
  const p = pvpRespawnPoint({
    killSpot: KILL, killerPos: { x: 90, y: 5, z: -40 },
    isSafeGround: (x) => x < KILL.x,
    groundYAt: () => 12,
  });
  assert.ok(Math.abs(p.distanceM - 400) < 1e-6);
  assert.ok(p.x < KILL.x);
  assert.equal(p.y, 12);
  assert.equal(p.safeGround, true);
});

test('never-trap: all-unsafe ground still lands 400 m out', () => {
  const p = pvpRespawnPoint({
    killSpot: KILL, killerPos: { x: 90, y: 5, z: -40 },
    isSafeGround: () => false,
  });
  assert.ok(Math.abs(p.distanceM - 400) < 1e-6);
  assert.equal(p.safeGround, false);
});

test('attribution: player kill names the killer', () => {
  const d = classifyDeath({
    attribution: { sourceKind: 'player', killerId: 'u2', killerLabel: 'Rival', realm: '/earth', killSpot: KILL },
  });
  assert.equal(d.deathKind, 'player');
  assert.equal(d.killerId, 'u2');
  assert.deepEqual(d.killSpot, KILL);
  // Bare killerId is a player hit by contract.
  assert.equal(isPlayerAttribution(sanitizeAttribution({ killerId: 'u2' })), true);
  // Self-kill is not PvP.
  assert.equal(classifyDeath({
    attribution: { sourceKind: 'player', killerId: 'me', selfId: 'me' },
  }).deathKind, 'other');
});

test('heat death stays heat even after a recent player hit', () => {
  const now = 100000;
  const lastPlayerHit = { killerId: 'u2', at: now - 1000, killSpot: KILL };
  for (const kind of ['heat', 'sentinel', 'sentinel-dragon', 'ice-dragon', 'omega-fury', 'murder-drone']) {
    const d = classifyDeath({
      attribution: { sourceKind: kind, realm: '/hub' }, lastPlayerHit, now,
    });
    assert.equal(d.deathKind, 'heat', kind);
    assert.equal(d.killerId, null, kind);
  }
  // Explicit creature/environment blows are not credited either.
  assert.equal(classifyDeath({
    attribution: { sourceKind: 'creature' }, lastPlayerHit, now,
  }).deathKind, 'other');
});

test('unattributed death inside the credit window names the player', () => {
  const now = 100000;
  const d = classifyDeath({
    attribution: null, now,
    lastPlayerHit: { killerId: 'u2', killerLabel: 'Rival', at: now - 3000, killSpot: KILL },
  });
  assert.equal(d.deathKind, 'player');
  assert.equal(d.credited, true);
  // Outside the window: nobody credited.
  assert.equal(classifyDeath({
    attribution: null, now,
    lastPlayerHit: { killerId: 'u2', at: now - 60000, killSpot: KILL },
  }).deathKind, 'other');
});

test('vitals pool records last player hit and classifies death', () => {
  const hit = damageVitals(emptyVitals(), 60, 1000, {
    sourceKind: 'player', killerId: 'u2', realm: '/earth', killSpot: KILL,
  });
  assert.equal(hit.dead, false);
  assert.equal(hit.state.lastPlayerHit.killerId, 'u2');
  // Sanitizer round-trips the attribution (account sync shape).
  assert.equal(sanitizeVitals(hit.state).lastPlayerHit.killerId, 'u2');
  const kill = damageVitals(hit.state, 999, 2000, {
    sourceKind: 'player', killerId: 'u2', realm: '/earth', killSpot: KILL,
    killerPos: { x: 90, y: 5, z: -40 },
  });
  assert.equal(kill.dead, true);
  assert.equal(kill.death.deathKind, 'player');
  assert.equal(kill.death.killerId, 'u2');
  // Heat killing blow on the same pool: heat, never player.
  const heat = damageVitals(hit.state, 999, 2000, { sourceKind: 'sentinel' });
  assert.equal(heat.death.deathKind, 'heat');
  // Respawn clears the credit.
  assert.equal(respawnVitals(kill.state).lastPlayerHit, null);
});

test('executor moves via adapter setPose, same realm, no reload', () => {
  let pose = { ...KILL, yaw: 1.2, pitch: 0 };
  const calls = [];
  const adapter = {
    key: 'test-realm', route: '/earth',
    getPose: () => ({ ...pose }),
    setPose: (p, meta) => { calls.push(meta); pose = { ...p }; },
  };
  const r = executePvpRespawn(
    { deathKind: 'player', killerId: 'u2', realm: '/earth', killSpot: KILL, killerPos: { x: 90, y: 5, z: -40 } },
    { adapter, pathname: '/earth' },
  );
  assert.equal(r.moved, true);
  assert.equal(r.via, 'adapter');
  assert.ok(Math.abs(r.distanceM - 400) < 1e-6);
  assert.equal(calls[0].source, 'pvp-respawn');
  assert.equal(pose.yaw, 1.2); // facing kept, no disorient spin
});

test('executor retries another bearing when the host clamps', () => {
  let pose = { ...KILL, yaw: 0, pitch: 0 };
  let sets = 0;
  const adapter = {
    key: 'test-realm', route: '/earth',
    getPose: () => ({ ...pose }),
    setPose: (p) => {
      sets += 1;
      // First landing gets clamped back near the kill spot.
      pose = sets === 1 ? { ...KILL, yaw: 0, pitch: 0 } : { ...p };
    },
  };
  const r = executePvpRespawn(
    { deathKind: 'player', killerId: 'u2', realm: '/earth', killSpot: KILL, killerPos: { x: 90, y: 5, z: -40 } },
    { adapter, pathname: '/earth', rand: () => 0.25 },
  );
  assert.equal(r.moved, true);
  assert.ok(sets >= 2);
  assert.ok(r.distanceM >= 380);
});

test('executor without adapter parks a pending 400 m point', () => {
  const r = executePvpRespawn(
    { deathKind: 'player', killerId: 'u2', realm: '/nowhere', killSpot: KILL },
    { adapter: null, pathname: '/nowhere-xyz', rand: () => 0 },
  );
  // No adapter registered in node: pending, point still 400 m.
  assert.equal(r.via, 'pending');
  assert.ok(Math.abs(r.distanceM - 400) < 1e-6);
});

test('bridge: player killing blow respawns, heat blow does not', () => {
  __resetVitalsMemory();
  const kill = vitalsDamageByPlayer(999, {
    killerId: 'u2', killerLabel: 'Rival', realm: '/earth', killSpot: KILL,
  });
  assert.equal(kill.dead, true);
  assert.equal(kill.death.deathKind, 'player');
  assert.ok(kill.pvpRespawn);
  assert.ok(Math.abs(kill.pvpRespawn.distanceM - 400) < 1e-6);
  assert.equal(vitalsNow().hp, vitalsNow().maxHp); // refilled, alive
  const heat = vitalsDamage(999, { sourceKind: 'ice-dragon', realm: '/earth' });
  assert.equal(heat.dead, true);
  assert.equal(heat.death.deathKind, 'heat');
  assert.equal(heat.pvpRespawn, null);
  __resetVitalsMemory();
});

test('wiring pins: store event carries attribution, hunter tags heat', () => {
  const store = readFileSync(new URL('../lib/vitals/store.js', import.meta.url), 'utf8');
  assert.match(store, /damagePlayerByPlayer/);
  assert.match(store, /executePvpRespawn\(r\.death\)/);
  assert.match(store, /e\.detail && e\.detail\.amount, e\.detail/);
  const hunter = readFileSync(
    new URL('../components/hunters/HunterOverlay.jsx', import.meta.url), 'utf8');
  assert.match(hunter, /sourceKind: 'ice-dragon'/);
  // Heat travel unchanged.
  assert.match(hunter, /window\.location\.assign\('\/land-of-the-dead'\)/);
  const client = readFileSync(
    new URL('../lib/vitals/pvp-respawn-client.js', import.meta.url), 'utf8');
  assert.doesNotMatch(client, /location\.assign|location\.reload/);
});
