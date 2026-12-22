// Monsterverse is a tower floor (Merlin Dec 21 2026: "Monsterverse
// isn't a floor apparently"). The Monsterverse world itself is the
// Hollow Earth (/hollow-earth, "Olympian Monsterverse"); Floor 70
// now carries the Monsterverse name everywhere a user looks —
// directory search, elevator picker, hall sign/guide — and its
// centre portal leads to the actual world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { floorName, searchDirectory, roomsOnFloor } from '../lib/skyscraper/tower-directory.js';
import { hallTheme, hallPortals } from '../lib/skyscraper/tower-halls.js';
import { elevatorDestinations, searchDestinations } from '../lib/skyscraper/elevator.js';

test('Floor 70 is the Monsterverse floor', () => {
  assert.equal(floorName(70), 'Monsterverse');
});

test('directory search finds Monsterverse on Floor 70 -> /hollow-earth', () => {
  const hits = searchDirectory('monsterverse');
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].floor, 70);
  assert.equal(hits[0].name, 'Monsterverse');
  assert.equal(hits[0].route, '/hollow-earth');
});

test('Hollow Earth name still finds the same world', () => {
  const hits = searchDirectory('hollow earth');
  assert.ok(hits.some((h) => h.route === '/hollow-earth'));
});

test('centre portal of Floor 70 is Monsterverse -> /hollow-earth', () => {
  // TowerHall/NexusEngine: centre portal = first portal on the floor.
  const portals = hallPortals(70);
  assert.equal(portals[0].name, 'Monsterverse');
  assert.equal(portals[0].route, '/hollow-earth');
  assert.equal(roomsOnFloor(70)[0].name, 'Monsterverse');
  // No duplicate portal frames for the same route.
  assert.equal(portals.filter((p) => p.route === '/hollow-earth').length, 1);
});

test('elevator picker lists and searches Floor 70 Monsterverse', () => {
  const dest = elevatorDestinations(0).find((d) => d.floor === 70);
  assert.equal(dest.name, 'Monsterverse');
  assert.match(dest.label, /FLOOR 70 · MONSTERVERSE/);
  assert.ok(searchDestinations('monsterverse', 0).some((d) => d.floor === 70));
});

test('Floor 70 hall wears Monsterverse wraps, not the Apollo fallback', () => {
  const theme = hallTheme(70);
  assert.equal(theme.name, 'Monsterverse');
  assert.equal(theme.sky, '/textures/ar/monster-backdrop.jpg');
  assert.equal(theme.ground, '/textures/ar/monster-ground.webp');
  assert.match(theme.guideLine, /Monsterverse floor/);
});
