// tests/monopoly-table.test.mjs — the player's table helpers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, createGame, HOUSES_TOTAL, HOTELS_TOTAL } from '../lib/monopoly/engine.js';
import { availableBuildings, tableCards } from '../lib/monopoly/table.js';

function freshGame() {
  return createGame(4, 12345, ['You']);
}

test('table: a fresh game has the full houses/hotels pile', () => {
  const g = freshGame();
  const b = availableBuildings(g);
  assert.equal(b.houses, HOUSES_TOTAL);
  assert.equal(b.hotels, HOTELS_TOTAL);
  assert.equal(b.houses, 32);
  assert.equal(b.hotels, 12);
  assert.equal(b.housesBuilt, 0);
  assert.equal(b.hotelsBuilt, 0);
});

test('table: built houses and a hotel come out of the pile', () => {
  const g = freshGame();
  g.houses = { 1: 2, 3: 4, 6: 5 }; // 2 houses + 4 houses + 1 hotel
  const b = availableBuildings(g);
  assert.equal(b.houses, 32 - 6);
  assert.equal(b.hotels, 12 - 1);
  assert.equal(b.housesBuilt, 6);
  assert.equal(b.hotelsBuilt, 1);
});

test('table: cards split owned vs mortgaged, in board order', () => {
  const g = freshGame();
  g.ownership = { 1: 0, 3: 0, 5: 0, 6: 1, 39: 0 };
  g.mortgaged = { 3: true };
  const cards = tableCards(g, 0);
  assert.deepEqual(cards.owned, [1, 5, 39]);
  assert.deepEqual(cards.mortgaged, [3]);
  const other = tableCards(g, 1);
  assert.deepEqual(other.owned, [6]);
  assert.deepEqual(other.mortgaged, []);
});

test('table: a player with nothing has an empty table', () => {
  const g = freshGame();
  const cards = tableCards(g, 0);
  assert.deepEqual(cards.owned, []);
  assert.deepEqual(cards.mortgaged, []);
  assert.equal(BOARD.length, 40);
});
