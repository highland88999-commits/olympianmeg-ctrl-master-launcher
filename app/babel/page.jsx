'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import { OrbitControls } from '@react-three/drei';
import Tower from '@/components/babel/Tower';
import FloorSylva from '@/components/babel/FloorSylva';
import FloorDuat from '@/components/babel/FloorDuat';
import FloorAvalon from '@/components/babel/FloorAvalon';
import FloorHermes from '@/components/babel/FloorHermes';
import WalkMode from '@/components/babel/WalkMode';
import AquariumViewport from '@/components/babel/AquariumViewport';
import { useVortexTravel } from '@/components/VortexTravel';
import { FLOORS, getFloor } from '@/lib/babel/floors';
import { GOLD_FOUND_EVENT } from '@/components/babel/SylvaGold';
import { DuatArenaProvider, DuatHUD, DuatToasts } from '@/components/babel/DuatArena';
import { DuatFireControls } from '@/components/babel/DuatCombat';
import ElevatorPanel from '@/components/babel/ElevatorPanel';
import TowerGoldBar from '@/components/babel/TowerGoldBar';
import { GOLDBAR_FOUND_EVENT } from '@/lib/babel/monthlyGold';
import { toggleCameraMode, prefersReducedMotion, isTouchDevice, getWalkArea } from '@/lib/babel/walk';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { useRealmInfoFade } from '@/components/useRealmInfoFade';
import AphroIcon from '@/components/aphrodite/icons';
import { stickVector, stickShouldReset } from '@/lib/babel/duat-elements';
import { AphroVideoBg, aphroPanel } from '@/components/aphrodite/ambience';

const SCENES = {
  sylva: FloorSylva,
  duat: FloorDuat,
  avalon: FloorAvalon,
  hermes: FloorHermes,
};

// Orbit-camera defaults per view — walk mode restores these when it hands
// the camera back, so the orbit view is exactly as it was.
const ORBIT_CAM = {
  tower: { position: [30, 20, 36], target: [0, 20, 0] },
  scene: { position: [0, 9, 36], target: [0, 6, 0] },
};

// Touch joystick for walk mode. Writes normalized -1..1 into inputRef.joy.
function Joystick({ inputRef }) {
  const pid = useRef(null);
  const center = useRef({ x: 0, y: 0 });
  const knobRef = useRef(null);
  const baseRef = useRef(null);
  const R = 44;

  const setKnob = (dx, dy) => {
    if (knobRef.current) knobRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };

  const reset = () => { pid.current = null; inputRef.current.joy = { x: 0, y: 0 }; setKnob(0, 0); };
  // Freeze fix (Dec 20): iOS can swallow pointerup when a second finger
  // hits FIRE / a system gesture interrupts — the stick then stayed
  // pinned at the edge and the walker drove itself into the pyramid.
  // Every loss path resets: window up/cancel, lost capture, blur,
  // tab-hide, context menu, and any move reporting no buttons held.
  useEffect(() => {
    const onWin = (e) => { if (stickShouldReset(e.type, e.buttons) && (e.pointerId === undefined || e.pointerId === pid.current)) reset(); };
    const onVis = () => { if (document.hidden) reset(); };
    window.addEventListener('pointerup', onWin); window.addEventListener('pointercancel', onWin);
    window.addEventListener('blur', onWin); window.addEventListener('contextmenu', onWin);
    document.addEventListener('visibilitychange', onVis);
    return () => { window.removeEventListener('pointerup', onWin); window.removeEventListener('pointercancel', onWin);
      window.removeEventListener('blur', onWin); window.removeEventListener('contextmenu', onWin);
      document.removeEventListener('visibilitychange', onVis); reset(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const onDown = (e) => {
    if (pid.current !== null) return;
    pid.current = e.pointerId;
    const r = baseRef.current.getBoundingClientRect();
    center.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is a courtesy */ }
    const v = stickVector(e.clientX - center.current.x, e.clientY - center.current.y, R);
    inputRef.current.joy = { x: v.x, y: v.y }; setKnob(v.knobX, v.knobY);
    e.preventDefault();
  };
  const onMove = (e) => {
    if (e.pointerId !== pid.current) return;
    if (stickShouldReset('pointermove', e.buttons)) { reset(); return; }
    const v = stickVector(e.clientX - center.current.x, e.clientY - center.current.y, R);
    inputRef.current.joy = { x: v.x, y: v.y }; setKnob(v.knobX, v.knobY);
  };
  const onUp = (e) => { if (e.pointerId === pid.current) reset(); };

  return (
    <div
      data-ui
      ref={baseRef}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onContextMenu={(e) => { e.preventDefault(); reset(); }}
      className="absolute left-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] w-28 h-28 rounded-full border border-amber-500/40 bg-black/50 backdrop-blur-sm z-10"
      style={{ touchAction: 'none' }}
      aria-label="Walk joystick"
    >
      <div
        ref={knobRef}
        className="absolute left-1/2 top-1/2 -ml-7 -mt-7 w-14 h-14 rounded-full bg-amber-500/70 border border-amber-200/60"
      />
    </div>
  );
}

export default function BabelPage() {
  // Context-loss guard (fleet rollout 2026-10-15): freeze on loss, heal on
  // restore, recoverable FEED LOST fallback if the context stays gone.
  const sceneGuard = useSceneContextGuard({ label: 'BABEL' });
  // Route floors (the Vault) ride the vortex like every other entry
  // point (Merlin, 2026-10-29).
  const { travel, overlay: vortexOverlay } = useVortexTravel();
  const [view, setView] = useState('tower'); // 'tower' or a scene floor id
  const [mode, setMode] = useState('orbit'); // 'orbit' | 'walk' — orbit is the untouched default
  const [showAquarium, setShowAquarium] = useState(false);
  const [fading, setFading] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [touch, setTouch] = useState(false);
  // Sylva (endless forest) extras: carried lantern on/off + gold-find toasts.
  const [lantern, setLantern] = useState(true);
  const rootRef = useRef(null);
  // 7-second info rule: header + hint fade after load, INFO orb
  // brings them back (and re-arms the fade).
  const { infoHidden, fadeInfo, restoreInfo, infoStyle } =
    useRealmInfoFade({ reduced, autoFadeMs: 7000 });
  // Pose restored by persistence for one view; walk mode starts
  // there instead of at the view spawn. Cleared on elevator rides.
  const restoredRef = useRef(null);
  const [goldToast, setGoldToast] = useState(null);
  const goldToastTimer = useRef(null);

  // Shared walker state: the page shell writes input, WalkMode consumes it.
  const inputRef = useRef({
    pos: { x: 0, z: 34 },
    yaw: 0,
    pitch: 0,
    keys: { fwd: false, back: false, left: false, right: false },
    joy: { x: 0, y: 0 },
    look: { dx: 0, dy: 0 },
  });

  // Persistence + BASE (Dec 12, 2026 treatment — Babel was the
  // multi-mode skip in the persistence sweep; the seam is per-mode
  // adapter keys: 'babel' here for the tower + floors, 'babel-gta'
  // for the district). The saved pose carries its view in `extra`;
  // returning lands on that floor in orbit (the untouched default),
  // and entering walk mode starts where you left off. BASE returns
  // the walker to the current view's spawn, walk mode only — no
  // dead control in orbit. Account copy rides
  // preferences.world_state — no new SQL.
  useWorldPersistence({
    key: 'babel',
    route: '/babel',
    label: 'Babel',
    base: () => {
      const area = getWalkArea(view);
      const s = area ? area.spawn : { x: 0, z: 34, yaw: 0 };
      return { x: s.x, y: 0, z: s.z, yaw: s.yaw, pitch: 0 };
    },
    getPose: () => ({
      x: inputRef.current.pos.x,
      y: 0,
      z: inputRef.current.pos.z,
      yaw: inputRef.current.yaw,
      pitch: inputRef.current.pitch,
    }),
    getExtra: () => ({ view, mode }),
    canReturn: () => mode === 'walk',
    setPose: (pose, meta) => {
      const inp = inputRef.current;
      inp.pos = { x: pose.x, z: pose.z };
      inp.yaw = pose.yaw || 0;
      inp.pitch = pose.pitch || 0;
      if (meta && meta.source === 'restore') {
        // A ?floor= deep link wins over the saved floor.
        let deepLinked = false;
        try {
          deepLinked = !!new URLSearchParams(window.location.search).get('floor');
        } catch { /* malformed URL — restore normally */ }
        const savedView = meta.entry && meta.entry.extra && meta.entry.extra.view;
        const targetView = !deepLinked && (savedView === 'tower' || SCENES[savedView])
          ? savedView
          : view;
        restoredRef.current = { view: targetView, x: pose.x, z: pose.z, yaw: inp.yaw, pitch: inp.pitch };
        if (targetView !== view) setView(targetView);
      } else {
        restoredRef.current = { view, x: pose.x, z: pose.z, yaw: inp.yaw, pitch: inp.pitch };
      }
    },
  });

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else if (rootRef.current) void rootRef.current.requestFullscreen();
    } catch { /* fullscreen is a courtesy */ }
  };

  // Headless probe hook (test instrumentation only, GTA pattern).
  const viewRef = useRef(view);
  viewRef.current = view;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  useEffect(() => {
    try {
      window.__babelWorld = {
        key: 'babel', ready: true,
        getView: () => viewRef.current,
        getMode: () => modeRef.current,
        getPose: () => ({
          x: inputRef.current.pos.x, z: inputRef.current.pos.z,
          yaw: inputRef.current.yaw, pitch: inputRef.current.pitch,
        }),
        setPose: (p) => {
          inputRef.current.pos = { x: p.x, z: p.z };
          inputRef.current.yaw = p.yaw || 0;
          inputRef.current.pitch = p.pitch || 0;
        },
      };
    } catch { /* probe hook is best-effort */ }
  }, []);

  useEffect(() => {
    setReduced(prefersReducedMotion());
    setTouch(isTouchDevice());
  }, []);

  // Lantern preference persists across visits; default on.
  useEffect(() => {
    try {
      if (window.localStorage.getItem('babel-sylva-lantern') === 'off') setLantern(false);
    } catch {
      // private mode — lantern just defaults on
    }
  }, []);

  const toggleLantern = () => {
    setLantern((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('babel-sylva-lantern', next ? 'on' : 'off');
      } catch {
        // private mode — session-only toggle
      }
      return next;
    });
  };

  // L key toggles the lantern while walking the endless forest.
  useEffect(() => {
    if (mode !== 'walk' || view !== 'sylva') return;
    const onKey = (e) => {
      if (e.code === 'KeyL' && !e.repeat) toggleLantern();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, view]);

  // Gold-find toasts dispatched by the forest scene.
  useEffect(() => {
    const onFound = (e) => {
      const d = e.detail || {};
      setGoldToast(`✦ You found a gold piece (${d.found || 1}/${d.total || 2})`);
      if (goldToastTimer.current) clearTimeout(goldToastTimer.current);
      goldToastTimer.current = setTimeout(() => setGoldToast(null), 3500);
    };
    window.addEventListener(GOLD_FOUND_EVENT, onFound);
    return () => {
      window.removeEventListener(GOLD_FOUND_EVENT, onFound);
      if (goldToastTimer.current) clearTimeout(goldToastTimer.current);
    };
  }, []);

  // Monthly gold-bar toast (tower plaza).
  useEffect(() => {
    const onBar = () => {
      setGoldToast('✦ You found the monthly gold bar!');
      if (goldToastTimer.current) clearTimeout(goldToastTimer.current);
      goldToastTimer.current = setTimeout(() => setGoldToast(null), 3500);
    };
    window.addEventListener(GOLDBAR_FOUND_EVENT, onBar);
    return () => window.removeEventListener(GOLDBAR_FOUND_EVENT, onBar);
  }, []);

  // Deep link from the satellite menu: /babel?floor=<id> opens that floor's
  // programming directly. Scene floors set the view; the aquarium floor opens
  // the viewport. ('route' floors link straight to their route instead.)
  useEffect(() => {
    try {
      const fid = new URLSearchParams(window.location.search).get('floor');
      if (!fid) return;
      const floor = getFloor(fid);
      if (!floor) return;
      if (floor.kind === 'aquarium') setShowAquarium(true);
      else if (floor.kind === 'scene') setView(floor.id);
    } catch {
      // Malformed URL — stay on the tower view.
    }
  }, []);

  // WASD / arrow-key movement while in walk mode.
  useEffect(() => {
    if (mode !== 'walk') return;
    const map = {
      KeyW: 'fwd', ArrowUp: 'fwd',
      KeyS: 'back', ArrowDown: 'back',
      KeyA: 'left', ArrowLeft: 'left',
      KeyD: 'right', ArrowRight: 'right',
    };
    const onDown = (e) => {
      const k = map[e.code];
      if (!k) return;
      inputRef.current.keys[k] = true;
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const onUp = (e) => {
      const k = map[e.code];
      if (!k) return;
      inputRef.current.keys[k] = false;
    };
    const onBlur = () => {
      inputRef.current.keys = { fwd: false, back: false, left: false, right: false };
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      onBlur();
    };
  }, [mode]);

  // Drag-to-look (mouse or touch) while in walk mode. UI elements opt out
  // with data-ui so buttons and the joystick never rotate the camera.
  const dragId = useRef(null);
  const dragLast = useRef({ x: 0, y: 0 });
  const onPointerDown = (e) => {
    if (mode !== 'walk') return;
    if (e.target.closest('[data-ui]')) return;
    if (dragId.current !== null) return;
    dragId.current = e.pointerId;
    dragLast.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    if (e.pointerId !== dragId.current) return;
    if (stickShouldReset('pointermove', e.buttons)) { dragId.current = null; return; }
    inputRef.current.look.dx += e.clientX - dragLast.current.x;
    inputRef.current.look.dy += e.clientY - dragLast.current.y;
    dragLast.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (e.pointerId === dragId.current) dragId.current = null;
  };

  const rideElevator = (floorId) => {
    const floor = getFloor(floorId);
    if (!floor) return;
    if (floor.kind === 'route') {
      travel(floor.route, floor.name);
      return;
    }
    if (floor.kind === 'aquarium') {
      setShowAquarium(true);
      return;
    }
    // Scene floors: fade out, swap the universe, fade back in.
    // Walk mode resets — orbit stays the default view of every floor.
    // A fresh floor starts at its spawn, not the restored pose.
    restoredRef.current = null;
    const swap = () => {
      setMode('orbit');
      setView(floorId);
      setTimeout(() => setFading(false), 120);
    };
    if (reduced) {
      swap();
    } else {
      setFading(true);
      setTimeout(swap, 380);
    }
  };

  const goToTower = () => {
    restoredRef.current = null;
    const swap = () => {
      setMode('orbit');
      setView('tower');
      setTimeout(() => setFading(false), 120);
    };
    if (reduced) {
      swap();
    } else {
      setFading(true);
      setTimeout(swap, 380);
    }
  };

  const toggleMode = () => {
    if (mode === 'walk') {
      const inp = inputRef.current;
      restoredRef.current = { view, x: inp.pos.x, z: inp.pos.z, yaw: inp.yaw, pitch: inp.pitch };
    }
    const next = toggleCameraMode(mode);
    if (reduced) {
      // Instant, non-animated transition under reduced motion.
      setMode(next);
      return;
    }
    setFading(true);
    setTimeout(() => {
      setMode(next);
      setTimeout(() => setFading(false), 120);
    }, 280);
  };

  const Scene = SCENES[view];
  const activeFloor = view === 'tower' ? null : getFloor(view);
  const orbitCam = view === 'tower' ? ORBIT_CAM.tower : ORBIT_CAM.scene;

  const walkHint = touch
    ? 'Left stick walks — drag to look around'
    : 'WASD or arrow keys to walk — drag to look around';

  return (
    <div
      ref={rootRef}
      className="relative w-full h-full bg-black text-white select-none"
      style={mode === 'walk' ? { touchAction: 'none' } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* APHRODITE ambient tower art: behind the WebGL canvas, visible while
          the scene mounts and through the transition veil. */}
      <AphroVideoBg
        video="/images/aphrodite/babel-loop.mp4"
        still="/images/aphrodite/babel-still.jpg"
        storageKey="babel-bg"
        opacity={0.55}
        toggleStyle={{ right: 16, left: 'auto', top: 152, bottom: 'auto' }}
      />
      {/* Single DuatArenaProvider for the whole page: the in-Canvas arena
          stage (FloorDuat) and the DOM overlays below share one gameRef.
          DOM overlays must live OUTSIDE <Canvas> — R3F throws
          "not part of the THREE namespace" on divs inside it. */}
      <DuatArenaProvider inputRef={inputRef}>
      <Canvas
        onCreated={sceneGuard.onCreated}
        shadows
        dpr={[1, 2]}
        camera={view === 'tower' ? { position: [30, 20, 36], fov: 50 } : { position: [0, 9, 36], fov: 55 }}
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          {view === 'tower' ? (
            <>
              <Tower onSelectFloor={rideElevator} />
              <TowerGoldBar inputRef={inputRef} walkMode={mode === 'walk'} />
              {mode === 'walk' ? (
                <WalkMode view={view} inputRef={inputRef} orbitCamera={orbitCam}
                  spawnOverride={restoredRef.current && restoredRef.current.view === view ? restoredRef.current : null} />
              ) : (
                <OrbitControls
                  target={[0, 20, 0]}
                  autoRotate
                  autoRotateSpeed={0.5}
                  minDistance={18}
                  maxDistance={90}
                  maxPolarAngle={Math.PI / 2.05}
                  enablePan={false}
                />
              )}
            </>
          ) : (
            Scene && (
              <>
                <Scene inputRef={inputRef} walkMode={mode === 'walk'} lanternOn={lantern} />
                {mode === 'walk' ? (
                  <WalkMode view={view} inputRef={inputRef} orbitCamera={orbitCam}
                    spawnOverride={restoredRef.current && restoredRef.current.view === view ? restoredRef.current : null} />
                ) : (
                  // NOTE (crash fix 2026-10-01): React reuses this OrbitControls
                  // fiber across the tower<->scene swap (same Fragment position),
                  // so R3F updates the drei <primitive> in place. R3F restores a
                  // REMOVED prop by calling `new OrbitControls()` with no camera,
                  // which throws on `this.object.position`. Keep the prop SHAPE
                  // identical to the tower branch — never let a prop disappear.
                  <OrbitControls
                    target={[0, 6, 0]}
                    autoRotate={false}
                    autoRotateSpeed={0.5}
                    minDistance={10}
                    maxDistance={80}
                    maxPolarAngle={Math.PI / 2.05}
                    enablePan={false}
                  />
                )}
              </>
            )
          )}
        </Suspense>
      </Canvas>

      {/* duat arena DOM overlays — walk mode only; the in-Canvas director
          gates the match on walkMode, and orbit stays chrome-free */}
      {view === 'duat' && mode === 'walk' && (
        <>
          <DuatHUD />
          <DuatToasts />
          <DuatFireControls walkMode={mode === 'walk'} />
        </>
      )}

      {/* fade veil for elevator rides and camera-mode switches — styled
          transition state with tower art instead of a black flash */}
      <div
        className={`absolute inset-0 pointer-events-none ${reduced ? '' : 'transition-opacity duration-300'} ${fading ? 'opacity-100' : 'opacity-0'}`}
      >
        <img src="/images/aphrodite/babel-still.jpg" alt="" aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-rose-200/90 text-sm font-bold tracking-[0.4em] uppercase drop-shadow-[0_0_16px_rgba(244,114,182,0.5)]">
            ✦ Travelling ✦
          </p>
        </div>
      </div>

      {/* header */}
      <div className="absolute top-0 left-0 right-0 p-4 pr-24 sm:p-6 pointer-events-none"
        style={infoStyle} aria-hidden={infoHidden}>
        <h1 className="text-xl sm:text-3xl font-black tracking-[0.25em] text-amber-200 uppercase drop-shadow-[0_0_18px_rgba(212,162,78,0.45)]">
          Pocket Universes
        </h1>
        <p className="text-zinc-400 text-xs sm:text-sm mt-1">
          {activeFloor ? `${activeFloor.name} — ${activeFloor.subtitle}` : 'Tower of pocket universes'}
        </p>
        {activeFloor && (
          <p className="text-zinc-500 text-xs mt-1 max-w-md italic">{activeFloor.mythos}</p>
        )}
      </div>

      {/* Treatment orbs (Dec 12, 2026): plain circles only,
          fullscreen top-right, INFO under it, ambience pill below
          that; DISTRICT + TOWER down the left under the header.
          Nothing overlaps: BASE rides left-middle from the shell,
          the joystick/elevator orb bottom-left, WALK/LAMP orbs down the right under the ambience pill
          (bottom-right belongs to the moving Concourse orb). */}
      <OrbButton
        data-ui
        fn="fullscreen"
        accent="#d4a24e"
        ariaLabel="Fullscreen"
        onClick={toggleFullscreen}
        style={{ position: 'absolute', top: 16, right: 16, zIndex: 30 }}
      >
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      <OrbButton
        data-ui
        fn="info"
        accent="#d4a24e"
        ariaLabel={infoHidden ? 'Show world info' : 'Hide world info'}
        onClick={infoHidden ? restoreInfo : fadeInfo}
        style={{ position: 'absolute', top: 84, right: 16, zIndex: 30 }}
      >
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      <OrbButton
        data-ui
        fn="portal"
        size={64}
        accent="#d4a24e"
        ariaLabel="The District — street level of the tower"
        onClick={() => travel('/babel/district', 'The District')}
        style={{ position: 'absolute', top: 124, left: 16, zIndex: 30 }}
      >
        <OrbLabel>DISTRICT</OrbLabel>
      </OrbButton>

      {/* back to tower */}
      {view !== 'tower' && (
        <OrbButton
          data-ui
          accent="#d4a24e"
          ariaLabel="Back to the tower"
          onClick={goToTower}
          style={{ position: 'absolute', top: 200, left: 16, zIndex: 30 }}
        >
          <AphroIcon name="tower" size={18} />
          <OrbLabel>TOWER</OrbLabel>
        </OrbButton>
      )}

      {/* camera-mode toggle: orbit is the untouched default; walk is opt-in */}
      <OrbButton
        data-ui
        fn={mode === 'walk' ? 'orbit' : 'walk'}
        accent="#d4a24e"
        ariaLabel={mode === 'walk' ? 'Orbit view' : 'Walk mode'}
        onClick={toggleMode}
        style={{
          position: 'absolute',
          top: 208, right: 16, zIndex: 30,
        }}
      >
        <OrbLabel>{mode === 'walk' ? 'ORBIT' : 'WALK'}</OrbLabel>
      </OrbButton>

      {/* lantern toggle — endless forest walk mode only */}
      {view === 'sylva' && mode === 'walk' && (
        <OrbButton
          data-ui
          accent="#d4a24e"
          active={lantern}
          ariaLabel={lantern ? 'Turn lantern off' : 'Turn lantern on'}
          onClick={toggleLantern}
          style={{
            position: 'absolute',
            top: 276, right: 16, zIndex: 30,
          }}
        >
          <AphroIcon name="flame" size={18} />
          <OrbLabel>LAMP</OrbLabel>
        </OrbButton>
      )}

      {/* touch joystick (walk mode, touch devices) */}
      {mode === 'walk' && touch && <Joystick inputRef={inputRef} />}

      {/* elevator panel — collapsible; orbit view only so walk mode stays clean */}
      {view === 'tower' && mode === 'orbit' && (
        <ElevatorPanel floors={FLOORS} onSelect={rideElevator} reduced={reduced} />
      )}

      {/* floor hint — lifted above the fixed radio bar; stays tucked behind the
          elevator panel when the panel is showing (its original position) */}
      <div className={`absolute ${view === 'tower' && mode === 'orbit' ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]' : 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]'} left-0 right-0 text-center pointer-events-none`}
        style={infoStyle} aria-hidden={infoHidden}>
        <p className="text-zinc-500 text-[11px] tracking-widest uppercase">
          {mode === 'walk'
            ? walkHint
            : view === 'tower'
              ? 'Orbit view — WALK orb explores on foot · DISTRICT orb drops to street level'
              : 'Drag to look around'}
        </p>
      </div>

      {/* gold-find toast */}
      {goldToast && (
        <div className="absolute bottom-[calc(11.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <p className="px-5 py-2.5 rounded-full border border-amber-300/50 bg-black/70 text-amber-200 text-sm font-bold tracking-widest whitespace-nowrap shadow-[0_0_24px_rgba(212,162,78,0.35)]">
            {goldToast}
          </p>
        </div>
      )}

      {showAquarium && <AquariumViewport onClose={() => setShowAquarium(false)} />}
      {vortexOverlay}
      </DuatArenaProvider>
    </div>
  );
}
