'use client';

// components/alien-predator/GameShell.jsx — shared page shell for the
// Alien / Predator / Crossover worlds: universal Blade Runner controls
// (left stick, drag-look staying where left, WASD + Shift), plain
// circle orbs only, fullscreen top-right, 7-second info block,
// persistence + BASE adapter, tracker beeps, portal crossing with
// incursion state preserved. Each world supplies logic + scene.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { REALM_INFO_FADE_MS } from '@/components/useRealmInfoFade';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { isOrbTouch } from '@/lib/blade-runner/look';
import {
  INCURSION_STORAGE_KEY, PORTAL_STORAGE_KEY, parseIncursion,
  parsePortalState, serializeIncursion,
} from '@/lib/alien-predator/shared';

const STICK_RADIUS = 60;

export default function GameShell({
  worldKey, route, title, subtitle, accent, background, base,
  createGame, snapshotGame, Scene, actions, choices,
  statusLines, infoHint, portal, overlay, progressExtra, panelArt,
}) {
  const gameRef = useRef(null);
  if (!gameRef.current) gameRef.current = createGame(null);
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0 });
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const stageRef = useRef(null);
  const portalCooldownRef = useRef(0);
  const audioRef = useRef(null);
  const [touchUI, setTouchUI] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });
  const [hud, setHud] = useState(() => snapshotGame(gameRef.current));
  const [infoHidden, setInfoHidden] = useState(false);
  // Briefing/outcome owns the screen (Merlin phone verdict Dec 14):
  // gameplay HUD stands down until a contract is chosen / run ends.
  const briefing = !!(hud && hud.phase === 'briefing' && choices && choices.length > 0);
  const outcomeShown = !!(hud && hud.outcome);
  const hudLive = !briefing && !outcomeShown;

  const refresh = useCallback(() => {
    setHud(snapshotGame(gameRef.current));
  }, [snapshotGame]);

  // Incursion arrival: a creature crossed into this realm earlier.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(INCURSION_STORAGE_KEY);
      const incursion = parseIncursion(raw);
      if (incursion && incursion.to === worldKey) {
        gameRef.current = createGame(incursion);
        window.localStorage.removeItem(INCURSION_STORAGE_KEY);
        refresh();
      }
    } catch { /* storage unavailable: fresh run */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worldKey]);

  // Yield rule (house pattern): announce the bottom-right action grid
  // so the Concourse master orb lifts clear while gameplay HUD is up.
  useEffect(() => {
    const announce = (visible) => {
      try { window.dispatchEvent(new CustomEvent('olympus:game-orbs', { detail: { visible, lift: 230 } })); } catch { /* bus is a courtesy */ }
    };
    announce(hudLive);
    const t1 = setTimeout(() => announce(hudLive), 600);
    const t2 = setTimeout(() => announce(hudLive), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); announce(false); };
  }, [hudLive]);

  useEffect(() => {
    const fade = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(fade);
  }, []);
  useEffect(() => {
    const onTouch = () => setTouchUI(true);
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  // HUD mirror + portal crossing check.
  useEffect(() => {
    const id = setInterval(() => {
      refresh();
      const game = gameRef.current;
      if (!portal || !game || game.outcome || game.phase === 'briefing') return;
      const p = game.player;
      const doors = Array.isArray(portal) ? portal : [portal];
      const door = doors.find((d0) => d0.enabled && Math.hypot(p.x - d0.x, p.z - d0.z) < 2.4);
      if (!door) return;
      const portalDoor = door;
      if (Date.now() > portalCooldownRef.current) {
        portalCooldownRef.current = Date.now() + 8000;
        try {
          const creature = typeof portalDoor.creature === 'function' ? portalDoor.creature(game) : null;
          const payload = creature
            ? serializeIncursion(creature, worldKey, portalDoor.to)
            : null;
          if (payload) window.localStorage.setItem(INCURSION_STORAGE_KEY, JSON.stringify(payload));
          const state = parsePortalState(window.localStorage.getItem(PORTAL_STORAGE_KEY));
          state.crossings += 1;
          state.lastCrossingAt = Date.now();
          window.localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(state));
        } catch { /* crossing still happens */ }
        window.location.href = portalDoor.href;
      }
    }, 250);
    return () => clearInterval(id);
  }, [refresh, portal, worldKey]);

  // Tracker beeps: sound is the primary channel (design §6.2).
  useEffect(() => {
    if (!hud || !hud.beepInterval) return undefined;
    const id = setInterval(() => {
      try {
        if (!audioRef.current) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          audioRef.current = new Ctx();
        }
        const ctx = audioRef.current;
        if (ctx.state === 'suspended') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = hud.nearestRange != null && hud.nearestRange < 8 ? 1320 : 880;
        gain.gain.setValueAtTime(0.045, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } catch { /* audio is a tell, never a blocker */ }
    }, Math.max(180, hud.beepInterval * 1000));
    return () => clearInterval(id);
  }, [hud && hud.beepInterval, hud && hud.nearestRange]);

  useWorldPersistence({
    key: worldKey,
    route,
    label: title,
    base,
    getPose: () => {
      const p = gameRef.current.player;
      return { x: p.x, y: 0, z: p.z, yaw: p.yaw, pitch: p.pitch || 0 };
    },
    setPose: (pose) => {
      const p = gameRef.current.player;
      p.x = pose.x; p.z = pose.z; p.yaw = pose.yaw; p.pitch = pose.pitch || 0;
    },
    getExtra: () => (typeof progressExtra === 'function'
      ? progressExtra(gameRef.current, snapshotGame(gameRef.current))
      : undefined),
  });

  const runAction = useCallback((action) => {
    try {
      if (audioRef.current && audioRef.current.state === 'suspended') {
        void audioRef.current.resume();
      }
    } catch { /* ignore */ }
    action.run(gameRef.current);
    refresh();
  }, [refresh]);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.run = k.has('shift');
  }, []);

  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
        return;
      }
      const action = (actions || []).find((a) => a.key && a.key === key);
      if (action && !(action.disabled && action.disabled(hud))) runAction(action);
    };
    const up = (e) => {
      keysRef.current.delete(String(e.key || '').toLowerCase());
      applyKeys();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [actions, applyKeys, hud, runAction]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (stageRef.current) void stageRef.current.requestFullscreen();
    } catch { /* fullscreen is a courtesy */ }
  }, []);

  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || isOrbTouch(e.target)) return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    inputRef.current.lookDy += e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onPointerUp = () => { dragRef.current.active = false; };

  const onStickStart = (e) => {
    const t = e.changedTouches[0];
    if (!t || stickRef.current.id !== null) return;
    stickRef.current = { id: t.identifier, ox: t.clientX, oy: t.clientY };
    setStick({ dx: 0, dy: 0, active: true });
  };
  const onStickMove = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      let dx = t.clientX - s.ox;
      let dy = t.clientY - s.oy;
      const len = Math.hypot(dx, dy);
      if (len > STICK_RADIUS) { dx = (dx / len) * STICK_RADIUS; dy = (dy / len) * STICK_RADIUS; }
      inputRef.current.strafe = dx / STICK_RADIUS;
      inputRef.current.fwd = -dy / STICK_RADIUS;
      inputRef.current.run = len > STICK_RADIUS * 0.92;
      setStick({ dx, dy, active: true });
    }
  };
  const onStickEnd = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.strafe = 0;
      inputRef.current.fwd = 0;
      inputRef.current.run = false;
      setStick({ dx: 0, dy: 0, active: false });
    }
  };
  const onLookStart = (e) => {
    if (isOrbTouch(e.target)) return;
    const t = e.changedTouches[0];
    if (!t || lookTouchRef.current.id !== null) return;
    lookTouchRef.current = { id: t.identifier, lastX: t.clientX, lastY: t.clientY };
  };
  const onLookMove = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      inputRef.current.lookDx += t.clientX - l.lastX;
      inputRef.current.lookDy += t.clientY - l.lastY;
      lookTouchRef.current.lastX = t.clientX;
      lookTouchRef.current.lastY = t.clientY;
    }
  };
  const onLookEnd = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      lookTouchRef.current = { id: null, lastX: 0, lastY: 0 };
    }
  };

  const lines = hud && typeof statusLines === 'function' ? statusLines(hud) : [];
  const overlayStyle = hud && typeof overlay === 'function' ? overlay(hud) : null;

  return (
    <main className="min-h-dvh text-white" style={{ background }}>
      <div
        ref={stageRef}
        data-testid={`${worldKey}-stage`}
        className="stage"
        style={{
          position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh',
          borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background,
        }}
      >
        <div
          className="absolute inset-0"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onTouchStart={onLookStart}
          onTouchMove={onLookMove}
          onTouchEnd={onLookEnd}
          onTouchCancel={onLookEnd}
        >
          <Canvas
            dpr={[1, 2]}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            camera={{ fov: 62, near: 0.1, far: 2400, position: [base.x, 1.7, base.z] }}
            onCreated={(state) => guardCanvasContext(state.gl.domElement, { label: title.toUpperCase() })}
            style={{ width: '100%', height: '100%' }}
          >
            <Scene gameRef={gameRef} inputRef={inputRef} />
          </Canvas>
        </div>

        {overlayStyle ? (
          <div className="pointer-events-none absolute inset-0 z-10" style={overlayStyle} />
        ) : null}

        {touchUI && hudLive && (
          <div
            className="absolute bottom-0 left-0 z-10 h-[45%] w-[42%]"
            style={{ touchAction: 'none' }}
            onTouchStart={onStickStart}
            onTouchMove={onStickMove}
            onTouchEnd={onStickEnd}
            onTouchCancel={onStickEnd}
          >
            <div className="absolute bottom-24 left-8 h-28 w-28 rounded-full border-2 border-white/25 bg-white/5" style={{ touchAction: 'none' }}>
              <div
                className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35"
                style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }}
              />
            </div>
          </div>
        )}

        {/* Info block — fades 7 s after load; tap hides, Info orb returns it. */}
        <div
          data-testid="world-info"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-20 pt-4 text-center"
          style={{ opacity: infoHidden || !hudLive ? 0 : 1, transition: `opacity ${REALM_INFO_FADE_MS}ms ease-out` }}
        >
          <button
            type="button"
            onClick={() => setInfoHidden(true)}
            className="pointer-events-auto flex flex-col items-center"
            style={{ pointerEvents: infoHidden ? 'none' : 'auto', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            aria-label={`Hide ${title} info`}
          >
            <h1 className="text-xl font-bold tracking-[0.28em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              {title.toUpperCase()}
            </h1>
            <p className="mt-0.5 text-xs text-stone-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">{subtitle}</p>
            <p className="mt-2 rounded-full px-3 py-1.5 text-[11px] text-stone-200" style={{
              background: 'rgba(10,16,20,0.82)',
              ...(panelArt && panelArt.info ? {
                backgroundImage: `linear-gradient(rgba(10,16,20,0.84), rgba(10,16,20,0.84)), url(${panelArt.info})`,
                backgroundSize: 'cover',
              } : {}),
            }}>
              {touchUI
                ? `Left stick walks · drag to look · orbs work the hunt${infoHint ? ` · ${infoHint}` : ''}`
                : `WASD walks · drag to look · Shift runs${infoHint ? ` · ${infoHint}` : ''}`}
            </p>
          </button>
        </div>

        <div className="absolute left-4 top-4 z-30">
          <OrbButton href="/" fn="leave" ariaLabel={`Leave ${title}`} accent={accent}>
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
        <div className="absolute right-4 top-4 z-30">
          <OrbButton fn="fullscreen" ariaLabel="Fullscreen" accent={accent} onClick={toggleFullscreen}>
            <OrbLabel>FULL</OrbLabel>
          </OrbButton>
        </div>
        {infoHidden && (
          <div className="absolute right-4 top-24 z-30">
            <OrbButton fn="info" ariaLabel={`Show ${title} info`} accent={accent} size={48} onClick={() => setInfoHidden(false)}>
              <OrbLabel>INFO</OrbLabel>
            </OrbButton>
          </div>
        )}

        {hudLive && hud && lines.length > 0 && (
          <div
            className="pointer-events-none absolute left-4 top-[152px] z-20 rounded-xl px-3 py-2 text-[11px] leading-4 text-stone-100"
            style={{
              background: 'rgba(10,16,20,0.82)', maxWidth: 'min(210px, 46vw)',
              ...(panelArt && panelArt.status ? {
                backgroundImage: `linear-gradient(rgba(10,16,20,0.86), rgba(10,16,20,0.86)), url(${panelArt.status})`,
                backgroundSize: 'cover',
              } : {}),
            }}
          >
            {lines.map((line, i) => <div key={i}>{line}</div>)}
          </div>
        )}
        {hudLive && hud && hud.objective && (
          <div
            className="pointer-events-none absolute right-4 top-[152px] z-20 rounded-xl px-3 py-2 text-right text-[11px] leading-4 text-amber-100"
            style={{
              background: 'rgba(10,16,20,0.82)', maxWidth: 'min(190px, 42vw)',
              ...(panelArt && panelArt.objective ? {
                backgroundImage: `linear-gradient(rgba(10,16,20,0.86), rgba(10,16,20,0.86)), url(${panelArt.objective})`,
                backgroundSize: 'cover',
              } : {}),
            }}
          >
            <div className="font-bold tracking-widest">OBJECTIVE</div>
            <div>{hud.objective}</div>
            {hud.countdown != null && <div className="font-bold text-red-300">Countdown {hud.countdown}s</div>}
          </div>
        )}
        {hudLive && hud && hud.log && hud.log.length > 0 && (
          <div
            className="pointer-events-none absolute bottom-[252px] left-[84px] z-20 rounded-xl px-3 py-2 text-[11px] leading-4 text-amber-100"
            style={{ background: 'rgba(10,16,20,0.62)', maxWidth: 'min(150px, 38vw)' }}
          >
            {hud.log.map((entry, i) => <div key={i}>{entry}</div>)}
          </div>
        )}

        {briefing && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl px-5 py-4 text-sm leading-6 text-stone-100" style={{
              background: 'rgba(10,16,20,0.88)', maxWidth: 480,
              ...(panelArt && panelArt.briefing ? {
                backgroundImage: `linear-gradient(rgba(10,16,20,0.82), rgba(10,16,20,0.82)), url(${panelArt.briefing})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
              } : {}),
            }}>
              <div className="font-bold tracking-widest">{title.toUpperCase()}</div>
              <p>{subtitle}</p>
              <p className="mt-1 text-xs text-stone-300">Choose how the hunt begins.</p>
            </div>
            <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-4">
              {choices.map((choice) => (
                <OrbButton
                  key={choice.label}
                  ariaLabel={choice.aria || choice.label}
                  accent={accent}
                  size={92}
                  onClick={() => {
                    if (choice.create) gameRef.current = choice.create();
                    else if (choice.run) choice.run(gameRef.current);
                    refresh();
                  }}
                >
                  <span style={{ fontSize: 12, lineHeight: 1.15 }}>{choice.label}</span>
                </OrbButton>
              ))}
            </div>
          </div>
        )}

        {outcomeShown && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl px-6 py-5 text-stone-100" style={{
              background: 'rgba(10,16,20,0.88)', maxWidth: 460,
              ...(panelArt && panelArt.outcome ? {
                backgroundImage: `linear-gradient(rgba(10,16,20,0.82), rgba(10,16,20,0.82)), url(${panelArt.outcome})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
              } : {}),
            }}>
              <div className="text-lg font-bold tracking-[0.22em]">{String(hud.outcome).replace(/-/g, ' ').toUpperCase()}</div>
              <p className="mt-2 text-sm leading-6">
                Score {hud.score ?? 0}
                {hud.honour != null ? ` · Honour ${hud.honour}` : ''}
                {hud.rescued != null ? ` · Rescued ${hud.rescued}` : ''}
                {hud.trophies != null ? ` · Trophies ${hud.trophies}` : ''}
              </p>
            </div>
            <div className="pointer-events-auto mt-5 flex gap-4">
              <OrbButton
                ariaLabel="Play again"
                accent={accent}
                size={92}
                onClick={() => { gameRef.current = createGame(null); refresh(); }}
              >
                <span style={{ fontSize: 13 }}>AGAIN</span>
              </OrbButton>
              <OrbButton href="/" fn="leave" ariaLabel={`Leave ${title}`} accent={accent} size={92}>
                <OrbLabel>LEAVE</OrbLabel>
              </OrbButton>
            </div>
          </div>
        )}

        {/* Action orbs — plain circles, bottom-right, no overlap. */}
        {hudLive && (<div className="absolute bottom-6 right-4 z-30 grid grid-cols-2 gap-2">
          {(actions || []).map((action) => (
            <OrbButton
              key={action.label}
              ariaLabel={action.aria || action.label}
              accent={accent}
              size={60}
              art={action.art}
              active={!!(action.active && hud && action.active(hud))}
              disabled={!!(action.disabled && hud && action.disabled(hud))}
              onClick={() => runAction(action)}
            >
              <span style={{ fontSize: 11, lineHeight: 1.12 }}>{action.label}</span>
            </OrbButton>
          ))}
        </div>)}
      </div>
    </main>
  );
}
