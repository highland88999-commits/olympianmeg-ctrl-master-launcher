// tests/blade-runner-world.test.mjs — BLADE RUNNER world (Merlin, Dec 6, 2026).
// World gen determinism, 3 cities, train loop closed per city, ruins
// between cities, hub registration in both registries, no pure-black
// materials, the style guide's 10-point checklist present, spinner flight.
// Run: node --test tests/blade-runner-world.test.mjs (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  BLADE_RUNNER_ROUTE_KEY,
  BLADE_RUNNER_ROUTE_PATH,
  BLADE_RUNNER_SEED,
  CITIES,
  CROWD_PER_CITY,
  INSTANT_READ_CHECKLIST,
  PLAZA_RADIUS,
  RUIN_COUNT,
  RUIN_TYPES,
  SPAWN,
  STATIONS,
  TRAIN_LOOP_OFFSET,
  cityByKey,
  collideBuildings,
  makeCityBuildings,
  makeCrowd,
  makeRuins,
  makeWorld,
  nearestCity,
  nearestStation,
  regionAt,
  tallestBuilding,
  trainAdvanceT,
  trainLoop,
  trainLoopCircumference,
  trainLoopClosed,
  trainPointAt,
} from '../lib/blade-runner/world.js';
import {
  SPINNER_MAX_ALT_M,
  SPINNER_TOP_SPEED_MPS,
  spinnerBeaconAngle,
  spinnerSpawn,
  spinnerStep,
} from '../lib/blade-runner/spinner.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const worldSrc = readFileSync('lib/blade-runner/world.js', 'utf8');
const spinnerSrc = readFileSync('lib/blade-runner/spinner.js', 'utf8');

// --- identity --------------------------------------------------------------

test('route identity', () => {
  assert.equal(BLADE_RUNNER_ROUTE_KEY, 'blade-runner');
  assert.equal(BLADE_RUNNER_ROUTE_PATH, '/blade-runner');
  assert.equal(BLADE_RUNNER_SEED, 'BLADE-RUNNER-2049');
  assert.ok(existsSync('app/blade-runner/page.jsx'));
  assert.ok(existsSync('app/blade-runner/world3d.js'));
  assert.ok(existsSync('app/blade-runner/layout.jsx'));
});

// --- determinism -----------------------------------------------------------

test('world gen is deterministic', () => {
  const a = makeWorld();
  const b = makeWorld();
  assert.deepEqual(a, b);
  assert.deepEqual(makeCityBuildings(CITIES[0]), makeCityBuildings(CITIES[0]));
  assert.deepEqual(makeRuins(), makeRuins());
  assert.deepEqual(makeCrowd(CITIES[1]), makeCrowd(CITIES[1]));
});

// --- three cities, distinct temperatures -----------------------------------

test('three cities with distinct 2049 temperatures', () => {
  assert.equal(CITIES.length, 3);
  const temps = CITIES.map((c) => c.temp).sort();
  assert.deepEqual(temps, ['gold', 'orange', 'teal']);
  const fogs = new Set(CITIES.map((c) => c.fog));
  assert.equal(fogs.size, 3, 'colour is the map: one fog tint per city');
  for (const c of CITIES) {
    assert.ok(c.radius >= 200, `${c.key}: tall cityscape needs a real radius`);
    assert.ok(c.neon.length >= 3, `${c.key}: neon palette present`);
    assert.ok(c.megastructure, `${c.key}: a corporate megastructure`);
  }
  // The megastructures: Tyrell pyramids in Teal, Wallace tower in Gold,
  // Vegas statue in Orange.
  assert.equal(cityByKey('teal-city').megastructure, 'tyrell');
  assert.equal(cityByKey('gold-city').megastructure, 'wallace-tower');
  assert.equal(cityByKey('orange-city').megastructure, 'vegas-statue');
});

test('buildings are tall, dense, and leave a centre plaza', () => {
  for (const city of CITIES) {
    const buildings = makeCityBuildings(city);
    assert.ok(buildings.length >= 40, `${city.key}: dense street canyons`);
    const heights = buildings.map((b) => b.h);
    assert.ok(Math.max(...heights) >= 120, `${city.key}: tall cityscapes`);
    assert.ok(Math.min(...heights) >= 30, `${city.key}: no bungalows`);
    for (const b of buildings) {
      assert.ok(Math.hypot(b.x - city.cx, b.z - city.cz) >= PLAZA_RADIUS, 'plaza stays open');
      assert.ok(Math.hypot(b.x - city.cx, b.z - city.cz) <= city.radius, 'inside the city');
    }
    const tallest = tallestBuilding(buildings);
    assert.ok(tallest && tallest.h >= 120, `${city.key}: a tallest tower for the holo ad`);
  }
});

test('spawn is at the Teal City station, facing the pyramids', () => {
  const found = nearestStation(SPAWN.x, SPAWN.z);
  assert.equal(found.station.city, 'teal-city');
  assert.ok(found.dist < 20, 'spawn sits on the station pad');
  assert.equal(regionAt(SPAWN.x, SPAWN.z).kind, 'city-edge');
});

// --- train: continuous loop around each city perimeter ----------------------

test('train loop is closed around every city perimeter', () => {
  for (const city of CITIES) {
    assert.ok(trainLoopClosed(city), `${city.key}: t=0 and t=1 land on the same point`);
    const loop = trainLoop(city);
    assert.equal(loop.r, city.radius + TRAIN_LOOP_OFFSET);
    assert.equal(loop.y, 12, 'elevated rail');
    assert.ok(trainLoopCircumference(city) > 1500, 'a real perimeter loop');
    // The loop passes around the perimeter, never through the city.
    for (const t of [0, 0.25, 0.5, 0.75]) {
      const p = trainPointAt(city, t);
      assert.ok(Math.abs(Math.hypot(p.x - city.cx, p.z - city.cz) - loop.r) < 1e-9);
    }
    // Advancing moves the train forward along the loop.
    const t2 = trainAdvanceT(city, 0, 10);
    assert.ok(t2 > 0 && t2 < 1, '10 s of travel stays on the loop');
    const moved = Math.hypot(
      trainPointAt(city, t2).x - trainPointAt(city, 0).x,
      trainPointAt(city, t2).z - trainPointAt(city, 0).z,
    );
    assert.ok(moved > 50, 'the train actually travels');
  }
});

test('one station per city, on the loop, with a boarding radius', () => {
  assert.equal(STATIONS.length, 3);
  for (const s of STATIONS) {
    const city = cityByKey(s.city);
    const p = trainPointAt(city, 0);
    assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < 1e-9, 'station sits on the loop at angle 0');
    assert.ok(s.boardRadius >= 10, 'boardable from the street');
  }
});

// --- ruins: nuclear wastelands between cities ------------------------------

test('ruins sit between cities, never inside one', () => {
  const ruins = makeRuins();
  assert.equal(ruins.length, RUIN_COUNT);
  for (const r of ruins) {
    assert.ok(RUIN_TYPES.includes(r.type), `known wreck type: ${r.type}`);
    for (const city of CITIES) {
      assert.ok(
        Math.hypot(r.x - city.cx, r.z - city.cz) >= city.radius + 80,
        `${r.id} clears ${city.key}`,
      );
    }
  }
  // Visual-only wrecks: no creatures, no settlements in v1.
  const kinds = new Set(ruins.map((r) => r.type));
  assert.ok(!kinds.has('creature') && !kinds.has('settlement'));
  // The wasteland reads as wasteland from the middle of nowhere.
  assert.equal(regionAt(0, 0).kind, 'wasteland');
  assert.equal(regionAt(CITIES[0].cx, CITIES[0].cz).kind, 'city');
});

// --- crowd: 1982-dense streets, 2049-empty wasteland ------------------------

test('crowd silhouettes live in the cities, never in the wasteland', () => {
  for (const city of CITIES) {
    const crowd = makeCrowd(city);
    assert.equal(crowd.length, CROWD_PER_CITY);
    for (const p of crowd) {
      assert.ok(Math.hypot(p.x - city.cx, p.z - city.cz) <= city.radius, 'crowd stays in the city');
    }
    assert.ok(crowd.some((p) => p.umbrella), 'umbrellas in the rain');
  }
  assert.equal(nearestCity(0, 0).dist > 400, true, 'the middle of nowhere is empty');
});

// --- spinner: flyable in-city craft -----------------------------------------

test('spinner lifts off slowly, flies, and lands', () => {
  const dt = 1 / 60;
  let s = spinnerSpawn(0, 0);
  assert.equal(s.mode, 'grounded');
  // Lift-off: slow stately climb, not a rocket.
  s = spinnerStep(s, { fwd: 0, strafe: 0, up: true, liftOff: true }, dt);
  assert.equal(s.mode, 'climbing');
  for (let i = 0; i < 60; i++) {
    s = spinnerStep(s, { fwd: 0, strafe: 0, up: true }, dt);
  }
  assert.ok(s.y > 1 && s.y < 12, `stately climb after 1 s: ${s.y.toFixed(2)} m`);
  for (let i = 0; i < 600; i++) {
    s = spinnerStep(s, { fwd: 1, strafe: 0, up: false }, dt);
  }
  assert.equal(s.mode, 'flying');
  assert.ok(s.speed > SPINNER_TOP_SPEED_MPS * 0.9, 'reaches cruise speed');
  assert.ok(s.speed <= SPINNER_TOP_SPEED_MPS + 1e-6, 'never exceeds top speed');
  assert.ok(s.y <= SPINNER_MAX_ALT_M, 'haze ceiling holds');
  // Land: back on the street, grounded.
  let landed = false;
  for (let i = 0; i < 3600 && !landed; i++) {
    s = spinnerStep(s, { fwd: 0, strafe: 0, down: true, land: true }, dt);
    landed = s.mode === 'grounded';
  }
  assert.ok(landed, 'the spinner lands');
  assert.equal(s.y, 0);
});

test('spinner beacon spins', () => {
  const a0 = spinnerBeaconAngle(0);
  const a1 = spinnerBeaconAngle(1);
  assert.ok(a1 !== a0, 'the beacon rotates');
  // 42 RPM = 0.7 turns/s: half a turn takes 1/1.4 s, angle ≈ PI.
  assert.ok(Math.abs(spinnerBeaconAngle(1 / 1.4) - Math.PI) < 1e-9, 'half a turn in 1/1.4 s');
});

// --- movement + collision ----------------------------------------------------

test('walker steps and collides with buildings', () => {
  const buildings = makeCityBuildings(CITIES[0]);
  const b = buildings[0];
  // Stepping into the middle of a building pushes the walker out.
  const out = collideBuildings(b.x, b.z, buildings, 0.4);
  assert.ok(Math.hypot(out.x - b.x, out.z - b.z) > 0, 'pushed out of the solid');
  assert.ok(Math.abs(out.x - b.x) >= b.w / 2 || Math.abs(out.z - b.z) >= b.d / 2, 'outside the footprint');
});

// --- hub registration: both registries --------------------------------------

test('hub entry lives in both registries', () => {
  const godSrc = readFileSync('lib/god-menus.js', 'utf8');
  const satSrc = readFileSync('lib/i18n/satellites.ts', 'utf8');
  assert.ok(godSrc.includes("'blade-runner'"), 'god-menus.js claims blade-runner');
  assert.ok(
    satSrc.includes('{ key: "blade-runner", route: "/blade-runner", pos: "ARES", section: "OBSERVATORY", constellation: "ARGUS" }'),
    'satellites.ts seats blade-runner beside mars-2 (ARES / OBSERVATORY / ARGUS)',
  );
  // Exactly one claim in each registry (key + route = 2 mentions in satellites.ts).
  assert.equal(godSrc.split("'blade-runner'").length - 1, 1, 'claimed once in god-menus');
  assert.equal(satSrc.split('blade-runner').length - 1, 2, 'key + route in satellites.ts');
  // Locale keys (sat.blade-runner.title + .subtitle in all 7 locales)
  // are the coordinator's merge step, not this part's: this part's
  // shared-file scope is the two registries only. Until then the hub
  // falls back to the raw key (titleFor returns the key when the
  // locale key is absent — lib/seo-copy.js), so the seat still renders.
});

// --- no pure-black materials --------------------------------------------------

test('no pure-black materials anywhere in the world', () => {
  for (const [name, src] of [
    ['world3d.js', sceneSrc],
    ['lib/blade-runner/world.js', worldSrc],
    ['lib/blade-runner/spinner.js', spinnerSrc],
    ['page.jsx', pageSrc],
  ]) {
    assert.ok(!src.includes('#000000'), `${name}: no #000000`);
    assert.ok(!src.includes('0x000000'), `${name}: no 0x000000`);
  }
  // The tinted blacks the world actually uses.
  assert.ok(sceneSrc.includes("'#0b1016'") || worldSrc.includes('#0b1016'), 'tinted blue-black ground');
});

// --- the 10-point instant-read checklist --------------------------------------

test('the style guide checklist is the QA bar and every item is built', () => {
  assert.equal(INSTANT_READ_CHECKLIST.length, 10);
  const ids = INSTANT_READ_CHECKLIST.map((c) => c.id);
  assert.equal(new Set(ids).size, 10, 'ten distinct checklist items');
  // Each item names where it lives; the named pieces exist in the scene.
  const scenePieces = {
    'night-rain-wet': ['Rain', 'roughness={0.22}'],
    'giant-holo': ['HoloAd'],
    verticality: ['FogExp2'],
    'haze-shafts': ['Steam', 'SearchlightBeams'],
    'crowd-umbrellas': ['Crowd'],
    'retrofit-clutter': ['signsRef', 'clutterRef'],
    'gold-megastructure': ['TyrellPyramids'],
    'spinner-beacon': ['SpinnerCraft', 'spinnerBeaconAngle'],
    searchlights: ['SearchlightBeams'],
    'tinted-blacks': ['#0b1016'],
  };
  for (const item of INSTANT_READ_CHECKLIST) {
    for (const piece of scenePieces[item.id]) {
      assert.ok(
        sceneSrc.includes(piece) || worldSrc.includes(piece) || spinnerSrc.includes(piece),
        `checklist ${item.id}: ${piece} is built`,
      );
    }
  }
  // The scene mounts every hero prop.
  for (const piece of ['Ground', 'CityFabric', 'Megastructure', 'HoloAd', 'SearchlightBeams', 'Steam', 'Crowd', 'MarketStalls', 'Ruins', 'Blimp', 'Trains', 'SpinnerCraft', 'Rain']) {
    assert.ok(sceneSrc.includes(`<${piece}`), `scene mounts <${piece}>`);
  }
});

// --- page wiring --------------------------------------------------------------

test('page wires walk / train / fly modes and the probe hook', () => {
  assert.ok(pageSrc.includes("setModeBoth('train')"), 'board the train');
  assert.ok(pageSrc.includes("setModeBoth('fly')"), 'fly the spinner');
  assert.ok(pageSrc.includes('landSpinner'), 'land the spinner');
  assert.ok(pageSrc.includes('window.__bladeRunner'), 'probe hook for the coordinator');
  assert.ok(pageSrc.includes('BOARD TRAIN') || pageSrc.includes('Board the train'), 'board orb');
  assert.ok(pageSrc.includes('OrbButton'), 'circle-orb controls (the orb law)');
  assert.ok(!pageSrc.includes('props.'), 'no bare props. in the destructured page');
});
