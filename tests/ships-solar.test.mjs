// tests/ships-solar.test.mjs — long-distance ships + user solar
// system creations (Blade Runner / spacecraft push, Merlin Dec 6,
// 2026). Run: node --test tests/ships-solar.test.mjs (from the repo
// root). Node only, no browser: star costs + gate math, multi-star
// styles, helium mining rates (Mars-2 pattern), bookmark /
// fast-travel logic (ship parks at the edge), share-link coordinate
// parsing, Venus port + ship-build prerequisites.

import test from 'node:test';
import assert from 'node:assert/strict';

import { materialById } from '../lib/economy/materials.js';
import {
  SHIP_CLASSES, shipById, shipCost, shipCostUsesMarsMaterials,
  launchPointFor, longRangeShips, solarShip,
  ASTRAEUS_CLASS_NAME, IXION_CLASS_NAME, PLACEUS_CLASS_NAME, SHIP_COST,
} from '../lib/ships/catalog.js';
import {
  ODYSSEY_PARTS, ODYSSEY_SECTIONS, odysseyPartById,
  odysseyRotatingParts, EXHAUST_COLOR,
} from '../lib/ships/odyssey.js';
import {
  POD_COUNT, HALL_COUNT, podAngleAt, podPositionAt, rotaryVersion,
} from '../lib/ships/rotary.js';
import {
  HELIUM_PASSIVE_PER_MIN, LEAVE_HUB_HELIUM, JUPITER_HELIUM_AREAS,
  heliumPlotIds, heliumMineRate, heliumMineCrewSlots,
  heliumMineCapacity, heliumDepotBonus, heliumOfflineCredit,
  heliumFromStar, heliumFromSystem, canLeaveHub, passiveMinutesForStar,
} from '../lib/ships/helium.js';
import {
  emptyFleet, sanitizeFleet, ownsShip, ownsAnyShip, buildShip,
  FLEET_STORAGE_KEY,
} from '../lib/ships/fleet.js';
import {
  STAR_TYPES, starById, starCost, mostExpensiveStarCost,
  cheapestStarCost, starOffsets, styleFitsCount,
} from '../lib/solar/stars.js';
import {
  HUB_BOUNDARY_RADIUS, EDGE_PARK_CLEARANCE,
  BASE_INTERIOR_OPTIONS, isBaseInterior,
  distanceFromHub, isPastBoundary,
  encodeCoordinates, decodeCoordinates,
  systemSharePath, parseSharePath,
  seedPlanets, outermostPlanetDistance,
  createSystem, addStarToSystem,
  bookmarkFor, addBookmark, removeBookmark,
  fastTravelArrival,
} from '../lib/solar/systems.js';

const RICH_WALLET = {
  'iron-ore': 1000, silicon: 1000, 'titanium-ore': 1000, 'water-ice': 1000,
};

// ── Catalogue ────────────────────────────────────────────────────

test('ships: four classes, Greek names, Dreadnought not kept', () => {
  assert.equal(SHIP_CLASSES.length, 4);
  assert.equal(ASTRAEUS_CLASS_NAME, 'Astraeus');
  assert.equal(IXION_CLASS_NAME, 'Ixion');
  assert.equal(PLACEUS_CLASS_NAME, 'Placeus');
  for (const ship of SHIP_CLASSES) {
    assert.ok(!ship.className.toLowerCase().includes('dreadnought'), ship.id);
    assert.ok(!ship.displayName.toLowerCase().includes('dreadnought'), ship.id);
  }
  assert.equal(shipById('astraeus').displayName, "Odyssey's End");
  assert.equal(shipById('astraeus').version, 1);
  assert.equal(shipById('placeus').displayName, 'Placeus');
  assert.equal(shipById('placeus').kind, 'seed');
  assert.equal(shipById('placeus').lengthM, 120);
  assert.equal(launchPointFor('placeus'), 'venus-port');
});

test('ships: one price for every ship — 500 / 300 / 200 / 150, Mars-2 only, no helium', () => {
  assert.deepEqual(SHIP_COST, [
    { id: 'iron-ore', qty: 500 },
    { id: 'silicon', qty: 300 },
    { id: 'titanium-ore', qty: 200 },
    { id: 'water-ice', qty: 150 },
  ]);
  for (const ship of SHIP_CLASSES) {
    assert.deepEqual(shipCost(ship.id), SHIP_COST, ship.id);
    assert.ok(!ship.cost.some((c) => c.id === 'helium'), ship.id);
  }
});

test('ships: every cost is Mars-2 resources only', () => {
  for (const ship of SHIP_CLASSES) {
    assert.ok(shipCostUsesMarsMaterials(ship.id), ship.id);
    assert.ok(ship.cost.length >= 4, ship.id);
    for (const line of ship.cost) assert.ok(line.qty > 0, ship.id);
  }
});

test('ships: launch points — small rotary from the tower, long-range from the Venus port', () => {
  assert.equal(launchPointFor('ixion-small'), 'tower');
  assert.equal(launchPointFor('astraeus'), 'venus-port');
  assert.equal(launchPointFor('ixion-long'), 'venus-port');
  assert.equal(launchPointFor('nope'), null);
});

test('ships: long-range ships are interstellar, the solar ship is the small rotary', () => {
  const longRange = longRangeShips().map((s) => s.id).sort();
  assert.deepEqual(longRange, ['astraeus', 'ixion-long']);
  assert.equal(solarShip().id, 'ixion-small');
  assert.equal(solarShip().range, 'in-system');
});

// ── Odyssey's End spec ───────────────────────────────────────────

test('odyssey: every exterior part + section from the image, exhaust is blue flame', () => {
  const ids = ODYSSEY_PARTS.map((p) => p.id);
  for (const need of ['bow-dome', 'bow-ring', 'habitat-ring', 'reactor-core', 'engine-ring', 'spine', 'exhaust']) {
    assert.ok(ids.includes(need), need);
  }
  assert.equal(EXHAUST_COLOR, '#3f8cff');
  assert.equal(odysseyPartById('reactor-core').material, 'reactor');
  assert.equal(odysseyPartById('bow-dome').material, 'glass');
  // Every part maps to a walkable interior section, and every
  // section exists in the interior list.
  for (const part of ODYSSEY_PARTS) {
    assert.ok(ODYSSEY_SECTIONS.some((s) => s.id === part.section), part.id);
  }
  // The bow dome is the front viewport — space out the front.
  assert.equal(ODYSSEY_SECTIONS.find((s) => s.id === 'bow-dome').viewport, 'front');
  // Only the habitat ring rotates.
  assert.deepEqual(odysseyRotatingParts().map((p) => p.id).sort(), ['habitat-ring', 'habitat-ring-spokes']);
});

// ── Rotary ship spec ─────────────────────────────────────────────

test('rotary: four pods, four halls, pods orbit clockwise and keep fixed orientation', () => {
  assert.equal(POD_COUNT, 4);
  assert.equal(HALL_COUNT, 4);
  // Clockwise from above: the angle DECREASES with time.
  assert.ok(podAngleAt(10, 0) < podAngleAt(0, 0));
  // Pods start 90 degrees apart.
  assert.ok(Math.abs(podAngleAt(0, 1) - podAngleAt(0, 0) - Math.PI / 2) < 1e-9);
  // Fixed orientation at every sampled time.
  for (const t of [0, 3, 17.5]) {
    for (let i = 0; i < 4; i++) {
      assert.equal(podPositionAt(t, i, 'small').rotationY, 0);
    }
  }
  // The two versions differ in size, launch point and range.
  const small = rotaryVersion('small');
  const long = rotaryVersion('long');
  assert.ok(long.ringRadius > small.ringRadius);
  assert.equal(small.launchPoint, 'tower');
  assert.equal(long.launchPoint, 'venus-port');
  assert.equal(small.range, 'in-system');
  assert.equal(long.range, 'interstellar');
  assert.equal(rotaryVersion('nope'), null);
});

// ── Stars ────────────────────────────────────────────────────────

test('stars: nine choices, proposed helium scale, most expensive is 650 (O, derived)', () => {
  assert.equal(STAR_TYPES.length, 9);
  assert.equal(starCost('red-dwarf'), 50);
  assert.equal(starCost('yellow'), 100);
  assert.equal(starCost('blue-giant'), 500);
  assert.equal(mostExpensiveStarCost(), 650);
  assert.equal(cheapestStarCost(), 50);
  // Bigger and hotter costs more: costs rise with the list order.
  const costs = STAR_TYPES.map((s) => s.heliumCost);
  for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1]);
  // Colour comes from the choice.
  assert.equal(starById('red-dwarf').color, '#ff5a3c');
  assert.equal(starById('blue-giant').color, '#5aa8ff');
  assert.equal(starById('nope'), null);
  assert.equal(starCost('nope'), null);
});

test('stars: multi-star styles — twin side by side, triangle for three', () => {
  const twin = starOffsets('twin', ['yellow', 'red-dwarf']);
  assert.equal(twin.length, 2);
  assert.ok(twin[0].x < 0 && twin[1].x > 0, 'side by side');
  assert.equal(twin[0].y, 0);
  assert.ok(twin[1].x - twin[0].x > 0);
  const triangle = starOffsets('triangle', ['yellow', 'red-dwarf', 'blue-giant']);
  assert.equal(triangle.length, 3);
  // Three distinct points, not a line.
  const [a, b, c] = triangle;
  const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
  assert.ok(area > 0, 'triangle has area');
  // Suns never overlap: gaps exceed the biggest radius.
  const biggest = Math.max(starById('blue-giant').radius, starById('yellow').radius);
  assert.ok(Math.hypot(b.x - a.x, b.z - a.z) > biggest);
  assert.equal(starOffsets('twin', ['yellow']), null, 'twin needs two stars');
  assert.equal(starOffsets('triangle', ['yellow', 'red-dwarf']), null, 'triangle needs three');
  assert.ok(styleFitsCount('twin', 2) && !styleFitsCount('twin', 3));
  assert.ok(styleFitsCount('triangle', 3) && !styleFitsCount('triangle', 2));
  assert.ok(styleFitsCount('orbiting-pair', 2));
});

// ── Helium ───────────────────────────────────────────────────────

test('helium: registered as a material', () => {
  assert.ok(materialById('helium'), 'helium is in the registry');
  assert.equal(materialById('helium').name, 'Helium');
});

test('helium: Jupiter 1 mining follows the Mars-2 pattern exactly', () => {
  assert.equal(JUPITER_HELIUM_AREAS.length, 4);
  assert.equal(heliumPlotIds().length, 12);
  // Same tier rates as Mars 2: 2 / 5 / 10 per minute.
  assert.equal(heliumMineRate(1, 0), 2);
  assert.equal(heliumMineRate(2, 0), 5);
  assert.equal(heliumMineRate(3, 0), 10);
  // One crew member adds 1/min, like Mars 2.
  assert.equal(heliumMineRate(1, 2), 4);
  assert.equal(heliumMineCrewSlots(1), 2);
  assert.equal(heliumMineCrewSlots(3), 6);
  // Cap is the tier base cap PLUS the Depot bonus (shared formula).
  assert.equal(heliumMineCapacity(1, []), 60);
  assert.equal(heliumMineCapacity(1, [1]), 110, 'tier-1 mine + level-1 Depot');
  assert.equal(heliumMineCapacity(1, [3]), 310, 'tier-1 mine + level-3 Depot');
  assert.equal(heliumDepotBonus([1, 2]), 170);
});

test('helium: offline accrual is 1/8th live speed, never past the cap', () => {
  const oneHour = heliumOfflineCredit({
    ratePerMin: 2, cap: 60, accrued: 0,
    lastSeenMs: 0, nowMs: 60 * 60 * 1000,
  });
  assert.equal(oneHour.credited, 15, '2/min * 60 min / 8');
  const capped = heliumOfflineCredit({
    ratePerMin: 10, cap: 60, accrued: 55,
    lastSeenMs: 0, nowMs: 60 * 60 * 1000,
  });
  assert.equal(capped.accrued, 60, 'never past the cap');
  assert.equal(capped.credited, 5);
});

test('helium: slow path is 1/min; a yellow star is ~1h40m in the hub', () => {
  assert.equal(HELIUM_PASSIVE_PER_MIN, 1);
  assert.equal(passiveMinutesForStar('yellow'), 100);
  assert.equal(passiveMinutesForStar('red-dwarf'), 50);
  assert.equal(passiveMinutesForStar('blue-giant'), 500);
  assert.equal(passiveMinutesForStar('nope'), null);
});

test('helium: each star generates its own helium', () => {
  assert.ok(heliumFromStar('yellow') > 0);
  assert.ok(heliumFromStar('blue-giant') > heliumFromStar('red-dwarf'));
  assert.equal(heliumFromSystem([{ type: 'yellow' }, { type: 'red-dwarf' }]),
    heliumFromStar('yellow') + heliumFromStar('red-dwarf'));
  assert.equal(heliumFromSystem([]), 0);
});

test('helium: the gate to leave the hub — ship AND 650 helium (O star, derived)', () => {
  assert.equal(LEAVE_HUB_HELIUM, 650);
  assert.deepEqual(canLeaveHub({ hasShip: false, helium: 650 }), {
    ok: false, hasShip: false, helium: 650, needed: 650, missingShip: true, missingHelium: 0,
  });
  assert.deepEqual(canLeaveHub({ hasShip: true, helium: 649 }), {
    ok: false, hasShip: true, helium: 649, needed: 650, missingShip: false, missingHelium: 1,
  });
  assert.equal(canLeaveHub({ hasShip: true, helium: 650 }).ok, true);
  assert.equal(canLeaveHub({ hasShip: true, helium: 900 }).ok, true);
});

// ── Fleet / ship building ────────────────────────────────────────

test('fleet: building a ship spends Mars-2 resources and records the build', () => {
  const fleet = emptyFleet();
  assert.equal(ownsAnyShip(fleet), false);
  const built = buildShip(fleet, RICH_WALLET, 'astraeus', 1000);
  assert.ok(!built.error, built.error);
  assert.equal(built.wallet['iron-ore'], 1000 - 500);
  assert.equal(built.wallet.silicon, 1000 - 300);
  assert.equal(built.wallet['titanium-ore'], 1000 - 200);
  assert.equal(built.wallet['water-ice'], 1000 - 150);
  assert.ok(ownsShip(built.fleet, 'astraeus'));
  assert.ok(ownsAnyShip(built.fleet));
  assert.equal(built.fleet.ships[0].builtAtMs, 1000);
  assert.equal(built.fleet.ships[0].builtAt, 'venus-port');
  assert.equal(FLEET_STORAGE_KEY, 'ships:fleet:v1');
});

test('fleet: cannot build without materials, without a known ship, or twice', () => {
  const poor = { 'iron-ore': 1, silicon: 0, 'titanium-ore': 0, 'water-ice': 0 };
  assert.equal(buildShip(emptyFleet(), poor, 'astraeus').error, 'not-enough-materials');
  assert.equal(buildShip(emptyFleet(), RICH_WALLET, 'nope').error, 'unknown-ship');
  const once = buildShip(emptyFleet(), RICH_WALLET, 'ixion-small');
  assert.ok(!once.error);
  assert.equal(buildShip(once.fleet, RICH_WALLET, 'ixion-small').error, 'already-owned');
  // ...but a different version is fine.
  assert.ok(!buildShip(once.fleet, RICH_WALLET, 'ixion-long').error);
});

test('fleet: sanitize drops unknown ships and keeps the rest', () => {
  const clean = sanitizeFleet({ v: 1, ships: [{ shipId: 'astraeus' }, { shipId: 'nope' }, null] });
  assert.equal(clean.ships.length, 1);
  assert.equal(clean.ships[0].shipId, 'astraeus');
  assert.deepEqual(sanitizeFleet(null), { v: 1, ships: [] });
});

// ── Systems ──────────────────────────────────────────────────────

test('systems: the boundary is a threshold — inside cannot create, outside can', () => {
  assert.ok(HUB_BOUNDARY_RADIUS > 0);
  assert.equal(isPastBoundary({ x: 100, y: 0, z: 100 }), false);
  assert.equal(isPastBoundary({ x: 0, y: 0, z: HUB_BOUNDARY_RADIUS + 1 }), true);
  assert.equal(distanceFromHub({ x: 3, y: 4, z: 0 }), 5);
  const inside = createSystem({ position: { x: 10, y: 0, z: 10 }, starType: 'yellow', baseInterior: 'observatory' });
  assert.equal(inside.error, 'inside-boundary');
  assert.equal(createSystem({ position: { x: 2000, y: 0, z: 0 }, starType: 'nope', baseInterior: 'observatory' }).error, 'unknown-star');
  assert.equal(createSystem({ position: { x: 2000, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'nope' }).error, 'unknown-interior');
});

test('systems: a star is born where you are — coordinates are your position', () => {
  const { system, heliumCost } = createSystem({
    position: { x: 2000.4, y: 10, z: -500.6 }, starType: 'yellow',
    baseInterior: 'observatory', ownerId: 'user-1',
  });
  assert.equal(heliumCost, 100);
  assert.deepEqual(system.coordinates, { x: 2000, y: 10, z: -501 });
  assert.equal(system.id, 'sys-2000,10,-501');
  assert.equal(system.stars.length, 1);
  assert.equal(system.stars[0].type, 'yellow');
  assert.equal(system.stars[0].baseInterior, 'observatory');
  assert.equal(system.planets.length, 3, 'first 3 planets seed themselves');
});

test('systems: seeded planets are deterministic from the coordinates', () => {
  const a = seedPlanets({ x: 2000, y: 0, z: 0 });
  const b = seedPlanets({ x: 2000, y: 0, z: 0 });
  const c = seedPlanets({ x: 3000, y: 0, z: 0 });
  assert.deepEqual(a, b, 'same birth position, same planets');
  assert.notDeepEqual(a, c, 'a different position seeds different planets');
  for (const p of a) {
    assert.ok(p.distance > 0 && p.radius > 0 && typeof p.kind === 'string');
  }
  assert.ok(outermostPlanetDistance({ planets: a }) > 0);
});

test('systems: base interiors come from the ecosystem list', () => {
  assert.ok(BASE_INTERIOR_OPTIONS.length > 0);
  for (const interior of BASE_INTERIOR_OPTIONS) assert.ok(isBaseInterior(interior));
  assert.equal(isBaseInterior('nope'), false);
});

test('systems: each extra star pays its own helium and gets its own base', () => {
  const { system } = createSystem({
    position: { x: 2000, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'observatory',
  });
  const twin = addStarToSystem(system, { starType: 'red-dwarf', style: 'twin', baseInterior: 'greenhouse' });
  assert.ok(!twin.error, twin.error);
  assert.equal(twin.heliumCost, 50);
  assert.equal(twin.system.stars.length, 2);
  assert.equal(twin.system.multiStarStyle, 'twin');
  assert.equal(twin.system.stars[1].baseInterior, 'greenhouse');
  assert.notDeepEqual(twin.system.stars[0].offset, twin.system.stars[1].offset);
  const badStyle = addStarToSystem(system, { starType: 'red-dwarf', style: 'triangle', baseInterior: 'greenhouse' });
  assert.equal(badStyle.error, 'style-mismatch', 'triangle needs three stars');
  const third = addStarToSystem(twin.system, { starType: 'blue-giant', style: 'triangle', baseInterior: 'hangar-bay' });
  assert.ok(!third.error, third.error);
  assert.equal(third.heliumCost, 500);
  assert.equal(third.system.stars.length, 3);
});

// ── Share links ──────────────────────────────────────────────────

test('share: coordinates ride the link as a path segment, and the link parses back', () => {
  const { system } = createSystem({
    position: { x: 2000, y: 10, z: -501 }, starType: 'yellow', baseInterior: 'observatory',
  });
  const path = systemSharePath(system);
  assert.equal(path, '/systems/sys-2000%2C10%2C-501?at=2000,10,-501');
  assert.deepEqual(parseSharePath(path), { x: 2000, y: 10, z: -501 });
  assert.deepEqual(parseSharePath('/2000,10,-501/'), { x: 2000, y: 10, z: -501 });
  assert.deepEqual(encodeCoordinates({ x: 1.6, y: -2.4, z: 3 }), '2,-2,3');
  assert.deepEqual(decodeCoordinates('2,-2,3'), { x: 2, y: -2, z: 3 });
  assert.equal(parseSharePath('/not-coords'), null);
  assert.equal(parseSharePath('/'), null);
  assert.equal(parseSharePath(''), null);
  assert.equal(parseSharePath(null), null);
  assert.equal(systemSharePath(null), null);
});

// ── Bookmarks + fast travel ──────────────────────────────────────

test('bookmarks: add, replace, remove — bookmarks carry the coordinates', () => {
  const { system } = createSystem({
    position: { x: 2000, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'observatory',
  });
  const mark = bookmarkFor(system, 'My Yellow Sun');
  assert.deepEqual(mark.coordinates, { x: 2000, y: 0, z: 0 });
  assert.equal(mark.label, 'My Yellow Sun');
  let store = addBookmark({ v: 1, bookmarks: [] }, mark);
  assert.equal(store.bookmarks.length, 1);
  store = addBookmark(store, bookmarkFor(system, 'Renamed'));
  assert.equal(store.bookmarks.length, 1, 're-bookmarking replaces');
  assert.equal(store.bookmarks[0].label, 'Renamed');
  store = removeBookmark(store, system.id);
  assert.equal(store.bookmarks.length, 0);
  assert.equal(bookmarkFor(null), null);
});

test('fast travel: the whole ship arrives parked at the system edge', () => {
  const { system } = createSystem({
    position: { x: 2000, y: 0, z: 0 }, starType: 'yellow', baseInterior: 'observatory',
  });
  const arrival = fastTravelArrival(bookmarkFor(system), system);
  assert.equal(arrival.parkedAt, 'edge');
  assert.equal(arrival.systemId, system.id);
  // Parked beyond the outermost planet's orbit plus clearance.
  const outer = outermostPlanetDistance(system);
  assert.ok(arrival.parkDistance >= outer + EDGE_PARK_CLEARANCE - 1e-9);
  const dist = Math.hypot(
    arrival.parkPosition.x - system.coordinates.x,
    arrival.parkPosition.y - system.coordinates.y,
    arrival.parkPosition.z - system.coordinates.z,
  );
  assert.ok(Math.abs(dist - arrival.parkDistance) < 1e-6, 'parked exactly at the edge distance');
  assert.equal(fastTravelArrival(null, system), null);
  assert.equal(fastTravelArrival({ systemId: 'x' }, system), null);
});
