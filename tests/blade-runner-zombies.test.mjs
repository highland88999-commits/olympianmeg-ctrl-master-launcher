// tests/blade-runner-zombies.test.mjs — Blade Runner ZOMBIES pure logic.
// Umbrella site per city, slow waves + every-10th fast, points/kill,
// horn drops into the backpack shape, session reducer, multiplayer
// trigger riding the presence vehicle string, wrap registry legality.
// Run: node --test tests/blade-runner-zombies.test.mjs (from repo root)
import { test } from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { CITIES, PLAZA_RADIUS, STATIONS, makeCityBuildings, megastructureCollisionBoxes } from '../lib/blade-runner/world.js';
import { addItem, countItem, emptyBackpackRecord } from '../lib/backpack/backpack.js';
import { vitalsNow, __resetVitalsMemory } from '../lib/vitals/bridge.js';
import {
  DERIVED_NUMBERS,
  addBuildingToSession,
  escapeBuilding,
  recordPlayerDeaths,
  rosterDeathState,
  HORNS,
  ZOMBIE_TYPES,
  advanceWaveIfCleared,
  buildingWaveState,
  collectDrop,
  createSession,
  damagePlayer,
  damageZombie,
  decodeTriggerVehicle,
  encodeTriggerVehicle,
  hornBackpackItem,
  hornCountsFromBackpackItems,
  hornDropForKill,
  isFastRound,
  makeTrigger,
  mergeTrigger,
  mergeTriggers,
  nextWave,
  playerHitDamage,
  playerStats,
  pointsForKill,
  rollHornDrop,
  sanitizeTrigger,
  sharedSpawnSeed,
  spawnDue,
  spawnPointFor,
  stepSession,
  triggerFromPresenceRows,
  umbrellaSiteForCity,
  umbrellaSites,
  waveComposition,
  zombieStats,
} from '../lib/blade-runner/zombies.js';
import {
  BRZ_HORN_ICONS,
  BRZ_MENU_ROW_PATH,
  BRZ_ORB_FACES,
  BRZ_SURFACE_IDS,
  BRZ_WRAPS,
  allFallbacksLegal,
  isBannedFallbackColor,
  wrapForSurface,
  wrapsByGroup,
} from '../lib/blade-runner/zombies-wraps.js';

// --- Umbrella sites: one per city, clear of plaza/mega/station -------------

test('three Umbrella sites, one per city, deterministic', () => {
  const sites = umbrellaSites();
  assert.equal(sites.length, 3);
  assert.deepEqual(sites.map((s) => s.city), ['teal-city', 'gold-city', 'orange-city']);
  assert.deepEqual(umbrellaSites(), sites);
  for (const site of sites) {
    assert.equal(site.w, DERIVED_NUMBERS.buildingFootprintM);
    assert.equal(site.d, DERIVED_NUMBERS.buildingFootprintM);
    assert.equal(site.h, DERIVED_NUMBERS.buildingHeightM);
    assert.equal(umbrellaSiteForCity(site.city).x, site.x);
    assert.equal(umbrellaSiteForCity(CITIES.find((c) => c.key === site.city)).z, site.z);
  }
  assert.equal(umbrellaSiteForCity('nowhere-city'), null);
});

test('sites avoid plaza, megastructures and the east station; portal faces centre', () => {
  for (const city of CITIES) {
    const site = umbrellaSiteForCity(city);
    const centreDist = Math.hypot(site.x - city.cx, site.z - city.cz);
    assert.ok(centreDist - site.w / 2 > PLAZA_RADIUS, `${city.key} clear of plaza`);
    assert.ok(centreDist + site.w / 2 < city.radius, `${city.key} inside city`);
    const station = STATIONS.find((s) => s.city === city.key);
    assert.ok(Math.hypot(site.x - station.x, site.z - station.z) >= DERIVED_NUMBERS.siteStationClearanceM);
    for (const box of megastructureCollisionBoxes()) {
      const ox = Math.min(site.x + site.w / 2, box.x + box.w / 2) - Math.max(site.x - site.w / 2, box.x - box.w / 2);
      const oz = Math.min(site.z + site.d / 2, box.z + box.d / 2) - Math.max(site.z - site.d / 2, box.z - box.d / 2);
      assert.ok(!(ox > 0 && oz > 0), `${city.key} overlaps a megastructure box`);
    }
    // Portal is on the centre-facing edge: closer to centre than the site,
    // and facingYaw's forward vector points at the centre.
    assert.ok(Math.hypot(site.portal.x - city.cx, site.portal.z - city.cz) < centreDist);
    const fx = -Math.sin(site.facingYaw);
    const fz = -Math.cos(site.facingYaw);
    const toCentre = Math.hypot(city.cx - site.x, city.cz - site.z);
    assert.ok(Math.abs(fx - (city.cx - site.x) / toCentre) < 0.02);
    assert.ok(Math.abs(fz - (city.cz - site.z) / toCentre) < 0.02);
    // Suppressed ids are real seeded buildings and few (site mostly clear).
    const ids = new Set(makeCityBuildings(city).map((b) => b.id));
    assert.ok(site.suppressedBuildingIds.length <= 4, `${city.key} suppresses ${site.suppressedBuildingIds.length}`);
    for (const id of site.suppressedBuildingIds) assert.ok(ids.has(id));
  }
});

// --- waves -------------------------------------------------------------------

test('slow waves scale; every 10th wave is fast', () => {
  assert.equal(isFastRound(10), true);
  assert.equal(isFastRound(20), true);
  assert.equal(isFastRound(9), false);
  assert.equal(isFastRound(0), false);
  const w1 = waveComposition(1);
  const w5 = waveComposition(5);
  const w9 = waveComposition(9);
  assert.ok(w1.total < w5.total && w5.total < w9.total);
  assert.equal(w1.fast, false);
  assert.ok(w1.queue.every((t) => !ZOMBIE_TYPES[t].fast));
  assert.equal(w1.counts['slow-heavy'], 0);
  assert.ok(waveComposition(3).counts['slow-heavy'] > 0);
  const w10 = waveComposition(10);
  assert.equal(w10.fast, true);
  assert.ok(w10.queue.every((t) => ZOMBIE_TYPES[t].fast));
  assert.equal(w10.counts['fast-alpha'], 1);
  assert.ok(w10.spawnIntervalMs < w9.spawnIntervalMs);
  assert.equal(waveComposition(20).counts['fast-alpha'], 2);
  // PER BUILDING (Merlin, Dec 22, 2026): totals/caps are per
  // Umbrella building; map-wide sums are x3 cities.
  assert.equal(w1.perBuilding, true);
  assert.equal(w1.buildingCount, 3);
  assert.equal(w1.totalPerBuilding, 9);
  assert.equal(w1.totalAllBuildings, 27);
  assert.equal(w1.maxAlivePerBuilding, 24);
  assert.equal(w1.maxAliveAllBuildings, 72);
  assert.equal(w10.totalPerBuilding, 18);
  assert.equal(w10.totalAllBuildings, 54);
  assert.equal(w10.maxAlivePerBuilding, 32);
  assert.equal(w10.maxAliveAllBuildings, 96);
  assert.equal(waveComposition(29).totalPerBuilding, 90, 'slow cap per building');
  assert.equal(waveComposition(29).totalAllBuildings, 270);
  assert.equal(waveComposition(100).totalPerBuilding, 70, 'fast cap per building');
  assert.equal(waveComposition(100).totalAllBuildings, 210);
  assert.ok(waveComposition(20).total > w10.total);
  // Queue length always matches counts; opener is never heavy/alpha.
  for (const round of [1, 3, 9, 10, 11, 30, 99]) {
    const w = waveComposition(round);
    assert.equal(w.queue.length, w.total);
    assert.equal(Object.values(w.counts).reduce((n, v) => n + v, 0), w.total);
    assert.ok(!['slow-heavy', 'fast-alpha'].includes(w.queue[0]));
  }
  // Health scales with round; fast types outrun slow types.
  assert.ok(zombieStats('slow-civilian', 9).health > zombieStats('slow-civilian', 1).health);
  assert.ok(zombieStats('fast-runner', 10).speedMps > zombieStats('slow-civilian', 10).speedMps * 2);
  assert.ok(zombieStats('fast-alpha', 10).health > zombieStats('slow-heavy', 10).health);
});

// --- points + horns ------------------------------------------------------------

test('points per kill, points horn multiplies', () => {
  assert.equal(pointsForKill('slow-civilian', null), ZOMBIE_TYPES['slow-civilian'].points);
  assert.ok(pointsForKill('fast-alpha', null) > pointsForKill('slow-heavy', null));
  assert.equal(pointsForKill('slow-civilian', { points: 2 }), Math.round(50 * 1.2));
});

test('horn effects stack into player stats — no local pool maxes', () => {
  const base = playerStats(null);
  assert.equal(base.maxHealth, undefined);
  assert.equal(base.maxShield, undefined);
  assert.equal(base.maxStamina, undefined);
  const buffed = playerStats({ damage: 2, shield: 2, health: 1, speed: 3, points: 1, stamina: 2 });
  assert.equal(buffed.maxHealth, undefined, 'health horns heal the universal pool, never raise a local max');
  assert.equal(buffed.damageMultiplier, 1.3);
  assert.ok(buffed.speedMps > base.speedMps);
  assert.equal(playerHitDamage({ damage: 2 }, 20), 26);
  assert.equal(playerHitDamage(null, null), DERIVED_NUMBERS.playerBaseDamage);
  // Speed multiplier is capped no matter how many horns.
  assert.ok(playerStats({ speed: 99 }).speedMultiplier <= DERIVED_NUMBERS.hornSpeedCapMultiplier);
});

test('horn drops: deterministic per kill, alpha always drops', () => {
  const args = { seed: 'BRZ-test', round: 4, killIndex: 7, zombieType: 'slow-heavy' };
  assert.equal(hornDropForKill(args), hornDropForKill(args));
  for (let i = 0; i < 25; i++) {
    const horn = hornDropForKill({ seed: 's', round: 10, killIndex: i, zombieType: 'fast-alpha' });
    assert.ok(Object.hasOwn(HORNS, horn), `alpha drop ${horn}`);
  }
  assert.equal(rollHornDrop(() => 0.999, 'slow-civilian'), null);
  assert.ok(Object.hasOwn(HORNS, rollHornDrop(() => 0, 'slow-civilian')));
});

test('horn backpack items stack in the real backpack record', () => {
  let record = emptyBackpackRecord();
  record = addItem(record, hornBackpackItem('damage'));
  record = addItem(record, hornBackpackItem('damage'));
  record = addItem(record, hornBackpackItem('shield'));
  assert.equal(countItem(record, 'brz-horn-damage'), 2);
  assert.equal(record.items.filter((i) => i.id === 'brz-horn-damage').length, 1, 'one stacked pile');
  assert.deepEqual(hornCountsFromBackpackItems(record.items), {
    damage: 2, shield: 1, health: 0, speed: 0, points: 0, stamina: 0,
  });
  assert.equal(hornBackpackItem('nope'), null);
});

// --- session reducer -----------------------------------------------------------

test('session: spawns from the building, kill scores, wave advances when cleared', () => {
  // All three buttons pressed: per-building numbers x3 (preserved).
  let session = createSession({
    cityKey: 'gold-city', startedAtMs: 1000,
    activeCities: ['teal-city', 'gold-city', 'orange-city'],
  });
  assert.equal(session.mode, 'single');
  assert.equal(session.round, 1);
  assert.equal(session.phase, 'active');
  const site = umbrellaSiteForCity('gold-city');
  const first = spawnDue(session, 1000);
  session = first.session;
  // PER BUILDING: one emerges from EACH city's Umbrella building.
  assert.equal(first.spawned.length, 3);
  assert.deepEqual(first.spawned.map((z) => z.city).sort(),
    ['gold-city', 'orange-city', 'teal-city']);
  for (const z of first.spawned) {
    const home = umbrellaSiteForCity(z.city);
    assert.ok(Math.hypot(z.x - home.x, z.z - home.z) < 30, `${z.city} emerges at its building`);
    assert.equal(z.siteId, home.id);
  }
  assert.equal(session.waveTotalPerBuilding, 9);
  assert.equal(session.waveTotal, 27);
  assert.equal(session.spawnQueue.length, 24, '8 queued per building');
  assert.deepEqual(buildingWaveState(session).map((b) => [b.alive, b.queued]),
    [[1, 8], [1, 8], [1, 8]]);
  // Interval gate: nothing more due at the same instant.
  assert.equal(spawnDue(session, 1000).spawned.length, 0);
  // Deterministic spawn points for the same seed/index.
  assert.deepEqual(spawnPointFor(session, 3), spawnPointFor(session, 3));

  // Kill everything in wave 1, spawning as due; points accumulate.
  let now = 1000;
  let guard = 0;
  while (session.spawnQueue.length || session.zombies.length) {
    now += 2000;
    session = spawnDue(session, now).session;
    for (const zombie of [...session.zombies]) {
      const hit = damageZombie(session, zombie.id, 9999, { playerId: 'player-1', nowMs: now });
      session = hit.session;
      assert.equal(hit.killed, true);
      assert.ok(hit.pointsAwarded > 0);
    }
    assert.ok(++guard < 200);
  }
  assert.equal(session.totalKills, waveComposition(1).totalAllBuildings);
  assert.ok(session.players['player-1'].points > 0);
  assert.equal(session.totalPoints, session.players['player-1'].points);

  const adv = advanceWaveIfCleared(session, now);
  assert.equal(adv.advanced, true);
  assert.equal(adv.session.phase, 'intermission');
  const stepped = stepSession(adv.session, now + DERIVED_NUMBERS.intermissionMs);
  assert.equal(stepped.session.round, 2);
  assert.equal(stepped.session.phase, 'active');
  assert.ok(stepped.spawned.length >= 1);
});

test('session: non-killing hit scores nothing; drop collect applies horn', () => {
  let session = createSession({ cityKey: 'teal-city', startedAtMs: 0 });
  // Jump to a fast wave and kill the alpha for a guaranteed horn.
  session = nextWave(session, 0);
  for (let r = 3; r <= 10; r++) session = nextWave(session, 0);
  assert.equal(session.round, 10);
  assert.equal(session.fastRound, true);
  let now = 0;
  let alphaDrop = null;
  let guard = 0;
  while (!alphaDrop && guard++ < 100) {
    now += 1000;
    session = spawnDue(session, now).session;
    const alpha = session.zombies.find((z) => z.type === 'fast-alpha');
    if (!alpha) continue;
    const chip = damageZombie(session, alpha.id, 1, { playerId: 'player-1', nowMs: now });
    assert.equal(chip.killed, false);
    assert.equal(chip.pointsAwarded, 0);
    session = chip.session;
    const kill = damageZombie(session, alpha.id, 99999, { playerId: 'player-1', nowMs: now });
    session = kill.session;
    alphaDrop = kill.drop;
  }
  assert.ok(alphaDrop, 'alpha dropped a horn');
  const before = { ...session.players['player-1'].hornCounts };
  const got = collectDrop(session, alphaDrop.id, 'player-1');
  assert.equal(got.collected, true);
  assert.equal(got.backpackItem.id, HORNS[alphaDrop.horn].backpackId);
  assert.equal(got.session.players['player-1'].hornCounts[alphaDrop.horn], before[alphaDrop.horn] + 1);
  assert.equal(got.session.drops.length, 0);
});

test('session: local damage rides the universal pool; peer mirror; deaths count to 5 each', () => {
  __resetVitalsMemory(); // fresh universal pool, no shield mined
  let session = createSession({
    cityKey: 'orange-city', startedAtMs: 0, playerIds: ['a', 'b'],
    hornsByPlayer: { a: { shield: 2, health: 1 } },
  });
  assert.equal(session.localPlayerId, 'a');
  assert.equal(session.players.a.health, undefined, 'local player carries no pool fields');
  assert.equal(session.players.a.shield, undefined);
  assert.equal(session.players.b.health, 100, 'peer mirror fields only');
  let hit = damagePlayer(session, 'a', 30, { nowMs: 1 });
  session = hit.session;
  assert.equal(hit.shieldAbsorbed, 0, 'no shield mined, horns grant none');
  assert.equal(hit.healthLost, 30);
  assert.equal(vitalsNow().hp, vitalsNow().maxHp - 30);
  let death = damagePlayer(session, 'a', 9999, { nowMs: 3 });
  session = death.session;
  assert.equal(death.died, true);
  assert.equal(death.deaths, 1);
  assert.equal(session.players.a.downed, false, 'respawned, not game over');
  assert.notEqual(session.phase, 'ended', 'one death does not end the mode');
  death = damagePlayer(session, 'b', 9999, { nowMs: 4 });
  session = death.session;
  assert.equal(death.died, true);
  assert.equal(session.players.b.health, 100, 'peer mirror refills on respawn');
  assert.notEqual(session.phase, 'ended');
  // 4 more deaths each (5 total each) ends the mode.
  for (let i = 0; i < 4; i++) {
    session = damagePlayer(session, 'a', 9999, { nowMs: 10 + i }).session;
    const last = damagePlayer(session, 'b', 9999, { nowMs: 20 + i });
    session = last.session;
    if (i < 3) assert.notEqual(session.phase, 'ended', `not yet at ${i + 2} each`);
    else {
      assert.equal(last.modeEnded, true);
      assert.equal(session.phase, 'ended');
      assert.equal(session.endedReason, 'all-active-users-died-5-times');
    }
  }
  assert.deepEqual(rosterDeathState(session).deaths, { a: 5, b: 5 });
});

// --- multiplayer trigger ---------------------------------------------------------

test('trigger: sanitize, merge earliest-wins, shared seed', () => {
  const now = 1_800_000_000_000;
  const t1 = makeTrigger({ cityKey: 'teal-city', triggeredBy: 'merlin', atMs: now - 5000, nonce: 'a' });
  const t2 = makeTrigger({ cityKey: 'gold-city', triggeredBy: 'other', atMs: now - 1000, nonce: 'b' });
  assert.ok(t1 && t2 && t1.id !== t2.id);
  assert.equal(mergeTrigger(t2, t1, now).id, t1.id, 'earliest wins');
  assert.equal(mergeTriggers([t2, null, t1], now).id, t1.id);
  assert.equal(sharedSpawnSeed(t1), sharedSpawnSeed({ ...t1 }));
  assert.notEqual(sharedSpawnSeed(t1), sharedSpawnSeed(t2));
  // Junk and stale/future records are rejected.
  assert.equal(sanitizeTrigger({ id: 'x', city: 'teal-city', atMs: now }, now), null);
  assert.equal(sanitizeTrigger({ ...t1, city: 'moon' }, now), null);
  assert.equal(sanitizeTrigger({ ...t1, atMs: now - DERIVED_NUMBERS.triggerTtlMs - 1 }, now), null);
  assert.equal(sanitizeTrigger({ ...t1, atMs: now + DERIVED_NUMBERS.triggerFutureSkewMs + 1 }, now), null);
  assert.equal(makeTrigger({ cityKey: 'moon', atMs: now }), null);
});

test('trigger rides the presence vehicle string within budget', () => {
  const now = 1_800_000_000_000;
  const trigger = makeTrigger({ cityKey: 'orange-city', triggeredBy: 'merlin', atMs: now - 2000, nonce: 'z' });
  const vehicle = encodeTriggerVehicle(trigger, 'walker');
  assert.ok(vehicle.length <= DERIVED_NUMBERS.vehicleStringMaxLength, vehicle);
  const decoded = decodeTriggerVehicle(vehicle, now);
  assert.equal(decoded.vehicle, 'walker');
  assert.equal(decoded.trigger.city, 'orange-city');
  assert.equal(decoded.trigger.id, trigger.id);
  assert.ok(Math.abs(decoded.trigger.atMs - trigger.atMs) < 1000, 'second precision');
  // Plain and malformed vehicle strings carry no trigger.
  assert.equal(decodeTriggerVehicle('spinner', now).trigger, null);
  assert.equal(decodeTriggerVehicle('walker|brz1.x.abc.defghij', now).trigger, null);
  assert.equal(decodeTriggerVehicle('walker|junk', now).trigger, null);
  // Presence rows: earliest live trigger among peers wins.
  const later = makeTrigger({ cityKey: 'gold-city', triggeredBy: 'b', atMs: now - 500, nonce: 'q' });
  const winner = triggerFromPresenceRows([
    { vehicle: 'spinner' },
    { vehicle: encodeTriggerVehicle(later, 'orb') },
    { vehicle },
  ], now);
  assert.equal(winner.id, trigger.id);
  // A triggered session is multiplayer with the shared seed.
  const session = createSession({ trigger, playerIds: ['a', 'b'], startedAtMs: now });
  assert.equal(session.mode, 'multi');
  assert.equal(session.city, 'orange-city');
  assert.equal(session.seed, sharedSpawnSeed(trigger));
  const peer = createSession({ trigger: decoded.trigger, playerIds: ['c'], startedAtMs: now });
  assert.equal(peer.seed, session.seed, 'peers derive the same spawn seed');
});

// --- wrap registry ---------------------------------------------------------------

test('wrap registry: every surface id, delivered path, legal fallbacks, art on disk', () => {
  const expected = [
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
  assert.deepEqual([...BRZ_SURFACE_IDS].sort(), [...expected].sort());
  assert.equal(wrapsByGroup('building').length, 15);
  assert.equal(wrapsByGroup('zombie').length, 8);
  assert.equal(wrapsByGroup('horn').length, 8);
  assert.equal(wrapsByGroup('ui').length, 11);
  // Delivered Dec 12, 2026: wraps/sheets/banners .jpg; menu row,
  // backpack icon sheet and orb-face sheets .webp.
  const webpIds = new Set([
    'brz-horn-backpack-icons', 'brz-ui-menu-row',
    'brz-ui-orb-sheet-mode', 'brz-ui-orb-sheet-backpack',
  ]);
  for (const id of expected) {
    const wrap = wrapForSurface(id);
    const ext = webpIds.has(id) ? 'webp' : 'jpg';
    assert.equal(wrap.ext, ext, `${id} ext`);
    assert.equal(wrap.path, `/textures/blade-runner/zombies/${id}.${ext}`);
    assert.equal(wrap.filePath, `public/textures/blade-runner/zombies/${id}.${ext}`);
    assert.ok(
      existsSync(new URL(`../${wrap.filePath}`, import.meta.url)),
      `${id} delivered file on disk`,
    );
    assert.ok(wrap.repeat.x >= 1 && wrap.repeat.y >= 1);
    assert.ok(!isBannedFallbackColor(wrap.fallback.color), `${id} fallback`);
    assert.ok(!isBannedFallbackColor(wrap.fallback.emissive), `${id} emissive`);
  }
  assert.equal(allFallbacksLegal(), true);
  assert.equal(isBannedFallbackColor('#ffffff'), true);
  assert.equal(isBannedFallbackColor('#ff00ff'), true);
  assert.equal(wrapForSurface('brz-nope'), null);
  // Zombie/horn logic surfaces all exist in the registry.
  for (const t of Object.values(ZOMBIE_TYPES)) assert.ok(BRZ_WRAPS[t.surfaceId], t.surfaceId);
  for (const h of Object.values(HORNS)) assert.ok(BRZ_WRAPS[h.surfaceId], h.surfaceId);
  // Sliced orb faces + horn icons exist on disk beside the sheets.
  for (const [name, path] of Object.entries(BRZ_ORB_FACES)) {
    assert.ok(path.endsWith('.webp'), `orb face ${name}`);
    assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), `orb face ${name} on disk`);
  }
  assert.deepEqual(Object.keys(BRZ_HORN_ICONS).sort(), Object.keys(HORNS).sort());
  for (const [horn, path] of Object.entries(BRZ_HORN_ICONS)) {
    assert.ok(existsSync(new URL(`../public${path}`, import.meta.url)), `horn icon ${horn} on disk`);
  }
  assert.ok(
    existsSync(new URL(`../public${BRZ_MENU_ROW_PATH}`, import.meta.url)),
    'menu row art at established menu path',
  );
});

test('alive caps are per building: slow 24x3=72, fast 32x3=96', () => {
  // Round 9 slow: 33 per building queued, cap 24 alive each.
  // (All three buildings pressed — per-building numbers preserved.)
  let session = createSession({
    cityKey: 'teal-city', startedAtMs: 0,
    activeCities: ['teal-city', 'gold-city', 'orange-city'],
  });
  for (let r = 2; r <= 9; r++) session = nextWave(session, 0);
  let now = 0;
  for (let i = 0; i < 40; i++) { now += 2000; session = spawnDue(session, now).session; }
  assert.equal(session.zombies.length, 72);
  for (const b of buildingWaveState(session)) {
    assert.equal(b.alive, 24, `${b.city} slow cap`);
    assert.equal(b.queued, 9, `${b.city} rest wait in its own queue`);
  }
  // Round 10 fast: 18 per building, all alive under the 32 cap;
  // round 100 fast caps at 70 queued / 32 alive per building.
  session = nextWave(session, now);
  assert.equal(session.round, 10);
  session.zombies = [];
  for (let i = 0; i < 25; i++) { now += 1000; session = spawnDue(session, now).session; }
  assert.equal(session.zombies.length, 54, '18 per building all out');
  for (let r = 11; r <= 100; r++) session = nextWave(session, now);
  session.zombies = [];
  for (let i = 0; i < 45; i++) { now += 1000; session = spawnDue(session, now).session; }
  assert.equal(session.zombies.length, 96);
  for (const b of buildingWaveState(session)) {
    assert.equal(b.alive, 32, `${b.city} fast cap`);
    assert.equal(b.queued, 38, `${b.city} 70 total - 32 alive`);
  }
});

// --- button trigger law (top floor press, escape first, 5 deaths each) ---

test('button: only the pressed building pours; escape holds its horde', () => {
  let session = createSession({
    cityKey: 'teal-city', startedAtMs: 1000, escapeCity: 'teal-city',
    playerIds: ['local', 'peer-1'],
  });
  assert.deepEqual(session.activeCities, ['teal-city']);
  assert.equal(session.waveTotalPerBuilding, 9, 'per-building number preserved');
  assert.equal(session.waveTotal, 9, 'one building only');
  assert.deepEqual(session.roster, ['local', 'peer-1'], 'roster frozen at click');
  // Held while the presser escapes.
  assert.equal(spawnDue(session, 1000).spawned.length, 0);
  assert.equal(buildingWaveState(session)[0].escapePending, true);
  const esc = escapeBuilding(session, 'teal-city', 2000);
  assert.equal(esc.escaped, true);
  session = esc.session;
  const first = spawnDue(session, 2000);
  assert.equal(first.spawned.length, 1);
  assert.equal(first.spawned[0].city, 'teal-city');
  // Escaping again is a no-op.
  assert.equal(escapeBuilding(session, 'teal-city', 3000).escaped, false);
});

test('button: pressing another city adds that building at full per-building numbers', () => {
  let session = createSession({ cityKey: 'teal-city', startedAtMs: 0 });
  session = spawnDue(session, 0).session;
  const added = addBuildingToSession(session, 'orange-city', 5000, { requireEscape: true });
  assert.equal(added.added, true);
  session = added.session;
  assert.deepEqual(session.activeCities, ['teal-city', 'orange-city']);
  assert.equal(session.waveTotal, 18, '9 + 9 per building');
  assert.equal(session.maxAliveAllBuildings, 48, '24 + 24 alive caps');
  // Added building held for its presser's escape; teal keeps pouring.
  const due = spawnDue(session, 5000);
  assert.ok(due.spawned.every((z) => z.city === 'teal-city'));
  session = escapeBuilding(due.session, 'orange-city', 6000).session;
  const orange = spawnDue(session, 6000).spawned.filter((z) => z.city === 'orange-city');
  assert.equal(orange.length, 1, 'orange pours after escape');
  // Re-press of a live building adds nothing; ended mode refuses.
  assert.equal(addBuildingToSession(session, 'orange-city', 7000).added, false);
  const ended = { ...session, phase: 'ended' };
  assert.equal(addBuildingToSession(ended, 'gold-city', 7000).added, false);
});

test('mode ends only when EVERY roster user has died 5 times; late joiner not roster', () => {
  let session = createSession({
    cityKey: 'gold-city', startedAtMs: 0, playerIds: ['a', 'b'],
  });
  // a dies 5, b only 4: still running.
  session = recordPlayerDeaths(session, 'a', 5, 100).session;
  let rec = recordPlayerDeaths(session, 'b', 4, 100);
  assert.equal(rec.modeEnded, false);
  session = rec.session;
  assert.notEqual(session.phase, 'ended');
  // A non-roster player's deaths never end it.
  rec = recordPlayerDeaths(session, 'late-joiner', 99, 100);
  assert.equal(rec.recorded, false);
  // b's 5th ends it, pending another press.
  rec = recordPlayerDeaths(session, 'b', 5, 200);
  assert.equal(rec.modeEnded, true);
  assert.equal(rec.session.phase, 'ended');
  // Death counts are monotonic (stale presence rows cannot rewind).
  const rewound = recordPlayerDeaths(session, 'a', 2, 300);
  assert.equal(rewound.session.players.a.deaths, 5);
  // Solo roster: 5 own deaths end it.
  let solo = createSession({ cityKey: 'teal-city', startedAtMs: 0 });
  for (let i = 1; i <= 5; i++) {
    const hit = damagePlayer(solo, 'player-1', 9999, { nowMs: i });
    solo = hit.session;
    assert.equal(hit.deaths, i);
    assert.equal(hit.modeEnded, i === 5);
  }
});

test('trigger vehicle carries building mask + sender deaths; brz1 still decodes', () => {
  const now = 1_800_000_000_000;
  const trigger = makeTrigger({
    cityKey: 'teal-city', cities: ['teal-city', 'orange-city'],
    triggeredBy: 'a', atMs: now - 1000, nonce: 'm',
  });
  const vehicle = encodeTriggerVehicle(trigger, 'walker', 3);
  assert.ok(vehicle.includes('|brz2.5.'), vehicle);
  assert.ok(vehicle.length <= DERIVED_NUMBERS.vehicleStringMaxLength);
  const decoded = decodeTriggerVehicle(vehicle, now).trigger;
  assert.deepEqual(decoded.cities, ['teal-city', 'orange-city']);
  assert.equal(decoded.deaths, 3);
  // Legacy brz1 row.
  const legacy = decodeTriggerVehicle(
    `walker|brz1.g.${Math.floor(now / 1000).toString(36)}.ab12cd34ef`, now).trigger;
  assert.deepEqual(legacy.cities, ['gold-city']);
  assert.equal(legacy.deaths, 0);
  // Merge: earliest press is the mode, buildings union.
  const later = makeTrigger({ cityKey: 'gold-city', triggeredBy: 'b', atMs: now - 100, nonce: 'n' });
  const merged = mergeTrigger(trigger, later, now);
  assert.equal(merged.id, trigger.id);
  assert.deepEqual(merged.cities, ['teal-city', 'gold-city', 'orange-city']);
});
