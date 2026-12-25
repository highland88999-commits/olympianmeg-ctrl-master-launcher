'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { fx, unlockFx } from '@/lib/fx';
import { supabase } from '@/lib/supabase';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import { createLevel, step, resizeLevel } from './game';
import { fetchLeaderboard, submitScore, getSavedName, saveName } from '@/lib/dk-hero/leaderboard';
import DkHeroWorld from '@/components/dk-hero/DkHeroWorld';
import CharacterPicker from '@/components/characters/CharacterPicker';
import { DK_WRAPS } from '@/lib/dk-hero/world';

const STEP = 1 / 60;

// --- DIONYSUS interior treatment: SVG glyph system (zero image weight) ---
const GLYPHS = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  replay: 'M12 5V1L7 6l5 5V7c3.3 0 6 2.7 6 6s-2.7 6-6 6-6-2.7-6-6H4c0 4.4 3.6 8 8 8s8-3.6 8-8-3.6-8-8-8z',
  left: 'M15.5 4.5 8 12l7.5 7.5 1.8-1.8L11.6 12l5.7-5.7z',
  right: 'M8.5 4.5 16 12l-7.5 7.5-1.8-1.8L12.4 12 6.7 6.3z',
  up: 'M12 8.5 4.5 16l1.8 1.8L12 12.1l5.7 5.7 1.8-1.8z',
  down: 'M12 15.5l7.5-7.5-1.8-1.8L12 11.9 6.3 6.2 4.5 8z',
  jump: 'M12 3l8 8h-5v10h-6V11H4z',
};
function Icon({ name, size = 22, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={GLYPHS[name]} />
    </svg>
  );
}

// Wrap law (Merlin Dec 25 2026): every menu/HUD surface wears the
// dk-hero catalog pack — panel wrap on panels, orbs wrap on the
// plain circle controls, letters filled with the letter graphic.
const letterText = {
  backgroundImage: `url(${DK_WRAPS.letter})`,
  backgroundSize: 'cover',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};
const panelWrap = {
  backgroundImage: `linear-gradient(rgba(5,8,20,0.78), rgba(5,8,20,0.78)), url(${DK_WRAPS.panel})`,
  backgroundSize: 'cover',
};
const orbWrap = {
  backgroundImage: `linear-gradient(rgba(5,8,20,0.45), rgba(5,8,20,0.45)), url(${DK_WRAPS.orbs})`,
  backgroundSize: 'cover',
};

function LeaderboardPanel({ board }) {
  return (
    <div className="mt-5 w-full max-w-sm rounded-xl border border-amber-400/40 px-4 py-3 text-left" style={panelWrap}>
      <p className="text-sm font-black uppercase tracking-widest text-amber-300">Global leaderboard</p>
      <p className="mt-1 text-xs text-zinc-400">
        {board.offline
          ? 'On this device for now — the global board is not connected yet.'
          : 'Every hero, one tower. Highest score wins.'}
      </p>
      {board.entries.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-400">No scores yet. Be the first hero on the board.</p>
      ) : (
        <ol className="mt-2 space-y-1">
          {board.entries.map((e, i) => (
            <li key={i} className="flex items-baseline gap-2 text-sm">
              <span className="w-6 shrink-0 font-black text-amber-300">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold text-white">{e.username}</span>
              <span className="shrink-0 text-xs uppercase tracking-wider text-zinc-400">Lv {e.level}</span>
              <span className="shrink-0 font-black text-cyan-200">{Number(e.score).toLocaleString('en-US')}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export default function DKHeroPage() {
  const wrapRef = useRef(null);
  const stateRef = useRef(null);
  const inputRef = useRef({ left: false, right: false, up: false, down: false, jump: false });
  const timeRef = useRef(0);
  const accRef = useRef(0);
  const lastHudRef = useRef({ score: -1, lives: -1, levelNum: -1, status: '' });

  const [screen, setScreen] = useState('title'); // title | playing | gameover
  const [hud, setHud] = useState({ score: 0, lives: 3, levelNum: 1 });
  const [board, setBoard] = useState({ source: 'local', entries: [], offline: true });
  const [name, setName] = useState('');
  const [submitState, setSubmitState] = useState('idle'); // idle | saving | global | queued
  const submittedRef = useRef(false);

  const refreshBoard = useCallback(async () => {
    const res = await fetchLeaderboard(10);
    setBoard(res);
  }, []);

  useEffect(() => {
    setName(getSavedName());
    refreshBoard();
  }, [refreshBoard]);

  const submitRun = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const clean = (name || 'Hero').trim().slice(0, 24) || 'Hero';
    saveName(clean);
    setSubmitState('saving');
    const res = await submitScore({ username: clean, score: hud.score, level: hud.levelNum });
    setSubmitState(res.source === 'global' ? 'global' : 'queued');
    refreshBoard();
  }, [name, hud.score, hud.levelNum, refreshBoard]);

  const [celebrateKey, setCelebrateKey] = useState(null); // achievement celebration
  const deathsThisLevelRef = useRef(0);

  // Fire-and-forget achievement grant. Signed-in users only (guests earn
  // nothing server-side); the banner shows only when the server confirms
  // a fresh award (awarded=false means already held — no repeat celebration).
  const getToken = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    } catch { return null; }
  };
  const award = (key) => {
    grantAchievement(key, getToken).then((r) => {
      if (r && r.awarded) setCelebrateKey((cur) => cur ?? key);
    }).catch(() => {});
  };
  // NOTE: dk-hero-siege-breaker ("complete the final level") is NOT wired:
  // levels advance forever (createLevel(levelNum + 1)) — there is no final
  // level. A "hit" here is a barrel death ('died' event, lives lost).
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const screenRef = useRef(screen);
  const pausedRef = useRef(paused);
  screenRef.current = screen;
  pausedRef.current = paused;

  const syncHud = useCallback(() => {
    const s = stateRef.current;
    if (!s) return;
    const last = lastHudRef.current;
    if (s.score !== last.score || s.lives !== last.lives || s.levelNum !== last.levelNum || s.status !== last.status) {
      lastHudRef.current = { score: s.score, lives: s.lives, levelNum: s.levelNum, status: s.status };
      setHud({ score: s.score, lives: s.lives, levelNum: s.levelNum });
      if (s.status === 'gameover' && screenRef.current === 'playing') {
        setScreen('gameover');
      }
    }
  }, []);

  const fitWorld = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const W = wrap.clientWidth;
    const H = wrap.clientHeight;
    if (W === 0 || H === 0) return;
    if (stateRef.current) {
      if (stateRef.current.W !== W || stateRef.current.H !== H) {
        resizeLevel(stateRef.current, W, H);
      }
    } else {
      stateRef.current = createLevel(1, W, H);
    }
  }, []);

  const startGame = useCallback(() => {
    const wrap = wrapRef.current;
    const W = wrap ? wrap.clientWidth : window.innerWidth;
    const H = wrap ? wrap.clientHeight : window.innerHeight;
    stateRef.current = createLevel(1, W, H);
    timeRef.current = 0;
    accRef.current = 0;
    lastHudRef.current = { score: -1, lives: -1, levelNum: -1, status: '' };
    inputRef.current = { left: false, right: false, up: false, down: false, jump: false };
    submittedRef.current = false;
    setSubmitState('idle');
    setPaused(false);
    setScreen('playing');
    syncHud();
  }, [syncHud]);

  // Main loop + input + resize wiring (runs once).
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    // unlock FX on first gesture (deep links may land here without the hub)
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    fitWorld();
    let raf = 0;
    let last = performance.now();

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const state = stateRef.current;
      if (!state) return;

      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;

      // Reduced motion freezes the pre-start backdrop; once the player taps
      // play (explicit gesture), the interactive game runs.
      const active = screenRef.current === 'playing' && !pausedRef.current;
      if (active) {
        timeRef.current += dt;
        accRef.current += dt;
        let guard = 0;
        while (accRef.current >= STEP && guard < 5) {
          const events = step(state, inputRef.current, STEP);
          accRef.current -= STEP;
          guard++;
          for (const ev of events) {
            if (ev === 'next-level') {
              const W = state.W, H = state.H;
              stateRef.current = createLevel(state.levelNum + 1, W, H, {
                score: state.score,
                lives: state.lives,
              });
              deathsThisLevelRef.current = 0;
              break;
            }
            // Game feel, routed through the central FX library.
            if (ev === 'jump') fx.jump(); // soft spring blip
            else if (ev === 'jumped-over') fx.coin(); // barrel dodged: bright chirp
            else if (ev === 'died') { fx.death(); deathsThisLevelRef.current += 1; } // long rumble
            else if (ev === 'level-clear') {
              fx.levelUp(); // rising arpeggio
              if (state.levelNum === 1) award('dk-hero-top-of-the-tower');
              if (deathsThisLevelRef.current === 0) award('dk-hero-barrel-dodger');
            }
            else if (ev === 'respawn') fx.checkpoint(); // soft chime
            else if (ev === 'game-over') deathsThisLevelRef.current = 0;
            // 'land' and 'barrel-spawned' are ambient — no FX. 'game-over'
            // follows 'died'; the death rumble already covered the moment.
          }
          if (stateRef.current !== state) break; // level advanced; use fresh state
        }
        syncHud();
      } else if (screenRef.current !== 'playing' && !mq.matches) {
        // Title / game-over backdrop keeps the starfield alive.
        timeRef.current += dt;
      }

    };
    raf = requestAnimationFrame(frame);

    const keymap = {
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
    };
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (keymap[e.code]) {
        inputRef.current[keymap[e.code]] = true;
        e.preventDefault();
      } else if (e.code === 'Space') {
        if (!e.repeat) inputRef.current.jump = true;
        e.preventDefault();
      }
    };
    const onKeyUp = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (keymap[e.code]) {
        inputRef.current[keymap[e.code]] = false;
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', fitWorld);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', fitWorld);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
    };
  }, [fitWorld, syncHud]);

  const bindHold = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      if (key === 'jump') inputRef.current.jump = true;
      else inputRef.current[key] = true;
    },
    onPointerUp: (e) => {
      e.preventDefault();
      if (key !== 'jump') inputRef.current[key] = false;
    },
    onPointerLeave: () => {
      if (key !== 'jump') inputRef.current[key] = false;
    },
    onPointerCancel: () => {
      if (key !== 'jump') inputRef.current[key] = false;
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  const btn =
    'select-none touch-none flex items-center justify-center w-16 h-16 rounded-full border border-cyan-300/50 text-cyan-100 text-2xl font-black';

  return (
    <div ref={wrapRef} className="fixed inset-0 bg-black overflow-hidden" style={{ touchAction: 'none' }}>
      {/* 3D miniature tower: wrapped world, user's travelling
          character as the miniature hero (native climber until ready). */}
      <DkHeroWorld stateRef={stateRef} timeRef={timeRef} />
      <CharacterPicker
        surface="dk-hero"
        variant="orb"
        accent="#fbbf24"
        style={{ left: 14, top: screen === 'playing' ? 118 : 18 }}
        onPick={(characterId) => {
          try {
            window.dispatchEvent(new CustomEvent('olympus:character-pick', {
              detail: { world: 'dk-hero', characterId },
            }));
          } catch { /* bus is a courtesy */ }
        }}
      />

      {/* HUD */}
      <div className="absolute left-0 right-0 flex items-center justify-between px-4 py-3 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
        <div className="flex gap-5 rounded-full border border-amber-400/30 px-4 py-1.5 text-sm font-bold tracking-widest uppercase" style={panelWrap}>
          <span className="text-amber-300">Score <span className="text-white">{hud.score}</span></span>
          <span className="text-amber-300">Lives <span className="text-white">{hud.lives}</span></span>
          <span className="text-amber-300">Level <span className="text-white">{hud.levelNum}</span></span>
        </div>
        {screen === 'playing' && (
          <button
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume game' : 'Pause game'}
            className="pointer-events-auto min-w-[44px] min-h-[44px] px-3 rounded-lg bg-zinc-800/80 border border-zinc-600 text-zinc-200 flex items-center gap-2"
          >
            <Icon name={paused ? 'play' : 'pause'} size={18} />
            <span className="text-sm font-bold uppercase tracking-wider">{paused ? 'Resume' : 'Pause'}</span>
          </button>
        )}
      </div>

      {/* Title screen */}
      {screen === 'title' && (
        <div className="absolute inset-0 flex flex-col items-center overflow-y-auto bg-black/60 px-6 py-10 text-center" style={{ touchAction: 'auto' }}>
          <h1 className="text-4xl font-black tracking-widest uppercase" style={letterText}>
            Arcade Climber
          </h1>
          <p className="mt-1 text-sm font-bold tracking-[0.3em] text-cyan-300 uppercase">Barrel Siege</p>
          <p className="mt-4 max-w-sm text-zinc-300">
            Your character, miniature in the tower. Climb the ladders, jump over the rolling barrels, and reach the ship at the top.
          </p>
          <p className="mt-2 text-xs text-zinc-500 uppercase tracking-wider">
            {reducedMotion ? 'Tap to play' : 'Arrow keys or WASD to move · Space to jump'}
          </p>
          <button
            onClick={startGame}
            className="mt-6 min-w-[44px] min-h-[44px] px-8 py-3 rounded-full border border-amber-300/70 text-amber-100 text-lg font-black uppercase tracking-widest flex items-center gap-3" style={orbWrap}
          >
            <Icon name="play" size={22} />
            {reducedMotion ? 'Tap to play' : 'Play'}
          </button>
          <LeaderboardPanel board={board} />
        </div>
      )}

      {/* Paused */}
      {screen === 'playing' && paused && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70">
          <p className="text-2xl font-black text-white uppercase tracking-widest">Paused</p>
          <button
            onClick={() => setPaused(false)}
            className="mt-4 min-w-[44px] min-h-[44px] px-8 py-3 rounded-full border border-cyan-300/70 text-cyan-100 text-lg font-black uppercase tracking-widest flex items-center gap-3" style={orbWrap}
          >
            <Icon name="play" size={22} />
            Resume
          </button>
        </div>
      )}

      {/* Game over */}
      {screen === 'gameover' && (
        <div className="absolute inset-0 flex flex-col items-center overflow-y-auto bg-black/70 px-6 py-10 text-center" style={{ touchAction: 'auto' }}>
          <p className="text-3xl font-black text-red-400 uppercase tracking-widest">Game over</p>
          <p className="mt-3 text-zinc-300">Final score: <span className="text-white font-bold">{hud.score}</span> · Level <span className="text-white font-bold">{hud.levelNum}</span></p>
          <div className="mt-4 flex w-full max-w-sm items-stretch gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 24))}
              placeholder="Your hero name"
              maxLength={24}
              aria-label="Your hero name for the leaderboard"
              className="min-w-0 flex-1 rounded-xl border border-cyan-400/40 bg-zinc-900/90 px-4 py-3 text-white placeholder:text-zinc-500"
            />
            <button
              onClick={submitRun}
              disabled={submitState === 'saving' || submitState === 'global' || submitState === 'queued'}
              className="shrink-0 rounded-xl bg-cyan-400 px-4 py-3 font-black uppercase tracking-wider text-black disabled:opacity-50"
            >
              {submitState === 'saving' ? 'Saving' : submitState === 'idle' ? 'Save score' : 'Saved'}
            </button>
          </div>
          {submitState === 'global' && <p className="mt-2 text-sm text-cyan-200">On the global board.</p>}
          {submitState === 'queued' && <p className="mt-2 text-sm text-amber-200">Saved on this device — it joins the global board when it connects.</p>}
          <button
            onClick={startGame}
            className="mt-6 min-w-[44px] min-h-[44px] px-8 py-3 rounded-full border border-amber-300/70 text-amber-100 text-lg font-black uppercase tracking-widest flex items-center gap-3" style={orbWrap}
          >
            <Icon name="replay" size={22} />
            Play again
          </button>
          <LeaderboardPanel board={board} />
        </div>
      )}

      {/* Touch controls */}
      {screen === 'playing' && !paused && (
        <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
          <div className="flex gap-3">
            <button aria-label="Move left" className={btn} style={orbWrap} {...bindHold('left')}><Icon name="left" size={26} /></button>
            <button aria-label="Move right" className={btn} style={orbWrap} {...bindHold('right')}><Icon name="right" size={26} /></button>
          </div>
          <div className="flex gap-3">
            <button aria-label="Climb up" className={btn} style={orbWrap} {...bindHold('up')}><Icon name="up" size={26} /></button>
            <button aria-label="Climb down" className={btn} style={orbWrap} {...bindHold('down')}><Icon name="down" size={26} /></button>
          </div>
          <button
            aria-label="Jump"
            className="select-none touch-none flex flex-col items-center justify-center w-20 h-20 rounded-full border-2 border-amber-300/70 text-amber-100 text-lg font-black uppercase"
            style={orbWrap}
            {...bindHold('jump')}
          >
            <Icon name="jump" size={22} />
            Jump
          </button>
        </div>
      )}
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
