// lib/music/player-state.js
// One source of truth helpers for playback state (Dec 28, 2026 phone
// footage: NOW PLAYING row vs bottom bar mismatch, wrong play/pause
// icon, tracks advancing/skipping on their own).
//
// The playback ENGINE (lib/music/playback.js) owns how a track sounds
// and reports { playing, track, candidate, position, duration }. The
// hosts (/music page, site radio) own the queue. Every host bug in
// the footage came from a second writer racing the engine:
//   - a Spotify Embed playback_update listener writing `playing` and
//     advancing the queue even when the embed was not the transport
//     playing (and firing again on every repeated end update), and
//   - an "ended" event and a manual Next landing together, each
//     advancing once, so a track was skipped.
// These pure helpers are the single gate both hosts route through.

// True when an engine onState payload describes a track the host no
// longer has selected. Stale payloads (a slow candidate resolve, an
// SDK poll, a timeupdate from the previous track) must never flip
// the play/pause icon or position of the track now on screen.
// A payload with no track (stop / total failure) is never stale:
// it is the engine saying nothing is playing.
export function isStaleEngineState(currentId, payload) {
  if (!payload || !payload.track) return false;
  if (!currentId) return true;
  return payload.track.id !== currentId;
}

// The advance gate: exactly one advance per selected track, whether
// it comes from the track ending naturally or the user tapping Next.
//   select(id)        — a new track became current (new generation).
//   claim(kind, id)   — kind 'ended' | 'next'; returns true for the
//                       first claim for the selected track, false for
//                       every later one (the ended+next race, a
//                       repeated embed end update, a double-fired
//                       ended). A claim naming a different track than
//                       the selected one is stale and always false.
// A manual Next that lands within `raceWindowMs` AFTER an 'ended'
// advance selected the next track is the same race seen from the
// other side (the tap was aimed at the track that just ended), so
// it is swallowed too. Deliberate fast double-skips slower than the
// window still work; the window only eats taps that arrive while
// the ended advance is still landing.
export function createAdvanceGate({ raceWindowMs = 700 } = {}) {
  let selectedId = null;
  let claimedFor = null;
  let lastEndedAdvanceAt = -Infinity;
  return {
    select(id) {
      selectedId = id || null;
      if (claimedFor !== selectedId) claimedFor = null;
    },
    claim(kind, id, now = Date.now()) {
      if (!selectedId) return false;
      if (id && id !== selectedId) return false; // stale ended/next
      if (claimedFor === selectedId) return false; // already advanced
      if (kind === 'next' && now - lastEndedAdvanceAt < raceWindowMs) {
        return false; // tap aimed at the track that just ended
      }
      claimedFor = selectedId;
      if (kind === 'ended') lastEndedAdvanceAt = now;
      return true;
    },
    // A fresh explicit play (row tap, queue tap) re-arms the gate for
    // that track even if an advance was already claimed for it.
    reset(id) {
      selectedId = id || null;
      claimedFor = null;
    },
    get selectedId() { return selectedId; },
  };
}

// A Spotify Embed playback_update is a natural end only when the
// embed was playing and is now paused at (within 1.5 s of) the end.
// Callers must still check the embed is the engine's current
// transport (engine.reportSpotifyEmbedState does) and claim the
// advance through the gate — this predicate alone, wired straight
// to setPlaying + stepForward, is what skipped tracks.
export function isSpotifyEmbedEnd(data, wasPlaying) {
  if (!data || data.isPaused !== true || !wasPlaying) return false;
  const pos = Number(data.position);
  const dur = Number(data.duration);
  return Number.isFinite(pos) && Number.isFinite(dur) && dur > 0 && pos >= dur - 1500;
}
