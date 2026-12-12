// app/valhalla/page.jsx — VALHALLA: The great hall — feasting, warriors, and golden light.
//
// BASE SHELL (Merlin, Nov 12, 2026): the world only — bright terrain,
// The Bifröst, The Great Doors, The Great Hall, the three regions,
// the Ascent, and three portal arches to live realms. No game
// mechanics yet: no trials, no fights, no ferry — those come later.
// No sound engine in this page (that system plugs in separately).
//
// First-person walk. WebGL via @react-three/fiber + drei (the Erebus /
// Cerberus stack), SceneContextGuard on the canvas, vortex travel on
// the arches (the Styx pattern). Plain-English HUD, mobile-first:
// touch stick on the left, drag-to-look on the right, no desktop-only
// controls. Reduced motion respected.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { useVortexTravel } from '@/components/VortexTravel';
import { useRealmInfoFade } from '@/components/useRealmInfoFade';
import { RealmLifeLine } from '@/components/RealmLifeLine';
import OrbButton from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { isFxEnabled, setFxEnabled } from '@/lib/fx';
import { createSoundEngine } from '@/lib/sound/engine';
import { SEED_PROFILES } from '@/lib/sound/seed-profiles';
import {
  VALHALLA_SOUND_PROFILES,
  VALHALLA_AMBIENT_ID,
  VALHALLA_STEP_STRIDE,
  stepProfileId,
} from '@/lib/valhalla/sounds';
import { FloorDropFallOverlay, useFloorDrop } from '@/components/world/FloorDrop';
import { ValhallaScene } from './world3d';
import { PORTALS, SPAWN } from '@/lib/valhalla/world';

const STICK_RADIUS = 60;

export default function ValhallaPage() {
  const sceneGuard = useSceneContextGuard({ label: 'VALHALLA' });
  const { travel, overlay: vortexOverlay } = useVortexTravel();

  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw });

  // Spawn persistence + return-to-base (Merlin, Dec 11, 2026): return
  // where you left; the shared BASE orb glides back to SPAWN.
  useWorldPersistence({
    key: 'valhalla',
    route: '/valhalla',
    label: 'Valhalla',
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw || 0, pitch: 0 },
    getPose: () => ({ x: playerRef.current.x, y: playerRef.current.y || 0, z: playerRef.current.z, yaw: playerRef.current.yaw || 0, pitch: 0 }),
    setPose: (pose) => {
      playerRef.current.x = pose.x;
      playerRef.current.z = pose.z;
      playerRef.current.yaw = pose.yaw;
      if (Number.isFinite(pose.y)) playerRef.current.y = pose.y;
    },
  });
  const floorDrop = useFloorDrop({ origin: 'valhalla' });
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0 });
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0 });

  const [region, setRegion] = useState('The Ascent');
  const regionRef = useRef(region);
  const [touchUI, setTouchUI] = useState(false);
  const [reduced, setReduced] = useState(false);
  const { infoHidden, fadeInfo, restoreInfo, infoStyle } = useRealmInfoFade({ reduced });
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });

  // Sounds (Dec 4, 2026): real recordings through the shared engine.
  // Distance falloff + stereo pan come from the source/listener
  // positions on every call — near is loud, far is quiet, past the
  // profile's earshot the engine reports 'too-far' and plays nothing.
  const soundRef = useRef(null);
  const soundLogRef = useRef([]);
  const stepCountRef = useRef(0);
  const [muted, setMuted] = useState(false);
  const playerPos = () => ({ x: playerRef.current.x, y: 2.4, z: playerRef.current.z });
  const listenerPos = () => ({ x: playerRef.current.x, y: 2.4, z: playerRef.current.z, yaw: playerRef.current.yaw });
  function sfx(id, sourcePos) {
    const sound = soundRef.current;
    if (!sound) return { played: false, reason: 'no-engine' };
    const from = sourcePos || playerPos();
    const dist = Math.hypot(from.x - playerRef.current.x, (from.y || 0) - 2.4, from.z - playerRef.current.z);
    const res = sound.playSound(id, null, from, listenerPos());
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: Math.round(dist * 10) / 10 });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  }
  function sfxUi(id) {
    const sound = soundRef.current;
    if (!sound) return { played: false, reason: 'no-engine' };
    const res = sound.playSound(id, null, null, null);
    soundLogRef.current.push({ id, played: res.played, reason: res.reason, dist: null });
    if (soundLogRef.current.length > 50) soundLogRef.current.shift();
    return res;
  }
  const toggleMute = useCallback(() => {
    // One mute: the launcher-wide "Sound & vibration" setting; the
    // engine is kept in step so its recordings mute with everything.
    setFxEnabled(!isFxEnabled());
    const m = !isFxEnabled();
    soundRef.current?.setMuted(m);
    setMuted(m);
    if (!m) sfxUi('valhalla-ui-tap'); // unmuting taps back, so the user hears it worked
  }, []);

  useEffect(() => {
    regionRef.current = region;
  }, [region]);

  useEffect(() => {
    try {
      setTouchUI(navigator.maxTouchPoints > 0);
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch { /* desktop defaults stand */ }
  }, []);

  // Sound engine: created once on mount; the hearth bed starts on the
  // first gesture (never autoplay), stops when the page goes away.
  // Footsteps arrive from the scene (CameraRig dispatches one
  // 'valhalla-step' per stride); the page owns the sound choice.
  useEffect(() => {
    const sound = createSoundEngine({ profiles: [...SEED_PROFILES, ...VALHALLA_SOUND_PROFILES] });
    sound.setMuted(!isFxEnabled());
    soundRef.current = sound;
    try {
      window.__valhallaSound = { engine: sound, log: soundLogRef.current };
      setMuted(!isFxEnabled());
    } catch { /* probe hook is best-effort */ }
    const unlock = () => {
      sound.unlock();
      sound.startLoop(VALHALLA_AMBIENT_ID);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    const onStep = (e) => {
      const p = (e && e.detail) || {};
      sfx(stepProfileId(stepCountRef.current), {
        x: typeof p.x === 'number' ? p.x : playerRef.current.x,
        z: typeof p.z === 'number' ? p.z : playerRef.current.z,
      });
      stepCountRef.current += 1;
    };
    window.addEventListener('valhalla-step', onStep);
    return () => {
      sound.stopLoop(VALHALLA_AMBIENT_ID);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('valhalla-step', onStep);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Headless probe hook: window.__valhalla.player / .region / .teleport.
  // teleport() is test instrumentation only (the probe places the player
  // near an arch to prove vortex travel without a two-minute walk at
  // swiftshader frame rates); it changes nothing about the real game.
  useEffect(() => {
    try {
      window.__valhalla = {
        ready: true,
        portals: PORTALS,
        get player() { return { ...playerRef.current }; },
        get region() { return regionRef.current; },
        teleport(x, z) {
          playerRef.current.x = x;
          playerRef.current.z = z;
        },
      };
    } catch { /* probe hook is best-effort */ }
  }, []);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const strafe = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.fwd = fwd;
    inputRef.current.strafe = strafe;
    inputRef.current.run = k.has('shift');
  }, []);

  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
        e.preventDefault();
        keysRef.current.add(key);
        applyKeys();
      }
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

  const onPortal = useCallback((portal) => {
    sfxUi('valhalla-portal');
    travel(portal.route, portal.label);
  }, [travel]);
  // FLOOR DROP (WS-C, Nov 16): stepping onto the floor disc drops the
  // walker through the floor to the Land of the Dead. The Anti-Life
  // guard pattern; the drop itself carries the origin, so the floor
  // portal in the Land of the Dead returns the walker to this realm.
  const onFloorDrop = useCallback(() => {
    sfxUi('valhalla-portal');
    floorDrop.open();
  }, [floorDrop]);

  const onRegion = useCallback((name) => {
    setRegion(name);
    // Entering a region earns its sound: blades at the Training
    // Grounds, the feast at the Feasting Field. The Einherjar's
    // Rest stays quiet — quiet grass is the point of it.
    if (name === 'The Training Grounds') sfx('valhalla-sword-clash', playerPos());
    else if (name === 'The Feasting Field') sfx('valhalla-feast', playerPos());
  }, []);

  // --- mouse drag to look (desktop) ---------------------------------------
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse') return;
    dragRef.current = { active: true, lastX: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragRef.current.active || e.pointerType !== 'mouse') return;
    inputRef.current.lookDx += e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // --- touch stick (left) + drag-to-look (right) ---------------------------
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
    const t = e.changedTouches[0];
    if (!t || lookTouchRef.current.id !== null) return;
    lookTouchRef.current = { id: t.identifier, lastX: t.clientX };
  };
  const onLookMove = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      inputRef.current.lookDx += t.clientX - l.lastX;
      lookTouchRef.current.lastX = t.clientX;
    }
  };
  const onLookEnd = (e) => {
    const l = lookTouchRef.current;
    if (l.id === null) return;
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== l.id) continue;
      lookTouchRef.current = { id: null, lastX: 0 };
    }
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-black text-white" style={{ touchAction: 'none' }} onPointerDown={fadeInfo}>
      {/* 3D world */}
      <div
        className="absolute inset-0"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 60, near: 0.1, far: 900, position: [SPAWN.x, 2.4, SPAWN.z] }}
          onCreated={sceneGuard.onCreated}
          style={{ width: '100%', height: '100%' }}
        >
          <ValhallaScene
            playerRef={playerRef}
            inputRef={inputRef}
            onPortal={onPortal}
            onFloorDrop={onFloorDrop}
            onRegion={onRegion}
            reduced={reduced}
          />
        </Canvas>
      </div>

      {/* touch controls: left stick walks, right side drag looks */}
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

      {/* HUD — plain English, nothing overlaps anything else. The title
          sits below the Leave button (pt-16); the hint sits above the
          global radio bar (bottom-20); the stick sits above it too. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-16 text-center" style={infoStyle} aria-hidden={infoHidden}>
        <h1 className="text-2xl font-bold tracking-[0.3em] text-amber-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          VALHALLA
        </h1>
        <p className="mt-1 rounded-full bg-black/55 px-4 py-1 text-sm text-stone-100">
          The great hall — feasting, warriors, and golden light.
        </p>
        <p className="mt-1 text-sm font-semibold text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          You are in: {region}
        </p>
        <p className="mt-3 rounded-full bg-black/55 px-4 py-2 text-xs text-stone-200">
          {touchUI
            ? 'Left stick to walk · drag the right side to look around · walk through a glowing arch to travel'
            : 'WASD or arrows to walk · drag to look around · Shift to run · walk through a glowing arch to travel'}
        </p>
        <p className="mt-1 text-[11px] tracking-wider text-stone-400 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          Sound effects by vinish.dev, CC BY 4.0
        </p>
        <RealmLifeLine realmKey="valhalla" />
      </div>

      <div className="absolute left-4 top-4 z-30 flex gap-2">
        <OrbButton href="/" ariaLabel="Leave Valhalla" accent="#ffffff">
          <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
        </OrbButton>
        <OrbButton onClick={toggleMute} ariaLabel={muted ? 'Unmute sound' : 'Mute sound'} accent="#ffffff">
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>{muted ? '🔇' : '🔊'}</span>
        </OrbButton>
      </div>

      {/* Realm info restore — the faded HUD comes back with one tap. */}
      {infoHidden && (
        <OrbButton accent="#ffffff" ariaLabel="Show realm information"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => { sfxUi('valhalla-ui-tap'); restoreInfo(); }}
          style={{ position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 30 }}>
          <span aria-hidden="true" style={{ fontSize: 18, lineHeight: 1 }}>ⓘ</span>
        </OrbButton>
      )}

      <FloorDropFallOverlay phase={floorDrop.phase} depth={floorDrop.depth} />
      {vortexOverlay}
    </main>
  );
}
