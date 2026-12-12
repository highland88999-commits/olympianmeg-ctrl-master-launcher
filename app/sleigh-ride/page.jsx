'use client';

// app/sleigh-ride/page.jsx — the Sleigh Ride (Merlin, Dec 1, 2026): a
// guided sleigh ride over snowy mountains in procedural CGI, reached
// through a mountain-face portal of the Fortress of Solitude.
//
// Follows the snowman-village template (a 'use client' page, a scene
// builder in components/sleigh-ride/SleighRideWorld.jsx, the shared
// walk-controls walker, the UNIVERSAL CONTROLS CORE — joystick +
// JUMP + hint; no FIRE, no backpack, no merchant — the ride has none
// of those, and the core only shows the slots the world actually
// has), drag-look on the canvas, WASD/arrows + space to jump, and a
// BackButton home to the Fortress. Unbounded — the snowy plain runs
// on past the station (the no-barriers law). No sign-in gate: a
// Christmas world, open to whoever walks in.
//
// The ride is GUIDED, not drivable: before riding, the walker walks
// normally around the station. Tap the RIDE orb and the sleigh
// follows its closed loop over the mountains at ~12 m/s while the
// camera follows behind and slightly above it, auto-centred — drag
// to look around, and the view eases back to following the sleigh
// when the drag ends. Tap DISMOUNT to step off at the station and
// the sleigh returns to parked. NO DISMISS orb while riding (the
// standing vehicle rule: on a vehicle NO DISMISS, DISMOUNT stays).
// No JUMP while riding.

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { BackButton } from '@/components/ui';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildSleighRideWorld } from '@/components/sleigh-ride/SleighRideWorld';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';

/** Where the walker stands before the ride and after dismount. */
const STATION_SPAWN = { x: 0, z: 10, yaw: 0 };

export default function SleighRidePage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const engineRef = useRef({});
  const walkerRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const keysRef = useRef(null);
  const lookDownRef = useRef(false);
  const lastLookPos = useRef({ x: 0, y: 0 });
  const returningRef = useRef(false);
  const portalGraceUntilRef = useRef(0);
  // Ride state: the ref drives the animate loop, the state drives the orbs.
  const ridingRef = useRef(false);
  const [riding, setRiding] = useState(false);
  const rideTRef = useRef(0);
  // Look offsets while riding: added on top of the follow yaw, they
  // decay back to 0 when the drag ends (the auto-centre).
  const rideLookYawRef = useRef(0);
  const rideLookPitchRef = useRef(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040f);
    const camera = new THREE.PerspectiveCamera(
      70,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      700,
    );
    camera.rotation.order = 'YXZ';
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const world = buildSleighRideWorld(THREE, scene);
    // Spawn on the platform approach, facing the parked sleigh.
    const walker = createWalker({ x: STATION_SPAWN.x, z: STATION_SPAWN.z, yaw: STATION_SPAWN.yaw, pitch: 0 });
    walkerRef.current = walker;
    if (!keysRef.current) keysRef.current = createKeyInput();
    const keys = keysRef.current;
    keys.attach();

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (ridingRef.current) {
        // Guided ride: advance along the loop, camera behind + above
        // the sleigh looking forward, auto-centred on the sleigh.
        rideTRef.current = (rideTRef.current + (dt * world.rideSpeed) / world.rideLength) % 1;
        const pose = world.poseSleigh(rideTRef.current);
        const backX = pose.x - pose.tx * 7;
        const backY = pose.y - pose.ty * 7 + 2.8;
        const backZ = pose.z - pose.tz * 7;
        camera.position.set(backX, backY, backZ);
        if (!lookDownRef.current) {
          // Ease the look offsets back to following the sleigh.
          const decay = Math.min(1, dt * 1.4);
          rideLookYawRef.current += (0 - rideLookYawRef.current) * decay;
          rideLookPitchRef.current += (0 - rideLookPitchRef.current) * decay;
        }
        const followYaw = Math.atan2(-pose.tx, -pose.tz);
        camera.rotation.set(rideLookPitchRef.current, followYaw + rideLookYawRef.current, 0);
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
        // The return portal (only while walking — never mid-ride):
        // walk into the green FORTRESS portal at the station and
        // travel back to the Fortress of Solitude.
        if (!returningRef.current && Date.now() > portalGraceUntilRef.current && world.returnPortal
          && isWithinReturnPortal(walker.pos.x, walker.pos.z, world.returnPortal)) {
          returningRef.current = true;
          router.push('/fortress-of-solitude');
        }
      }
      if (world.snow) world.snow.update(dt, now / 1000);
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    engineRef.current = { scene, camera, renderer, world };
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      keys.detach();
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
    key: 'sleigh-ride', route: '/sleigh-ride', label: 'Sleigh Ride station',
    base: { x: STATION_SPAWN.x, y: 0, z: STATION_SPAWN.z, yaw: STATION_SPAWN.yaw, pitch: 0 },
    canReturn: () => !!walkerRef.current && !ridingRef.current,
    getPose: () => {
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: STATION_SPAWN.x, y: 0, z: STATION_SPAWN.z, yaw: STATION_SPAWN.yaw, pitch: 0 };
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

  const startRide = () => {
    if (ridingRef.current) return;
    rideTRef.current = 0;
    rideLookYawRef.current = 0;
    rideLookPitchRef.current = 0;
    ridingRef.current = true;
    setRiding(true);
  };

  const dismount = () => {
    if (!ridingRef.current) return;
    ridingRef.current = false;
    setRiding(false);
    rideTRef.current = 0;
    rideLookYawRef.current = 0;
    rideLookPitchRef.current = 0;
    // The sleigh returns to parked at the station; the walker steps
    // off back at the station spawn, facing the sleigh.
    const world = engineRef.current.world;
    if (world) world.poseSleigh(0);
    const walker = walkerRef.current;
    if (walker) {
      walker.pos.x = STATION_SPAWN.x;
      walker.pos.y = 0;
      walker.pos.z = STATION_SPAWN.z;
      walker.yaw = STATION_SPAWN.yaw;
      walker.pitch = 0;
      walker.jumpY = 0;
      walker.jumpV = 0;
      walker.grounded = true;
    }
  };

  // Drag-look (universal controls): a drag turns the walker's view,
  // or looks around from the sleigh while riding (easing back to the
  // follow view when the drag ends).
  const handlePointerDown = (e) => {
    lookDownRef.current = true;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerMove = (e) => {
    if (!lookDownRef.current) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) + Math.abs(dy) === 0) return;
    if (ridingRef.current) {
      rideLookYawRef.current -= dx * 0.0032;
      rideLookPitchRef.current -= dy * 0.0032;
      if (rideLookPitchRef.current > 1.2) rideLookPitchRef.current = 1.2;
      if (rideLookPitchRef.current < -1.2) rideLookPitchRef.current = -1.2;
    } else if (walkerRef.current) {
      applyLook(walkerRef.current, dx, dy);
    }
  };
  const handlePointerUp = () => {
    lookDownRef.current = false;
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#02040f]">
      {/* Back home sits below the browser-chrome zone (top 76), never
          under the floating Search pill — the unpositioned in-flow
          button used to hide under the controls overlay. */}
      <div className="fixed left-3.5 top-[76px] z-30">
        <BackButton label="BACK TO THE FORTRESS" href="/fortress-of-solitude" />
      </div>
      <div
        ref={containerRef}
        className="absolute inset-0 z-0"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      {/* Universal controls core: joystick to walk, JUMP to hop, drag
          to look. No FIRE, backpack or merchant — the ride has none.
          No JUMP while riding. */}
      <ControlsCore
        world="sleigh-ride"
        accent="#c9a7ff"
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        onJump={riding ? undefined : () => { jumpRef.current = true; }}
        onFire={undefined}
        onOpenBackpack={undefined}
        onOpenMerchant={undefined}
        hp={undefined}
        orbs={undefined}
        hint={riding
          ? 'Riding the sleigh · drag to look around · tap DISMOUNT to step off'
          : 'Joystick to walk · drag to look · JUMP to hop · tap RIDE to fly'}
        fullscreen={undefined}
        onToggleFullscreen={undefined}
        columnBottom={undefined}
        topOffsetPx={116}
      >
        {/* RIDE / DISMOUNT orb — the Fortress gravity-orb pattern: a
            plain circle orb, bottom-right, fixed at bottom 168 so the
            site-wide Concourse orb never covers it. RIDE before the
            ride, DISMOUNT while riding — never both, and NO DISMISS
            while riding (the standing vehicle rule). */}
        {riding ? (
          <OrbButton
            fn="dismount"
            accent="#c9a7ff"
            size={56}
            ariaLabel="Dismount — step off the sleigh at the station"
            title="Dismount — step off at the station"
            art={undefined}
            bg={undefined}
            href={undefined}
            onPointerDown={dismount}
            style={{ position: 'absolute', right: 14, bottom: 'calc(168px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <OrbLabel>DISMOUNT</OrbLabel>
          </OrbButton>
        ) : (
          <OrbButton
            fn="board"
            accent="#c9a7ff"
            size={56}
            ariaLabel="Ride — board the sleigh and fly over the mountains"
            title="Ride — board the sleigh"
            art={undefined}
            bg={undefined}
            href={undefined}
            onPointerDown={startRide}
            style={{ position: 'absolute', right: 14, bottom: 'calc(168px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <OrbLabel>RIDE</OrbLabel>
          </OrbButton>
        )}
      </ControlsCore>
    </div>
  );
}
