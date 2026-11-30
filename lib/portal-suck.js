// lib/portal-suck.js — stall watchdog for PortalSuckOverlay (pure, node-tested).
//
// The overlay mounts a fresh <video> for the portal clip. On a real phone
// that element can sit on its first frame forever: autoplay never starts
// playback under load, and the safety timer (video length + 5 s) is too slow
// to notice a frozen frame. The overlay ticks this decision every ~500 ms
// and acts on it:
//   'wait'   — playback is advancing (or has only just started); do nothing.
//   'play'   — playback should be running but is not (or has stalled
//              briefly): call video.play() again to kick it.
//   'engage' — the video cannot advance at all: engage travel anyway, so a
//              stalled clip never strands the user on a frozen frame.
//
// The component owns the clock: `lastAdvanceAtMs` is the last time
// currentTime advanced (a timeupdate) OR the last time it kicked play() —
// either one restarts the stall window, so a kick gets a fair chance before
// the watchdog gives up on the clip.
export function stallDecision({
  mountedAtMs,
  lastAdvanceAtMs,
  currentTime,
  paused,
  ended,
  nowMs,
}) {
  if (ended) return 'engage';
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const mountedAt = Number.isFinite(mountedAtMs) ? mountedAtMs : 0;
  const lastAdvance = Number.isFinite(lastAdvanceAtMs) ? lastAdvanceAtMs : mountedAt;
  const t = Number.isFinite(currentTime) ? currentTime : 0;
  const isPaused = !!paused;
  if (t > 0.05) {
    // Playback started, then stopped advancing.
    if (now - lastAdvance > 4000) return 'engage';
    if (now - lastAdvance > 2000) return 'play';
    return 'wait';
  }
  // Playback never started (still on the first frame).
  if (isPaused && now - mountedAt > 4000) {
    if (now - mountedAt > 9000) return 'engage';
    return 'play';
  }
  return 'wait';
}
