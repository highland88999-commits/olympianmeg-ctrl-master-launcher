// tests/blade-runner-zombies-wiring.test.mjs — playable-loop wiring:
// runtime helpers (portal trigger, movement, fire cone, attacks,
// pickup, HUD snapshot, persistence adapter), the graphics
// package surface ids, and source-level wiring pins for page/world3d/
// scene/HUD. Run: node --test tests/blade-runner-zombies-wiring.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createSession,
  damageZombie,
  stepSession,
  umbrellaSites,
} from '../lib/blade-runner/zombies.js';
import { BRZ_SURFACE_IDS } from '../lib/blade-runner/zombies-wraps.js';
import {
  attacksDue,
  bladeRunnerPersistenceAdapter,
  dropAtPlayer,
  hasEscapedUmbrella,
  hudSnapshot,
  moveZombies,
  pickFireTarget,
  umbrellaButtonCityAt,
} from '../lib/blade-runner/zombies-runtime.js';
import {
  UMBRELLA_DESK,
  UMBRELLA_TOP_FLOOR_Y,
  escapeBuilding,
} from '../lib/blade-runner/zombies.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Graphics package ids (blade-runner-zombies-graphics-map.csv).
const GRAPHICS_IDS = [
  'brz-building-tower-facade', 'brz-building-tower-crown', 'brz-building-window-band',
  'brz-building-podium-facade', 'brz-building-portal-surround', 'brz-building-umbrella-mark',
  'brz-building-signage-band', 'brz-building-lobby-walls', 'brz-building-lobby-floor',
  'brz-building-lab-walls', 'brz-building-lab-floor', 'brz-building-spawn-door',
  'brz-building-spawn-dark', 'brz-building-rooftop', 'brz-building-barricade-props',
  'brz-zombie-slow-civilians', 'brz-zombie-slow-staff', 'brz-zombie-slow-heavy',
  'brz-zombie-fast-runners', 'brz-zombie-fast-alpha', 'brz-zombie-emergence',
  'brz-zombie-soul-wisp', 'brz-zombie-horde-silhouette',
  'brz-zombie-face-civilian', 'brz-zombie-face-staff', 'brz-zombie-face-heavy', 'brz-zombie-face-runner', 'brz-zombie-face-alpha', 'brz-zombie-skin', 'brz-zombie-cloth-civilian', 'brz-zombie-cloth-staff', 'brz-zombie-cloth-heavy', 'brz-zombie-cloth-runner', 'brz-zombie-cloth-alpha', 'brz-zombie-hands',
  'brz-horn-damage', 'brz-horn-shield', 'brz-horn-health', 'brz-horn-speed',
  'brz-horn-points', 'brz-horn-stamina', 'brz-horn-backpack-icons', 'brz-horn-drop-ring',
  'brz-ui-mode-banner', 'brz-ui-menu-row', 'brz-ui-god-menu-banner', 'brz-ui-loading-art',
  'brz-ui-wave-banner', 'brz-ui-fast-wave-banner', 'brz-ui-points-counter',
  'brz-ui-results-panel', 'brz-ui-orb-sheet-mode', 'brz-ui-orb-sheet-backpack',
  'brz-ui-info-block',
];

test('wrap registry ids match the graphics package exactly (54)', () => {
  assert.equal(BRZ_SURFACE_IDS.length, 54);
  assert.deepEqual([...BRZ_SURFACE_IDS].sort(), [...GRAPHICS_IDS].sort());
  assert.ok(BRZ_SURFACE_IDS.includes('brz-building-tower-crown'));
  assert.ok(!BRZ_SURFACE_IDS.includes('brz-building-crown'));
});

test('button press only at the top-floor desk; escape needs street + clear of door', () => {
  for (const site of umbrellaSites()) {
    const atDesk = { x: UMBRELLA_DESK.x, z: UMBRELLA_DESK.z + 1.8, y: UMBRELLA_TOP_FLOOR_Y };
    assert.equal(umbrellaButtonCityAt(site.id, atDesk), site.city);
    assert.equal(umbrellaButtonCityAt(site.id, { ...atDesk, y: 0 }), null, 'lobby cannot press');
    assert.equal(umbrellaButtonCityAt(site.id, { ...atDesk, z: 10 }), null, 'far side cannot press');
    assert.equal(umbrellaButtonCityAt('tyrell-hq', atDesk), null, 'only Umbrella');
    assert.equal(umbrellaButtonCityAt(null, atDesk), null);
    // Escape: still inside = no; at the door = no; clear = yes.
    const door = { x: site.portal.x, z: site.portal.z, y: 0 };
    assert.equal(hasEscapedUmbrella(site, door, true), false);
    assert.equal(hasEscapedUmbrella(site, door, false), false, 'doorstep is not escaped');
    const clear = {
      x: site.portal.x + site.portal.dirX * (site.triggerRadiusM + 2),
      z: site.portal.z + site.portal.dirZ * (site.triggerRadiusM + 2),
      y: 0,
    };
    assert.equal(hasEscapedUmbrella(site, clear, false), true);
  }
});

test('fire targeting: cone + range, best angle wins', () => {
  const player = { x: 0, z: 0, yaw: 0 }; // forward = -z
  const zombies = [
    { id: 'ahead', type: 'slow-civilian', x: 0, z: -20 },
    { id: 'behind', type: 'slow-civilian', x: 0, z: 10 },
    { id: 'side', type: 'slow-civilian', x: 20, z: -2 },
    { id: 'far', type: 'slow-civilian', x: 0, z: -60 },
    { id: 'near-offaxis', type: 'slow-civilian', x: 1.8, z: -10 },
  ];
  const positions = Object.fromEntries(zombies.map((z) => [z.id, { x: z.x, z: z.z }]));
  const hit = pickFireTarget(zombies, positions, player);
  assert.equal(hit.zombie.id, 'ahead');
  assert.equal(pickFireTarget(zombies.slice(1, 4), positions, player), null);
  // Live positions win over spawn points.
  positions.ahead = { x: 30, z: 30 };
  assert.equal(pickFireTarget(zombies, positions, player).zombie.id, 'near-offaxis');
});

test('zombies shamble to the player, stop at attack range, slide off buildings', () => {
  const player = { x: 0, z: 0, yaw: 0 };
  const zombies = [{ id: 'z1', type: 'slow-civilian', x: 0, z: -30, yaw: 0, speedMps: 1.1, damage: 8 }];
  const positions = {};
  for (let i = 0; i < 100; i++) moveZombies(zombies, positions, player, 0.5, []);
  const dist = Math.hypot(positions.z1.x, positions.z1.z);
  assert.ok(dist <= 1.6 && dist > 0.5, `stopped at attack range, dist=${dist}`);
  // Obstacle push-out: a zombie inside a box ends up outside it.
  const box = [{ x: 0, z: -10, w: 10, d: 10 }];
  const trapped = [{ id: 'z2', type: 'slow-civilian', x: 0, z: -10, yaw: 0, speedMps: 0, damage: 8 }];
  const pos2 = {};
  moveZombies(trapped, pos2, player, 0.1, box);
  assert.ok(Math.abs(pos2.z2.x) >= 5 || Math.abs(pos2.z2.z + 10) >= 5);
  // Dead zombies are pruned.
  moveZombies([], positions, player, 0.1, []);
  assert.deepEqual(Object.keys(positions), []);
});

test('attacks land on cooldown; drops collect by walking over', () => {
  const player = { x: 0, z: 0, y: 0, yaw: 0 };
  const zombies = [{ id: 'z1', type: 'slow-civilian', x: 0, z: -1, yaw: 0, speedMps: 1, damage: 8 }];
  const positions = { z1: { x: 0, z: -1, yaw: 0, nextAttackAtMs: 0 } };
  assert.equal(attacksDue(zombies, positions, player, 1000).length, 1);
  assert.equal(attacksDue(zombies, positions, player, 1500).length, 0, 'cooldown holds');
  assert.equal(attacksDue(zombies, positions, player, 2300).length, 1);
  const drops = [{ id: 'd1', horn: 'damage', x: 1, z: 0 }];
  assert.equal(dropAtPlayer(drops, player)?.id, 'd1');
  assert.equal(dropAtPlayer(drops, { ...player, x: 10 }), null);
  assert.equal(dropAtPlayer(drops, { ...player, y: 20 }), null);
});

test('a full loop tick: press, escape, spawn, chase, shoot, HUD snapshot', () => {
  const site = umbrellaSites()[0];
  const spot = {
    x: site.portal.x + site.portal.dirX * 9,
    z: site.portal.z + site.portal.dirZ * 9,
    y: 0,
    yaw: Math.atan2(site.portal.dirX, site.portal.dirZ),
  };
  let session = createSession({
    cityKey: site.city, playerIds: ['local'], startedAtMs: 1000, escapeCity: site.city,
  });
  // Held until escape, then that building alone pours.
  assert.equal(stepSession(session, 1000).spawned.length, 0, 'escape first');
  session = escapeBuilding(session, site.city, 1000).session;
  const stepped = stepSession(session, 1000);
  session = stepped.session;
  assert.equal(stepped.spawned.length, 1, 'only the pressed building pours');
  const positions = {};
  moveZombies(session.zombies, positions, spot, 0.1, []);
  const zombie = session.zombies[0];
  const pos = positions[zombie.id];
  assert.ok(Math.hypot(pos.x - site.spawnPoint.x, pos.z - site.spawnPoint.z) < 8, 'spawned at the building door');
  // Aim at it and fire until it dies; points land in the HUD.
  const player = { ...spot, yaw: Math.atan2(-(pos.x - spot.x), -(pos.z - spot.z)) };
  let guard = 0;
  while (session.zombies.some((z) => z.city === site.city) && guard++ < 20) {
    const hit = pickFireTarget(session.zombies, positions, player);
    assert.ok(hit, 'zombie in cone');
    session = damageZombie(session, hit.zombie.id, 25, { playerId: 'local', nowMs: 2000 }).session;
    moveZombies(session.zombies, positions, player, 0.1, []);
  }
  const hud = hudSnapshot(session, 'local', 2000, { peers: 0, presence: 'solo', notice: '' });
  assert.equal(hud.round, 1);
  assert.ok(hud.points > 0);
  assert.equal(hud.health, undefined, 'no duplicate pool fields in the HUD snapshot');
  assert.equal(hud.shield, undefined);
  assert.equal(hud.stamina, undefined);
  assert.equal(hud.remaining, session.spawnQueue.length + session.zombies.length);
  assert.equal(hud.buildingCount, 1);
  assert.equal(hud.waveTotalPerBuilding, 9);
  assert.equal(hud.waveTotal, 9);
  assert.equal(hud.buildings.length, 1);
  assert.deepEqual(hud.activeCities, [site.city]);
  assert.equal(hud.deaths, 0);
  assert.equal(hud.deathsToEnd, 5);
});

test('persistence adapter: Teal station base, street-only return, interior-safe pose', () => {
  const playerRef = { current: { x: 1, z: 2, yaw: 0.5, y: 3, vy: 9 } };
  const modeRef = { current: 'walk' };
  const interiorRef = { current: { buildingId: null, entrySpot: null } };
  const enteredRef = { current: false };
  const base = { x: -345, y: 0, z: 420, yaw: Math.PI / 2, pitch: 0 };
  const adapter = bladeRunnerPersistenceAdapter({ playerRef, modeRef, interiorRef, enteredRef, base });
  assert.equal(adapter.key, 'blade-runner');
  assert.equal(adapter.route, '/blade-runner');
  assert.deepEqual(adapter.base, base);
  assert.equal(adapter.canReturn(), false, 'not entered yet');
  enteredRef.current = true;
  assert.equal(adapter.canReturn(), true);
  modeRef.current = 'fly';
  assert.equal(adapter.canReturn(), false, 'only walk mode');
  modeRef.current = 'walk';
  interiorRef.current = { buildingId: 'tyrell-hq', entrySpot: { x: 10, z: 20, exitYaw: 1, y: 0 } };
  assert.equal(adapter.canReturn(), false, 'never inside an interior');
  assert.deepEqual(adapter.getPose(), { x: 10, y: 0, z: 20, yaw: 1, pitch: 0 }, 'street spot persists, not local coords');
  interiorRef.current = { buildingId: null, entrySpot: null };
  adapter.setPose({ x: -100, y: 0, z: 50, yaw: -1, pitch: 0 });
  assert.deepEqual(
    { x: playerRef.current.x, z: playerRef.current.z, yaw: playerRef.current.yaw, y: playerRef.current.y, vy: playerRef.current.vy },
    { x: -100, z: 50, yaw: -1, y: 0, vy: 0 },
  );
});

test('source wiring: page, world3d, scene, HUD', () => {
  const page = read('app/blade-runner/page.jsx');
  for (const needle of [
    'useWorldPersistence(bladeRunnerPersistenceAdapter({',
    "sector: 'blade-runner:zombies'",
    'encodeTriggerVehicle(',
    'triggerFromPresenceRows(peers, now)',
    'mergeTrigger(z.trigger, incoming, now)',
    'updateBackpack((rec) => addItem(rec, got.backpackItem))',
    'umbrellaButtonCityAt(interiorRef.current.buildingId, player)',
    'pressUmbrellaButton(buttonCity)',
    'hasEscapedUmbrella(site, player',
    'recordPlayerDeaths(z.session, String(peer.id), decoded.deaths, now)',
    'addBuildingToSession(z.session, cityKey, now, { requireEscape: true })',
    "if (key === 'e') { if (combatRef.current.on) combat.fireOnce(); else fireZombies(); }",
    'get zombies()',
    'get zombieSites()',
    'setTimeout(() => setInfoHidden(true), 7000)',
    "'Show world info'", // INFO orb aria label (Dec 15: plain circle orb, no invisible zone)
    '<ZombiesHud',
    'zombiesRef={zombiesRef}',
  ]) assert.ok(page.includes(needle), `page missing: ${needle}`);

  const world3d = read('app/blade-runner/world3d.js');
  for (const needle of [
    'suppressedBuildingIds',
    '<ZombiesScene zombiesRef={zombiesRef}',
    'zState.speedMultiplier',
    'umbrella.map((s) => ({ id: s.id',
  ]) assert.ok(world3d.includes(needle), `world3d missing: ${needle}`);

  const scene = read('components/blade-runner/ZombiesScene.jsx');
  for (const id of [
    'brz-building-tower-facade', 'brz-building-tower-crown', 'brz-building-window-band',
    'brz-building-podium-facade', 'brz-building-portal-surround', 'brz-building-umbrella-mark',
    'brz-building-signage-band', 'brz-building-lobby-walls', 'brz-building-lobby-floor',
    'brz-building-lab-walls', 'brz-building-lab-floor', 'brz-building-spawn-door',
    'brz-building-spawn-dark', 'brz-building-rooftop', 'brz-building-barricade-props',
  ]) assert.ok(scene.includes(id), `scene missing surface ${id}`);
  // Magenta never; white only as the tint multiplier once real art
  // is loaded (placeholder path keeps the registry fallback tint —
  // fallback legality itself is pinned in the logic test).
  assert.ok(!scene.includes('#ff00ff'), 'never magenta');
  assert.ok(scene.includes("color={art ? '#ffffff' : fallback.color}"), 'white only with art');
  for (const needle of [
    'loadWrapTexture', 'brz-zombie-emergence', 'brz-horn-drop-ring', 'brz-zombie-soul-wisp',
  ]) assert.ok(scene.includes(needle), `scene missing art wiring: ${needle}`);

  const hud = read('components/blade-runner/ZombiesHud.jsx');
  for (const needle of [
    'FIRE', 'MODE OVER', 'ESCAPE THE BUILDING', 'OrbButton', 'WAVE', 'PTS', 'DEATHS',
    'brz-ui-wave-banner', 'brz-ui-fast-wave-banner', 'brz-ui-points-counter',
    'brz-ui-results-panel', 'BRZ_HORN_ICONS', 'BRZ_ORB_FACES',
  ]) {
    assert.ok(hud.includes(needle), `hud missing: ${needle}`);
  }
  // No duplicate HP/shield/stamina bars — root VitalsHud owns them.
  assert.ok(!hud.includes('<Bar'), 'zombies HUD must not render pool bars');
  assert.ok(!hud.includes('hud.health'), 'zombies HUD must not read local health');
});
