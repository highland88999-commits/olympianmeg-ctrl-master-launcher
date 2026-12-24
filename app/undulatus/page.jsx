'use client';

// UNDULATUS — ride the rippled cloud sea. Drag to swim, thread the wires,
// catch the gold thermals, outrun the storm. Lightning deals damage —
// too much and you blow up. Furthest distance makes the leaderboard.
// Every element wears a texture wrap (wraps.js).

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  createGame,
  startRun,
  updateGame,
  resizeGame,
  pauseGame,
  resumeGame,
  loadBest,
  loadDistanceBoard,
  TUNE,
} from './game.js';
import { drawGame, invalidateSprites } from './render.js';
import { UNDULATUS_WRAPS } from './wraps.js';

const PANEL_BG = {
  backgroundImage: `url(${UNDULATUS_WRAPS.panel})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

function DistanceBoard({ board, highlightRank }) {
  if (!board.length) {
    return (
      <p className="text-white/70 text-xs mt-2">
        No flights yet — your furthest distance lands here.
      </p>
    );
  }
  return (
    <ol className="mt-3 w-full max-w-xs text-left">
      {board.map((e, i) => (
        <li
          key={i}
          className={`flex items-center justify-between gap-3 rounded-full px-4 py-1.5 mb-1 text-sm tabular-nums ${
            highlightRank === i + 1
              ? 'bg-amber-300/90 text-slate-900 font-black'
              : 'bg-slate-900/55 text-white/90'
          }`}
        >
          <span className="font-black w-7">#{i + 1}</span>
          <span className="flex-1 font-bold">{e.distance.toLocaleString()} m</span>
          <span className="text-xs opacity-80">
            {e.cause === 'lightning' ? '⚡ blown up' : '🌲 trees'}
          </span>
          <span className="text-xs opacity-70">{e.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  );
}
import { fx, unlockFx, setFxEnabled, isFxEnabled, prefersReducedMotion } from '@/lib/fx';

const BANNER_CLEAR = 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))';

function useSound() {
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    setMuted(!isFxEnabled());
  }, []);
  const toggle = useCallback(() => {
    const next = !muted;
    setMuted(next);
    setFxEnabled(!next);
    if (!next) fx.tap();
  }, [muted]);
  return { muted, toggle };
}

export default function UndulatusPage() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const inputRef = useRef({ pointerY: null, keyDir: 0, pointerId: null, grabOffset: 0 });
  const keysRef = useRef(new Set());
  const hudTimer = useRef(0);

  const [phase, setPhase] = useState('menu');
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    best: 0,
    storm: false,
    flow: false,
    health: TUNE.maxHealth,
    distance: 0,
  });
  const [newBest, setNewBest] = useState(false);
  const [board, setBoard] = useState([]);
  const [showBoard, setShowBoard] = useState(false);
  const [overInfo, setOverInfo] = useState({ cause: 'trees', distance: 0, rank: 0 });
  useEffect(() => {
    setBoard(loadDistanceBoard());
  }, []);
  const { muted, toggle: toggleMute } = useSound();

  // ---- game lifecycle ----
  const begin = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    unlockFx();
    fx.tap();
    const best = loadBest();
    gameRef.current = startRun(g, best);
    setNewBest(false);
    setPhase('playing');
  }, []);

  // ---- main loop ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fit = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (gameRef.current) resizeGame(gameRef.current, w, h);
      invalidateSprites();
    };
    fit();
    gameRef.current = createGame(window.innerWidth, window.innerHeight);
    gameRef.current.best = loadBest();
    window.addEventListener('resize', fit);

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const g = gameRef.current;
      if (!g) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      if (g.phase === 'playing') {
        updateGame(g, inputRef.current, dt);
        // drain events → sound + haptics
        for (const e of g.events) {
          if (e.type === 'thread') fx.coin();
          else if (e.type === 'thermal') fx.boost();
          else if (e.type === 'damage') fx.hit();
          else if (e.type === 'blowup') fx.explosion();
          else if (e.type === 'storm') fx.checkpoint();
          else if (e.type === 'boltWarn') fx.warn();
          else if (e.type === 'boltDodge') fx.coin();
          else if (e.type === 'flow') fx.tap();
          else if (e.type === 'newBest') {
            setNewBest(true);
            fx.gameWin();
          } else if (e.type === 'over') {
            setOverInfo({
              cause: e.data?.cause || 'trees',
              distance: e.data?.distance || 0,
              rank: e.data?.rank || 0,
            });
            setBoard(loadDistanceBoard());
            fx.menuClose();
          }
        }
        g.events.length = 0;
        if (g.phase !== 'playing') {
          setPhase(g.phase);
          setHud({
            score: Math.floor(g.score),
            combo: g.combo,
            best: g.best,
            storm: false,
            flow: false,
            health: Math.max(0, Math.round(g.health)),
            distance: Math.floor(g.distanceM),
          });
        }
      }

      drawGame(ctx, g, dpr);

      // HUD sync ~10Hz
      hudTimer.current += dt;
      if (hudTimer.current > 0.1 && g.phase === 'playing') {
        hudTimer.current = 0;
        setHud((prev) => {
          const next = {
            score: Math.floor(g.score),
            combo: g.combo,
            best: Math.max(prev.best, g.best),
            storm: g.stormMode > 0,
            flow: g.flowing,
            health: Math.max(0, Math.round(g.health)),
            distance: Math.floor(g.distanceM),
          };
          if (
            next.score === prev.score &&
            next.combo === prev.combo &&
            next.storm === prev.storm &&
            next.flow === prev.flow &&
            next.health === prev.health &&
            next.distance === prev.distance
          )
            return prev;
          return next;
        });
      }
    };
    raf = requestAnimationFrame(loop);

    const onVis = () => {
      const g = gameRef.current;
      if (!g) return;
      if (document.hidden && g.phase === 'playing') {
        pauseGame(g);
        setPhase('paused');
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // ---- keyboard ----
  useEffect(() => {
    const down = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.add('up');
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.add('down');
      if (e.key === ' ') {
        e.preventDefault();
        const g = gameRef.current;
        if (g && (g.phase === 'menu' || g.phase === 'over')) begin();
        else if (g && g.phase === 'paused') {
          resumeGame(g);
          setPhase('playing');
        }
      }
      syncKeys();
    };
    const up = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keysRef.current.delete('up');
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keysRef.current.delete('down');
      syncKeys();
    };
    const syncKeys = () => {
      const k = keysRef.current;
      inputRef.current.keyDir = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [begin]);

  // ---- pointer (drag to swim) ----
  const onPointerDown = useCallback(
    (e) => {
      unlockFx();
      const g = gameRef.current;
      if (!g) return;
      if (g.phase === 'paused') {
        resumeGame(g);
        setPhase('playing');
        return;
      }
      if (g.phase !== 'playing') return;
      const rect = canvasRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      inputRef.current.pointerId = e.pointerId;
      inputRef.current.grabOffset = g.py - y; // hold the swimmer above the finger
      inputRef.current.pointerY = y + inputRef.current.grabOffset;
      canvasRef.current.setPointerCapture(e.pointerId);
    },
    []
  );
  const onPointerMove = useCallback((e) => {
    const inp = inputRef.current;
    if (inp.pointerId !== e.pointerId || inp.pointerY == null) return;
    const rect = canvasRef.current.getBoundingClientRect();
    inp.pointerY = e.clientY - rect.top + inp.grabOffset;
  }, []);
  const onPointerUp = useCallback((e) => {
    const inp = inputRef.current;
    if (inp.pointerId === e.pointerId) {
      inp.pointerId = null;
      inp.pointerY = null;
    }
  }, []);

  const best = Math.max(hud.best, loadBest());

  return (
    <main
      className="fixed inset-0 overflow-hidden select-none bg-[#6ea8dd]"
      style={{ touchAction: 'none' }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-label="Undulatus game. Drag vertically to swim."
      />

      {/* HUD — clears the Doomsday banner + notch */}
      {(phase === 'playing' || phase === 'paused') && (
        <>
          <div
            className="absolute left-0 right-0 px-5 pointer-events-none"
            style={{ top: BANNER_CLEAR }}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-white font-black text-3xl tabular-nums drop-shadow-[0_2px_8px_rgba(20,50,90,0.45)]">
                  {hud.score.toLocaleString()}
                </div>
                <div className="text-white/80 text-xs font-semibold tracking-widest uppercase mt-0.5">
                  Best {best.toLocaleString()} · {hud.distance.toLocaleString()} m
                  {hud.flow && (
                    <span className="ml-2 text-cyan-100">· riding the ripple</span>
                  )}
                </div>
                {/* health — lightning damage; at zero you blow up */}
                <div
                  className="mt-2 w-40 h-4 rounded-full border border-white/40 overflow-hidden"
                  style={PANEL_BG}
                  role="meter"
                  aria-label={`Health ${hud.health} of ${TUNE.maxHealth}`}
                  aria-valuenow={hud.health}
                  aria-valuemin={0}
                  aria-valuemax={TUNE.maxHealth}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      hud.health <= TUNE.boltDamage
                        ? 'bg-red-500/90'
                        : hud.health <= 60
                          ? 'bg-amber-400/90'
                          : 'bg-emerald-400/90'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.health))}%` }}
                  />
                </div>
                <div className="text-white/85 text-[11px] font-black tracking-widest uppercase mt-1">
                  ⚡ {hud.health}/{TUNE.maxHealth}
                  {hud.health <= TUNE.boltDamage && (
                    <span className="text-red-200"> · one strike blows you up</span>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {hud.combo >= 2 && (
                  <div className="text-amber-200 font-black text-2xl tabular-nums drop-shadow-[0_2px_8px_rgba(20,50,90,0.45)]">
                    ×{hud.combo}
                  </div>
                )}
                {hud.storm && (
                  <div className="text-[11px] font-black tracking-[0.2em] uppercase text-white bg-slate-800/70 border border-white/30 rounded-full px-3 py-1">
                    Storm ×2
                  </div>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setBoard(loadDistanceBoard());
              setShowBoard(true);
            }}
            aria-label="Furthest distance leaderboard"
            className="absolute left-4 text-white font-black text-[10px] tracking-widest bg-slate-900/50 border border-white/25 rounded-full w-14 h-14 flex items-center justify-center"
            style={{ ...PANEL_BG, bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          >
            BOARD
          </button>
          <button
            onClick={toggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="absolute right-4 text-white/85 bg-slate-900/40 border border-white/25 rounded-full w-10 h-10 flex items-center justify-center text-lg"
            style={{ bottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
          >
            {muted ? '🔇' : '🔊'}
          </button>
        </>
      )}

      {/* Menu */}
      {phase === 'menu' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center px-8"
          style={{ background: 'rgba(30,55,90,0.35)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="text-amber-300 text-5xl mb-3" aria-hidden="true">
            Ω
          </div>
          <h1 className="text-white font-black tracking-[0.3em] uppercase text-4xl drop-shadow-[0_2px_12px_rgba(20,50,90,0.6)]">
            Undulatus
          </h1>
          <p className="text-white/90 text-sm mt-4 max-w-xs leading-relaxed">
            Ride the rippled cloud sea. Dive with the waves to go fast, thread
            the power lines for combos, catch the golden thermals to mend —
            and dodge the lightning. ⚡ A strike deals {TUNE.boltDamage} damage,
            clipping a wire {TUNE.wireDamage}. At zero health you blow up.
            Fly furthest to top the board.
          </p>
          <div
            className="mt-4 rounded-3xl px-5 py-3 border border-white/25"
            style={PANEL_BG}
          >
            <p className="text-white font-black tracking-[0.25em] uppercase text-xs">
              🏆 Furthest distance
            </p>
            <DistanceBoard board={board.slice(0, 5)} highlightRank={0} />
          </div>
          <p className="text-white/70 text-xs mt-3">
            Drag to swim · Arrow keys work too
          </p>
          {best > 0 && (
            <p className="text-amber-200/90 text-xs mt-2 font-semibold tracking-widest uppercase">
              Best {best.toLocaleString()}
            </p>
          )}
          <button
            onClick={begin}
            className="mt-8 bg-white text-slate-900 font-black tracking-[0.2em] uppercase text-sm rounded-full px-10 py-4 shadow-xl active:scale-95 transition-transform"
          >
            Swim
          </button>
        </div>
      )}

      {/* Paused */}
      {phase === 'paused' && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'rgba(20,35,60,0.45)' }}
          onPointerDown={() => {
            const g = gameRef.current;
            if (g) {
              resumeGame(g);
              setPhase('playing');
            }
          }}
        >
          <p className="text-white font-bold tracking-[0.25em] uppercase text-sm">
            Paused — tap to continue
          </p>
        </div>
      )}

      {/* Game over */}
      {phase === 'over' && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center px-8"
          style={{
            background: 'rgba(20,35,60,0.55)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <div className="text-amber-300 text-4xl mb-2" aria-hidden="true">
            Ω
          </div>
          <h2 className="text-white font-black tracking-[0.25em] uppercase text-2xl">
            {overInfo.cause === 'lightning' ? '💥 Blown up by lightning' : 'Down in the trees'}
          </h2>
          <p className="text-cyan-100 font-black text-xl tabular-nums mt-2">
            {overInfo.distance.toLocaleString()} m
            {overInfo.rank > 0 && (
              <span className="text-amber-200"> · #{overInfo.rank} furthest</span>
            )}
          </p>
          {newBest && (
            <p className="text-amber-200 font-black tracking-[0.25em] uppercase text-sm mt-3 animate-pulse">
              New best!
            </p>
          )}
          <p className="text-white font-black text-5xl tabular-nums mt-4">
            {hud.score.toLocaleString()}
          </p>
          <p className="text-white/75 text-xs mt-2 tracking-widest uppercase">
            Best {best.toLocaleString()}
          </p>
          <div
            className="mt-4 rounded-3xl px-5 py-3 border border-white/25 max-h-[38vh] overflow-y-auto"
            style={PANEL_BG}
          >
            <p className="text-white font-black tracking-[0.25em] uppercase text-xs">
              🏆 Furthest distance
            </p>
            <DistanceBoard board={board} highlightRank={overInfo.rank} />
          </div>
          <button
            onClick={begin}
            className="mt-6 bg-white text-slate-900 font-black tracking-[0.2em] uppercase text-sm rounded-full px-10 py-4 shadow-xl active:scale-95 transition-transform"
          >
            Swim again
          </button>
        </div>
      )}
      {/* Furthest-distance leaderboard overlay */}
      {showBoard && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-center px-8"
          style={{ background: 'rgba(20,35,60,0.6)' }}
          onPointerDown={() => setShowBoard(false)}
        >
          <div
            className="rounded-3xl px-6 py-5 border border-white/25 max-h-[80vh] overflow-y-auto"
            style={PANEL_BG}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <p className="text-white font-black tracking-[0.25em] uppercase text-sm">
              🏆 Furthest distance
            </p>
            <DistanceBoard board={board} highlightRank={0} />
            <button
              onClick={() => setShowBoard(false)}
              className="mt-5 bg-white text-slate-900 font-black tracking-[0.2em] uppercase text-xs rounded-full w-16 h-16 shadow-xl active:scale-95 transition-transform"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
