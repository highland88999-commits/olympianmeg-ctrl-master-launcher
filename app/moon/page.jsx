'use client';

// app/moon/page.jsx — THE MOON (Merlin, Nov 13, 2026).
//
// Land on the Moon from the hub: click it or fly into it and the
// vortex carries you here. Walk it under real lunar gravity
// (1.62 m/s² — about a sixth of Earth's) and bounce: a jump here
// rises 2.78 m and hangs for 3.70 s, against 0.46 m / 0.61 s on
// Earth. Earth hangs in the sky ahead of you, 26° up.
//
// Signed-in only (same rule as /sun-base and Earth 2). The walker
// stands ON the Moon sphere (lib/moon.js — pure, tested), so you
// can never fall through or drift off into space. "← Back to hub"
// rides the one vortex system home.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Canvas } from '@react-three/fiber';
import { createClient } from '@supabase/supabase-js';
import MoonScene from '@/components/MoonScene';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import OrbButton from '@/components/world/OrbButton';
import { useVortexTravel } from '@/components/VortexTravel';
import { MOON_GRAVITY, MOON_SPAWN_FEET, MOON_EYE_HEIGHT } from '@/lib/moon';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import { isFxEnabled } from '@/lib/fx';
import {
  MOON_SOUND_PROFILES,
  MOON_AMBIENT_ID,
  MOON_SOUND_CREDIT,
  stepProfileId,
} from '@/lib/moon/sounds';

// Movement keys the walker holds (the stick writes moveRef; the
// keys are read by the rig — tracked here so footsteps know when
// the walker is moving on keyboard).
const MOON_MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function MoonPage() {
  const router = useRouter();
  const { travel, overlay } = useVortexTravel();
  const [auth, setAuth] = useState('checking');
  const moveRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const hudRef = useRef({ height: 0, grounded: true });
  const [hud, setHud] = useState({ height: 0, grounded: true });
  // SOUNDS (Merlin, Dec 4, 2026 — site-wide sounds round): the
  // shared engine with the Moon's profiles — suit-hum bed, dust
  // footsteps, landing thud, jump whoosh, UI taps. Unlock on the
  // first gesture (never autoplay); mute follows the launcher FX
  // setting. Log mirrors Enyo's.
  const soundRef = useRef(null);
  const [soundUnlocked, setSoundUnlocked] = useState(false);
  // Ref mirror of soundUnlocked: the hud interval below re-asserts
  // the suit-hum bed from this (see the backstop there) — a ref,
  // not state, so it cannot be lost to an effect-timing quirk.
  const unlockedRef = useRef(false);
  const soundLogRef = useRef([]);
  const prevGroundedRef = useRef(true);
  const stepTimerRef = useRef(0);
  const stepCountRef = useRef(0);
  const keysHeldRef = useRef(new Set());
  const getSound = () => {
    if (!soundRef.current) {
      soundRef.current = createSoundEngine({ profiles: [...SEED_PROFILES, ...MOON_SOUND_PROFILES] });
      soundRef.current.setMuted(!isFxEnabled());
      if (typeof window !== 'undefined') window.__moonSound = { log: soundLogRef.current, engine: soundRef.current };
    }
    return soundRef.current;
  };
  const sfx = (id, sourcePos = null, listenerPos = null) => {
    const res = getSound().playSound(id, null, sourcePos, listenerPos);
    soundLogRef.current = [...soundLogRef.current.slice(-49), { id, at: Date.now(), played: !!(res && res.played), reason: (res && res.reason) || null }];
    if (typeof window !== 'undefined') window.__moonSound = { log: soundLogRef.current, engine: soundRef.current };
    return res;
  };
  const sfxUi = (id) => sfx(id);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setAuth(data?.session ? 'open' : 'locked');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sounds: unlock on the first gesture; the suit-hum bed starts
  // then. The loop stops on unmount. The FX setting is re-read on
  // a storage event (toggled in the launcher, another tab).
  useEffect(() => {
    const unlock = () => {
      try {
        getSound().unlock();
        unlockedRef.current = true;
        setSoundUnlocked(true);
      } catch { /* audio unavailable */ }
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    const onStorage = (e) => {
      if (e.key === 'nexus_fx_enabled' && soundRef.current) {
        try { soundRef.current.setMuted(!isFxEnabled()); } catch { /* ignore */ }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('storage', onStorage);
      try {
        const s = soundRef.current;
        if (s) s.stopLoop(MOON_AMBIENT_ID);
      } catch { /* already stopped */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // The bed only starts inside the open world — never on the
    // locked gate screen (a gesture there unlocks audio but the
    // walker is not on the Moon yet).
    if (!soundUnlocked || auth !== 'open') {
      try { soundRef.current?.stopLoop(MOON_AMBIENT_ID); } catch { /* ignore */ }
      return undefined;
    }
    getSound().startLoop(MOON_AMBIENT_ID);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundUnlocked, auth]);

  // Movement keys held (for footsteps — see the hud interval).
  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (MOON_MOVE_KEYS.has(k)) keysHeldRef.current.add(k);
    };
    const up = (e) => { keysHeldRef.current.delete(e.key.toLowerCase()); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Live altitude readout (200 ms — cheap DOM text, no canvas re-render).
  useEffect(() => {
    if (auth !== 'open') return;
    const id = setInterval(() => {
      const cur = hudRef.current;
      // Suit-hum bed backstop (Dec 4, 2026): the [soundUnlocked,
      // auth] effect above is the primary starter, but the
      // headless probe showed it not firing after a gesture
      // while this interval kept running — so the interval
      // re-asserts the bed whenever the walker is unlocked in
      // the open world. startLoop is a no-op when the bed is
      // already running, and this interval only exists while
      // auth === 'open', so the bed can never start on the
      // locked gate screen.
      if (unlockedRef.current) {
        try { getSound().startLoop(MOON_AMBIENT_ID); } catch { /* audio unavailable */ }
      }
      // Landing (sounds round): a thud the moment the walker
      // touches back down after being airborne.
      if (prevGroundedRef.current === false && cur.grounded === true) sfxUi('moon-land');
      prevGroundedRef.current = cur.grounded;
      // Footsteps (sounds round): while grounded and moving (the
      // stick, or a held movement key), a step every stride —
      // lunar walking is slow and bouncy, ~0.6 s a step.
      const stick = Math.hypot(moveRef.current.x || 0, moveRef.current.y || 0) > 0.2;
      const moving = stick || keysHeldRef.current.size > 0;
      if (cur.grounded && moving) {
        stepTimerRef.current += 200;
        if (stepTimerRef.current >= 600) {
          stepTimerRef.current = 0;
          stepCountRef.current += 1;
          sfxUi(stepProfileId(stepCountRef.current));
        }
      } else {
        stepTimerRef.current = 0;
      }
      setHud((prev) =>
        Math.abs(prev.height - cur.height) > 0.02 || prev.grounded !== cur.grounded
          ? { height: cur.height, grounded: cur.grounded }
          : prev
      );
    }, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth]);

  const goBack = useCallback(() => { sfxUi('moon-ui-tap'); travel('/', 'Hub'); }, [travel]);

  // Clicking Earth in the sky lands on it on foot (Merlin, Nov 15,
  // 2026 — "you literally jump to the earth"): the hop is a plain
  // route change to the Earth walk, no hub detour, no menu.
  const goEarthWalk = useCallback(() => travel('/earth-walk', 'Earth'), [travel]);

  if (auth === 'checking') {
    return (
      <div style={{ minHeight: '100dvh', background: '#050507', color: '#fff', display: 'grid', placeItems: 'center' }}>
        <div>Checking sign-in…</div>
      </div>
    );
  }

  if (auth === 'locked') {
    return (
      <div style={{ minHeight: '100dvh', background: '#050507', color: '#fff', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>☾</div>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>The Moon</h1>
          <p style={{ color: '#cfe8ff', margin: '0 0 20px' }}>Sign in to land on the Moon.</p>
          <button
            onClick={() => router.push('/')}
            style={{ padding: '12px 22px', borderRadius: 999, border: '1px solid #ffd700', background: '#ffd700', color: '#111', fontWeight: 800, cursor: 'pointer' }}
          >
            ← Back to hub
          </button>
        </div>
      </div>
    );
  }

  // Spawn camera: feet + surface normal · eye height at the spawn site.
  const spawnUp = {
    x: MOON_SPAWN_FEET.x / 14,
    y: MOON_SPAWN_FEET.y / 14,
    z: MOON_SPAWN_FEET.z / 14,
  };
  const spawnCam = [
    MOON_SPAWN_FEET.x + spawnUp.x * MOON_EYE_HEIGHT,
    MOON_SPAWN_FEET.y + spawnUp.y * MOON_EYE_HEIGHT,
    MOON_SPAWN_FEET.z + spawnUp.z * MOON_EYE_HEIGHT,
  ];

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#050507', overflow: 'hidden' }}>
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ position: spawnCam, fov: 60, near: 0.1, far: 1000 }}
        // The drag-look stage takes the gesture: touch-action none
        // stops iOS pull-to-refresh hijacking a downward look-drag
        // (Merlin, Nov 16, 2026 — looking down reloaded the page).
        style={{ touchAction: 'none' }}
      >
        <MoonScene moveRef={moveRef} jumpRef={jumpRef} hudRef={hudRef} onEarthClick={goEarthWalk} />
      </Canvas>

      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          padding: '14px 16px', pointerEvents: 'none',
        }}
      >
        <div style={{ color: '#fff' }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>☾ THE MOON</div>
          <div style={{ fontSize: 12, color: '#cfe8ff', marginTop: 4 }}>
            Lunar landing · gravity {MOON_GRAVITY.toFixed(2)} m/s² — about a sixth of Earth&rsquo;s
          </div>
          <div style={{ fontSize: 12, color: '#ffd700', marginTop: 4, fontWeight: 700 }}>
            HEIGHT {hud.height.toFixed(1)} m · {hud.grounded ? 'GROUNDED' : 'AIRBORNE'}
          </div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginTop: 4 }}>
            {MOON_SOUND_CREDIT}
          </div>
        </div>
        {/* Back to hub — a plain circle orb, never a pill: the one
            control in the top bar. The JUMP button below is already
            a plain circle. */}
        <OrbButton accent="#ffd700" onClick={goBack} ariaLabel="Back to hub"
          style={{ pointerEvents: 'auto' }}>
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
      </div>

      <div
        style={{
          position: 'absolute', left: '50%', bottom: 12, transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.75)', fontSize: 12, textAlign: 'center', pointerEvents: 'none',
        }}
      >
        Drag to look · WASD / arrows / stick to walk · Space or JUMP to bounce · Tap Earth to land on it
      </div>

      {/* The move stick, parked bottom-left in thumb reach, level
          with the JUMP button — never again bare in flow: it sat
          below the full-height canvas, off-screen on every device
          (Merlin's phone showed no stick at all). It drives the
          same moveRef the WASD/arrows path uses. */}
      <div style={{ position: 'absolute', left: 18, bottom: 96 }}>
        <ControlsCore world="moon" onMove={(x, y) => { moveRef.current = { x, y }; }} />
      </div>
      <button
        aria-label="Jump"
        onPointerDown={() => {
          jumpRef.current = true;
          sfxUi('moon-jump');
        }}
        style={{
          position: 'absolute', right: 18, bottom: 96, width: 76, height: 76, borderRadius: '50%',
          border: '2px solid #ffd700', background: 'rgba(255,215,0,0.25)', color: '#ffd700',
          fontWeight: 800, fontSize: 15, cursor: 'pointer', touchAction: 'none',
        }}
      >
        JUMP
      </button>
      {overlay}
    </div>
  );
}
