'use client';

// Christmas season greeting overlay (Merlin, 2026-11-15; re-routed Nov 27, 2026):
// a seasonal video plays ONCE through, with sound, as a fullscreen overlay
// before anything else loads — then the app continues its usual process.
// The video is routed by the viewer's LOCAL calendar date (see
// lib/seasonal/overlay-video.js):
//   Nov 27 - Dec 24, 2026 : 2026-early.mp4 (60 s, vertical)
//   Dec 25, 2026 - Jan 6, 2027 : 2026-day.mp4 (1:04, landscape)
// The season ends with Twelfth Night (Jan 6); the tree is gone Jan 8.
//
// ONCE A DAY (Dec 3, 2026 — the Earth 2 tab-kill round; Merlin's rule,
// Dec 4, 2026, for EVERY holiday overlay): a dismissal (skip, natural
// end, load error, or a stalled video giving up on its own) is recorded
// against the viewer's LOCAL date (lib/seasonal/overlay-video.js) and
// the greeting stays down for the rest of that day — NO TRACE until
// local midnight. The day boundary is the device clock's local date:
// never UTC, never "24 hours since last play" — a dismissal at 23:59
// is spent two minutes later, at 00:01 the next local day. A tab killed
// by Safari and reloaded must not replay the intro before the user can
// get back to the world.
//
// LOCAL dates, not absolute-UTC windows, on purpose — the lesson of the
// Nov 27 Thanksgiving bug: a UTC window ("Christmas Day across all
// timezones") stays open into the next local day, so the wrong video can
// play on the morning of the changeover. A date is a date.
//
// HARDENED (lesson of the Nov 1 black screen of death): the active state
// re-checks the date every 30s while mounted, so a stale edge-cache
// render or a long-open tab can never leave this stuck past its window,
// and a midnight rollover swaps the video. The holiday-overlay-guard cron
// is the backstop.
//
// BLACK SCREEN (Dec 4, 2026 — the Earth 2 / ARES black screen): the
// tab-kill round read the once-a-day dismissal in the `src` useState
// initializer. The server has no storage, so SSR always rendered the
// dialog — but a user who had dismissed the greeting that day got a
// client first render of null. That SSR/client mismatch is at the root
// layout (no Suspense boundary above it), so hydration failed and the
// whole app froze on the SSR dialog: a fullscreen black video, paused
// at 0, no Skip, no tap target, no app behind it — on EVERY page that
// mounts the layout (Earth 2, ARES, Mars 2 too). The rule: the
// initializer must be a pure function of the date (server and client
// agree), and the dismissal is checked in an EFFECT after mount —
// effects run client-only, after hydration, so they can never mismatch.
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
import { seasonalOverlayVideo, overlaySeenToday, markOverlaySeen, OVERLAY_SEEN_KEY } from '@/lib/seasonal/overlay-video';

export default function ChristmasOverlay() {
  // The initializer is the pure seasonal video — the same on the server
  // and on the client, so the first render can never mismatch SSR.
  // NEVER read the dismissal (or any storage) here.
  const [src, setSrc] = useState(() => seasonalOverlayVideo(new Date()));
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

  const active = src !== null;


  // ONCE A DAY (Dec 3, 2026): a dismissal earlier today keeps the
  // greeting down. Checked HERE — in an effect, after hydration —
  // never in the initializer: the server has no storage, so an
  // initializer read renders null on the client against the SSR
  // dialog and freezes the whole app black (Dec 4, 2026).
  useEffect(() => {
    if (overlaySeenToday(typeof window === 'undefined' ? null : window.localStorage, new Date(), OVERLAY_SEEN_KEY)) {
      setSrc(null);
    } else if (seasonalOverlayVideo(new Date())) {
      // Seen at PRESENT (Dec 16 reload-loop round): if Safari kills
      // the tab while the greeting is up, the restored tab must not
      // replay it into the same memory wall.
      markOverlaySeen(window.localStorage, new Date(), OVERLAY_SEEN_KEY);
    }
    setSeedChecked(true);
  }, []);

  // Overlap bundle (Dec 15, 2026): while the greeting owns the
  // screen, announce it on the house bus so the global chrome
  // (radio dock, Concourse orb/pins) parks instead of sitting
  // geometrically under the Skip button / orb row on a fresh
  // profile. The overlay is opaque fullscreen; Skip is the one
  // visible control until dismissal, then chrome returns.
  useEffect(() => {
    const announce = (visible) => {
      try {
        window.dispatchEvent(new CustomEvent('olympus:seasonal-overlay', { detail: { visible } }));
      } catch { /* bus is a courtesy */ }
    };
    announce(active);
    const t1 = setTimeout(() => announce(active), 600);
    return () => { clearTimeout(t1); announce(false); };
  }, [active]);

  // Dismissal (Skip, natural end, load error, or the stall watchdog —
  // all call this) counts for the rest of the viewer's local day.
  const dismiss = () => {
    markOverlaySeen(typeof window === 'undefined' ? null : window.localStorage, new Date(), OVERLAY_SEEN_KEY);
    setSrc(null);
  };

  // Re-check the date periodically: never stay up past the season's end,
  // even if the HTML was cached from inside the window — and swap the
  // video when the date rolls over (Dec 24 -> Dec 25).
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const next = seasonalOverlayVideo(new Date());
      if (next !== src) {
        setNeedsTap(false);
        setShowSkip(false);
        setSrc(next);
      }
    }, 30000);
    return () => clearInterval(id);
  }, [active, src ]);

  useEffect(() => {
    if (!active || !seedChecked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const skipTimer = setTimeout(() => setShowSkip(true), 1500);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(skipTimer);
    };
  }, [active, src, seedChecked ]); // src too: a midnight video swap restarts the SKIP timer

  useEffect(() => {
    if (!active || !seedChecked) return;
    const v = videoRef.current;
    if (!v) return;
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => setNeedsTap(true));
    }
  }, [active, src, seedChecked ]);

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
  }, [active, src, seedChecked, needsTap ]);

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
      aria-label="Christmas greeting"
      style={{
        position: 'fixed', inset: 0, zIndex: 2147483000, background: '#000',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <video
        ref={videoRef}
        // No src until the once-a-day check passes: the SSR video
        // used to download on EVERY load (preload auto) even when
        // the greeting was already dismissed — pure memory/bandwidth
        // pressure during hub assembly (Dec 16 reload-loop round).
        src={seedChecked ? src : undefined}
        playsInline
        preload={seedChecked ? 'auto' : 'none'}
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
          <span style={{ fontSize: '3rem' }} aria-hidden="true">🎄</span>
          <span style={{ color: '#ffd700', fontSize: '1.1rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
            Tap for sound
          </span>
        </button>
      )}
      {showSkip && !needsTap && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Skip Christmas video"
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
