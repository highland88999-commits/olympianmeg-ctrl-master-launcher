// app/guillotine/headGame.js — "Head Chop" game logic, pure and
// unit-testable (no DOM, no three.js).
//
// Playful, not gore-heavy: your cartoon head goes in the lunette,
// the blade is winched up, and at a moment you cannot predict it
// drops. Yank your head out in the reaction window and you escape
// with points; too slow and — pop! — your head hops off, rolls
// around looking dizzy, and respawns back on your neck with a
// springy pop so the next round can start. Yank before the blade
// even moves and you flinch: the round resets, streak lost.
//
// Rewards are DERIVED from score and FLAGGED by the end screen
// (lib/games/end-screen.js) — nothing here grants anything.

export const HEAD_PHASES = Object.freeze({
  READY: 'ready', // head in, blade up, waiting for the player to start
  WAITING: 'waiting', // blade will drop at an unknown moment
  FALLING: 'falling', // blade dropping — yank NOW
  ESCAPED: 'escaped', // celebration pause
  CHOPPED: 'chopped', // head off, respawn countdown running
  FLINCHED: 'flinched', // yanked too soon, round resets
  DONE: 'done',
});

export const HEAD_GAME = Object.freeze({
  rounds: 10,
  respawnSeconds: 1.8,
  celebrateSeconds: 1.3,
  flinchSeconds: 1.1,
  // Reaction window shrinks as rounds climb: 0.60s -> 0.34s.
  windowStart: 0.6,
  windowEnd: 0.34,
  // Unknown delay before the drop: 1.1s..3.4s.
  delayMin: 1.1,
  delayMax: 3.4,
});

export function reactionWindow(round, rounds = HEAD_GAME.rounds) {
  const t = rounds <= 1 ? 1 : Math.min(1, Math.max(0, (round - 1) / (rounds - 1)));
  return HEAD_GAME.windowStart + (HEAD_GAME.windowEnd - HEAD_GAME.windowStart) * t;
}

export function createHeadGame({ rounds = HEAD_GAME.rounds, rng = Math.random } = {}) {
  let phase = HEAD_PHASES.READY;
  let round = 1;
  let delay = 0; // seconds until the blade drops (WAITING)
  let windowLeft = 0; // reaction seconds left (FALLING)
  let phaseTimer = 0;
  let escapes = 0;
  let chops = 0;
  let flinches = 0;
  let streak = 0;
  let bestStreak = 0;
  let score = 0;
  let lastResult = null; // 'escaped' | 'chopped' | 'flinched'
  let lastPoints = 0;
  let fastestYank = null; // seconds after the drop began

  function armRound() {
    delay = HEAD_GAME.delayMin + rng() * (HEAD_GAME.delayMax - HEAD_GAME.delayMin);
    windowLeft = reactionWindow(round, rounds);
    phaseTimer = 0;
  }

  function finishRound(result, points) {
    lastResult = result;
    lastPoints = points;
    score += points;
    phaseTimer = 0;
    phase =
      result === 'escaped'
        ? HEAD_PHASES.ESCAPED
        : result === 'chopped'
          ? HEAD_PHASES.CHOPPED
          : HEAD_PHASES.FLINCHED;
  }

  return {
    getState: () => ({
      phase, round, rounds, escapes, chops, flinches,
      streak, bestStreak, score, lastResult, lastPoints, fastestYank,
      windowLeft, windowTotal: reactionWindow(round, rounds),
      respawnLeft: phase === HEAD_PHASES.CHOPPED
        ? Math.max(0, HEAD_GAME.respawnSeconds - phaseTimer)
        : 0,
    }),

    /** Player puts their head in and starts the round. */
    start() {
      if (phase !== HEAD_PHASES.READY) return phase;
      armRound();
      phase = HEAD_PHASES.WAITING;
      return phase;
    },

    /** The big YANK orb. Returns what happened. */
    yank() {
      if (phase === HEAD_PHASES.WAITING) {
        flinches += 1;
        streak = 0;
        finishRound('flinched', 0);
        return 'flinched';
      }
      if (phase === HEAD_PHASES.FALLING) {
        const windowTotal = reactionWindow(round, rounds);
        const reaction = windowTotal - windowLeft;
        if (fastestYank == null || reaction < fastestYank) fastestYank = reaction;
        escapes += 1;
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
        // 100 base + up to 100 speed bonus + 10 per streak link.
        const points = 100 + Math.round(100 * (windowLeft / windowTotal)) + (streak - 1) * 10;
        finishRound('escaped', points);
        return 'escaped';
      }
      return null;
    },

    /**
     * Advance time. Returns events: 'drop' (blade released),
     * 'chopped' (window ran out), 'respawned', 'round' (next round
     * ready), 'done'.
     */
    update(dt) {
      const events = [];
      const safeDt = Math.max(0, Math.min(dt, 0.1));
      if (phase === HEAD_PHASES.WAITING) {
        delay -= safeDt;
        if (delay <= 0) {
          phase = HEAD_PHASES.FALLING;
          windowLeft = reactionWindow(round, rounds);
          events.push('drop');
        }
      } else if (phase === HEAD_PHASES.FALLING) {
        windowLeft -= safeDt;
        if (windowLeft <= 0) {
          chops += 1;
          streak = 0;
          // Bravery points: you stayed. Playful, still progress.
          finishRound('chopped', 25);
          events.push('chopped');
        }
      } else if (
        phase === HEAD_PHASES.ESCAPED ||
        phase === HEAD_PHASES.CHOPPED ||
        phase === HEAD_PHASES.FLINCHED
      ) {
        phaseTimer += safeDt;
        const hold =
          phase === HEAD_PHASES.CHOPPED
            ? HEAD_GAME.respawnSeconds
            : phase === HEAD_PHASES.ESCAPED
              ? HEAD_GAME.celebrateSeconds
              : HEAD_GAME.flinchSeconds;
        if (phaseTimer >= hold) {
          if (phase === HEAD_PHASES.CHOPPED) events.push('respawned');
          if (phase === HEAD_PHASES.FLINCHED) {
            // Same round again — flinching costs the streak, not the round.
            phase = HEAD_PHASES.READY;
            events.push('round');
          } else if (round >= rounds) {
            phase = HEAD_PHASES.DONE;
            events.push('done');
          } else {
            round += 1;
            phase = HEAD_PHASES.READY;
            events.push('round');
          }
        }
      }
      return events;
    },

    /** Victory = escaped at least half the rounds. */
    outcome() {
      return escapes * 2 >= rounds ? 'victory' : 'defeat';
    },

    reset() {
      phase = HEAD_PHASES.READY;
      round = 1;
      escapes = 0;
      chops = 0;
      flinches = 0;
      streak = 0;
      bestStreak = 0;
      score = 0;
      lastResult = null;
      lastPoints = 0;
      fastestYank = null;
      phaseTimer = 0;
      return phase;
    },
  };
}
