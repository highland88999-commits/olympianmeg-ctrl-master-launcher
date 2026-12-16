'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  STAGES,
  createStage,
  tryMove,
  tokensRemaining,
  elapsedSeconds,
  formatTime,
} from './maze';
import { createLabyrinthScene } from './scene';
import { resolveSurfaceCharacter } from '@/lib/characters/embodiment';
import EndScreen from '@/components/games/EndScreen';
import { buildEndScreen } from '@/lib/games/end-screen';
import { labyrinthWrapFor } from '@/lib/labyrinth/wraps';

/* ATHENA interior treatment: inline SVG chevrons for the d-pad + a portal
   glyph for the stage buttons (zero image weight; the 3D maze IS the art). */
function LbGlyph({ size = 20, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      {children}
    </svg>
  );
}
const ChevronUp = () => (<LbGlyph><path d="M6 14.5 L12 8.5 L18 14.5" /></LbGlyph>);
const ChevronDown = () => (<LbGlyph><path d="M6 9.5 L12 15.5 L18 9.5" /></LbGlyph>);
const ChevronLeft = () => (<LbGlyph><path d="M14.5 6 L8.5 12 L14.5 18" /></LbGlyph>);
const ChevronRight = () => (<LbGlyph><path d="M9.5 6 L15.5 12 L9.5 18" /></LbGlyph>);
const GlyphPortal = () => (
  <LbGlyph size={16}>
    <ellipse cx="12" cy="12" rx="6" ry="9" />
    <ellipse cx="12" cy="12" rx="2.5" ry="4.5" />
  </LbGlyph>
);

const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export default function LabyrinthPage() {
  const mountRef = useRef(null);
  const gameRef = useRef(null);
  const sceneRef = useRef(null);
  const reducedMotionRef = useRef(false);

  const [stageIndex, setStageIndex] = useState(0);
  const [buildId, setBuildId] = useState(0);
  const [phase, setPhase] = useState('intro'); // intro | playing | stageDone | victory
  const [moves, setMoves] = useState(0);
  const [tokensLeft, setTokensLeft] = useState(STAGES[0].tokens);
  const [seconds, setSeconds] = useState(0);
  const [exitOpen, setExitOpen] = useState(false);
  // Wave 5: the resolved profile character for the player token
  // (null = the native glowing orb, exactly as before).
  const [tokenCharacter, setTokenCharacter] = useState(null);
  const [infoShown, setInfoShown] = useState(true);
  const infoTimerRef = useRef(null);
  const stageRef = useRef(null);

  // INFO 7-second rule: shows on stage start, fades on its own,
  // the INFO orb brings it back (and re-arms the fade).
  const armInfoFade = useCallback(() => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => setInfoShown(false), 7000);
  }, []);
  useEffect(() => () => clearTimeout(infoTimerRef.current), []);

  // Build a fresh stage (logic only).
  const buildGame = useCallback((idx) => {
    gameRef.current = createStage(idx);
    setMoves(0);
    setTokensLeft(STAGES[idx].tokens);
    setSeconds(0);
    setExitOpen(false);
    setBuildId((b) => b + 1);
  }, []);

  useEffect(() => {
    buildGame(0);
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // (Re)create the 3D scene whenever a new game is built.
  useEffect(() => {
    if (!mountRef.current || !gameRef.current) return;
    // Wave 5: the player token is the user's profile character
    // (pick chain: surface override > profile default > native orb).
    const character = resolveSurfaceCharacter('labyrinth');
    setTokenCharacter(character);
    const scene = createLabyrinthScene(mountRef.current, gameRef.current, {
      stageIndex,
      reducedMotion: reducedMotionRef.current,
      characterPreview: character ? character.preview : null,
      characterName: character ? character.name : null,
    });
    sceneRef.current = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [buildId]);

  const refreshHud = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    setMoves(g.moves);
    setTokensLeft(tokensRemaining(g));
    setExitOpen(g.exit.open);
    setSeconds(elapsedSeconds(g));
    if (g.won) {
      setSeconds(elapsedSeconds(g));
      if (stageIndex >= STAGES.length - 1) setPhase('victory');
      else setPhase('stageDone');
    }
  }, [stageIndex]);

  const doMove = useCallback(
    (dx, dy) => {
      const g = gameRef.current;
      if (!g || g.won || phase !== 'playing') return;
      if (tryMove(g, dx, dy)) {
        sceneRef.current?.sync();
        refreshHud();
      }
    },
    [phase, refreshHud]
  );

  // Timer tick while playing.
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = setInterval(() => {
      const g = gameRef.current;
      if (g && !g.won) setSeconds(elapsedSeconds(g));
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  // Keyboard controls.
  useEffect(() => {
    const onKey = (e) => {
      const map = {
        ArrowUp: 'up', KeyW: 'up',
        ArrowDown: 'down', KeyS: 'down',
        ArrowLeft: 'left', KeyA: 'left',
        ArrowRight: 'right', KeyD: 'right',
      };
      const dir = map[e.code];
      if (dir) {
        e.preventDefault();
        const [dx, dy] = DIRS[dir];
        doMove(dx, dy);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  // Swipe controls on the canvas container.
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    const onDown = (e) => {
      sx = e.clientX;
      sy = e.clientY;
    };
    const onUp = (e) => {
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 1 : -1, 0);
      else doMove(0, dy > 0 ? 1 : -1);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, [doMove]);

  const startStage = (idx) => {
    setStageIndex(idx);
    buildGame(idx);
    setPhase('playing');
    setInfoShown(true);
    armInfoFade();
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stageRef.current && stageRef.current.requestFullscreen) {
        stageRef.current.requestFullscreen().catch(() => {});
      }
    } catch { /* fullscreen is a nicety */ }
  };

  const stage = STAGES[stageIndex];

  const dpadBtn =
    'w-14 h-14 rounded-full bg-violet-950/80 border border-violet-500/60 text-violet-200 text-xl font-bold active:bg-violet-700/70 active:scale-95 active:shadow-[0_0_24px_rgba(180,120,255,0.85)] transition select-none touch-none flex items-center justify-center';

  // Derived score from the stage's real numbers (flagged preview
  // rewards only — buildEndScreen never grants anything).
  const stageScore = Math.max(0, 400 - moves * 2 - seconds);

  return (
    <div ref={stageRef} className="fixed inset-0 bg-black text-white overflow-hidden">
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: 'none' }} />

      {/* HUD */}
      {phase === 'playing' && (
        <div className="absolute left-0 right-0 z-10 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
          <div className="flex items-center justify-between pl-4 pr-24 pt-4">
            <div>
              <div className="text-xs tracking-widest text-violet-300 uppercase">{stage.name}</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">The eye is watching</div>
            </div>
            <div className="text-right text-sm">
              <div className="text-zinc-300">Moves <span className="text-white font-bold">{moves}</span></div>
              <div className="text-zinc-300">Time <span className="text-white font-bold">{formatTime(seconds)}</span></div>
            </div>
          </div>
          <div className="mt-2 ml-4 mr-24">
            <div className="text-xs text-zinc-300">
              {exitOpen ? (
                <span className="text-green-400 font-bold">The way out is open — reach the green portal</span>
              ) : (
                <>Collect the purple tokens: <span className="text-violet-300 font-bold">{tokensLeft} left</span></>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen (top-right) + INFO under it — stacked, no overlap */}
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex flex-col items-center gap-2">
        <button type="button" aria-label="Fullscreen" onClick={toggleFullscreen}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-500/60 bg-violet-950/80 text-violet-200 transition active:scale-95 active:shadow-[0_0_24px_rgba(180,120,255,0.85)] select-none touch-manipulation">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
        <button type="button" aria-label="Info" onClick={() => { setInfoShown(true); armInfoFade(); }}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-violet-500/60 bg-violet-950/80 text-lg font-black italic text-violet-200 transition active:scale-95 active:shadow-[0_0_24px_rgba(180,120,255,0.85)] select-none touch-manipulation">
          i
        </button>
      </div>

      {/* INFO panel — 7s fade, tap to dismiss, INFO orb restores */}
      {infoShown && phase === 'playing' && (
        <button type="button" onClick={() => setInfoShown(false)} aria-label="How to play. Tap to dismiss."
          className="absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+8.5rem)] z-10 w-[min(92vw,330px)] -translate-x-1/2 rounded-3xl border border-violet-500/40 px-5 py-4 text-center text-white shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
          style={{ background: labyrinthWrapFor('maze-info-block').fallback }}>
          <span className="block text-xs font-black uppercase tracking-[0.25em] text-violet-200">The Maze</span>
          <span className="mt-2 block text-sm leading-relaxed text-zinc-200">
            Collect the {stage.tokens} purple tokens to open the green portal,
            then escape. Swipe, tap the pad, or use arrow keys. The eye watches.
          </span>
        </button>
      )}

      {/* D-pad */}
      {phase === 'playing' && (
        <div className="absolute bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-10">
          <div className="grid grid-cols-3 gap-2">
            <div />
            <button aria-label="Move up" className={dpadBtn} onPointerDown={() => doMove(0, -1)}><ChevronUp /></button>
            <div />
            <button aria-label="Move left" className={dpadBtn} onPointerDown={() => doMove(-1, 0)}><ChevronLeft /></button>
            <button aria-label="Move down" className={dpadBtn} onPointerDown={() => doMove(0, 1)}><ChevronDown /></button>
            <button aria-label="Move right" className={dpadBtn} onPointerDown={() => doMove(1, 0)}><ChevronRight /></button>
          </div>
          <div className="text-center text-[11px] text-zinc-500 mt-2">Tap the pad, swipe, or use arrow keys</div>
        </div>
      )}

      {/* Intro overlay */}
      {phase === 'intro' && (
        <Overlay>
          <h1 className="text-3xl font-black tracking-widest text-violet-200">3D MAZE</h1>
          <p className="text-sm text-zinc-300 mt-3 max-w-xs">
            A dark maze, a watching eye. Collect the {stage.tokens} purple tokens,
            then escape through the green portal.
          </p>
          <p className="text-xs text-zinc-500 mt-2">Three stages. The maze grows darker as you go.</p>
          {tokenCharacter && (
            <p className="text-xs text-teal-300 mt-3">
              Walking as <span className="font-bold">{tokenCharacter.name}</span> — your profile character is your token in the maze.
            </p>
          )}
          <BigButton onClick={() => startStage(0)}>Enter the maze</BigButton>
        </Overlay>
      )}

      {/* Stage complete — universal end screen */}
      {phase === 'stageDone' && (
        <EndScreen
          end={buildEndScreen({
            outcome: 'complete',
            title: 'STAGE CLEAR',
            subtitle: `${stage.name} escaped. The next halls are darker.`,
            score: stageScore,
            stats: [
              { label: 'Moves', value: moves },
              { label: 'Time', value: formatTime(seconds) },
              { label: 'Stage', value: `${stageIndex + 1} of ${STAGES.length}` },
              { label: 'Score', value: stageScore },
            ],
            actions: [
              { id: 'next', label: `Enter stage ${stageIndex + 2}`, primary: true, onSelect: true },
              { id: 'home', label: 'Worlds', href: '/' },
            ],
          })}
          onAction={(id) => { if (id === 'next') startStage(stageIndex + 1); }}
        />
      )}

      {/* Victory — universal end screen */}
      {phase === 'victory' && (
        <EndScreen
          end={buildEndScreen({
            outcome: 'victory',
            title: 'THE EYE BLINKS',
            subtitle: 'All three stages escaped. The labyrinth lets you go — for now.',
            score: stageScore + 300,
            stats: [
              { label: 'Final moves', value: moves },
              { label: 'Final time', value: formatTime(seconds) },
              { label: 'Stages', value: `${STAGES.length} of ${STAGES.length}` },
              { label: 'Score', value: stageScore + 300 },
            ],
            actions: [
              { id: 'again', label: 'Walk it again', primary: true, onSelect: true },
              { id: 'home', label: 'Worlds', href: '/' },
              { id: 'share', label: 'Share run' },
            ],
          })}
          onAction={(id) => { if (id === 'again') startStage(0); }}
        />
      )}
      {/* Safari bottom-bar clearance */}
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}

function Overlay({ children }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 px-6">
      <div className="text-center border border-violet-500/40 rounded-2xl bg-black/70 px-8 py-8 max-w-sm">
        {children}
      </div>
    </div>
  );
}

function BigButton({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="mt-6 min-h-[48px] px-8 rounded-full bg-violet-700 hover:bg-violet-600 text-white font-bold tracking-widest uppercase text-sm transition-colors inline-flex items-center justify-center gap-2"
    >
      <GlyphPortal />
      <span>{children}</span>
    </button>
  );
}
