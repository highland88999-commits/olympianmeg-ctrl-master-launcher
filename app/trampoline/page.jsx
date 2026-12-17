'use client';

// app/trampoline/page.jsx — Trampoline platform-jump game.
// Bounce from trampolines and floating platforms, grab stars, climb
// to the sky gate at 240m. Fall too far below your peak and the run
// ends. Sides wrap (no barriers). Logic lives in
// lib/trampoline/engine.js; this page draws it on canvas, wears the
// wrap registry (lib/trampoline/wraps.js) with procedural fallbacks,
// and ends on the universal EndScreen with flagged derived rewards.
//
// House laws: plain circle orbs with press-glow, INFO fades after
// 7s and returns on tap, zero overlaps at 390px, fullscreen top-right.

import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/ui';
import EndScreen from '@/components/games/EndScreen';
import { buildEndScreen } from '@/lib/games/end-screen';
import { createGame, step, scoreOf, WORLD } from '@/lib/trampoline/engine';
import { TRAMPOLINE_WRAPS, trampolineWrapFor } from '@/lib/trampoline/wraps';
import { fx, unlockFx } from '@/lib/fx';
import { trampolineGoldFor, TRAMPOLINE_REWARD_FLAGGED } from '@/lib/trampoline/reward';
import {
  fetchTrampolineBoard,
  submitTrampolineScore,
  getSavedTrampolineName,
  saveTrampolineName,
} from '@/lib/trampoline/leaderboard';

const VIEW_H = 34; // metres of world visible vertically
const KIND_SURFACE = {
  ground: 'tramp-mat',
  trampoline: 'tramp-mat',
  gold: 'tramp-mat-gold',
  spring: 'tramp-spring',
  cloud: 'tramp-cloud-platform',
  'platform-wood': 'tramp-platform-wood',
  'platform-stone': 'tramp-platform-stone',
};
const KIND_COLOR = {
  ground: '#2e5a8a', trampoline: '#2e5a8a', gold: '#c9a83a', spring: '#8a8f96',
  cloud: '#cfe0ea', 'platform-wood': '#7a5a38', 'platform-stone': '#6a6f76',
};

function Orb({ label, sub, onDown, onUp, onClick, face, children, className = '' }) {
  const wrap = face ? trampolineWrapFor(face) : null;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      onPointerDown={(e) => { if (onDown) { e.preventDefault(); onDown(); } }}
      onPointerUp={() => onUp && onUp()}
      onPointerLeave={() => onUp && onUp()}
      onPointerCancel={() => onUp && onUp()}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex flex-col items-center select-none touch-none active:scale-95 transition-transform ${className}`}
    >
      <span
        aria-hidden="true"
        className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-white/50 text-white shadow-[0_8px_20px_rgba(0,0,0,0.4)] active:shadow-[0_0_26px_rgba(255,220,130,0.9)]"
        style={{ background: wrap ? wrap.fallback : 'rgba(20,40,70,0.85)' }}
      >
        {wrap && wrap.path && (
          <img src={wrap.path} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover opacity-80"
            onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        )}
        <span className="relative">{children}</span>
      </span>
      {sub && <span className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/90" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.7)' }}>{sub}</span>}
    </button>
  );
}

const Chevron = ({ dir }) => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
  </svg>
);

export default function TrampolinePage() {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const gameRef = useRef(null);
  const inputRef = useRef({ left: false, right: false });
  const imagesRef = useRef({});
  const squashRef = useRef(0);
  const infoTimerRef = useRef(null);

  const [phase, setPhase] = useState('intro'); // intro | playing | ended
  const [hud, setHud] = useState({ height: 0, stars: 0, bounces: 0 });
  const [end, setEnd] = useState(null);
  const [infoShown, setInfoShown] = useState(true);
  const [seed, setSeed] = useState(1);
  const [board, setBoard] = useState({ source: 'local', entries: [], offline: true });
  const [name, setName] = useState('');
  const [shareNote, setShareNote] = useState('');
  const runIdRef = useRef('');
  const endRef = useRef(null);

  // Preload wrap art; missing art simply never arrives and the
  // procedural fallback colours below carry the scene.
  useEffect(() => {
    for (const [id, wrap] of Object.entries(TRAMPOLINE_WRAPS)) {
      if (!wrap.path) continue;
      const img = new Image();
      img.onload = () => { imagesRef.current[id] = img; };
      img.onerror = () => { imagesRef.current[id] = null; };
      img.src = wrap.path;
    }
    setName(getSavedTrampolineName());
    fetchTrampolineBoard(5).then(setBoard);
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const armInfoFade = useCallback(() => {
    if (infoTimerRef.current) clearTimeout(infoTimerRef.current);
    infoTimerRef.current = setTimeout(() => setInfoShown(false), 7000);
  }, []);

  useEffect(() => { armInfoFade(); return () => clearTimeout(infoTimerRef.current); }, [armInfoFade]);

  const startRun = useCallback((nextSeed) => {
    runIdRef.current = `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    setShareNote('');
    gameRef.current = createGame(nextSeed);
    inputRef.current = { left: false, right: false };
    setHud({ height: 0, stars: 0, bounces: 0 });
    setEnd(null);
    setPhase('playing');
    setInfoShown(true);
    armInfoFade();
    fx.go();
  }, [armInfoFade]);

  const finishRun = useCallback((game) => {
    const victory = game.phase === 'victory';
    if (victory) fx.gameWin(); else fx.death();
    const peak = Math.floor(game.peakY);
    const score = scoreOf(game);
    const previewGold = trampolineGoldFor({ peak, stars: game.starsCollected });
    const build = (rewards, note) => buildEndScreen({
      outcome: victory ? 'victory' : 'defeat',
      title: victory ? 'SKY GATE!' : 'DOWN YOU GO',
      subtitle: victory
        ? 'You bounced all the way to the sky gate. The clouds are impressed.'
        : `You peaked at ${peak}m. The trampolines believe in you — bounce again.`,
      score,
      stats: [
        { label: 'Peak height', value: `${peak}m` },
        { label: 'Stars', value: game.starsCollected },
        { label: 'Bounces', value: game.bounces },
        { label: 'Time', value: `${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')}` },
        { label: 'Score', value: score.toLocaleString('en-US') },
        { label: 'Sky gate', value: `${WORLD.goalHeight}m` },
      ],
      rewards: previewGold > 0 ? [{
        id: 'trampoline-gold',
        label: 'Gold',
        amount: rewards && rewards.amount != null ? rewards.amount : previewGold,
        iconSurface: 'end-reward-gold',
        granted: !!(rewards && rewards.granted),
        status: rewards && rewards.granted ? 'granted' : 'derived-preview',
        note: note || TRAMPOLINE_REWARD_FLAGGED.note,
      }] : [],
      actions: [
        { id: 'again', label: 'Bounce again', primary: true, onSelect: true },
        { id: 'share', label: 'Share run', onSelect: true },
        { id: 'home', label: 'Worlds', href: '/' },
      ],
    });
    endRef.current = { peak, score, victory, stars: game.starsCollected };
    setEnd(build(null, 'Crediting your gold…'));
    setPhase('ended');
    // Server credit: amount computed server-side, idempotent per run.
    (async () => {
      try {
        const res = await fetch('/api/trampoline/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            peak, stars: game.starsCollected, bounces: game.bounces,
            seconds: Math.floor(game.time), victory, run_id: runIdRef.current,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.credited > 0) {
          setEnd(build({ amount: data.credited, granted: true }));
        } else if (res.ok && data.ok && data.alreadyCredited) {
          setEnd(build({ amount: previewGold, granted: true }));
        } else {
          const notes = {
            signed_out: 'Sign in to bank gold from your runs.',
            daily_cap: 'Daily gold cap reached — preview only for this run.',
            implausible_run: 'This run could not be verified for credit.',
          };
          setEnd(build(null, notes[data.reason] || 'Gold credit unavailable right now — preview only.'));
        }
      } catch {
        setEnd(build(null, 'Gold credit unavailable right now — preview only.'));
      }
    })();
    // Leaderboard: global when connected, on-device honestly labelled.
    const cleanName = (getSavedTrampolineName() || 'Bouncer').trim().slice(0, 24) || 'Bouncer';
    submitTrampolineScore({
      username: cleanName, peak, stars: game.starsCollected,
      bounces: game.bounces, seconds: Math.floor(game.time), victory,
    }).then(() => fetchTrampolineBoard(5).then(setBoard));
  }, []);

  // Game loop + canvas draw.
  useEffect(() => {
    if (phase !== 'playing') return undefined;
    let raf = 0;
    let last = performance.now();
    let hudAt = 0;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const game = gameRef.current;
      const canvas = canvasRef.current;
      if (!game || !canvas) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const events = step(game, dt, inputRef.current);
      for (const ev of events) {
        if (ev.startsWith('bounce:')) { squashRef.current = 1; fx.jump(); }
        else if (ev === 'star') fx.coin();
      }
      squashRef.current = Math.max(0, squashRef.current - dt * 5);
      draw(canvas, game, imagesRef.current, squashRef.current);
      if (now - hudAt > 150) {
        hudAt = now;
        setHud({ height: Math.floor(game.peakY), stars: game.starsCollected, bounces: game.bounces });
      }
      if (game.phase !== 'playing') {
        cancelAnimationFrame(raf);
        draw(canvas, game, imagesRef.current, 0);
        finishRun(game);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, finishRun]);

  // Draw the intro scene once (and on resize) so the title sits over
  // the real climb, not a blank.
  useEffect(() => {
    if (phase !== 'intro') return undefined;
    if (!gameRef.current) gameRef.current = createGame(seed);
    const drawOnce = () => {
      if (canvasRef.current && gameRef.current) draw(canvasRef.current, gameRef.current, imagesRef.current, 0);
    };
    drawOnce();
    const t = setTimeout(drawOnce, 600); // after wrap art lands
    window.addEventListener('resize', drawOnce);
    return () => { clearTimeout(t); window.removeEventListener('resize', drawOnce); };
  }, [phase, seed]);

  // Keyboard steering.
  useEffect(() => {
    const down = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = true;
    };
    const up = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const toggleFullscreen = () => {
    fx.tap();
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stageRef.current && stageRef.current.requestFullscreen) stageRef.current.requestFullscreen().catch(() => {});
    } catch { /* fullscreen is a nicety */ }
  };

  const onEndAction = async (id) => {
    if (id === 'share') {
      const e = endRef.current || {};
      const text = e.victory
        ? `I bounced to the sky gate in Trampoline Climb — ${e.peak}m, ${e.stars} stars, score ${Number(e.score || 0).toLocaleString('en-US')}!`
        : `I peaked at ${e.peak}m in Trampoline Climb — ${e.stars} stars, score ${Number(e.score || 0).toLocaleString('en-US')}. Beat that!`;
      const url = 'https://olympusverse.com/trampoline';
      try {
        if (navigator.share) { await navigator.share({ title: 'Trampoline Climb', text, url }); setShareNote('Shared!'); }
        else if (navigator.clipboard) { await navigator.clipboard.writeText(`${text} ${url}`); setShareNote('Copied — paste it anywhere.'); }
        else setShareNote(url);
      } catch { /* share sheet dismissed — no note needed */ }
      return;
    }
    if (id === 'again') {
      const next = seed + 1;
      setSeed(next);
      startRun(next);
    }
  };

  return (
    <div ref={stageRef} className="fixed inset-0 overflow-hidden bg-[#7fb2d9] select-none" style={{ touchAction: 'none' }}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-label="Trampoline bounce climb game" />
      <BackButton label="Worlds" />

      {/* Fullscreen (top-right) + INFO under it — stacked, no overlap */}
      <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 flex flex-col items-center gap-2">
        <Orb label="Fullscreen" face="tramp-orb-fullscreen" onClick={toggleFullscreen}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </Orb>
        <Orb label="Info" sub="Info" face="tramp-orb-info" onClick={() => { fx.tap(); setInfoShown(true); armInfoFade(); }}>
          <span className="text-xl font-black italic">i</span>
        </Orb>
      </div>

      {/* HUD — clear of back (left) and the orb stack (right) */}
      {phase === 'playing' && (
        <div className="pointer-events-none absolute left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-10 -translate-x-1/2">
          <div
            className="flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2 text-sm font-black text-white"
            style={{
              background: `url(${trampolineWrapFor('tramp-hud-pill').path}) center/cover, rgba(10,24,42,0.72)`,
              fontVariantNumeric: 'tabular-nums', letterSpacing: 0,
            }}
          >
            <span>{hud.height}m</span>
            <span aria-label={`${hud.stars} stars`}>★ {hud.stars}</span>
            <span className="text-white/70">gate {WORLD.goalHeight}m</span>
          </div>
        </div>
      )}

      {/* INFO panel — fades after 7s, tap to dismiss, INFO orb restores */}
      {infoShown && phase !== 'ended' && (
        <button
          type="button"
          onClick={() => setInfoShown(false)}
          className={`absolute left-1/2 z-10 -translate-x-1/2 border border-white/40 text-center text-white shadow-[0_12px_32px_rgba(0,0,0,0.35)] ${phase === 'playing'
            ? 'top-[calc(max(0.75rem,env(safe-area-inset-top))+3.4rem)] w-[min(86vw,320px)] rounded-full px-4 py-1.5'
            : 'top-[calc(max(0.75rem,env(safe-area-inset-top))+4.25rem)] w-[min(92vw,340px)] rounded-3xl px-5 py-4'}`}
          style={{ background: `url(${trampolineWrapFor('tramp-info-block').path}) center/cover, ${trampolineWrapFor('tramp-info-block').fallback}` }}
          aria-label="How to play. Tap to dismiss."
        >
          {phase === 'playing' ? (
            <span className="block truncate text-xs font-bold">
              Steer with the orbs · grab stars · gate at {WORLD.goalHeight}m
            </span>
          ) : (
            <>
              <span className="block text-xs font-black uppercase tracking-[0.25em]">Trampoline Climb</span>
              <span className="mt-2 block text-sm leading-relaxed">
                Every landing bounces. Steer with the orbs, grab stars, ride gold
                mats and springs, and reach the sky gate at {WORLD.goalHeight}m.
                Fall too far below your peak and the run ends. Sides wrap around.
              </span>
            </>
          )}
        </button>
      )}

      {shareNote && phase === 'ended' && (
        <div className="absolute left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+0.25rem)] z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/60 px-4 py-1.5 text-sm font-bold text-white">
          {shareNote}
        </div>
      )}

      {/* Leaderboard — global when connected, on-device labelled */}
      {phase === 'intro' && (
        <div
          className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-3 z-20 w-[168px] rounded-2xl border border-white/35 px-3 py-2.5 text-white shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
          style={{ background: `url(${trampolineWrapFor('tramp-board-panel').path}) center/cover, rgba(16,36,58,0.88)` }}
        >
          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
            {board.offline ? 'On-device board' : 'Global board'}
          </div>
          {board.entries.length === 0 ? (
            <div className="mt-1 text-xs text-white/80">No runs yet — be first.</div>
          ) : (
            <ol className="mt-1 space-y-0.5 text-xs font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {board.entries.slice(0, 5).map((e, i) => (
                <li key={i} className="flex items-baseline gap-1.5">
                  <span className="text-amber-200">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{e.username}</span>
                  <span>{e.peak}m</span>
                </li>
              ))}
            </ol>
          )}
          <input
            value={name}
            onChange={(e) => { setName(e.target.value.slice(0, 24)); saveTrampolineName(e.target.value.slice(0, 24)); }}
            placeholder="Your name"
            aria-label="Leaderboard name"
            className="mt-2 w-full rounded-full border border-white/35 bg-black/35 px-3 py-1 text-xs font-bold text-white placeholder:text-white/60"
          />
        </div>
      )}

      {/* Intro */}
      {phase === 'intro' && (
        <div className="absolute inset-x-0 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-6 text-center">
          <h1
            className="text-4xl font-black uppercase tracking-[0.14em]"
            style={{
              backgroundImage: `url(${trampolineWrapFor('tramp-letter-wrap').path}), linear-gradient(180deg,#ffffff,#bfe0f5 55%,#f5b93f)`,
              backgroundSize: 'cover, 100% 100%',
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
              filter: 'drop-shadow(0 3px 10px rgba(20,50,90,0.65))',
            }}
          >
            Trampoline
          </h1>
          <p className="mt-2 max-w-[320px] text-sm font-semibold text-white" style={{ textShadow: '0 1px 8px rgba(20,50,90,0.8)' }}>
            Bounce to the sky gate at {WORLD.goalHeight}m.
          </p>
          <Orb label="Start bouncing" sub="Bounce" face="tramp-orb-jump" className="mt-5" onClick={() => startRun(seed)}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </Orb>
        </div>
      )}

      {/* Steering orbs */}
      {phase === 'playing' && (
        <>
          <div className="absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-4 z-20">
            <Orb label="Steer left" face="tramp-orb-left"
              onDown={() => { inputRef.current.left = true; }}
              onUp={() => { inputRef.current.left = false; }}>
              <Chevron dir="left" />
            </Orb>
          </div>
          <div className="absolute bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 z-20">
            <Orb label="Steer right" face="tramp-orb-right"
              onDown={() => { inputRef.current.right = true; }}
              onUp={() => { inputRef.current.right = false; }}>
              <Chevron dir="right" />
            </Orb>
          </div>
        </>
      )}

      {phase === 'ended' && end && <EndScreen end={end} onAction={onEndAction} />}
    </div>
  );
}

// --- Canvas drawing -------------------------------------------------
function draw(canvas, game, images, squash) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const scale = h / VIEW_H;
  const camBottom = Math.max(-4, Math.min(game.peakY - 10, game.player.y - 12));
  const toX = (x) => (x / WORLD.width) * w;
  const toY = (y) => h - (y - camBottom) * scale;

  // Sky: wrap art when delivered, altitude-blended gradient until then.
  const altitude = Math.max(0, Math.min(1, camBottom / WORLD.goalHeight));
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, altitude > 0.6 ? '#4a5a9a' : '#6fa8d8');
  sky.addColorStop(1, altitude > 0.6 ? '#c98a6a' : '#cfe6f5');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const skyImg = images[altitude > 0.85 ? 'tramp-sky-sunset' : altitude > 0.6 ? 'tramp-sky-dusk' : 'tramp-sky-day'];
  if (skyImg) {
    ctx.globalAlpha = 0.85;
    ctx.drawImage(skyImg, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  // Meadow far below (catalog wrap) while it is still in view.
  const meadow = images['tramp-ground-meadow'];
  const groundY = toY(0);
  if (groundY < h + 80) {
    if (meadow) ctx.drawImage(meadow, 0, groundY, w, h - groundY + 40);
    else { ctx.fillStyle = '#4a7a3a'; ctx.fillRect(0, groundY, w, h - groundY + 40); }
  }

  // Sky gate ring.
  const gateY = toY(game.goalY);
  if (gateY > -80 && gateY < h + 80) {
    const ring = images['tramp-goal-ring'];
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w / 2, gateY, w * 0.34, 26, 0, 0, Math.PI * 2);
    ctx.clip();
    if (ring) ctx.drawImage(ring, w / 2 - w * 0.34, gateY - 26, w * 0.68, 52);
    else { ctx.fillStyle = '#c9a83a'; ctx.fillRect(w / 2 - w * 0.34, gateY - 26, w * 0.68, 52); }
    ctx.restore();
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(w / 2, gateY, w * 0.34, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Platforms (drawn at x and x±width so wrap-around reads cleanly).
  for (const plat of game.platforms) {
    const y = toY(plat.y);
    if (y < -60 || y > h + 60) continue;
    const pw = (plat.w / WORLD.width) * w;
    for (const offset of [-w, 0, w]) {
      const x = toX(plat.x) - pw / 2 + offset;
      if (x + pw < 0 || x > w) continue;
      drawPlatform(ctx, plat, x, y, pw, images);
    }
  }

  // Stars.
  for (const star of game.stars) {
    if (star.collected) continue;
    const y = toY(star.y);
    if (y < -40 || y > h + 40) continue;
    const x = toX(star.x);
    const img = images['tramp-star'];
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, x - 15, y - 15, 30, 30);
      ctx.restore();
    } else {
      drawStar(ctx, x, y, 14, '#ffd76a');
    }
  }

  // The bouncer: round, joyful, squash-and-stretch. Original art
  // sheet is in the package; until then this drawn face carries it.
  const p = game.player;
  const px = toX(p.x);
  const py = toY(p.y);
  const stretch = Math.max(-0.25, Math.min(0.35, p.vy / 90));
  const rx = 17 * (1 + squash * 0.35 - stretch * 0.4);
  const ry = 17 * (1 - squash * 0.3 + stretch);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(px, py + 4, rx * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(px - 6, py - ry - 6, 4, px, py - ry, rx * 1.6);
  body.addColorStop(0, '#ffb37a');
  body.addColorStop(1, '#e06a3a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(px, py - ry, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes look where you steer; mouth opens on the way up.
  const look = Math.max(-4, Math.min(4, p.vx * 0.35));
  ctx.fillStyle = '#26221e';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(px + s * rx * 0.36 + look, py - ry - ry * 0.15, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#26221e';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (p.vy > 6) ctx.arc(px + look, py - ry + ry * 0.28, 5, 0, Math.PI * 2);
  else ctx.arc(px + look, py - ry + ry * 0.18, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function drawPlatform(ctx, plat, x, y, pw, images) {
  const surface = plat.kind === 'platform-stone' && plat.y > 190
    ? 'tramp-platform-gold'
    : KIND_SURFACE[plat.kind];
  const img = images[surface];
  const isTramp = plat.kind === 'trampoline' || plat.kind === 'gold' || plat.kind === 'ground';
  if (isTramp) {
    // Frame legs + mat ellipse.
    ctx.strokeStyle = '#4a4238';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const s of [0.12, 0.88]) {
      ctx.beginPath();
      ctx.moveTo(x + pw * s, y + 4);
      ctx.lineTo(x + pw * s + (s < 0.5 ? -7 : 7), y + 26);
      ctx.stroke();
    }
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + pw / 2, y, pw / 2, 11, 0, 0, Math.PI * 2);
    ctx.clip();
    if (img) ctx.drawImage(img, x, y - 11, pw, 22);
    else { ctx.fillStyle = KIND_COLOR[plat.kind]; ctx.fillRect(x, y - 11, pw, 22); }
    ctx.restore();
    ctx.strokeStyle = plat.kind === 'gold' ? '#ffe9b0' : '#dfe9f2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + pw / 2, y, pw / 2, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Centre target ring.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + pw / 2, y, pw * 0.16, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  const ph = plat.kind === 'cloud' ? 20 : 15;
  ctx.save();
  ctx.beginPath();
  if (plat.kind === 'cloud') ctx.ellipse(x + pw / 2, y + ph / 2, pw / 2, ph / 2 + 4, 0, 0, Math.PI * 2);
  else ctx.roundRect(x, y, pw, ph, 7);
  ctx.clip();
  if (img) ctx.drawImage(img, x, y - 4, pw, ph + 8);
  else { ctx.fillStyle = KIND_COLOR[plat.kind]; ctx.fillRect(x, y - 4, pw, ph + 8); }
  ctx.restore();
  if (plat.kind === 'cloud' && images['tramp-cloud-edge']) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(x + pw / 2, y + ph, pw / 2, ph * 0.55, 0, 0, Math.PI);
    ctx.clip();
    ctx.drawImage(images['tramp-cloud-edge'], x, y + ph * 0.4, pw, ph);
    ctx.restore();
  }
  if (plat.kind === 'spring') {
    ctx.strokeStyle = '#e8ecf2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const sx = x + 6 + (pw - 12) * (i / 4);
      const sy = y - 3 - (i % 2 === 0 ? 0 : 7);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const sx = x + Math.cos(a) * rad;
    const sy = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
}
