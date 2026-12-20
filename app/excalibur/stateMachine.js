// stateMachine.js — pure interaction state machine for Camelot
// (Merlin, Dec 19 2026: open world, pull the sword, get knighted).
// No DOM, no three.js: fully unit-testable in Node.
//
// Flow: exploring --(near stone)--> atStone --beginPull--> pulling
//       --worthiness reaches 1--> ceremony --ceremonyDone--> knighted
// Worthiness builds while the PULL orb is held, decays on release;
// decaying to zero returns to atStone. A traveller who arrives
// already knighted starts in `knighted` (the stone stands empty;
// RECLAIM is a page-level grant, not a state here).

import { PULL_HOLD_SECONDS } from '../../lib/excalibur/core.js';

export const STATES = Object.freeze({
  EXPLORING: 'exploring',
  AT_STONE: 'at-stone',
  PULLING: 'pulling',
  CEREMONY: 'ceremony',
  KNIGHTED: 'knighted',
});

// Seconds of continuous holding to draw the sword; seconds for
// full decay on release (the old cinematic's numbers, kept).
export const HOLD_SECONDS = PULL_HOLD_SECONDS;
export const DECAY_SECONDS = 8;

export function createMachine({ knighted = false } = {}) {
  let state = knighted ? STATES.KNIGHTED : STATES.EXPLORING;
  let worthiness = knighted ? 1 : 0;

  function set(next) {
    state = next;
    return state;
  }

  return {
    getState: () => state,
    getWorthiness: () => worthiness,

    // The walker stepped into / out of pull range of the stone.
    setNearStone(near) {
      if (state === STATES.EXPLORING && near) return set(STATES.AT_STONE);
      if (state === STATES.AT_STONE && !near) return set(STATES.EXPLORING);
      return state;
    },

    // PULL orb pressed while standing at the stone.
    beginPull() {
      if (state === STATES.AT_STONE) {
        worthiness = 0;
        return set(STATES.PULLING);
      }
      return state;
    },

    // Called every frame while pulling. `holding` = orb still held.
    // Returns the new state (ceremony at full worthiness, back to
    // atStone when worthiness decays away).
    update(dt, holding) {
      if (state !== STATES.PULLING) return state;
      const safeDt = Math.max(0, Math.min(dt, 0.1));
      if (holding) {
        worthiness = Math.min(1, worthiness + safeDt / HOLD_SECONDS);
        if (worthiness >= 1) return set(STATES.CEREMONY);
      } else {
        worthiness = Math.max(0, worthiness - safeDt / DECAY_SECONDS);
        if (worthiness <= 0) return set(STATES.AT_STONE);
      }
      return state;
    },

    // The knighting ceremony finished (sword risen, knights knelt).
    ceremonyDone() {
      if (state === STATES.CEREMONY) return set(STATES.KNIGHTED);
      return state;
    },

    // Arrived (or became) knighted outside the pull flow — e.g.
    // the backpack sync lands after mount and holds the sword.
    markKnighted() {
      worthiness = 1;
      return set(STATES.KNIGHTED);
    },

    reset() {
      worthiness = 0;
      return set(STATES.EXPLORING);
    },
  };
}
