// lib/colosseum/spawn-roster.js
// Merlin, Dec 23 2026: "Turn this into a 3d world. Replace the
// characters that spawn with characters from our character list.
// Wrap the world and make it epic" (the Colosseum).
//
// Every fighter who spawns in the pit is now drawn from the shared
// character list (lib/characters/embodiment.js — the same roster
// pickers render), never a generic procedural gladiator. Only
// characters whose model is actually available spawn, so nobody
// arrives as an invisible or placeholder body. The draw is a
// seeded shuffle: a bout fields a fresh, varied card, nobody
// repeats while the pool lasts, and nobody already standing in
// the pit (or excluded — the player's own character, the chosen
// champion) is drawn again.

import { listEmbodiments, getEmbodiment } from '../characters/embodiment.js';

/** Spawnable roster: model available and hosted. */
export function spawnableCharacters() {
  return listEmbodiments().filter((e) => e.available && e.glbUrl);
}

/** Small deterministic PRNG so a bout's card is reproducible. */
export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A shuffled draw deck over the spawnable roster.
 * next(activeIds, excludeIds) returns the next character record
 * not currently active and not excluded; when the deck runs dry
 * it reshuffles (still honouring active/excluded), so an endless
 * arena never runs out of fighters and never fields a duplicate
 * of someone already in the pit.
 */
export class SpawnDeck {
  constructor(seed = Date.now(), pool = spawnableCharacters()) {
    this.pool = [...pool];
    this.rand = mulberry32(seed);
    this.deck = [];
    this.reshuffle();
  }

  reshuffle() {
    this.deck = [...this.pool];
    for (let i = this.deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rand() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
  }

  next(activeIds = [], excludeIds = []) {
    const blocked = new Set([...activeIds, ...excludeIds].filter(Boolean));
    for (let pass = 0; pass < 2; pass += 1) {
      const idx = this.deck.findIndex((e) => !blocked.has(e.id));
      if (idx >= 0) return this.deck.splice(idx, 1)[0];
      this.reshuffle();
    }
    // Pool smaller than the blocked set (never with the real
    // roster): fall back to any spawnable not excluded.
    return this.pool.find((e) => !excludeIds.includes(e.id)) || this.pool[0] || null;
  }
}

/** Display name for a spawned character id. */
export function spawnCharacterName(characterId) {
  const e = getEmbodiment(characterId);
  return e ? e.name : 'Gladiator';
}
