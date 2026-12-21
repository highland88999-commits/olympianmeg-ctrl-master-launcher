// stateMachine.js — pure interaction state machine for Camelot
// (Merlin, Dec 19-20 2026: open world; click the hilt in the
// stone and the ceremony scene plays — walk up, grab, pull the
// sword free, walk to the knights, Arthur knights you Defender
// of Camelot and all its subsidiaries).
// No DOM, no three.js: fully unit-testable in Node.
//
// Flow: exploring/at-stone --beginCeremony('full')--> ceremony
//       --ceremonyDone--> knighted
//       knighted --beginCeremony('reclaim')--> ceremony
//       --ceremonyDone--> knighted (short pull, no re-knighting)
// The ceremony clock itself lives in lib/excalibur/ceremony.js;
// this machine only owns which interaction state the page is in.
// A traveller who arrives already knighted starts in `knighted`.

export const STATES = Object.freeze({
  EXPLORING: 'exploring',
  AT_STONE: 'at-stone',
  CEREMONY: 'ceremony',
  KNIGHTED: 'knighted',
});

export function createMachine({ knighted = false } = {}) {
  let state = knighted ? STATES.KNIGHTED : STATES.EXPLORING;
  let ceremonyKind = null;

  function set(next) {
    state = next;
    return state;
  }

  return {
    getState: () => state,
    getCeremonyKind: () => ceremonyKind,

    // The walker stepped into / out of pull range of the stone
    // (drives the PULL orb; the hilt itself is clickable from
    // wherever it can be seen — the scene walks you up).
    setNearStone(near) {
      if (state === STATES.EXPLORING && near) return set(STATES.AT_STONE);
      if (state === STATES.AT_STONE && !near) return set(STATES.EXPLORING);
      return state;
    },

    // Hilt clicked (or PULL orb tapped). Full ceremony only for
    // the unknighted; reclaim only for a knight. Anything else
    // is a no-op — the scene can never double-start.
    beginCeremony(kind = 'full') {
      if (kind === 'reclaim') {
        if (state !== STATES.KNIGHTED) return state;
      } else if (state !== STATES.EXPLORING && state !== STATES.AT_STONE) {
        return state;
      }
      ceremonyKind = kind === 'reclaim' ? 'reclaim' : 'full';
      return set(STATES.CEREMONY);
    },

    // The ceremony scene finished (or was skipped): knighted,
    // sword in the backpack either way.
    ceremonyDone() {
      if (state === STATES.CEREMONY) {
        ceremonyKind = null;
        return set(STATES.KNIGHTED);
      }
      return state;
    },

    // Arrived (or became) knighted outside the ceremony flow —
    // e.g. the backpack sync lands after mount holding the sword.
    markKnighted() {
      if (state === STATES.CEREMONY) return state;
      return set(STATES.KNIGHTED);
    },

    reset() {
      ceremonyKind = null;
      return set(STATES.EXPLORING);
    },
  };
}
