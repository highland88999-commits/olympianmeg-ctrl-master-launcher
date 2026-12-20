// app/tetrus/page.jsx
// TETRUS — stack the stones of Tartarus and trap Kronos, two ways
// (Merlin, Dec 16 2026): 2D CLASSIC, the flat 10 x 20 well, and
// 3D TARTARUS, the true 3D pit with rotation on every axis. One
// fullscreen shell for both: HUD + Next Stones always in frame,
// circle-orb controls, no page scroll while playing.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { BackButton } from '@/components/ui';
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Trophy,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  Sparkles,
  Layers,
  Hammer,
  ChevronsDown,
  Skull,
  Crown,
  Maximize,
  Minimize,
  Info,
  Box,
  Grid2x2,
} from 'lucide-react';
import {
  createGame,
  stepGame,
  drainEvents,
  movePiece,
  rotatePiece,
  setSoftDrop,
  hardDrop,
  PIECES,
} from './engine';
import {
  createClassicGame,
  stepClassic,
  drainClassicEvents,
  moveClassic,
  rotateClassic,
  setClassicSoftDrop,
  hardDropClassic,
  CLASSIC_PIECES,
} from '@/lib/tetrus/classic';
import Tetrus2D from '@/components/tetrus/Tetrus2D';
import { storyForLevel, ACTS } from '@/lib/tetrus/levels';
import { createSound } from '@/lib/tetrus/sound';
import { buzz } from '@/lib/tetrus/haptics';
import { fetchLeaderboard, submitScore, getSavedName, saveName } from '@/lib/tetrus/leaderboard';

const TetrusCanvas = dynamic(() => import('@/components/tetrus/TetrusCanvas'), {
  ssr: false,
  loading: () => (
    <div className="tetrus-loading">Opening the pit of Tartarus…</div>
  ),
});

const STEP = 1 / 120;
const MODE_KEY = 'tetrus_mode';

function NextPiece({ id, small, mode }) {
  const def = mode === '2d' ? CLASSIC_PIECES[id] : PIECES[id];
  if (!def) return null;
  const cells = mode === '2d'
    ? def.cells.map(([x, y]) => [x, -y])
    : def.cells.map((c) => [c[0], c[2]]);
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const w = Math.max(...xs) - minX + 1;
  const d = Math.max(...ys) - minY + 1;
  const filled = new Set(cells.map(([x, y]) => `${x - minX},${y - minY}`));
  const px = small ? 9 : 12;
  return (
    <div className={`tetrus-next ${small ? 'tetrus-next-small' : ''}`} title={def.name}>
      <div
        className="tetrus-next-grid"
        style={{ gridTemplateColumns: `repeat(${w}, ${px}px)`, gridTemplateRows: `repeat(${d}, ${px}px)` }}
      >
        {Array.from({ length: w * d }, (_, i) => {
          const x = i % w;
          const y = Math.floor(i / w);
          const on = filled.has(`${x},${y}`);
          return (
            <span
              key={i}
              className="tetrus-next-cell"
              style={on ? { background: def.color, boxShadow: `0 0 6px ${def.color}` } : undefined}
            />
          );
        })}
      </div>
      {!small && <div className="tetrus-next-name">{def.name}</div>}
    </div>
  );
}

export default function TetrusPage() {
  const stateRef = useRef(null);
  const soundRef = useRef(null);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const accRef = useRef(0);
  const pausedRef = useRef(false);
  const startedRef = useRef(false);
  const touchRef = useRef(null);
  const strainTimerRef = useRef(0);
  const submittedRef = useRef(false);
  const bannerTimerRef = useRef(0);
  const modeRef = useRef('3d');
  const infoTimerRef = useRef(0);

  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [mode, setMode] = useState('3d');
  const [isFs, setIsFs] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [startLevel, setStartLevel] = useState(1);
  const [hud, setHud] = useState(null);
  const [banner, setBanner] = useState(null);
  const [flash, setFlash] = useState(null);
  const [board, setBoard] = useState({ source: 'local', entries: [], offline: true });
  const [name, setName] = useState('');
  const [submitState, setSubmitState] = useState('idle');

  const sound = useCallback(() => {
    if (!soundRef.current) soundRef.current = createSound();
    return soundRef.current;
  }, []);

  const showBanner = useCallback((headline, text) => {
    setBanner({ headline, text, key: Date.now() });
    window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBanner(null), 6000);
  }, []);

  const flashTimerRef = useRef(0);
  const showFlash = useCallback((text) => {
    setFlash({ text, key: Date.now() });
    window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlash(null), 2800);
  }, []);

  const refreshBoard = useCallback(async () => {
    const res = await fetchLeaderboard(10);
    setBoard(res);
  }, []);

  useEffect(() => {
    setName(getSavedName());
    refreshBoard();
    try {
      const saved = window.localStorage.getItem(MODE_KEY);
      if (saved === '2d' || saved === '3d') {
        modeRef.current = saved;
        setMode(saved);
      }
    } catch { /* private mode — 3D default stands */ }
  }, [refreshBoard]);

  // Fullscreen experience: while a run is live the page itself never
  // scrolls (Merlin: page scrolls during play) — the shell is one
  // 100dvh column and every control is inside it.
  useEffect(() => {
    if (!started) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    window.scrollTo(0, 0);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [started]);

  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch { /* iOS Safari: the 100dvh shell is the fullscreen */ }
  }, []);

  const showInfo = useCallback(() => {
    setInfoOpen(true);
    window.clearTimeout(infoTimerRef.current);
    infoTimerRef.current = window.setTimeout(() => setInfoOpen(false), 7000);
  }, []);

  // ------------------------------------------------------------ game loop --
  useEffect(() => {
    if (!started) return undefined;
    lastRef.current = performance.now();
    const loop = (now) => {
      rafRef.current = requestAnimationFrame(loop);
      const s = stateRef.current;
      if (!s) return;
      const classic = s.mode === '2d';
      let frame = (now - lastRef.current) / 1000;
      lastRef.current = now;
      if (frame > 0.25) frame = 0.25;
      if (!pausedRef.current) {
        accRef.current += frame;
        let guard = 0;
        while (accRef.current >= STEP && guard++ < 40) {
          if (classic) stepClassic(s, STEP);
          else stepGame(s, STEP);
          accRef.current -= STEP;
        }
        if (!classic) {
          strainTimerRef.current -= frame;
          if (s.status === 'playing' && strainTimerRef.current <= 0) {
            strainTimerRef.current = 6 + Math.random() * 6;
            if (Math.random() < 0.35 + s.cfg.strain * 0.5) {
              sound().strain();
              buzz('strain');
            }
          }
        }
      }
      const events = classic ? drainClassicEvents(s) : drainEvents(s);
      for (const ev of events) {
        switch (ev.type) {
          case 'start': sound().start(); break;
          case 'rotate': sound().rotate(); buzz('rotate'); break;
          case 'lock': sound().lock(); buzz('lock'); break;
          case 'hardDrop': sound().hardDrop(); buzz('hardDrop'); break;
          case 'clear':
            sound().clear(ev.layers, ev.combo);
            sound().childrenRise();
            buzz('clear');
            showFlash(
              ev.layers > 1
                ? `${ev.layers} ${classic ? 'rows' : 'floors'} sealed! +${ev.points.toLocaleString('en-US')}`
                : `${classic ? 'Row' : 'Floor'} sealed! +${ev.points.toLocaleString('en-US')}`
            );
            break;
          case 'combo':
            sound().combo(ev.combo);
            buzz('combo');
            showFlash(`Combo x${ev.combo}! The lights rise faster…`);
            break;
          case 'levelClear':
            sound().levelClear();
            buzz('levelClear');
            showFlash(`Depth ${ev.level} sealed — the children rise!`);
            break;
          case 'levelStart': {
            const story = storyForLevel(ev.level);
            if (story.isActOpener) showBanner(story.headline, story.story);
            else showFlash(`Depth ${ev.level} — ${story.actTitle}`);
            break;
          }
          case 'gameover':
            sound().gameOver();
            buzz('gameOver');
            refreshBoard();
            break;
          case 'won':
            sound().won();
            buzz('levelClear');
            refreshBoard();
            break;
          default: break;
        }
      }
      const next = {
        status: s.status,
        score: s.score,
        level: s.level,
        layers: s.layers,
        layersThisLevel: s.layersThisLevel,
        layersGoal: s.cfg.layersGoal,
        childrenFreed: s.childrenFreed,
        combo: s.comboChain,
        queue: s.queue.slice(0, 3),
        actTitle: s.cfg.actTitle,
      };
      setHud((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [started, sound, showBanner, showFlash, refreshBoard]);

  // -------------------------------------------------------------- controls --
  const act = useCallback((fn) => {
    const s = stateRef.current;
    if (!s || pausedRef.current) return;
    sound().unlock();
    fn(s);
  }, [sound]);

  const doMove = useCallback((dx, dz) => act((s) => {
    const moved = s.mode === '2d' ? (dx !== 0 && moveClassic(s, dx)) : movePiece(s, dx, dz);
    if (moved) sound().move();
  }), [act, sound]);
  const doRotate = useCallback((axis, dir = 1) => act((s) => {
    if (s.mode === '2d') rotateClassic(s, dir);
    else rotatePiece(s, axis, dir);
  }), [act]);
  const doHardDrop = useCallback(() => act((s) => {
    if (s.mode === '2d') hardDropClassic(s);
    else hardDrop(s);
  }), [act]);
  const doSoft = useCallback((on) => {
    const s = stateRef.current;
    if (!s) return;
    if (s.mode === '2d') setClassicSoftDrop(s, on);
    else setSoftDrop(s, on);
  }, []);

  const togglePause = useCallback(() => {
    if (!startedRef.current) return;
    setPaused((p) => {
      pausedRef.current = !p;
      return !p;
    });
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (!startedRef.current) return;
      const s = stateRef.current;
      if (!s) return;
      if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (pausedRef.current) return;
      const classic = s.mode === '2d';
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': e.preventDefault(); doMove(-1, 0); break;
        case 'ArrowRight': case 'KeyD': e.preventDefault(); doMove(1, 0); break;
        case 'ArrowUp': case 'KeyW':
          e.preventDefault();
          if (classic) doRotate('y', 1); else doMove(0, -1);
          break;
        case 'ArrowDown': case 'KeyS':
          e.preventDefault();
          if (classic) doSoft(true); else doMove(0, 1);
          break;
        case 'KeyQ': e.preventDefault(); doRotate('y', -1); break;
        case 'KeyE': e.preventDefault(); doRotate('y', 1); break;
        case 'KeyR': e.preventDefault(); if (!classic) doRotate('x', 1); break;
        case 'KeyF': e.preventDefault(); if (!classic) doRotate('z', 1); break;
        case 'ShiftLeft': case 'ShiftRight': doSoft(true); break;
        case 'Space': e.preventDefault(); if (!e.repeat) doHardDrop(); break;
        default: break;
      }
    };
    const up = (e) => {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doSoft(false);
      const s = stateRef.current;
      if (s && s.mode === '2d' && (e.code === 'ArrowDown' || e.code === 'KeyS')) doSoft(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [doMove, doRotate, doHardDrop, doSoft, togglePause]);

  // Touch: drag slides the stone, tap spins. Classic: horizontal drag
  // slides, swipe down drops, tap rotates.
  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY, at: Date.now(), moved: 0 };
  };
  const onTouchMove = (e) => {
    const rec = touchRef.current;
    if (!rec) return;
    const t = e.touches[0];
    const STEP_PX = 26;
    let dx = t.clientX - rec.lx;
    let dy = t.clientY - rec.ly;
    while (Math.abs(dx) >= STEP_PX || Math.abs(dy) >= STEP_PX) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        doMove(dx > 0 ? 1 : -1, 0);
        rec.lx += Math.sign(dx) * STEP_PX;
        rec.moved += STEP_PX;
        dx = t.clientX - rec.lx;
      } else {
        if (modeRef.current === '2d') {
          if (dy > 0) doSoft(true);
        } else {
          doMove(0, dy > 0 ? 1 : -1);
        }
        rec.ly += Math.sign(dy) * STEP_PX;
        rec.moved += STEP_PX;
        dy = t.clientY - rec.ly;
      }
    }
  };
  const onTouchEnd = (e) => {
    const rec = touchRef.current;
    touchRef.current = null;
    if (modeRef.current === '2d') doSoft(false);
    if (!rec) return;
    const t = e.changedTouches && e.changedTouches[0];
    const dy = t ? t.clientY - rec.y : 0;
    if (modeRef.current === '2d' && dy > 70 && Date.now() - rec.at < 350) {
      doHardDrop(); // swipe down = drop, classic style
      return;
    }
    if (Date.now() - rec.at < 250 && rec.moved < 12) doRotate('y', 1);
  };

  // --------------------------------------------------------------- run mgmt --
  const beginRun = useCallback((level, modeOverride) => {
    const m = modeOverride || modeRef.current;
    sound().unlock();
    stateRef.current = m === '2d' ? createClassicGame(level) : createGame(level);
    submittedRef.current = false;
    setSubmitState('idle');
    setPaused(false);
    pausedRef.current = false;
    startedRef.current = true;
    setStarted(true);
    setHud(null);
    // Fullscreen experience: claim the screen on the Begin tap where
    // the platform allows it; the 100dvh shell covers the rest.
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        const p = document.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      }
    } catch { /* shell fullscreen stands */ }
    const story = storyForLevel(level);
    showBanner(story.headline, story.story);
  }, [sound, showBanner]);

  const switchMode = useCallback((next) => {
    if (next !== '2d' && next !== '3d') return;
    modeRef.current = next;
    setMode(next);
    try { window.localStorage.setItem(MODE_KEY, next); } catch { /* ignore */ }
    // Toggling mid-run starts a fresh descent in the other mode —
    // the two wells cannot share a half-built prison.
    if (startedRef.current) beginRun(startLevel, next);
  }, [beginRun, startLevel]);

  const endRun = useCallback(() => {
    startedRef.current = false;
    setStarted(false);
    setPaused(false);
    pausedRef.current = false;
    stateRef.current = null;
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        const p = document.exitFullscreen();
        if (p && p.catch) p.catch(() => {});
      }
    } catch { /* ignore */ }
    refreshBoard();
  }, [refreshBoard]);

  const toggleMute = useCallback(() => {
    const s = sound();
    s.unlock();
    const next = !muted;
    s.setMuted(next);
    setMuted(next);
  }, [muted, sound]);

  const submitRun = useCallback(async () => {
    const s = stateRef.current;
    if (!s || submittedRef.current) return;
    const clean = (name || 'Mason').trim().slice(0, 24) || 'Mason';
    saveName(clean);
    setSubmitState('saving');
    await submitScore({ username: clean, score: s.score, level: s.level, lines: s.layers });
    submittedRef.current = true;
    setSubmitState('saved');
    refreshBoard();
  }, [name, refreshBoard]);

  const status = hud?.status;
  const gameEnded = status === 'gameover' || status === 'won';
  const progress = hud ? Math.min(1, hud.layersThisLevel / Math.max(1, hud.layersGoal)) : 0;
  const classic = mode === '2d';
  const scoreText = (hud?.score || 0).toLocaleString('en-US');

  return (
    <div className={`tetrus-page ${started ? 'tetrus-playing' : ''}`}>
      <style>{TETRUS_CSS}</style>
      <header className="tetrus-topbar">
        <BackButton fallback="/games" label="Games" />
        <div className="tetrus-title-wrap">
          <h1 className="tetrus-logo">TETRUS</h1>
          {!started && <p className="tetrus-tagline">Build the prison of Tartarus. Trap Kronos.</p>}
        </div>
        <div className="tetrus-top-actions">
          <button
            type="button"
            className="tetrus-orb tetrus-orb-mode"
            onClick={() => switchMode(classic ? '3d' : '2d')}
            aria-label={classic ? 'Switch to 3D Tartarus mode' : 'Switch to 2D classic mode'}
            title={classic ? '3D Tartarus' : '2D Classic'}
          >
            {classic ? <Box size={17} /> : <Grid2x2 size={17} />}
            <span>{classic ? '3D' : '2D'}</span>
          </button>
          <button type="button" className="tetrus-orb" onClick={showInfo} aria-label="How to play">
            <Info size={18} />
          </button>
          <button type="button" className="tetrus-orb" onClick={toggleMute} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          {started && (
            <button type="button" className="tetrus-orb" onClick={togglePause} aria-label={paused ? 'Resume' : 'Pause'}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
          )}
          <button
            type="button"
            className="tetrus-orb"
            onClick={toggleFullscreen}
            aria-label={isFs ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFs ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </header>

      {infoOpen && (
        <div className="tetrus-info-card" role="note">
          {classic
            ? '2D Classic: slide with arrows, WASD or drag. Tap or Up rotates, swipe down or Space drops, Down soft-drops. Seal full rows to free the lights.'
            : '3D Tartarus: slide with arrows, WASD or swipes. Q / E spin, R tilt, F roll, tap spins. Space drops, Shift soft-drops. Seal full floors to free the lights.'}
        </div>
      )}

      {!started && (
        <main className="tetrus-intro">
          <div className="tetrus-intro-hero">
            <Skull className="tetrus-hero-icon" size={40} />
            <h2 className="tetrus-hero-title">The Devourer Stirs</h2>
            <p className="tetrus-hero-text">
              Kronos swallowed his children and ruled a golden age of fear. Zeus has chained him in
              Tartarus — but chains rust. You are the mason of Olympus: descend into the pit, stack
              the falling stones, and seal <strong>100 floors</strong> above him.
              Every floor you complete frees the golden lights of the children he devoured — watch
              them rise. If the stones overflow the pit, he breaks free, and the sky goes dark.
            </p>
            <div className="tetrus-mode-row" role="group" aria-label="Choose mode">
              <button
                type="button"
                className={`tetrus-mode-orb ${classic ? 'tetrus-mode-on' : ''}`}
                onClick={() => switchMode('2d')}
                aria-pressed={classic}
              >
                <Grid2x2 size={26} />
                <span className="tetrus-mode-name">2D CLASSIC</span>
                <span className="tetrus-mode-desc">Flat well, seven stones</span>
              </button>
              <button
                type="button"
                className={`tetrus-mode-orb ${!classic ? 'tetrus-mode-on' : ''}`}
                onClick={() => switchMode('3d')}
                aria-pressed={!classic}
              >
                <Box size={26} />
                <span className="tetrus-mode-name">3D TARTARUS</span>
                <span className="tetrus-mode-desc">True pit, every axis</span>
              </button>
            </div>
            <div className="tetrus-howto">
              <div><Hammer size={16} /> <span>{classic ? 'Slide stones with arrows, WASD or drag' : 'Slide stones with arrows, WASD or swipes'}</span></div>
              <div><RotateCw size={16} /> <span>{classic ? 'Tap or Up rotates the stone' : 'Spin Q / E · Tilt R · Roll F · Tap on mobile'}</span></div>
              <div><Layers size={16} /> <span>{classic ? 'Fill a whole row to seal it and free the lights' : 'Fill a whole floor to seal it and free the lights'}</span></div>
              <div><ChevronsDown size={16} /> <span>{classic ? 'Swipe down or Space drops · Down soft-drops' : 'Space drops the stone · Shift soft-drops'}</span></div>
            </div>
            <label className="tetrus-level-pick-label" htmlFor="tetrus-start-level">
              Begin at the opening of an act:
            </label>
            <div className="tetrus-act-row" id="tetrus-start-level">
              {ACTS.map((a, i) => {
                const lvl = i * 10 + 1;
                return (
                  <button
                    key={lvl}
                    type="button"
                    className={`tetrus-act-chip ${startLevel === lvl ? 'tetrus-act-chip-on' : ''}`}
                    onClick={() => setStartLevel(lvl)}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
            <p className="tetrus-act-name">
              Act {Math.floor((startLevel - 1) / 10) + 1}: {ACTS[Math.floor((startLevel - 1) / 10)].title}
            </p>
            <button type="button" className="tetrus-begin-btn" onClick={() => beginRun(startLevel)}>
              <Hammer size={20} /> Begin the Descent
            </button>
          </div>
          <LeaderboardPanel board={board} />
        </main>
      )}

      {started && (
        <main className="tetrus-layout">
          <section className="tetrus-stage-col">
            <div className="tetrus-hud">
              <div className="tetrus-stat">
                <span className="tetrus-stat-label">Score</span>
                <span
                  className="tetrus-stat-value"
                  style={scoreText.length > 7 ? { fontSize: '15px' } : undefined}
                >
                  {scoreText}
                </span>
              </div>
              <div className="tetrus-stat">
                <span className="tetrus-stat-label">Depth</span>
                <span className="tetrus-stat-value">{hud?.level || 1}<span className="tetrus-stat-dim">/100</span></span>
              </div>
              <div className="tetrus-stat">
                <span className="tetrus-stat-label">{classic ? 'Rows' : 'Floors'}</span>
                <span className="tetrus-stat-value">{hud?.layers || 0}</span>
              </div>
              <div className="tetrus-stat tetrus-stat-gold">
                <span className="tetrus-stat-label"><Sparkles size={11} /> Lights</span>
                <span className="tetrus-stat-value">{hud?.childrenFreed || 0}</span>
              </div>
            </div>
            <div className="tetrus-progress-wrap">
              <div className="tetrus-progress-label">
                <span>Depth {hud?.level || 1} — {hud?.actTitle || ''}</span>
                <span>{hud?.layersThisLevel || 0} / {hud?.layersGoal || 0}</span>
              </div>
              <div className="tetrus-progress">
                <div className="tetrus-progress-fill" style={{ width: `${progress * 100}%` }} />
              </div>
              {hud?.combo > 1 && <div className="tetrus-combo">COMBO x{hud.combo}</div>}
            </div>
            {/* Next Stones live in the fullscreen HUD strip — never
                below the fold (Merlin, Dec 16). */}
            <div className="tetrus-next-strip" aria-label="Next stones">
              <span className="tetrus-next-strip-label">NEXT</span>
              {(hud?.queue || []).map((id, i) => (
                <NextPiece key={`${id}-${i}`} id={id} small={i > 0} mode={mode} />
              ))}
              {(!hud?.queue || hud.queue.length === 0) && (
                <span className="tetrus-panel-dim">The Cyclopes are forging…</span>
              )}
              <span className="tetrus-mode-tag">{classic ? '2D CLASSIC' : '3D TARTARUS'}</span>
            </div>

            <div
              className="tetrus-stage"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              {classic
                ? <Tetrus2D stateRef={stateRef} />
                : <TetrusCanvas stateRef={stateRef} />}
              {flash && (
                <div key={flash.key} className="tetrus-flash">{flash.text}</div>
              )}
              {banner && !gameEnded && (
                <button type="button" className="tetrus-banner" onClick={() => setBanner(null)}>
                  <span className="tetrus-banner-head">{banner.headline}</span>
                  <span className="tetrus-banner-text">{banner.text}</span>
                  <span className="tetrus-banner-hint">Tap to dismiss</span>
                </button>
              )}
              {status === 'ready' && !banner && (
                <div className="tetrus-center-msg">Depth {hud?.level || 1} — get ready, mason…</div>
              )}
              {status === 'levelclear' && (
                <div className="tetrus-center-msg tetrus-center-gold">
                  {classic ? 'Row sealed! Descending…' : 'Floor sealed! Descending…'}
                </div>
              )}
              {paused && !gameEnded && (
                <div className="tetrus-overlay">
                  <h3 className="tetrus-overlay-title">Paused</h3>
                  <p className="tetrus-overlay-text">Kronos waits. He is good at that.</p>
                  <button type="button" className="tetrus-begin-btn" onClick={togglePause}>
                    <Play size={18} /> Resume Building
                  </button>
                  <button
                    type="button"
                    className="tetrus-ghost-btn"
                    onClick={() => switchMode(classic ? '3d' : '2d')}
                  >
                    {classic ? <Box size={16} /> : <Grid2x2 size={16} />}
                    {classic ? 'Restart in 3D Tartarus' : 'Restart in 2D Classic'}
                  </button>
                  <button type="button" className="tetrus-ghost-btn" onClick={endRun}>Abandon the Pit</button>
                </div>
              )}
              {gameEnded && (
                <div className="tetrus-overlay">
                  {status === 'won' ? (
                    <>
                      <Crown className="tetrus-hero-icon" size={38} />
                      <h3 className="tetrus-overlay-title tetrus-gold-text">KRONOS IS SEALED</h3>
                      <p className="tetrus-overlay-text">
                        The hundredth floor sings shut. Above Tartarus the children rise like dawn,
                        and the devourer dreams forever in the dark. Olympus endures — because a
                        mason built true.
                      </p>
                    </>
                  ) : (
                    <>
                      <Skull className="tetrus-hero-icon" size={38} />
                      <h3 className="tetrus-overlay-title">The Pit Overflows</h3>
                      <p className="tetrus-overlay-text">
                        The stones spill past the rim and Kronos rises laughing from the deep…
                        this time. The children’s lights gutter — but Olympus does not surrender
                        its mason. Build again.
                      </p>
                    </>
                  )}
                  <div className="tetrus-final-stats">
                    <div><span>Score</span><strong>{scoreText}</strong></div>
                    <div><span>Depth</span><strong>{hud?.level || 1}</strong></div>
                    <div><span>{classic ? 'Rows' : 'Floors'}</span><strong>{hud?.layers || 0}</strong></div>
                    <div><span>Lights</span><strong>{hud?.childrenFreed || 0}</strong></div>
                  </div>
                  {submitState !== 'saved' ? (
                    <div className="tetrus-submit-row">
                      <input
                        className="tetrus-name-input"
                        value={name}
                        onChange={(e) => setName(e.target.value.slice(0, 24))}
                        placeholder="Your name for the ages"
                        maxLength={24}
                        aria-label="Display name"
                      />
                      <button
                        type="button"
                        className="tetrus-begin-btn tetrus-submit-btn"
                        onClick={submitRun}
                        disabled={submitState === 'saving'}
                      >
                        <Trophy size={17} /> {submitState === 'saving' ? 'Carving…' : 'Carve My Score'}
                      </button>
                    </div>
                  ) : (
                    <p className="tetrus-saved-note">Your score is carved into the bronze tablets.</p>
                  )}
                  <div className="tetrus-end-actions">
                    <button type="button" className="tetrus-begin-btn" onClick={() => beginRun(startLevel)}>
                      <RotateCcw size={18} /> Descend Again
                    </button>
                    <button type="button" className="tetrus-ghost-btn" onClick={endRun}>Back to the Surface</button>
                  </div>
                </div>
              )}
            </div>

            <div className="tetrus-controls">
              <div className="tetrus-pad">
                <button
                  type="button"
                  className="tetrus-ctl tetrus-ctl-up"
                  onClick={() => (classic ? doRotate('y', 1) : doMove(0, -1))}
                  aria-label={classic ? 'Rotate stone' : 'Move away'}
                >
                  {classic ? <RotateCw size={20} /> : <ChevronUp size={22} />}
                </button>
                <button type="button" className="tetrus-ctl tetrus-ctl-left" onClick={() => doMove(-1, 0)} aria-label="Move left"><ChevronLeft size={22} /></button>
                <button
                  type="button"
                  className="tetrus-ctl tetrus-ctl-down"
                  onClick={() => { if (!classic) doMove(0, 1); }}
                  onPointerDown={() => { if (classic) doSoft(true); }}
                  onPointerUp={() => { if (classic) doSoft(false); }}
                  onPointerLeave={() => { if (classic) doSoft(false); }}
                  aria-label={classic ? 'Soft drop (hold)' : 'Move toward'}
                >
                  <ChevronDown size={22} />
                </button>
                <button type="button" className="tetrus-ctl tetrus-ctl-right" onClick={() => doMove(1, 0)} aria-label="Move right"><ChevronRight size={22} /></button>
              </div>
              <div className="tetrus-actions">
                <button type="button" className="tetrus-ctl tetrus-ctl-action" onClick={() => doRotate('y', 1)}>
                  <RotateCw size={17} /><span>Spin</span>
                </button>
                {!classic && (
                  <>
                    <button type="button" className="tetrus-ctl tetrus-ctl-action" onClick={() => doRotate('x', 1)}>
                      <span>Tilt</span>
                    </button>
                    <button type="button" className="tetrus-ctl tetrus-ctl-action" onClick={() => doRotate('z', 1)}>
                      <span>Roll</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="tetrus-ctl tetrus-ctl-action"
                  onPointerDown={() => doSoft(true)}
                  onPointerUp={() => doSoft(false)}
                  onPointerLeave={() => doSoft(false)}
                >
                  <ChevronDown size={17} /><span>Soft</span>
                </button>
                <button type="button" className="tetrus-ctl tetrus-ctl-action tetrus-ctl-drop" onClick={doHardDrop}>
                  <ChevronsDown size={19} /><span>Drop</span>
                </button>
              </div>
            </div>
            <p className="tetrus-keys-hint">
              {classic
                ? 'Arrows / WASD slide · Up or tap rotates · Down soft-drops · Space or swipe down drops · P pause'
                : 'Arrows / WASD move · Q / E spin · R tilt · F roll · Shift soft-drop · Space drop · P pause · Swipe & tap on touch'}
            </p>
          </section>

          <aside className="tetrus-side">
            <LeaderboardPanel board={board} compact />
          </aside>
        </main>
      )}
    </div>
  );
}

function LeaderboardPanel({ board, compact }) {
  return (
    <div className={`tetrus-panel tetrus-board ${compact ? 'tetrus-board-compact' : ''}`}>
      <h3 className="tetrus-panel-title"><Trophy size={16} /> Bronze Tablets of the Masons</h3>
      <p className="tetrus-board-source">
        {board.offline ? 'On-device tablets — the global board is not connected yet.' : 'Global board — every mason, one pit.'}
      </p>
      {board.entries.length === 0 ? (
        <p className="tetrus-panel-dim">No scores carved yet. Be the first legend of the pit.</p>
      ) : (
        <ol className="tetrus-board-list">
          {board.entries.map((e, i) => (
            <li key={i} className="tetrus-board-row">
              <span className="tetrus-board-rank">{i + 1}</span>
              <span className="tetrus-board-name">{e.username}</span>
              <span className="tetrus-board-meta">D{e.level} · {e.lines} floors</span>
              <span className="tetrus-board-score">{Number(e.score).toLocaleString('en-US')}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const TETRUS_CSS = `
.tetrus-page { position: relative; min-height: 100dvh; background: radial-gradient(1200px 700px at 50% -10%, #241243 0%, #0a0618 45%, #030208 100%); color: #f3e9d2; font-family: 'Rajdhani', system-ui, sans-serif; padding: 12px 12px 32px; box-sizing: border-box; }
.tetrus-page::before { content: ''; position: absolute; inset: 0; background-image: url('/textures/tetrus/tetrus-backdrop-tartarus.jpg'); background-size: cover; background-position: center; opacity: 0.32; pointer-events: none; }
.tetrus-page > * { position: relative; }
.tetrus-page * { box-sizing: border-box; }
/* Fullscreen play shell: one viewport column, page never scrolls. */
.tetrus-playing { position: fixed; inset: 0; height: 100dvh; min-height: 0; overflow: hidden; display: flex; flex-direction: column; padding: calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom)); touch-action: none; overscroll-behavior: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.tetrus-topbar { display: flex; align-items: center; gap: 10px; max-width: 1120px; width: 100%; margin: 0 auto 8px; padding-right: 72px; /* master-portal gutter: portal never covers actions or Lights */ }
.tetrus-playing .tetrus-topbar { margin-bottom: 6px; flex: 0 0 auto; }
.tetrus-title-wrap { flex: 1; text-align: center; min-width: 0; }
.tetrus-logo { font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: clamp(28px, 6vw, 44px); letter-spacing: 0.22em; margin: 0; background-image: url('/textures/tetrus/tetrus-letter-wrap.jpg'), linear-gradient(180deg, #ffe9a8 0%, #f5b93f 45%, #9a6a1c 80%, #ffdf7e 100%); background-size: cover, 100% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; }
.tetrus-playing .tetrus-logo { font-size: clamp(20px, 5vw, 30px); }
.tetrus-tagline { margin: 2px 0 0; color: #b8a888; font-size: 15px; letter-spacing: 0.08em; }
.tetrus-top-actions { display: flex; gap: 7px; flex: 0 0 auto; }
/* Plain circle orbs for every control (circle-orb law). */
.tetrus-orb { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 0; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #6e5320; background-image: url('/textures/tetrus/tetrus-orb-face.jpg'), linear-gradient(180deg, #1d1430, #0d0820); background-size: cover, 100% 100%; color: #f5b93f; cursor: pointer; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 10px; line-height: 1; padding: 0; }
.tetrus-orb:active { transform: scale(0.93); box-shadow: 0 0 14px rgba(245,185,63,0.55); }
.tetrus-info-card { position: absolute; top: 62px; left: 12px; right: 84px; z-index: 40; border: 1px solid #f5b93f; border-radius: 14px; background-image: url('/textures/tetrus/tetrus-banner.jpg'), linear-gradient(180deg, rgba(16,10,34,0.97), rgba(8,5,20,0.97)); background-size: cover, 100% 100%; color: #f3e9d2; padding: 12px 14px; font-size: 15px; line-height: 1.45; box-shadow: 0 12px 36px rgba(0,0,0,0.6); }
.tetrus-loading { display: flex; height: 100%; align-items: center; justify-content: center; color: #f5b93f; font-family: 'Orbitron', sans-serif; letter-spacing: 0.1em; }
/* intro */
.tetrus-intro { max-width: 720px; margin: 8px auto 0; padding-right: 76px; box-sizing: border-box; display: flex; flex-direction: column; gap: 18px; width: 100%; }
.tetrus-intro-hero { border: 1px solid #6e5320; border-radius: 18px; padding: 24px 20px; background-image: url('/textures/tetrus/tetrus-hud-panel.jpg'), linear-gradient(180deg, rgba(36,22,64,0.88), rgba(8,5,20,0.94)); background-size: cover, 100% 100%; box-shadow: 0 18px 50px rgba(0,0,0,0.55); text-align: center; }
.tetrus-hero-icon { color: #ff9d2e; filter: drop-shadow(0 0 12px rgba(255,157,46,0.65)); }
.tetrus-hero-title { font-family: 'Orbitron', sans-serif; font-size: clamp(22px, 5vw, 32px); letter-spacing: 0.12em; margin: 10px 0 8px; color: #ffe9a8; }
.tetrus-hero-text { color: #d9cba6; font-size: 17px; line-height: 1.55; margin: 0 auto 16px; max-width: 56ch; }
.tetrus-mode-row { display: flex; gap: 14px; justify-content: center; margin: 4px 0 18px; }
.tetrus-mode-orb { width: 118px; height: 118px; border-radius: 50%; border: 2px solid #4a3a17; background-image: url('/textures/tetrus/tetrus-orb-face.jpg'), linear-gradient(180deg, #241839, #0d0820); background-size: cover, 100% 100%; color: #cbbd97; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 12px; font-family: 'Rajdhani', sans-serif; }
.tetrus-mode-orb:active { transform: scale(0.96); }
.tetrus-mode-on { border-color: #f5b93f; color: #ffe9a8; box-shadow: 0 0 22px rgba(245,185,63,0.45); }
.tetrus-mode-name { font-family: 'Orbitron', sans-serif; font-weight: 700; font-size: 14px; letter-spacing: 0.08em; }
.tetrus-mode-desc { font-size: 12.5px; color: #9a8c6d; line-height: 1.2; }
.tetrus-howto { display: grid; gap: 7px; text-align: left; max-width: 460px; margin: 0 auto 18px; color: #cbbd97; font-size: 15.5px; }
.tetrus-howto div { display: flex; align-items: center; gap: 9px; }
.tetrus-howto svg { color: #22d3ee; flex-shrink: 0; }
.tetrus-level-pick-label { display: block; color: #b8a888; font-size: 14px; letter-spacing: 0.06em; margin-bottom: 7px; }
.tetrus-act-row { display: flex; flex-wrap: wrap; gap: 7px; justify-content: center; }
.tetrus-act-chip { width: 44px; height: 44px; border-radius: 50%; border: 1px solid #4a3a17; background: #140d26; color: #cbbd97; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 15px; font-variant-numeric: tabular-nums; cursor: pointer; padding: 0; }
.tetrus-act-chip-on { border-color: #f5b93f; color: #ffe9a8; background: #2a1c08; box-shadow: 0 0 12px rgba(245,185,63,0.35); }
.tetrus-act-name { color: #f5b93f; font-size: 15px; margin: 9px 0 16px; letter-spacing: 0.05em; }
.tetrus-begin-btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; padding: 13px 26px; border-radius: 999px; border: 1px solid #ffdf7e; background: linear-gradient(180deg, #f5b93f, #b97e17); color: #1d1204; font-family: 'Orbitron', sans-serif; font-weight: 700; font-size: 15px; letter-spacing: 0.06em; cursor: pointer; box-shadow: 0 6px 24px rgba(245,185,63,0.35); }
.tetrus-begin-btn:active { transform: scale(0.97); box-shadow: 0 0 18px rgba(245,185,63,0.7); }
.tetrus-begin-btn:disabled { opacity: 0.6; }
.tetrus-ghost-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 20px; border-radius: 999px; border: 1px solid #4a3a17; background: rgba(13,8,32,0.8); color: #cbbd97; font-family: 'Rajdhani', sans-serif; font-weight: 600; font-size: 15px; cursor: pointer; }
/* panels + board */
.tetrus-panel { border: 1px solid #4a3a17; border-radius: 16px; padding: 16px 18px; background-image: url('/textures/tetrus/tetrus-hud-panel.jpg'), linear-gradient(180deg, rgba(29,20,48,0.92), rgba(9,6,22,0.95)); background-size: cover, 100% 100%; }
.tetrus-panel-title { font-family: 'Orbitron', sans-serif; font-size: 15px; letter-spacing: 0.12em; color: #ffe9a8; margin: 0 0 10px; display: flex; align-items: center; gap: 8px; }
.tetrus-panel-title svg { color: #f5b93f; }
.tetrus-panel-dim { color: #9a8c6d; font-size: 14px; }
.tetrus-board-source { color: #9a8c6d; font-size: 13.5px; margin: -4px 0 10px; }
.tetrus-board-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.tetrus-board-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(245,185,63,0.05); border: 1px solid rgba(245,185,63,0.1); }
.tetrus-board-rank { color: #f5b93f; width: 22px; text-align: center; font-size: 14px; font-variant-numeric: tabular-nums; }
.tetrus-board-name { flex: 1; font-weight: 600; color: #f3e9d2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tetrus-board-meta { color: #9a8c6d; font-size: 13px; font-variant-numeric: tabular-nums; }
.tetrus-board-score { color: #ffe9a8; font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: 0; }
/* play layout — everything inside the viewport column */
.tetrus-layout { max-width: 1120px; width: 100%; margin: 0 auto; flex: 1 1 auto; min-height: 0; display: grid; gap: 12px; grid-template-columns: 1fr; }
@media (min-width: 920px) { .tetrus-layout { grid-template-columns: minmax(0, 1fr) 300px; align-items: stretch; } }
.tetrus-stage-col { min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.tetrus-side { display: none; min-height: 0; overflow-y: auto; }
@media (min-width: 920px) { .tetrus-side { display: block; } }
.tetrus-hud { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin-bottom: 7px; padding-right: 64px; flex: 0 0 auto; }
.tetrus-stat { border: 1px solid #4a3a17; border-radius: 12px; padding: 5px 6px; background-image: url('/textures/tetrus/tetrus-hud-panel.jpg'), linear-gradient(180deg, rgba(29,20,48,0.92), rgba(9,6,22,0.95)); background-size: cover, 100% 100%; text-align: center; min-width: 0; overflow: hidden; }
.tetrus-stat-label { display: flex; align-items: center; justify-content: center; gap: 4px; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #9a8c6d; white-space: nowrap; }
.tetrus-stat-value { display: block; font-family: 'Rajdhani', system-ui, sans-serif; font-weight: 700; font-size: clamp(18px, 5vw, 24px); line-height: 1.15; color: #ffe9a8; font-variant-numeric: tabular-nums; letter-spacing: 0; white-space: nowrap; }
.tetrus-stat-dim { color: #9a8c6d; font-size: 0.62em; }
.tetrus-stat-gold .tetrus-stat-value { color: #ffd968; text-shadow: 0 0 14px rgba(255,217,104,0.6); }
.tetrus-progress-wrap { margin-bottom: 7px; position: relative; padding-right: 64px; flex: 0 0 auto; }
.tetrus-progress-label { display: flex; justify-content: space-between; color: #b8a888; font-size: 13px; margin-bottom: 4px; gap: 10px; white-space: nowrap; overflow: hidden; font-variant-numeric: tabular-nums; }
.tetrus-progress { height: 8px; border-radius: 6px; background: #17102a; border: 1px solid #4a3a17; overflow: hidden; }
.tetrus-progress-fill { height: 100%; background: linear-gradient(90deg, #22d3ee, #f5b93f, #ffd968); box-shadow: 0 0 12px rgba(245,185,63,0.7); transition: width 0.3s ease; }
.tetrus-combo { position: absolute; right: 64px; top: -20px; font-family: 'Orbitron', sans-serif; color: #22d3ee; font-size: 12px; letter-spacing: 0.1em; text-shadow: 0 0 10px rgba(34,211,238,0.8); }
.tetrus-next-strip { display: flex; align-items: center; gap: 14px; min-height: 46px; padding: 4px 12px; margin-bottom: 8px; border: 1px solid #4a3a17; border-radius: 999px; background-image: url('/textures/tetrus/tetrus-hud-panel.jpg'), linear-gradient(180deg, rgba(29,20,48,0.92), rgba(9,6,22,0.95)); background-size: cover, 100% 100%; flex: 0 0 auto; overflow: hidden; }
.tetrus-next-strip-label { font-family: 'Orbitron', sans-serif; font-size: 11px; letter-spacing: 0.18em; color: #f5b93f; }
.tetrus-mode-tag { margin-left: auto; font-family: 'Orbitron', sans-serif; font-size: 10.5px; letter-spacing: 0.14em; color: #9a8c6d; white-space: nowrap; }
.tetrus-stage { position: relative; width: 100%; flex: 1 1 auto; min-height: 0; border-radius: 18px; overflow: hidden; border: 1px solid #6e5320; background: #030208; box-shadow: 0 18px 50px rgba(0,0,0,0.6); touch-action: none; }
.tetrus-stage canvas { display: block; }
.tetrus-flash { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); padding: 8px 18px; border-radius: 999px; background: rgba(10,6,24,0.88); border: 1px solid #f5b93f; color: #ffd968; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: clamp(13px, 3.6vw, 16px); letter-spacing: 0.04em; font-variant-numeric: tabular-nums; pointer-events: none; white-space: nowrap; max-width: 94%; overflow: hidden; text-overflow: ellipsis; z-index: 5; }
.tetrus-banner { position: absolute; left: 12px; right: 12px; bottom: 12px; text-align: left; border: 1px solid #f5b93f; border-radius: 14px; background-image: url('/textures/tetrus/tetrus-banner.jpg'), linear-gradient(180deg, rgba(16,10,34,0.95), rgba(8,5,20,0.95)); background-size: cover, 100% 100%; padding: 13px 15px; cursor: pointer; color: #f3e9d2; display: grid; gap: 5px; box-shadow: 0 10px 34px rgba(0,0,0,0.6); z-index: 6; font-family: 'Rajdhani', sans-serif; }
.tetrus-banner-head { font-family: 'Orbitron', sans-serif; color: #ffe9a8; font-size: 15px; letter-spacing: 0.08em; }
.tetrus-banner-text { font-size: 15px; line-height: 1.45; color: #d9cba6; }
.tetrus-banner-hint { font-size: 12px; color: #9a8c6d; }
.tetrus-center-msg { position: absolute; top: 42%; left: 50%; transform: translate(-50%, -50%); font-family: 'Orbitron', sans-serif; font-size: clamp(15px, 4.4vw, 22px); letter-spacing: 0.08em; color: #bfefff; text-shadow: 0 0 18px rgba(34,211,238,0.8); pointer-events: none; text-align: center; padding: 0 12px; z-index: 5; }
.tetrus-center-gold { color: #ffd968; text-shadow: 0 0 18px rgba(255,217,104,0.85); }
.tetrus-overlay { position: absolute; inset: 0; background: rgba(3,2,10,0.88); backdrop-filter: blur(3px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 20px; text-align: center; overflow-y: auto; z-index: 7; }
.tetrus-overlay-title { font-family: 'Orbitron', sans-serif; font-size: clamp(20px, 5.4vw, 30px); letter-spacing: 0.1em; color: #ffe9a8; margin: 0; }
.tetrus-gold-text { background-image: url('/textures/tetrus/tetrus-letter-wrap.jpg'), linear-gradient(180deg, #fff3c4, #f5b93f 60%, #c99636); background-size: cover, 100% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; }
.tetrus-overlay-text { color: #d9cba6; font-size: 16px; line-height: 1.5; max-width: 52ch; margin: 0; }
.tetrus-final-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; width: 100%; max-width: 460px; }
.tetrus-final-stats div { border: 1px solid #4a3a17; border-radius: 12px; padding: 8px 4px; background: rgba(245,185,63,0.05); display: grid; gap: 2px; min-width: 0; }
.tetrus-final-stats span { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #9a8c6d; }
.tetrus-final-stats strong { color: #ffe9a8; font-size: 18px; font-variant-numeric: tabular-nums; letter-spacing: 0; white-space: nowrap; overflow: hidden; }
.tetrus-submit-row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; width: 100%; max-width: 460px; }
.tetrus-name-input { flex: 1 1 180px; padding: 12px 16px; border-radius: 999px; border: 1px solid #6e5320; background: #0d0820; color: #f3e9d2; font-family: 'Rajdhani', sans-serif; font-size: 16px; font-weight: 600; outline: none; }
.tetrus-name-input:focus { border-color: #f5b93f; box-shadow: 0 0 0 3px rgba(245,185,63,0.2); }
.tetrus-submit-btn { padding: 12px 18px; font-size: 14px; }
.tetrus-saved-note { color: #ffd968; font-size: 15.5px; margin: 0; }
.tetrus-end-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
/* orb controls under the stage */
.tetrus-controls { display: flex; gap: 12px; align-items: center; justify-content: space-between; margin-top: 10px; flex: 0 0 auto; }
.tetrus-pad { display: grid; grid-template-columns: repeat(3, 52px); grid-template-rows: repeat(2, 52px); gap: 5px; }
.tetrus-ctl { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; width: 52px; height: 52px; border-radius: 50%; border: 1px solid #6e5320; background-image: url('/textures/tetrus/tetrus-orb-face.jpg'), linear-gradient(180deg, #241839, #0d0820); background-size: cover, 100% 100%; color: #ffe9a8; font-family: 'Rajdhani', sans-serif; font-weight: 700; font-size: 12px; line-height: 1; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: manipulation; padding: 0; }
.tetrus-ctl:active { transform: scale(0.93); box-shadow: 0 0 16px rgba(245,185,63,0.6); border-color: #f5b93f; }
.tetrus-ctl-up { grid-column: 2; grid-row: 1; }
.tetrus-ctl-left { grid-column: 1; grid-row: 2; }
.tetrus-ctl-down { grid-column: 2; grid-row: 2; }
.tetrus-ctl-right { grid-column: 3; grid-row: 2; }
.tetrus-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.tetrus-ctl-action { width: 60px; height: 60px; }
.tetrus-ctl-drop { width: 68px; height: 68px; border-color: #ff9d2e; color: #ffd968; background-image: url('/textures/tetrus/tetrus-orb-face.jpg'), linear-gradient(180deg, #3a2408, #170d02); background-size: cover, 100% 100%; }
.tetrus-keys-hint { color: #8a7c5c; font-size: 13px; text-align: center; margin: 8px 0 0; flex: 0 0 auto; }
@media (max-width: 560px) {
  .tetrus-keys-hint { display: none; }
  .tetrus-final-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tetrus-pad { grid-template-columns: repeat(3, 48px); grid-template-rows: repeat(2, 48px); }
  .tetrus-ctl { width: 48px; height: 48px; }
  .tetrus-ctl-action { width: 56px; height: 56px; }
  .tetrus-ctl-drop { width: 64px; height: 64px; }
  .tetrus-orb { width: 40px; height: 40px; }
  .tetrus-mode-orb { width: 128px; height: 128px; }
}
/* next pieces */
.tetrus-next { display: grid; gap: 5px; justify-items: center; align-content: center; }
.tetrus-next-grid { display: grid; gap: 2px; }
.tetrus-next-cell { width: 100%; height: 100%; border-radius: 2px; background: rgba(245,185,63,0.07); display: block; }
.tetrus-next-name { font-size: 12px; color: #cbbd97; text-align: center; }
.tetrus-next-small { opacity: 0.75; }
.tetrus-board-compact .tetrus-board-row { padding: 6px 8px; }
`;
