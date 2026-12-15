// app/apollo-realm/page.jsx — APOLLO god-planet realm (Merlin, Dec 10, 2026).
//
// Round 1 test realm (green-lit Dec 10 ~10:42): click the Apollo planet
// in the hub (or "Enter the Apollo realm" in its menu tab) and you arrive
// here — a sunlit music-and-art plaza — where the 15 Apollo programs
// stand as walk-through portal doorways. Walk through one and you are
// in that program. The exit orb takes you back to the hub.
//
// CONTROLS (Merlin's words: "the walking controls and camera controls
// as they exist in bladerunner right now") — reused, not reinvented:
//   · left touch stick to move (STICK_RADIUS 60, same as Blade Runner)
//   · drag anywhere on the world to look — the look STAYS where left
//     (lookPitchStep, hub ±84°, yaw -= lookDx * 0.0035 — the exact
//     Blade Runner rig lines, lib/blade-runner/look.js + world3d.js)
//   · WASD / arrows to move, Shift to run (WALK_SPEED 4, RUN_SPEED 8,
//     EYE_HEIGHT 1.7 — lib/blade-runner/world.js)
//   · portal crossing is portalCrossing (lib/blade-runner/interiors.js):
//     the same 3x4 m doorway test the Blade Runner interiors use.
// LANDSCAPE: Apollo's own banner art as the sky
// (lib/god-menus.js menuBannerFor('APOLLO')), a bright sun, warm gold
// ground painted seeded (lib/god-realms/apollo-landscape.js), sunbeam
// cones (the Blade Runner searchlight echo). No new landscape system.
// PERFORMANCE (the Blade Runner crash lesson): this page mounts ONLY
// the Apollo realm — nothing for the other 23 gods loads here.
// STANDING LAWS: no barriers (the ground runs on past the horizon,
// the walker can walk anywhere); every control is a plain circle orb;
// the info block fades 7 s after load (Jupiter-1 pattern) and the
// Info orb brings it back; the realm sits ALONGSIDE the Concourse —
// the menu path to every program is untouched.

'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import OrbButton from '@/components/world/OrbButton';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { REALM_INFO_FADE_MS } from '@/components/useRealmInfoFade';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { isOrbTouch, LOOK_RAD_PER_PX, lookPitchStep } from '@/lib/blade-runner/look';
import {
  EYE_HEIGHT,
  RUN_SPEED,
  WALK_SPEED,
  stepPosition,
} from '@/lib/blade-runner/world';
import {
  PORTAL_HEIGHT,
  PORTAL_WIDTH,
  portalCrossing,
} from '@/lib/blade-runner/interiors';
import {
  APOLLO_REALM_ROUTE,
  APOLLO_SPAWN,
  apolloMenu,
  apolloPortalLayout,
} from '@/lib/god-realms/apollo';
import {
  APOLLO_GOLD,
  APOLLO_GROUND_REPEAT,
  APOLLO_SKY_TEXTURE,
  paintApolloGroundCanvas,
} from '@/lib/god-realms/apollo-landscape';
import {
  PORTAL_VIDEO_LOAD_STEP_MS,
  borderGlowForDistance,
  doorwayCoverFit,
  playingPortalKeys,
  portalBorderSpecForGod,
  portalVideoUrlFor,
} from '@/lib/god-realms/portal-media';
import { godPlanetWrap } from '@/lib/hub-planet-wraps';

// Touch stick radius, px — the Blade Runner value (page.jsx).
const STICK_RADIUS = 60;
// How far the walker may roam before the ground's fog swallows the
// plaza: the ground disc is far wider, so there is no wall, no edge,
// no turn-back — just haze (the no-barriers law).
const GROUND_RADIUS = 400;
const SKY_RADIUS = 800;

// Five sunbeams over the plaza — the Blade Runner searchlight echo:
// tall additive cones, faint, so the light reads in the air.
const SUNBEAMS = [
  { x: -18, z: -12, tilt: 0.28, turn: 0.4 },
  { x: 14, z: -20, tilt: -0.22, turn: 1.9 },
  { x: 22, z: 10, tilt: 0.31, turn: 3.4 },
  { x: -8, z: 22, tilt: -0.26, turn: 5.1 },
  { x: 0, z: -2, tilt: 0.12, turn: 2.6 },
];

/** One standing portal doorway: planet-exterior border wrap with
 *  the house glow, the program's own concourse portal video as the
 *  face (Merlin, Dec 15 2026), name label. The shimmer rests
 *  underneath until the video's first frame lands. */
function ApolloPortal({ portal, videoTex, borderTex, onFrameMaterial }) {
  const half = PORTAL_WIDTH / 2;
  const frameMat = (key) => (mat) => { if (mat) onFrameMaterial(portal.key, key, mat); };
  const borderProps = borderTex
    ? { map: borderTex, emissiveMap: borderTex, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.45, metalness: 0.35 }
    : { color: APOLLO_GOLD, emissive: APOLLO_GOLD, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.6 };
  return (
    <group position={[portal.x, 0, portal.z]} rotation={[0, portal.ry, 0]}>
      {/* Plinth the doorway stands on, wearing the border wrap. */}
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[2.4, 2.6, 0.18, 24]} />
        <meshStandardMaterial ref={frameMat('plinth')} {...borderProps} />
      </mesh>
      {/* Posts + lintel — the planet exterior wrap, glowing. */}
      <mesh position={[-half, PORTAL_HEIGHT / 2, 0]}>
        <boxGeometry args={[0.35, PORTAL_HEIGHT, 0.35]} />
        <meshStandardMaterial ref={frameMat('left')} {...borderProps} />
      </mesh>
      <mesh position={[half, PORTAL_HEIGHT / 2, 0]}>
        <boxGeometry args={[0.35, PORTAL_HEIGHT, 0.35]} />
        <meshStandardMaterial ref={frameMat('right')} {...borderProps} />
      </mesh>
      <mesh position={[0, PORTAL_HEIGHT + 0.17, 0]}>
        <boxGeometry args={[PORTAL_WIDTH + 0.7, 0.35, 0.35]} />
        <meshStandardMaterial ref={frameMat('lintel')} {...borderProps} />
      </mesh>
      {/* Glow disc where the doorway meets the plaza. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]}>
        <ringGeometry args={[2.0, 2.7, 40]} />
        <meshBasicMaterial color={APOLLO_GOLD} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      {/* The face: the same portal video concourse shows, cover-fit
          to the doorway. Until its first frame lands, the shimmer. */}
      {videoTex ? (
        <mesh position={[0, PORTAL_HEIGHT / 2, 0]}>
          <planeGeometry args={[PORTAL_WIDTH, PORTAL_HEIGHT]} />
          <meshBasicMaterial map={videoTex} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ) : (
        <mesh position={[0, PORTAL_HEIGHT / 2, 0]}>
          <planeGeometry args={[PORTAL_WIDTH, PORTAL_HEIGHT]} />
          <meshBasicMaterial color="#ffd97a" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} fog={false} />
        </mesh>
      )}
      {/* The program's name, facing the plaza. Its own Suspense
          boundary (Dec 10): drei Text suspends while its font loads,
          and a pending font must hide ONLY this label — never the
          whole world (the probe caught the scene stuck in the outer
          fallback with zero children mounted). */}
      <Suspense fallback={null}>
        <Text
          position={[0, PORTAL_HEIGHT + 1.4, 0]}
          fontSize={1.5}
          color="#ffe9a8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.06}
          outlineColor="#3a2503"
        >
          {portal.title}
        </Text>
      </Suspense>
    </group>
  );
}

/** The 3D plaza: sky, sun, ground, beams, portals, and the walker rig. */
function ApolloRealmScene({ playerRef, inputRef, onEnterPortal }) {
  const portals = useMemo(() => apolloPortalLayout(), []);
  const enteredRef = useRef(false);
  // Portal borders wear Apollo's planet exterior wrap — the exact
  // generated wrap the hub planet wears (same god/colour/index).
  const borderTex = useMemo(() => {
    const spec = portalBorderSpecForGod('APOLLO');
    if (!spec) return null;
    const wrap = godPlanetWrap(spec.god, spec.color, spec.index);
    const tex = wrap.map.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.needsUpdate = true;
    return tex;
  }, []);
  useEffect(() => () => { if (borderTex) borderTex.dispose(); }, [borderTex]);
  const frameMatsRef = useRef(new Map());
  const onFrameMaterial = useCallback((portalKey, part, mat) => {
    frameMatsRef.current.set(`${portalKey}:${part}`, mat);
  }, []);
  // Portal faces: the same concourse videos, loaded SEQUENTIALLY
  // (one at a time, metadata first — the concourse discipline;
  // each file is 10-14 MB). Only the nearest doorways play; the
  // rest rest paused on their first frame like concourse faces.
  const [videoTexByKey, setVideoTexByKey] = useState({});
  const videoElsRef = useRef(new Map());
  useEffect(() => {
    let cancelled = false;
    const els = videoElsRef.current;
    (async () => {
      for (const portal of portals) {
        if (cancelled) return;
        const url = portalVideoUrlFor(portal.key);
        if (!url) continue;
        const el = document.createElement('video');
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.preload = 'metadata';
        els.set(portal.key, el);
        const ready = new Promise((resolve) => {
          const done = () => resolve(true);
          el.addEventListener('loadeddata', done, { once: true });
          el.addEventListener('error', () => resolve(false), { once: true });
          setTimeout(() => resolve(el.readyState >= 2), PORTAL_VIDEO_LOAD_STEP_MS);
        });
        el.src = url;
        const ok = await ready;
        if (cancelled || !ok) continue;
        const tex = new THREE.VideoTexture(el);
        tex.colorSpace = THREE.SRGBColorSpace;
        const fit = doorwayCoverFit(el.videoWidth, el.videoHeight);
        if (fit) {
          tex.repeat.set(fit.repeat[0], fit.repeat[1]);
          tex.offset.set(fit.offset[0], fit.offset[1]);
        }
        setVideoTexByKey((prev) => ({ ...prev, [portal.key]: tex }));
      }
    })();
    return () => {
      cancelled = true;
      for (const el of els.values()) {
        el.pause();
        el.removeAttribute('src');
        try { el.load(); } catch { /* already gone */ }
      }
      els.clear();
    };
  }, [portals]);
  const playCheckRef = useRef(0);
  const lookPitchRef = useRef(0);
  // PROBE HOOK (the Blade Runner pattern — cameraRef/rigFrameRef):
  // the headless probe reads the live scene + renderer through this
  // instead of guessing from pixels. Harmless in production.
  const { gl, scene, camera: sceneCamera } = useThree();
  useEffect(() => {
    window.__apolloRealm = { gl, scene, camera: sceneCamera };
    return () => {
      delete window.__apolloRealm;
    };
  }, [gl, scene, sceneCamera]);

  const groundTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(paintApolloGroundCanvas(512));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(APOLLO_GROUND_REPEAT, APOLLO_GROUND_REPEAT);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const skyTex = useMemo(() => {
    const tex = new THREE.TextureLoader().load(APOLLO_SKY_TEXTURE);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useEffect(
    () => () => {
      groundTex.dispose();
      skyTex.dispose();
    },
    [groundTex, skyTex]
  );

  // The walker rig — the Blade Runner walk lines, verbatim in spirit:
  // yaw subtracts the drag (drag right looks right), pitch holds where
  // left (lookPitchStep, hub ±84°), the camera sits at EYE_HEIGHT.
  useFrame((state, dt) => {
    const input = inputRef.current;
    const p = playerRef.current;
    const clampedDt = Math.min(dt || 0, 0.05);
    p.yaw -= (input.lookDx || 0) * LOOK_RAD_PER_PX;
    lookPitchRef.current = lookPitchStep(lookPitchRef.current, input.lookDy || 0);
    input.lookDx = 0;
    input.lookDy = 0;
    const speed = input.run ? RUN_SPEED : WALK_SPEED;
    const prev = { x: p.x, z: p.z };
    const stepped = stepPosition(p.x, p.z, p.yaw, input.fwd, input.strafe, clampedDt, [], speed);
    p.x = stepped.x;
    p.z = stepped.z;
    const next = { x: p.x, z: p.z };
    // Walked through a doorway: leave for that program. Once only —
    // the page unloads on navigation, but the guard is the rule.
    if (!enteredRef.current) {
      for (const portal of portals) {
        if (portalCrossing(prev, next, portal) === 'enter') {
          enteredRef.current = true;
          onEnterPortal(portal.route);
          break;
        }
      }
    }
    const camera = state.camera;
    camera.position.set(p.x, EYE_HEIGHT, p.z);
    camera.rotation.set(lookPitchRef.current, p.yaw, 0, 'YXZ');
    // Border glow: floor far, max near, light animates (pulse).
    const pulse = 0.92 + 0.08 * Math.sin(state.clock.elapsedTime * 2.2);
    for (const portal of portals) {
      const d = Math.hypot(portal.x - p.x, portal.z - p.z);
      const glow = borderGlowForDistance(d) * pulse;
      for (const part of ['plinth', 'left', 'right', 'lintel']) {
        const mat = frameMatsRef.current.get(`${portal.key}:${part}`);
        if (mat) mat.emissiveIntensity = glow;
      }
    }
    // Video play control, checked a few times a second: nearest
    // doorways play, the rest rest on their first frame.
    playCheckRef.current += clampedDt;
    if (playCheckRef.current > 0.4) {
      playCheckRef.current = 0;
      const playing = playingPortalKeys(portals, p);
      for (const [key, el] of videoElsRef.current) {
        if (playing.has(key)) {
          if (el.paused) el.play().catch(() => { /* first frame still shows */ });
        } else if (!el.paused) {
          el.pause();
        }
      }
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#f2d492', 0.0011]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[140, 220, -520]} intensity={1.2} color="#ffe6b0" />
      {/* Sky — Apollo's own banner art, wrapped around the world. */}
      <mesh>
        <sphereGeometry args={[SKY_RADIUS, 32, 24]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} toneMapped={false} />
      </mesh>
      {/* The sun — the brightest thing here, fog-proof. */}
      <mesh position={[140, 220, -520]}>
        <circleGeometry args={[46, 48]} />
        <meshBasicMaterial color="#fff2b0" fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[140, 220, -522]}>
        <circleGeometry args={[95, 48]} />
        <meshBasicMaterial color="#ffdf80" transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
      {/* Ground — sunlit marble, running on past the horizon. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <circleGeometry args={[GROUND_RADIUS, 64]} />
        <meshStandardMaterial map={groundTex} color="#ffffff" roughness={0.85} metalness={0.05} />
      </mesh>
      {/* Gold ring marking the portal circle + the plaza centre. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <ringGeometry args={[29.2, 30.8, 64]} />
        <meshBasicMaterial color={APOLLO_GOLD} transparent opacity={0.5} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
        <circleGeometry args={[6, 48]} />
        <meshBasicMaterial color={APOLLO_GOLD} transparent opacity={0.35} />
      </mesh>
      {/* Sunbeams over the plaza. */}
      {SUNBEAMS.map((beam, i) => (
        <mesh
          key={i}
          position={[beam.x, 65, beam.z]}
          rotation={[beam.tilt, 0, beam.tilt * 0.6 + beam.turn * 0.02]}
        >
          <cylinderGeometry args={[0.6, 7, 130, 12, 1, true]} />
          <meshBasicMaterial color="#ffe9a8" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
      {/* The 15 doorways. */}
      {portals.map((portal) => (
        <ApolloPortal
          key={portal.key}
          portal={portal}
          videoTex={videoTexByKey[portal.key] || null}
          borderTex={borderTex}
          onFrameMaterial={onFrameMaterial}
        />
      ))}
    </>
  );
}

export default function ApolloRealmPage() {
  const tagline = useMemo(() => apolloMenu().tagline, []);
  const playerRef = useRef({ x: APOLLO_SPAWN.x, z: APOLLO_SPAWN.z, yaw: APOLLO_SPAWN.yaw });
  useWorldPersistence({
    key: 'apollo-realm', route: '/apollo-realm', label: 'Apollo realm',
    base: { x: APOLLO_SPAWN.x, y: 0, z: APOLLO_SPAWN.z, yaw: APOLLO_SPAWN.yaw, pitch: 0 },
    getPose: () => ({ x: playerRef.current.x, y: 0, z: playerRef.current.z, yaw: playerRef.current.yaw, pitch: 0 }),
    setPose: (pose) => { playerRef.current.x = pose.x; playerRef.current.z = pose.z; playerRef.current.yaw = pose.yaw; },
  });
  const inputRef = useRef({ fwd: 0, strafe: 0, run: false, lookDx: 0, lookDy: 0 });
  const keysRef = useRef(new Set());
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const stickRef = useRef({ id: null, ox: 0, oy: 0 });
  const lookTouchRef = useRef({ id: null, lastX: 0, lastY: 0 });
  const [touchUI, setTouchUI] = useState(false);
  const [stick, setStick] = useState({ dx: 0, dy: 0, active: false });

  // INFO BLOCK (the 7-second rule — Jupiter-1 pattern): the top block
  // fades 7 s after load; the Info orb brings it back, and tapping
  // the block itself hides it again. The timer runs once, on mount.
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

  // Leaving for a program: remember where the walker came from, then
  // go — a plain navigation, the same as the Mars dive pattern.
  // (Round 1 call, STATE.md: the programs' own exits are untouched;
  // the realm is one tap away again from the hub.)
  const onEnterPortal = useCallback((route) => {
    try {
      window.sessionStorage.setItem('god-realm-return', APOLLO_REALM_ROUTE);
    } catch {
      /* private mode: the realm is still one tap away from the hub */
    }
    window.location.href = route;
  }, []);

  // --- keyboard (Blade Runner's applyKeys) --------------------------------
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

  // --- mouse drag to look (desktop, Blade Runner's) ------------------------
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

  // --- touch stick (left) + drag-to-look (right, Blade Runner's) -----------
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
    // A touch starting on an orb (or any button) belongs to that
    // control, never to the look.
    if (isOrbTouch(e.target)) return;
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

  return (
    <main className="min-h-dvh text-white" style={{ background: '#2a1c05' }}>
      <div
        data-testid="apollo-realm-stage"
        className="stage"
        style={{ position: 'fixed', inset: 0, zIndex: 80, margin: 0, height: '100dvh', borderRadius: 0, border: 'none', overflow: 'hidden', touchAction: 'none', background: '#2a1c05' }}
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
            camera={{ fov: 60, near: 0.1, far: 2000, position: [APOLLO_SPAWN.x, EYE_HEIGHT, APOLLO_SPAWN.z] }}
            onCreated={(state) => {
              guardCanvasContext(state.gl.domElement, { label: 'APOLLO REALM' });
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <ApolloRealmScene
              playerRef={playerRef}
              inputRef={inputRef}
              onEnterPortal={onEnterPortal}
            />
          </Canvas>
        </div>

        {/* Touch stick — left half, only once a touch has happened. */}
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
                style={{
                  transform: `translate(calc(-50% + ${stick.dx}px), calc(-50% + ${stick.dy}px))`,
                }}
              />
            </div>
          </div>
        )}

        {/* Info block — fades 7 s after load; tap it to hide, Info orb to bring back. */}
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
            aria-label="Hide Apollo realm info"
          >
            <h1 className="text-2xl font-bold tracking-[0.3em] text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              APOLLO REALM
            </h1>
            <p className="mt-1 text-sm text-stone-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {tagline}
            </p>
            <p className="mt-1 text-sm font-semibold text-amber-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              You are in: Apollo — Music &amp; Arts
            </p>
            <p className="mt-3 rounded-full px-4 py-2 text-xs text-stone-200" style={{ background: 'rgba(42, 28, 5, 0.75)' }}>
              {touchUI
                ? 'Left stick to move · drag to look · walk through a glowing doorway'
                : 'WASD or arrows to move · drag to look · Shift to run · walk through a glowing doorway'}
            </p>
          </button>
        </div>

        {/* Leave orb — back to the hub (top-left, Blade Runner's Leave pattern). */}
        <div className="absolute left-4 top-4 z-30">
          <OrbButton href="/" ariaLabel="Leave Apollo realm" accent={APOLLO_GOLD}>
            <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>←</span>
          </OrbButton>
        </div>

        {/* Info orb — brings the faded block back (top-right). */}
        {infoHidden && (
          <div className="absolute right-4 top-4 z-30">
            <OrbButton ariaLabel="Show Apollo realm info" accent={APOLLO_GOLD} size={48} onClick={() => setInfoHidden(false)}>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1 }}>i</span>
            </OrbButton>
          </div>
        )}
      </div>
    </main>
  );
}
