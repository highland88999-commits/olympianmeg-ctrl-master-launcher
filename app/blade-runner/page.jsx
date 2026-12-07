// app/blade-runner/page.jsx — BLADE RUNNER world (Merlin, Dec 6, 2026).
//
// Three cities in 2049 temperatures — Teal City (Los Angeles), Gold
// City (Tyrell Reach), Orange City (Las Vegas dust) — rain, neon,
// Tyrell pyramids, spinners, searchlights, wet reflective ground.
// A continuous train loop runs around each city perimeter: board at a
// station and ride to view the cities. The spinner is flyable through
// the cities and across them (the long-range ships are the SHIPS
// part's, not this world's).
//
// First-person walk + train ride + spinner flight + the summonable
// ORB SPACESHIP (Merlin, Dec 6 ~10:48 — "Need an orb to call in here
// like from mars 2"): a plain circle ORB orb calls the see-through
// orb in at the walker's feet; fly it with the left stick, look with
// a drag (the look stays where left — lib/look-hold.js), RISE / SINK /
// LAND orbs; landing steps the walker back out onto the street.
// WebGL via @react-three/fiber (the Annwn / Mars 2 stack), scene loads
// client-side only. Plain-English HUD, mobile-first: touch stick on
// the left, drag-to-look on the right, no desktop-only controls.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import OrbButton from '@/components/world/OrbButton';
import BladeRunnerCompass from '@/components/blade-runner/BladeRunnerCompass';
import { BLADE_RUNNER_WORLD_NAME, SPAWN, nearestStation } from '@/lib/blade-runner/world';
import { SPINNER_TOP_SPEED_MPS, spinnerSpawn } from '@/lib/blade-runner/spinner';
import { ORB_TOP_SPEED_MPS, orbSpawn, summonOrbState } from '@/lib/blade-runner/orb';
// SOUL HEAT (Merlin, Dec 6 ~08:43 — 'top left for soul heat'):
// the soul population control display, mounted top left on this HUD.
import { FiveStars } from '@/components/soul-control/FiveStars';
import { AscendedSouls } from '@/components/soul-control/AscendedSouls';
import { loadSoulControlState, starsFor, furyFor } from '@/lib/soul-control/population';

// R3F scene loads client-side only (WebGL).
// loading MUST be () => null: this component renders INSIDE the <Canvas>,
// so a DOM fallback (a <div>, like the Mars 2 "SYNTHESIZING…" pattern)
// is handed to the R3F reconciler and throws
// "R3F: Div is not part of the THREE namespace" — the whole scene falls
// to the error screen. Mars 2 gets away with its <div> fallback only
// because its scene sits OUTSIDE its Canvas. The page shell's dark
// background covers the brief wait while the chunk loads.
const BladeRunnerScene = dynamic(() => import('./world3d').then((m) => m.BladeRunnerScene), {
  ssr: false,
  loading: () => null,
});

const STICK_RADIUS = 60;
const ACCENT = '#00e5ff';
// The orb's accent: gold, the 2049 palette (gunmetal + gold), so the
// ORB / RISE / SINK / LAND orbs read as the orb's own controls.
const ORB_ACCENT = '#d4af37';

const MODE_LABEL = {
  walk: 'WALKING',
  train: 'RIDING THE TRAIN',
  fly: 'FLYING THE SPINNER',
  orb: 'RIDING THE ORB',
};

export default function BladeRunnerPage() {
  const sceneGuard = useSceneContextGuard({ label: 'BLADE RUNNER' });

  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0, up: false, down: false, land: false });
  const rigFrameRef = useRef(0); // rig frame counter, mirrored for the probe hook
  const modeRef = useRef('walk');
  const trainRef = useRef({ cityKey: 'teal-city', t: 0, loopT: {} });
  const spinnerRef = useRef(spinnerSpawn(SPAWN.x + 6, SPAWN.z));
  const orbRef = useRef(orbSpawn(SPAWN.x, SPAWN.z));
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const cameraRef = useRef({ x: 0, y: 0, z: 0 }); // rig writes the live camera pos here (probe hook)

  const [mode, setMode] = useState('walk');
  const [region, setRegion] = useState('Teal City');
  const [hud, setHud] = useState({ altitude: 0, speed: 0, trainCity: '', headingDeg: 0, x: SPAWN.x, z: SPAWN.z });
  const [nearStation, setNearStation] = useState(null);
  const [touchUI, setTouchUI] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });

  // FULLSCREEN BY DEFAULT (Merlin, Dec 6 ~18:41 — same pattern as
  // Jupiter 2 / Earth 2 / Earth 3 / Earth 4, dive round Nov 24): the
  // stage mounts fixed inset-0 at z-80, and Escape or the EXIT orb
  // drops it back to the boxed stage. The R3F canvas resizes itself
  // to its parent, so no resize call is needed.
  const [fullscreen, setFullscreen] = useState(true);
  useEffect(() => {
    if (!fullscreen) return undefined;
    const down = (e) => { if (e.key === 'Escape') setFullscreen(false); };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [fullscreen]);

  // COMPASS (Merlin, Dec 6 ~18:41): the strip owns the pose, the
  // page owns the overlay state — the Mars 2 / Earth 2 pattern.
  const [guidanceId, setGuidanceId] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [overlayMinimized, setOverlayMinimized] = useState(false);

  // BR LOOK DEBUG (Dec 6 camera+light round — TEMPORARY: rides this
  // build's push so Merlin can measure the look on his phone, then
  // REMOVE before any later real push). Lime-on-black mono overlay,
  // taps pass through (pointer-events-none). The handlers below log
  // into debugRef; a 150 ms interval copies the last lines into
  // state — no re-render storm on touchmove.
  const debugRef = useRef({ lines: [], lookDx: 0, lookDy: 0, t0: 0 });
  const [debugLines, setDebugLines] = useState([]);
  useEffect(() => {
    debugRef.current.t0 = performance.now();
    const id = setInterval(() => {
      setDebugLines(debugRef.current.lines.slice(-8));
    }, 150);
    return () => clearInterval(id);
  }, []);
  const logDebug = useCallback((msg) => {
    const t = ((performance.now() - debugRef.current.t0) / 1000).toFixed(1);
    const lines = debugRef.current.lines;
    lines.push(`${t}s ${msg}`);
    if (lines.length > 30) lines.splice(0, lines.length - 30);
  }, []);
  const debugTarget = useCallback((e) => {
    let t = e.target;
    if (!t || !t.tagName) return '?';
    // The touch may land on an inner SPAN; walk up for the labelled control.
    for (let i = 0; i < 3 && t; i += 1) {
      const label = t.getAttribute && t.getAttribute('aria-label');
      if (label) return `${t.tagName}[${label}]`;
      t = t.parentElement;
    }
    const el = e.target;
    const cls = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
    return `${el.tagName}.${cls || '?'}`;
  }, []);
  const debugZone = useCallback((x, y) => {
    // The look zone is the bottom-right div (45% tall, 55% wide).
    if (typeof window === 'undefined') return '?-ZONE';
    return (x > window.innerWidth * 0.45 && y > window.innerHeight * 0.55) ? 'IN-ZONE' : 'OUT-ZONE';
  }, []);

  // SOUL HEAT (Merlin, Dec 6 ~08:43): the soul population control
  // display lives top left on this HUD. Collapsed to a small chip
  // by default (gold Ω + lit stars) so it never covers the world
  // title; tap the chip to open the full Five Stars panel.
  // Display only — the murder-drone dispatch trigger is a
  // separate follow-up (see lib/soul-control/dispatch.js).
  const [soulState, setSoulState] = useState(() => {
    try { return loadSoulControlState(); } catch { return null; }
  });
  const [soulOpen, setSoulOpen] = useState(false);
  const [soulView, setSoulView] = useState('stars'); // 'stars' | 'ascended'

  // The kill hook (lib/land-of-the-dead/souls.js) writes the same
  // device-local store; re-read it so the chip stays live.
  useEffect(() => {
    const id = setInterval(() => {
      try { setSoulState(loadSoulControlState()); } catch { /* display only */ }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const setModeBoth = useCallback((next) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const boardTrain = useCallback((station) => {
    const target = station || nearestStation(playerRef.current.x, playerRef.current.z).station;
    if (!target) return;
    trainRef.current.cityKey = target.city;
    const loopT = trainRef.current.loopT || {};
    trainRef.current.t = loopT[target.city] !== undefined ? loopT[target.city] : 0;
    setModeBoth('train');
  }, [setModeBoth]);

  const getOffTrain = useCallback(() => {
    const station = nearestStation(playerRef.current.x, playerRef.current.z).station;
    // Step off at the nearest station ring: put the walker on the
    // street beside the station pad, facing the city.
    if (station) {
      playerRef.current.x = station.x;
      playerRef.current.z = station.z + 12;
      playerRef.current.yaw = Math.PI;
    }
    setModeBoth('walk');
  }, [setModeBoth]);

  const summonSpinner = useCallback(() => {
    const parked = spinnerSpawn(playerRef.current.x, playerRef.current.z);
    parked.yaw = playerRef.current.yaw;
    spinnerRef.current = parked;
    setModeBoth('fly');
  }, []);

  const landSpinner = useCallback(() => {
    inputRef.current.land = true;
  }, []);

  // THE ORB (Merlin, Dec 6 ~10:48): call the see-through orb
  // spaceship in at the walker's feet — it rises on its own to
  // hover, and the pilot takes over there. One orb per user:
  // summoning again moves the same orb to the walker.
  const summonOrb = useCallback(() => {
    orbRef.current = summonOrbState(playerRef.current.x, playerRef.current.z, playerRef.current.yaw);
    setModeBoth('orb');
  }, [setModeBoth]);

  const landOrb = useCallback(() => {
    inputRef.current.land = true;
  }, []);

  // The orb rig calls this the moment the auto-landing has touched
  // down slow: the walker is already stepped out beside the orb.
  const onOrbLand = useCallback(() => {
    setModeBoth('walk');
  }, [setModeBoth]);

  const onHud = useCallback((snap) => {
    // Only a known mode string may move the HUD state or the ref: a
    // bad mode is ignored, never stored (the Dec 6 bug stored the
    // OBJECT { current: 'walk' } as the mode, which blanked the mode
    // label and hid the FLY + TRAIN orbs).
    if (typeof snap.mode === 'string' && MODE_LABEL[snap.mode]) {
      setMode(snap.mode);
      modeRef.current = snap.mode;
    }
    setRegion(snap.region);
    setHud({
      altitude: snap.altitude, speed: snap.speed, trainCity: snap.trainCity,
      headingDeg: typeof snap.headingDeg === 'number' ? snap.headingDeg : 0,
      x: typeof snap.x === 'number' ? snap.x : SPAWN.x,
      z: typeof snap.z === 'number' ? snap.z : SPAWN.z,
    });
  }, []);

  const onRegion = useCallback((name) => {
    setRegion(name);
  }, []);

  // Near-station check: the BOARD TRAIN orb only shows at a station.
  useEffect(() => {
    const id = setInterval(() => {
      if (modeRef.current !== 'walk') {
        setNearStation(null);
        return;
      }
      const found = nearestStation(playerRef.current.x, playerRef.current.z);
      setNearStation(found.dist <= found.station.boardRadius ? found.station : null);
    }, 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      setTouchUI(navigator.maxTouchPoints > 0);
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch { /* desktop defaults stand */ }
  }, []);

  // Headless probe hook: window.__bladeRunner.player / .mode / .teleport.
  useEffect(() => {
    try {
      window.__bladeRunner = {
        ready: true,
        get mode() { return modeRef.current; },
        get player() { return { ...playerRef.current }; },
        get spinner() { return { ...spinnerRef.current }; },
        get orb() { return { ...orbRef.current }; },
        get train() { return { ...trainRef.current }; },
        get frames() { return rigFrameRef.current; },
        get camera() { return { ...cameraRef.current }; },
        teleport(x, z, yaw) {
          playerRef.current.x = x;
          playerRef.current.z = z;
          if (Number.isFinite(yaw)) playerRef.current.yaw = yaw;
        },
        boardTrain(cityKey) {
          const station = nearestStation(playerRef.current.x, playerRef.current.z).station;
          boardTrain(cityKey ? { city: cityKey } : station);
        },
        summonSpinner() { summonSpinner(); },
        landSpinner() { landSpinner(); },
        summonOrb() { summonOrb(); },
        landOrb() { landOrb(); },
      };
    } catch { /* probe hook is best-effort */ }
  }, [boardTrain, summonSpinner, landSpinner, summonOrb, landOrb]);

  // --- keyboard -------------------------------------------------------------
  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.fwd = fwd;
    inputRef.current.strafe = strafe;
    inputRef.current.run = k.has('shift');
    inputRef.current.up = k.has(' ');
    inputRef.current.down = k.has('c');
  }, []);

  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ', 'c'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
      }
      if (key === 'f' && modeRef.current === 'walk') summonSpinner();
      else if (key === 'f' && modeRef.current === 'fly') landSpinner();
      if (key === 'o' && modeRef.current === 'walk') summonOrb();
      else if (key === 'o' && modeRef.current === 'orb') landOrb();
      if (key === 't' && modeRef.current === 'walk' && nearStation) boardTrain(nearStation);
      else if (key === 't' && modeRef.current === 'train') getOffTrain();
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
  }, [applyKeys, summonSpinner, landSpinner, summonOrb, landOrb, boardTrain, getOffTrain, nearStation]);

  // --- mouse drag to look (desktop) -----------------------------------------
  // lookDy rides with lookDx: the orb rig needs the vertical drag
  // (look-hold pitch); walk / train / fly zero it each frame.
  const onPointerDown = (e) => {
    // BR LOOK DEBUG: the wrapper ignores every non-mouse pointer —
    // a touch here is the dead zone (upper 55% of the right side).
    if (e.pointerType !== 'mouse') {
      logDebug(`PTR down ${e.pointerType} IGNORED (mouse-only) (${Math.round(e.clientX)},${Math.round(e.clientY)}) ${debugZone(e.clientX, e.clientY)} ${debugTarget(e)}`);
      return;
    }
    logDebug(`PTR down mouse (${Math.round(e.clientX)},${Math.round(e.clientY)})`);
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    inputRef.current.lookDy += e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onPointerUp = (e) => {
    if (e && e.pointerType) logDebug(`PTR up ${e.pointerType}`);
    dragRef.current.active = false;
  };
  // BR LOOK DEBUG: logging-only touch handlers on the canvas wrapper
  // — they change nothing (no preventDefault, no state), they only
  // record touches the look div never sees (the dead zone above the
  // bottom 45%, and anywhere an orb sits on top).
  const onCanvasTouchStart = (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    logDebug(`CANVAS touchstart (${Math.round(t.clientX)},${Math.round(t.clientY)}) ${debugZone(t.clientX, t.clientY)} ${debugTarget(e)} yaw=${playerRef.current.yaw.toFixed(2)}`);
  };
  const onCanvasTouchEnd = (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    logDebug(`CANVAS touchend (${Math.round(t.clientX)},${Math.round(t.clientY)}) ${debugZone(t.clientX, t.clientY)} yaw=${playerRef.current.yaw.toFixed(2)}`);
  };

  // --- touch stick (left) + drag-to-look (right) -----------------------------
  const onStickStart = (e) => {
    const t = e.changedTouches[0];
    if (!t || stickRef.current.id !== null) return;
    logDebug(`STICK start (${Math.round(t.clientX)},${Math.round(t.clientY)}) id=${t.identifier}`);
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
      if (len > STICK_RADIUS) {
        dx = (dx / len) * STICK_RADIUS;
        dy = (dy / len) * STICK_RADIUS;
      }
      inputRef.current.strafe = dx / STICK_RADIUS;
      inputRef.current.fwd = -dy / STICK_RADIUS;
      setStick({ dx, dy, active: true });
    }
  };
  const onStickEnd = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      logDebug(`STICK end (${Math.round(t.clientX)},${Math.round(t.clientY)}) id=${t.identifier}`);
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.strafe = 0;
      inputRef.current.fwd = 0;
      setStick({ dx: 0, dy: 0, active: false });
    }
  };
  const onLookStart = (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    // BR LOOK DEBUG: a start refused while an id is still held is
    // suspect (3) — a stuck lookTouchRef.
    if (lookTouchRef.current.id !== null) {
      logDebug(`LOOK start REFUSED id=${t.identifier} still-held=${lookTouchRef.current.id} (${Math.round(t.clientX)},${Math.round(t.clientY)})`);
      return;
    }
    logDebug(`LOOK start (${Math.round(t.clientX)},${Math.round(t.clientY)}) IN-ZONE id=${t.identifier} ${debugTarget(e)} yaw=${playerRef.current.yaw.toFixed(2)}`);
    lookTouchRef.current = { id: t.identifier, lastX: t.clientX, lastY: t.clientY };
  };
  const onLookMove = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      const dx = t.clientX - l.lastX;
      const dy = t.clientY - l.lastY;
      inputRef.current.lookDx += t.clientX - l.lastX;
      inputRef.current.lookDy += t.clientY - l.lastY;
      // Accumulated here, never zeroed by the rig — the readout
      // shows the whole drag, not one frame's slice.
      debugRef.current.lookDx += dx;
      debugRef.current.lookDy += dy;
      logDebug(`LOOK move ${dx >= 0 ? '+' : ''}${Math.round(dx)},${dy >= 0 ? '+' : ''}${Math.round(dy)} acc +${Math.round(debugRef.current.lookDx)},+${Math.round(debugRef.current.lookDy)} yaw=${playerRef.current.yaw.toFixed(2)}`);
      lookTouchRef.current.lastX = t.clientX;
      lookTouchRef.current.lastY = t.clientY;
    }
  };
  const onLookEnd = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      logDebug(`LOOK end (${Math.round(t.clientX)},${Math.round(t.clientY)}) acc +${Math.round(debugRef.current.lookDx)},+${Math.round(debugRef.current.lookDy)} yaw=${playerRef.current.yaw.toFixed(2)}`);
      lookTouchRef.current = { id: null, lastX: 0, lastY: 0 };
    }
  };

  const modeLine = mode === 'train' && hud.trainCity
    ? `Riding the ${hud.trainCity} loop — get off at the station`
    : mode === 'fly'
      ? `Flying the spinner — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(SPINNER_TOP_SPEED_MPS * 3.6)} km/h)`
      : mode === 'orb'
        ? `Riding the orb — ${hud.altitude} m up, ${hud.speed} km/h (top ${Math.round(ORB_TOP_SPEED_MPS * 3.6)} km/h)`
        : 'On foot in the rain — walk to a glowing station ring to ride the train';

  return (
    <main className="min-h-dvh text-white" style={{ background: '#0d1420' }}>
      {!fullscreen && (
        <header className="px-4 pb-2 pt-6 text-center">
          <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100">BLADE RUNNER</h1>
          <p className="mt-1 text-sm text-stone-300">
            {BLADE_RUNNER_WORLD_NAME} — rain, neon, three cities, one wasteland.
          </p>
        </header>
      )}
      {/* The stage: fullscreen it is fixed inset-0 at z-80 (the J2
          pattern); boxed it is a card under the header. Everything
          below — canvas, touch controls, compass, HUD, orbs, debug
          readout — lives inside the stage, so the compass strip is
          the stage's top edge in both states. */}
      <div
        className="stage"
        style={fullscreen
          ? { position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh', borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background: '#0d1420' }
          : { position: 'relative', height: '72dvh', margin: '0 12px 16px', borderRadius: 16, border: '1px solid rgba(255,255,255,0.15)', overflow: 'hidden', touchAction: 'none', background: '#0d1420' }}
      >
      {/* 3D world */}
      <div
        className="absolute inset-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onCanvasTouchStart}
        onTouchEnd={onCanvasTouchEnd}
        onTouchCancel={onCanvasTouchEnd}
      >
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 60, near: 0.1, far: 4000, position: [SPAWN.x, 2.4, SPAWN.z] }}
          onCreated={sceneGuard.onCreated}
          style={{ width: '100%', height: '100%' }}
        >
          <BladeRunnerScene
            playerRef={playerRef}
            inputRef={inputRef}
            modeRef={modeRef}
            trainRef={trainRef}
            spinnerRef={spinnerRef}
            orbRef={orbRef}
            onOrbLand={onOrbLand}
            onRegion={onRegion}
            onHud={onHud}
            reduced={reduced}
            rigFrameRef={rigFrameRef}
            cameraRef={cameraRef}
          />
        </Canvas>
      </div>

      {/* Compass strip (Merlin, Dec 6 ~18:41): the header of the
          stage — heading, ticks, city markers (Teal / Gold /
          Orange). The other top controls drop below it by
          BR_COMPASS_TOP_OFFSET_PX (54 px), so nothing overlaps. */}
      <BladeRunnerCompass
        headingDeg={hud.headingDeg}
        position={{ x: hud.x, z: hud.z }}
        guidanceId={guidanceId}
        selectedMarker={selectedMarker}
        overlayMinimized={overlayMinimized}
        onSelectMarker={(m) => { setSelectedMarker(m); setOverlayMinimized(false); }}
        onCloseOverlay={() => setSelectedMarker(null)}
        onMinimizeOverlay={() => setOverlayMinimized(true)}
        onExpandOverlay={() => setOverlayMinimized(false)}
        onGuide={(m) => setGuidanceId(m.id)}
        onClearGuide={() => setGuidanceId(null)}
      />

      {/* BR LOOK DEBUG — TEMPORARY, remove after measurement (see the
          ref above). Taps pass through (pointer-events-none). Below
          the compass strip + the HUD title block, clear of the Leave
          orb row and the stick. */}
      <div
        data-testid="br-look-debug"
        className="pointer-events-none absolute left-4 z-40 font-mono"
        style={{ top: 270, maxWidth: '72vw', background: 'rgba(0,0,0,0.85)', color: '#7dff5e', fontSize: 10, lineHeight: 1.45, padding: '6px 8px', borderRadius: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
      >
        <div style={{ fontWeight: 700 }}>BR LOOK DEBUG — remove after measurement</div>
        {debugLines.map((l, i) => <div key={i}>{l}</div>)}
      </div>

      {/* touch controls: left stick moves, right side drag looks */}
      {touchUI && (
        <>
          <div
            className="absolute bottom-0 left-0 z-10 h-[45%] w-[45%]"
            style={{ touchAction: 'none' }}
            onTouchStart={onStickStart}
            onTouchMove={onStickMove}
            onTouchEnd={onStickEnd}
            onTouchCancel={onStickEnd}
          >
            <div
              className="absolute bottom-24 left-8 h-28 w-28 rounded-full border-2 border-white/25 bg-white/5"
              style={{ touchAction: 'none' }}
            >
              <div
                className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35"
                style={{
                  transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))`,
                }}
              />
            </div>
          </div>
          <div
            className="absolute bottom-0 right-0 z-10 h-[45%] w-[55%]"
            style={{ touchAction: 'none' }}
            onTouchStart={onLookStart}
            onTouchMove={onLookMove}
            onTouchEnd={onLookEnd}
            onTouchCancel={onLookEnd}
          />
        </>
      )}

      {/* HUD — plain English, nothing overlaps anything else. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-[118px] text-center">
        <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          BLADE RUNNER
        </h1>
        <p className="mt-1 text-sm text-stone-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          {BLADE_RUNNER_WORLD_NAME} — rain, neon, three cities, one wasteland.
        </p>
        <p className="mt-1 text-sm font-semibold text-cyan-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          You are in: {region} · {MODE_LABEL[mode]}
        </p>
        <p className="mt-3 rounded-full px-4 py-2 text-xs text-stone-200" style={{ background: 'rgba(13, 20, 32, 0.75)' }}>
          {touchUI
            ? `${modeLine} · Left stick to move · drag the right side to look`
            : `${modeLine} · WASD or arrows to move · drag to look · Shift to run · F to fly the spinner · O to call the orb · T to board the train`}
        </p>
      </div>

      <div className="absolute left-4 top-[70px] z-30">
        <OrbButton href="/" ariaLabel="Leave Blade Runner" accent="#ffffff">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
      </div>

      {/* SOUL HEAT — top left (Merlin, Dec 6 ~08:43). The chip row sits
          in the top strip BESIDE the Leave orb (which ends at x=72) and
          ABOVE the world title (which starts at y=64): chip 48 px at
          top-4 ends exactly at y=64, so it never covers the title. The
          open panel drops BELOW the title block (top-256) so the title
          stays visible while the panel is open. */}
      {soulState && (
        <>
          <div className="absolute left-[80px] top-[70px] z-30 flex items-center gap-2">
            <OrbButton
              ariaLabel={soulOpen ? 'Hide soul heat' : 'Show soul heat'}
              accent={furyFor(soulState).active ? '#ff2a1e' : '#d4af37'}
              size={48}
              onClick={() => { setSoulOpen((v) => !v); setSoulView('stars'); }}
            >
              <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>Ω</span>
            </OrbButton>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] tracking-wider"
              style={{ background: 'rgba(4, 4, 10, 0.85)', color: '#e8d98a' }}
            >
              {'★'.repeat(starsFor(soulState).filledStars)}{'☆'.repeat(5 - starsFor(soulState).filledStars)}
            </span>
          </div>
          {soulOpen && (
            <div
              className="pointer-events-auto absolute left-4 top-[310px] z-30 overflow-y-auto rounded-xl border shadow-2xl"
              style={{ width: 'min(420px, calc(100vw - 2rem))', maxHeight: 'calc(100dvh - 422px)', borderColor: 'rgba(212, 175, 55, 0.4)' }}
            >
              {soulView === 'ascended' ? (
                <div>
                  <AscendedSouls ascended={soulState.ascended || []} />
                  <div className="flex justify-center gap-3 bg-black px-4 py-3">
                    <button type="button" onClick={() => setSoulView('stars')} className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37] bg-[#0a0a12] text-[11px] text-[#f5e6a8]">Stars</button>
                    <button type="button" onClick={() => setSoulOpen(false)} className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d4af37] bg-[#0a0a12] text-[11px] text-[#f5e6a8]">Dismiss</button>
                  </div>
                </div>
              ) : (
                <FiveStars
                  state={soulState}
                  onViewAscended={() => setSoulView('ascended')}
                  onDismiss={() => setSoulOpen(false)}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Fullscreen orb — top-right OF the game screen (the
          standing law). In fullscreen it is the EXIT orb; boxed it
          is the FULL orb. */}
      {fullscreen ? (
        <OrbButton ariaLabel="Exit fullscreen" accent={ACCENT} onClick={() => setFullscreen(false)} style={{ position: 'absolute', right: 16, top: 70, zIndex: 30 }}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>✕</span>
          <span style={{ fontSize: 9 }}>EXIT</span>
        </OrbButton>
      ) : (
        <OrbButton ariaLabel="Enter fullscreen" accent={ACCENT} onClick={() => setFullscreen(true)} style={{ position: 'absolute', right: 16, top: 70, zIndex: 30 }}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⛶</span>
          <span style={{ fontSize: 9 }}>FULL</span>
        </OrbButton>
      )}

      {/* Mode orbs — bottom right, one circle per action (the orb law). */}
      <div
        className="absolute bottom-24 right-4 z-30 flex flex-col items-center gap-3"
        onTouchStartCapture={(e) => {
          // BR LOOK DEBUG: a drag starting on an orb never reaches
          // the look div (the orbs sit z-30 over it) — capture it
          // here so the readout shows the occlusion.
          const t = e.changedTouches[0];
          if (!t) return;
          logDebug(`ORB touchstart ${debugTarget(e)} (${Math.round(t.clientX)},${Math.round(t.clientY)}) — look div never sees this`);
        }}
      >
        {mode === 'walk' && nearStation && (
          <OrbButton ariaLabel={`Board the train at ${nearStation.cityName}`} accent={ACCENT} onClick={() => boardTrain(nearStation)}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>🚆</span>
            <span style={{ fontSize: 9 }}>TRAIN</span>
          </OrbButton>
        )}
        {mode === 'walk' && (
          <>
            <OrbButton ariaLabel="Fly the spinner" accent={ACCENT} onClick={summonSpinner}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>FLY</span>
            </OrbButton>
            <OrbButton fn="orbit" ariaLabel="Call in the orb" accent={ORB_ACCENT} onClick={summonOrb}>
              <span style={{ fontSize: 9 }}>ORB</span>
            </OrbButton>
          </>
        )}
        {mode === 'train' && (
          <OrbButton ariaLabel="Get off the train" accent={ACCENT} onClick={getOffTrain}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
            <span style={{ fontSize: 9 }}>GET OFF</span>
          </OrbButton>
        )}
        {mode === 'fly' && (
          <>
            <OrbButton
              ariaLabel="Climb higher"
              accent={ACCENT}
              onPointerDown={() => { inputRef.current.up = true; }}
              onPointerUp={() => { inputRef.current.up = false; }}
              onPointerLeave={() => { inputRef.current.up = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>RISE</span>
            </OrbButton>
            <OrbButton
              ariaLabel="Sink lower"
              accent={ACCENT}
              onPointerDown={() => { inputRef.current.down = true; }}
              onPointerUp={() => { inputRef.current.down = false; }}
              onPointerLeave={() => { inputRef.current.down = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
              <span style={{ fontSize: 9 }}>SINK</span>
            </OrbButton>
            <OrbButton ariaLabel="Land the spinner" accent={ACCENT} onClick={landSpinner}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
              <span style={{ fontSize: 9 }}>LAND</span>
            </OrbButton>
          </>
        )}
        {mode === 'orb' && (
          <>
            <OrbButton
              ariaLabel="Climb higher in the orb"
              accent={ORB_ACCENT}
              onPointerDown={() => { inputRef.current.up = true; }}
              onPointerUp={() => { inputRef.current.up = false; }}
              onPointerLeave={() => { inputRef.current.up = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▲</span>
              <span style={{ fontSize: 9 }}>RISE</span>
            </OrbButton>
            <OrbButton
              ariaLabel="Sink lower in the orb"
              accent={ORB_ACCENT}
              onPointerDown={() => { inputRef.current.down = true; }}
              onPointerUp={() => { inputRef.current.down = false; }}
              onPointerLeave={() => { inputRef.current.down = false; }}
            >
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>▼</span>
              <span style={{ fontSize: 9 }}>SINK</span>
            </OrbButton>
            <OrbButton ariaLabel="Land the orb" accent={ORB_ACCENT} onClick={landOrb}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>⬇</span>
              <span style={{ fontSize: 9 }}>LAND</span>
            </OrbButton>
          </>
        )}
      </div>
      </div>
    </main>
  );
}
