// app/perfect-storm/page.jsx — THE PERFECT STORM (Olympus realm).
//
// One trip = one run (design §4.1): warm harbour, steam to the
// grounds, set/soak/haul, the ice clock, the decision, the storm
// run home, the turn, the lull, the rogue — then harbour and the
// share ledger, or the memorial and silence. Fictional boat and
// crew (Kestrel Dawn); rescue mode is "coming soon".
//
// CONTROLS (universal, Blade Runner house pattern):
//   · left touch stick to walk the deck (STICK_RADIUS 60)
//   · drag anywhere on the world to look — stays where left
//   · WASD / arrows walk, Shift run
//   · Q / E (or , / .) steer, R / F throttle — no clash with walking
//   · every control is a plain circle orb; fullscreen top-right,
//     Leave top-left; info block fades at 7 s, Info orb brings it back
//
// Game state lives in a ref and ticks in the scene's useFrame; this
// page mirrors a HUD snapshot at ~4 Hz. Best landed score is
// device-local (localStorage) — no SQL, no money tie-in.

'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { REALM_INFO_FADE_MS } from '@/components/useRealmInfoFade';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { isOrbTouch } from '@/lib/blade-runner/look';
import {
  BOAT_NAME,
  CREW,
  GROUNDS,
  chooseGround,
  createRun,
  decide,
  haulLine,
  payout,
  repair,
  setLine,
  startSteam,
  stormPhaseAt,
} from '@/lib/perfect-storm/game';
import PerfectStormScene from '@/components/perfect-storm/PerfectStormScene';

const STICK_RADIUS = 60;
const ACCENT = '#e8a35c';
const BEST_KEY = 'perfect-storm-best-landed';

const PHASE_LABELS = {
  harbour: 'Gloucester harbour — warm light, last trip paid, chart on the table',
  steam: 'Steaming to the grounds',
  set: 'Setting the line — bait, clip, light sticks',
  soak: 'Soaking overnight — radio watch, rest while you can',
  haul: 'Hauling at daybreak — fish at the rail',
  decision: 'The decision — ice clock running, three systems merging',
  storm: 'Running the storm',
  turn: 'The turn — broadside is the danger',
  lull: 'Sunbreak — breathe, then listen',
  rogue: 'The sea has gone quiet',
  'harbour-end': 'Home — offloading at the fish plant',
  memorial: 'The memorial dock at dawn',
};

const SYSTEM_LABELS = [
  ['radio', 'Radio'],
  ['stabiliser', 'Birds'],
  ['windows', 'Glass'],
  ['pumps', 'Pumps'],
  ['engine', 'Engine'],
];

const FALLBACK_GROUNDS = [
  { key: 'georges', label: 'GEORGES', name: 'Georges Bank — close, safer, picked over' },
  { key: 'grand', label: 'GRAND', name: 'Grand Banks — the standard trip' },
  { key: 'flemish', label: 'FLEMISH', name: 'Flemish Cap — far, rich, alone' },
];

function groundList() {
  try {
    if (Array.isArray(GROUNDS) && GROUNDS.length) {
      return GROUNDS.map((g) => {
        if (typeof g === 'string') return { key: g, label: g.toUpperCase().slice(0, 8), name: g };
        const key = g.key || g.id || g.name;
        return {
          key,
          label: String(g.label || g.name || key).toUpperCase().slice(0, 8),
          name: g.name || g.label || key,
        };
      }).filter((g) => g.key);
    }
    if (GROUNDS && typeof GROUNDS === 'object') {
      const entries = Object.entries(GROUNDS);
      if (entries.length) {
        return entries.map(([key, g]) => ({
          key,
          label: String((g && (g.label || g.name)) || key).toUpperCase().slice(0, 8),
          name: (g && g.name) || key,
        }));
      }
    }
  } catch {
    /* fall through to the design's three grounds */
  }
  return FALLBACK_GROUNDS;
}

function crewNames() {
  try {
    if (Array.isArray(CREW) && CREW.length) {
      return CREW.map((member) => {
        if (typeof member === 'string') return member;
        return member.name || member.role || 'Crew';
      });
    }
  } catch {
    /* fall through */
  }
  return ['Captain', 'Mate', 'Deckhands'];
}

function snapshotOf(game) {
  if (!game) return null;
  let stormName = null;
  try {
    if (typeof stormPhaseAt === 'function') {
      const value = stormPhaseAt(game);
      const names = {
        calm: 'Calm / workable', building: 'Building', gale: 'Gale',
        peak: 'Peak nor\'easter', turn: 'The turn', lull: 'Lull',
        rogue: 'Rogue window', easing: 'Easing toward the coast',
      };
      if (typeof value === 'string' && value) stormName = names[value] || value;
      else if (value && typeof value.name === 'string') stormName = value.name;
    }
  } catch {
    stormName = null;
  }
  return {
    phase: game.phase,
    holdKg: game.holdKg || 0,
    holdCapacityKg: game.holdCapacityKg || 0,
    ice: game.ice ?? 1,
    iceMachineOk: game.iceMachineOk !== false,
    fuel: game.fuel > 1 ? game.fuel / 6000 : game.fuel ?? 1, // litres in game.js
    day: game.day || 1,
    distanceHome: game.distanceHome || 0,
    stormIntensity: game.stormIntensity || 0,
    stormName,
    hull: game.hull ?? 1,
    systems: { ...(game.systems || {}) },
    crewStamina: game.crewStamina ?? 1,
    throttle: game.throttle || 0,
    outcome:
      game.outcome === 'harbour-payout' ? 'payout'
        : game.outcome === 'alive-broke' ? 'broke'
          : game.outcome || null,
    catchKg: game.catchKg ?? game.holdKg ?? 0,
    freshness: game.freshness ?? game.freshnessValue ?? 1,
    log: Array.isArray(game.log) ? game.log.slice(-3) : [],
  };
}

function payoutLines(game) {
  try {
    if (typeof payout === 'function') {
      const result = payout(game);
      if (typeof result === 'number' && Number.isFinite(result)) {
        return { lines: [`Landed value: $${Math.round(result).toLocaleString()}`], total: result };
      }
      if (Array.isArray(result) && result.length) {
        return {
          lines: result.map((row) =>
            typeof row === 'string' ? row : `${row.label || row.name || 'Share'}: $${Math.round(row.amount || row.value || 0).toLocaleString()}`
          ),
          total: result.reduce((sum, row) => sum + (typeof row === 'object' ? row.amount || row.value || 0 : 0), 0),
        };
      }
      if (result && typeof result === 'object' && Number.isFinite(result.gross)) {
        const money = (v) => `$${Math.round(v).toLocaleString()}`;
        return {
          lines: [
            `Catch value at the plant: ${money(result.gross)}`,
            `Trip costs (ice, bait, fuel, days): ${money(result.costs)}`,
            `Net: ${money(result.net)}`,
            `Boat share: ${money(result.boatShare)}`,
            `Crew pool: ${money(result.crewPool)} — ${money(result.perCrew)} a share`,
            ...(Array.isArray(result.crewShares)
              ? result.crewShares.map((c) => `${c.name} (${c.role}): ${money(c.share)}`)
              : []),
            'In-game score dollars only.',
          ],
          total: result.net,
        };
      }
      if (result && typeof result === 'object') {
        const lines = Object.entries(result)
          .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
          .map(([k, v]) => `${k}: $${Math.round(v).toLocaleString()}`);
        if (lines.length) {
          const total = result.total ?? result.net ?? result.landed ?? 0;
          return { lines, total: typeof total === 'number' ? total : 0 };
        }
      }
    }
  } catch {
    /* fall through to the plain ledger */
  }
  const landed = Math.round((game.catchKg || game.holdKg || 0) * (game.freshness ?? 1) * 9);
  return {
    lines: [
      `Catch landed: ${Math.round(game.catchKg || game.holdKg || 0).toLocaleString()} kg`,
      `Freshness: ${Math.round((game.freshness ?? 1) * 100)}%`,
      `Gross at the plant: $${landed.toLocaleString()}`,
      'Boat share, crew shares, trip costs settled ashore.',
    ],
    total: landed,
  };
}

function pct(value) {
  return `${Math.round(Math.max(0, Math.min(1, value ?? 0)) * 100)}%`;
}

export default function PerfectStormPage() {
  const grounds = useMemo(() => groundList(), []);
  const names = useMemo(() => crewNames(), []);
  const [mode, setMode] = useState('full');
  const [selectedGround, setSelectedGround] = useState(
    () => (grounds.find((g) => g.key === 'grand') || grounds[0]).key
  );
  const gameRef = useRef(null);
  if (!gameRef.current) {
    gameRef.current = createRun({ mode: 'full', seed: 19911028, ground: selectedGround });
  }
  const playerRef = useRef({ x: 0, z: 6.5, yaw: 0 });
  const inputRef = useRef({
    fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0,
    steer: 0, keySteer: 0, orbSteer: 0, throttleDelta: 0, actionQueue: [],
  });
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const stageRef = useRef(null);
  const [touchUI, setTouchUI] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });
  const [hud, setHud] = useState(() => snapshotOf(gameRef.current));
  const [best, setBest] = useState(0);

  const [infoHidden, setInfoHidden] = useState(false);
  useEffect(() => {
    const fade = setTimeout(() => setInfoHidden(true), 7000);
    return () => clearTimeout(fade);
  }, []);
  useEffect(() => {
    const onTouch = () => setTouchUI(true);
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);
  useEffect(() => {
    try {
      setBest(Number(window.localStorage.getItem(BEST_KEY)) || 0);
    } catch {
      /* private mode: best score just does not persist */
    }
  }, []);

  const onHud = useCallback((game) => {
    setHud(snapshotOf(game));
  }, []);

  // Device-local best landed value, recorded once per payout ending.
  const recordedRef = useRef(null);
  useEffect(() => {
    if (!hud || hud.outcome !== 'payout') return;
    const game = gameRef.current;
    if (!game || recordedRef.current === game) return;
    recordedRef.current = game;
    const total = payoutLines(game).total;
    if (total > 0) {
      setBest((was) => {
        const next = Math.max(was, Math.round(total));
        try {
          window.localStorage.setItem(BEST_KEY, String(next));
        } catch {
          /* private mode */
        }
        return next;
      });
    }
  }, [hud]);

  // Discrete actions are the logic's own functions (game.js):
  // sail/set/haul/decide/repair. 'rest' has no function — the soak
  // restores stamina on its own. 'turn' eases the helm round to run
  // with the storm (scene-side heading target).
  const sendAction = useCallback((action) => {
    const game = gameRef.current;
    try {
      if (action === 'sail' && typeof startSteam === 'function') {
        if (startSteam(game)) inputRef.current.throttleDelta += 0.7; // get her underway
      } else if (action === 'set' && typeof setLine === 'function') setLine(game);
      else if (action === 'haul' && typeof haulLine === 'function') haulLine(game);
      else if (action === 'turn') {
        inputRef.current.turnTo = ((game.waveDir ?? 270) + 180) % 360;
      }
    } catch {
      /* phase guards in the logic decide what is allowed */
    }
    setHud(snapshotOf(game));
  }, []);

  const restart = useCallback(
    (nextMode, groundKey) => {
      gameRef.current = createRun({
        mode: nextMode,
        seed: Math.floor(Math.random() * 1000000000),
        ground: nextMode === 'short' ? 'georges' : groundKey,
      });
      recordedRef.current = null;
      playerRef.current = { x: 0, z: 6.5, yaw: 0 };
      inputRef.current.actionQueue = [];
      inputRef.current.turnTo = null;
      inputRef.current.resetHelm = true;
      setHud(snapshotOf(gameRef.current));
    },
    []
  );

  const pickGround = useCallback((groundKey) => {
    setSelectedGround(groundKey);
    try {
      if (typeof chooseGround === 'function') chooseGround(gameRef.current, groundKey);
    } catch {
      /* the choice still rides into the next createRun */
    }
  }, []);

  const pickMode = useCallback(
    (nextMode) => {
      setMode(nextMode);
      if (nextMode === 'short') setSelectedGround('georges'); // short fishes Georges only
      restart(nextMode, selectedGround);
    },
    [restart, selectedGround]
  );

  const makeDecision = useCallback((choice) => {
    try {
      if (typeof decide === 'function' && decide(gameRef.current, choice) && choice === 'run') {
        inputRef.current.throttleDelta += 0.5; // power up for the run home
      }
    } catch {
      /* decision overlay stays until the logic accepts a choice */
    }
    setHud(snapshotOf(gameRef.current));
  }, []);

  const repairSystem = useCallback(
    (systemKey) => {
      let handled = false;
      try {
        if (typeof repair === 'function') {
          repair(gameRef.current, systemKey);
          handled = true;
        }
      } catch {
        handled = false;
      }
      if (!handled) sendAction(`repair-${systemKey}`);
    },
    [sendAction]
  );

  const syncSteer = useCallback(() => {
    const input = inputRef.current;
    input.steer = Math.max(-1, Math.min(1, (input.keySteer || 0) + (input.orbSteer || 0)));
  }, []);

  const holdSteer = useCallback(
    (value) => ({
      onPointerDown: (e) => {
        e.preventDefault();
        inputRef.current.orbSteer = value;
        syncSteer();
      },
      onPointerUp: () => {
        inputRef.current.orbSteer = 0;
        syncSteer();
      },
      onPointerLeave: () => {
        inputRef.current.orbSteer = 0;
        syncSteer();
      },
      onPointerCancel: () => {
        inputRef.current.orbSteer = 0;
        syncSteer();
      },
    }),
    [syncSteer]
  );

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (stageRef.current && stageRef.current.requestFullscreen) {
        stageRef.current.requestFullscreen().catch(() => {});
      }
    } catch {
      /* fullscreen is a nicety, never a blocker */
    }
  }, []);

  // --- keyboard: WASD walk, Q/E steer, R/F throttle -------------------
  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    const input = inputRef.current;
    input.fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    input.strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    input.run = k.has('shift');
    input.keySteer = (k.has('e') || k.has('.') ? 1 : 0) - (k.has('q') || k.has(',') ? 1 : 0);
    syncSteer();
  }, [syncSteer]);
  useEffect(() => {
    const handled = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'q', 'e', ',', '.', 'r', 'f'];
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (!handled.includes(key)) return;
      e.preventDefault();
      if (key === 'r') inputRef.current.throttleDelta += 0.2;
      if (key === 'f') inputRef.current.throttleDelta -= 0.2;
      keysRef.current.add(key);
      applyKeys();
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
  }, [applyKeys]);

  // --- mouse drag to look ---------------------------------------------
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    inputRef.current.lookDy += e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // --- touch stick (left) + drag-to-look -------------------------------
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
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.strafe = 0;
      inputRef.current.fwd = 0;
      setStick({ dx: 0, dy: 0, active: false });
    }
  };
  const onLookStart = (e) => {
    if (isOrbTouch(e.target)) return;
    if (e.target && typeof e.target.closest === 'function' && e.target.closest('a')) return;
    const t = e.changedTouches[0];
    if (!t) return;
    if (lookTouchRef.current.id !== null) return;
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

  const phase = hud ? hud.phase : 'harbour';
  const atSea = ['steam', 'set', 'soak', 'haul', 'storm', 'turn', 'lull', 'rogue'].includes(phase);
  const stormControls = ['storm', 'turn', 'lull', 'rogue'].includes(phase);
  const failedSystems = SYSTEM_LABELS.filter(
    ([key]) => key !== 'engine' && hud && (hud.systems[key] ?? 1) < 0.6
  );
  const ledger = hud && (phase === 'harbour-end' || hud.outcome === 'payout' || hud.outcome === 'broke')
    ? payoutLines(gameRef.current)
    : null;

  const textOrb = (label, ariaLabel, onClick, opts = {}) => (
    <OrbButton
      key={ariaLabel}
      ariaLabel={ariaLabel}
      accent={opts.accent || ACCENT}
      size={opts.size || 64}
      active={!!opts.active}
      disabled={!!opts.disabled}
      art={opts.art}
      onClick={onClick}
    >
      <span style={{ fontSize: opts.fontSize || 11, lineHeight: 1.15 }}>{label}</span>
    </OrbButton>
  );

  // Yield rule (house pattern): announce the bottom-right orb cluster
  // so the Concourse master orb lifts clear while it is up.
  const orbsUp = phase !== 'decision' && phase !== 'memorial' && !ledger;
  useEffect(() => {
    const announce = (visible) => {
      try { window.dispatchEvent(new CustomEvent('olympus:game-orbs', { detail: { visible, lift: 230 } })); } catch { /* bus is a courtesy */ }
    };
    announce(orbsUp);
    const t1 = setTimeout(() => announce(orbsUp), 600);
    const t2 = setTimeout(() => announce(orbsUp), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); announce(false); };
  }, [orbsUp]);

  return (
    <main className="min-h-dvh text-white" style={{ background: '#16262f' }}>
      <div
        ref={stageRef}
        data-testid="perfect-storm-stage"
        className="stage"
        style={{ position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh', borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background: '#16262f' }}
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
            camera={{ fov: 62, near: 0.1, far: 2400, position: [0, 4.1, 6.5] }}
            onCreated={(state) => {
              guardCanvasContext(state.gl.domElement, { label: 'THE PERFECT STORM' });
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <PerfectStormScene
              gameRef={gameRef}
              playerRef={playerRef}
              inputRef={inputRef}
              onHud={onHud}
            />
          </Canvas>
        </div>

        {/* Touch stick — left, only once a touch has happened. */}
        {touchUI && (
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
                style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }}
              />
            </div>
          </div>
        )}

        {/* Info block — fades 7 s after load; tap hides, Info orb returns it. */}
        <div
          data-testid="world-info"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-20 pt-4 text-center"
          style={{ opacity: infoHidden ? 0 : 1, transition: `opacity ${REALM_INFO_FADE_MS}ms ease-out` }}
        >
          <button
            type="button"
            onClick={() => setInfoHidden(true)}
            className="pointer-events-auto flex flex-col items-center"
            style={{ pointerEvents: infoHidden ? 'none' : 'auto', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            aria-label="Hide Perfect Storm info"
          >
            <h1 className="text-xl font-bold tracking-[0.28em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              THE PERFECT STORM
            </h1>
            <p className="mt-0.5 text-xs text-stone-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {BOAT_NAME || 'Kestrel Dawn'} — one trip, one decision, one run home
            </p>
            <p className="mt-0.5 text-xs font-semibold text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {PHASE_LABELS[phase] || phase}
            </p>
            <p className="mt-2 rounded-full px-3 py-1.5 text-[11px] text-stone-200" style={{ background: 'rgba(22, 38, 47, 0.78)' }}>
              {touchUI
                ? 'Left stick walks the deck · drag to look · orbs steer, throttle and work the boat'
                : 'WASD walks the deck · drag to look · Q/E steer · R/F throttle · Shift runs'}
              {' · Rescue mode: coming soon'}
            </p>
          </button>
        </div>

        {/* Leave orb top-left, fullscreen orb top-right, Info under it. */}
        <div className="absolute left-4 top-4 z-30">
          <OrbButton href="/" fn="leave" ariaLabel="Leave The Perfect Storm" accent={ACCENT}>
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
        <div className="absolute right-4 top-4 z-30">
          <OrbButton fn="fullscreen" ariaLabel="Fullscreen" accent={ACCENT} onClick={toggleFullscreen}>
            <OrbLabel>FULL</OrbLabel>
          </OrbButton>
        </div>
        {infoHidden && (
          <div className="absolute right-4 top-24 z-30">
            <OrbButton fn="info" ariaLabel="Show Perfect Storm info" accent={ACCENT} size={48} onClick={() => setInfoHidden(false)}>
              <OrbLabel>INFO</OrbLabel>
            </OrbButton>
          </div>
        )}

        {/* Readout panel — text only, never a control. */}
        {hud && phase !== 'decision' && phase !== 'memorial' && !ledger && (
          <div
            className="pointer-events-none absolute left-4 top-[216px] z-20 rounded-xl px-3 py-2 text-[11px] leading-4 text-stone-100"
            style={{ background: 'rgba(14, 26, 34, 0.72)', maxWidth: 230 }}
          >
            <div>
              Day {hud.day} · {hud.stormName || PHASE_LABELS[phase] || phase}
            </div>
            <div>
              Hold {Math.round(hud.holdKg).toLocaleString()}
              {hud.holdCapacityKg ? ` / ${Math.round(hud.holdCapacityKg).toLocaleString()}` : ''} kg
              {' · '}Ice {pct(hud.ice)}
              {!hud.iceMachineOk && <span className="font-bold text-red-300"> · ICE MACHINE DOWN</span>}
            </div>
            <div>
              Fuel {pct(hud.fuel)} · Hull {pct(hud.hull)} · Crew {pct(hud.crewStamina)}
            </div>
            <div>
              Distance home {Math.round(hud.distanceHome).toLocaleString()} nm
              {' · '}Throttle {pct(Math.abs(hud.throttle))}
              {best > 0 && <> · Best ${best.toLocaleString()}</>}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
              {SYSTEM_LABELS.map(([key, label]) => {
                const health = hud.systems[key] ?? 1;
                const colour = health < 0.35 ? '#e05252' : health < 0.65 ? '#e8a35c' : '#7ac74f';
                return (
                  <span key={key} className="inline-flex items-center gap-1">
                    <span
                      aria-hidden="true"
                      style={{ width: 8, height: 8, borderRadius: '50%', background: colour, display: 'inline-block' }}
                    />
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Radio log — crackly cross-cut, last lines only. */}
        {hud && hud.log.length > 0 && phase !== 'decision' && phase !== 'memorial' && !ledger && (
          <div
            className="pointer-events-none absolute bottom-[196px] left-4 z-20 rounded-xl px-3 py-2 text-[11px] leading-4 text-amber-100"
            style={{ background: 'rgba(14, 26, 34, 0.62)', maxWidth: 'min(240px, 58vw)' }}
          >
            {hud.log.map((entry, i) => (
              <div key={i}>
                <span className="font-bold">{entry.from || 'Radio'}:</span> {entry.text || ''}
              </div>
            ))}
          </div>
        )}

        {/* Decision moment — partial chart, three orbs, no right answer. */}
        {phase === 'decision' && hud && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div
              className="rounded-2xl px-5 py-4 text-sm leading-6 text-stone-800"
              style={{ background: 'rgba(216, 205, 178, 0.94)', maxWidth: 460 }}
            >
              <div className="font-bold tracking-widest">WEATHER CHART — RADIOFAX, 6 HOURS OLD</div>
              <p>
                Nor&apos;easter off Atlantic Canada. Grace pulled north into it.
                Blocking high over the coast — the storm is backing toward home.
                Somewhere between you and Gloucester, the three become one.
              </p>
              <p className="mt-1 font-semibold">
                Hold {Math.round(hud.holdKg).toLocaleString()} kg · Ice {pct(hud.ice)}
                {!hud.iceMachineOk && ' and falling — machine down'} · Distance home{' '}
                {Math.round(hud.distanceHome).toLocaleString()} nm
              </p>
            </div>
            <div className="pointer-events-auto mt-5 flex gap-4">
              {textOrb('RUN HOME', 'Run for home through the storm', () => makeDecision('run'), { size: 92, fontSize: 13, art: '/textures/perfect-storm/orb-home.webp' })}
              {textOrb('WAIT', 'Wait it out on the grounds', () => makeDecision('wait'), { size: 92, fontSize: 13 })}
              {textOrb('ONE MORE SET', 'One more set — greed', () => makeDecision('set'), { size: 92, fontSize: 12 })}
            </div>
          </div>
        )}

        {/* Memorial ending — quiet, names, silence. */}
        {(phase === 'memorial' || (hud && hud.outcome === 'memorial')) && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div
              className="rounded-2xl px-6 py-5 text-stone-100"
              style={{ background: 'rgba(14, 26, 34, 0.78)', maxWidth: 440 }}
            >
              <div className="text-lg font-bold tracking-[0.25em]">{String(BOAT_NAME || 'Kestrel Dawn').toUpperCase()}</div>
              <p className="mt-2 text-sm leading-6">
                No distress call. No wreck. The sea kept its counsel,
                and the harbour keeps the names.
              </p>
              <div className="mt-3 text-sm leading-6">
                {names.map((name) => (
                  <div key={name}>{name}</div>
                ))}
              </div>
              <p className="mt-3 text-xs italic text-stone-300">
                The radio stays silent. — Rescue mode: coming soon
              </p>
            </div>
            <div className="pointer-events-auto mt-5">
              {textOrb('SAIL AGAIN', 'Sail again', () => restart(mode, selectedGround), { size: 84, fontSize: 12 })}
            </div>
          </div>
        )}

        {/* Payout / broke ending — the share ledger. */}
        {ledger && phase !== 'memorial' && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div
              className="rounded-2xl px-6 py-5 text-left text-sm leading-6 text-stone-800"
              style={{ background: 'rgba(221, 210, 184, 0.95)', maxWidth: 440 }}
            >
              <div className="text-center font-bold tracking-widest">
                {hud.outcome === 'broke' ? 'HOME, BUT BROKE' : 'SHARE LEDGER'}
              </div>
              {ledger.lines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
              {best > 0 && <div className="mt-1 font-semibold">Best landed (this device): ${best.toLocaleString()}</div>}
            </div>
            <div className="pointer-events-auto mt-5">
              {textOrb('SAIL AGAIN', 'Sail again', () => restart(mode, selectedGround), { size: 84, fontSize: 12 })}
            </div>
          </div>
        )}

        {/* Phase orb clusters — bottom-right, plain circles, no overlaps. */}
        {phase !== 'decision' && phase !== 'memorial' && !ledger && (<div className="absolute bottom-4 right-4 z-30 flex max-w-[72vw] flex-col items-end gap-2">
          {stormControls && failedSystems.length > 0 && (
            <div className="flex flex-wrap justify-end gap-2">
              {failedSystems.map(([key, label]) =>
                textOrb(`FIX ${label.toUpperCase()}`, `Repair ${label}`, () => repairSystem(key), {
                  size: 60,
                  fontSize: 10,
                  accent: '#e05252',
                  art: '/textures/perfect-storm/orb-repair.webp',
                })
              )}
            </div>
          )}
          <div className="flex flex-wrap items-end justify-end gap-2">
            {phase === 'harbour' && (
              <>
                {grounds.map((ground) =>
                  textOrb(ground.label, `Choose grounds: ${ground.name}`, () => pickGround(ground.key), {
                    size: 68,
                    fontSize: 10,
                    active: selectedGround === ground.key,
                    disabled: mode === 'short' && ground.key !== 'georges',
                  })
                )}
                {textOrb(mode === 'short' ? 'FULL TRIP' : 'SHORT TRIP', 'Toggle short trip mode', () =>
                  pickMode(mode === 'short' ? 'full' : 'short'), { size: 68, fontSize: 10, active: mode === 'short' })}
                {textOrb('SAIL', 'Sail from harbour', () => sendAction('sail'), { size: 80, fontSize: 14 })}
              </>
            )}
            {phase === 'steam' && (
              <>
                <OrbButton
                  fn="brake"
                  ariaLabel="Throttle down"
                  accent={ACCENT}
                  size={60}
                  onClick={() => {
                    inputRef.current.throttleDelta -= 0.2;
                  }}
                >
                  <OrbLabel>SLOW</OrbLabel>
                </OrbButton>
                <OrbButton
                  fn="gas"
                  ariaLabel="Throttle up"
                  accent={ACCENT}
                  size={60}
                  onClick={() => {
                    inputRef.current.throttleDelta += 0.2;
                  }}
                >
                  <OrbLabel>POWER</OrbLabel>
                </OrbButton>
                {textOrb('SET', 'Set the line', () => sendAction('set'), { size: 76, fontSize: 13, art: '/textures/perfect-storm/orb-bait.webp' })}
              </>
            )}
            {phase === 'set' && (
              <>
                {textOrb('REST', 'Rest the crew', () => sendAction('rest'))}
              </>
            )}
            {phase === 'soak' && (
              <>
                {textOrb('REST', 'Rest the crew', () => sendAction('rest'))}
                {textOrb('HAUL', 'Haul the line at daybreak', () => sendAction('haul'), { size: 76, fontSize: 13, art: '/textures/perfect-storm/orb-gaff.webp' })}
              </>
            )}
            {phase === 'haul' && (
              <>
                {textOrb('REST', 'Rest the crew', () => sendAction('rest'))}
                {textOrb('HAUL', 'Keep hauling', () => sendAction('haul'), { size: 76, fontSize: 13, art: '/textures/perfect-storm/orb-gaff.webp' })}
                {textOrb('SET', 'Set again tonight', () => sendAction('set'))}
              </>
            )}
            {stormControls && (
              <>
                <OrbButton fn="steer-left" ariaLabel="Steer to port (hold)" accent={ACCENT} size={68} {...holdSteer(-1)}>
                  <OrbLabel>PORT</OrbLabel>
                </OrbButton>
                <OrbButton fn="steer-right" ariaLabel="Steer to starboard (hold)" accent={ACCENT} size={68} {...holdSteer(1)}>
                  <OrbLabel>STBD</OrbLabel>
                </OrbButton>
                <OrbButton
                  fn="brake"
                  ariaLabel="Throttle down"
                  accent={ACCENT}
                  size={60}
                  onClick={() => {
                    inputRef.current.throttleDelta -= 0.2;
                  }}
                >
                  <OrbLabel>SLOW</OrbLabel>
                </OrbButton>
                <OrbButton
                  fn="gas"
                  ariaLabel="Throttle up"
                  accent={ACCENT}
                  size={60}
                  onClick={() => {
                    inputRef.current.throttleDelta += 0.2;
                  }}
                >
                  <OrbLabel>POWER</OrbLabel>
                </OrbButton>
                {(phase === 'storm' || phase === 'rogue') &&
                  textOrb('TURN', 'Turn to run with the storm', () => sendAction('turn'), {
                    size: 80,
                    fontSize: 13,
                    accent: phase === 'storm' ? '#e05252' : ACCENT,
                  })}
              </>
            )}
            {atSea && !stormControls && phase !== 'decision' && (
              <>
                <OrbButton fn="steer-left" ariaLabel="Steer to port (hold)" accent={ACCENT} size={56} {...holdSteer(-1)}>
                  <OrbLabel>PORT</OrbLabel>
                </OrbButton>
                <OrbButton fn="steer-right" ariaLabel="Steer to starboard (hold)" accent={ACCENT} size={56} {...holdSteer(1)}>
                  <OrbLabel>STBD</OrbLabel>
                </OrbButton>
              </>
            )}
          </div>
        </div>)}
      </div>
    </main>
  );
}
