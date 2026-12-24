// app/duat/page.jsx — DUAT: The Egyptian underworld — the dead are
// judged, and Ra sails on through the night.
//
// SKYSCRAPER CONTROLS TEMPLATE (Merlin, Dec 22 2026: "I need my
// controls from skyscraper in duat"): the shared ControlsCore owns
// the joystick, CHARACTER orb (same travelling roster — who you
// leave Skyscraper as is who you walk Duat as), INFO orb, GRAPPLE
// orb, 1ST/3RD view orb and JUMP bottom-right. The old bespoke
// title/HUD/leave/info-restore layer is deleted: realm writing
// lives inside the INFO overlay (7-second fade law), stats ride
// the universal top-centre panel, and nothing loose overlaps the
// orb columns. Camera look is user-owned and persistent
// (lib/world/camera-law.js); movement is camera-relative with
// TURN & RUN default / BACKPEDAL by the user's saved choice.

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { useVortexTravel } from '@/components/VortexTravel';
import { RealmLifeLine } from '@/components/RealmLifeLine';
import ControlsCore from '@/components/world/ControlsCore';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { FloorDropFallOverlay, useFloorDrop } from '@/components/world/FloorDrop';
import { DuatScene } from './world3d';
import { HAMUNAPTRA_PORTALS, PORTALS, PYRAMID, SPAWN } from '@/lib/duat/world';
import { ANTI_LIFE_PORTAL_NAME, ANTI_LIFE_ROUTE } from '@/lib/afterlife/anti-life-portal';
import { toggleViewMode } from '@/lib/world/camera-law';
import { BACK_MODE_STORAGE_KEY, normalizeBackMode } from '@/lib/skyscraper/movement';

const ACCENT = '#d4af37';

export default function DuatPage() {
  const sceneGuard = useSceneContextGuard({ label: 'DUAT' });
  const { travel, overlay: vortexOverlay } = useVortexTravel();

  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z, y: 0, yaw: SPAWN.yaw, heading: SPAWN.yaw, poseVersion: 0 });
  const inputRef = useRef({
    x: 0, y: 0, run: false, jumpQueued: false,
    lookDx: 0, lookDy: 0, backMode: 'turn-run',
  });
  const keysRef = useRef(new Set());
  const lookRef = useRef({ id: null, x: 0, y: 0 });

  const [region, setRegion] = useState('The Descent');
  const regionRef = useRef(region);
  const [reduced, setReduced] = useState(false);
  const [viewMode, setViewMode] = useState('third');
  const viewRef = useRef(viewMode);
  const [backMode, setBackMode] = useState('turn-run');
  const [pickedId, setPickedId] = useState(null);

  useEffect(() => { regionRef.current = region; }, [region]);
  useEffect(() => { viewRef.current = viewMode; }, [viewMode]);
  useEffect(() => { inputRef.current.backMode = backMode; }, [backMode]);

  // Spawn persistence + return-to-base: return where you left; the
  // shared BASE orb glides back to SPAWN. poseVersion tells the
  // camera rig to re-seed its user-owned look to the restored pose
  // instead of swinging back to a stale yaw (the slingshot).
  useWorldPersistence({
    key: 'duat',
    route: '/duat',
    label: 'Duat',
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: SPAWN.yaw || 0, pitch: 0 },
    getPose: () => ({ x: playerRef.current.x, y: 0, z: playerRef.current.z, yaw: playerRef.current.yaw || 0, pitch: 0 }),
    setPose: (pose) => {
      playerRef.current.x = pose.x;
      playerRef.current.z = pose.z;
      playerRef.current.yaw = pose.yaw;
      playerRef.current.heading = pose.yaw;
      playerRef.current.poseVersion += 1;
    },
  });
  const floorDrop = useFloorDrop({ origin: 'duat' });

  useEffect(() => {
    try {
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      setBackMode(normalizeBackMode(window.localStorage.getItem(BACK_MODE_STORAGE_KEY)));
    } catch { /* defaults stand */ }
  }, []);

  const chooseBackMode = useCallback((mode) => {
    const next = normalizeBackMode(mode);
    setBackMode(next);
    try { window.localStorage.setItem(BACK_MODE_STORAGE_KEY, next); } catch { /* device copy optional */ }
  }, []);

  // Headless probe hook: window.__duat.player / .region / .viewMode
  // / .teleport. Test instrumentation only.
  useEffect(() => {
    try {
      window.__duat = {
        ready: true,
        portals: [...PORTALS, ...HAMUNAPTRA_PORTALS],
        pyramid: PYRAMID,
        get player() { return { ...playerRef.current }; },
        get region() { return regionRef.current; },
        get viewMode() { return viewRef.current; },
        teleport(x, z) {
          playerRef.current.x = x;
          playerRef.current.z = z;
        },
      };
    } catch { /* probe hook is best-effort */ }
  }, []);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.run = k.has('shift');
  }, []);

  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (key === ' ' || key === 'spacebar') {
        e.preventDefault();
        if (!e.repeat) inputRef.current.jumpQueued = true;
        return;
      }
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
    travel(portal.route, portal.label);
  }, [travel]);
  const onAntiLife = useCallback(() => {
    travel(ANTI_LIFE_ROUTE, ANTI_LIFE_PORTAL_NAME);
  }, [travel]);
  const onFloorDrop = useCallback(() => {
    floorDrop.open();
  }, [floorDrop]);
  const onRegion = useCallback((name) => {
    setRegion(name);
  }, []);

  // User-owned look drag: owns exactly its pointerId, so the
  // joystick finger and orb taps never cancel it (multitouch law).
  // Orb/button taps never start a look drag.
  const onPointerDown = (e) => {
    if (lookRef.current.id !== null) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
    lookRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    const look = lookRef.current;
    if (look.id === null || e.pointerId !== look.id) return;
    inputRef.current.lookDx += e.clientX - look.x;
    inputRef.current.lookDy += e.clientY - look.y;
    lookRef.current = { id: look.id, x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (lookRef.current.id === e.pointerId) lookRef.current = { id: null, x: 0, y: 0 };
  };

  const info = (
    <>
      <p style={{ margin: '6px 0' }}>
        The Egyptian underworld — the dead are judged, and Ra sails on
        through the night. You are in: <strong>{region}</strong>.
      </p>
      <p style={{ margin: '6px 0' }}>
        Joystick walks true to your view; swipe anywhere to look — the
        camera stays where you put it. JUMP sits bottom-right; 1ST/3RD
        swaps eye and shoulder view; CHARACTER picks who you walk as.
        Walk through a glowing arch to travel; the pyramid portals lead
        to Hamunaptra; step onto the dark Anti-Life disc to fall through.
      </p>
      <p style={{ margin: '6px 0' }}>Stick down:</p>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <OrbButton accent={ACCENT} size={64} active={backMode === 'turn-run'}
          ariaLabel="Walking backwards: turn and run" onClick={() => chooseBackMode('turn-run')}>
          <OrbLabel>TURN &amp; RUN</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} size={64} active={backMode === 'backpedal'}
          ariaLabel="Walking backwards: backpedal facing forward" onClick={() => chooseBackMode('backpedal')}>
          <OrbLabel>BACKPEDAL</OrbLabel>
        </OrbButton>
      </div>
      <RealmLifeLine realmKey="duat" />
    </>
  );

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-black text-white"
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="absolute inset-0">
        <Canvas
          dpr={[1, 2]}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          camera={{ fov: 60, near: 0.1, far: 900, position: [SPAWN.x, 2.65, SPAWN.z + 4.2] }}
          onCreated={sceneGuard.onCreated}
          style={{ width: '100%', height: '100%' }}
        >
          <DuatScene
            playerRef={playerRef}
            inputRef={inputRef}
            viewMode={viewMode}
            onPortal={onPortal}
            onAntiLife={onAntiLife}
            onFloorDrop={onFloorDrop}
            onRegion={onRegion}
            reduced={reduced}
          />
                <CharacterDroneSwarm anchorRef={playerRef} />
      </Canvas>
      </div>

      {/* Skyscraper template controls: joystick bottom-left, JUMP
          bottom-right, CHARACTER left column, INFO + GRAPPLE +
          1ST/3RD right side, stats top-centre (universal panel).
          pickedId is tracked for the record; the scene traveller
          swaps the model live off the same pick event. */}
      <ControlsCore
        world="duat"
        accent={ACCENT}
        onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }}
        onJump={() => { inputRef.current.jumpQueued = true; }}
        viewMode={viewMode}
        onToggleView={() => setViewMode((v) => toggleViewMode(v))}
        onCharacterPick={setPickedId}
        infoTitle="DUAT"
        info={info}
        columnBottom={24}
      />
      <span hidden data-picked-character={pickedId || ''} />

      <FloorDropFallOverlay phase={floorDrop.phase} depth={floorDrop.depth} />
      {vortexOverlay}
    </main>
  );
}
