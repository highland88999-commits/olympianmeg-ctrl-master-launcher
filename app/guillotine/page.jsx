// Guillotine — "a 300-year-old machine, rebuilt in 3D" pocket universe.
// Port of highland88999-commits/Guillotine. Cinematic flow: tap to begin,
// tap to approach the machine, then examine its parts and work the winch:
// press-and-hold the winch wheel to raise the blade (it ratchets), then tap
// the raised blade to let it drop onto a fresh-cut log.
// Head Chop game (Merlin's queue): swap the log for your cartoon head —
// the blade drops at an unknown moment, yank your head out in time or it
// pops off with a star burst and respawns. Playful, no gore. Rewards are
// derived + flagged on the universal end screen, never granted here.
"use client";

import { useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/ui';
import { AresButton, ARES } from '@/components/ares/ares-chrome';
import { fx, unlockFx } from '@/lib/fx';
import { supabase } from '@/lib/supabase';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import { createMachine, STATES } from './stateMachine.js';
import { createGuillotineScene, PART_LABELS } from './scene.js';
import { createHeadGame, HEAD_PHASES } from './headGame.js';
import EndScreen from '@/components/games/EndScreen';
import { buildEndScreen } from '@/lib/games/end-screen';
import {
  GUILLOTINE_LEADER, GUILLOTINE_STORAGE_KEY, beheadingBoard,
  mergeBeheadings, sanitizeBeheadings,
} from '@/lib/guillotine/leaderboard';
import { loadAccountSync, saveAccountSync } from '@/lib/account-sync';

const RING_C = 2 * Math.PI * 52; // progress ring circumference (r=52)

const COPY = {
  [STATES.IDLE]: { title: 'THE GUILLOTINE', sub: 'Tap to begin' },
  [STATES.APPROACH]: { title: 'THE GUILLOTINE', sub: 'Tap to approach the machine' },
  [STATES.ENTERING]: { title: '', sub: '' },
  [STATES.INSIDE]: {
    title: '',
    sub: 'A 300-year-old machine, rebuilt in 3D. Drag to look around — tap a part to learn what it is. Hold the winch wheel to raise the blade.',
  },
  [STATES.RAISING]: { title: '', sub: 'Winching the blade up…' },
  [STATES.READY]: { title: '', sub: 'The blade is raised. Tap the blade to let it drop.' },
  [STATES.DROPPING]: { title: '', sub: '' },
  [STATES.SPLIT]: { title: 'Clean split.', sub: 'The log is split. A fresh log is set on the stand.' },
};

export default function GuillotinePage() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const machineRef = useRef(null);
  const holdingRef = useRef(false);
  const animRafRef = useRef(0);
  const ringFgRef = useRef(null);
  const lastPctRef = useRef(-1);
  const downPosRef = useRef(null);
  const audioRef = useRef(null);

  const [phase, setPhase] = useState(STATES.IDLE);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [partId, setPartId] = useState(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const [celebrateKey, setCelebrateKey] = useState(null); // achievement celebration
  // Head Chop game state.
  const headGameRef = useRef(null);
  const headRafRef = useRef(0);
  const infoTimerRef = useRef(null);
  const stageRef = useRef(null);
  const [mode, setMode] = useState('log'); // 'log' | 'head'
  const [headHud, setHeadHud] = useState(null);
  const [headEnd, setHeadEnd] = useState(null);
  const [infoShown, setInfoShown] = useState(false);
  // Most-beheadings board (Merlin Dec 20): King Louis the IV
  // leads; the player's all-time chop count persists device +
  // account (max-wins, never lowered by a stale device).
  const [beheadings, setBeheadings] = useState(0);
  const [boardShown, setBoardShown] = useState(false);
  const beheadingsRef = useRef(0);
  const recordBeheading = () => {
    const next = sanitizeBeheadings(beheadingsRef.current) + 1;
    beheadingsRef.current = next;
    setBeheadings(next);
    try { localStorage.setItem(GUILLOTINE_STORAGE_KEY, String(next)); } catch {}
    saveAccountSync('guillotine', { beheadings: next, updatedAt: Date.now() });
  };
  useEffect(() => {
    let local = 0;
    try { local = sanitizeBeheadings(localStorage.getItem(GUILLOTINE_STORAGE_KEY)); } catch {}
    beheadingsRef.current = local;
    setBeheadings(local);
    loadAccountSync('guillotine').then((bundle) => {
      if (!bundle) return;
      const merged = mergeBeheadings(beheadingsRef.current, bundle.beheadings);
      beheadingsRef.current = merged;
      setBeheadings(merged);
      try { localStorage.setItem(GUILLOTINE_STORAGE_KEY, String(merged)); } catch {}
    }).catch(() => {});
  }, []);

  const armInfoFade = () => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => setInfoShown(false), 7000);
  };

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
  // NOTE: guillotine-dead-center ("perfect-center drop") and
  // guillotine-master-executioner ("3 perfect drops in a row") are NOT
  // wired: the machine has no aim or accuracy at all — the blade just
  // drops onto the log. They stay unwired until an aim mechanic exists.

  // Wooden thunk: low thump + filtered noise crack. Created lazily on the
  // first user gesture so mobile autoplay policies are satisfied.
  const playThunk = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioRef.current) audioRef.current = new Ctx();
      const ctx = audioRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
      const len = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.4, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(f).connect(g2).connect(ctx.destination);
      src.start(t);
    } catch (e) {
      /* audio is a nicety, never a blocker */
    }
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    // unlock FX on first gesture (deep links may land here without the hub)
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    const machine = createMachine();
    machineRef.current = machine;
    const scene = createGuillotineScene(canvasRef.current, {
      reducedMotion: mq.matches,
      onZoomComplete: () => {
        machine.zoomComplete();
        setPhase(machine.getState());
        setInfoShown(true);
        armInfoFade();
        fx.checkpoint(); // at the machine: soft chime
      },
      onSplit: () => {
        playThunk();
        // Haptic-only: playThunk already makes the chop sound — this layers
        // the matching heavy thud underneath without doubling the audio.
        fx.pulse([70, 60, 160]);
      },
    });
    sceneRef.current = scene;
    return () => {
      cancelAnimationFrame(headRafRef.current);
      clearTimeout(infoTimerRef.current);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      cancelAnimationFrame(animRafRef.current);
      scene.dispose();
      sceneRef.current = null;
      if (audioRef.current) audioRef.current.close().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Frame loop driving the state machine while it is active.
  const stopLoop = () => cancelAnimationFrame(animRafRef.current);
  const startLoop = () => {
    stopLoop();
    let last = performance.now();
    const tick = (now) => {
      const machine = machineRef.current;
      const scene = sceneRef.current;
      if (!machine || !scene) return;
      const dt = (now - last) / 1000;
      last = now;
      const before = machine.getState();
      const next = machine.update(dt, holdingRef.current);
      const lift = machine.getLift();

      if (next === STATES.RAISING) {
        scene.setLift(lift);
        const pct = Math.round(lift * 100);
        if (pct !== lastPctRef.current) {
          lastPctRef.current = pct;
          if (ringFgRef.current) ringFgRef.current.style.strokeDashoffset = String(RING_C * (1 - lift));
        }
      } else if (next === STATES.DROPPING) {
        scene.setDropProgress(machine.getDropProgress());
      } else if (next === STATES.SPLIT && before !== STATES.SPLIT) {
        scene.triggerSplit();
        setBannerDismissed(false);
        award('guillotine-first-drop');
      } else if (next === STATES.INSIDE && before === STATES.SPLIT) {
        scene.resetLog();
      }

      if (next !== before) {
        if (next === STATES.INSIDE || next === STATES.READY) scene.setRaising(false);
        if (next === STATES.READY && before !== STATES.READY) fx.confirm(); // blade raised: medium confirmation
        setPhase(next);
      }

      // Keep looping while the machine is doing something animated.
      if (next === STATES.RAISING || next === STATES.DROPPING || next === STATES.SPLIT) {
        animRafRef.current = requestAnimationFrame(tick);
      }
    };
    animRafRef.current = requestAnimationFrame(tick);
  };

  const handleOverlayTap = () => {
    const machine = machineRef.current;
    const scene = sceneRef.current;
    if (!machine || !scene) return;
    const before = machine.getState();
    machine.tap();
    const after = machine.getState();
    if (after !== before) {
      if (after === STATES.ENTERING) scene.beginZoom();
      fx.tap(); // cinematic advance: tiny tick
      setPhase(after);
    }
  };

  const handleCanvasDown = (e) => {
    if (mode === 'head') return; // head game is orb-driven
    const machine = machineRef.current;
    const scene = sceneRef.current;
    if (!machine || !scene) return;
    const x = e.clientX ?? (e.touches && e.touches[0] && e.touches[0].clientX);
    const y = e.clientY ?? (e.touches && e.touches[0] && e.touches[0].clientY);
    if (x == null || y == null) return;
    downPosRef.current = { x, y };

    const state = machine.getState();
    if (state === STATES.INSIDE && scene.hitLever(x, y)) {
      machine.beginRaise();
      scene.setRaising(true);
      holdingRef.current = true;
      lastPctRef.current = -1;
      setPartId(null);
      setPhase(STATES.RAISING);
      fx.tap(); // grabbed the winch: tiny tick
      startLoop();
    }
  };

  const handleCanvasUp = (e) => {
    if (mode === 'head') { holdingRef.current = false; downPosRef.current = null; return; }
    const machine = machineRef.current;
    const scene = sceneRef.current;
    holdingRef.current = false;
    if (!machine || !scene || !downPosRef.current) {
      downPosRef.current = null;
      return;
    }
    const x = e.clientX ?? (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientX);
    const y = e.clientY ?? (e.changedTouches && e.changedTouches[0] && e.changedTouches[0].clientY);
    const { x: dx, y: dy } = downPosRef.current;
    downPosRef.current = null;
    if (x == null || y == null) return;
    // Only treat near-stationary presses as taps (orbit drags are excluded).
    if (Math.hypot(x - dx, y - dy) > 10) return;

    const state = machine.getState();
    if (state === STATES.READY && scene.hitBlade(x, y)) {
      machine.dropBlade();
      scene.beginDrop();
      setPartId(null);
      setPhase(STATES.DROPPING);
      fx.tap(); // released the blade: tiny tick
      startLoop();
    } else if (state === STATES.INSIDE) {
      const id = scene.hitPart(x, y);
      setPartId(id);
    }
  };

  const handleDropButton = () => {
    const machine = machineRef.current;
    const scene = sceneRef.current;
    if (!machine || !scene || machine.getState() !== STATES.READY) return;
    machine.dropBlade();
    scene.beginDrop();
    setPartId(null);
    setPhase(STATES.DROPPING);
    fx.tap(); // released the blade: tiny tick
    startLoop();
  };

  // ── Head Chop game ──────────────────────────────────────────────
  const syncHeadHud = () => {
    if (headGameRef.current) setHeadHud(headGameRef.current.getState());
  };

  const finishHeadGame = () => {
    const game = headGameRef.current;
    if (!game) return;
    const st = game.getState();
    const victory = game.outcome() === 'victory';
    if (victory) fx.gameWin(); else fx.death();
    setHeadEnd(buildEndScreen({
      outcome: victory ? 'victory' : 'defeat',
      title: victory ? 'HEAD SAVED!' : 'HEAD OFF!',
      subtitle: victory
        ? `You yanked your head out ${st.escapes} of ${st.rounds} times. It stays on — mostly.`
        : `Chopped ${st.chops} times, escaped ${st.escapes}. Good news: it always grows back.`,
      score: st.score,
      stats: [
        { label: 'Escapes', value: st.escapes },
        { label: 'Chops', value: st.chops },
        { label: 'Best streak', value: st.bestStreak },
        { label: 'Flinches', value: st.flinches },
        { label: 'Fastest yank', value: st.fastestYank == null ? '—' : `${st.fastestYank.toFixed(2)}s` },
        { label: 'Score', value: st.score },
      ],
      actions: [
        { id: 'again', label: 'Chop again', primary: true, onSelect: true },
        { id: 'home', label: 'Worlds', href: '/' },
        { id: 'share', label: 'Share run' },
      ],
    }));
  };

  const runHeadLoop = () => {
    cancelAnimationFrame(headRafRef.current);
    let last = performance.now();
    const tick = (now) => {
      const game = headGameRef.current;
      const scene = sceneRef.current;
      if (!game || !scene) return;
      const dt = (now - last) / 1000;
      last = now;
      const events = game.update(dt);
      const st = game.getState();
      if (st.phase === HEAD_PHASES.FALLING) {
        const progress = 1 - st.windowLeft / st.windowTotal;
        scene.setLift(1 - Math.pow(Math.max(0, Math.min(1, progress)), 2));
      }
      for (const ev of events) {
        if (ev === 'drop') fx.warn();
        else if (ev === 'chopped') {
          scene.setLift(0); scene.triggerChop(); recordBeheading();
        }
        else if (ev === 'respawned') { scene.respawnHead(); fx.checkpoint(); }
        else if (ev === 'round') { scene.resetSubject(); scene.setLift(1); }
        else if (ev === 'done') { syncHeadHud(); finishHeadGame(); return; }
      }
      syncHeadHud();
      if (st.phase !== HEAD_PHASES.READY && st.phase !== HEAD_PHASES.DONE) {
        headRafRef.current = requestAnimationFrame(tick);
      }
    };
    headRafRef.current = requestAnimationFrame(tick);
  };

  const enterHeadMode = () => {
    const scene = sceneRef.current;
    if (!scene) return;
    headGameRef.current = createHeadGame();
    setHeadEnd(null);
    setPartId(null);
    setMode('head');
    scene.setSubject('head');
    scene.setLift(1);
    syncHeadHud();
    setInfoShown(true);
    armInfoFade();
    fx.menuOpen();
  };

  const exitHeadMode = () => {
    const scene = sceneRef.current;
    cancelAnimationFrame(headRafRef.current);
    setHeadEnd(null);
    setMode('log');
    if (scene) {
      scene.setSubject('log');
      scene.resetLog();
      scene.setLift(0);
    }
    fx.menuClose();
  };

  const startHeadRound = () => {
    const game = headGameRef.current;
    const scene = sceneRef.current;
    if (!game || !scene) return;
    scene.resetSubject();
    scene.setLift(1);
    game.start();
    syncHeadHud();
    fx.tap();
    runHeadLoop();
  };

  const yankHead = () => {
    const game = headGameRef.current;
    const scene = sceneRef.current;
    if (!game || !scene) return;
    const result = game.yank();
    if (result === 'escaped') {
      scene.triggerEscape();
      fx.victory();
    } else if (result === 'flinched') {
      scene.triggerEscape();
      fx.error();
    }
    syncHeadHud();
  };

  const toggleFullscreen = () => {
    fx.tap();
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stageRef.current && stageRef.current.requestFullscreen) {
        stageRef.current.requestFullscreen().catch(() => {});
      }
    } catch { /* fullscreen is a nicety */ }
  };

  const copy = COPY[phase] || COPY[STATES.IDLE];
  const part = partId ? PART_LABELS[partId] : null;
  const showOverlay = phase === STATES.IDLE || phase === STATES.APPROACH;
  const showHint = phase === STATES.INSIDE && mode === 'log';
  const showRing = phase === STATES.RAISING;
  const showDrop = phase === STATES.READY;
  const showBanner = phase === STATES.SPLIT && !bannerDismissed;

  return (
    <div ref={stageRef} className="fixed inset-0 bg-[#0a0705] overflow-hidden select-none" style={{ touchAction: 'none' }}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block outline-none"
        onPointerDown={handleCanvasDown}
        onPointerUp={handleCanvasUp}
        onPointerCancel={() => {
          holdingRef.current = false;
          downPosRef.current = null;
        }}
        onPointerLeave={() => {
          holdingRef.current = false;
        }}
        aria-label="The Guillotine, a 300-year-old machine rebuilt in 3D. An interactive scene."
      />

      {/* Back */}
      <BackButton label="Worlds" />

      {/* Intro overlay */}
      {showOverlay && (
        <button
          onClick={handleOverlayTap}
          className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center guillotine-landing cursor-pointer"
          style={{ touchAction: 'manipulation' }}
          aria-label={copy.sub}
        >
          {/* ARES interior art: mythic backdrop behind the intro menu */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src="/images/guillotine/guillotine-bg.webp"
              alt=""
              draggable={false}
              className="h-full w-full object-cover opacity-55"
            />
            <span
              className="absolute inset-0"
              style={{ background: 'linear-gradient(180deg, rgba(10,7,5,0.25) 0%, rgba(10,7,5,0.9) 100%)' }}
            />
          </span>
          <span className="guillotine-title relative text-white px-5">{copy.title}</span>
          <span className="guillotine-ticker relative mt-6">{copy.sub}</span>
        </button>
      )}

      {/* Inside hint */}
      {showHint && (
        <div className="absolute bottom-[12%] left-0 right-0 z-20 text-center pointer-events-none px-6">
          <span className="guillotine-hint">{copy.sub}</span>
        </div>
      )}

      {/* Part label card (examine mode) */}
      {part && (
        <div className="absolute bottom-[24%] left-1/2 -translate-x-1/2 z-20 w-[min(92vw,420px)] px-2">
          <div className="relative overflow-hidden bg-black/70 border border-amber-400/40 rounded-2xl px-5 py-4 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: `url('${ARES.panelTile}')`,
                backgroundSize: '512px 512px',
                opacity: 0.3,
              }}
            />
            <div className="relative">
            <div className="text-amber-100 text-sm font-bold tracking-[0.25em] uppercase">{part.name}</div>
            <div className="text-zinc-300 text-sm mt-2 leading-relaxed">{part.blurb}</div>
            <AresButton
              icon="check"
              tone="gold"
              onClick={() => setPartId(null)}
              className="mt-3"
              style={{ touchAction: 'manipulation' }}
            >
              Got it
            </AresButton>
            </div>
          </div>
        </div>
      )}

      {/* Winch progress ring */}
      {showRing && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none">
          <div className="relative w-[132px] h-[132px]">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,180,80,0.15)" strokeWidth="8" />
              <circle
                ref={ringFgRef}
                cx="60" cy="60" r="52" fill="none"
                stroke="#ffd700" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C}
                style={{ filter: 'drop-shadow(0 0 6px #ffd700)', transition: 'stroke-dashoffset 80ms linear' }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-amber-100 text-xs tracking-[0.25em] uppercase">
              Winch
            </span>
          </div>
          <span className="guillotine-hint mt-4">{copy.sub}</span>
        </div>
      )}

      {/* Drop button (ready state) */}
      {showDrop && (
        <div className="absolute bottom-[12%] left-0 right-0 z-20 flex flex-col items-center px-6">
          <span className="guillotine-hint mb-4 text-center">{copy.sub}</span>
          <AresButton
            icon="skull"
            tone="crimson"
            onClick={handleDropButton}
            style={{ touchAction: 'manipulation' }}
          >
            Drop the blade
          </AresButton>
        </div>
      )}

      {/* Split banner */}
      {showBanner && (
        <div className="absolute top-[10%] left-0 right-0 z-20 text-center px-6 pointer-events-none">
          <div className="guillotine-banner">{copy.title}</div>
          <div className="guillotine-hint mt-3">{copy.sub}</div>
          <AresButton
            icon="eye"
            tone="gold"
            onClick={() => setBannerDismissed(true)}
            className="pointer-events-auto mt-5"
            style={{ touchAction: 'manipulation' }}
          >
            Admire the machine
          </AresButton>
        </div>
      )}

      {/* Fullscreen (top-right) + INFO under it — stacked, no overlap */}
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex flex-col items-center gap-2">
        <button type="button" aria-label="Fullscreen" onClick={toggleFullscreen}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/50 bg-black/70 text-amber-100 transition active:scale-95 active:shadow-[0_0_24px_rgba(255,200,100,0.85)] select-none touch-manipulation">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
        <button type="button" aria-label="Info" onClick={() => { fx.tap(); setInfoShown(true); armInfoFade(); }}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/50 bg-black/70 text-lg font-black italic text-amber-100 transition active:scale-95 active:shadow-[0_0_24px_rgba(255,200,100,0.85)] select-none touch-manipulation">
          i
        </button>
      </div>

      {/* INFO panel — 7s fade, tap to dismiss, INFO orb restores */}
      {infoShown && phase === STATES.INSIDE && !headEnd && (
        <button type="button" onClick={() => setInfoShown(false)} aria-label="How it works. Tap to dismiss."
          className="absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+8.5rem)] z-20 w-[min(92vw,340px)] -translate-x-1/2 rounded-3xl border border-amber-400/40 bg-black/80 px-5 py-4 text-center text-amber-50 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
          <span className="block text-xs font-black uppercase tracking-[0.25em] text-amber-200">
            {mode === 'head' ? 'Head Chop' : 'The Guillotine'}
          </span>
          <span className="mt-2 block text-sm leading-relaxed text-zinc-200">
            {mode === 'head'
              ? 'Your cartoon head is in. The blade drops when you least expect it — hit YANK to pull out in time. Too slow and it pops off, rolls around dizzy, and respawns. Ten rounds.'
              : 'Hold the winch wheel to raise the blade, tap the blade to drop it on the log. Or tap HEAD CHOP and put your own cartoon head in instead.'}
          </span>
        </button>
      )}

      {/* Mode toggle orb — bottom-left, clear of centre controls */}
      {phase === STATES.INSIDE && !headEnd && (
        <div className="absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-4 z-30">
          <button type="button" onClick={mode === 'head' ? exitHeadMode : enterHeadMode}
            aria-label={mode === 'head' ? 'Back to the log' : 'Play Head Chop'}
            className="flex flex-col items-center select-none touch-manipulation active:scale-95 transition-transform">
            <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300/70 bg-[#3a2410] text-amber-100 shadow-[0_8px_20px_rgba(0,0,0,0.5)] active:shadow-[0_0_26px_rgba(255,210,120,0.9)]">
              {mode === 'head' ? (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" />
                </svg>
              ) : (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="10" r="6" /><path d="M9 21c0-2 1.3-3 3-3s3 1 3 3" />
                </svg>
              )}
            </span>
            <span className="mt-1 max-w-[76px] text-center text-[10px] font-bold uppercase leading-tight tracking-widest text-amber-100" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>
              {mode === 'head' ? 'Log mode' : 'Head chop'}
            </span>
          </button>
        </div>
      )}

      {/* Head Chop HUD + controls */}
      {mode === 'head' && headHud && !headEnd && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-20 -translate-x-1/2">
            <div className="flex items-center gap-3 whitespace-nowrap rounded-full bg-black/60 px-4 py-2 text-sm font-black text-amber-50">
              <span>Round {Math.min(headHud.round, headHud.rounds)}/{headHud.rounds}</span>
              <span className="text-emerald-300">Saved {headHud.escapes}</span>
              <span className="text-rose-300">Chopped {headHud.chops}</span>
              <span>{headHud.score}</span>
            </div>
          </div>

          <div className="absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center">
            <div aria-live="polite" className="mb-3 max-w-[300px] text-center text-sm font-bold text-amber-50" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.9)' }}>
              {headHud.phase === HEAD_PHASES.READY && 'Head in. Blade up. Ready when you are.'}
              {headHud.phase === HEAD_PHASES.WAITING && 'Steady… steady…'}
              {headHud.phase === HEAD_PHASES.FALLING && 'YANK!'}
              {headHud.phase === HEAD_PHASES.ESCAPED && `Saved! +${headHud.lastPoints}`}
              {headHud.phase === HEAD_PHASES.CHOPPED && `Pop! Head off — respawning in ${Math.ceil(headHud.respawnLeft)}…`}
              {headHud.phase === HEAD_PHASES.FLINCHED && 'Flinched! The blade never moved. Again.'}
            </div>
            {headHud.phase === HEAD_PHASES.READY && (
              <button type="button" onClick={startHeadRound} aria-label="Start the round"
                className="flex flex-col items-center select-none touch-manipulation active:scale-95 transition-transform">
                <span aria-hidden="true" className="flex h-[84px] w-[84px] items-center justify-center rounded-full border-2 border-amber-300 bg-[#5a3410] text-amber-50 shadow-[0_0_22px_rgba(255,190,90,0.5)] active:shadow-[0_0_34px_rgba(255,220,140,0.95)]">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                </span>
                <span className="mt-1 text-[11px] font-bold uppercase tracking-widest text-amber-100">Start</span>
              </button>
            )}
            {(headHud.phase === HEAD_PHASES.WAITING || headHud.phase === HEAD_PHASES.FALLING) && (
              <button type="button" onPointerDown={(e) => { e.preventDefault(); yankHead(); }} aria-label="Yank your head out"
                className="flex flex-col items-center select-none touch-none active:scale-95 transition-transform">
                <span aria-hidden="true" className={`flex h-[92px] w-[92px] items-center justify-center rounded-full border-2 text-lg font-black tracking-widest text-white ${headHud.phase === HEAD_PHASES.FALLING ? 'border-rose-200 bg-[#8a1e2e] shadow-[0_0_36px_rgba(255,90,110,0.9)]' : 'border-amber-300/80 bg-[#5a2418] shadow-[0_0_22px_rgba(255,170,90,0.55)]'} active:shadow-[0_0_40px_rgba(255,230,160,1)]`}>
                  YANK
                </span>
              </button>
            )}
          </div>
        </>
      )}

      {/* Most-beheadings board (Dec 20): BOARD orb + panel */}
      {phase === STATES.INSIDE && !headEnd && (
        <div className="absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-30">
          <button type="button" onClick={() => { fx.tap(); setBoardShown((v) => !v); }}
            aria-label="Most beheadings leaderboard"
            className="flex flex-col items-center select-none touch-manipulation active:scale-95 transition-transform">
            <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-amber-300/70 bg-[#3a2410] text-amber-100 shadow-[0_8px_20px_rgba(0,0,0,0.5)] active:shadow-[0_0_26px_rgba(255,210,120,0.9)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 21h16M6 21V10M12 21V4M18 21v-7" />
              </svg>
            </span>
            <span className="mt-1 max-w-[76px] text-center text-[10px] font-bold uppercase leading-tight tracking-widest text-amber-100" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>
              Board
            </span>
          </button>
        </div>
      )}
      {boardShown && phase === STATES.INSIDE && !headEnd && (
        <div className="absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+8.5rem)] z-20 w-[min(92vw,340px)] -translate-x-1/2 rounded-3xl border border-amber-400/40 bg-black/85 px-5 py-4 text-amber-50 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
          <div className="text-center text-xs font-black uppercase tracking-[0.25em] text-amber-200">
            Most beheadings
          </div>
          <ol className="mt-3 space-y-2">
            {beheadingBoard(beheadings).map((row) => (
              <li key={row.name} className="flex items-baseline justify-between gap-3">
                <span className={row.you ? 'font-black text-amber-200' : 'font-bold'}>
                  {row.rank}. {row.name}{row.rank === 1 ? ' 👑' : ''}
                </span>
                <span className="font-black tabular-nums">
                  {row.beheadings.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-center text-xs leading-relaxed text-zinc-300">
            {GUILLOTINE_LEADER.note} Your count is saved on this
            device and synced to your account when signed in.
          </p>
        </div>
      )}

      {/* Head Chop end screen — universal, derived rewards flagged */}
      {headEnd && (
        <EndScreen
          end={headEnd}
          onAction={(id) => {
            if (id === 'again') {
              headGameRef.current = createHeadGame();
              setHeadEnd(null);
              if (sceneRef.current) { sceneRef.current.resetSubject(); sceneRef.current.setLift(1); }
              syncHeadHud();
            }
          }}
        />
      )}

      {reducedMotion && (
        <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-20 text-[10px] tracking-widest uppercase text-zinc-500 pointer-events-none">
          Calm mode
        </div>
      )}

      <style>{`
        .guillotine-landing {
          background:
            radial-gradient(ellipse 60% 45% at 50% 38%, rgba(255,170,80,0.10), transparent 70%),
            radial-gradient(ellipse 45% 35% at 72% 70%, rgba(255,68,204,0.08), transparent 70%),
            radial-gradient(ellipse 50% 40% at 28% 72%, rgba(0,220,255,0.08), transparent 70%),
            linear-gradient(rgba(10,7,5,0.55), rgba(10,7,5,0.92));
        }
        .guillotine-title {
          font-size: clamp(2rem, 9vw, 4rem);
          letter-spacing: 0.35em;
          text-indent: 0.35em;
          text-shadow: 0 0 18px rgba(255,180,80,0.8), 0 0 46px rgba(255,68,204,0.5);
          animation: guillotine-float 4.5s ease-in-out infinite;
        }
        .guillotine-ticker {
          font-size: clamp(0.85rem, 3.5vw, 1.15rem);
          letter-spacing: 0.3em;
          text-indent: 0.3em;
          color: #ffd9a0;
          text-shadow: 0 0 12px rgba(255,180,80,0.7);
          animation: guillotine-pulse 1.6s ease-in-out infinite;
        }
        .guillotine-hint {
          font-size: clamp(0.8rem, 3.2vw, 1.1rem);
          letter-spacing: 0.25em;
          text-indent: 0.25em;
          color: #ffe7c4;
          text-shadow: 0 0 12px rgba(255,180,80,0.8);
          animation: guillotine-hintfade 12s forwards;
        }
        .guillotine-banner {
          font-size: clamp(1.2rem, 5vw, 2.2rem);
          letter-spacing: 0.3em;
          text-indent: 0.3em;
          color: #fff7ea;
          text-shadow: 0 0 16px rgba(255,180,80,0.9), 0 0 44px rgba(255,255,255,0.5);
        }
        @keyframes guillotine-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes guillotine-pulse { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }
        @keyframes guillotine-hintfade { 0%,70% { opacity: 1; } 100% { opacity: 0.35; } }
        @media (prefers-reduced-motion: reduce) {
          .guillotine-title, .guillotine-ticker { animation: none; }
        }
      `}</style>
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
