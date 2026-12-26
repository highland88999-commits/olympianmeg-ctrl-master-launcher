'use client';

// /life — SPARK FLIGHT, now a 3D game (Merlin, Dec 26 2026: "I
// feel like this should be converted to a 3d game"). The orbital
// matrix and the PILOT game logic are the same systems as before
// (app/life/orbits.js + app/life/game.js, untouched); the 2D
// canvas renderer is gone and the whole thing stands in a real
// 3D space (components/life/LifeWorld.jsx) wearing the life wrap
// pack: sky, rings, bodies, spark, shards, surges, shield rings,
// HUD panels, title letters and orb faces.

import { useCallback, useEffect, useRef, useState } from 'react';
import PassageLink from '@/components/styx/PassageLink';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import LifeWorld from '@/components/life/LifeWorld';
import {
  createProceduralMatrix,
  monthProgress,
  orbitStatus,
  sysStatus,
  zoneForZoom,
  nextAlignmentIn,
  formatCycle,
  alignmentActive,
} from './orbits';
import { LIFE_WRAPS } from '@/lib/life/world';
import { fx, unlockFx } from '@/lib/fx';

const FONT = "ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace";

// Title letters filled with the life letter wrap.
const letterStyle = {
  backgroundImage: `url(${LIFE_WRAPS.letter})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  filter: 'drop-shadow(0 0 10px rgba(103,232,249,0.45))',
};
const panelStyle = {
  backgroundImage: `linear-gradient(rgba(2,6,16,0.78), rgba(2,6,16,0.78)), url(${LIFE_WRAPS.panel})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
};

export default function LifePage() {
  const [matrix, setMatrix] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const [slowBoot, setSlowBoot] = useState(false);
  const [webglFail, setWebglFail] = useState(false);
  const [game, setGame] = useState(null);
  const [hudTick, setHudTick] = useState(0);
  const apiRef = useRef(null);
  const joyRef = useRef({ fwd: 0, strafe: 0 });

  useEffect(() => {
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    setReducedMotion(!!(mq && mq.matches));
    // Procedural generation (Merlin, bug report 2026-10-22): a
    // fresh seed is minted on every visit and the orbital matrix
    // is generated from it — no two visits replay the same fixed
    // system. The seed is shown in the HUD (SEED line).
    setMatrix(createProceduralMatrix());
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (ready) return undefined;
    const t = setTimeout(() => setSlowBoot(true), 350);
    return () => clearTimeout(t);
  }, [ready]);

  const onHud = useCallback((next) => {
    setGame(next);
    setHudTick((t) => t + 1);
  }, []);
  const startPilot = useCallback(() => {
    unlockFx();
    fx.tap();
    if (apiRef.current) apiRef.current.start();
  }, []);
  const resetView = useCallback(() => {
    if (apiRef.current) apiRef.current.resetView();
  }, []);

  const s = matrix;
  void hudTick; // re-render pulse so the matrix readouts stay live
  const progress = s ? monthProgress(s) : 0;
  const aligning = s ? alignmentActive(s) && !reducedMotion : false;
  const playing = !!(game && game.playing);

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-black select-none"
      style={{ touchAction: 'none', fontFamily: FONT }}
      role="application"
      aria-label="Life — Spark Flight, a 3D orbital matrix game"
    >
      <PassageLink />
      {s && !webglFail && (
        <LifeWorld
          matrix={s}
          reducedMotion={reducedMotion}
          joyRef={joyRef}
          apiRef={apiRef}
          onHud={onHud}
          onReady={() => setReady(true)}
          onWebglFail={() => setWebglFail(true)}
        />
      )}
      {webglFail && (
        <div className="absolute inset-0 flex items-center justify-center px-6" style={panelStyle}>
          <p className="text-center text-sm tracking-widest text-cyan-100">
            Spark Flight needs WebGL for its 3D matrix, and this browser could not start it.
            Try a browser with WebGL turned on.
          </p>
        </div>
      )}

      {/* HUD */}
      <div className="absolute left-0 right-0 flex items-start justify-between gap-3 px-4 sm:px-5 pointer-events-none" style={{ top: 'max(3.5rem, calc(env(safe-area-inset-top) + 3rem))' }}>
        <div className="relative overflow-hidden px-4 py-3 border-l-2 border-cyan-400/80 max-w-[72vw] rounded-r-lg" style={panelStyle}>
          <div className="text-[10px] sm:text-[11px] tracking-[0.3em] uppercase text-cyan-300/90">
            Orbital Matrix · 3D
          </div>
          <h1 className="text-xl sm:text-3xl font-bold tracking-widest mt-0.5" style={letterStyle}>
            SPARK FLIGHT
          </h1>
          <div className="text-[11px] sm:text-xs text-neutral-300 mt-1.5 tracking-wider">
            ZONE: <span className="text-cyan-300 font-bold">{s ? zoneForZoom(s.zoom) : '—'}</span>
            {' · '}SYS: <span className="text-emerald-300 font-bold">{s ? sysStatus(s) : '—'}</span>
          </div>
          <div className="text-[11px] sm:text-xs text-neutral-300 mt-0.5 tracking-wider">
            ORBIT: <span className="text-amber-300 font-bold">{s ? orbitStatus(s) : '—'}</span>
            {' · '}SEED: <span className="text-violet-300 font-bold">{s ? s.seed : '—'}</span>
          </div>
          <div className="mt-2">
            <div className="text-[10px] sm:text-[11px] text-neutral-400 tracking-wider flex justify-between gap-3">
              <span>MONTH CYCLE</span>
              <span className="text-emerald-300 font-bold">{formatCycle(progress)}</span>
            </div>
            <div
              className="mt-1 h-1.5 w-40 sm:w-52 bg-white/10 rounded overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.round(progress * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Month cycle progress"
            >
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-300 rounded"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
          <div className="text-[10px] sm:text-[11px] text-neutral-400 mt-1.5 tracking-wider">
            NEXT ALIGNMENT: <span className="text-teal-300">{s ? nextAlignmentIn(s) : '—'}</span>
          </div>
          {reducedMotion && (
            <div className="text-[10px] text-neutral-400 mt-1 tracking-wider">
              HELD STILL — REDUCED MOTION
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          {aligning && (
            <div className="text-white text-xs sm:text-sm font-bold tracking-[0.3em] animate-pulse px-2">
              ALIGNMENT
            </div>
          )}
          {game && game.playing && (
            <div className="flex items-center gap-3 px-3 py-2 border border-white/15 rounded-lg text-[10px] sm:text-[11px] tracking-[0.2em] uppercase" style={panelStyle}>
              <span className="text-neutral-200">
                Score <span className="text-amber-300 font-bold">{game.score}</span>
              </span>
              <span className="text-neutral-200 flex items-center gap-1">
                Hull
                <span className="flex gap-0.5" aria-label={`${game.hull} of ${game.maxHull} hull`}>
                  {Array.from({ length: game.maxHull }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block w-2 h-3 rounded-[2px] ${i < game.hull ? 'bg-cyan-300' : 'bg-white/15'}`}
                    />
                  ))}
                </span>
              </span>
              <span className={game.shield ? 'text-cyan-300 font-bold' : 'text-neutral-400'}>
                Shield {game.shield ? `${game.shieldT}s` : '—'}
              </span>
              <span className="text-neutral-200">
                Lv <span className="text-fuchsia-300 font-bold">{game.level}</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Game-over panel */}
      {game && game.gameOver && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none px-4">
          <div className="pointer-events-auto relative overflow-hidden border border-white/15 rounded-lg px-8 py-6 text-center max-w-sm" style={panelStyle}>
            <div className="text-[10px] tracking-[0.3em] uppercase text-rose-300/90">
              Out of hull
            </div>
            <div className="text-4xl font-bold mt-2" style={letterStyle}>{game.score}</div>
            <div className="text-[11px] tracking-[0.2em] uppercase text-neutral-300 mt-1">
              Best {game.best}
            </div>
            <div className="mt-5 flex justify-center">
              <OrbButton
                accent="#67e8f9"
                art={LIFE_WRAPS.orbs}
                size={72}
                onClick={startPilot}
                ariaLabel="Fly again"
              >
                <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>↻</span>
                <OrbLabel>FLY AGAIN</OrbLabel>
              </OrbButton>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 flex justify-center pointer-events-none px-4" style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <p className="text-[10px] sm:text-xs tracking-[0.25em] uppercase text-white/50 text-center">
          {playing
            ? 'Guide your spark — dodge the shards, grab the surges'
            : reducedMotion
              ? 'Six rings, held in frame'
              : 'Drag to tilt the matrix · scroll or pinch to zoom'}
        </p>
      </div>

      {/* Universal controls: joystick steers the spark; PILOT and
          RESET are plain circle orbs wearing the life orb wrap. */}
      <ControlsCore
        world="life"
        accent="#67e8f9"
        hideCharacterPicker
        onMove={(x, y) => { joyRef.current.strafe = x; joyRef.current.fwd = y; }}
        infoTitle="Life — Spark Flight"
        info={(
          <div>
            <p>Six orbital rings turn around the core, generated fresh from a new seed every visit.</p>
            <p>Tap PILOT to fly your spark in 3D: dodge the void shards, grab golden surges for speed and score, and catch shield rings to shatter one shard safely. Shards fly faster every level and start homing in at level 4. Three hull hits end the flight.</p>
            <p>Steer with the joystick, by dragging, or with arrow keys / WASD. When you are not flying, drag to tilt the matrix and scroll or pinch to zoom.</p>
          </div>
        )}
      >
        {game && !game.playing && !game.gameOver && (
          <OrbButton
            accent="#67e8f9"
            art={LIFE_WRAPS.orbs}
            size={64}
            onClick={startPilot}
            ariaLabel="Play: guide your spark through the matrix"
          >
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>➤</span>
            <OrbLabel>PILOT</OrbLabel>
          </OrbButton>
        )}
        <OrbButton
          accent="#67e8f9"
          art={LIFE_WRAPS.orbs}
          size={56}
          onClick={resetView}
          ariaLabel="Reset the orbital view"
        >
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>⟲</span>
          <OrbLabel>RESET</OrbLabel>
        </OrbButton>
      </ControlsCore>

      {!ready && slowBoot && !webglFail && (
        <div className="absolute inset-0 z-30 flex items-center justify-center" role="status" style={panelStyle}>
          <p className="text-xs tracking-[0.3em] uppercase text-amber-200/90 animate-pulse">
            Aligning the rings…
          </p>
        </div>
      )}
      <div aria-hidden="true" className="player-clear" />
    </div>
  );
}
