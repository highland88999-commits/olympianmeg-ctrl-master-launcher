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
import { createWalker, stepWalker, applyLook, walkerCamera, resolveColliders } from '@/lib/world/walk-controls';
import { createKeyInput } from '@/lib/world/walk-input';
import { buildChristmasLightDriveWorld, DRIVE_START, DRIVE_SPAWN } from '@/components/christmas-light-drive/ChristmasLightDriveWorld';
import { isWithinReturnPortal } from '@/lib/fortress/return-portal';
import { ensureVehicleModel, subscribeVehicleModel, getVehicleModel } from '@/lib/earth/vehicle-model';
import { recenterLookOffset } from '@/lib/planet-walker';
import { driveInput, stepCar, chaseCamera, applyDriveDrag, speedKmh as speedKmhOf } from '@/lib/christmas-light-drive/controls';
import { wireDriveWrap, driveWrap } from '@/lib/christmas-light-drive/wraps';
import { CHARACTERS } from '@/lib/characters/roster';
import { supabase } from '@/lib/supabase';
import { LANDING_CHARACTER_KEY } from '@/lib/fintrac-explanation';

/** The car Merlin asked for does not exist; the house supercar does. */
const CAR_ID = 'wedge-supercar';
/** ENTER is offered this close to the parked car, in world units. */
const ENTER_RANGE = 9;

// Circular badge from a character preview PNG (previews are
// RGB-on-black, no alpha — feathered circular clip, the Quidditch
// rider treatment) so the chosen hub character rides as the driver.
function makeCharacterTexture(img) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.save();
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
  g.clip();
  const scale = Math.max(S / img.width, S / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
  g.restore();
  g.globalCompositeOperation = 'destination-in';
  const feather = g.createRadialGradient(S / 2, S / 2, S / 2 - 26, S / 2, S / 2, S / 2);
  feather.addColorStop(0, 'rgba(0,0,0,1)');
  feather.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = feather;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
  const [characterPreview, setCharacterPreview] = useState(null);
  const driverRef = useRef(null);
  const wheelRef = useRef(null);
  const badgeRef = useRef(null);
  const steerRef = useRef(0);

  const setDrivingBoth = (v) => {
    drivingRef.current = v;
    setDriving(v);
    if (driverRef.current) {
      driverRef.current.visible = v;
      (driverRef.current.userData.hands || []).forEach((h) => { h.visible = v; });
    }
  };

  // The user's chosen hub character is the driver (Merlin Dec 16):
  // device profile mirror first, then account prefs (Quidditch chain).
  useEffect(() => {
    (async () => {
      try {
        const lsId = window.localStorage.getItem('olympus.profileCharacterId');
        const lsChar = CHARACTERS.find((c) => c.id === lsId);
        if (lsChar) { setCharacterPreview(lsChar.preview); return; }
      } catch { /* fall through to account prefs */ }
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session && session.access_token;
        if (!token) return;
        const res = await fetch('/api/ui-state', {
          headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
        });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        const prefs = (body && body.preferences) || {};
        const character = CHARACTERS.find((c) => c.id === prefs[LANDING_CHARACTER_KEY]) || null;
        if (character) setCharacterPreview(character.preview);
      } catch { /* badge stays hidden, driver figure still sits */ }
    })();
  }, []);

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

    // ——— The driver (Merlin Dec 16): the user character sits in the
    // driver seat, hands on the wheel. Seat + wheel live in the car
    // always; the seated figure (Christmas coat, chosen-character
    // badge at the head) appears on ENTER and the wheel + hands turn
    // with the steering. Local car space: nose +z, driver seat left
    // (+x when facing +z). Wraps: driver-seat / steering-wheel /
    // driver-coat from the evening bundle, plain colours meanwhile.
    const wrapLoader = new THREE.TextureLoader();
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x7a1420, roughness: 0.8 });
    wireDriveWrap(THREE, wrapLoader, seatMat, 'driver-seat');
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.55, emissive: 0x664411, emissiveIntensity: 0.35 });
    wireDriveWrap(THREE, wrapLoader, wheelMat, 'steering-wheel');
    const coatMat = new THREE.MeshStandardMaterial({ color: 0xc01824, roughness: 0.85, emissive: 0x550a10, emissiveIntensity: 0.5 });
    wireDriveWrap(THREE, wrapLoader, coatMat, 'driver-coat');
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8b48c, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0x666666, emissiveIntensity: 0.4 });
    const cockpit = new THREE.Group();
    carGroup.add(cockpit);
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.55), seatMat);
    seatBase.position.set(0.42, 0.48, -0.15);
    cockpit.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.85, 0.14), seatMat);
    seatBack.position.set(0.42, 0.92, -0.45);
    seatBack.rotation.x = -0.16;
    cockpit.add(seatBack);
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0.42, 0.88, 0.38);
    wheelGroup.rotation.x = -0.42;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 10, 28), wheelMat);
    wheelGroup.add(wheel);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.04), wheelMat);
    wheelGroup.add(spoke);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 8), wheelMat);
    column.rotation.x = Math.PI / 2 - 0.42;
    column.position.set(0.42, 0.8, 0.55);
    cockpit.add(column);
    cockpit.add(wheelGroup);
    wheelRef.current = wheelGroup;
    const driver = new THREE.Group();
    driver.visible = drivingRef.current;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 6, 12), coatMat);
    torso.position.set(0.42, 0.92, -0.22);
    torso.rotation.x = 0.14;
    driver.add(torso);
    const furTrim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 18), trimMat);
    furTrim.position.set(0.42, 1.18, -0.18);
    furTrim.rotation.x = Math.PI / 2.3;
    driver.add(furTrim);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skinMat);
    head.position.set(0.42, 1.38, -0.16);
    driver.add(head);
    const santaHat = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.34, 14), coatMat);
    santaHat.position.set(0.42, 1.6, -0.18);
    santaHat.rotation.z = 0.25;
    driver.add(santaHat);
    const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 18), trimMat);
    hatTrim.position.set(0.42, 1.5, -0.17);
    hatTrim.rotation.x = Math.PI / 2;
    driver.add(hatTrim);
    // Legs bent in the seat, feet toward the pedals.
    for (const sx of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), coatMat);
      thigh.position.set(0.42 + sx * 0.14, 0.56, 0.05);
      thigh.rotation.x = Math.PI / 2.15;
      driver.add(thigh);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 8), coatMat);
      shin.position.set(0.42 + sx * 0.14, 0.34, 0.3);
      shin.rotation.x = 0.35;
      driver.add(shin);
    }
    // Arms reaching to the wheel, hands ON the rim — forearms and
    // hands ride in the wheel group so they turn with the steering.
    for (const sx of [-1, 1]) {
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 4, 8), coatMat);
      upper.position.set(0.42 + sx * 0.26, 1.02, -0.02);
      upper.rotation.x = 1.05;
      upper.rotation.z = sx * 0.3;
      driver.add(upper);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skinMat);
      hand.position.set(sx * 0.21, 0.02, 0.01);
      wheelGroup.add(hand);
      hand.visible = drivingRef.current;
      if (!driverRef.current) driverRef.current = driver;
      (driverRef.current.userData.hands = driverRef.current.userData.hands || []).push(hand);
    }
    const badge = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    badge.scale.set(0.52, 0.52, 1);
    badge.position.set(0.42, 1.95, -0.16);
    badge.visible = false;
    driver.add(badge);
    badgeRef.current = badge;
    cockpit.add(driver);
    driverRef.current = driver;

    let rafId = 0;
    let lastT = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      const input = driveInput(keys ? keys.state : null, joyRef.current);
      const { fwd, strafe } = input;

      if (drivingRef.current) {
        // ——— Driving, TRUE direction (lib/christmas-light-drive/
        // controls.js, pinned by tests): joystick/keyboard right
        // steers right on screen, up is throttle, down brake/reverse.
        stepCar(car, input, dt);
        // Wheel + hands turn with the steering (right = clockwise
        // seen by the driver behind the wheel).
        steerRef.current += ((-strafe * 0.75) - steerRef.current) * Math.min(1, dt * 10);
        if (wheelRef.current) wheelRef.current.rotation.z = steerRef.current;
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
        const cam = chaseCamera(car, lookOffsetRef.current);
        camera.position.set(cam.position.x, cam.position.y, cam.position.z);
        camera.lookAt(cam.lookAt.x, cam.lookAt.y, cam.lookAt.z);
        const kmh = speedKmhOf(car); // honest km/h, cap 16 m/s = 58
        if (kmh !== speedKmhRef.current) {
          speedKmhRef.current = kmh;
          setSpeedKmh(kmh);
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


  // Chosen hub character badge on the driver once the preview lands.
  useEffect(() => {
    if (!characterPreview) return;
    const img = new Image();
    img.onload = () => {
      try {
        const badge = badgeRef.current;
        if (!badge) return;
        badge.material.map = makeCharacterTexture(img);
        badge.material.needsUpdate = true;
        badge.visible = true;
      } catch { /* driver figure stands without the badge */ }
    };
    img.onerror = () => { /* badge stays hidden */ };
    img.src = characterPreview;
  }, [characterPreview]);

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
      // Drag right looks right, drag down looks down (controls.js).
      applyDriveDrag(lookOffsetRef.current, dx, dy);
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
    <div className="fixed inset-0 select-none overflow-hidden bg-[#0a1a3a]"
      style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      onContextMenu={(e) => e.preventDefault()}>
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
      {showInfo && <div role="status" className="fixed left-1/2 top-[140px] z-30 flex h-[min(82vw,300px)] w-[min(82vw,300px)] -translate-x-1/2 items-center justify-center rounded-full border border-[#ffe066] bg-black/85 p-10 text-center text-sm text-white">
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
        <div role="status" aria-label={`Speed ${speedKmh} kilometres per hour`}
          style={{
            position: 'absolute', left: '50%', top: 76, transform: 'translateX(-50%)',
            zIndex: 8, width: 84, height: 84, borderRadius: '50%',
            background: `rgba(0,0,0,0.72) url(${driveWrap('speed-orb').path}) center/cover`,
            border: '2px solid #ffe066', color: '#ffffff',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            pointerEvents: 'none', fontVariantNumeric: 'tabular-nums',
          }}>
          <span style={{ fontSize: 30, fontWeight: 900, lineHeight: 1 }}>{speedKmh}</span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1, color: '#ffe066' }}>km/h</span>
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
        hint={undefined}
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
