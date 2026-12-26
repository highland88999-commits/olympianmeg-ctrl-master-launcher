'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  THEMES,
  LOKI_WRAPS,
  createIllusionState,
  nextThemeIndex,
  prevThemeIndex,
} from './illusions';
import { createIllusionRenderer } from './canvas';

// Catalog wraps on every surface (Merlin, Dec 26 2026): background
// sky, hero ground/plate, panel HUD, letter-filled title, orb faces.
// Sound is removed entirely — no engine, no mute orb, nothing to
// unlock. Merlin runs it again after the push.
const wrapPlate = (file, tint) => ({
  backgroundImage: `linear-gradient(rgba(4,6,4,${tint}),rgba(4,6,4,${tint})),url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});
const wrapText = (file) => ({
  backgroundImage: `url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

// Inline SVG glyph system (zero image weight) — APOLLO amber/gold treatment.
const G = (props) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} />
);
const IconPlay = () => (<G><path d="M8 5v14l11-7z" fill="currentColor" stroke="none" /></G>);
const IconPause = () => (<G><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none" /></G>);
const IconPrev = () => (<G><path d="M16 5v14L5 12z" fill="currentColor" stroke="none" /></G>);
const IconNext = () => (<G><path d="M8 5v14l11-7z" fill="currentColor" stroke="none" /></G>);
const IconSpin = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#e8b93c" strokeWidth="3"
    strokeLinecap="round" aria-hidden="true" style={{ animation: 'lokispin 0.9s linear infinite' }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

export default function LokiPage() {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const stateRef = useRef(null);
  const touchStartRef = useRef(null);
  const summoningRef = useRef(false);

  const [themeIndex, setThemeIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [summoning, setSummoning] = useState(false); // styled loading beat on the begin gesture
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Build renderer once.
  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const rm = !!(mq && mq.matches);
    setReducedMotion(rm);
    stateRef.current = createIllusionState(0);
    if (canvasRef.current) {
      rendererRef.current = createIllusionRenderer(canvasRef.current, stateRef.current, {
        reducedMotion: rm,
        wrapUrl: LOKI_WRAPS.background,
        groundWrapUrl: LOKI_WRAPS.hero,
      });
    }
    return () => {
      if (rendererRef.current) rendererRef.current.dispose();
    };
  }, []);

  const shiftTo = useCallback(
    (idx) => {
      const n = ((idx % THEMES.length) + THEMES.length) % THEMES.length;
      stateRef.current = createIllusionState(n);
      if (rendererRef.current) rendererRef.current.setIllusion(stateRef.current);
      setThemeIndex(n);
    },
    []
  );

  const shiftNext = useCallback(() => shiftTo(nextThemeIndex(themeIndex)), [themeIndex, shiftTo]);
  const shiftPrev = useCallback(() => shiftTo(prevThemeIndex(themeIndex)), [themeIndex, shiftTo]);

  const begin = useCallback(() => {
    if (started || summoningRef.current) return;
    summoningRef.current = true;
    setSummoning(true);
    // A short "summoning" beat so the begin gesture feels like a ritual, not a pop.
    setTimeout(() => {
      setStarted(true);
      setSummoning(false);
      summoningRef.current = false;
    }, 550);
  }, [started, themeIndex]);

  const togglePause = useCallback(() => {
    setPaused((m) => {
      const next = !m;
      if (rendererRef.current) rendererRef.current.setPaused(next);
      return next;
    });
  }, []);

  const onTap = useCallback(
    (e) => {
      if (!started) {
        begin();
        return;
      }
      // Don't cycle when tapping a control orb.
      if (e.target && e.target.closest && e.target.closest('[data-ui]')) return;
      shiftNext();
    },
    [started, begin, shiftNext]
  );

  // Keyboard: arrows cycle, P pauses, Enter/Space begins.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') shiftNext();
      else if (e.key === 'ArrowLeft') shiftPrev();
      else if (e.key === 'p' || e.key === 'P') togglePause();
      else if ((e.key === 'Enter' || e.key === ' ') && !started) {
        e.preventDefault();
        begin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shiftNext, shiftPrev, togglePause, begin, started]);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const s = touchStartRef.current;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    if (Math.abs(dx) > 48 && started) {
      if (dx > 0) shiftPrev();
      else shiftNext();
    }
    touchStartRef.current = null;
  };

  const theme = THEMES[themeIndex];

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-black select-none"
      style={{ touchAction: 'pan-y' }}
      onClick={onTap}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="application"
      aria-label="Loki's Illusions — an ambient illusion"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" aria-hidden="true" />

      {/* Cinematic vignette bed — page background art framing the illusion. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.55) 100%), url(${LOKI_WRAPS.hero})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.35,
        }}
      />

      {/* HUD */}
      <div className="absolute left-0 right-0 flex items-start justify-between p-5 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
        <div className="rounded-2xl px-4 py-3" style={{ ...wrapPlate(LOKI_WRAPS.panel, 0.45), border: '1px solid rgba(232,185,60,0.35)' }}>
          <div className="text-[11px] tracking-[0.35em] uppercase text-amber-200/80">Loki's Illusions · {themeIndex + 1}/{THEMES.length}</div>
          <h1 className="text-2xl font-black tracking-wide mt-1" style={{ ...wrapText(LOKI_WRAPS.letter), filter: `drop-shadow(0 0 12px ${theme.palette.glow})` }}>
            {theme.name}
          </h1>
          <p className="text-sm text-white/75 mt-1 max-w-[240px]">{theme.tagline}</p>
        </div>
        <button
          data-ui
          onClick={(e) => { e.stopPropagation(); if (!started) begin(); togglePause(); }}
          className="pointer-events-auto rounded-full border border-amber-300/50 text-amber-100 flex flex-col items-center justify-center gap-0.5"
          style={{ width: 64, height: 64, flex: 'none', fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 700, ...wrapPlate(LOKI_WRAPS.orbs, 0.4) }}
          aria-label={paused ? 'Resume the illusion' : 'Pause the illusion'}
          aria-pressed={paused}
        >
          {paused ? <IconPlay /> : <IconPause />}
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>

      <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center gap-2" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        <div className="flex items-center gap-3">
          <button data-ui aria-label="Previous illusion"
            onClick={(e) => { e.stopPropagation(); if (!started) begin(); shiftPrev(); }}
            className="rounded-full border border-amber-300/50 text-amber-100 flex items-center justify-center"
            style={{ width: 60, height: 60, ...wrapPlate(LOKI_WRAPS.orbs, 0.4) }}>
            <IconPrev />
          </button>
          {THEMES.map((th, i) => (
            <button key={th.id} data-ui aria-label={`Illusion ${i + 1}: ${th.name}`} aria-pressed={i === themeIndex}
              onClick={(e) => { e.stopPropagation(); if (!started) begin(); shiftTo(i); }}
              className="rounded-full flex items-center justify-center font-bold"
              style={{
                width: i === themeIndex ? 48 : 40, height: i === themeIndex ? 48 : 40,
                border: `2px solid ${i === themeIndex ? th.palette.glow : 'rgba(255,255,255,0.35)'}`,
                color: '#fff', fontSize: 13,
                boxShadow: i === themeIndex ? `0 0 16px ${th.palette.glow}` : 'none',
                ...wrapPlate(LOKI_WRAPS.orbs, i === themeIndex ? 0.15 : 0.55),
              }}>
              {i + 1}
            </button>
          ))}
          <button data-ui aria-label="Next illusion"
            onClick={(e) => { e.stopPropagation(); if (!started) begin(); shiftNext(); }}
            className="rounded-full border border-amber-300/50 text-amber-100 flex items-center justify-center"
            style={{ width: 60, height: 60, ...wrapPlate(LOKI_WRAPS.orbs, 0.4) }}>
            <IconNext />
          </button>
        </div>
        <p className="text-xs tracking-[0.25em] uppercase text-white/50 pointer-events-none">
          {reducedMotion ? 'An illusion, held still' : paused ? 'Held still — tap Play to resume' : 'Tap the scene or swipe to shift the illusion'}
        </p>
      </div>

      {/* Begin overlay — the summoning beat (no sound to unlock; removed Dec 26) */}
      {!started && (
        <button
          data-ui
          onClick={begin}
          className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
          style={{
            backgroundImage: `linear-gradient(rgba(3,2,1,0.62), rgba(3,2,1,0.72)), url(${LOKI_WRAPS.hero})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backdropFilter: 'blur(2px)',
          }}
          aria-label="Begin Loki's Illusions"
        >
          <span className="text-5xl font-black tracking-widest" style={{ ...wrapText(LOKI_WRAPS.letter), filter: 'drop-shadow(0 0 18px rgba(232,185,60,0.65))' }}>
            LOKI
          </span>
          <span className="text-sm text-white/70 mt-3 tracking-wide">Four illusions. One trickster.</span>
          <span className="mt-6 rounded-full border border-amber-300/50 text-amber-100 text-[10px] tracking-[0.2em] uppercase font-bold flex flex-col items-center justify-center gap-1" style={{ width: 92, height: 92, ...wrapPlate(LOKI_WRAPS.orbs, 0.35) }}>
            {summoning ? (
              <>
                <IconSpin />
                Summoning…
              </>
            ) : (
              <>
                <IconPlay />
                Tap to begin
              </>
            )}
          </span>
        </button>
      )}
      <style>{`@keyframes lokispin { to { transform: rotate(360deg); } }`}</style>
      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}
