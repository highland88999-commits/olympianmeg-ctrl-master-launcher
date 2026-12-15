// tests/land-of-the-dead-spirits.test.mjs — kill spirits, acquire
// souls, per-hellscape copies (Dec 12, 2026). Pure logic only:
// lib/land-of-the-dead/spirits.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LOTD_SPIRIT_NUMBERS,
  LOTD_DEFAULT_COPY,
  spiritHpFor,
  copyForOrigin,
  allCopies,
  acquiredKeyFor,
  emptyHuntState,
  readHuntState,
  writeHuntState,
  spiritStanding,
  standingSouls,
  spiritTargets,
  pickSpiritTarget,
  hitSpirit,
  fireAtSpirits,
} from '../lib/land-of-the-dead/spirits.js';
import { seedSouls } from '../lib/land-of-the-dead/souls.js';
import { PORTAL_REALMS } from '../lib/portal/realms.js';
import { soulPlacementFor } from '../lib/land-of-the-dead/world.js';

test('derived hunt numbers are present and sane', () => {
  assert.ok(LOTD_SPIRIT_NUMBERS.fireRangeM > 0);
  assert.ok(LOTD_SPIRIT_NUMBERS.fireConeDeg > 0 && LOTD_SPIRIT_NUMBERS.fireConeDeg < 90);
  assert.equal(spiritHpFor('creature'), 1);
  assert.ok(spiritHpFor('boss') > spiritHpFor('monster'));
  assert.equal(spiritHpFor('unknown-kind'), spiritHpFor('creature'));
});

test('every hellscape gets its own copy, named and hued by its realm', () => {
  const hell = copyForOrigin('hell');
  assert.equal(hell.key, 'hell');
  assert.equal(hell.label, 'Hell');
  assert.equal(hell.isHellscape, true);
  const realm = PORTAL_REALMS.find((r) => r.key === 'hell');
  assert.equal(hell.hue, realm.hue);
  const copies = allCopies();
  // + Blade Runner's non-portal copy (Dec 15) + The Fields.
  assert.equal(copies.length, PORTAL_REALMS.length + 2);
  assert.equal(new Set(copies.map((c) => c.key)).size, copies.length);
  for (const r of PORTAL_REALMS.filter((x) => x.side === 'nether')) {
    assert.equal(copyForOrigin(r.key).isHellscape, true, r.key);
  }
});

test('no origin lands in The Fields, the unowned copy', () => {
  assert.equal(copyForOrigin(null).key, LOTD_DEFAULT_COPY.key);
  assert.equal(copyForOrigin('not-a-realm').key, LOTD_DEFAULT_COPY.key);
  assert.equal(copyForOrigin(undefined).isHellscape, false);
});

test('acquired state is keyed per copy', () => {
  assert.notEqual(acquiredKeyFor('hell'), acquiredKeyFor('hades'));
  assert.equal(acquiredKeyFor(null), acquiredKeyFor(LOTD_DEFAULT_COPY.key));
  // Node has no localStorage: reads are empty, writes still compute.
  assert.deepEqual(readHuntState('hell'), emptyHuntState());
  assert.equal(writeHuntState('hell', { acquired: 3, taken: {}, wounded: {} }).acquired, 3);
});

test('a taken spirit re-forms after the return delay', () => {
  const now = 1_000_000;
  const state = { acquired: 1, taken: { 'soul-a': now }, wounded: {} };
  assert.equal(spiritStanding(state, 'soul-a', now + 1000), false);
  assert.equal(
    spiritStanding(state, 'soul-a', now + LOTD_SPIRIT_NUMBERS.spiritReturnMs),
    true,
  );
  assert.equal(spiritStanding(state, 'soul-b', now), true);
  const souls = [{ id: 'soul-a' }, { id: 'soul-b' }];
  assert.deepEqual(standingSouls(souls, state, now).map((s) => s.id), ['soul-b']);
});

test('aim picks the nearest spirit in the cone, misses outside it', () => {
  // yaw 0 looks north (-Z).
  const player = { x: 0, z: 0, yaw: 0 };
  const targets = [
    { id: 'far', kind: 'creature', name: 'Far', x: 0, z: -20 },
    { id: 'near', kind: 'creature', name: 'Near', x: 1, z: -5 },
    { id: 'behind', kind: 'creature', name: 'Behind', x: 0, z: 5 },
    { id: 'out-of-range', kind: 'creature', name: 'Far away', x: 0, z: -100 },
  ];
  assert.equal(pickSpiritTarget(player, targets).id, 'near');
  assert.equal(pickSpiritTarget(player, [targets[2], targets[3]]), null);
  assert.equal(pickSpiritTarget(null, targets), null);
});

test('hits wound, the killing hit acquires exactly one soul', () => {
  const now = 2_000_000;
  const boss = { id: 'soul-boss', kind: 'boss', name: 'Korus' };
  let state = emptyHuntState();
  let result = hitSpirit(state, boss, now);
  assert.equal(result.killed, false);
  assert.equal(result.hitsLeft, spiritHpFor('boss') - 1);
  state = result.state;
  for (let i = 1; i < spiritHpFor('boss'); i += 1) {
    result = hitSpirit(state, boss, now);
    state = result.state;
  }
  assert.equal(result.killed, true);
  assert.equal(state.acquired, 1);
  assert.equal(state.taken['soul-boss'], now);
  assert.equal(state.wounded['soul-boss'], undefined);
});

test('one FIRE press end to end: aim at a seed spirit, acquire its soul', () => {
  const souls = seedSouls();
  const place = soulPlacementFor(souls[0], 0);
  // Stand 5 m south of the spirit, looking north at it... the
  // anchor may sit anywhere; stand on the line through spawn so
  // yaw points straight at it: yaw = atan2(-dx, -dz) inverts
  // forward(yaw) = (-sin, -cos).
  const player = { x: 0, z: 0, yaw: Math.atan2(-place.x, -place.z) };
  const dist = Math.hypot(place.x, place.z);
  if (dist > LOTD_SPIRIT_NUMBERS.fireRangeM) {
    // Walk to 5 m from the spirit along the same line.
    const ux = place.x / dist;
    const uz = place.z / dist;
    player.x = place.x - ux * 5;
    player.z = place.z - uz * 5;
  }
  const targets = spiritTargets(souls, emptyHuntState());
  assert.ok(targets.length > 0 && targets.length <= 40);
  const shot = fireAtSpirits({ player, souls, state: emptyHuntState() });
  assert.ok(shot.target, 'the shot finds a spirit');
  // Fire until it falls; acquired grows by exactly one.
  let state = shot.state;
  let killed = shot.killed;
  let guard = 0;
  while (!killed && guard < 10) {
    const again = fireAtSpirits({ player, souls, state });
    state = again.state;
    killed = again.killed;
    guard += 1;
  }
  assert.equal(killed, true);
  assert.equal(state.acquired, 1);
  // The taken spirit no longer stands in this copy's field.
  assert.equal(spiritStanding(state, shot.target.id), false);
});

test('a shot at empty ash changes nothing', () => {
  const shot = fireAtSpirits({
    player: { x: 5000, z: 5000, yaw: 0 },
    souls: seedSouls(),
    state: emptyHuntState(),
  });
  assert.equal(shot.target, null);
  assert.equal(shot.state.acquired, 0);
});
