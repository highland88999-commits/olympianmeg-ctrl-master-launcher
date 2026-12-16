// Horse summon + creature element drops, remaining realms
// (Merlin, Dec 16 2026 sweep). Shared cores: lib/horse/gait.js +
// lib/horse/figure.js, lib/creatures/drops.js + drop-field.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  createHorseState, horseSummon, horseMount, horseDismount,
  horseRecall, horseCycleGait, horseSpeed, horseGaitLabel,
} from '../lib/horse/figure.js';
import { GAIT_SPEEDS } from '../lib/horse/gait.js';
import { elementForPlanet, dropForKill } from '../lib/creatures/drops.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

test('horse state machine: summon -> mount -> gait -> dismount -> recall', () => {
  const s = createHorseState();
  assert.equal(s.status, 'none');
  assert.equal(horseSpeed(s, 7), 7);
  horseMount(s); // cannot mount before summon
  assert.equal(s.status, 'none');
  horseSummon(s);
  assert.equal(s.status, 'waiting');
  assert.equal(s.needsSpot, true);
  horseMount(s);
  assert.equal(s.status, 'mounted');
  assert.equal(horseSpeed(s, 7), s.gaitSpeed);
  const before = s.gaitSpeed;
  horseCycleGait(s);
  assert.notEqual(s.gaitSpeed, before);
  assert.ok(['walk', 'trot', 'gallop'].includes(horseGaitLabel(s)));
  horseDismount(s);
  assert.equal(s.status, 'waiting');
  assert.equal(s.needsSpot, true);
  horseRecall(s);
  assert.equal(s.status, 'none');
  assert.ok(GAIT_SPEEDS.gallop > GAIT_SPEEDS.trot);
});

test('planet elements for the remaining realms', () => {
  assert.equal(elementForPlanet('blade-runner'), 'earth');
  assert.equal(elementForPlanet('jupiter-2'), 'air');
  assert.equal(elementForPlanet('venus'), 'fire');
  assert.equal(elementForPlanet('saturn'), 'earth');
  assert.equal(elementForPlanet('neptune'), 'water');
  assert.equal(elementForPlanet('mercury'), 'mercury');
  assert.equal(elementForPlanet('tempest'), 'air');
  assert.equal(elementForPlanet('vesta'), 'earth');
  assert.equal(elementForPlanet('alien'), 'aether');
  assert.equal(elementForPlanet('alien-predator'), 'aether');
  assert.equal(dropForKill({ planet: 'jupiter-2', creatureId: 'dragon-0', boss: true }).materialId, 'element-air');
});

test('horse orbs wired in walkable realms', () => {
  for (const p of [
    'app/planet-surface/page.jsx', 'app/new-york-city/page.jsx',
    'app/blade-runner/page.jsx', 'app/aethelgard/page.jsx',
    'app/mega-city/page.jsx', 'app/mars/page.jsx',
    'components/god-realms/GodRealmPage.jsx',
    'components/earth2/Earth2World.jsx',
    'components/PlanetConsole.jsx', 'components/MarsConsole.jsx',
  ]) {
    assert.ok(read(p).includes('HorseOrbs'), `${p} mounts horse orbs`);
  }
  assert.ok(read('components/horse/HorseMount.jsx').includes('Summon horse'));
});

test('element drops wired where creatures die', () => {
  assert.ok(read('components/planet-surface/PlanetSurfaceScene.jsx').includes("createElementDropField(THREE, scene, 'planet-surface')"));
  assert.ok(read('app/blade-runner/page.jsx').includes('dropQueueRef.current.push'));
  assert.ok(read('app/blade-runner/world3d.js').includes('planet="blade-runner"'));
  assert.ok(read('components/jupiter2/Jupiter2Scene.jsx').includes('planet="jupiter-2"'));
  assert.ok(read('components/alien-predator/GameShell.jsx').includes('ElementDropsR3F'));
  assert.ok(read('app/middle-earth/page.jsx').includes("createElementDropField(THREE, scene, 'middle-earth'"));
  // Seed planets drop their own element, not always Mars fire.
  assert.ok(read('components/mars/MarsScene.jsx').includes('planet: profile.planetKey'));
  // Ghost chain preserved at the new kill sites.
  assert.ok(read('app/blade-runner/page.jsx').includes('recordSoulArrival'));
  assert.ok(read('components/jupiter2/Jupiter2Scene.jsx').includes('recordSoulArrival'));
});

test('no wallet minting in drop field; people realms drop nothing', () => {
  const field = read('lib/creatures/drop-field.js');
  assert.ok(field.includes('stackDrop'));
  assert.ok(!/from '[^']*wallet/.test(field));
  assert.ok(!read('components/nyc/NycScene.jsx').includes('dropField'));
  assert.ok(!read('app/mega-city/gta-scene.js').includes('dropField'));
});
