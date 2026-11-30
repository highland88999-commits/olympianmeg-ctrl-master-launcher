// lib/monopoly/table.js — pure helpers for the player's table below the board.
// The table shows the acting player's holdings as cards: owned properties,
// mortgaged properties, the houses/hotels pile, and Get Out of Jail Free cards.
// Pure so node tests can import it directly; the page renders it.

import { BOARD, HOUSES_TOTAL, HOTELS_TOTAL, houseLevel, isMortgaged, playerProperties } from './engine.js';

// Houses and hotels still in the bank's pile (upper left of the table).
// houseLevel is 0..4 houses, 5 = hotel.
export function availableBuildings(game) {
  let housesBuilt = 0;
  let hotelsBuilt = 0;
  for (let i = 0; i < BOARD.length; i++) {
    const lvl = houseLevel(game, i);
    if (lvl === 5) hotelsBuilt += 1;
    else if (lvl > 0) housesBuilt += lvl;
  }
  return {
    houses: Math.max(0, HOUSES_TOTAL - housesBuilt),
    hotels: Math.max(0, HOTELS_TOTAL - hotelsBuilt),
    housesBuilt,
    hotelsBuilt,
  };
}

// The table owner's cards, split into live cards and mortgaged cards.
// playerProperties returns every owned space (properties, railroads,
// utilities), sorted by board position.
export function tableCards(game, pid) {
  const owned = playerProperties(game, pid);
  return {
    owned: owned.filter((i) => !isMortgaged(game, i)),
    mortgaged: owned.filter((i) => isMortgaged(game, i)),
  };
}
