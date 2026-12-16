'use client';

// app/christmas-light-drive/page.jsx — the Christmas light drive
// (Merlin, Dec 1, 2026): a driveable Christmas realm in procedural
// CGI, reached through a mountain-face portal of the Fortress of
// Solitude. A dark asphalt ring road (~600 m) through Christmas
// lights — arches, bulb strings, lit pines, a tunnel of lights —
// driven in the house supercar.
//
// THE CAR: Merlin said "driven in the Maserati — use the existing
// Maserati vehicle". No Maserati exists anywhere in the repo (zero
// hits in code, filenames, GLBs, and the house vehicle registry), so
// the drive uses the house supercar instead: the Lamborghini
// Aventador, id 'wedge-supercar', GLB
// '/models/vehicles/wedge-supercar.glb', 4.6 m, from the registry
// lib/earth/vehicles.js. The drive never names the make in-world
// (labels say "Christmas light drive" / "DRIVE"), so swapping to a
// Maserati later is a one-line change. The car is loaded lazily
// through the existing loader lib/earth/vehicle-model.js
// (ensureVehicleModel + subscribeVehicleModel, the car-model.js
// pattern): a failed load stays absent, never a crash, and retries
// on the next visit. Its tuning comes straight from the registry —
// maxSpeed 90, accel 70, turnRate 3.0, boostMult 2.0, brakeRate 60
// — no new physics constants are invented here.
//
// Driving: ENTER orb (near the car) to get in; the joystick drives
// — push up to accelerate, down to brake / reverse slowly, strafe
// to steer (never inverted; turn rate scales with speed, from the
// registry tuning). The camera sits behind and above the car,
// looking forward, and auto-centers: drag to look around, the view
// eases back to behind the car when the drag ends (recenterLookOffset
// in lib/planet-walker.js, consumed, never re-implemented). DISMOUNT
// steps the walker out beside the car. NO DISMISS orb while driving
// (standing vehicle rule: on a vehicle NO DISMISS, DISMOUNT stays).
// No JUMP in this realm — the drive is the point, not hopping.
// While not driving, the walker walks normally around the start area.
//
// Template: the Snowman Village page (app/snowman-village/page.jsx)
// — same walker, same ControlsCore, same drag-look, same BackButton
// home to the Fortress. Unbounded (the no-barriers law). No sign-in
// gate: a Christmas world, open to whoever walks in.

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import ControlsCore from '@/components/world/ControlsCore';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { BackButton } from '@/components/ui';
import { createWalker, stepWalker, applyLook, walkerCamera, resolveColliders, LOOK_SENS } from '@/lib/world/walk-controls';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildChristmasLightDriveWorld, DRIVE_START, DRIVE_SPAWN } from '@/components/christmas-light-drive/ChristmasLightDriveWorld';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';
import { getVehicle, topSpeedKmh, boostTopSpeed } from '@/lib/earth/vehicles';
import { ensureVehicleModel, subscribeVehicleModel, getVehicleModel } from '@/lib/earth/vehicle-model';
import { recenterLookOffset } from '@/lib/planet-walker';

/** The car Merlin asked for does not exist; the house supercar does. */
const CAR_ID = 'wedge-supercar';
/** ENTER is offered this close to the parked car, in world units. */
const ENTER_RANGE = 9;
/** Chase camera: this far behind the car, this high above it. */
const CHASE_DIST = 11;
const CHASE_HEIGHT = 4.6;
/** Reverse is capped at a quarter of top speed — reverse slowly. */
const REVERSE_FRACTION = 0.25;
/** Gentle coast drag, as a fraction of accel, when no pedal is pressed. */
const COAST_FRACTION = 0.25;

const clamp01 = (v) => Math.max(-1, Math.min(1, v));

export default function ChristmasLightDrivePage() {
  const router = useRouter();
  const containerRef = useRef(null);
  const walkerRef = useRef(null);
  const joyRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef(null);
  const lookDownRef = useRef(false);
  const lastLookPos = useRef({ x: 0, y: 0 });
  const returningRef = useRef(false);
  const portalGraceUntilRef = useRef(0);
  // The car: heading uses the car convention, forward =
  // (sin heading, cos heading); the registry's effectiveRotY puts
  // the GLB's nose on the group's +Z, which is that forward.
  const carRef = useRef({ x: 0, z: 0, heading: Math.PI, speed: 0 });
  const carGroupRef = useRef(null);
  const carRigRef = useRef(null);
  const lookOffsetRef = useRef({ yaw: 0, pitch: 0 });
  const drivingRef = useRef(false);
  const nearCarRef = useRef(false);
  const speedKmhRef = useRef(0);
  const [driving, setDriving] = useState(false);
  const [nearCar, setNearCar] = useState(false);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [showInfo, setShowInfo] = useState(false);

  const setDrivingBoth = (v) => {
    drivingRef.current = v;
    setDriving(v);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1a3a);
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

    const world = buildChristmasLightDriveWorld(THREE, scene);
    const vehicle = getVehicle(CAR_ID);
    const tuning = { maxSpeed: 16, accel: 9, turnRate: 1.9, brakeRate: 14 }; // street caps (Merlin Dec 16), registry jet tuning hit 972 km/h
    // The car parks at the start line; the walker spawns beside it.
    const car = carRef.current;
    car.x = world.start.x;
    car.z = world.start.z;
    car.heading = world.start.heading;
    car.speed = 0;
    const walker = createWalker({ x: world.spawn.x, z: world.spawn.z, yaw: world.spawn.yaw, pitch: 0 });
    walkerRef.current = walker;
    if (!keysRef.current) keysRef.current = createKeyInput();
    const keys = keysRef.current;
    keys.attach();

    // The car rig: outer group (position + heading) > scale group
    // (registry fit: scale + nose rotY) > lift group (wheels on the
    // ground) > the GLB scene — the EarthSupercar nesting, in plain
    // three.js. The GLB arrives lazily through the loader below.
    const carGroup = new THREE.Group();
    const scaleGroup = new THREE.Group();
    const liftGroup = new THREE.Group();
    carGroup.add(scaleGroup);
    scaleGroup.add(liftGroup);
    carGroup.position.set(car.x, 0, car.z);
    carGroup.rotation.y = car.heading;
    scene.add(carGroup);
    carGroupRef.current = carGroup;
    carRigRef.current = { scaleGroup, liftGroup };
    let carAttached = false;
    const attachCarModel = (model) => {
      if (!model || !model.scene || carAttached) return;
      carAttached = true;
      scaleGroup.scale.setScalar(model.scale);
      scaleGroup.rotation.y = model.rotY;
      liftGroup.position.y = model.liftY;
      liftGroup.add(model.scene);
    };
    attachCarModel(getVehicleModel(CAR_ID));
    const unsubscribeCar = subscribeVehicleModel(({ id, model }) => {
      if (id === CAR_ID) attachCarModel(model);
    });
    ensureVehicleModel(CAR_ID);

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      const fwd = clamp01((keys ? keys.state.fwd : 0) + joyRef.current.y);
      const strafe = clamp01((keys ? keys.state.strafe : 0) + joyRef.current.x);

      if (drivingRef.current && tuning) {
        // ——— Driving: joystick fwd = throttle/brake, strafe = steering.
        // Speed follows the registry tuning; the turn rate scales with
        // speed and flips in reverse, so the car never turns on the spot.
        if (fwd > 0) {
          car.speed += tuning.accel * fwd * dt;
        } else if (fwd < 0) {
          if (car.speed > 0) car.speed += fwd * tuning.brakeRate * dt;
          else car.speed += fwd * tuning.accel * 0.4 * dt;
        } else if (car.speed !== 0) {
          const drag = tuning.accel * COAST_FRACTION * dt;
          car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), drag);
        }
        const reverseCap = tuning.maxSpeed * REVERSE_FRACTION;
        car.speed = Math.max(-reverseCap, Math.min(tuning.maxSpeed, car.speed));
        const speedFactor = Math.min(1, Math.abs(car.speed) / tuning.maxSpeed);
        const steerSign = car.speed === 0 ? 0 : Math.sign(car.speed);
        car.heading -= strafe * tuning.turnRate * speedFactor * steerSign * dt;
        car.x += Math.sin(car.heading) * car.speed * dt;
        car.z += Math.cos(car.heading) * car.speed * dt;
        // Solid structures: the car goes around poles and trees,
        // never through them. No bounds — off-road onto snow is fine.
        resolveColliders(car, world.colliders);
        carGroup.position.set(car.x, 0, car.z);
        carGroup.rotation.y = car.heading;
        // Chase camera: behind and above the car, looking forward.
        // Drag to look around; the view eases back to behind the car
        // when the drag ends (the shared recenter math).
        if (!lookDownRef.current) {
          lookOffsetRef.current = recenterLookOffset(lookOffsetRef.current, dt);
        }
        const off = lookOffsetRef.current;
        const camAngle = car.heading + off.yaw;
        camera.position.set(
          car.x - Math.sin(camAngle) * CHASE_DIST,
          CHASE_HEIGHT,
          car.z - Math.cos(camAngle) * CHASE_DIST,
        );
        camera.lookAt(
          car.x + Math.sin(camAngle) * 10,
          1.4 + off.pitch * 6,
          car.z + Math.cos(camAngle) * 10,
        );
        // Speed readout, in km/h from the registry's own numbers
        // (top speed at boost top, scaled down to this speed).
        if (vehicle) {
          const kmh = Math.round(Math.abs(car.speed) * 3.6); // honest m/s, cap 16 = 58 km/h
          if (kmh !== speedKmhRef.current) {
            speedKmhRef.current = kmh;
            setSpeedKmh(kmh);
          }
        }
      } else {
        // ——— Walking: the shared walker, around the start area.
        stepWalker(walker, { fwd, strafe, sprint: keys ? keys.state.sprint : false, jump: false }, dt, {
          groundHeight: world.groundHeight,
          colliders: world.colliders,
        });
        const eye = walkerCamera(walker);
        camera.position.set(eye.x, eye.y, eye.z);
        camera.rotation.set(walker.pitch, walker.yaw, 0);
        // The return portal (only while walking — never while
        // driving): walk into the green FORTRESS portal in the
        // infield and travel back to the Fortress of Solitude.
        if (!returningRef.current && Date.now() > portalGraceUntilRef.current && world.returnPortal
          && isWithinReturnPortal(walker.pos.x, walker.pos.z, world.returnPortal)) {
          returningRef.current = true;
          router.push('/fortress-of-solitude');
        }
        const near = Math.hypot(walker.pos.x - car.x, walker.pos.z - car.z) < ENTER_RANGE;
        if (near !== nearCarRef.current) {
          nearCarRef.current = near;
          setNearCar(near);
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

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      unsubscribeCar();
      keys.detach();
      try { world.dispose(); } catch { /* noop */ }
      scene.remove(carGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      // walkerRef keeps the last walker for the persistence save.
      carGroupRef.current = null;
      carRigRef.current = null;
    };
  }, []);


  // Spawn persistence + return-to-base: resume where you left —
  // walker and car together (the pose is the car's while driving,
  // the walker's on foot; a restore parks the car at the pose and
  // stands the walker there). BASE is the start line spawn.
  // Declared after the scene effect so the restore lands live.
  useWorldPersistence({
    key: 'christmas-light-drive', route: '/christmas-light-drive',
    label: 'Christmas Light Drive start',
    base: { x: DRIVE_SPAWN.x, y: 0, z: DRIVE_SPAWN.z, yaw: DRIVE_SPAWN.yaw, pitch: 0 },
    canReturn: () => !!walkerRef.current && !drivingRef.current,
    getPose: () => {
      if (drivingRef.current) {
        const car = carRef.current;
        // Car heading -> walker yaw (forward conventions differ by PI).
        return { x: car.x, y: 0, z: car.z, yaw: car.heading + Math.PI, pitch: 0 };
      }
      const w = walkerRef.current;
      return w
        ? { x: w.pos.x, y: w.pos.y || 0, z: w.pos.z, yaw: w.yaw, pitch: w.pitch || 0 }
        : { x: DRIVE_SPAWN.x, y: 0, z: DRIVE_SPAWN.z, yaw: DRIVE_SPAWN.yaw, pitch: 0 };
    },
    setPose: (pose, meta) => {
      const w = walkerRef.current;
      if (!w || drivingRef.current) return;
      const atBase = meta && meta.source === 'base';
      w.pos.x = pose.x; w.pos.z = pose.z; w.yaw = pose.yaw; w.pitch = pose.pitch || 0;
      w.jumpY = 0; w.jumpV = 0; w.grounded = true;
      // The car comes with you: parked at the start line for BASE,
      // else beside the restored pose facing the pose's way.
      const car = carRef.current;
      if (atBase) {
        car.x = DRIVE_START.x; car.z = DRIVE_START.z; car.heading = DRIVE_START.heading;
      } else {
        car.x = pose.x - Math.cos(pose.yaw) * 3.5;
        car.z = pose.z + Math.sin(pose.yaw) * 3.5;
        car.heading = pose.yaw - Math.PI;
      }
      car.speed = 0;
      if (carGroupRef.current) {
        carGroupRef.current.position.set(car.x, 0, car.z);
        carGroupRef.current.rotation.y = car.heading;
      }
      portalGraceUntilRef.current = Date.now() + 3000;
    },
  });

  // Drag-look (universal controls): a drag turns the view. While
  // driving it orbits the chase camera (recentered on release);
  // while walking it turns the walker's view.
  const handlePointerDown = (e) => {
    lookDownRef.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* noop */ }
    lastLookPos.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerMove = (e) => {
    if (!lookDownRef.current) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) + Math.abs(dy) === 0) return;
    if (drivingRef.current) {
      const off = lookOffsetRef.current;
      off.yaw -= dx * LOOK_SENS;
      off.pitch -= dy * LOOK_SENS;
      if (off.pitch > 0.6) off.pitch = 0.6;
      if (off.pitch < -0.6) off.pitch = -0.6;
    } else if (walkerRef.current) {
      applyLook(walkerRef.current, dx, dy);
    }
  };
  const handlePointerUp = () => {
    lookDownRef.current = false;
  };

  const handleEnter = () => {
    if (drivingRef.current) return;
    lookOffsetRef.current = { yaw: 0, pitch: 0 };
    setDrivingBoth(true);
  };
  const handleDismount = () => {
    const car = carRef.current;
    const walker = walkerRef.current;
    if (!walker) return;
    // Step out on the car's right, facing the way it faces.
    walker.pos.x = car.x - Math.cos(car.heading) * 3.5;
    walker.pos.z = car.z + Math.sin(car.heading) * 3.5;
    walker.yaw = car.heading + Math.PI;
    walker.pitch = 0;
    walker.jumpY = 0;
    walker.jumpV = 0;
    walker.grounded = true;
    car.speed = 0;
    setDrivingBoth(false);
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0a1a3a]">
      {/* Back home sits below the browser-chrome zone (top 76), never
          under the floating Search pill — the unpositioned in-flow
          button used to hide under the controls overlay. */}
      <div className="fixed left-3.5 top-[76px] z-30 flex gap-2">
        <a href="/fortress-of-solitude" aria-label="Back to the Fortress" title="Back to the Fortress"
          className="flex h-14 w-14 items-center justify-center rounded-full border border-[#ffe066] bg-black/70 text-[10px] font-bold text-[#ffe066]">BACK</a>
        <button type="button" aria-label="Info" title="Info"
          onClick={() => { setShowInfo(true); setTimeout(() => setShowInfo(false), 7000); }}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-[#ffe066] bg-black/70 text-[10px] font-bold text-[#ffe066]">INFO</button>
      </div>
      {showInfo && <div role="status" className="fixed left-1/2 top-[140px] z-30 w-[min(92vw,360px)] -translate-x-1/2 rounded-2xl bg-black/85 p-4 text-center text-sm text-white">
        Joystick to walk or drive, drag to look and the view eases back, near the car tap ENTER, DISMOUNT to get out, green portal returns to the Fortress.</div>}
      <div
        ref={containerRef}
        className="absolute inset-0 z-0" style={{ touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      {/* Speed readout — only while driving. */}
      {driving && (
        <div role="status"
          style={{
            position: 'absolute', left: '50%', top: 56, transform: 'translateX(-50%)',
            zIndex: 8, background: 'rgba(0,0,0,0.65)', border: '1px solid #ffe066',
            borderRadius: 999, padding: '7px 14px', fontSize: 12, letterSpacing: 1,
            color: '#ffe066', whiteSpace: 'nowrap', pointerEvents: 'none',
          }}>
          {speedKmh} km/h
        </div>
      )}
      {/* Universal controls core: joystick to walk or drive, drag to
          look. No JUMP (the drive is the point), no FIRE, backpack
          or merchant — the drive has none of those. */}
      <ControlsCore
        world="christmas-light-drive"
        accent="#ffe066"
        onMove={(x, y) => { joyRef.current = { x, y }; }}
        onJump={undefined}
        onFire={undefined}
        onOpenBackpack={undefined}
        onOpenMerchant={undefined}
        hp={undefined}
        orbs={undefined}
        hint="Joystick to walk · drag to look · near the car, tap ENTER to drive"
        fullscreen={undefined}
        onToggleFullscreen={undefined}
        columnBottom={undefined}
        topOffsetPx={116}
      >
        {/* ENTER — only on foot, near the parked car. Bottom 168, the
            Fortress gravity orb's slot: it clears the site-wide
            Concourse orb's home, so the tap always lands. Fires on
            pointerdown, the press-action pattern JUMP uses. */}
        {!driving && nearCar && (
          <OrbButton
            fn="mount"
            accent="#ffe066"
            size={56}
            ariaLabel="Get in the car and drive"
            title="Get in and drive"
            onPointerDown={handleEnter}
            style={{ position: 'absolute', right: 14, bottom: 'calc(168px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <OrbLabel>ENTER</OrbLabel>
          </OrbButton>
        )}
        {/* DISMOUNT — only while driving, same slot. No DISMISS orb
            while driving (standing vehicle rule: DISMOUNT stays). */}
        {driving && (
          <OrbButton
            fn="dismount"
            accent="#ffe066"
            size={68}
            ariaLabel="Get out of the car"
            title="Get out of the car"
            onPointerDown={handleDismount}
            style={{ position: 'absolute', right: 14, bottom: 'calc(168px + env(safe-area-inset-bottom))', zIndex: 7, pointerEvents: 'auto' }}
          >
            <OrbLabel>DISMOUNT</OrbLabel>
          </OrbButton>
        )}
      </ControlsCore>
    </div>
  );
}
