// tests/blade-runner-air-taxi.test.mjs — AIR TAXI boarding
// (Merlin, Dec 28 2026): "click taxi board, 2 orbs appear
// PASSENGER / DRIVER, chosen mode" + "taxis graphic wraps blend
// cool glow, builder pick".
//
// The boardable taxi is Blade Runner's spinner (the realm where
// the flying cars live). Covers the pure logic: exactly two
// choice orbs, who may board, the passenger autopilot flying the
// SAME spinnerStep to arrival, EXIT-here, and the body wrap pick
// (blade-runner-wrap-koi, circuit koi) existing in the catalog
// with a bounded emissive glow. Wiring pins keep the page/rig
// honest. Run: node --test tests/blade-runner-air-taxi.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  AIR_TAXI_BOARD_RANGE_M,
  AIR_TAXI_CHOICE_ORBS,
  AIR_TAXI_WRAP_EMISSIVE_INTENSITY,
  AIR_TAXI_WRAP_TEXTURE_ID,
  canBoardAirTaxi,
  createTaxiRide,
  taxiAutopilotInput,
  taxiDestination,
  taxiExitHere,
  taxiRideStep,
} from '../lib/blade-runner/air-taxi.js';
import { spinnerSpawn } from '../lib/blade-runner/spinner.js';
import { STATIONS } from '../lib/blade-runner/world.js';
import { textureById } from '../lib/textures/catalog.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');

test('exactly two choice orbs: PASSENGER then DRIVER', () => {
  assert.deepEqual(AIR_TAXI_CHOICE_ORBS.map((o) => o.label), ['PASSENGER', 'DRIVER']);
  assert.deepEqual(AIR_TAXI_CHOICE_ORBS.map((o) => o.id), ['passenger', 'driver']);
});

test('boarding: on foot, street, grounded craft in range only', () => {
  const player = { x: 0, z: 0 };
  const spinner = spinnerSpawn(6, 0);
  assert.equal(canBoardAirTaxi({ mode: 'walk', insideBuilding: false, player, spinner }), true);
  assert.equal(canBoardAirTaxi({ mode: 'fly', insideBuilding: false, player, spinner }), false);
  assert.equal(canBoardAirTaxi({ mode: 'walk', insideBuilding: true, player, spinner }), false);
  const far = spinnerSpawn(AIR_TAXI_BOARD_RANGE_M + 1, 0);
  assert.equal(canBoardAirTaxi({ mode: 'walk', insideBuilding: false, player, spinner: far }), false);
  const airborne = { ...spinnerSpawn(6, 0), mode: 'flying', y: 40 };
  assert.equal(canBoardAirTaxi({ mode: 'walk', insideBuilding: false, player, spinner: airborne }), false);
});

test('destination is a real trip, never the ring at your feet', () => {
  const atTeal = STATIONS[0];
  const dest = taxiDestination(STATIONS, { x: atTeal.x, z: atTeal.z });
  assert.ok(dest && dest.key !== atTeal.key, 'boarding at a station rides to another city');
  assert.ok(Math.hypot(dest.x - atTeal.x, dest.z - atTeal.z) >= 150);
});

test('passenger autopilot flies her to arrival and lands', () => {
  let spinner = spinnerSpawn(0, 0);
  let ride = createTaxiRide(spinner, { x: 0, z: -600, cityName: 'Test City' });
  assert.equal(ride.phase, 'climb');
  let maxY = 0;
  for (let i = 0; i < 60 * 180 && ride.phase !== 'done'; i++) {
    ({ spinner, ride } = taxiRideStep(spinner, ride, 1 / 60));
    maxY = Math.max(maxY, spinner.y);
  }
  assert.equal(ride.phase, 'done', 'ride completes');
  assert.equal(spinner.mode, 'grounded');
  assert.ok(Math.hypot(spinner.x - 0, spinner.z + 600) <= 20, `landed at the ring (${spinner.x}, ${spinner.z})`);
  assert.ok(maxY > 60, `she climbed to cruise (${maxY} m)`);
});

test('EXIT orb lands her here instead of flying on', () => {
  let spinner = { ...spinnerSpawn(10, 20), mode: 'flying', y: 80 };
  let ride = createTaxiRide(spinner, { x: 0, z: -600, cityName: 'Test City' });
  ride = taxiExitHere(ride, spinner);
  assert.equal(ride.phase, 'descend');
  assert.equal(ride.destX, 10);
  for (let i = 0; i < 60 * 60 && ride.phase !== 'done'; i++) {
    ({ spinner, ride } = taxiRideStep(spinner, ride, 1 / 60));
  }
  assert.equal(ride.phase, 'done');
  assert.equal(spinner.mode, 'grounded');
  assert.ok(Math.hypot(spinner.x - 10, spinner.z - 20) < 5, 'set down where EXIT was pressed');
});

test('autopilot input is the driver input shape, no strafe', () => {
  const spinner = { ...spinnerSpawn(0, 0), mode: 'flying', y: 120 };
  const ride = { ...createTaxiRide(spinner, { x: 100, z: -100, cityName: 'X' }), phase: 'cruise' };
  const input = taxiAutopilotInput(spinner, ride);
  assert.deepEqual(Object.keys(input).sort(),
    ['down', 'fwd', 'land', 'liftOff', 'strafe', 'up', 'yawRate']);
  assert.equal(input.strafe, 0);
  assert.ok(input.fwd > 0 && input.fwd <= 1);
});

test('body wrap pick: circuit koi in catalog, glow bounded', () => {
  assert.equal(AIR_TAXI_WRAP_TEXTURE_ID, 'blade-runner-wrap-koi');
  const entry = textureById(AIR_TAXI_WRAP_TEXTURE_ID);
  assert.ok(entry, 'wrap graphic exists in the catalog');
  assert.equal(entry.status, 'current');
  assert.ok(AIR_TAXI_WRAP_EMISSIVE_INTENSITY > 0 && AIR_TAXI_WRAP_EMISSIVE_INTENSITY <= 0.5,
    'emissive glow blends, never blinds');
  // Scene: mirrored edges + emissive blend + plain fallback.
  assert.ok(sceneSrc.includes('AIR_TAXI_WRAP_TEXTURE_ID'));
  assert.ok(sceneSrc.includes('emissiveMap={taxiTex}'));
  assert.ok(sceneSrc.includes('THREE.MirroredRepeatWrapping'));
  assert.ok(sceneSrc.includes('AIR_TAXI_BODY_COLOR'), 'plain fallback body');
});

test('wiring: tap boards, choice orbs, passenger EXIT, honest label', () => {
  assert.ok(sceneSrc.includes('onBoardTaxi'), 'craft tap reaches the page');
  assert.ok(sceneSrc.includes('taxiRideStep'), 'rig flies the passenger ride');
  assert.ok(pageSrc.includes('AIR_TAXI_CHOICE_ORBS.map'), 'choice orbs render from the pair');
  assert.ok(pageSrc.includes("setTaxiPhase('choice')"), 'boarding opens the choice');
  assert.ok(pageSrc.includes('Exit the air taxi — land here and get out'), 'passenger EXIT orb');
  assert.ok(pageSrc.includes('simulated route'), 'route honestly labelled');
  assert.ok(pageSrc.includes('Minimize the air taxi seat choice'), 'choice minimizable');
});
