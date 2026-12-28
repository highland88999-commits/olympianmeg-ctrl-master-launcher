// Dec 28 floor sweep (Merlin: "no characters/companions walk
// through floor") — feet-planted law across realms.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  plantedBob, maxGroundY, surfaceGroundY, stepPlantedY, rootYForFeet,
} from '../lib/world/ground-plant.js';
import {
  plazaGroundYAt, plazaPlotGroundY, plazaBaseFloorY,
  PLAZA_PLOTS, PLOT_SLAB_TOP_Y,
} from '../lib/skyscraper/plaza-ground.js';
import { createWalker, stepWalker } from '../lib/world/walk-controls.js';
import { gaitPose } from '../lib/skyscraper/gait.js';
import { lifeFor } from '../lib/agora/operators.js';
import { horseGaitPose } from '../lib/horse/gait.js';
import { heroMotionPose, horseGallopPose } from '../app/middle-earth/figure-motion.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

test('ground-plant: bob is lift-only, max surface wins', () => {
  assert.equal(plantedBob(-0.05), 0);
  assert.equal(plantedBob(0.05), 0.05);
  assert.equal(plantedBob(NaN), 0);
  assert.equal(maxGroundY([-480, -479.25, null, NaN]), -479.25);
  assert.equal(maxGroundY([null], -480), -480);
  const surfaces = [
    { x: 0, z: 0, halfX: 10, halfZ: 10, y: 1 },
    { x: 0, z: 0, halfX: 5, halfZ: 5, y: 2 },
    { x: 100, z: 0, r: 3, y: 5 },
  ];
  assert.equal(surfaceGroundY(0, 0, surfaces), 2);
  assert.equal(surfaceGroundY(8, 0, surfaces), 1);
  assert.equal(surfaceGroundY(50, 0, surfaces), null);
  assert.equal(surfaceGroundY(101, 0, surfaces), 5);
  // Centre-origin model plants its lowest point on the floor.
  assert.equal(rootYForFeet(-480, -0.9), -479.1);
  assert.equal(rootYForFeet(-480, 0), -480);
});

test('ground-plant: step up plants instantly, step down settles above floor', () => {
  // Rising ground: never a frame below the new floor.
  assert.equal(stepPlantedY(-480, -479.25, 0.016), -479.25);
  assert.equal(stepPlantedY(0, 0.75, 0.001), 0.75);
  // Falling ground: eases down, never below the new floor.
  let y = -479.25;
  for (let i = 0; i < 200; i++) {
    y = stepPlantedY(y, -480, 0.016);
    assert.ok(y >= -480, `never below floor, got ${y}`);
  }
  assert.ok(Math.abs(y + 480) < 0.01, 'settles on the street');
  // Level change snaps instead of lerping through the world.
  assert.equal(stepPlantedY(-480, 0, 0.016), 0);
  assert.equal(stepPlantedY(0, -550, 0.016), -550);
});

test('plaza ground: street, stepped plot slabs, levels', () => {
  assert.equal(plazaBaseFloorY(1.7), 0);
  assert.equal(plazaBaseFloorY(-478.3), -480);
  assert.equal(plazaBaseFloorY(-548.3), -550);
  // Spawn street: flat city floor.
  assert.equal(plazaGroundYAt(0, 148, -478.3), -480);
  // SaberForge plot centre (300,-300): slab top.
  assert.equal(plazaPlotGroundY(300, -300), PLOT_SLAB_TOP_Y);
  assert.equal(plazaGroundYAt(300, -300, -478.3), -479.25);
  // Treads: parcel half 44, each tread steps out 0.8 and down 0.125.
  assert.equal(plazaPlotGroundY(300 + 44.4, -300), -479.375);
  assert.equal(plazaPlotGroundY(300 + 45.2, -300), -479.5);
  assert.equal(plazaPlotGroundY(300 + 46.0, -300), -479.625);
  assert.equal(plazaPlotGroundY(300 + 47.0, -300), null);
  // Colosseum 2x2 span centre (-350, 450).
  assert.equal(plazaPlotGroundY(-350, 450), -479.25);
  // Every registered plot plants at slab top in its centre.
  for (const plot of PLAZA_PLOTS) {
    const cx = plot.gridX * 100 + (((plot.spanX || 1) - 1) * 100) / 2;
    const cz = plot.gridZ * 100 + (((plot.spanZ || 1) - 1) * 100) / 2;
    assert.equal(plazaPlotGroundY(cx, cz), -479.25, plot.name);
  }
  // Cloud / underworld bodies are not lifted onto city slabs.
  assert.equal(plazaGroundYAt(300, -300, 1.7), 0);
  assert.equal(plazaGroundYAt(0, 148, -548.3), -550);
  // Dummy posts plant on the street, not at eye height.
  assert.equal(plazaGroundYAt(30, 96, -478.3), -480);
  // SaberForge slab sits on the surface tunnel's axis extension
  // behind the mouth: the slab is the floor there, not the deck
  // window's -480.5.
  assert.equal(plazaGroundYAt(300, -300, -478.3), -479.25);
  // Inside the underworld tube where the deck has climbed past
  // the city band, the deck is the ground — no lift to -480.
  const deckGround = plazaGroundYAt(-233, 593, -482);
  assert.ok(deckGround < -482 && deckGround > -485, `deck ground ${deckGround}`);
});

test('walk-controls: stepping up never lags below ground+eye', () => {
  const w = createWalker({ x: 0, z: 0, yaw: 0 });
  w.pos.y = 2.4;
  // Ground rises 0.75 (platform) under a grounded walker.
  stepWalker(w, {}, 0.016, { groundHeight: () => 0.75, eye: 2.4 });
  assert.ok(w.pos.y >= 0.75 + 2.4, `feet planted on platform, eye ${w.pos.y}`);
  // Stepping down eases but never below the new floor+eye.
  for (let i = 0; i < 100; i++) {
    stepWalker(w, {}, 0.016, { groundHeight: () => 0, eye: 2.4 });
    assert.ok(w.pos.y >= 2.4, `never below floor+eye, got ${w.pos.y}`);
  }
  assert.ok(Math.abs(w.pos.y - 2.4) < 0.01);
});

test('bobs are lift-only across gait/agora/horse/figure-motion', () => {
  for (let i = 0; i < 64; i++) {
    const t = i * 0.37;
    assert.ok(gaitPose({ speedMps: 0, tSeconds: t }).bob >= 0);
    assert.ok(gaitPose({ speedMps: 13, tSeconds: t }).bob >= 0);
    assert.ok(heroMotionPose({ speed: 10, phase: t }).bobY >= 0);
    assert.ok(horseGallopPose({ speed: 12, phase: t }).bobY >= 0);
    assert.ok(horseGaitPose({ speed: 4, phase: t }).bobY >= 0);
    assert.ok(horseGaitPose({ speed: 22, phase: t }).bobY >= 0);
  }
  // Agora crowd: every kind, across the clock, bob never negative.
  for (const kind of ['vendor', 'shopper']) {
    for (let i = 0; i < 24; i++) {
      const life = lifeFor(kind, i, 1000 + i * 977);
      if (life && typeof life.bob === 'number') {
        assert.ok(life.bob >= 0, `${kind} bob ${life.bob}`);
        assert.equal(life.y, 0);
      }
    }
  }
});

test('nexus wiring: companions/dummies/peers/player read own-xz ground', () => {
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(engine.includes("from '@/lib/skyscraper/plaza-ground'"));
  assert.ok(engine.includes('plazaGroundYAt(mesh.position.x, mesh.position.z, playerPos.current.y)'),
    'companion ground at its own slot, not the player height');
  assert.ok(engine.includes('stepPlantedY(mesh.position.y, ownGroundY, dt)'));
  assert.ok(engine.includes('plazaGroundYAt(st.x, st.z, d.pos[1])'),
    'dummy feet on ground under the dummy, not eye height');
  assert.ok(engine.includes('p.targetPos.y - 1.7'), 'peer feet are eye-1.7');
  assert.ok(engine.includes('plazaPlotGroundY(playerPos.current.x, playerPos.current.z)'),
    'player climbs plot slabs');
  assert.ok(engine.includes('groundYAt: (x, z) => plazaGroundYAt(x, z, playerPos.current.y)'),
    'grapple ground at walker xz');
  assert.ok(!engine.includes('const groundY = currentFloor === 0 ? playerPos.current.y - 1.6'),
    'old copy-the-player companion height retired');
});

test('pose-driver lift plants instantly upward (floor margins)', () => {
  const driver = read('lib/kombat/pose-driver.js');
  assert.ok(driver.includes('if (liftCur < lift) liftCur = lift;'));
});

test('middle-earth figures read interior-floor ground, not raw terrain', () => {
  const zone = read('app/middle-earth/zone.js');
  assert.ok(zone.includes('fig.group.position.y = groundHeight(orc.x, orc.z)'));
  assert.ok(zone.includes('fig.group.position.y = groundHeight(d.x, d.z)'));
});
