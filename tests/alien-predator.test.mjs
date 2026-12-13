// tests/alien-predator.test.mjs — Alien / Predator / Crossover worlds.
// Stage 1 (Alien): tracker honesty, lifecycle, objectives, acid,
// pose-driver extensions, wrap registry, registration. Later stages
// append Predator honour + crossover incursion proofs here.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ALIEN_POSES, PREDATOR_POSES, parseIncursion, parsePortalState,
  poseForState, serializeIncursion, trackerReading,
} from '../lib/alien-predator/shared.js';
import {
  ALIEN_NUMBERS, alienFire, alienFlare, alienInteract, alienSealVent,
  alienSnapshot, createAlienRun, tickAlien,
} from '../lib/alien-predator/alien-logic.js';
import {
  ALIEN_PREDATOR_WRAPS, alienPredatorWrapFor, alienPredatorWrapKeysByGroup,
} from '../lib/alien-predator/wraps.js';
import {
  CREATURE_TABLES, MIXAMO_BONE_MAP, createPoseDriver,
} from '../lib/kombat/pose-driver.js';
import { GOD_MENUS, godMenuFor } from '../lib/god-menus.js';
import { SEO_DESCRIPTIONS } from '../lib/seo-descriptions.js';
import { SEO_IMAGES } from '../lib/seo-images.js';

const read = (p) => readFileSync(p, 'utf8');

test('tracker gives range/bearing only — never height or identity', () => {
  const player = { x: 0, z: 0, yaw: 0 };
  const reading = trackerReading(player, [
    { id: 'drone-1', x: 0, z: 20, y: 5.6, moving: true },
    { id: 'machinery', x: 30, z: 0, moving: false },
    { id: 'far', x: 0, z: 90, moving: true },
  ], 45);
  assert.equal(reading.contacts.length, 2, 'out-of-range contact excluded');
  assert.equal(reading.nearestRange, 20);
  for (const c of reading.contacts) {
    assert.deepEqual(Object.keys(c).sort(), ['bearing', 'moving', 'range', 'strength']);
  }
  assert.ok(reading.beepInterval > 0.2 && reading.beepInterval < 2);
  const close = trackerReading(player, [{ id: 'x', x: 0, z: 4, moving: true }], 45);
  assert.ok(close.beepInterval < reading.beepInterval, 'beeps accelerate as it closes');
});

test('incursion state preservation round-trips species health/honour/infestation/aggro', () => {
  const payload = serializeIncursion(
    { species: 'predator', health: 137, maxHealth: 220, honour: 64, infestation: 0.2, aggro: 0.9, state: 'duel' },
    'predator', 'alien-predator',
  );
  const back = parseIncursion(JSON.stringify(payload));
  assert.equal(back.species, 'predator');
  assert.equal(back.health, 137);
  assert.equal(back.honour, 64);
  assert.equal(back.infestation, 0.2);
  assert.equal(back.aggro, 0.9);
  assert.equal(parseIncursion('not json'), null);
  assert.equal(parseIncursion('{"species":"human"}'), null);
  const portal = parsePortalState('{"alien":"sealed","crossings":3}');
  assert.equal(portal.alien, 'sealed');
  assert.equal(portal.crossings, 3);
  assert.equal(parsePortalState('junk').alien, 'open');
});

test('wrap registry: 72 surfaces, grouped, never white/magenta fallback', () => {
  const keys = Object.keys(ALIEN_PREDATOR_WRAPS);
  assert.equal(keys.length, 72);
  assert.equal(alienPredatorWrapKeysByGroup('Alien World').length, 20);
  assert.equal(alienPredatorWrapKeysByGroup('Predator World').length, 20);
  assert.equal(alienPredatorWrapKeysByGroup('Crossover').length, 14);
  assert.equal(alienPredatorWrapKeysByGroup('Menus, Orbs and UI').length, 18);
  for (const entry of Object.values(ALIEN_PREDATOR_WRAPS)) {
    assert.ok(entry.path.startsWith('/textures/alien-predator/'));
    assert.notEqual(entry.fallback.toLowerCase(), '#ffffff');
    assert.notEqual(entry.fallback.toLowerCase(), '#ff00ff');
  }
  assert.equal(alienPredatorWrapFor('nope').fallback, '#31424a');
});

test('alien shift: work objectives advance in order', () => {
  const g = createAlienRun({ contract: 'stalker' });
  assert.equal(g.phase, 'briefing');
  alienInteract(g);
  assert.equal(g.phase, 'work');
  g.player.x = -14; g.player.z = -6;
  alienInteract(g);
  assert.equal(g.power, true);
  assert.equal(g.objectiveIndex, 1);
  g.player.x = 14; g.player.z = -6;
  alienInteract(g);
  assert.equal(g.tracker, true);
  assert.equal(g.phase, 'hunt');
  assert.ok(g.drones.every((d) => d.state !== 'dormant'));
  // Seal two vents -> queen objective (stalker contract).
  for (const vent of g.vents.slice(0, 2)) {
    g.player.x = vent.x; g.player.z = vent.z;
    alienSealVent(g);
  }
  assert.equal(g.sealedVents, 2);
  assert.equal(g.objectiveIndex, 3);
  // Egg-sac -> countdown -> escape.
  g.player.x = g.queen.x; g.player.z = g.queen.z + 5;
  alienInteract(g);
  assert.equal(g.queen.eggSac, false);
  assert.equal(g.phase, 'countdown');
  assert.ok(g.countdown > 0);
  g.player.x = 0; g.player.z = 38;
  alienInteract(g);
  assert.ok(g.outcome.startsWith('escape'));
});

test('alien fire: acid punishes close kills, flare repels and burns eggs', () => {
  const g = createAlienRun({ contract: 'siege' });
  alienInteract(g);
  const drone = g.drones[0];
  drone.state = 'hunt';
  drone.surface = 'floor';
  drone.x = g.player.x + Math.sin(g.player.yaw) * 2;
  drone.z = g.player.z + Math.cos(g.player.yaw) * 2;
  const hpBefore = g.player.health;
  alienFire(g);
  assert.ok(drone.health < drone.maxHealth);
  assert.ok(g.player.health < hpBefore, 'close-range acid hurts the shooter');
  assert.ok(g.hazards.length >= 1);
  g.player.x = g.eggs[0].x; g.player.z = g.eggs[0].z + 4;
  alienFlare(g);
  assert.equal(g.eggs[0].state, 'burned');
});

test('alien lifecycle: egg opens for a still warm body, parasite leaps', () => {
  const g = createAlienRun({ contract: 'rescue' });
  alienInteract(g);
  g.phase = 'hunt';
  g.player.x = g.eggs[0].x; g.player.z = g.eggs[0].z + 2;
  tickAlien(g, 0.05, {});
  assert.equal(g.eggs[0].state, 'opening');
  for (let i = 0; i < 40; i += 1) tickAlien(g, 0.05, {});
  assert.equal(g.eggs[0].state, 'spent');
  assert.ok(g.parasites.length >= 1);
});

test('alien rescue: cocooned crew cut free, snapshot honest', () => {
  const g = createAlienRun({ contract: 'rescue' });
  alienInteract(g);
  g.objectiveIndex = 2;
  for (const c of g.cocooned) {
    g.player.x = c.x; g.player.z = c.z + 1;
    alienInteract(g);
  }
  assert.equal(g.rescued, 2);
  assert.equal(g.objectiveIndex, 3);
  const snap = alienSnapshot(g);
  assert.equal(snap.rescued, 2);
  assert.ok(snap.objective.length > 0);
  assert.ok(ALIEN_NUMBERS.sessionMinutes.stalker >= 5);
});

test('pose driver: every alien + predator pose moves bones, no NaN', () => {
  // Creature rig (q011 table).
  const table = CREATURE_TABLES['q011-xenomorph'];
  assert.ok(table, 'xenomorph creature table exists');
  const creatureBones = new Map();
  for (const chain of Object.values(table)) {
    if (chain && Array.isArray(chain.bones)) {
      for (const name of chain.bones) {
        creatureBones.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 } });
      }
    }
  }
  const creature = createPoseDriver({
    kind: 'creature', bones: creatureBones, table, size: { x: 1, y: 2.35, z: 1 },
  });
  for (const pose of ALIEN_POSES) {
    creature.apply(pose, 0.05, 1.25, { actionT: 0.2 });
    let moved = 0;
    for (const bone of creatureBones.values()) {
      for (const axis of ['x', 'y', 'z']) {
        assert.ok(Number.isFinite(bone.rotation[axis]), `${pose} finite`);
        if (Math.abs(bone.rotation[axis]) > 0.001) moved += 1;
      }
    }
    assert.ok(moved > 0, `${pose} moves the rig`);
  }
  // Humanoid rig (Mixamo dialect stands in for q012's measured map).
  const humanBones = new Map();
  for (const name of Object.values(MIXAMO_BONE_MAP)) {
    humanBones.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 } });
  }
  const human = createPoseDriver({
    kind: 'humanoid', bones: humanBones, weaponSide: 'R', size: { x: 0.8, y: 2.45, z: 0.5 },
  });
  for (const pose of PREDATOR_POSES) {
    human.apply(pose, 0.05, 1.25, { actionT: 0.2 });
    let moved = 0;
    for (const bone of humanBones.values()) {
      for (const axis of ['x', 'y', 'z']) {
        assert.ok(Number.isFinite(bone.rotation[axis]), `${pose} finite`);
        if (Math.abs(bone.rotation[axis]) > 0.001) moved += 1;
      }
    }
    assert.ok(moved > 0, `${pose} moves the rig`);
  }
  assert.equal(poseForState('alien', 'hunt', true), 'alien-skitter');
  assert.equal(poseForState('predator', 'warn', false), 'predator-cannon-aim');
});

test('alien registration: DIONYSUS seat, locales, SEO, menu art, persistence', () => {
  assert.equal(godMenuFor('alien') && godMenuFor('alien').god, 'DIONYSUS');
  const dionysus = GOD_MENUS.find((m) => m.god === 'DIONYSUS');
  assert.ok(dionysus.satellites.includes('alien'));
  const sats = read('lib/i18n/satellites.ts');
  assert.match(sats, /key: "alien", route: "\/alien", pos: "DIONYSUS", section: "GAMES"/);
  for (const loc of ['en', 'de', 'el', 'es', 'fr', 'it', 'pt']) {
    const data = JSON.parse(read(`lib/i18n/locales/${loc}.json`));
    assert.ok(data['sat.alien.title'], `${loc} title`);
    assert.ok(data['sat.alien.subtitle'], `${loc} subtitle`);
  }
  assert.ok(SEO_DESCRIPTIONS.alien.length >= 10);
  assert.equal(SEO_IMAGES.alien, '/images/menu/programs/alien.webp');
  assert.ok(existsSync('public/images/menu/programs/alien.webp'));
  const art = readFileSync('public/images/menu/programs/alien.webp');
  assert.equal(art.subarray(0, 4).toString(), 'RIFF');
  assert.equal(art.subarray(8, 12).toString(), 'WEBP');
  const page = read('app/alien/page.jsx');
  assert.match(page, /worldKey="alien"/);
  const shell = read('components/alien-predator/GameShell.jsx');
  assert.match(shell, /useWorldPersistence/);
  assert.match(shell, /fn="fullscreen"/);
  assert.match(shell, /7000/);
  const layout = read('app/alien/layout.jsx');
  assert.match(layout, /routeMetadata\('alien'\)/);
  // Portal video shipped Dec 12, 2026 (22-video round): key + file.
  const videos = read('lib/portal-videos.js');
  assert.ok(videos.includes("'alien'"), 'alien portal-video key present');
});

test('every surface ID used in scenes exists in the wrap registry', () => {
  for (const file of [
    'components/alien-predator/AlienScene.jsx',
    'components/alien-predator/PredatorScene.jsx',
    'components/alien-predator/CrossoverScene.jsx',
    'components/alien-predator/shared-scene.jsx',
  ]) {
    const src = read(file);
    const used = [...src.matchAll(/ap-[a-z][a-z-]*/g)].map((m) => m[0]);
    for (const id of used) {
      assert.ok(ALIEN_PREDATOR_WRAPS[id], `${file} uses unregistered surface ${id}`);
    }
  }
});

// --- Stage 2 logic: Predator honour law + Hunt flow -----------------
import {
  createPredatorRun, honourDelta, predatorBlade, predatorCannon,
  predatorInteract, predatorScan, predatorSnapshot, tickPredator,
} from '../lib/alien-predator/predator-logic.js';

test('honour law: worthy/fair/mercy up, unarmed/fleeing/cloak-abuse down', () => {
  assert.ok(honourDelta('worthy-kill', { armed: true }) > 0);
  assert.ok(honourDelta('fair-warning') > 0);
  assert.ok(honourDelta('mercy') > 0);
  assert.ok(honourDelta('mark-worthy') > 0);
  assert.ok(honourDelta('unarmed-kill') < 0);
  assert.ok(honourDelta('fleeing-kill') < 0);
  assert.ok(honourDelta('helpless-kill') < 0);
  assert.ok(honourDelta('cloak-pointblank') < 0);
  assert.ok(honourDelta('break-truce') < 0);
  assert.ok(honourDelta('trophy', { armed: false }) < 0);
  assert.ok(honourDelta('alien-trophy') > honourDelta('worthy-kill', { armed: true }));
});

test('predator hunt: study marks, cannon warns before firing, judgement', () => {
  const g = createPredatorRun({ ground: 'jungle' });
  predatorInteract(g);
  assert.equal(g.phase, 'study');
  // Face the prey line and scan.
  g.player.x = 0; g.player.z = 20; g.player.yaw = Math.PI;
  predatorScan(g);
  assert.equal(g.thermal, true);
  assert.ok(g.prey.some((p) => p.marked), 'thermal marks prey');
  assert.ok(!g.prey.find((p) => p.mud).marked, 'mud hides heat');
  // Cannon: warning first, damage only after the timer.
  const target = g.prey.find((p) => p.armed && p.health > 0);
  g.player.x = target.x; g.player.z = target.z + 10; g.player.yaw = Math.PI;
  const hp = target.health;
  predatorCannon(g);
  assert.ok(g.warning, 'three-dot warning starts');
  assert.equal(target.health, hp, 'no damage during warning');
  for (let i = 0; i < 40; i += 1) tickPredator(g, 0.05, {});
  assert.ok(target.health < hp, 'cannon fires after warning');
  // Blade a wounded armed prey, take trophy, mercy another, judge.
  const second = g.prey.find((p) => p.armed && p.health > 0 && p.id !== target.id);
  second.health = 20;
  g.player.x = second.x; g.player.z = second.z + 1;
  predatorInteract(g); // mercy on wounded
  assert.equal(g.mercies, 1);
  const third = g.prey.find((p) => p.armed && p.health > 0 && p.state !== 'spared');
  third.health = 10;
  g.player.x = third.x; g.player.z = third.z + 1;
  g.cloak = false;
  predatorBlade(g);
  assert.equal(third.health, 0);
  predatorInteract(g); // trophy
  assert.equal(g.trophies, 1);
  assert.equal(g.objectiveIndex, 2);
  g.player.x = 0; g.player.z = 36;
  predatorInteract(g);
  assert.ok(['elder-approved', 'hunt-complete', 'shamed'].includes(g.outcome));
  const snap = predatorSnapshot(g);
  assert.ok(snap.honour >= 0 && snap.honour <= 100);
});

test('predator incursion: alien crosses with state preserved', () => {
  const payload = parseIncursion(JSON.stringify(serializeIncursion(
    { species: 'alien', health: 88, maxHealth: 120, honour: 0, infestation: 0.7, aggro: 0.9, state: 'hunt' },
    'alien', 'predator',
  )));
  const g = createPredatorRun({ ground: 'city', incursion: payload });
  assert.ok(g.incursion);
  assert.equal(g.incursion.health, 88);
  assert.equal(g.incursion.infestation, 0.7);
});

test('predator registration: DIONYSUS seat, locales, SEO, menu art', () => {
  assert.equal(godMenuFor('predator') && godMenuFor('predator').god, 'DIONYSUS');
  const sats = read('lib/i18n/satellites.ts');
  assert.match(sats, /key: "predator", route: "\/predator", pos: "DIONYSUS", section: "GAMES"/);
  for (const loc of ['en', 'de', 'el', 'es', 'fr', 'it', 'pt']) {
    const data = JSON.parse(read(`lib/i18n/locales/${loc}.json`));
    assert.ok(data['sat.predator.title'], `${loc} title`);
    assert.ok(data['sat.predator.subtitle'], `${loc} subtitle`);
  }
  assert.ok(SEO_DESCRIPTIONS.predator.length >= 10);
  assert.equal(SEO_IMAGES.predator, '/images/menu/programs/predator.webp');
  assert.ok(existsSync('public/images/menu/programs/predator.webp'));
  assert.match(read('app/predator/page.jsx'), /worldKey="predator"/);
  assert.match(read('app/predator/layout.jsx'), /routeMetadata\('predator'\)/);
  assert.ok(read('lib/portal-videos.js').includes("'predator'"), 'predator portal-video key present (Dec 12)');
});

// --- Stage 3 logic: crossover rite ----------------------------------
import {
  createCrossoverRun, crossoverFire, crossoverInteract, crossoverQueen,
  crossoverSnapshot, tickCrossover,
} from '../lib/alien-predator/crossover-logic.js';

test('crossover rite: descend, conveyor, rescue, queen chain, escape', () => {
  const g = createCrossoverRun({});
  crossoverInteract(g);
  assert.equal(g.phase, 'descend');
  g.player.z = 10;
  tickCrossover(g, 0.05, {});
  assert.equal(g.phase, 'rite');
  assert.equal(g.conveyorOn, true);
  // Rescue two hosts.
  for (const host of g.hosts.slice(0, 2)) {
    g.player.x = host.x; g.player.z = host.z + 1;
    crossoverInteract(g);
  }
  assert.equal(g.rescued, 2);
  assert.equal(g.objectiveIndex, 2);
  // Chain the queen (stop production), then escape south.
  g.player.x = 0; g.player.z = -44;
  crossoverQueen(g);
  assert.equal(g.queenDecision, 'chained');
  assert.equal(g.conveyorOn, false);
  assert.equal(g.objectiveIndex, 3);
  g.player.z = 40;
  crossoverInteract(g);
  assert.ok(g.outcome.startsWith('escape'));
});

test('crossover alliance: returning the hunter weapon earns the mark', () => {
  const g = createCrossoverRun({});
  crossoverInteract(g);
  g.player.z = 10;
  tickCrossover(g, 0.05, {});
  g.player.x = g.droppedWeapon.x; g.player.z = g.droppedWeapon.z;
  crossoverInteract(g);
  assert.equal(g.player.carryingWeapon, true);
  const hunter = g.hunters[0];
  g.player.x = hunter.x; g.player.z = hunter.z + 1;
  crossoverInteract(g);
  assert.equal(g.alliance, true);
  assert.equal(g.honourMark, true);
  const snap = crossoverSnapshot(g);
  assert.equal(snap.alliance, true);
  assert.ok(snap.shiftIn > 0);
});

test('crossover shifting walls reconfigure on the timer', () => {
  const g = createCrossoverRun({});
  crossoverInteract(g);
  g.player.z = 10;
  tickCrossover(g, 0.05, {});
  const before = g.wallConfig;
  g.shiftT = 0.01;
  tickCrossover(g, 0.05, {});
  assert.notEqual(g.wallConfig, before);
  assert.ok(g.log.some((l) => l.includes('Walls slide')));
});

test('crossover fire: drone kill in hunter sight earns alliance', () => {
  const g = createCrossoverRun({});
  crossoverInteract(g);
  g.player.z = 10;
  tickCrossover(g, 0.05, {});
  const drone = g.drones[0];
  drone.health = 10;
  g.player.x = drone.x; g.player.z = drone.z + 6; g.player.yaw = Math.PI;
  g.hunters[0].x = g.player.x + 5; g.hunters[0].z = g.player.z;
  crossoverFire(g);
  assert.equal(drone.health, 0);
  assert.equal(g.alliance, true);
});

// --- Registration: predator + crossover seats (append per stage) ----
test('crossover registration: DIONYSUS seat, locales, SEO, portals live', () => {
  assert.equal(godMenuFor('alien-predator') && godMenuFor('alien-predator').god, 'DIONYSUS');
  const sats = read('lib/i18n/satellites.ts');
  assert.match(sats, /key: "alien-predator", route: "\/alien-predator", pos: "DIONYSUS", section: "GAMES"/);
  for (const loc of ['en', 'de', 'el', 'es', 'fr', 'it', 'pt']) {
    const data = JSON.parse(read(`lib/i18n/locales/${loc}.json`));
    assert.ok(data['sat.alien-predator.title'], `${loc} title`);
    assert.ok(data['sat.alien-predator.subtitle'], `${loc} subtitle`);
  }
  assert.ok(SEO_DESCRIPTIONS['alien-predator'].length >= 10);
  assert.equal(SEO_IMAGES['alien-predator'], '/images/menu/programs/alien-predator.webp');
  assert.ok(existsSync('public/images/menu/programs/alien-predator.webp'));
  assert.match(read('app/alien-predator/page.jsx'), /worldKey="alien-predator"/);
  // Home-world portals activated in stage 3.
  assert.match(read('app/alien/page.jsx'), /enabled: true/);
  assert.match(read('app/predator/page.jsx'), /enabled: true/);
  assert.ok(read('lib/portal-videos.js').includes("'alien-predator'"), 'crossover portal-video key present (Dec 12)');
});

// --- Graphics registration (Dec 12 return) --------------------------
import { createHash } from 'node:crypto';

test('graphics: all 72 delivered files placed at registry paths', () => {
  for (const [id, entry] of Object.entries(ALIEN_PREDATOR_WRAPS)) {
    const rel = `public${entry.path}`;
    assert.ok(existsSync(rel), `${id} missing at ${rel}`);
    const data = readFileSync(rel);
    assert.ok(data.length > 1000, `${id} suspiciously small`);
    assert.ok(data.length < 1024 * 1024, `${id} over Contents API limit`);
  }
});

test('graphics: menu rows + orb slices + krampus art wired', () => {
  const md5 = (p) => createHash('md5').update(readFileSync(p)).digest('hex');
  assert.equal(
    md5('public/images/menu/programs/alien.webp'),
    md5('public/textures/alien-predator/ap-ui-alien-menu-row.webp'),
  );
  assert.equal(
    md5('public/images/menu/programs/predator.webp'),
    md5('public/textures/alien-predator/ap-ui-predator-menu-row.webp'),
  );
  assert.equal(
    md5('public/images/menu/programs/alien-predator.webp'),
    md5('public/textures/alien-predator/ap-ui-crossover-menu-row.webp'),
  );
  for (const face of [
    'orb-alien-tracker', 'orb-alien-flare', 'orb-alien-weld', 'orb-alien-base',
    'orb-predator-cloak', 'orb-predator-thermal', 'orb-predator-cannon', 'orb-predator-base',
    'orb-crossover-portal', 'orb-crossover-trophy', 'orb-crossover-mark', 'orb-crossover-base',
  ]) {
    assert.ok(existsSync(`public/textures/alien-predator/${face}.webp`), face);
  }
  // Krampus returned art replaced both placeholders (verified MD5s).
  assert.equal(md5('public/images/menu/programs/krampus.webp'), 'f87ec4715820b70a6f5ba6ff36ee2b5e');
  assert.equal(md5('public/images/krampus/krampus-info-block.webp'), '503989b27a42bef92a67c42573147896');
  // Orb art actually referenced by the pages.
  assert.match(read('app/alien/page.jsx'), /orb-alien-flare/);
  assert.match(read('app/predator/page.jsx'), /orb-predator-cannon/);
  assert.match(read('app/alien-predator/page.jsx'), /orb-crossover-trophy/);
});
