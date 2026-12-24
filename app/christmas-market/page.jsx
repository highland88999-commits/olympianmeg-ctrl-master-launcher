'use client';

// app/christmas-market/page.jsx — the Christmas Market (Merlin, Dec 1,
// 2026): a walkable Christmas market in procedural CGI, reached
// through a mountain-face portal of the Fortress of Solitude. Two rows
// of gift stalls with striped awnings, string lights across the aisle,
// a big ornamented Christmas tree with a gold star in the middle, lamp
// posts, pines at the edges — dusk sky, falling snow.
//
// Follows the snowman-village template: a 'use client' page, a scene
// builder (components/christmas-market/ChristmasMarketWorld.jsx), the
// shared walk-controls walker (createWalker/stepWalker/applyLook),
// the UNIVERSAL CONTROLS CORE (components/world/ControlsCore.jsx —
// joystick + JUMP + hint; no FIRE, no backpack, no merchant — the
// market has none of those, and the core only shows the slots the
// world actually has), drag-look on the canvas, WASD/arrows + space
// to jump, and a BackButton home to the Fortress. Unbounded — the
// snowy plain runs on past the market (the no-barriers law).
// No sign-in gate: a Christmas world, open to whoever walks in.

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import { createCharacterDroneSwarm } from '@/lib/drones/character-drone-swarm-three'; // drones follow the character in world (Dec 23 2026)
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { BackButton } from '@/components/ui';
import { createWalker, stepWalker, applyLook, walkerCamera } from '@/lib/world/walk-controls';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildChristmasMarketWorld } from '@/components/christmas-market/ChristmasMarketWorld';

export default function ChristmasMarketPage() {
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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141033);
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

    const world = buildChristmasMarketWorld(THREE, scene);
    // Spawn at the market entrance, facing the big tree in the middle.
    const walker = createWalker({ x: 0, z: 30, yaw: 0, pitch: 0 });
    const droneSwarm = createCharacterDroneSwarm();
    scene.add(droneSwarm.group); // drones follow the character in world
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
      // The return portal: walk into the green FORTRESS portal and
      // travel back to the Fortress of Solitude.
      if (!returningRef.current && Date.now() > portalGraceUntilRef.current && world.returnPortal
        && isWithinReturnPortal(walker.pos.x, walker.pos.z, world.returnPortal)) {
        returningRef.current = true;
        router.push('/fortress-of-solitude');
      }
      if (world.snow) world.snow.update(dt, now / 1000);
      if (world.update) world.update(dt, now / 1000);
      droneSwarm.update(dt, walker);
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
      // walkerRef keeps the last walker: the persistence save on
      // unmount reads its final pose from it.
    };
  }, []);


  // Spawn persistence + return-to-base: resume where you left;
  // BASE is the spawn. Declared after the scene effect so the
  // restore lands on the live walker (effects run in order).
  useWorldPersistence({
    key: 'christmas-market', route: '/christmas-market', label: 'Christmas Market entrance',
    base: { x: 0, y: 0, z: 30, yaw: 0, pitch: 0 },
    canReturn: () => !!walkerRef.current,
    getPose: () => {
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: 0, y: 0, z: 30, yaw: 0, pitch: 0 };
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

  // Drag-look (universal controls): a drag turns the walker's view.
  const handlePointerDown = (e) => {
    lookDownRef.current = true;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerMove = (e) => {
    if (lookDownRef.current && walkerRef.current) {
      const dx = e.clientX - lastLookPos.current.x;
      const dy = e.clientY - lastLookPos.current.y;
      lastLookPos.current = { x: e.clientX, y: e.clientY };
      if (Math.abs(dx) + Math.abs(dy) > 0) applyLook(walkerRef.current, dx, dy);
    }
  };
  const handlePointerUp = () => {
    lookDownRef.current = false;
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#141033]">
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
          to look. No FIRE, backpack or merchant — the market has none. */}
      <ControlsCore
        world="christmas-market"
        accent="#ffb347"
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        onJump={() => { jumpRef.current = true; }}
        onFire={undefined}
        onOpenBackpack={undefined}
        onOpenMerchant={undefined}
        hp={undefined}
        orbs={undefined}
        hint="Joystick to walk · drag to look · JUMP to hop"
        columnBottom={96}
        topOffsetPx={116}
      />
    </div>
  );
}
