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
  ALIEN_PREDATOR_WRAPS, BACKPACK_WEAPON_FACES, alienPredatorWrapFor,
  alienPredatorWrapKeysByGroup, backpackWeaponFacePath,
} from '../lib/alien-predator/wraps.js';
import {
  CREATURE_TABLES, MIXAMO_BONE_MAP, createPoseDriver,
} from '../lib/kombat/pose-driver.js';
import { GOD_MENUS, godMenuFor } from '../lib/god-menus.js';
import { SEO_DESCRIPTIONS } from '../lib/seo-descriptions.js';
import { SEO_IMAGES } from '../lib/seo-images.js';
import { __resetVitalsMemory } from '../lib/vitals/bridge.js'; // player health is universal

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

test('wrap registry: 84 surfaces, grouped, never white/magenta fallback', () => {
  const keys = Object.keys(ALIEN_PREDATOR_WRAPS);
  assert.equal(keys.length, 84);
  assert.equal(alienPredatorWrapKeysByGroup('Alien World').length, 20);
  assert.equal(alienPredatorWrapKeysByGroup('Predator World').length, 20);
  assert.equal(alienPredatorWrapKeysByGroup('Crossover').length, 14);
  assert.equal(alienPredatorWrapKeysByGroup('Menus, Orbs and UI').length, 18);
  assert.equal(alienPredatorWrapKeysByGroup('Backpack Weapons').length, 8);
  assert.equal(alienPredatorWrapKeysByGroup('Portal Glow').length, 4);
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
    const used = [...src.matchAll(/ap-[a-z0-9][a-z0-9-]*/g)].map((m) => m[0]);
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

test('graphics: all 84 delivered files placed at registry paths', () => {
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

// --- Round 2 (Dec 15): three-way hunt, backpack, portals, INFO -----
import {
  HUNT_NUMBERS, backpackWeaponProfile, canSense, chooseTarget,
  cloakOpacity, infoVisible, motionFor, nextInfoState, portalGlow,
} from '../lib/alien-predator/hunt.js';

test('round2 triangle: aliens hunt predators, predators hunt aliens, both hunt you', () => {
  const drone = { id: 'drone-1', species: 'alien', x: 0, z: 0, health: 120, maxHealth: 120 };
  const hunter = { id: 'hunter-1', species: 'predator', x: 6, z: 0, health: 220, maxHealth: 220, cloak: 0.08 };
  const human = { id: 'player', species: 'human', x: 3, z: 0, health: 100, maxHealth: 100, armed: true };
  // Cloak does not fool the xeno: it still chooses the hunter.
  assert.equal(canSense(drone, hunter), true);
  assert.equal(chooseTarget(drone, [human, hunter]).target.id, 'hunter-1');
  // Predator: alien is ultimate prey over armed human.
  assert.equal(chooseTarget(hunter, [human, drone]).target.id, 'drone-1');
  // Both hunt you when you are the only prey.
  assert.equal(chooseTarget(drone, [human]).target.id, 'player');
  assert.equal(chooseTarget(hunter, [human]).target.id, 'player');
  // Honour: unarmed human is walked past.
  const unarmed = { ...human, armed: false, worthy: false };
  assert.equal(chooseTarget(hunter, [unarmed]), null);
  // Same species never targeted.
  assert.equal(chooseTarget(drone, [{ ...drone, id: 'drone-2', x: 1 }]), null);
});

test('round2 aggro switching: hysteresis holds, hurt-me-last breaks through', () => {
  const hunter = { id: 'hunter-1', species: 'predator', x: 0, z: 0, health: 220, maxHealth: 220 };
  const near = { id: 'drone-near', species: 'alien', x: 4, z: 0, health: 120, maxHealth: 120 };
  const far = { id: 'drone-far', species: 'alien', x: 9, z: 0, health: 120, maxHealth: 120 };
  // Current target keeps the hunt against a marginally nearer body.
  const held = chooseTarget(hunter, [near, far], { currentTargetId: 'drone-far' });
  assert.equal(held.target.id, 'drone-far');
  // Who hurt me last steals aggro immediately.
  hunter.lastHurtBy = 'drone-near';
  const switched = chooseTarget(hunter, [near, far], { currentTargetId: 'drone-far' });
  assert.equal(switched.target.id, 'drone-near');
  assert.equal(switched.reason, 'hurt-me-last');
});

test('round2 senses cancel: thermal blind to xeno, cloak opaque by speed', () => {
  const hunter = { id: 'hunter-1', species: 'predator', x: 0, z: 0, health: 220 };
  const drone = { id: 'drone-1', species: 'alien', x: 20, z: 0, health: 120 };
  assert.equal(canSense(hunter, drone, { thermalOnly: true }), false);
  assert.equal(canSense(hunter, { ...drone, x: 5 }, { thermalOnly: true }), true);
  assert.equal(canSense(hunter, drone), true, 'eyes/EM still find it');
  assert.ok(cloakOpacity(0) < cloakOpacity(2));
  assert.ok(cloakOpacity(2) < cloakOpacity(7));
  assert.ok(cloakOpacity(0, 1) > 0.5, 'water/damage flicker spikes opacity');
});

test('round2 crossover faction fight: they kill each other, bodies and score stay', () => {
  const g = createCrossoverRun({});
  crossoverInteract(g);
  g.player.z = 0;
  crossoverInteract(g);
  assert.equal(g.phase, 'rite');
  for (let i = 0; i < 1800; i += 1) tickCrossover(g, 0.05, {});
  const total = g.factionKills.alien + g.factionKills.predator;
  assert.ok(total >= 1, `faction kills happened (${JSON.stringify(g.factionKills)})`);
  assert.ok(g.log.length > 3);
  const snap = crossoverSnapshot(g);
  assert.deepEqual(snap.factionKills, g.factionKills);
});

test('round2 alien incursion predator is active, not inert', () => {
  const payload = parseIncursion(JSON.stringify(serializeIncursion(
    { species: 'predator', health: 220, maxHealth: 220, honour: 55, infestation: 0, aggro: 0.6, state: 'duel' },
    'crossover', 'alien',
  )));
  const g = createAlienRun({ contract: 'siege', incursion: payload });
  alienInteract(g);
  g.phase = 'hunt';
  const start = { x: g.incursion.x, z: g.incursion.z };
  for (let i = 0; i < 900; i += 1) tickAlien(g, 0.05, {});
  const moved = Math.hypot(g.incursion.x - start.x, g.incursion.z - start.z);
  assert.ok(moved > 2 || g.incursion.health < 220, 'incursion hunter moves/fights');
  assert.ok(
    g.drones.some((d) => d.health < d.maxHealth) || g.incursion.health < 220
      || g.factionKills.alien + g.factionKills.predator > 0,
    'the species actually fight in the hive',
  );
});

test('round2 predator incursion alien hunts prey and player, cloak no shield', () => {
  const payload = parseIncursion(JSON.stringify(serializeIncursion(
    { species: 'alien', health: 200, maxHealth: 200, honour: 0, infestation: 0.6, aggro: 0.8, state: 'hunt' },
    'crossover', 'predator',
  )));
  const g = createPredatorRun({ ground: 'jungle', incursion: payload });
  predatorInteract(g);
  g.phase = 'hunt';
  g.objectiveIndex = 1;
  g.cloak = true;
  const preyHp = g.prey.reduce((n, x) => n + x.health, 0);
  for (let i = 0; i < 1200; i += 1) tickPredator(g, 0.05, {});
  assert.ok(
    g.prey.reduce((n, x) => n + x.health, 0) < preyHp
      || g.player.health < 160 || g.incursion.health < 200,
    'alien fights prey/player/prey-fire in the valley',
  );
});

test('round2 backpack weapon profile: class damage/range/reticle, melee spends no ammo', () => {
  const rifle = {
    kind: 'weapon', name: 'Test Rifle',
    meta: { weaponClass: 'firearm', damage: 44, reticle: { style: 'crosshair' } },
  };
  const prof = backpackWeaponProfile(rifle, { damage: 34, range: 34, cone: 0.5 });
  assert.equal(prof.damage, 44);
  assert.equal(prof.range, 38);
  assert.equal(prof.hand, 'ranged');
  assert.equal(prof.spendsAmmo, true);
  const blade = {
    kind: 'weapon', name: 'Test Blade',
    meta: { weaponClass: 'blade', damage: 51, reticle: { style: 'dot' } },
  };
  const melee = backpackWeaponProfile(blade, { damage: 34, range: 34, cone: 0.5 });
  assert.equal(melee.hand, 'melee');
  assert.equal(melee.range, 3.2);
  assert.equal(melee.spendsAmmo, false);
  assert.equal(melee.reticle, 'dot');
  const native = backpackWeaponProfile(null, { damage: 34, range: 34, cone: 0.5 });
  assert.equal(native.equipped, false);
  assert.equal(native.damage, 34);
});

test('round2 backpack equip changes alien FIRE damage and ammo', () => {
  const g = createAlienRun({ contract: 'siege' });
  alienInteract(g);
  g.phase = 'hunt';
  const drone = g.drones[0];
  drone.state = 'hunt';
  drone.surface = 'floor';
  drone.x = g.player.x + Math.sin(g.player.yaw) * 2.4;
  drone.z = g.player.z + Math.cos(g.player.yaw) * 2.4;
  g.player.backpackWeapon = {
    kind: 'weapon', name: 'Pack Blade',
    meta: { weaponClass: 'blade', damage: 51, reticle: { style: 'dot' } },
  };
  const ammo = g.player.ammo;
  const hp = drone.health;
  alienFire(g);
  assert.equal(drone.health, hp - 51, 'equipped melee damage lands');
  assert.equal(g.player.ammo, ammo, 'melee spends no ammo');
  assert.equal(drone.lastHurtBy, 'player', 'aggro knows who hurt it');
});

test('round2 backpack melee changes predator BLADE; acid splashes close alien kill', () => {
  __resetVitalsMemory();
  const payload = parseIncursion(JSON.stringify(serializeIncursion(
    { species: 'alien', health: 40, maxHealth: 120, honour: 0, infestation: 0.6, aggro: 0.8, state: 'hunt' },
    'crossover', 'predator',
  )));
  const g = createPredatorRun({ ground: 'jungle', incursion: payload });
  predatorInteract(g);
  g.incursion.x = g.player.x + 1.5;
  g.incursion.z = g.player.z;
  g.player.backpackWeapon = {
    kind: 'weapon', name: 'Pack Saber',
    meta: { weaponClass: 'saber', damage: 45, reticle: { style: 'dot' } },
  };
  const hp = g.player.health;
  predatorBlade(g);
  assert.equal(g.incursion.health, 0, 'equipped saber damage kills');
  assert.ok(g.player.health < hp, 'acid splash hurts the close killer');
  assert.equal(g.trophies, 1);
});

test('round2 INFO gating: shown on load, 7s fade, toggle pins/hides, briefing owns screen', () => {
  const t0 = 100000;
  assert.equal(infoVisible({ now: t0, shownAt: t0, hudLive: true }), true);
  assert.equal(infoVisible({ now: t0 + 6999, shownAt: t0, hudLive: true }), true);
  assert.equal(infoVisible({ now: t0 + 7000, shownAt: t0, hudLive: true }), false);
  assert.equal(infoVisible({ now: t0, shownAt: t0, hudLive: false }), false);
  const hidden = nextInfoState({ shownAt: t0, pinned: false, hidden: false, hudLive: true }, t0 + 1000);
  assert.equal(hidden.hidden, true);
  const shown = nextInfoState(hidden, t0 + 20000);
  assert.equal(shown.pinned, true);
  assert.equal(infoVisible({ ...shown, now: t0 + 99999, hudLive: true }), true);
  // Shell wiring: one INFO panel, backpack docked combatApplies.
  const shell = read('components/alien-predator/GameShell.jsx');
  assert.match(shell, /BackpackHud[^>]*combatApplies[^>]*docked/);
  assert.match(shell, /data-testid="world-info"/);
  assert.match(shell, /data-testid="weapon-reticle"/);
  assert.ok(!shell.includes('top-[152px]'), 'no always-on status/objective panels');
});

test('round2 portal glow law: floor near, max far, never dark, pulses', () => {
  const near = portalGlow(2, 0);
  const far = portalGlow(80, 0);
  assert.ok(far.intensity > near.intensity, 'ramps floor -> max moving away');
  assert.ok(near.intensity >= HUNT_NUMBERS.portalGlowFloor * 0.8);
  assert.ok(near.opacity > 0.3 && far.opacity > near.opacity);
  const pulseA = portalGlow(30, 0).pulse;
  const pulseB = portalGlow(30, 1.1).pulse;
  assert.notEqual(pulseA.toFixed(3), pulseB.toFixed(3));
  const scene = read('components/alien-predator/shared-scene.jsx');
  assert.match(scene, /portalGlow\(dist, t\)/);
  assert.match(scene, /TriDots/);
});

test('round2 movie motion reads: two xeno gaits, hiss, perch, trophy', () => {
  const stalk = motionFor('alien', { state: 'stalk', moving: true, speed: 1.3 });
  assert.equal(stalk.gait, 'mantis-stalk');
  const sprint = motionFor('alien', { state: 'hunt', moving: true, speed: 6 }, 4);
  assert.equal(sprint.gait, 'quad-sprint');
  assert.ok(sprint.spinePitchDeg > stalk.spinePitchDeg, 'sprint hunches lower');
  assert.equal(motionFor('alien', { state: 'hiss' }).gait, 'hiss-rise');
  assert.equal(
    motionFor('alien', { state: 'hunt', surface: 'ceiling', moving: true }).gait,
    'ceiling-crawl',
  );
  assert.equal(motionFor('predator', { state: 'observe' }).gait, 'perch');
  assert.equal(motionFor('predator', { state: 'trophy' }).pose, 'predator-trophy');
  assert.ok(HUNT_NUMBERS.innerJawRange <= 1.2);
  assert.ok(
    HUNT_NUMBERS.predatorCasterLockSeconds >= 0.6
      && HUNT_NUMBERS.predatorCasterLockSeconds <= 1.2,
  );
});

test('round 2 wraps: weapon faces per class + portal glow wired', () => {
  assert.deepEqual(Object.keys(BACKPACK_WEAPON_FACES).sort(),
    ['blade', 'blunt', 'bow', 'cane', 'firearm', 'saber', 'spear', 'staff']);
  for (const cls of Object.keys(BACKPACK_WEAPON_FACES)) {
    assert.equal(backpackWeaponFacePath(cls),
      `/textures/alien-predator/orb-pack-${cls}.webp`);
    assert.equal(backpackWeaponFacePath({ meta: { weaponClass: cls } }),
      `/textures/alien-predator/orb-pack-${cls}.webp`);
  }
  assert.equal(backpackWeaponFacePath('mystery'),
    '/textures/alien-predator/orb-pack-blade.webp');
  const scene = read('components/alien-predator/shared-scene.jsx');
  assert.match(scene, /glowSurfaceId/);
  assert.match(scene, /ap-r2-portal-shimmer-centre/);
  assert.match(read('components/alien-predator/AlienScene.jsx'), /ap-r2-portal-glow-pyramid/);
  assert.match(read('components/alien-predator/PredatorScene.jsx'), /ap-r2-portal-glow-pyramid/);
  const cross = read('components/alien-predator/CrossoverScene.jsx');
  assert.match(cross, /ap-r2-portal-glow-hive/);
  assert.match(cross, /ap-r2-portal-glow-hunter/);
  // Dec 16, 2026 duplicate removal: the equipped face rides the
  // ATTACK orb (combat facePath), not a second disc under PACK.
  assert.doesNotMatch(read('components/alien-predator/GameShell.jsx'), /backpackWeaponFacePath\(equipped\)/);
  assert.match(read('components/combat/useCombatMode.js'), /facePath/);
});
