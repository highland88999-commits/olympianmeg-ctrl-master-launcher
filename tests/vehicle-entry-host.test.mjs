// Door cutscene adoption (Merlin Dec 21 2026): the shared
// driver runs vehicle-entry.js law in any car realm — phases
// in order, door opens outward, SKIP lands the end state,
// entered/exited fire only on completion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEntryCutscene, stepEntryCutscene, skipEntryCutscene,
  doorPivotRotation, createVehicleEntryDriver,
} from '../lib/world/vehicle-entry-host.js';
import { ENTRY_PHASES, ENTRY_DURATION_S } from '../lib/world/vehicle-entry.js';

const CAR = { x: 10, z: 20, heading: 0 };

test('cutscene clock walks every phase in law order, then done', () => {
  const cut = createEntryCutscene(CAR);
  const seen = [];
  for (let t = 0; t < ENTRY_DURATION_S + 0.5; t += 1 / 60) {
    const { pose, phaseChanged } = stepEntryCutscene(cut, 1 / 60);
    if (phaseChanged) seen.push(pose.phase);
  }
  assert.deepEqual(seen, ENTRY_PHASES.map((p) => p.id));
  assert.equal(cut.done, true);
});

test('exit is the exact reverse: starts seated, ends at the door', () => {
  const cut = createEntryCutscene(CAR, { exiting: true });
  const first = stepEntryCutscene(cut, 0).pose;
  assert.equal(first.char.seated, true);
  let last = first;
  for (let t = 0; t < ENTRY_DURATION_S + 0.5; t += 1 / 60) {
    last = stepEntryCutscene(cut, 1 / 60).pose;
  }
  assert.equal(last.char.seated, false);
  assert.equal(cut.done, true);
});

test('SKIP lands the end state on the next step', () => {
  const cut = createEntryCutscene(CAR);
  stepEntryCutscene(cut, 0.4);
  skipEntryCutscene(cut);
  const { pose, done } = stepEntryCutscene(cut, 1 / 60);
  assert.equal(done, true);
  assert.equal(pose.char.seated, true);
});

test('door pivot swings the panel outward on the driver side', () => {
  const cut = createEntryCutscene(CAR); // heading 0, driver side -X
  let pose = null;
  for (let t = 0; t < 2.0; t += 1 / 60) pose = stepEntryCutscene(cut, 1 / 60).pose;
  assert.ok(pose.doorAngle < 0); // law signs by side
  const rot = doorPivotRotation(pose);
  assert.ok(rot > 0);
  // Panel extends rearward (-Z) from the front hinge; rotating
  // +Y by rot moves its free end to x = -sin(rot) * len < 0,
  // away from the body (driver side is -X). Outward, not in.
  const freeEndX = -Math.sin(rot) * 1.15;
  assert.ok(freeEndX < -0.5, `free end x ${freeEndX}`);
});

test('driver owns player+camera, entered fires only at the end', () => {
  const events = [];
  const driver = createVehicleEntryDriver({
    THREE: null, onEvent: (e) => events.push(e),
  });
  const player = { x: 0, z: 0, y: 0, heading: 0, vx: 3, vz: 3 };
  const camera = {
    position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
    lookAt() {},
  };
  assert.equal(driver.step(1 / 60, player, camera), false); // idle
  assert.equal(driver.startEnter(CAR, null), true);
  assert.equal(driver.startEnter(CAR, null), false); // never double
  let ownedFrames = 0;
  for (let t = 0; t < ENTRY_DURATION_S + 0.5 && driver.active(); t += 1 / 60) {
    if (driver.step(1 / 60, player, camera)) ownedFrames += 1;
  }
  assert.ok(ownedFrames > 100);
  assert.equal(driver.active(), false);
  const phases = events.filter((e) => e.type === 'entry_phase').map((e) => e.phase);
  assert.deepEqual(phases, ENTRY_PHASES.map((p) => p.id));
  const entered = events.filter((e) => e.type === 'entered');
  assert.equal(entered.length, 1);
  assert.equal(entered[0].vehicle, CAR);
  // Seated in the driver seat at the end.
  assert.ok(Math.abs(player.x - (CAR.x - 0.42)) < 0.01);
  assert.equal(player.heading, CAR.heading);
});

test('driver exit + skip: exited fires, player stands at the door', () => {
  const events = [];
  const driver = createVehicleEntryDriver({
    THREE: null, onEvent: (e) => events.push(e),
  });
  const player = { x: CAR.x, z: CAR.z, y: 0.62, heading: 0, vx: 0, vz: 0 };
  driver.startExit(CAR, null);
  driver.step(0.2, player, null);
  driver.skip();
  driver.step(1 / 60, player, null);
  assert.equal(driver.active(), false);
  assert.deepEqual(events.filter((e) => e.type === 'exited').length, 1);
  // Standing beside the driver door (side -X of the car).
  assert.ok(player.x < CAR.x - 1.2, `player x ${player.x}`);
  assert.equal(player.y, 0);
});
