'use client';

import { useEffect, useRef, useState } from 'react';
import { ARENAS, getArena } from './arenas';
import { createComposer } from './music';
import { ARENA_ART } from './art';
import { LyreMark } from './art.jsx';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';

const TILE = ARENA_ART.tile;
const BG = ARENA_ART.hall;

// Full graphic wrap upgrade (Merlin, Dec 26 2026 — "too plain"):
// the catalog persymphony pack on every surface, mirrored in every
// edge, emissive-leaning (screen blend) so the art glows.
const WRAP = {
  background: '/textures/tools-creator-media/persymphony-background.jpg',
  hero: '/textures/tools-creator-media/persymphony-hero.jpg',
  letter: '/textures/tools-creator-media/persymphony-letter.jpg',
  orbs: '/textures/tools-creator-media/persymphony-orbs.jpg',
  panel: '/textures/tools-creator-media/persymphony-panel.jpg',
};
const wrapPlate = (file, tint) => ({
  backgroundImage: `linear-gradient(rgba(6,3,10,${tint}),rgba(6,3,10,${tint})),url(${file})`,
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
const IconStop = () => (<G><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" /></G>);
const IconGrid = () => (<G><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></G>);
const IconVolume = () => (<G><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" /></G>);
const IconMute = () => (<G><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none" /><path d="m16 9 5 6M21 9l-5 6" /></G>);
const IconTicket = () => (<G><path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" /><path d="M13 6v2M13 11v2M13 16v2" strokeDasharray="1.5 2" /></G>);
const IconClose = () => (<G><path d="M6 6l12 12M18 6 6 18" /></G>);
const IconMetro = () => (<G><path d="M12 3 5 21h14z" /><path d="M12 3v0" /><circle cx="12" cy="8" r="1.4" fill="currentColor" stroke="none" /><path d="M12 8l5 6" /></G>);
const IconSpark = () => (<G><path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></G>);
const IconSpin = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#e8b93c" strokeWidth="3"
    strokeLinecap="round" aria-hidden="true" style={{ animation: 'perspin 0.9s linear infinite' }}>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
);

function idleLevels(t) {
  return {
    bass: 0.16 + 0.1 * Math.sin(t * 0.7),
    mid: 0.2 + 0.12 * Math.sin(t * 0.9 + 2),
    treble: 0.14 + 0.1 * Math.sin(t * 1.3 + 4),
  };
}

export default function PersymphonyPage() {
  const canvasRef = useRef(null);
  const engRef = useRef(null); // audio engine, created on first Play
  const rafRef = useRef(0);
  const startRef = useRef(0);

  const [arenaId, setArenaId] = useState(ARENAS[0].id);
  const [playing, setPlaying] = useState(false);
  const [tempo, setTempo] = useState(96);
  const [mood, setMood] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [starting, setStarting] = useState(false); // styled loading veil while the audio engine wakes
  const [reduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Mirror of UI state for the rAF / scheduler loops (avoids stale closures).
  const uiRef = useRef({ arenaId, tempo, mood, muted, reduced, playing });
  uiRef.current = { arenaId, tempo, mood, muted, reduced, playing };

  const readLevels = () => {
    const eng = engRef.current;
    if (eng && eng.analyser && uiRef.current.playing) {
      eng.analyser.getByteFrequencyData(eng.freqData);
      const d = eng.freqData;
      const avg = (a, b) => {
        let s = 0;
        for (let i = a; i < b && i < d.length; i++) s += d[i];
        return s / ((b - a) * 255);
      };
      return { bass: avg(1, 5), mid: avg(5, 24), treble: avg(24, 70) };
    }
    const t = (performance.now() - startRef.current) / 1000;
    return idleLevels(t);
  };

  const drawFrame = (t) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const arena = getArena(uiRef.current.arenaId);
    arena.paint(ctx, w, h, t, readLevels(), { mood: uiRef.current.mood });
  };

  // Continuous loop (skipped entirely under reduced motion).
  useEffect(() => {
    if (reduced) return;
    startRef.current = performance.now();
    const loop = () => {
      drawFrame((performance.now() - startRef.current) / 1000);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // Reduced motion: one static frame per arena/mood.
  useEffect(() => {
    if (!reduced) return;
    startRef.current = performance.now();
    drawFrame(1.2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, arenaId, mood]);

  const playStep = (eng, s, when, dur) => {
    const { actx, leadBus, bassBus } = eng;
    const gainScale = uiRef.current.muted ? 0 : 1;
    for (const n of s.notes) {
      const o = actx.createOscillator();
      o.type = n.wave;
      o.frequency.value = n.freq;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, n.gain * gainScale), when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.95);
      o.connect(g);
      g.connect(leadBus);
      o.start(when);
      o.stop(when + dur);
    }
    if (s.bass) {
      const o = actx.createOscillator();
      o.type = 'sine';
      o.frequency.value = s.bass.freq;
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, s.bass.gain * gainScale), when + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur * 1.8);
      o.connect(g);
      g.connect(bassBus);
      o.start(when);
      o.stop(when + dur * 2);
    }
  };

  const schedule = () => {
    const eng = engRef.current;
    if (!eng) return;
    const { actx, composer } = eng;
    while (eng.nextTime < actx.currentTime + 0.15) {
      const s = composer.nextStep();
      const dur = composer.stepSeconds();
      playStep(eng, s, eng.nextTime, dur);
      eng.nextTime += dur;
    }
  };

  const ensureEngine = () => {
    if (engRef.current) return engRef.current;
    const AC = window.AudioContext || window.webkitAudioContext;
    const actx = new AC();
    const master = actx.createGain();
    master.gain.value = 0.9;
    const analyser = actx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    const filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400 + uiRef.current.mood * 3800;
    const leadBus = actx.createGain();
    leadBus.gain.value = 0.5;
    const bassBus = actx.createGain();
    bassBus.gain.value = 0.7;
    leadBus.connect(filter);
    filter.connect(master);
    bassBus.connect(master);
    master.connect(analyser);
    analyser.connect(actx.destination);
    const eng = {
      actx,
      master,
      analyser,
      filter,
      leadBus,
      bassBus,
      composer: null,
      timer: 0,
      nextTime: 0,
      freqData: new Uint8Array(analyser.frequencyBinCount),
    };
    engRef.current = eng;
    return eng;
  };

  const start = async () => {
    setStarting(true);
    const t0 = performance.now();
    try {
      const eng = ensureEngine();
      await eng.actx.resume();
      const ui = uiRef.current;
      eng.composer = createComposer(getArena(ui.arenaId).motif, {
        tempo: ui.tempo,
        mood: ui.mood,
      });
      eng.nextTime = eng.actx.currentTime + 0.08;
      if (eng.timer) clearInterval(eng.timer);
      eng.timer = setInterval(schedule, 25);
      setPlaying(true);
    } finally {
      // Keep the veil up just long enough to read — it doubles as the "tuning" beat.
      const wait = Math.max(0, 650 - (performance.now() - t0));
      setTimeout(() => setStarting(false), wait);
    }
  };

  const stop = () => {
    const eng = engRef.current;
    if (eng) {
      if (eng.timer) clearInterval(eng.timer);
      eng.timer = 0;
      eng.actx.suspend();
    }
    setPlaying(false);
  };

  // Keep a live composer in sync with tempo/mood/arena while playing.
  useEffect(() => {
    const eng = engRef.current;
    if (eng && eng.composer && playing) {
      eng.composer.setTempo(tempo);
      eng.composer.setMood(mood);
      eng.filter.frequency.value = 400 + mood * 3800;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tempo, mood, playing]);

  const selectArena = (id) => {
    setArenaId(id);
    setShowPicker(false);
    const eng = engRef.current;
    if (eng && playing) {
      eng.composer = createComposer(getArena(id).motif, { tempo, mood });
    }
  };

  // Full cleanup on unmount.
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      const eng = engRef.current;
      if (eng) {
        if (eng.timer) clearInterval(eng.timer);
        eng.actx.close().catch(() => {});
        engRef.current = null;
      }
    };
  }, []);

  const arena = getArena(arenaId);

  return (
    <>
    <div className="fixed inset-0 bg-black overflow-hidden select-none">
      {/* Page background art: sits behind the generative canvas, visible while it
          boots and as a bed if the canvas ever fails to paint. */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ backgroundImage: `url(/textures/music-arena/arena-${arenaId}.jpg)`, backgroundSize: 'cover', backgroundPosition: 'center' }}
      />
      {/* Catalog background wrap glowing through the hall, mirrored */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: `url(${WRAP.background})`, backgroundSize: 'cover', backgroundPosition: 'center',
        opacity: 0.38, mixBlendMode: 'screen', transform: 'scaleX(-1)',
      }} />
      {/* Hero wrap bands, mirrored in every edge, top and bottom */}
      <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-28 pointer-events-none" style={{
        backgroundImage: `url(${WRAP.hero})`, backgroundSize: 'cover', backgroundPosition: 'center top',
        opacity: 0.5, mixBlendMode: 'screen',
        WebkitMaskImage: 'linear-gradient(to bottom, black, transparent)',
        maskImage: 'linear-gradient(to bottom, black, transparent)',
      }} />
      <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-28 pointer-events-none" style={{
        backgroundImage: `url(${WRAP.hero})`, backgroundSize: 'cover', backgroundPosition: 'center bottom',
        opacity: 0.5, mixBlendMode: 'screen', transform: 'scaleY(-1)',
        WebkitMaskImage: 'linear-gradient(to top, black, transparent)',
        maskImage: 'linear-gradient(to top, black, transparent)',
      }} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Stage dressing (catalog art, decorative): proscenium frame
          at the edges, lighting beams overhead, crowd band and
          stage floor under the controls. All pointer-transparent
          and masked so the arena canvas stays the picture. */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: `url(${ARENA_ART.proscenium})`, backgroundSize: 'cover', backgroundPosition: 'center',
        opacity: 0.32,
        WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 52%, black 92%)',
        maskImage: 'radial-gradient(ellipse at center, transparent 52%, black 92%)',
      }} />
      <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-44 pointer-events-none" style={{
        backgroundImage: `url(${ARENA_ART.lighting})`, backgroundSize: 'cover', backgroundPosition: 'center top',
        opacity: 0.35,
        WebkitMaskImage: 'linear-gradient(to bottom, black, transparent)',
        maskImage: 'linear-gradient(to bottom, black, transparent)',
      }} />
      <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-20 pointer-events-none" style={{
        backgroundImage: `url(${ARENA_ART.stageFloor})`, backgroundSize: 'cover', backgroundPosition: 'center bottom',
        opacity: 0.5,
        WebkitMaskImage: 'linear-gradient(to top, black, transparent)',
        maskImage: 'linear-gradient(to top, black, transparent)',
      }} />
      <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none" style={{
        backgroundImage: `url(${ARENA_ART.crowd})`, backgroundSize: 'cover', backgroundPosition: 'center bottom',
        opacity: 0.45,
        WebkitMaskImage: 'linear-gradient(to top, black 30%, transparent)',
        maskImage: 'linear-gradient(to top, black 30%, transparent)',
      }} />

      {/* Styled loading veil — the "tuning the hall" beat while the audio engine wakes. */}
      {starting && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4"
          role="status"
          aria-label="Tuning the hall"
          style={{
            backgroundImage: `linear-gradient(rgba(5,3,1,0.82), rgba(5,3,1,0.88)), url(${BG})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <IconSpin />
          <div className="text-amber-200/90 text-sm tracking-[0.35em] uppercase font-semibold">
            Tuning the hall…
          </div>
        </div>
      )}

      {/* Header */}
      <div className="absolute left-0 right-0 p-4 sm:p-6 flex items-start justify-between gap-3 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))', paddingRight: '6.5rem', boxSizing: 'border-box' }}>
        <div className="flex items-center gap-3">
          <LyreMark size={44} />
          <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-widest uppercase" style={{ ...wrapText(WRAP.letter), filter: 'drop-shadow(0 0 14px rgba(232,185,60,0.55))' }}>
            Persymphony
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            <span className="text-amber-300 font-semibold">{arena.name}</span>
            {' — '}
            {arena.tagline}
          </p>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <a
            href="/persymphony/demo"
            className="flex flex-col items-center shrink-0"
            aria-label="Demo show — see what a show looks like"
          >
            <span className="flex items-center justify-center rounded-full border border-amber-300 text-amber-100 text-base" style={{ width: 56, height: 56, ...wrapPlate(WRAP.orbs, 0.35) }}>▶</span>
            <span className="text-[11px] text-amber-200 mt-1 font-semibold">Demo show</span>
          </a>
          <a
            href="/persymphony/video-uplink"
            className="flex flex-col items-center shrink-0"
            aria-label="Video Uplink — spiral rings of video screens"
          >
            <span className="flex items-center justify-center rounded-full border border-cyan-300 text-cyan-100 text-base" style={{ width: 56, height: 56, ...wrapPlate(WRAP.orbs, 0.35) }}>◎</span>
            <span className="text-[11px] text-cyan-200 mt-1 font-semibold">Video Uplink</span>
          </a>
          <a
            href="/persymphony/tickets"
            className="flex flex-col items-center shrink-0"
            aria-label="Tickets — artists set their own price"
          >
            <span className="flex items-center justify-center rounded-full border border-amber-300 text-amber-100" style={{ width: 56, height: 56, ...wrapPlate(WRAP.orbs, 0.3) }}>
              <IconTicket />
            </span>
            <span className="text-[11px] text-amber-200 mt-1 font-semibold">Tickets</span>
          </a>
        </div>
      </div>

      {/* Arena picker overlay */}
      {showPicker && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-20">
          <div
            className="border border-amber-400/30 rounded-xl p-5 max-w-lg w-full max-h-[80vh] overflow-y-auto"
            style={{
              ...wrapPlate(WRAP.panel, 0.55),
              boxShadow: '0 0 40px rgba(232,185,60,0.25)',
            }}
          >
            <div className="rounded-lg px-3 py-2 mb-4 flex items-center gap-3" style={{
              backgroundImage: `linear-gradient(rgba(5,3,1,0.45), rgba(5,3,1,0.65)), url(${ARENA_ART.ribbons})`,
              backgroundSize: 'cover', backgroundPosition: 'center',
            }}>
              <LyreMark size={36} />
              <div>
                <h2 className="text-white font-bold text-lg">Choose an arena</h2>
                <p className="text-zinc-300 text-sm">
                  Each arena has its own visuals and its own generative music.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ARENAS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => selectArena(a.id)}
                  className={`min-h-[44px] text-left px-4 py-3 rounded-2xl border transition-all ${
                    a.id === arenaId
                      ? 'border-amber-300'
                      : 'border-zinc-600 hover:border-amber-400/60'
                  }`}
                  style={wrapPlate(WRAP.panel, a.id === arenaId ? 0.35 : 0.62)}
                >
                  <span className="block h-16 rounded-md mb-2 bg-cover bg-center" style={{ backgroundImage: `url(/textures/music-arena/arena-${a.id}.jpg)` }} aria-hidden="true" />
                  <span className="text-white font-semibold block">{a.name}</span>
                  <span className="text-zinc-500 text-xs block">{a.tagline}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <button
                onClick={() => setShowPicker(false)}
                aria-label="Close arena picker"
                className="rounded-full border border-amber-300/60 text-amber-100 text-[9px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-0.5"
                style={{ width: 68, height: 68, ...wrapPlate(WRAP.orbs, 0.4) }}
              >
                <IconClose />
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] z-10">
        <div
          className="mx-auto w-full max-w-3xl backdrop-blur border border-amber-400/25 rounded-xl px-3 py-3 flex flex-wrap items-center gap-x-3 gap-y-3"
          style={{
            ...wrapPlate(WRAP.panel, 0.42),
            boxShadow: '0 0 36px rgba(232,185,60,0.3)', boxSizing: 'border-box',
          }}
        >
          <button
            onClick={playing ? stop : start}
            aria-label={playing ? 'Stop the music' : 'Play the music'}
            aria-pressed={playing}
            className={`rounded-full font-bold text-[10px] tracking-widest uppercase transition-all flex flex-col items-center justify-center gap-0.5 border-2 ${
              playing ? 'border-red-300 text-white' : 'border-amber-300 text-amber-100'
            }`}
            style={{
              width: 76, height: 76, flex: 'none',
              boxShadow: playing ? '0 0 22px rgba(255,80,80,0.7)' : '0 0 18px rgba(232,185,60,0.55)',
              ...wrapPlate(WRAP.orbs, playing ? 0.25 : 0.35),
            }}
          >
            {playing ? <IconStop /> : <IconPlay />}
            {playing ? 'Stop' : 'Play'}
          </button>

          <button
            onClick={() => setShowPicker(true)}
            aria-label="Choose an arena"
            className="rounded-full border border-amber-300/50 text-amber-100 text-[9px] font-bold uppercase tracking-widest flex flex-col items-center justify-center gap-0.5"
            style={{ width: 68, height: 68, flex: 'none', ...wrapPlate(WRAP.orbs, 0.45) }}
          >
            <IconGrid />
            Arenas
          </button>

          <label className="flex items-center gap-2 text-zinc-300 text-sm min-h-[44px] min-w-0 flex-1 basis-56">
            <span className="w-14 shrink-0 inline-flex items-center gap-1"><IconMetro />Tempo</span>
            <input
              type="range"
              min="60"
              max="160"
              value={tempo}
              onChange={(e) => setTempo(Number(e.target.value))}
              className="w-20 min-w-0 flex-1 sm:w-36 accent-amber-400"
              aria-label="Tempo"
            />
            <span className="text-zinc-400 w-8 shrink-0 text-right">{tempo}</span>
          </label>

          <label className="flex items-center gap-2 text-zinc-300 text-sm min-h-[44px] min-w-0 flex-1 basis-56">
            <span className="w-14 shrink-0 inline-flex items-center gap-1"><IconSpark />Mood</span>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(mood * 100)}
              onChange={(e) => setMood(Number(e.target.value) / 100)}
              className="w-20 min-w-0 flex-1 sm:w-36 accent-fuchsia-400"
              aria-label="Mood, calm to intense"
            />
            <span className="text-zinc-400 w-12 shrink-0 text-right">
              {mood < 0.34 ? 'Calm' : mood < 0.67 ? 'Steady' : 'Intense'}
            </span>
          </label>

          <span className="flex flex-col items-center gap-1">
            <OrbButton accent="#fbbf24" active={!muted} aria-pressed={muted}
              ariaLabel={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted((m) => !m)}>
              {muted ? <IconMute /> : <IconVolume />}
            </OrbButton>
            <OrbLabel>{muted ? 'Unmute' : 'Mute'}</OrbLabel>
          </span>
        </div>
        {!playing && (
          <p className="text-center text-zinc-500 text-xs mt-2">
            Sound starts when you press Play. Pick an arena, set the mood, and listen.
          </p>
        )}
      </div>
    </div>
    {/* Safari bottom-bar clearance: blank space under the fixed stage viewport */}
    <div aria-hidden="true" className="player-clear" />
    <style>{`@keyframes perspin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
