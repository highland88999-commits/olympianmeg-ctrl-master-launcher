// app/perfect-storm/page.jsx — THE PERFECT STORM (Olympus realm).
//
// Merlin's loop (Dec 14, 2026): load in just before the storm, steer
// the ship from first or third person (toggle orb), navigate the
// waves without sinking. Survive and the storm passes — then another
// rolls in, worse. Sink and the camera follows her into the depths
// until you drown. Jump out and the camera stays with the swimmer
// until drowning or coast guard rescue; rescued, you pilot the
// helicopter back to town, land, wait out the storm, sail again.
//
// ALL page information — title, objective, readout, radio log — is
// tied to the INFO (i) orb: shown on load, fades at 7 s, tap INFO to
// show, tap INFO again to hide. Controls stay on screen always:
// plain circle orbs, fullscreen top-right, Leave top-left.
//
// Logic: lib/perfect-storm/loop.js (pure). The old fishing-trip
// logic (lib/perfect-storm/game.js) remains in the repo, reversible.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import ControlsCore from '@/components/world/ControlsCore';
import { REALM_INFO_FADE_MS } from '@/components/useRealmInfoFade';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { isOrbTouch } from '@/lib/blade-runner/look';
import { BOAT_NAME, CREW } from '@/lib/perfect-storm/game';
import {
  canLand,
  createLoop,
  eject,
  jumpOut,
  landHeli,
  landHint,
  loopWaveHeightFt,
  radioForHelp,
  repairLoop,
  sailAgain,
  townBearing,
} from '@/lib/perfect-storm/loop';
import PerfectStormScene from '@/components/perfect-storm/PerfectStormScene';

const STICK_RADIUS = 60;
const ACCENT = '#e8a35c';
const BEST_KEY = 'perfect-storm-best-storms';

const PHASE_LABELS = {
  harbour: 'In the harbour — take the boat out',
  'pre-storm': 'Just before the storm — it is rolling in',
  storm: 'In the storm — navigate the waves, do not sink',
  lull: 'The storm has passed — another is behind it',
  capsized: 'On her roof — eject or radio, fifteen seconds',
  sinking: 'She is going down — radio the helicopter',
  swim: 'In the water — five seconds, radio now',
  heli: 'Coast guard helicopter — fly her back to town',
  town: 'Ashore — storm still raging, get inside the bar',
  bar: 'Inside the bar — storm passing over town',
  drowned: 'The memorial dock at dawn',
};

const OBJECTIVES = {
  harbour: 'Respawn harbour. SAIL takes the boat out past the lighthouses, into the storm. Cross heavy fish regions to fill the hold for the town.',
  'pre-storm': 'Bow-quarter to the seas (about 35° off the bow), moderate power. Never beam-on. Compass points to town.',
  storm: 'Survive until it passes. Waves build toward 70 feet; past her threshold, power or BOOST to make the top before it curls, bow-quarter — or she falls on her roof.',
  lull: 'Breathe, repair what broke. Cross fish regions, follow the lighthouses. The next storm is worse.',
  capsized: 'She landed on her roof. EJECT into the water, or press HELI to radio — fifteen seconds, then she takes you down.',
  sinking: 'Fifteen seconds to press HELI and radio for help, or sink and drown. The camera follows her down.',
  swim: 'You bob about five seconds and drown. Press HELI NOW — the hoist has to beat the clock.',
  heli: 'Follow the compass to town. Nose dips as she drives forward. Over the lit pad she settles herself — LAND opens, tap it.',
  town: 'The storm does not end until you are inside the bar. Joystick walks the dock — up forward, right right. Fish deliver at the bar door.',
  bar: 'Inside. Storm passing over the town. Then sail again.',
  drowned: 'No distress call. No wreck. The sea kept its counsel.',
};

const SYSTEM_LABELS = [
  ['radio', 'Radio'],
  ['stabiliser', 'Birds'],
  ['windows', 'Glass'],
  ['pumps', 'Pumps'],
  ['engine', 'Engine'],
];

function snapshotOf(game) {
  if (!game) return null;
  return {
    phase: game.phase,
    stormNumber: game.stormNumber,
    stormsSurvived: game.stormsSurvived,
    stormIntensity: game.stormIntensity || 0,
    hull: game.hull ?? 1,
    flooding: game.flooding || 0,
    throttle: game.throttle || 0,
    heading: Math.round(game.heading || 0),
    systems: { ...(game.systems || {}) },
    crewStamina: game.crewStamina ?? 1,
    depth: game.depth || 0,
    swimT: game.swimT || 0,
    heliDistance: game.heli ? game.heli.distance : 0,
    heliAltitude: game.heli ? game.heli.altitude : 0,
    townTimer: game.townTimer || 0,
    canLand: canLand(game),
    landHint: landHint(game),
    fish: Math.floor(game.fish || 0),
    fishDelivered: Math.floor(game.fishDelivered || 0),
    inFishRegion: !!game.inFishRegion,
    boostCharge: game.boostCharge ?? 1,
    boosting: !!game.boosting,
    radioTimer: Math.ceil(game.radioTimer || 0),
    radioCalled: !!game.radioCalled,
    waveFt: Math.round(loopWaveHeightFt(game)),
    townBearing: Math.round(townBearing(game)),
    speed: game.speed || 0,
    log: Array.isArray(game.log) ? game.log.slice(-3) : [],
  };
}

function pct(value) {
  return `${Math.round(Math.max(0, Math.min(1, value ?? 0)) * 100)}%`;
}

export default function PerfectStormPage() {
  const gameRef = useRef(null);
  if (!gameRef.current) gameRef.current = createLoop({ seed: 19911028 });
  const playerRef = useRef({ x: 0, z: 6.5, yaw: 0 });
  const inputRef = useRef({
    fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0,
    steer: 0, keySteer: 0, joySteer: 0, joyThrottle: 0,
    climb: 0, throttleDelta: 0.55, boost: false,
    viewMode: 'third', resetHelm: false,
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
  const [viewMode, setViewMode] = useState('third');
  const [peerCount, setPeerCount] = useState(0);
  const [townFishTotal, setTownFishTotal] = useState(null);
  const peersRef = useRef([]);
  const deliveredSeenRef = useRef(0);

  // ALL information lives behind INFO: open on load, 7 s fade, then
  // tap INFO to show / tap INFO again to hide.
  const [infoOpen, setInfoOpen] = useState(true);
  useEffect(() => {
    const fade = setTimeout(() => setInfoOpen(false), 7000);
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
      /* private mode */
    }
  }, []);

  // Multiplayer presence (Merlin): other users in this world are
  // visible — sector 'perfect-storm', pos + heading + vehicle.
  // Missing table / signed out = solo, zero errors (house pattern).
  useEffect(() => {
    let cancelled = false;
    let client = null;
    let timer = null;
    (async () => {
      try {
        const [{ supabase }, { createPresenceClient }] = await Promise.all([
          import('@/lib/supabase'),
          import('@/lib/presence'),
        ]);
        const { data } = await supabase.auth.getSession();
        const sessionUser = data && data.session ? data.session.user : null;
        if (cancelled) return;
        client = createPresenceClient(supabase, {
          sector: 'perfect-storm',
          userId: sessionUser ? sessionUser.id : undefined,
          label: 'Kestrel Dawn',
          getState: () => {
            const g = gameRef.current;
            return {
              pos: { x: g.pos.x, y: g.heading, z: g.pos.z },
              vehicle: g.phase === 'heli' ? 'heli' : g.phase === 'swim' ? 'swim' : 'boat',
            };
          },
          onPeers: (peers) => {
            if (cancelled) return;
            peersRef.current = (peers || []).map((peer) => ({
              id: peer.id,
              x: peer.pos ? peer.pos.x : 0,
              z: peer.pos ? peer.pos.z : 0,
              heading: peer.pos ? peer.pos.y : 0,
              vehicle: peer.vehicle || 'boat',
            }));
            setPeerCount(peersRef.current.length);
          },
        });
        await client.join();
        timer = setInterval(() => { if (client) void client.update(); }, 1000);
        // Town fish total (SQL round 2) — silent if not run yet.
        try {
          const { data: rows } = await supabase
            .from('perfect_storm_town')
            .select('fish_delivered_total')
            .eq('id', 1)
            .limit(1);
          if (!cancelled && rows && rows[0]) {
            setTownFishTotal(Number(rows[0].fish_delivered_total) || 0);
          }
        } catch { /* table not run yet */ }
      } catch { /* presence unavailable — solo sea */ }
    })();
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      if (client) void client.leave();
      peersRef.current = [];
    };
  }, []);

  const onHud = useCallback((game) => {
    // Fish delivered to town → town total RPC (capped server-side).
    const delivered = Math.floor(game.fishDelivered || 0);
    if (delivered > deliveredSeenRef.current) {
      const amount = delivered - deliveredSeenRef.current;
      deliveredSeenRef.current = delivered;
      (async () => {
        try {
          const { supabase } = await import('@/lib/supabase');
          const { data } = await supabase.rpc('perfect_storm_deliver_fish', { amount });
          if (Number.isFinite(Number(data))) setTownFishTotal(Number(data));
        } catch { /* SQL not run yet — local count still honest */ }
      })();
    }
    setHud(snapshotOf(game));
    if (game.stormsSurvived > 0) {
      setBest((was) => {
        const next = Math.max(was, game.stormsSurvived);
        if (next !== was) {
          try {
            window.localStorage.setItem(BEST_KEY, String(next));
          } catch {
            /* private mode */
          }
        }
        return next;
      });
    }
  }, []);

  const refresh = useCallback(() => setHud(snapshotOf(gameRef.current)), []);

  const toggleView = useCallback(() => {
    setViewMode((was) => {
      const next = was === 'third' ? 'first' : 'third';
      inputRef.current.viewMode = next;
      return next;
    });
  }, []);

  const doJump = useCallback(() => {
    jumpOut(gameRef.current);
    refresh();
  }, [refresh]);

  const doLand = useCallback(() => {
    landHeli(gameRef.current);
    refresh();
  }, [refresh]);

  const doEject = useCallback(() => {
    eject(gameRef.current);
    refresh();
  }, [refresh]);

  const doRadio = useCallback(() => {
    radioForHelp(gameRef.current);
    refresh();
  }, [refresh]);

  const holdBoost = useCallback(
    () => ({
      onPointerDown: (e) => {
        e.preventDefault();
        inputRef.current.boost = true;
      },
      onPointerUp: () => { inputRef.current.boost = false; },
      onPointerLeave: () => { inputRef.current.boost = false; },
      onPointerCancel: () => { inputRef.current.boost = false; },
    }),
    []
  );

  const doSailAgain = useCallback(() => {
    const game = gameRef.current;
    if (sailAgain(game)) {
      inputRef.current.resetHelm = true;
      inputRef.current.throttleDelta = 0.55;
      playerRef.current = { x: 0, z: 6.5, yaw: 0 };
    }
    refresh();
  }, [refresh]);

  const repairSystem = useCallback(
    (systemKey) => {
      repairLoop(gameRef.current, systemKey);
      refresh();
    },
    [refresh]
  );

  const syncSteer = useCallback(() => {
    const input = inputRef.current;
    input.steer = Math.max(-1, Math.min(1, (input.keySteer || 0) + (input.joySteer || 0)));
  }, []);

  // Helicopter UP/DOWN hold orbs (Merlin, Dec 14).
  const holdClimb = useCallback(
    (value) => ({
      onPointerDown: (e) => {
        e.preventDefault();
        inputRef.current.climb = value;
      },
      onPointerUp: () => {
        inputRef.current.climb = 0;
      },
      onPointerLeave: () => {
        inputRef.current.climb = 0;
      },
      onPointerCancel: () => {
        inputRef.current.climb = 0;
      },
    }),
    []
  );

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (stageRef.current && stageRef.current.requestFullscreen) {
        stageRef.current.requestFullscreen().catch(() => {});
      }
    } catch {
      /* fullscreen is a nicety */
    }
  }, []);

  // Keyboard: WASD walk (first person), Q/E steer, R/F throttle,
  // V view toggle, J jump, L land.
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
    const handled = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'q', 'e', ',', '.', 'r', 'f', 'v', 'j', 'l', 'b', 'x', 'h'];
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (!handled.includes(key)) return;
      e.preventDefault();
      if (key === 'r') inputRef.current.throttleDelta += 0.2;
      if (key === 'f') inputRef.current.throttleDelta -= 0.2;
      if (key === 'v' && !e.repeat) toggleView();
      if (key === 'j' && !e.repeat) doJump();
      if (key === 'l' && !e.repeat) doLand();
      if (key === 'b') inputRef.current.boost = true;
      if (key === 'x' && !e.repeat) doEject();
      if (key === 'h' && !e.repeat) doRadio();
      keysRef.current.add(key);
      applyKeys();
    };
    const up = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (key === 'b') inputRef.current.boost = false;
      keysRef.current.delete(key);
      applyKeys();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [applyKeys, toggleView, doJump, doLand, doEject, doRadio]);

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
      // Joystick steers (Merlin, Dec 14): left/right helm, push
      // up/down works the throttle — ship and helicopter alike.
      inputRef.current.joySteer = dx / STICK_RADIUS;
      inputRef.current.joyThrottle = -dy / STICK_RADIUS;
      syncSteer();
      setStick({ dx, dy, active: true });
    }
  };
  const onStickEnd = (e) => {
    const s = stickRef.current;
    if (s.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== s.id) continue;
      stickRef.current = { id: null, ox: 0, oy: 0 };
      inputRef.current.joySteer = 0;
      inputRef.current.joyThrottle = 0;
      syncSteer();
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

  const phase = hud ? hud.phase : 'pre-storm';
  const onBoat = ['pre-storm', 'storm', 'lull'].includes(phase);
  const steering = onBoat || phase === 'heli' || phase === 'swim' || phase === 'town';
  const failedSystems = SYSTEM_LABELS.filter(
    ([key]) => key !== 'engine' && hud && (hud.systems[key] ?? 1) < 0.6
  );

  const textOrb = (label, ariaLabel, onClick, opts = {}) => (
    <OrbButton
      key={ariaLabel}
      ariaLabel={ariaLabel}
      accent={opts.accent || ACCENT}
      size={opts.size || 64}
      active={!!opts.active}
      disabled={!!opts.disabled}
      art={opts.art}
      fn={opts.fn}
      onClick={onClick}
    >
      <span style={{ fontSize: opts.fontSize || 11, lineHeight: 1.15 }}>{label}</span>
    </OrbButton>
  );

  // Orb wearing its delivered loop art with the label riding over
  // it (orb-view / orb-jump / orb-land / orb-heli, Dec 14).
  const artOrb = (label, ariaLabel, art, onClick, opts = {}) => (
    <OrbButton
      key={ariaLabel}
      ariaLabel={ariaLabel}
      accent={opts.accent || ACCENT}
      size={opts.size || 64}
      disabled={!!opts.disabled}
      style={{ position: 'relative', overflow: 'hidden' }}
      onClick={onClick}
      {...(opts.hold || {})}
    >
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', pointerEvents: 'none' }}>
        <img
          src={art}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      </span>
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          fontSize: opts.fontSize || 11,
          lineHeight: 1.15,
          textShadow: '0 1px 4px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.8)',
        }}
      >
        {label}
      </span>
    </OrbButton>
  );

  // Yield rule: announce the bottom-right cluster so the Concourse
  // master orb lifts clear while it is up.
  const orbsUp = phase !== 'drowned';
  useEffect(() => {
    const announce = (visible) => {
      try { window.dispatchEvent(new CustomEvent('olympus:game-orbs', { detail: { visible, lift: 230 } })); } catch { /* courtesy */ }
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
            camera={{ fov: 62, near: 0.1, far: 2400, position: [0, 11.5, 27] }}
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
              peersRef={peersRef}
            />
          </Canvas>
        </div>

        {/* Joystick bottom-left (Merlin, Dec 14) — steers the ship
            and the helicopter; push up/down works the throttle. */}
        {touchUI && steering && (
          <div
            data-testid="steer-joystick"
            className="absolute bottom-0 left-0 z-10 h-[45%] w-[45%]"
            style={{ touchAction: 'none' }}
            onTouchStart={onStickStart}
            onTouchMove={onStickMove}
            onTouchEnd={onStickEnd}
            onTouchCancel={onStickEnd}
          >
            <div
              className="absolute bottom-6 left-6 h-28 w-28 rounded-full border-2 border-white/25 bg-white/5"
              style={{ touchAction: 'none' }}
            >
              <div
                className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-white/35"
                style={{ transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))` }}
              />
            </div>
          </div>
        )}

        {/* ALL page information, tied to the INFO orb. */}
        {infoOpen && hud && phase !== 'drowned' && (
          <div
            data-testid="world-info"
            className="pointer-events-none absolute left-4 top-[88px] z-20 rounded-2xl px-4 py-3 text-left"
            style={{
              background: 'rgba(14, 26, 34, 0.82)',
              width: 'min(252px, 64vw)',
              maxHeight: 348,
              overflow: 'hidden',
              transition: `opacity ${REALM_INFO_FADE_MS}ms ease-out`,
            }}
          >
            <h1 className="text-base font-bold tracking-[0.24em] text-slate-100">
              THE PERFECT STORM
            </h1>
            <p className="mt-0.5 text-[11px] text-stone-200">
              {BOAT_NAME} — navigate the waves, do not sink
            </p>
            <p className="mt-1 text-[11px] font-semibold text-amber-200">
              {PHASE_LABELS[phase] || phase}
            </p>
            <p className="mt-1 text-[11px] leading-4 text-stone-200">
              {OBJECTIVES[phase] || ''}
            </p>
            <div className="mt-2 text-[11px] leading-4 text-stone-100">
              <div>
                Storm {hud.stormNumber} · Survived {hud.stormsSurvived}
                {best > 0 && <> · Best {best}</>}
              </div>
              {onBoat && (
                <>
                  <div>
                    Hull {pct(hud.hull)} · Flooding {pct(hud.flooding)} · Crew {pct(hud.crewStamina)}
                  </div>
                  <div>
                    Heading {hud.heading}° · Throttle {pct(Math.abs(hud.throttle))}
                    {' · '}Sea {pct(hud.stormIntensity)}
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
                </>
              )}
              {(onBoat || phase === 'capsized') && (
                <div>
                  Waves {hud.waveFt} ft · Fish in hold {hud.fish}
                  {hud.inFishRegion && <span className="font-bold text-emerald-300"> · HEAVY FISH REGION</span>}
                  {' · '}Delivered {hud.fishDelivered}
                  {townFishTotal !== null && <> · Town total {townFishTotal}</>}
                </div>
              )}
              {onBoat && (
                <div>
                  Boost {pct(hud.boostCharge)}{hud.boosting ? ' · BOOSTING 2.5x' : ''}
                  {peerCount > 0 && <> · {peerCount} other {peerCount === 1 ? 'sailor' : 'sailors'} in this sea</>}
                </div>
              )}
              {(phase === 'capsized' || phase === 'sinking') && (
                <div className="font-bold text-red-300">
                  {hud.radioCalled ? 'Helicopter coming — hold on' : `Radio window ${hud.radioTimer} s — press HELI`}
                </div>
              )}
              {phase === 'sinking' && <div>Depth {Math.round(hud.depth)} m and falling</div>}
              {phase === 'swim' && (
                <div className="font-bold text-red-300">
                  In the water — {Math.max(0, 5 - hud.swimT).toFixed(1)} s
                  {hud.radioCalled ? ' · hoist coming' : ' · press HELI NOW'}
                </div>
              )}
              {phase === 'town' && <div>Storm still raging — walk to the bar. Fish deliver at the door.</div>}
              {phase === 'heli' && (
                <div>
                  Town {Math.max(0, hud.heliDistance).toFixed(0)} nm · Compass {hud.townBearing}°
                  {' · '}Altitude {pct(hud.heliAltitude)} · Power {pct(Math.abs(hud.throttle))}
                  <span className={hud.canLand ? 'font-bold text-emerald-300' : 'font-bold text-amber-200'}>
                    {' · '}{hud.landHint}
                  </span>
                </div>
              )}
              {phase === 'bar' && (
                <div>
                  {hud.townTimer > 0
                    ? `Inside the bar — storm passing, ${Math.ceil(hud.townTimer)} s`
                    : 'Storm passed. Sail again when ready.'}
                  {' · '}Fish delivered {hud.fishDelivered}
                  {townFishTotal !== null && <> · Town total {townFishTotal}</>}
                </div>
              )}
            </div>
            {hud.log.length > 0 && (
              <div className="mt-2 text-[11px] leading-4 text-amber-100">
                {hud.log.map((entry, i) => (
                  <div key={i}>
                    <span className="font-bold">{entry.from || 'Radio'}:</span> {entry.text || ''}
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[10px] leading-4 text-stone-300">
              {touchUI
                ? 'Joystick bottom-left: right is right, left is left, up is up · BOOST hold for 2.5x · compass points to town · heli UP/DOWN climb and settle'
                : 'Drag to look · Q/E steer · R/F throttle · B boost · V cockpit · J jump · X eject · H radio · L land'}
            </p>
          </div>
        )}

        {/* Compass to town (Merlin) — instrument, always up.
            Needle is relative bearing: town ahead = needle up,
            town to starboard = needle right. Directions true. */}
        {hud && phase !== 'drowned' && (
          <div
            data-testid="town-compass"
            aria-label={`Compass: town bearing ${hud.townBearing} degrees, heading ${hud.heading} degrees`}
            className="pointer-events-none absolute left-1/2 top-4 z-30 flex -translate-x-1/2 flex-col items-center justify-center rounded-full border-2 border-white/30"
            style={{
              width: 58, height: 58,
              backgroundColor: 'rgba(14, 26, 34, 0.72)',
              backgroundImage: "url('/textures/perfect-storm/orb-compass.webp')",
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                width: 0, height: 0,
                borderLeft: '7px solid transparent',
                borderRight: '7px solid transparent',
                borderBottom: '20px solid #e8a35c',
                transform: `rotate(${((hud.townBearing - hud.heading + 540) % 360) - 180}deg)`,
                transformOrigin: '50% 65%',
              }}
            />
            <div style={{ fontSize: 8, letterSpacing: 1, marginTop: 1 }}>TOWN</div>
          </div>
        )}

        {/* Leave top-left; fullscreen top-right; INFO + VIEW under it. */}
        <div className="absolute left-4 top-4 z-30">
          <OrbButton href="/" fn="leave" ariaLabel="Leave The Perfect Storm" accent={ACCENT}>
            <OrbLabel>LEAVE</OrbLabel>
          </OrbButton>
        </div>
        <div className="absolute right-4 top-4 z-30">
          
        </div>
        <div className="absolute right-[76px] top-4 z-30">
          <OrbButton
            fn="info"
            ariaLabel={infoOpen ? 'Hide Perfect Storm info' : 'Show Perfect Storm info'}
            accent={ACCENT}
            size={48}
            active={infoOpen}
            onClick={() => setInfoOpen((was) => !was)}
          >
            <OrbLabel>INFO</OrbLabel>
          </OrbButton>
        </div>
        <div className="absolute right-4 top-[136px] z-30">
          {artOrb(viewMode === 'third' ? '3RD' : '1ST', `Camera view: ${viewMode} person — tap to switch`, '/textures/perfect-storm/orb-view.webp', toggleView, {
            size: 48,
            fontSize: 11,
          })}
        </div>

        {/* Memorial ending — quiet, names, silence. */}
        {phase === 'drowned' && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <div
              className="rounded-2xl px-6 py-5 text-stone-100"
              style={{ background: 'rgba(14, 26, 34, 0.82)', maxWidth: 440 }}
            >
              <div className="text-lg font-bold tracking-[0.25em]">{String(BOAT_NAME).toUpperCase()}</div>
              <p className="mt-2 text-sm leading-6">
                {OBJECTIVES.drowned} The harbour keeps the names.
              </p>
              <div className="mt-3 text-sm leading-6">
                {CREW.map((member) => (
                  <div key={member.name}>{member.name}</div>
                ))}
              </div>
              {hud && (
                <p className="mt-3 text-xs text-stone-300">
                  Storms survived: {hud.stormsSurvived}
                  {best > 0 && <> · Best {best}</>}
                </p>
              )}
            </div>
            <div className="pointer-events-auto mt-5">
              {textOrb('HARBOUR', 'Respawn in the harbour, take the boat, sail again', doSailAgain, { size: 84, fontSize: 12 })}
            </div>
          </div>
        )}

        {/* Controls — bottom-right plain circle orbs, always up. */}
        {phase !== 'drowned' && (
          <div className="absolute bottom-4 right-4 z-30 flex max-w-[76vw] flex-col items-end gap-2">
            {onBoat && failedSystems.length > 0 && (
              <div className="flex flex-wrap justify-end gap-2">
                {failedSystems.map(([key, label]) =>
                  textOrb(`FIX ${label.toUpperCase()}`, `Repair ${label}`, () => repairSystem(key), {
                    size: 56,
                    fontSize: 10,
                    accent: '#e05252',
                    art: '/textures/perfect-storm/orb-repair.webp',
                  })
                )}
              </div>
            )}
            {/* PORT/STBD retired Dec 14 — the bottom-left joystick
                steers now (Merlin). Heli gets UP/DOWN hold orbs. */}
            {phase === 'heli' && (
              <div className="flex items-end justify-end gap-2">
                <OrbButton ariaLabel="Climb (hold)" accent={ACCENT} size={60} {...holdClimb(1)}>
                  <OrbLabel>UP</OrbLabel>
                </OrbButton>
                <OrbButton ariaLabel="Descend (hold)" accent={ACCENT} size={60} {...holdClimb(-1)}>
                  <OrbLabel>DOWN</OrbLabel>
                </OrbButton>
              </div>
            )}
            <div className="flex items-end justify-end gap-2">
              {(onBoat || phase === 'heli') && (
                <>
                  <OrbButton
                    fn="gas"
                    ariaLabel={phase === 'heli' ? 'Power up — climb and drive' : 'Throttle up'}
                    accent={ACCENT}
                    size={60}
                    onClick={() => {
                      inputRef.current.throttleDelta += 0.2;
                    }}
                  >
                    <OrbLabel>POWER</OrbLabel>
                  </OrbButton>
                </>
              )}
              {onBoat &&
                artOrb(
                  hud && hud.boosting ? 'BOOST!' : `BOOST ${Math.round((hud ? hud.boostCharge : 1) * 100)}%`,
                  'Boost — hold for 2.5x speed, recharges',
                  '/textures/perfect-storm/orb-boost.webp',
                  () => {},
                  { size: 60, fontSize: 10, accent: '#7ac74f', hold: holdBoost() }
                )}
              {onBoat &&
                artOrb('JUMP', 'Jump out of the ship', '/textures/perfect-storm/orb-jump.webp', doJump, {
                  size: 64,
                  fontSize: 12,
                  accent: '#e05252',
                })}
              {(phase === 'capsized' || phase === 'sinking' || phase === 'swim') &&
                artOrb(
                  hud && hud.radioCalled ? 'HELI ✓' : `HELI ${hud ? hud.radioTimer : 15}s`,
                  'Radio the coast guard helicopter for help',
                  '/textures/perfect-storm/orb-heli.webp',
                  doRadio,
                  { size: 68, fontSize: 11, accent: '#e05252', disabled: !!(hud && hud.radioCalled) }
                )}
              {phase === 'capsized' &&
                artOrb('EJECT', 'Eject from the upturned hull into the water', '/textures/perfect-storm/orb-eject.webp', doEject, {
                  size: 64,
                  fontSize: 12,
                  accent: '#e8a35c',
                })}
              {phase === 'heli' &&
                artOrb(
                  hud && hud.canLand ? 'LAND NOW' : `LAND ${hud ? Math.ceil(hud.heliDistance) : 60}nm`,
                  hud && hud.canLand ? 'Land at the harbour pad' : `Land — ${hud ? hud.landHint : 'follow the compass to town'}`,
                  '/textures/perfect-storm/orb-land.webp',
                  doLand,
                  { size: 68, fontSize: 11, disabled: !(hud && hud.canLand) }
                )}
              {phase === 'harbour' &&
                artOrb('SAIL', 'Take the boat out into the storm', '/textures/perfect-storm/orb-sail.webp', doSailAgain, {
                  size: 76,
                  fontSize: 13,
                })}
              {phase === 'bar' &&
                textOrb('SAIL AGAIN', hud && hud.townTimer > 0 ? 'Wait inside the bar for the storm to pass' : 'Sail again', doSailAgain, {
                  size: 76,
                  fontSize: 11,
                  disabled: !!(hud && hud.townTimer > 0),
                })}
            </div>
          </div>
        )}

        {/* Universal controls core (Dec 21 2026): SLOW lives inside
            the REALM orb panel while on the boat / in the heli (the
            phases SLOW exists in). No core joystick: the floating-
            origin steer stick above stays — it is phase-gated
            vehicle steering, not a walk stick, so the fixed core
            stick is not an equivalent replacement. */}
        {(onBoat || phase === 'heli') && (
          <ControlsCore world="perfect-storm" accent={ACCENT}>
            <OrbButton
              fn="brake"
              ariaLabel={phase === 'heli' ? 'Power down — settle' : 'Throttle down'}
              accent={ACCENT}
              size={60}
              onClick={() => {
                inputRef.current.throttleDelta -= 0.2;
              }}
            >
              <OrbLabel>SLOW</OrbLabel>
            </OrbButton>
          </ControlsCore>
        )}
      </div>
    </main>
  );
}
