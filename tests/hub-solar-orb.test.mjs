// Hub solar orb menu (Merlin, Dec 15, 2026): direct-link orb on
// the hub -> Create Solar System / Mars 2 ship resources /
// Jupiter 1 helium / Go to Ship, with the invisibly-collapsed
// ship submenu when the fleet holds more than one ship.
// Run: node tests/hub-solar-orb.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SOLAR_ORB_OPTIONS, GO_TO_SHIP_EVENT, solarOrbOption,
  shipMenuEntries, goToShipAction, shipCostLine, createGateLine,
} from '../lib/hub/solar-orb-menu.js';
import { canLeaveHub } from '../lib/ships/helium.js';

const fleet = (...ids) => ({ v: 1, ships: ids.map((shipId) => ({ shipId })) });

test('four options, create primary, mining routes exact', () => {
  assert.deepEqual(SOLAR_ORB_OPTIONS.map((o) => o.id),
    ['create', 'mars-2', 'jupiter-1', 'ship']);
  assert.equal(solarOrbOption('mars-2').route, '/mars-2');
  assert.equal(solarOrbOption('jupiter-1').route, '/jupiter-1');
  assert.match(solarOrbOption('mars-2').sub, /ship resources/i);
  assert.match(solarOrbOption('jupiter-1').sub, /helium/i);
});

test('go to ship: signed out / none / one / many', () => {
  assert.equal(goToShipAction({ signedIn: false, fleet: fleet('placeus') }).kind, 'sign-in');
  assert.equal(goToShipAction({ signedIn: true, fleet: fleet() }).kind, 'no-ship');
  const one = goToShipAction({ signedIn: true, fleet: fleet('placeus') });
  assert.equal(one.kind, 'board');
  assert.equal(one.shipId, 'placeus');
  const many = goToShipAction({ signedIn: true, fleet: fleet('placeus', 'astraeus', 'ixion-long') });
  assert.equal(many.kind, 'submenu');
  assert.deepEqual(many.entries.map((e) => e.shipId), ['placeus', 'astraeus', 'ixion-long']);
});

test('ship entries drop unknowns and duplicates, keep names', () => {
  const entries = shipMenuEntries(fleet('placeus', 'nope', 'placeus', 'ixion-small'));
  assert.deepEqual(entries.map((e) => e.shipId), ['placeus', 'ixion-small']);
  assert.equal(entries[0].label, 'Placeus');
  assert.match(entries[1].sub, /Ixion/);
  assert.deepEqual(shipMenuEntries(null), []);
});

test('cost line is canon only', () => {
  assert.equal(shipCostLine(), '500 iron · 300 silicon · 200 titanium · 150 water-ice');
});

test('create gate line honest in every state', () => {
  assert.match(createGateLine({ signedIn: false }), /sign in/i);
  assert.match(createGateLine({ signedIn: true, gate: canLeaveHub({ hasShip: true, helium: 500 }) }), /ready/i);
  assert.match(createGateLine({ signedIn: true, gate: canLeaveHub({ hasShip: false, helium: 500 }) }), /built ship/i);
  assert.match(createGateLine({ signedIn: true, gate: canLeaveHub({ hasShip: true, helium: 120 }) }), /120 of 500/);
  assert.match(createGateLine({ signedIn: true, gate: canLeaveHub({ hasShip: false, helium: 0 }) }), /ship \+ 500 helium/i);
});

test('wiring: orb always on hub, menu, event boarding', () => {
  const suite = readFileSync(new URL('../components/solar/SolarSuite.jsx', import.meta.url), 'utf8');
  assert.ok(!suite.includes('if (!pastBoundary && !open) return null'),
    'boundary gate removed — orb is the hub direct link');
  assert.ok(suite.includes('data-testid="hub-solar-orb"'));
  assert.ok(suite.includes('GO_TO_SHIP_EVENT'));
  assert.ok(suite.includes('loadFleet()'), 'fleet read on tap');
  const scene = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
  assert.ok(scene.includes(`'${GO_TO_SHIP_EVENT}'`), 'HomeScene boards on the event');
  assert.ok(scene.includes('onBoardShip(shipId)'));
  const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
  assert.ok(page.includes('HUB SOLAR ORB'));
  assert.ok(!page.includes('(user || cloudOffline) && (appState === \'hub_freeroam\' || appState === \'on_glider\' || appState === \'on_bike\') && !showEarthVehicleSelect && (\n        <SolarSuite'),
    'signed-out hub still shows the orb');
});
