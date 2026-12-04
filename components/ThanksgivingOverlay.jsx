'use client';

// American Thanksgiving 2026 greeting overlay (Merlin, 2026-11-15):
// the year-01 Thanksgiving video plays ONCE through, with sound, as a
// fullscreen overlay before anything else loads — then the app continues
// its usual process. Active only on Thanksgiving Day, Nov 26, 2026.
//
// FIXED Nov 27, 2026 (the Thanksgiving bug): the window used to be fixed
// absolute-UTC ("Thanksgiving Day across all timezones" = Nov 25 10:00Z
// -> Nov 27 12:00Z), which is still open at 07:31 UTC on Nov 27 — so the
// video kept playing on the morning of Nov 27, after the Christmas season
// had already begun. The window is now the viewer's LOCAL date (see
// lib/seasonal/overlay-video.js): Nov 26 only, never Nov 27.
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
// HARDENED (lesson of the Nov 1 black screen of death): the active state
// re-checks the window every 30s while mounted, so a stale edge-cache
// render or a long-open tab can never leave this stuck past its window.
// The holiday-overlay-guard cron is the backstop.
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
import { thanksgivingOverlayActive, overlaySeenToday, markOverlaySeen, THANKSGIVING_OVERLAY_SEEN_KEY } from '@/lib/seasonal/overlay-video';

const VIDEO_SRC = '/videos/holidays/thanksgiving/year-01.mp4';

function inWindow() {
  return thanksgivingOverlayActive(new Date());
}

export default function ThanksgivingOverlay() {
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
    if (overlaySeenToday(typeof window === 'undefined' ? null : window.localStorage, new Date(), THANKSGIVING_OVERLAY_SEEN_KEY)) {
      setActive(false);
    }
    setSeedChecked(true);
  }, []);

  // Dismissal (Skip, natural end, load error, or the stall watchdog —
  // all call this) counts for the rest of the viewer's local day.
  const dismiss = () => {
    markOverlaySeen(typeof window === 'undefined' ? null : window.localStorage, new Date(), THANKSGIVING_OVERLAY_SEEN_KEY);
    setActive(false);
  };

  // Re-check the date periodically: never stay up past Nov 26,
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
      aria-label="Thanksgiving greeting"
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
          <span style={{ fontSize: '3rem' }} aria-hidden="true">🦃</span>
          <span style={{ color: '#ffd700', fontSize: '1.1rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
            Tap for sound
          </span>
        </button>
      )}
      {showSkip && !needsTap && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Skip Thanksgiving video"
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
