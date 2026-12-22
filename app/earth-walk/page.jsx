'use client';

// app/earth-walk/page.jsx — WALKING ON EARTH (Merlin, Nov 15, 2026).
//
// "Yes — let me jump around Earth too": tap the Earth in the hub
// (parent wires the hub tap after the Earth 1 rework lands) or tap
// the Earth hanging in the Moon's sky, and you land ON Earth on
// foot — the same walker as the Moon (lib/planet-walker.js) under
// Earth's own real gravity (9.81 m/s²). Same 3.0 m/s take-off, so
// the jump here is a small honest hop: apex 0.46 m, hang 0.61 s.
// Walk 6 m/s, eye 1.7 m. The Moon hangs in the sky ahead of you,
// 26° up — tap it to land back on the Moon.
//
// Signed-in only (same rule as /moon and Earth 2). The walker
// stands ON the Earth sphere (lib/earth-walk.js — pure, tested),
// so you can never fall through or drift off into space.
// "← Back to hub" rides the one vortex system home.
//
// NEW route, NEW files — the Earth 1 Mario Kart world (vehicles,
// orbs, missiles) is untouched: nothing here imports it.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Canvas } from '@react-three/fiber';
import { createClient } from '@supabase/supabase-js';
import EarthWalkScene from '@/components/EarthWalkScene';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import OrbButton from '@/components/world/OrbButton';
import { useVortexTravel } from '@/components/VortexTravel';
import { EARTH_WALK_PLANET, EARTH_WALK_DEFAULT_LANDING, earthWalkSpawnFeet } from '@/lib/earth-walk';
import { fetchDevicePrefs, LOCATION_ENABLED_KEY } from '@/lib/device-prefs';
import { getUserPosition } from '@/lib/geo';
import { isFxEnabled, setFxEnabled } from '@/lib/fx';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import {
  EARTHWALK_SOUND_PROFILES,
  EARTHWALK_SOUND_CREDIT,
  EARTHWALK_AMBIENT_ID,
  stepProfileId,
} from '@/lib/earthwalk/sounds';
// The Oblivion cycle (Merlin's canon, Nov 19 ~00:16): anyone
// walking Earth when the lever is pulled is evacuated to the hub
// to witness it. The watcher rides the same 60 s poll the hub
// uses (useOblivionState) — the puller travels from J2; Earth
// walkers ride this effect.
import { useOblivionState } from '@/lib/oblivion/useOblivionState';
import { setWitnessFlag } from '@/lib/oblivion/client';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function EarthWalkPage() {
  const router = useRouter();
  const { travel, overlay } = useVortexTravel();
  const [auth, setAuth] = useState('checking');
  const moveRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const hudRef = useRef({ height: 0, grounded: true });
  const [hud, setHud] = useState({ height: 0, grounded: true });

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setAuth(data?.session ? 'open' : 'locked');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Landing spot (Merlin, Nov 19, 2026): New York City by default;
  // the user's own position when location is on and a fix is
  // available. The scene mounts at the default immediately — entry
  // never waits on a fix — and re-seats if one arrives.
  const [landing, setLanding] = useState({ ...EARTH_WALK_DEFAULT_LANDING });
  const spawnFeet = useMemo(
    () => earthWalkSpawnFeet(landing.lat, landing.lon),
    [landing.lat, landing.lon]
  );

  useEffect(() => {
    if (auth !== 'open') return;
    let cancelled = false;
    (async () => {
      // The onboarding location toggle is the master switch: off
      // means New York City, and the browser is never even asked —
      // no permission prompt for someone who turned location off.
      const prefs = await fetchDevicePrefs(async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          return session?.access_token || null;
        } catch { return null; }
      });
      if (cancelled || !prefs[LOCATION_ENABLED_KEY]) return;
      // Session-memoized, never rejects: null on denial or when
      // the device has no fix — the New York City default stands.
      const pos = await getUserPosition();
      if (cancelled || !pos) return;
      setLanding({ lat: pos.lat, lon: pos.lon, label: 'Your location' });
    })();
    return () => {
      cancelled = true;
    };
  }, [auth]);

  // Live altitude readout (200 ms — cheap DOM text, no canvas re-render).
  useEffect(() => {
    if (auth !== 'open') return;
    const id = setInterval(() => {
      const cur = hudRef.current;
      setHud((prev) =>
        Math.abs(prev.height - cur.height) > 0.02 || prev.grounded !== cur.grounded
          ? { height: cur.height, grounded: cur.grounded }
          : prev
      );
    }, 200);
    return () => clearInterval(id);
  }, [auth]);

  // Sounds — real recordings through the shared sound engine
  // (site-wide sounds, Dec 4, 2026; Earth 1's sounds live here —
  // Earth 1 has no route of its own, and this IS the walkable
  // Earth). Own sounds play at the walker's feet: source and
  // listener are both the feet, so distance is zero and the sound
  // is full and centred. No sound before the first gesture: the
  // breeze bed starts on it.
  const soundRef = useRef(null);
  const soundLogRef = useRef([]);
  const stepCountRef = useRef(0);
  const [muted, setMuted] = useState(false);
  const sfx = (id, sourcePos) => {
    const sound = soundRef.current;
    if (!sound) return { played: false, reason: 'locked' };
    const from = sourcePos || null;
    const res = sound.playSound(id, null, from, from);
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: 0 });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  };
  const sfxUi = (id) => {
    const sound = soundRef.current;
    if (!sound) return { played: false, reason: 'locked' };
    const res = sound.playSound(id, null, null, null);
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: null });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  };
  const toggleMute = useCallback(() => {
    setFxEnabled(!isFxEnabled());
    const m = !isFxEnabled();
    if (soundRef.current) soundRef.current.setMuted(m);
    setMuted(m);
    if (!m) sfxUi('earthwalk-ui-tap');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const sound = createSoundEngine({ profiles: [...SEED_PROFILES, ...EARTHWALK_SOUND_PROFILES] });
    sound.setMuted(!isFxEnabled());
    soundRef.current = sound;
    setMuted(!isFxEnabled());
    if (typeof window !== 'undefined') window.__earthwalkSound = { engine: sound, log: soundLogRef.current };
    const unlock = () => { sound.unlock(); sound.startLoop(EARTHWALK_AMBIENT_ID); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      sound.stopLoop(EARTHWALK_AMBIENT_ID);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (typeof window !== 'undefined' && window.__earthwalkSound && window.__earthwalkSound.engine === sound) delete window.__earthwalkSound;
      soundRef.current = null;
    };
  }, []);

  // Footsteps + landing thud: the scene dispatches
  // 'earthwalk:step' / 'earthwalk:land' from its frame loop
  // (see components/EarthWalkScene.jsx).
  useEffect(() => {
    const onStep = (e) => { stepCountRef.current += 1; sfx(stepProfileId(stepCountRef.current), e.detail || null); };
    const onLand = (e) => { sfx('earthwalk-land', e.detail || null); };
    window.addEventListener('earthwalk:step', onStep);
    window.addEventListener('earthwalk:land', onLand);
    return () => {
      window.removeEventListener('earthwalk:step', onStep);
      window.removeEventListener('earthwalk:land', onLand);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goBack = useCallback(() => { sfxUi('earthwalk-ui-tap'); travel('/', 'Hub'); }, [travel]);

  // Oblivion evacuation: while this page is open, the cycle arms
  // and this walker is pulled to the hub to witness Earth blowing
  // up — the same witness the hub shows the puller. The flag is
  // set before the travel so the collapse plays on arrival.
  // Signed-in walkers only: a guest sees the locked screen, not
  // Earth — nothing to evacuate, and no witness flag for someone
  // who never stood on Earth. (The vortex overlay only mounts in
  // the signed-in return below, so travel() would strand a guest.)
  const oblivion = useOblivionState();
  const evacuatedRef = useRef(false);
  useEffect(() => {
    if (!oblivion.active || evacuatedRef.current) return;
    if (auth !== 'open') return;
    evacuatedRef.current = true;
    setWitnessFlag();
    travel('/', 'Hub');
  }, [oblivion.active, travel, auth]);

  // Tapping the Moon in the sky lands back on it on foot
  // (Merlin, Nov 15, 2026): the hop is a plain route change, no
  // hub detour.
  const goMoon = useCallback(() => { sfxUi('earthwalk-moon'); travel('/moon', 'Moon'); }, [travel]);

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
          <div style={{ fontSize: 44, marginBottom: 12 }}>🌍</div>
          <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Earth — on foot</h1>
          <p style={{ color: '#cfe8ff', margin: '0 0 20px' }}>Sign in to walk on Earth.</p>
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
    x: spawnFeet.x / 55,
    y: spawnFeet.y / 55,
    z: spawnFeet.z / 55,
  };
  const spawnCam = [
    spawnFeet.x + spawnUp.x * EARTH_WALK_PLANET.eyeHeight,
    spawnFeet.y + spawnUp.y * EARTH_WALK_PLANET.eyeHeight,
    spawnFeet.z + spawnUp.z * EARTH_WALK_PLANET.eyeHeight,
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
        <EarthWalkScene moveRef={moveRef} jumpRef={jumpRef} hudRef={hudRef} onMoonClick={goMoon} landing={landing} spawnFeet={spawnFeet} />
      </Canvas>

      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          padding: '14px 16px', pointerEvents: 'none',
        }}
      >
        <div style={{ color: '#fff' }}>
          <div style={{ fontSize: 20, fontWeight: 800 }}>🌍 THE EARTH</div>
          <div style={{ fontSize: 12, color: '#cfe8ff', marginTop: 4 }}>
            On foot · gravity {EARTH_WALK_PLANET.gravity.toFixed(2)} m/s² — the Moon&rsquo;s is a sixth of this
          </div>
          <div style={{ fontSize: 12, color: '#cfe8ff', marginTop: 4 }}>
            📍 Landed: {landing.label}
          </div>
          <div style={{ fontSize: 12, color: '#ffd700', marginTop: 4, fontWeight: 700 }}>
            HEIGHT {hud.height.toFixed(1)} m · {hud.grounded ? 'GROUNDED' : 'AIRBORNE'}
          </div>
        </div>
        {/* Back to hub + sound — plain circle orbs, never pills. The
            JUMP button below is already a plain circle. */}
        <div style={{ display: 'flex', gap: 10 }}>
          <OrbButton accent="#ffd700" onClick={toggleMute} ariaLabel={muted ? 'Unmute sound' : 'Mute sound'}
            style={{ pointerEvents: 'auto' }}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>{muted ? '🔇' : '🔊'}</span>
          </OrbButton>
          <OrbButton accent="#ffd700" onClick={goBack} ariaLabel="Back to hub"
            style={{ pointerEvents: 'auto' }}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
          </OrbButton>
        </div>
      </div>

      <div
        style={{
          position: 'absolute', left: '50%', bottom: 12, transform: 'translateX(-50%)',
          color: 'rgba(255,255,255,0.75)', fontSize: 12, textAlign: 'center', pointerEvents: 'none',
        }}
      >
        Drag to look · WASD / arrows / stick to walk · Space or JUMP to hop · Tap the Moon to land on it
        <div style={{ fontSize: 10, opacity: 0.6, marginTop: 2 }}>{EARTHWALK_SOUND_CREDIT}</div>
      </div>

      {/* The move stick, parked bottom-left in thumb reach, level
          with the JUMP button — the Moon's layout, copied. */}
      <div style={{ position: 'absolute', left: 18, bottom: 96 }}>
        <ControlsCore world="earth-walk" onMove={(x, y) => { moveRef.current = { x, y }; }} />
      </div>
      <button
        aria-label="Jump"
        onPointerDown={() => {
          jumpRef.current = true;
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
