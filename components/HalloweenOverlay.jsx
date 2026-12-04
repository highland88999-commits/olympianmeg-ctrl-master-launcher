'use client';

// Halloween 2026 greeting overlay (Merlin, 2026-10-29):
// the year-01 Halloween video plays ONCE through, with sound, as a
// fullscreen overlay before anything else loads — then the app continues
// its usual process. Active only on Halloween, Oct 31, 2026.
//
// FIXED Dec 4, 2026 (the local-date lesson of the Nov 27 Thanksgiving
// bug): the window used to be fixed absolute-UTC (Oct 30 10:00Z -> Nov 1
// 15:33Z, "Halloween across all timezones"), which stays open into the
// next local day — so the wrong video can play on the morning of the
// changeover. A UTC window can never end exactly on a local date for
// every viewer. The window is now the viewer's LOCAL date (see
// lib/seasonal/overlay-video.js): Oct 31 only, never Oct 30 or Nov 1.
//
// ONCE A DAY (Merlin's rule, Dec 4, 2026 — for EVERY holiday overlay):
// a dismissal (skip, natural end, load error, or a stalled video giving
// up on its own) is recorded against the viewer's LOCAL date and the
// greeting stays down for the rest of that day — NO TRACE until local
// midnight. The day boundary is the device clock's local date: never
// UTC, never "24 hours since last play". Before this round the overlay
// had no once-a-day memory at all — every load inside the window
// replayed the video.
//
// BLACK SCREEN (Dec 4, 2026 — the Earth 2 / ARES black screen): the
// Christmas overlay's once-a-day check used to live in its `src`
// useState initializer, and the server has no storage — so SSR rendered
// the dialog while the client rendered null, hydration failed, and the
// whole app froze on a fullscreen black video. The rule for EVERY
// holiday overlay: the initializer is a pure function of the date
// (server and client agree), and the dismissal is checked in an EFFECT
// after mount — effects run client-only, after hydration, so they can
// never mismatch. This overlay follows that rule: its initializer
// reads only the local date, never storage.
//
// HARDENED (lesson of the Nov 1 black screen of death): the active state
// re-checks the window every 30s while mounted, so a stale edge-cache
// render or a long-open tab can never leave this stuck past its window.
// The holiday-overlay-guard cron is the backstop.
//
// FAIL-SAFE (Dec 4, 2026 — Merlin: "if the video cannot play, the
// overlay goes away on its own and never blocks the page"): a video
// that stalls — slow network, a play() promise that never settles,
// mid-play buffering that never recovers — fires no error and would
// otherwise sit as a black fullscreen layer with only the Skip button
// for escape. The watchdog below samples the video clock once a
// second; if the picture has not advanced a frame in 10 s, the
// overlay dismisses itself (and records the day's play, so a broken
// video never replays on reload). While the overlay waits for the
// user's tap (needsTap) the video CAN play — it only needs one
// gesture — and the tap prompt is visible, not black, so the
// watchdog stands down there.

import { useEffect, useRef, useState } from 'react';
import { halloweenOverlayActive, overlaySeenToday, markOverlaySeen, HALLOWEEN_OVERLAY_SEEN_KEY } from '@/lib/seasonal/overlay-video';

const VIDEO_SRC = '/videos/holidays/halloween/year-01.mp4';

function inWindow() {
  return halloweenOverlayActive(new Date());
}

export default function HalloweenOverlay() {
  // The initializer is a pure function of the local date — the same on
  // the server and on the client, so the first render can never
  // mismatch SSR. NEVER read the dismissal (or any storage) here.
  const [active, setActive] = useState(() => inWindow());
  const [needsTap, setNeedsTap] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  // True once the once-a-day check has run (client only, after mount).
  // The video must never start before this — a dismissed greeting must
  // never play a frame.
  const [seedChecked, setSeedChecked] = useState(false);
  const videoRef = useRef(null);
  // Fail-safe watchdog clock (see below).
  const lastTimeRef = useRef(0);
  const lastAdvanceRef = useRef(0);

  // ONCE A DAY (Dec 4, 2026): a dismissal earlier today keeps the
  // greeting down. Checked HERE — in an effect, after hydration —
  // never in the initializer (see the Dec 4 black screen above).
  useEffect(() => {
    if (overlaySeenToday(typeof window === 'undefined' ? null : window.localStorage, new Date(), HALLOWEEN_OVERLAY_SEEN_KEY)) {
      setActive(false);
    }
    setSeedChecked(true);
  }, []);

  // Dismissal (Skip, natural end, load error, or the stall watchdog —
  // all call this) counts for the rest of the viewer's local day.
  const dismiss = () => {
    markOverlaySeen(typeof window === 'undefined' ? null : window.localStorage, new Date(), HALLOWEEN_OVERLAY_SEEN_KEY);
    setActive(false);
  };

  // Re-check the date periodically: never stay up past Oct 31,
  // even if the HTML was cached from inside the window.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      if (!inWindow()) setActive(false);
    }, 30000);
    return () => clearInterval(id);
  }, [active ]);

  useEffect(() => {
    if (!active || !seedChecked) return;
    // Lock scroll behind the overlay.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const skipTimer = setTimeout(() => setShowSkip(true), 1500);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(skipTimer);
    };
  }, [active, seedChecked ]);

  useEffect(() => {
    if (!active || !seedChecked) return;
    const v = videoRef.current;
    if (!v) return;
    // Play WITH sound (his order). Browsers block unmuted autoplay
    // without a gesture — if blocked, ask for one tap.
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => setNeedsTap(true));
    }
  }, [active, seedChecked ]);

  // FAIL-SAFE watchdog (Dec 4, 2026): if the video cannot play, the
  // overlay goes away on its own. Sample the video clock once a second;
  // a picture that has not advanced a frame in 10 s is a stalled video
  // (no error fires for a stall), so dismiss. A video that errored
  // dismisses at once, even while waiting for a tap: the error can fire
  // before hydration attaches onError (the SSR video starts loading
  // immediately), and an errored video can never play. Otherwise the
  // watchdog stands down while the overlay waits for the user's tap —
  // the tap prompt is visible, not black, and the video can play there
  // with one gesture.
  useEffect(() => {
    if (!active || !seedChecked) return;
    const v = videoRef.current;
    if (!v) return;
    lastTimeRef.current = v.currentTime;
    lastAdvanceRef.current = Date.now();
    const id = setInterval(() => {
      // A video that errored can never play — dismiss at once, even
      // while waiting for a tap. The error can fire BEFORE hydration
      // attaches onError (the SSR video starts loading immediately),
      // so this poll is the only thing that catches it: without it, a
      // missing file leaves the overlay on TAP FOR SOUND forever
      // (Dec 4, 2026 probe: video.error code 4, no dismiss).
      if (v.error) {
        dismiss();
        return;
      }
      if (needsTap) {
        lastAdvanceRef.current = Date.now();
        return;
      }
      const t = v.currentTime;
      if (t !== lastTimeRef.current) {
        lastTimeRef.current = t;
        lastAdvanceRef.current = Date.now();
      } else if (Date.now() - lastAdvanceRef.current > 10000) {
        dismiss();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [active, seedChecked, needsTap ]);

  if (!active) return null;

  const tapToPlay = () => {
    const v = videoRef.current;
    setNeedsTap(false);
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => setShowSkip(true));
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Halloween greeting"
      style={{
        position: 'fixed', inset: 0, zIndex: 2147483000, background: '#000',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        playsInline
        preload="auto"
        onEnded={dismiss}
        onError={dismiss}
        style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
      />
      {needsTap && (
        <button
          type="button"
          onClick={tapToPlay}
          style={{
            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)',
            border: 'none', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '12px',
          }}
        >
          <span style={{ fontSize: '3rem' }} aria-hidden="true">🎃</span>
          <span style={{ color: '#ffd700', fontSize: '1.1rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
            Tap for sound
          </span>
        </button>
      )}
      {showSkip && !needsTap && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Skip Halloween video"
          style={{
            position: 'absolute', right: '18px', bottom: 'calc(24px + env(safe-area-inset-bottom))',
            background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,215,0,0.6)',
            color: '#ffd700', borderRadius: '999px', padding: '10px 22px',
            fontSize: '0.85rem', letterSpacing: '2px', textTransform: 'uppercase', cursor: 'pointer',
          }}
        >
          Skip
        </button>
      )}
    </div>
  );
}
