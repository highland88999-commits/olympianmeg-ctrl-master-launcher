// lib/entrance-sequence.js — State machine for the Nexus entrance: two videos, sequential.
//
// (Dec 4, 2026 — Merlin) The hub intro plays two videos back to back:
//   1. the welcome montage (landscape, 60 s)
//   2. the Earth 2 + Sonic video (portrait, 60.4 s)
// Both are skippable: skipping the first advances to the second; skipping
// the second ends the intro. This replaces the old ~11 s code cinematic
// (broadcast static → podium "We don't launch it—" → signal hijack →
// masked commander "We DROP it." → satellite drop) — see
// components/EntranceSequence.jsx. The video files live under
// public/videos/hub-intro/ and are referenced here so the component and
// the tests share one source of truth.
//
// This module is pure logic + localStorage persistence so it can be tested
// headlessly. The React component drives the machine with video events
// (ended / error / skip) and renders each video.
//
// Skip policy (DELIBERATE CHANGE from the old rule — see STATE.md):
// an explicit skip on video 1 is a "next", not a bail-out — it advances
// to video 2 and does NOT persist the skip flag. Only skipping video 2
// (the point the user actually bails on the intro) persists
// `nexus_intro_skip_v1`, so the intro never auto-plays again. Watching
// both videos through persists nothing — only an explicit bail does.
// Replay is always available from the hub UI.
//
// Reduced motion: the old code cinematic played a compressed 0.35x cut
// for prefers-reduced-motion. Real videos cannot be time-compressed, so
// they play at natural speed for everyone; the `fast` option is accepted
// for API compatibility but is a no-op for video phases. A reduced-motion
// user can still skip with one tap, and skipping video 2 persists the
// flag so it never auto-plays again.

export const INTRO_SKIP_KEY = 'nexus_intro_skip_v1';

// The intro sequence. durationMs is each video's nominal length — the
// component advances on the video's own ended/error events, not on a
// timer, so these are the expected lengths, not a pacing budget.
export const PHASES = [
  { id: 'video1', src: '/videos/hub-intro/welcome-montage.mp4', durationMs: 60000 },
  { id: 'video2', src: '/videos/hub-intro/earth2-sonic.mp4', durationMs: 60400 },
];

export const TOTAL_DURATION_MS = PHASES.reduce((sum, p) => sum + p.durationMs, 0);

function safeGet(storage) {
  try {
    return storage ? storage.getItem(INTRO_SKIP_KEY) : null;
  } catch {
    return null; // private mode / denied storage: behave as "not skipped"
  }
}

function safeSet(storage) {
  try {
    if (storage) storage.setItem(INTRO_SKIP_KEY, '1');
  } catch {
    // storage unavailable: skip just ends the intro for this session
  }
}

/**
 * createEntranceMachine(storage, opts)
 * storage: a localStorage-like { getItem, setItem } or null.
 * opts.fast: accepted for compatibility — a no-op for video phases
 *   (real videos play at natural speed; see the header note).
 *
 * States: 'idle' → 'playing' → 'done'
 * End reasons: 'completed' (both videos watched through) |
 *   'skipped' (user bailed on video 2)
 */
export function createEntranceMachine(storage, opts = {}) {
  // Accepted, intentionally unused: video phases cannot be compressed.
  void opts;

  let status = 'idle';
  let index = 0;
  let reason = null;

  const machine = {
    /** True when the intro should auto-play on entrance (no skip on record). */
    shouldAutoPlay() {
      return safeGet(storage) !== '1';
    },

    /** Begin (or restart) the sequence. Returns a snapshot. */
    start() {
      status = 'playing';
      index = 0;
      reason = null;
      return machine.snapshot();
    },

    /** Current phase id, or null when not playing. */
    phase() {
      return status === 'playing' ? PHASES[index].id : null;
    },

    /** Nominal length of the current video (ms). Informational: the
     * component advances on the video's ended/error events, not a timer. */
    phaseDurationMs() {
      if (status !== 'playing') return 0;
      return PHASES[index].durationMs;
    },

    /** Move to the next video; completes the sequence at the end. */
    advance() {
      if (status !== 'playing') return machine.snapshot();
      index += 1;
      if (index >= PHASES.length) {
        status = 'done';
        reason = 'completed';
      }
      return machine.snapshot();
    },

    /**
     * User bailed.
     * - On video 1: advance to video 2 WITHOUT persisting the flag —
     *   a skip there is a "next", not a bail-out.
     * - On video 2 (or when not playing): end immediately AND persist
     *   the skip preference, as the old intro's skip always did.
     */
    skip() {
      if (status === 'done' && reason === 'skipped') return machine.snapshot();
      if (status === 'playing' && index === 0) {
        index = 1;
        return machine.snapshot();
      }
      status = 'done';
      reason = 'skipped';
      safeSet(storage);
      return machine.snapshot();
    },

    /** Manual replay from the hub: restart, but never clear the skip flag. */
    replay() {
      return machine.start();
    },

    snapshot() {
      return {
        status,
        phase: machine.phase(),
        reason,
        phaseIndex: index,
        phaseCount: PHASES.length,
      };
    },

    totalDurationMs() {
      return TOTAL_DURATION_MS;
    },
  };

  return machine;
}
