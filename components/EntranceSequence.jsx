// components/EntranceSequence.jsx — Hub intro: two videos, sequential.
//
// (Dec 4, 2026 — Merlin) The old code cinematic is replaced by two real
// videos that play back to back:
//   1. welcome montage (landscape, 60 s) — /videos/hub-intro/welcome-montage.mp4
//   2. Earth 2 + Sonic video (portrait, 60.4 s) — /videos/hub-intro/earth2-sonic.mp4
// The old cinematic was ~11 s of code: Canvas 2D noise/glitch/drop
// animation, SVG silhouettes, Web-Audio-synthesized sound — broadcast
// static ("TUNING IN…"), podium figure ("We don't launch it—"), signal
// hijack ("SIGNAL HIJACKED"), masked commander ("We DROP it."), satellite
// drop into orbit rings. All of that is gone; the videos carry the intro
// now, with their own soundtracks.
//
// Both videos are skippable: skipping the first advances to the second;
// skipping the second ends the intro (see lib/entrance-sequence.js —
// a skip on video 1 is a "next" and does not persist the skip flag).
//
// Fit: object-fit contain on a fullscreen black video element, so the
// full frame always shows — no distortion, no words cut. The landscape
// montage letterboxes top/bottom on a portrait phone; the portrait
// Earth 2 video letterboxes left/right on desktop.
//
// Sound: the videos play WITH sound (autoPlay, no muted — same pattern
// as components/ChristmasOverlay.jsx). If the browser blocks autoplay
// with sound, a full-screen "Tap for sound" button appears; the tap
// plays with sound and never skips (it stops propagation).
//
// MEMORY (Merlin, Dec 4, 2026): a finished video must leave no decoded
// video in memory. teardownVideo() pauses, drops the src, and load()s to
// flush the decoder — and it runs BEFORE video 2 loads, and again before
// the hub takes over. The <video> element is keyed by phase, so React
// unmounts the old element and mounts a fresh one: both 60-second videos
// are never mounted at once. No object/blob URLs are created anywhere
// (plain /videos/ srcs), so there is nothing to revoke.
//
// FAIL-SAFE (house pattern from ChristmasOverlay.jsx): a video that
// stalls — slow network, a play() promise that never settles, mid-play
// buffering that never recovers — fires no error and would otherwise sit
// as a black fullscreen layer. The watchdog samples the video clock once
// a second; if the picture has not advanced a frame in 10 s, or
// video.error is set, the intro moves on (video 1 → video 2, video 2 →
// end). While the overlay waits for the user's tap (needsTap) the
// watchdog stands down — the tap prompt is visible, not black, and the
// video can play there with one gesture.
//
// Skippable: tap/click anywhere, the SKIP button, or Escape. The parent
// mounts this OVER the already-mounted orbit scene, so the handoff is a
// fade, never a blank screen.
//
// FX PASS: every phase change dispatches `window` CustomEvent
// 'nexus:entrance-phase' with detail { phase }. Hook sound/haptics there.

'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { createEntranceMachine, PHASES } from '@/lib/entrance-sequence';

// House fail-safe (ChristmasOverlay): no frame in 10 s = a stalled video.
const STALL_MS = 10000;

// Memory teardown (Merlin, Dec 4, 2026): pause, drop the src, load() to
// flush the decoder. No object/blob URLs are created anywhere, so there
// is nothing to revoke.
function teardownVideo(el) {
  if (!el) return;
  try { el.pause(); } catch {}
  try { el.removeAttribute('src'); } catch {}
  try { el.load(); } catch {}
}

function firePhase(phase) {
  try {
    window.dispatchEvent(new CustomEvent('nexus:entrance-phase', { detail: { phase } }));
  } catch {}
}

export default function EntranceSequence({ onDone }) {
  const [phase, setPhase] = useState('video1');
  const [fading, setFading] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const machineRef = useRef(null);
  const videoRef = useRef(null);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  const lastTimeRef = useRef(0);
  const lastAdvanceRef = useRef(0);

  // Keep the finish callback stable so the watchdog / play effects never
  // reset when the parent re-renders with a fresh inline onDone.
  onDoneRef.current = onDone;

  if (!machineRef.current && typeof window !== 'undefined') {
    machineRef.current = createEntranceMachine(window.localStorage);
    machineRef.current.start();
  }

  const finish = useCallback((reason) => {
    if (doneRef.current) return;
    doneRef.current = true;
    teardownVideo(videoRef.current);
    setFading(true);
    window.setTimeout(() => { onDoneRef.current && onDoneRef.current(reason); }, 650);
  }, []);

  // Advance to the next video (video ended, errored, or stalled); finish
  // when the last video ends.
  const advanceVideo = useCallback(() => {
    if (doneRef.current) return;
    const machine = machineRef.current;
    if (!machine) { finish('completed'); return; }
    const snap = machine.advance();
    if (snap.status === 'done') {
      finish(snap.reason || 'completed');
      return;
    }
    // Teardown BEFORE the next video loads: both videos never sit in
    // memory at once. The keyed <video> below is then remounted fresh.
    teardownVideo(videoRef.current);
    setNeedsTap(false);
    setPhase(snap.phase);
    firePhase(snap.phase);
  }, [finish]);

  // Skip: video 1 → video 2 (a "next", no skip flag); video 2 → end.
  const doSkip = useCallback(() => {
    if (doneRef.current) return;
    const machine = machineRef.current;
    if (!machine) { finish('skipped'); return; }
    const snap = machine.skip();
    if (snap.status === 'done') {
      firePhase('skipped');
      finish(snap.reason || 'skipped');
      return;
    }
    teardownVideo(videoRef.current);
    setNeedsTap(false);
    setPhase(snap.phase);
    firePhase(snap.phase);
  }, [finish]);

  // Tap for sound: the autoplay-with-sound attempt was blocked. Play with
  // sound from the start; if it is blocked again, stay on the prompt.
  const tapToPlay = useCallback(() => {
    const v = videoRef.current;
    setNeedsTap(false);
    if (v) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => setNeedsTap(true));
    }
  }, []);

  // Announce the first video on mount (the FX pass hook).
  useEffect(() => {
    firePhase('video1');
  }, []);

  // Play the mounted video with sound; a blocked autoplay shows the tap
  // prompt instead of failing silently.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || doneRef.current) return;
    lastTimeRef.current = v.currentTime;
    lastAdvanceRef.current = Date.now();
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => setNeedsTap(true));
    }
  }, [phase]);

  // Stall / error fail-safe (house pattern from ChristmasOverlay): sample
  // the video clock once a second; no frame advanced in 10 s, or an
  // errored video, moves the intro on. Stands down while waiting for
  // the user's tap — the tap prompt is visible, not black.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    lastTimeRef.current = v.currentTime;
    lastAdvanceRef.current = Date.now();
    const id = setInterval(() => {
      if (doneRef.current) return;
      if (v.error) {
        advanceVideo();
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
      } else if (Date.now() - lastAdvanceRef.current > STALL_MS) {
        advanceVideo();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, needsTap, advanceVideo]);

  // Escape skips too.
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') doSkip(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doSkip]);

  // Final teardown on unmount: whatever video is mounted is flushed
  // before the hub/3D world takes over.
  useEffect(() => {
    return () => { teardownVideo(videoRef.current); };
  }, []);

  const current = PHASES.find((p) => p.id === phase) || PHASES[0];

  return (
    <div
      role="dialog"
      aria-label="Nexus intro cinematic"
      data-entrance-phase={phase}
      onClick={doSkip}
      onPointerDown={(e) => { e.stopPropagation(); }}
      onPointerUp={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[100] bg-black overflow-hidden select-none"
      style={{
        cursor: 'pointer',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.6s ease',
        touchAction: 'manipulation',
      }}
    >
      {/* keyed by phase: the old element is unmounted (torn down above)
          before the next video's element mounts — both videos are never
          in memory at once. object-fit contain: full frame, no crop,
          no distortion, no words cut — either orientation. */}
      <video
        key={phase}
        ref={videoRef}
        src={current.src}
        playsInline
        preload="auto"
        onEnded={advanceVideo}
        onError={advanceVideo}
        aria-hidden="true"
        style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}
      />

      {needsTap && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); tapToPlay(); }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="Tap for sound"
          style={{
            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)',
            border: 'none', cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '12px',
          }}
        >
          <span style={{ color: '#fff', fontSize: '1.1rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
            Tap for sound
          </span>
        </button>
      )}

      {!needsTap && (
        <button
          onClick={(e) => { e.stopPropagation(); doSkip(); }}
          className="absolute right-4 z-10 px-4 py-2 text-[11px] font-bold tracking-[0.2em] uppercase text-zinc-300 border border-zinc-700 rounded-full bg-black/60 backdrop-blur-sm hover:text-white hover:border-zinc-400"
          style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
          aria-label="Skip intro"
        >
          Skip ▸
        </button>
      )}
      <div className="absolute left-0 right-0 text-center pointer-events-none text-[10px] tracking-[0.3em] uppercase text-zinc-500"
           style={{ bottom: 'calc(1.4rem + env(safe-area-inset-bottom))' }}>
        tap anywhere to skip
      </div>
    </div>
  );
}
