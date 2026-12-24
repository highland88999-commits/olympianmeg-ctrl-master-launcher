'use client';

// app/northern-lights/page.jsx — the Northern Lights lookout (Merlin,
// Dec 1, 2026): a walkable Arctic hilltop at night in procedural CGI,
// reached through a mountain-face portal of the Fortress of Solitude.
// The aurora is the star: six big gradient ribbons swaying overhead —
// north, overhead, east and west — stars, a pale moon, a wooden
// lookout deck with two telescopes, snow ground, distant snow-capped
// mountains, a few pines.
//
// Follows the snowman-village template: a 'use client' page, a scene
// builder (components/northern-lights/NorthernLightsWorld.jsx), the
// shared walk-controls walker (createWalker/stepWalker/applyLook),
// the UNIVERSAL CONTROLS CORE (components/world/ControlsCore.jsx —
// joystick + JUMP + hint; no FIRE, no backpack, no merchant — the
// lookout has none of those, and the core only shows the slots the
// world actually has), drag-look on the canvas, WASD/arrows + space
// to jump, and a BackButton home to the Fortress. Unbounded — the
// snowy plain runs on past the lookout (the no-barriers law).
// No sign-in gate: a Christmas world, open to whoever walks in.
//
// The telescopes are USABLE (Merlin, Dec 2): tap one (within 8 m) and
// the camera goes to the eyepiece — a zoomed sky view (FOV 16) of the
// aurora, stars and moon, drag to look around, an EXIT circle orb to
// step back out. The return portal — a green FORTRESS portal on the
// snow north of the deck, in the first view from spawn — walks the user
// back to the Fortress of Solitude.

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { BackButton } from '@/components/ui';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { createWalker, stepWalker, applyLook, walkerCamera, LOOK_SENS } from '@/lib/world/walk-controls';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildNorthernLightsWorld } from '@/components/northern-lights/NorthernLightsWorld';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';

/** Tap a telescope from within this far to look through it. */
const TELESCOPE_USE_R_M = 8;
/** The eyepiece zoom: a narrow field, like looking through a scope. */
const TELESCOPE_FOV = 16;
/** The walker's normal field of view. */
const WALK_FOV = 70;
/** A pointerup is a tap (not a drag) when it moved less than this and was this quick. */
const TAP_MAX_PX = 10;
const TAP_MAX_MS = 350;

export default function NorthernLightsPage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const engineRef = useRef({});
  const walkerRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const keysRef = useRef(null);
  // Camera-look ownership (Merlin Dec 23, camera fix): exactly one
  // pointer owns the look-drag. A second finger (joystick hand,
  // stray touch) can never steal it or make the view jump — the
  // old single boolean let any pointerdown reset the drag origin.
  const lookPointerRef = useRef(null); // { id, x, y } | null
  const tapStartRef = useRef({ x: 0, y: 0, t: 0 });
  const returningRef = useRef(false);
  const portalGraceUntilRef = useRef(0);
  const nearScopeRef = useRef(false);
  const farHintTimerRef = useRef(null);
  const raycasterRef = useRef(null);

  // The telescope eyepiece: the walker stands still while looking
  // through the scope; the camera sits at the eyepiece, zoomed in.
  const [scopeMode, setScopeMode] = useState(false);
  const scopeModeRef = useRef(false);
  const scopeEyeRef = useRef({ x: 0, y: 0, z: 0 });
  const scopeLookRef = useRef({ yaw: 0, pitch: 0.6 });
  const [nearScope, setNearScope] = useState(false);
  const [scopeHintDismissed, setScopeHintDismissed] = useState(false);
  const [farHint, setFarHint] = useState(false);

  const enterScope = (telescope) => {
    const engine = engineRef.current;
    // Camera fix: sit BEHIND the eyepiece, pulled back along the
    // aim — the camera used to sit exactly inside the eyepiece
    // mesh, so the scope view opened blocked by its own metal.
    scopeEyeRef.current = {
      x: telescope.eye.x - telescope.aim.x * 0.45,
      y: telescope.eye.y - telescope.aim.y * 0.45,
      z: telescope.eye.z - telescope.aim.z * 0.45,
    };
    // The scope aims up and north at the aurora: yaw 0 faces north,
    // pitch 0.6 looks up along the tube (aim (0, sin 0.6, -cos 0.6)).
    scopeLookRef.current = { yaw: 0, pitch: 0.6 };
    scopeModeRef.current = true;
    setScopeMode(true);
    if (engine.camera) {
      engine.camera.fov = TELESCOPE_FOV;
      engine.camera.updateProjectionMatrix();
    }
  };
  const exitScope = () => {
    const engine = engineRef.current;
    scopeModeRef.current = false;
    setScopeMode(false);
    if (engine.camera) {
      engine.camera.fov = WALK_FOV;
      engine.camera.updateProjectionMatrix();
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04101f);
    const camera = new THREE.PerspectiveCamera(
      WALK_FOV,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      700,
    );
    camera.rotation.order = 'YXZ';
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const world = buildNorthernLightsWorld(THREE, scene);
    // Spawn on the lookout deck, facing north toward the aurora,
    // pitched up a little so the ribbons are in the first view.
    const walker = createWalker({ x: 0, z: 8, yaw: 0, pitch: 0.22 });
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
    walkerRef.current = walker;
    if (!keysRef.current) keysRef.current = createKeyInput();
    const keys = keysRef.current;
    keys.attach();
    if (!raycasterRef.current) raycasterRef.current = new THREE.Raycaster();

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (scopeModeRef.current) {
        // At the eyepiece: the walker stands still; the camera sits
        // at the scope eye and looks where the drag points it.
        const eye = scopeEyeRef.current;
        const look = scopeLookRef.current;
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(look.pitch, look.yaw, 0);
      } else {
        const fwd = (keys ? keys.state.fwd : 0) + joyRef.current.y;
        const strafe = (keys ? keys.state.strafe : 0) + joyRef.current.x;
        const jump = jumpRef.current || (keys ? keys.consumeJump() : false);
        jumpRef.current = false;
        stepWalker(walker, { fwd, strafe, sprint: keys ? keys.state.sprint : false, jump }, dt, {
          groundHeight: world.groundHeight,
          colliders: world.colliders,
        });
        const eye = walkerCamera(walker);
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(walker.pitch, walker.yaw, 0);
        // The return portal: walk into the green FORTRESS portal on
        // the snow north of the deck and travel back to the Fortress.
        if (!returningRef.current && Date.now() > portalGraceUntilRef.current && world.returnPortal
          && isWithinReturnPortal(walker.pos.x, walker.pos.z, world.returnPortal)) {
          returningRef.current = true;
          router.push('/fortress-of-solitude');
        }
        // The telescope hint shows while the walker stands within
        // reach of a scope (state only on change, never per frame).
        const near = world.telescopes.some(
          (t) => Math.hypot(walker.pos.x - t.x, walker.pos.z - t.z) <= TELESCOPE_USE_R_M,
        );
        if (near !== nearScopeRef.current) {
          nearScopeRef.current = near;
          setNearScope(near);
        }
      }
      if (world.snow) world.snow.update(dt, now / 1000);
      // The sky travels with the walker (unbounded plain): the
      // camera can never walk out of the dome or off the snow.
      if (world.update) world.update(dt, now / 1000, walker.pos);
      droneSwarm.update(dt, walker);
renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    // iOS chrome show/hide and rotation resize the container
    // without always firing window resize — observe the box itself.
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(handleResize)
      : null;
    if (resizeObserver) resizeObserver.observe(container);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
    }

    engineRef.current = { scene, camera, renderer, world };
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
      }
      keys.detach();
      if (farHintTimerRef.current) clearTimeout(farHintTimerRef.current);
      try { world.dispose(); } catch { /* noop */ }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      // walkerRef keeps the last walker for the persistence save.
    };
  }, []);


  // Spawn persistence + return-to-base: resume where you left;
  // BASE is the spawn. Declared after the scene effect so the
  // restore lands on the live walker (effects run in order).
  useWorldPersistence({
    key: 'northern-lights', route: '/northern-lights', label: 'Northern Lights deck',
    base: { x: 0, y: 0, z: 8, yaw: 0, pitch: 0.22 },
    canReturn: () => !!walkerRef.current && !scopeModeRef.current,
    getPose: () => {
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: 0, y: 0, z: 8, yaw: 0, pitch: 0.22 };
    },
    setPose: (pose) => {
      const w = walkerRef.current;
      if (!w) return;
      w.pos.x = pose.x; w.pos.z = pose.z; w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
      // A restored pose near the return portal must not travel
      // before the player has even seen where they landed.
      portalGraceUntilRef.current = Date.now() + 3000;
    },
  });

  // Tap a telescope to look through it; drag to look around (walk
  // or eyepiece). One pointer owns the look (camera fix): the first
  // finger down captures the drag; other fingers are ignored, so
  // joystick + camera multitouch never makes the view jump.
  const handlePointerDown = (e) => {
    if (lookPointerRef.current) return;
    lookPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    tapStartRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
  };
  const handlePointerMove = (e) => {
    const look = lookPointerRef.current;
    if (!look || e.pointerId !== look.id) return;
    const dx = e.clientX - look.x;
    const dy = e.clientY - look.y;
    look.x = e.clientX;
    look.y = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) === 0) return;
    if (scopeModeRef.current) {
      // At the eyepiece: drag sensitivity scales with the zoom
      // (FOV 16 vs 70) so the scope pans steady, not hypersensitive.
      applyLook(scopeLookRef.current, dx, dy, LOOK_SENS * (TELESCOPE_FOV / WALK_FOV));
    } else if (walkerRef.current) {
      applyLook(walkerRef.current, dx, dy);
    }
  };
  const handlePointerCancel = (e) => {
    // A cancelled pointer (system gesture, finger sliding off) is
    // never a tap — it just releases the look.
    if (lookPointerRef.current && e.pointerId === lookPointerRef.current.id) {
      lookPointerRef.current = null;
    }
  };
  const handlePointerUp = (e) => {
    if (!lookPointerRef.current || e.pointerId !== lookPointerRef.current.id) return;
    lookPointerRef.current = null;
    if (scopeModeRef.current) return;
    const start = tapStartRef.current;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    const took = performance.now() - start.t;
    if (moved > TAP_MAX_PX || took > TAP_MAX_MS) return;
    const engine = engineRef.current;
    const walker = walkerRef.current;
    if (!engine.world || !engine.camera || !walker) return;
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycasterRef.current.setFromCamera(ndc, engine.camera);
    const meshes = engine.world.telescopes.flatMap((t) => t.meshes);
    const hits = raycasterRef.current.intersectObjects(meshes, false);
    if (hits.length === 0) return;
    const hit = hits[0];
    const telescope = engine.world.telescopes.find((t) => t.meshes.includes(hit.object));
    if (!telescope) return;
    const dist = Math.hypot(walker.pos.x - telescope.x, walker.pos.z - telescope.z);
    if (dist <= TELESCOPE_USE_R_M) {
      enterScope(telescope);
    } else {
      // Tapped a scope from too far away: say so, briefly.
      setFarHint(true);
      if (farHintTimerRef.current) clearTimeout(farHintTimerRef.current);
      farHintTimerRef.current = setTimeout(() => setFarHint(false), 3000);
    }
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#04101f]">
      {/* Back home sits below the browser-chrome zone (top 76), never
          under the floating Search pill — the unpositioned in-flow
          button used to hide under the controls overlay. */}
      <div className="fixed left-3.5 top-[76px] z-30">
        <BackButton label="BACK TO THE FORTRESS" href="/fortress-of-solitude" />
      </div>
      <div
        ref={containerRef}
        className="absolute inset-0 z-0 touch-none select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      />
      {/* The telescope hint: closable, shown only within reach of a scope. */}
      {nearScope && !scopeMode && !scopeHintDismissed && (
        <div className="fixed left-1/2 top-[128px] z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm text-white backdrop-blur">
            <span>Tap a telescope to look through it</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setScopeHintDismissed(true)}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white"
            >
              ×
            </button>
          </div>
        </div>
      )}
      {farHint && (
        <div className="pointer-events-none fixed left-1/2 top-[128px] z-30 -translate-x-1/2">
          <div className="rounded-full bg-black/55 px-4 py-2 text-sm text-white backdrop-blur">
            Walk up to the telescope to look through it
          </div>
        </div>
      )}
      {scopeMode ? (
        <>
          {/* At the eyepiece: the only control is the EXIT orb (circle
              orb law — plain circle, never a rectangle). Bottom 64
              so the site-wide radio dock bar (which covers the
              bottom ~50 px while music plays) never covers it — the
              same dock overlap the Skyscraper round reported on the
              joystick, so the orb clears it here by 15 px. */}
          <div className="fixed bottom-16 right-5 z-40">
            <OrbButton fn="close" size={64} accent="#4dff88" ariaLabel="Exit the telescope" title="Exit the telescope" onClick={exitScope}>
              <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1 }}>✕</span>
              <OrbLabel>EXIT</OrbLabel>
            </OrbButton>
          </div>
          <div className="pointer-events-none fixed left-1/2 top-[128px] z-30 -translate-x-1/2">
            <div className="rounded-full bg-black/55 px-4 py-2 text-sm text-white backdrop-blur">
              Drag to look around · tap EXIT to step back
            </div>
          </div>
        </>
      ) : (
        /* Universal controls core: joystick to walk, JUMP to hop, drag
           to look. No FIRE, backpack or merchant — the lookout has none.
           topOffsetPx 116 drops the hint below the browser chrome and
           the BackButton, so nothing overlaps. */
        <ControlsCore
          world="northern-lights"
          accent="#4dff88"
          onMove={(x, y) => { joyRef.current = { x, y }; }}
          onJump={() => { jumpRef.current = true; }}
          onFire={undefined}
          onOpenBackpack={undefined}
          onOpenMerchant={undefined}
          hp={undefined}
          orbs={undefined}
          hint="Joystick to walk · drag to look · watch the sky dance"
          columnBottom={96}
          topOffsetPx={116}
        />
      )}
    </div>
  );
}
