'use client';

// HomeScene: the hub's 3D orbit scene, code-split out of app/page.jsx via
// next/dynamic (ssr:false) so the heavy three.js stack (fiber, drei,
// postprocessing, three) and every god panel only load for the 3D hub.
// Scene, markup, ad inventory (tower panels: Merlin's native stake.com slot
// plus the rotating billboard partner inventory), and camera logic are
// byte-identical to the inline version — this is a pure code-split.
import { useState, useEffect, useRef, useMemo, useCallback, Suspense, Component, cloneElement, isValidElement } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useRouter } from 'next/navigation';
import GodOrbitRings from './GodOrbitRings';
import HubMessages from './hub/HubMessages';
import { texturePath } from '@/lib/textures/catalog';
import { useHubWrapTextures, wrapTextureForHub } from './hub/hubTextures';
import HubPortals from './HubPortals';
import VanGoghText from './VanGoghText';
import NexusEarth from './NexusEarth';
// The Oblivion countdown cube (Merlin's canon, Nov 19 ~00:16):
// while Earth is gone, this cube floats where the globe was.
import OblivionTimerCube from './hub/OblivionTimerCube';
import { MarsRealmContent } from './mars/MarsScene';
import { PlanetRealmContent } from './planets/PlanetRealmContent';
import HubMoon from './HubMoon';
import AsteroidField from './AsteroidField';
import HubTieFlight from './HubTieFlight';
import HubStars from './HubStars';
import Baseball from './hub-baseball/Baseball';
import BaseballController, { flightVec3 } from './hub-baseball/BaseballController';
import { PLATE_VIEW_POS, PLATE_VIEW_LOOKAT } from '../lib/hub-baseball/placement';
import { HUB_LANDING_POS, HUB_LANDING_LOOKAT, HUB_LANDING_FOV } from '../lib/hub-landing-spot';
import { venusPortViewSpot } from '../lib/hub-venus-port-view';
import NavBeacons from './NavBeacons';
import EarthFlightController from './EarthFlightController';
import { ORBIT_CENTER, EARTH_CENTER, EARTH_RADIUS, GOD_BANDS, MARS_CENTER, MARS_RADIUS, PLANETS, SYSTEM_RING_RADII, SYSTEM_RING_TILTS, BIKE_PARK_POS, RIDER_OFFSET, BIKE_LOOK_AHEAD } from '../lib/god-orbits';
import { useMilesVaultSurfaceTexture, installMilesVaultPixelation } from '../lib/miles-vault/surface';
import { SUN_CENTER } from '../lib/omega-arch';
import { SUN_BASE_TRIGGER_RADIUS, pullEasedProgress, sunBaseExitSpawn, exitEasedProgress } from '../lib/sun-base';
import { FREE_FLY_SPEED, BIKE_TUNING } from '../lib/hub-layout';
import { registerCollider, unregisterCollider, resolveFlightCollision } from '../lib/hub-collision';
import { createBikeFlightState, stepBikeFlight, rotateOffsetByYaw, bikeForward } from '../lib/bike-flight';
import { GLIDER_TUNING, createGliderFlightState, stepGliderFlight } from '../lib/hub-glider-flight';
import { summonGlider, dismountGlider, GLIDER_SPAWN_AHEAD } from '../lib/hub-glider';
import { GLIDER_CAM_FOLLOW_DIST, gliderCameraPose, gliderBobY, bankAngleAt, followDistanceAt, speedFraction } from '../lib/hub-glider-camera';
import { buildHubGlider, disposeHubGlider } from '../lib/hub-glider/meshes';
import { resolveSurfaceCharacterId, getEmbodiment } from '../lib/characters/embodiment';
import { recenterLookOffset } from '../lib/planet-walker';
import { dismountPosition, DISMOUNT_EYE } from '../lib/rider-state';
import { flightAxisMove, bikeAxisInput } from '../lib/flight-axis';
import { ANGLE_VIEW_BASE_SPEED, ANGLE_VIEW_SPEED_MULT, angleViewTarget, angleViewStep, angleViewYawPitch, angleViewHasInput, angleViewHomeTarget, angleViewEaseFactor, angleViewToggleLeg, hubHomeTarget } from '../lib/hub-angle-view';
import { treeVisible } from '../lib/seasonal/seasons';
import { angledGarlandTransform, garlandRingPosition, alternateBlinkFactor, GARLAND_BAUBLE_COUNT, GARLAND_LIGHT_COUNT } from '../lib/seasonal/hub-christmas-fx';
import SeasonalDecor, { SeasonToast, TrophyOverlay } from './SeasonalDecor';
import { applyCoverFit } from '../lib/texture-fit';
import { userPlanetDescriptor } from '../lib/communiverse/spiral';
import { GOD_TOWER_SPOTS } from '../lib/home-positions';
import { probeWebGL, resetWebGLProbeCache, diagnoseWebGL } from '../lib/webgl-support';
import { fireHubLoaded } from '../lib/hub-loaded';
import { panelsForTower, billboardNumberFor } from '../lib/tower-panels';
import { manifestToOverrides, applyOverridesToTowerPanels } from '../lib/billboards/overrides';
import { dropPausedOverrides } from '../lib/billboards/subscriptions';
import { applyOmegaHouseDefault } from '../lib/billboards/omega-house';
import GodTower, { preloadHubPanelVideos, releasePanelVideoLoad } from './GodTower';
// Streaming drones (Merlin, Dec 6, 2026): the 4-drone swarm above the
// walker in the hub + the tap-open service panel (DOM overlay).
import DroneSwarm from './drones/DroneSwarm';
import NanoSwarm from './nano/NanoSwarm';
import NanoProgressOverlay from './nano/NanoProgressOverlay';
import { NANO_DURATION_MS } from '../lib/nano-loading';
import { recordHubBoot } from '../lib/hub-reload-guard';
import DronePanel from './drones/DronePanel';
import { createFeedState, setFeedAngle, lockFeedAngle, unlockFeedAngle } from '../lib/drones/drone-agent';
// OmegaHubGate + Earth2HubGate imports retired 2026-10-31 (Merlin):
// both portals were unmounted from hub space — the Omega portal now
// lives in the Earth chooser street light, Earth 2 via the chooser.
import VanGoghSky from './VanGoghSky';
import { setVanGoghActive, VANGOGH_BODY_CLASS } from '../lib/vangogh';
import { resolveUiSettings, readUiSettingsCache, UI_SETTINGS_EVENT } from '../lib/ui-settings';
import { planetMaps, spotSwirlTexture, GREAT_RED_SPOT_UV, spotAnchorOnSphere } from '../lib/planet-cgi/textures';
import { bandFlowOffset, spinAngle, lightningFlash } from '../lib/planet-cgi/motion';
// SHIPS part (Blade Runner / spacecraft push, Merlin Dec 6, 2026):
// the Venus port — the premade base off Venus where ships are built.
import VenusPort from './ships/VenusPort';
// SHIPS part (ships foundation, Merlin Dec 7, 2026): the dock —
// the three ships parked near the Venus Port platform.
import ShipsDock from './ships/ShipsDock';
// SHIPS part (ship interior mount, Merlin Dec 8, 2026): the mount
// math (airlock portals, interior step, fade) + the platform
// position (the airlock portals are computed from the same inputs
// ShipsDock uses, so the frames sit exactly on the rendered ships).
import {
  SHIP_INTERIOR_POCKET,
  SHIP_INTERIOR_PRELOAD_M,
  SHIP_INTERIOR_CACHE_S,
  SHIP_INTERIOR_WALK_SPEED_M_S,
  SHIP_INTERIOR_EYE_HEIGHT_M,
  shipAirlockPortals,
  shipAirlockCrossing,
  shipExitCrossing,
  shipInteriorEntry,
  shipCockpitEntry,
  interiorIdForDockShip,
  shipInteriorExitFrame,
  stepShipInterior,
  startShipFade,
} from '../lib/ships/mount';
import { loadFleet, FLEET_CHANGED_EVENT } from '../lib/ships/fleet';
import { visibleDockLayout, visibleDockShipIds, spacePortAnchor, platformAirlockPortal } from '../lib/ships/venus-port';
import { PLANET_GLOW_SHELL_SCALE, PLANET_SURFACE_EMISSIVE_INTENSITY, VENUS_RAINBOW_RING } from '../lib/ships/glow';
import { GlowDistanceDriver, useDistanceGlowMaterial } from './GlowDistanceDriver';
import PlanetBeacon from './PlanetBeacon';
import { sunColorScale, AMBIENT_FLOOR } from '../lib/glow-distance';
import { venusPortPlatformPosition } from './ships/VenusPort';
import HubTouchGlow, { dispatchHubTouch } from './hub/HubTouchGlow';
import { HUB_SPAWN_POS, HUB_SPAWN_LOOKAT, ORBIT_LOCK_SPIN, hubOrbitState, rotateAboutHub, hubNormalStick, orbitLockBrokenBy, nearestPortWithin, SPAWN_LEVER_POS, SPAWN_LEVER_LABEL, spawnLeverAngle, spawnLeverStateLabel, pullSpawnLever } from '../lib/hub-spawn-orbit';
import { spacePortPlatformPosition } from '../lib/ships/venus-port';
import { ORBIT_CENTER as HUB_CENTER } from '../lib/god-orbits';

function OrbitPortsGroup({ children }) {
  const ref = useRef();
  useFrame(() => { if (ref.current) ref.current.rotation.y = hubOrbitState.angle; });
  return (
    <group position={[HUB_CENTER.x, HUB_CENTER.y, HUB_CENTER.z]}>
      <group ref={ref}>
        <group position={[-HUB_CENTER.x, -HUB_CENTER.y, -HUB_CENTER.z]}>{children}</group>
      </group>
    </group>
  );
}

// SPAWN LEVER (Merlin Dec 20 2026): physical lever at the hub spawn
// point, ahead-right-below the spawn camera, riding the orbit group
// with the Venus ports. Down + green = ORBIT LOCKED (the entry
// state: just off the hub, facing centre, Venus Port 1); up + amber
// = FREE ROAM. Tap pulls it either way — same shared lock the first
// joystick input breaks and the RE-LOCK orb restores near a port.
function SpawnLever() {
  const armRef = useRef();
  const knobRef = useRef();
  const [locked, setLocked] = useState(hubOrbitState.locked);
  useEffect(() => {
    const onOrbit = (e) => setLocked(!!(e.detail && e.detail.locked));
    window.addEventListener('olympus:orbit-lock', onOrbit);
    return () => window.removeEventListener('olympus:orbit-lock', onOrbit);
  }, []);
  useFrame((state, delta) => {
    const target = spawnLeverAngle(hubOrbitState.locked);
    if (armRef.current) {
      const cur = armRef.current.rotation.z;
      armRef.current.rotation.z = cur + (target - cur) * Math.min(1, delta * 7);
    }
    if (knobRef.current) {
      const pulse = 1.6 + Math.sin(state.clock.elapsedTime * 2.4) * 0.5;
      knobRef.current.emissiveIntensity = pulse;
    }
  });
  const pull = (e) => {
    if (e.delta > 10) return; // drag-look, not a tap
    e.stopPropagation();
    if (e.point) dispatchHubTouch(e.point);
    const nowLocked = pullSpawnLever();
    setLocked(nowLocked);
    window.dispatchEvent(new CustomEvent('olympus:orbit-lock', {
      detail: { locked: nowLocked, nearPort: null },
    }));
  };
  const knobColor = locked ? '#34d399' : '#fbbf24';
  return (
    <group position={SPAWN_LEVER_POS}>
      {/* pedestal + slot plate */}
      <mesh position={[0, -7, 0]}>
        <cylinderGeometry args={[4.6, 6.2, 5, 24]} />
        <meshStandardMaterial color="#1c2433" metalness={0.85} roughness={0.3} emissive="#0b2a3a" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0, -4.2, 0]}>
        <boxGeometry args={[3.2, 1.6, 9]} />
        <meshStandardMaterial color="#2b3648" metalness={0.9} roughness={0.25} emissive="#123" emissiveIntensity={0.6} />
      </mesh>
      {/* glowing state ring on the pedestal */}
      <mesh position={[0, -4.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.4, 0.32, 10, 40]} />
        <meshStandardMaterial color={knobColor} emissive={knobColor} emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      {/* the arm: pivots at the slot, knob on top */}
      <group ref={armRef} position={[0, -3.6, 0]} rotation={[0, 0, spawnLeverAngle(true)]}>
        <mesh position={[0, 5.2, 0]}>
          <cylinderGeometry args={[0.55, 0.7, 10.4, 14]} />
          <meshStandardMaterial color="#c7d2e0" metalness={0.95} roughness={0.18} />
        </mesh>
        <mesh position={[0, 11.2, 0]}>
          <sphereGeometry args={[2.15, 24, 18]} />
          <meshStandardMaterial ref={knobRef} color={knobColor} emissive={knobColor} emissiveIntensity={1.8} toneMapped={false} roughness={0.25} />
        </mesh>
      </group>
      {/* generous invisible tap target */}
      <mesh onClick={pull}>
        <sphereGeometry args={[10, 12, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Billboard position={[0, 17.5, 0]}>
        <VanGoghText fontSize={2.6} color="#ffe9b0" letterSpacing={0.22} fontWeight="bold">
          {SPAWN_LEVER_LABEL}
        </VanGoghText>
      </Billboard>
      <Billboard position={[0, 13.8, 0]}>
        <VanGoghText fontSize={1.7} color={knobColor} letterSpacing={0.3} fontWeight="bold">
          {spawnLeverStateLabel(locked)}
        </VanGoghText>
      </Billboard>
    </group>
  );
}

function MarsBackground({ onSelect }) {
  const marsRef = useRef();
  const marsMatRef = useRef();
  // GLOW RULE (Merlin, Dec 8): the Mars surface brightens with
  // distance, up to the one unified maximum.
  useDistanceGlowMaterial(marsMatRef, marsRef);
  useFrame((state, delta) => { if (marsRef.current) marsRef.current.rotation.y += delta * 0.05; });
  // The real Mars map (Merlin's graphic, 2026-10-21) re-skins the
  // planet; the flat rust color stays as the pre-load fallback and is
  // dropped the moment the texture lands (a map multiplies the color,
  // so a loaded map renders against white).
  const [marsMap, setMarsMap] = useState(null);
  useEffect(() => {
    let live = true;
    new THREE.TextureLoader().load('/planets/mars.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      if (live) setMarsMap(tex);
    });
    return () => { live = false; };
  }, []);
  
  // Mars rides the far side of the satellites (Merlin, 2026-10-20):
  // the whole planetary system expanded outward from ORBIT_CENTER by
  // 1.5× and Mars grew 1.5× with it — group position
  // ORBIT_CENTER + 1.5×([-105, 68, -150] − ORBIT_CENTER), sphere
  // 30 → 45. Expansion pass later that day: the offset from
  // ORBIT_CENTER scaled another 1.5× (size unchanged) so the planets
  // stay beyond the doubled satellites and the pushed-out towers.
  // Position + radius read MARS_CENTER / MARS_RADIUS (lib/god-orbits.js)
  // — the single source of truth that also feeds its collider in
  // StaticColliders and the Mars-centered SYSTEM RINGS, so the three
  // can never drift apart. Earth stays exactly where it is.
  // Clickable (Merlin, 2026-10-21): tapping the hub's Mars body opens
  // the Mars chooser (Merlin, 2026-11-15 — Mars 1 or Mars 2, the same
  // menu Earth got); Mars 1 dives INTO the planet — the seeded surface
  // renders inside this same Canvas (MarsRealmContent at the origin,
  // appState 'mars_surface'), mirroring how clicking Earth begins the
  // dive. onSelect is gated by the parent to hub_freeroam (same gate
  // as NexusEarth's onSelect); the handler sits on the group so both
  // the planet mesh and its atmosphere shell deliver the tap.
  return (
    <group
      position={[MARS_CENTER.x, MARS_CENTER.y, MARS_CENTER.z]}
      onClick={onSelect ? (e) => { e.stopPropagation(); onSelect(); } : undefined}
    >
      <mesh ref={marsRef} receiveShadow castShadow>
        <sphereGeometry args={[MARS_RADIUS, 64, 64]} />
        {/* fog={false} (ships/planets glow round, Dec 15, 2026): the
            hub fog was eating Mars like it ate the god planets before
            Dec 9 — emissive + ramp + shell existed, fog came after. */}
        <meshStandardMaterial ref={marsMatRef} map={marsMap || undefined} color={marsMap ? '#ffffff' : '#b33900'} emissiveMap={marsMap || undefined} emissive={marsMap ? '#ffffff' : '#b33900'} emissiveIntensity={PLANET_SURFACE_EMISSIVE_INTENSITY} roughness={0.9} metalness={0.1} fog={false} />
      </mesh>
      {/* Far beacon (Dec 15): tinted the shell's own orange-red
          (vec3(1.0, 0.3, 0.1) below = #ff4d1a). */}
      <PlanetBeacon radius={MARS_RADIUS} color="#ff4d1a" />

      <pointLight color="#ff4500" intensity={0.8} distance={150} position={[0, 0, 52.5]} />

      <mesh scale={[1.035, 1.035, 1.035]} renderOrder={1}>
        <sphereGeometry args={[MARS_RADIUS, 64, 64]} />
        <shaderMaterial
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          transparent={true}
          depthWrite={false}
          vertexShader={`
            varying vec3 vNormalWorld;
            void main() {
              vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vNormalWorld;
            void main() {
              vec3 cameraDir = normalize(cameraPosition - vNormalWorld);
              float intensity = pow(0.6 - dot(normalize(vNormalWorld), cameraDir), 2.0);
              vec3 atmosphere = vec3(1.0, 0.3, 0.1) * intensity;
              gl_FragColor = vec4(atmosphere, 1.0) * (intensity * 1.5);
            }
          `}
        />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// The outer planets (Merlin, 2026-10-21): eight worlds wrapped in his
// graphics, expanded outward past the existing system — data lives in
// lib/god-orbits.js PLANETS (single source for mesh + collider).
// PlanetBody spins its world on its own axis inside an axial-tilt
// group; Saturn's strip texture becomes its rings via a radial UV
// remap (RingGeometry's stock UVs are planar — the strip's width is
// the radial axis, sampled at v = 0.5).
// ---------------------------------------------------------------------------
// Clickable (Merlin, 2026-10-22 — the Planet Program): tapping a
// planet body in freeroam dives INTO it, exactly like Mars and Earth
// — its seeded surface renders inside this same Canvas
// (PlanetRealmContent at the origin, appState 'planet_surface').
// onSelect is gated by the parent to hub_freeroam and arrives as
// null everywhere else; the handler sits on the outer group so the
// sphere AND Saturn's rings deliver the tap, and hover gets the
// same pointer-cursor affordance the realms' creatures use.
// JUPITER CGI (Merlin, Nov 14, 2026 — "run CGI through all our planets,
// minus Earth 1 & 2"): the hub's Jupiter is a backdrop sphere, so the
// pass lives on that sphere — procedural gas-giant bands that flow, a
// swirling Great Red Spot riding the surface, and storm lightning.
// Center, radius, spin and collider all stay on the PLANETS table
// (lib/god-orbits.js) — this only changes what the sphere looks like.
// All motion is a pure function of the device clock (lib/planet-cgi):
// no stored state, same instant = same frame on every phone.
const JUPITER_BAND_FLOW_RATE = 0.003; // texture-U units/s (full wrap ~5.5 min)
const JUPITER_SPOT_SWIRL_RATE = 0.03; // rad/s — slow storm turn
const JUPITER_SPOT_LIFT = 1.0; // spot plane sits just above the surface (clears depth precision at hub distance)
const JUPITER_SPOT_WIDTH = 22; // ~14° of longitude — the real spot spans ~13°
const JUPITER_SPOT_HEIGHT = 13;
const JUPITER_LIGHTNING_MAX = 260; // peak point-light intensity; distance-capped so it never reaches the hub
const JUPITER_LIGHTNING_SEED = 'jupiter-storms';

// Christmas garland (Merlin, Nov 25, 2026; angled + lit Nov 27, 2026):
// a glowing garland wrapped at an ANGLE around a backdrop planet for
// the season — green torus 1.15x the planet's radius, tilted ~38 deg
// like the interceptor reference frame (f_03: a diagonal band of
// red/gold baubles, bells and warm lights across the planet), with
// alternating red/gold baubles and 28 Christmas lights that blink in
// two alternating groups (warm gold / Interceptor green #00ff88).
// MeshBasicMaterial only: the pieces glow from themselves, no new
// real lights. The lights are one InstancedMesh per planet (one draw
// call); the blink is a per-instance colour update in useFrame.
function PlanetGarland({ planet }) {
  // Christmas garland wraps (Dec 8, 2026): loaded once via useTexture —
  // this renders inside MarsBackground, which sits INSIDE the Suspense
  // boundary, so the hook suspends safely. A missing graphic resolves
  // to null and the piece falls back to its plain colour.
  const garlandTextures = useHubWrapTextures(['christmas-garland.zip']);
  const transform = useMemo(() => angledGarlandTransform(planet.radius), [planet]);
  const baubles = useMemo(() => {
    const out = [];
    for (let i = 0; i < GARLAND_BAUBLE_COUNT; i++) {
      const [x, y, z] = garlandRingPosition(planet.radius, i, GARLAND_BAUBLE_COUNT);
      out.push({
        position: [x, y, z],
        color: i % 2 === 0 ? '#ff2a2a' : '#ffc93c',
      });
    }
    return out;
  }, [planet]);
  const lights = useMemo(() => {
    const out = [];
    for (let i = 0; i < GARLAND_LIGHT_COUNT; i++) {
      // Half-step offset: each light sits between two baubles.
      const [x, y, z] = garlandRingPosition(planet.radius, i + 0.5, GARLAND_LIGHT_COUNT);
      out.push({
        position: [x, y, z],
        group: i % 2,
        hex: i % 2 === 0 ? 0xffd27a : 0x00ff88,
      });
    }
    return out;
  }, [planet]);
  const lightsRef = useRef();
  const blinkColorRef = useRef(null);
  useEffect(() => {
    const mesh = lightsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    lights.forEach((l, i) => {
      dummy.position.set(l.position[0], l.position[1], l.position[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      color.setHex(l.hex);
      mesh.setColorAt(i, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [lights]);
  useFrame((state) => {
    const mesh = lightsRef.current;
    if (!mesh || !mesh.instanceColor) return;
    if (!blinkColorRef.current) blinkColorRef.current = new THREE.Color();
    const color = blinkColorRef.current;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const b = 0.25 + 0.75 * alternateBlinkFactor(t, l.group);
      color.setHex(l.hex).multiplyScalar(b);
      mesh.setColorAt(i, color);
    }
    mesh.instanceColor.needsUpdate = true;
  });
  return (
    <group rotation={[transform.tiltX, 0, transform.tiltZ]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[transform.ringRadius, 0.9, 12, 96]} />
        {/* Garland band wrap — the graphic IS green, colour white so it
            reads true. Basic material: the map itself is the light. */}
        <meshBasicMaterial map={wrapTextureForHub(garlandTextures, 'garland-band') || undefined} color="#ffffff" fog={false} />
      </mesh>
      {baubles.map((b, i) => (
        <mesh key={i} position={b.position}>
          <sphereGeometry args={[2.2, 16, 16]} />
          {/* Bauble wrap — one near-white graphic, tinted red/gold by the
              build (the material colour is the tint). */}
          <meshBasicMaterial map={wrapTextureForHub(garlandTextures, b.color === '#ff2a2a' ? 'garland-bauble-red' : 'garland-bauble-gold') || undefined} color={b.color} fog={false} />
        </mesh>
      ))}
      <instancedMesh
        ref={lightsRef}
        args={[undefined, undefined, GARLAND_LIGHT_COUNT]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1.1, 12, 12]} />
        {/* Lights wrap — one near-white graphic, tinted per instance by
            the blink colours (instanceColor is the tint). */}
        <meshBasicMaterial map={wrapTextureForHub(garlandTextures, 'garland-lights') || undefined} color="#ffffff" fog={false} />
      </instancedMesh>
    </group>
  );
}

// Planet glow shell (Venus Port Glow round, Merlin Dec 8 ~07:21:
// ALL the planets glow). A sphere scaled slightly larger than the
// planet, BackSide, additive, transparent, depthWrite off — the
// Mars atmosphere pattern (MarsBackground above), with the
// planet's own glow tint as a uniform. Brighter at the limb, so
// it reads as a soft halo, never washing the surface out. Earth,
// Mars and the Sun already have their own glow (NexusEarth's blue
// shell, MarsBackground's orange-red shell, SunBackground's halo
// + light), so this covers the nine PLANETS entries plus the
// user-forged planets (which fall back to their seed colour).
function PlanetGlowShell({ radius, color }) {
  const uniforms = useMemo(() => ({ glowColor: { value: new THREE.Color(color) } }), [color]);
  useEffect(() => { uniforms.glowColor.value.set(color); }, [uniforms, color]);
  return (
    <mesh scale={[PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE]} renderOrder={1}>
      <sphereGeometry args={[radius, 48, 48]} />
      <shaderMaterial
        blending={THREE.AdditiveBlending}
        side={THREE.BackSide}
        transparent={true}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vNormalWorld;
          void main() {
            vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 glowColor;
          varying vec3 vNormalWorld;
          void main() {
            vec3 cameraDir = normalize(cameraPosition - vNormalWorld);
            float intensity = pow(0.6 - dot(normalize(vNormalWorld), cameraDir), 2.0);
            vec3 atmosphere = glowColor * intensity;
            gl_FragColor = vec4(atmosphere, 1.0) * (intensity * 1.5);
          }
        `}
      />
    </mesh>
  );
}

function PlanetBody({ planet, map, ringMap, bumpMap = null, bumpScale = 0, roughness = 0.95, onSelect, garland = false, materialSetup = null }) {
  const spinRef = useRef();
  const spotRef = useRef();
  const stormLightRef = useRef();
  // Optional material hook (Miles' vault): a stable setup function
  // the caller passes to install a shader pass on the sphere
  // material (the vault's pixelation). Runs once the material exists.
  const matRef = useRef();
  const ringMatRef = useRef();
  // GLOW RULE (Merlin, Dec 8): the planet surface and its rings
  // brighten with distance, up to the one unified maximum.
  useDistanceGlowMaterial(matRef, spinRef);
  useDistanceGlowMaterial(ringMatRef, spinRef);
  useEffect(() => {
    if (!materialSetup || !matRef.current) return;
    return materialSetup(matRef.current);
  }, [materialSetup]);
  const isJupiter = planet.key === 'jupiter';
  // Great Red Spot anchor (Jupiter only): UV -> point on the sphere,
  // so the storm rides the surface and turns with the planet's spin.
  const spotAnchor = useMemo(() => {
    if (!isJupiter) return null;
    return spotAnchorOnSphere(GREAT_RED_SPOT_UV, planet.radius, JUPITER_SPOT_LIFT);
  }, [isJupiter, planet]);
  const spotTex = useMemo(() => (isJupiter ? spotSwirlTexture() : null), [isJupiter]);
  useEffect(() => () => { if (spotTex) spotTex.dispose(); }, [spotTex]);
  useFrame((state, delta) => {
    if (spinRef.current) spinRef.current.rotation.y += delta * planet.spin;
    if (!isJupiter) return;
    const now = Date.now();
    // Bands flow past the storm: the sphere's own spin stays as-is,
    // this is in addition — texture U offset, wraps 0..1.
    if (map) map.offset.x = bandFlowOffset(JUPITER_BAND_FLOW_RATE, now);
    // The storm swirls on its own clock while the bands flow past.
    if (spotRef.current) spotRef.current.rotation.z = spinAngle(JUPITER_SPOT_SWIRL_RATE, now);
    // Storm lightning: mostly dark, sharp brief flashes, local only.
    if (stormLightRef.current) stormLightRef.current.intensity = lightningFlash(now, JUPITER_LIGHTNING_SEED) * JUPITER_LIGHTNING_MAX;
  });
  const ringGeo = useMemo(() => {
    if (!planet.rings) return null;
    const geo = new THREE.RingGeometry(planet.rings.inner, planet.rings.outer, 128, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      uv.setXY(i, (v.length() - planet.rings.inner) / (planet.rings.outer - planet.rings.inner), 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }, [planet]);
  useEffect(() => () => { if (ringGeo) ringGeo.dispose(); }, [ringGeo]);
  // Venus rainbow ring (Merlin Dec 8 ~07:19): a miniature rainbow
  // ring, like Saturn's but miniature and rainbow. The ring
  // geometry's UVs are already remapped so u runs radially (0 at
  // the inner edge, 1 at the outer), so a horizontal rainbow
  // gradient maps inner-red to outer-violet across the band.
  // CanvasTexture is browser-only — guarded for SSR.
  const rainbowTex = useMemo(() => {
    if (!planet.rings || !planet.rings.rainbow) return null;
    if (typeof document === 'undefined') return null;
    const w = 512, h = 8;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    const colors = VENUS_RAINBOW_RING.colors;
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [planet]);
  useEffect(() => () => { if (rainbowTex) rainbowTex.dispose(); }, [rainbowTex]);
  // Planet glow colour: the `glow` field on the PLANETS entry, or
  // the user planet's seed-derived `color` (UserPlanets passes an
  // hsl string — THREE.Color parses it). Null = no shell.
  const glowColor = planet.glow || planet.color || null;
  return (
    <group
      position={[planet.center.x, planet.center.y, planet.center.z]}
      onClick={onSelect ? (e) => { e.stopPropagation(); onSelect(planet.key); } : undefined}
      onPointerOver={onSelect ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; } : undefined}
      onPointerOut={onSelect ? () => { document.body.style.cursor = ''; } : undefined}
    >
      <group rotation={[0, 0, planet.tilt || 0]}>
        <mesh ref={spinRef}>
          <sphereGeometry args={[planet.radius, 48, 48]} />
          {/* fog={false} (Dec 15, 2026): ring-1 + user planets ignore
              the hub fog like the god planets have since Dec 9. */}
          <meshStandardMaterial ref={matRef} map={map || undefined} bumpMap={bumpMap || undefined} bumpScale={bumpScale} color={map ? '#ffffff' : (planet.color || '#777777')} emissiveMap={map || undefined} emissive={map ? '#ffffff' : (planet.color || '#777777')} emissiveIntensity={PLANET_SURFACE_EMISSIVE_INTENSITY} roughness={roughness} metalness={0.05} fog={false} />
          {isJupiter && spotAnchor && (
            <group position={spotAnchor.position} quaternion={spotAnchor.quaternion}>
              <mesh ref={spotRef}>
                <planeGeometry args={[JUPITER_SPOT_WIDTH, JUPITER_SPOT_HEIGHT]} />
                <meshBasicMaterial map={spotTex || undefined} transparent depthWrite={false} fog={false} />
              </mesh>
            </group>
          )}
          {isJupiter && spotAnchor && (
            <pointLight ref={stormLightRef} color="#cfe4ff" intensity={0} distance={260} decay={2} position={spotAnchor.lightPosition} />
          )}
        </mesh>
        {glowColor && <PlanetGlowShell radius={planet.radius} color={glowColor} />}
        {glowColor && <PlanetBeacon radius={planet.radius} color={glowColor} />}
        {planet.rings && ringGeo && (
          <mesh geometry={ringGeo} rotation={[-Math.PI / 2, 0, 0]}>
            {planet.rings.rainbow ? (
              <meshBasicMaterial map={rainbowTex || undefined} transparent opacity={VENUS_RAINBOW_RING.opacity} side={THREE.DoubleSide} depthWrite={false} fog={false} />
            ) : (
              <meshStandardMaterial ref={ringMatRef} map={ringMap || undefined} color={ringMap ? '#ffffff' : '#b8a88f'} emissiveMap={ringMap || undefined} emissive={ringMap ? '#ffffff' : '#b8a88f'} emissiveIntensity={PLANET_SURFACE_EMISSIVE_INTENSITY} roughness={1} metalness={0} side={THREE.DoubleSide} fog={false} />
            )}
          </mesh>
        )}
      </group>
      {garland && <PlanetGarland planet={planet} />}
    </group>
  );
}

function BackdropPlanets({ onPlanetSelect }) {
  const [maps, setMaps] = useState({});
  // Christmas garland (Merlin, Nov 25, 2026): while the tree stands
  // in the Earth's place, the backdrop planets wear garland rings —
  // same season window as the swap. User-forged planets stay bare.
  const showGarland = useMemo(() => treeVisible(new Date()), []);
  // Miles' vault planet: its surface is three videos on a loop
  // (lib/miles-vault/surface.js) — null until the video has data.
  const milesVaultMap = useMilesVaultSurfaceTexture();
  // Jupiter is CGI now (Merlin, Nov 14, 2026): procedural gas-giant
  // maps from the shared planet-cgi module, built synchronously —
  // the /planets/jupiter.jpg on disk is left alone, just no longer
  // loaded. Every other planet still loads its JPG as before.
  const jupiterMaps = useMemo(() => planetMaps('gasGiant', 'jupiter'), []);
  useEffect(() => {
    let live = true;
    const loader = new THREE.TextureLoader();
    const load = (url, key) => loader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      if (live) setMaps((m) => ({ ...m, [key]: tex }));
    });
    PLANETS.forEach((p) => {
      if (p.key === 'jupiter') return; // CGI — no JPG load
      if (!p.texture) return; // video surface (miles-vault) — no JPG load
      load(p.texture, p.key);
      if (p.rings) load(p.rings.texture, p.key + ':rings');
    });
    return () => { live = false; };
  }, []);
  return (
    <>
      {PLANETS.map((p) => (
        <PlanetBody
          key={p.key}
          planet={p}
          map={p.key === 'jupiter' ? jupiterMaps.map : p.key === 'miles-vault' ? milesVaultMap : (maps[p.key] || null)}
          materialSetup={p.key === 'miles-vault' ? installMilesVaultPixelation : undefined}
          ringMap={maps[p.key + ':rings'] || null}
          bumpMap={p.key === 'jupiter' ? jupiterMaps.bumpMap : undefined}
          bumpScale={p.key === 'jupiter' ? jupiterMaps.bumpScale : undefined}
          roughness={p.key === 'jupiter' ? jupiterMaps.roughness : undefined}
          onSelect={onPlanetSelect}
          garland={showGarland}
        />
      ))}
    </>
  );
}

// User-forged planets (Merlin, 2026-10-30): every published world becomes
// a planet in the hub, placed on the mathematical outward spiral
// (lib/communiverse/spiral.js) — radial AND vertical, 25 billboard rows
// of height, infinitely outward, never colliding. Color derives from the
// world's seed so each planet is visually distinct. Clicking a planet
// opens its world page.
function UserPlanets() {
  const [worlds, setWorlds] = useState([]);
  useEffect(() => {
    let live = true;
    fetch('/api/communiverse')
      .then((r) => r.json())
      .then((d) => {
        if (live && d && d.ok && Array.isArray(d.worlds)) setWorlds(d.worlds);
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  // Flight colliders for user planets — registered when worlds load,
  // unregistered on unmount. Positions are static (spiral is deterministic).
  useEffect(() => {
    const keys = [];
    worlds.forEach((w, i) => {
      const desc = userPlanetDescriptor(i, w.id);
      const key = 'user-planet-' + String(w.id);
      keys.push(key);
      registerCollider(key, () => ({ ...desc.center }), desc.radius);
    });
    return () => { keys.forEach(unregisterCollider); };
  }, [worlds]);
  return (
    <>
      {worlds.map((w, i) => {
        const desc = userPlanetDescriptor(i, w.id);
        // Seed-derived hue: hash the seed string to 0-360
        let h = 0;
        const s = String(w.seed || w.id || i);
        for (let c = 0; c < s.length; c++) h = (h * 31 + s.charCodeAt(c)) % 360;
        const planet = {
          ...desc,
          color: `hsl(${h}, 45%, 55%)`,
        };
        return (
          <PlanetBody
            key={planet.key}
            planet={planet}
            map={null}
            ringMap={null}
            onSelect={() => { window.location.href = w.enter_href || ('/communiverse/world/' + encodeURIComponent(w.id)); }}
          />
        );
      })}
    </>
  );
}

// SUN BASE ENTRY (Merlin, Nov 13, 2026): the sun is the door to
// the user's own base inside it — same concept as the Heaven portal.
// Click/tap the sun and it PULLS the user in (the camera is visibly
// drawn toward and into the sun, the sun flaring as you close — the
// pull lives in SequenceController, driven by sunPullRef); or fly
// through it — pressing into the sun's surface enters, the same way
// the Omega Arch's vortex is a pass-through. The sun itself is
// unchanged (same centre, same radius, same collider): entry is
// wired onto the backdrop body that was already there.
// SUN_HUB_BOOST (Merlin, Dec 9, 2026 — "the sun should be brighter
// than the rest"): hub-only brightness boost on top of the shared
// sun ramp (sunColorScale). The hub sun's map averages dimmer than
// the brightest god planet, so the shared 1.25x alone cannot make
// it the brightest thing in the hub — this 1.6x makes its average
// read ~1.6x the brightest planet and its bright regions beat even
// the banner's pure white, at every distance. The shared
// GLOW_SUN_MULTIPLIER is untouched; size, position and the pull
// flare are untouched.
const SUN_HUB_BOOST = 1.6;

function SunBackground({ onSelect, freeroam, sunPullRef }) {
  const sunRef = useRef();
  const sunMatRef = useRef();
  const haloRef = useRef();
  const haloMatRef = useRef();
  const lightRef = useRef();
  const enteredRef = useRef(false);
  const [sunMap, setSunMap] = useState(null);
  const [glowMap, setGlowMap] = useState(null);
  
  useEffect(() => {
    let isMounted = true;
    new THREE.TextureLoader().load('/textures/stars/g-yellow-sun.jpg', tex => { // G — Yellow Sun texture (Merlin Dec 19)
        tex.colorSpace = THREE.SRGBColorSpace;
        if (isMounted) setSunMap(tex);
    }, undefined, () => {
        const blank = new THREE.DataTexture(new Uint8Array([255, 200, 100, 255]), 1, 1, THREE.RGBAFormat);
        blank.needsUpdate = true;
        if (isMounted) setSunMap(blank);
    });
    // Procedural radial light-bleed texture: a camera-facing halo so the sun
    // never reads as a dark disc from any angle.
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 236, 190, 1)');
    grad.addColorStop(0.22, 'rgba(255, 196, 130, 0.6)');
    grad.addColorStop(0.5, 'rgba(255, 150, 70, 0.2)');
    grad.addColorStop(1.0, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const glow = new THREE.CanvasTexture(canvas);
    glow.colorSpace = THREE.SRGBColorSpace;
    if (isMounted) setGlowMap(glow);
    return () => { isMounted = false; glow.dispose(); };
  }, []);

  useFrame((state, delta) => {
    if (sunRef.current) sunRef.current.rotation.y += delta * 0.01;
    // PULL FLARE — while the pull runs, the halo swells and the
    // sun's light climbs: the sun visibly swallows the screen as
    // the camera is drawn in. Progress is written by
    // SequenceController's pull branch (0 at the tap, 1 at entry).
    const pull = sunPullRef && sunPullRef.current;
    const p = pull ? (pull.progress || 0) : 0;
    if (haloRef.current) {
      const s = 300 * (1 + 0.7 * p); // Dec 28 overlap fix: was 645 — the white halo washed over planets/boards behind the sun
      haloRef.current.scale.set(s, s, 1);
    }
    if (haloMatRef.current) haloMatRef.current.opacity = 0.95 + 0.05 * p;
    if (lightRef.current) lightRef.current.intensity = 4.0 + 40 * p;
    // GLOW RULE (Merlin, Dec 8): the sun ramps like everything else
    // but slightly brighter at every distance (0.75 up close, 1.25
    // far away). Its colour is the light — the scale multiplies the
    // base #ffcc66. SUN_HUB_BOOST (Merlin, Dec 9 — "the sun should
    // be brighter than the rest"): the hub sun reads dull brown on
    // video because the hub fog swallows it at ~700 units AND its
    // map averages dimmer than the brightest planet — so the sun
    // gets this hub-only boost on top of the shared ramp, making it
    // the brightest thing in the hub at every distance. Size,
    // position and the pull flare are untouched. The pull flare
    // above (halo + light) is untouched.
    if (sunMatRef.current) {
      const c = state.camera.position;
      const d = Math.sqrt((c.x - SUN_CENTER.x) ** 2 + (c.y - SUN_CENTER.y) ** 2 + (c.z - SUN_CENTER.z) ** 2);
      const s = sunColorScale(d) * SUN_HUB_BOOST;
      sunMatRef.current.color.setRGB(Math.min(1 * s, 2), Math.min(0.8 * s, 2), Math.min(0.4 * s, 2));
    }
    // FLY-THROUGH ENTRY — pressing into the sun's surface enters
    // the base (the Omega Arch pattern: a useFrame distance check,
    // guarded so it fires once). The trigger sits just outside the
    // collider's resting distance (lib/sun-base.js), so a fly-by
    // more than ~3.5 units off the surface does not enter.
    if (freeroam && onSelect && !enteredRef.current && !(pull && pull.active)) {
      const c = state.camera.position;
      const dx = c.x - SUN_CENTER.x;
      const dy = c.y - SUN_CENTER.y;
      const dz = c.z - SUN_CENTER.z;
      const r = SUN_BASE_TRIGGER_RADIUS;
      if (dx * dx + dy * dy + dz * dz <= r * r) {
        enteredRef.current = true;
        onSelect();
      }
    }
  });

  // Click = pull: a tap on the sun (not a drag — the PortalDisc
  // e.delta rule) starts the draw-in. Gated to freeroam/bike by
  // the parent, exactly like the Earth/Mars dive onSelects.
  const clickSun = (e) => {
    if (e.delta > 10) return; // drag, not a tap (BillboardMonument rule)
    e.stopPropagation();
    if (onSelect) onSelect();
  };
  const pointerProps =
    freeroam && onSelect
      ? {
          onClick: clickSun,
          onPointerOver: (e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          },
          onPointerOut: () => {
            document.body.style.cursor = '';
          },
        }
      : {};

  if (!sunMap) return null;

  return (
    <>
      <group position={[0, 158.75, 662.5]}>
        <mesh ref={sunRef} {...pointerProps}>
          <sphereGeometry args={[67.5, 64, 64]} />
          {/* fog: false (sun/ads round, Dec 9, 2026): the hub fog
              (density 0.0016) swallows ~72% of the sun at the ~700
              units the video watches it from, which is why it read
              dull brown-orange. The sun ignores fog like the god
              planets and the billboard faces do. */}
          <meshBasicMaterial ref={sunMatRef} map={sunMap} color="#ffcc66" toneMapped={false} fog={false} />
        </mesh>

        <mesh scale={[1.1, 1.1, 1.1]} {...pointerProps}>
          <sphereGeometry args={[67.5, 64, 64]} />
          <meshBasicMaterial color="#ffaa55" transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>

        <mesh scale={[1.3, 1.3, 1.3]} {...pointerProps}>
          <sphereGeometry args={[67.5, 64, 64]} />
          <meshBasicMaterial color="#ff6600" transparent opacity={0.15} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>

        {/* Light bleed: camera-facing halo, luminous from every angle */}
        {glowMap && (
          <sprite ref={haloRef} scale={[300, 300, 1]}>
            <spriteMaterial
              ref={haloMatRef}
              map={glowMap}
              color="#ffe2a8"
              transparent
              opacity={0.95}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
              fog={false}
            />
          </sprite>
        )}

        {/* The door's name, floating just above the surface so the
            sun reads as an entrance from anywhere in the hub. */}
        <Billboard position={[0, 82, 0]}>
          <VanGoghText fontSize={4} color="#ffd98a" letterSpacing={0.3} fontWeight="bold">
            SUN BASE
          </VanGoghText>
        </Billboard>

        <pointLight ref={lightRef} color="#ffd27f" intensity={4.0} distance={800} decay={1.5} position={[0, 0, 0]} />
      </group>

      <directionalLight
        position={[0, 158.75, 662.5]}
        color="#fff5e6" 
        intensity={0.85} 
        target-position={[0, -30, -80]} 
        castShadow 
        shadow-mapSize={[2048, 2048]} 
        shadow-camera-near={0.5}
        shadow-camera-far={1000}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
      />
    </>
  );
}

// HUB BASEBALL plate viewpoint: where the camera lands when a flight
// ends, before the handoff back to hub_freeroam. Single-sourced from
// lib/hub-baseball/placement.js (PLATE_VIEW_POS / PLATE_VIEW_LOOKAT,
// derived from the plate above the ring-2 ball): the camera sits 135
// toward the hub from the plate + 20 up and looks 30 down at the
// plate, so the plate reads ~13° above centre and the ball ~12°
// below it (vertical half-FOV is 26°, so plate + ball read on every
// screen), and the scoreboard sits ~26° off-axis — in frame on
// desktop/landscape, at the edge on a portrait phone, plate + ball
// winning, as before.

// Scratch vectors for the baseball_flight camera branch (one scene
// instance; never allocate per frame for a hot path).
const _bbPos = new THREE.Vector3();
const _bbLook = new THREE.Vector3();

// Scratch vectors for the glider camera branches (same rule).
const _gliderCamPos = new THREE.Vector3();
const _gliderFwd = new THREE.Vector3();

// HUB SOLAR-SAIL GLIDER mesh (Merlin, Nov 27, 2026): the visible
// glider group — board, mast, billowed reflective sail, rigging,
// and the rider standing on it. The group itself is posed by
// SequenceController (position/rotation/bank); this component only
// builds it per variant, drives the rider, and hides it off the
// summoned flag (the J2 speeder pattern: visible = summoned).
// The rider is the user's SELECTED character (pick chain in
// lib/characters/embodiment.js, surface 'hub-glider') attached via
// attachCharacterGlb — loaded lazily so the hub bundle never pays
// for the Kombat fighter loader until a glider is built — over a
// procedural rider figure that stays visible until the GLB is ready
// (fallback is the native body, never a hole). No character picked:
// the procedural rider IS the rider — summoning never blocks and
// never crashes.
function HubGliderMesh({ gliderRef, gliderStateRef, gliderVariant }) {
  const { gl } = useThree();
  const group = useMemo(
    () => buildHubGlider(gliderVariant, gl),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gliderVariant],
  );
  const handleRef = useRef(null);

  useEffect(() => {
    if (gliderRef) gliderRef.current = group;
    return () => {
      if (gliderRef && gliderRef.current === group) gliderRef.current = null;
      disposeHubGlider(group);
    };
  }, [group, gliderRef]);

  // Selected-character rider (lazy: the fighter loader loads once).
  // Length-class creatures (raptors, the T-Rex) scale by body
  // LENGTH, not height — a 12 m T-Rex would swamp the board and
  // break the chase framing. They keep the procedural rider;
  // upright characters (and only those with a hosted GLB) ride as
  // themselves. No GLB either way: the procedural rider stands.
  useEffect(() => {
    let cancelled = false;
    const characterId = resolveSurfaceCharacterId('hub-glider');
    const embodiment = characterId ? getEmbodiment(characterId) : null;
    if (!characterId || !embodiment || !embodiment.glbUrl || embodiment.lengthM) return undefined;
    import('@/lib/characters/character-glb')
      .then(({ attachCharacterGlb }) => {
        if (cancelled) return;
        const handle = attachCharacterGlb({
          characterId,
          procSize: { x: 1.9, y: 1.9, z: 1.9 },
          slotKey: 'hub-glider-rider',
        });
        if (!handle) return;
        handleRef.current = handle;
        const anchor = group.userData.riderAnchor;
        if (anchor) anchor.add(handle.group);
        // The GLB's lifecycle belongs to its handle's dispose() —
        // disposeHubGlider must skip this subtree (see meshes.js).
        handle.group.userData.hubGliderExternal = true;
        handle.ready
          .then((ok) => {
            if (ok && !cancelled && group.userData.procRider) {
              group.userData.procRider.visible = false;
            }
          })
          .catch(() => {});
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (handleRef.current) {
        try { handleRef.current.dispose(); } catch {}
        handleRef.current = null;
      }
    };
  }, [group]);

  useFrame((state, delta) => {
    const st = gliderStateRef && gliderStateRef.current;
    group.visible = !!(st && st.summoned);
    const handle = handleRef.current;
    if (handle && group.visible && typeof handle.isLiveGlb === 'function' && handle.isLiveGlb()) {
      handle.update('idle', delta, state.clock.elapsedTime, {});
    }
  });

  return <primitive object={group} />;
}

function SequenceController({ launchState, setLaunchState, portalTex, payloadTex, targetRoute, controls, flightAxis, dropTarget, bikeRef, gliderRef, gliderStateRef, gliderVariant, onBikeDismount, onSatellitePortal, sunPullRef, onSunPullDone, baseballFlightRef, shipInteriorRef, setMountedShip, shipFadeRef, angleViewRef, homeFlightRef, sunExit }) {
  const { camera } = useThree();
  const router = useRouter(); 
  const bulletRef = useRef();
  const portalRef = useRef();
  const routed = useRef(false);
  // SUN BASE EXIT (Merlin, Nov 24, 2026): the one-shot reverse
  // transition out of the sun — created on the first frame where
  // the sunExit prop is true, owned until it hands off.
  const exitRef = useRef(null);
  const [bulletY, setBulletY] = useState(40);
  // Drag-look offsets while mounted on the bike.
  const lookYaw = useRef(0);
  const lookPitch = useRef(0);
  // Previous launch state: detects the on_bike/to_bike -> hub_freeroam edge
  // so the dismount spot is placed exactly once per dismount.
  const prevLaunchRef = useRef(launchState);
  // Mounted bike-flight state (lib/bike-flight.js) — created on mount,
  // cleared on dismount. This is what makes the bike actually FLY.
  const bikeFlight = useRef(null);
  // Mounted glider-flight state (lib/hub-glider-flight.js) — created
  // on summon, cleared on dismount. Same shape as the bike's.
  const gliderFlight = useRef(null);
  // Smoothed follow distance for the glider chase camera — eases
  // toward its speed target so a speed change never pops the camera.
  const gliderDist = useRef(GLIDER_CAM_FOLLOW_DIST);
  // SHIP INTERIOR airlock portals (mount round, Merlin Dec 8, 2026):
  // computed from the same inputs ShipsDock uses, filtered to the
  // ships the fleet owns (Venus Port round, Dec 8, 2026), so the
  // entry test and the rendered frames can never drift apart.
  // The dock is no longer static after mount — a build at the
  // port dispatches ships:fleet-changed, and the portals refresh
  // from the saved fleet. The just-built ship keeps its own
  // platform portal (platform airlock round, Dec 9, 2026) until
  // it joins the dock row — and gains its dock portal — on reload.
  // Symmetry round (Dec 8, 2026): the dock rides with the reference
  // port (port #1 on ring 4) — its platform + its anchor are the
  // frames' inputs, not Venus's centre.
  const shipPortalsRef = useRef(null);
  if (!shipPortalsRef.current) {
    const anchor = spacePortAnchor(0).position;
    shipPortalsRef.current = shipAirlockPortals(venusPortPlatformPosition(), anchor, visibleDockShipIds(loadFleet(), null));
  }
  useEffect(() => {
    const onFleetChanged = (e) => {
      const anchor = spacePortAnchor(0).position;
      const builtShipId = (e && e.detail && e.detail.builtShipId) || null;
      const spawnPortIndex = (e && e.detail && typeof e.detail.spawnPortIndex === 'number') ? e.detail.spawnPortIndex : null;
      const portals = shipAirlockPortals(
        venusPortPlatformPosition(), anchor,
        visibleDockShipIds(loadFleet(), builtShipId),
      );
      // PLATFORM AIRLOCK (Dec 9, 2026): the just-built ship sits
      // on its platform with its own portal — the same lib helper
      // the rendered frame uses, so the entry test and the frame
      // can never drift apart. Recomputed fresh on every build
      // event, so a second build drops the first ship's portal
      // with it (one platform spawn at a time).
      if (builtShipId && spawnPortIndex !== null) {
        const spawnAnchor = spacePortAnchor(spawnPortIndex);
        const platformPortal = platformAirlockPortal(builtShipId, spawnAnchor.position, spawnAnchor.outward);
        if (platformPortal) portals.push(platformPortal);
      }
      shipPortalsRef.current = portals;
    };
    window.addEventListener(FLEET_CHANGED_EVENT, onFleetChanged);
    return () => window.removeEventListener(FLEET_CHANGED_EVENT, onFleetChanged);
  }, []);
  
  const ATMOSPHERE_Y = 5;
  const PORTAL_POS = [dropTarget[0], ATMOSPHERE_Y, dropTarget[2]];

  useFrame((state, delta) => {
    // SHIP INTERIOR safety net (mount round, Merlin Dec 8, 2026): if
    // the appState leaves hub_freeroam while the walker is inside a
    // ship (bike/glider summoned from the hub HUD mid-interior, a
    // dive, a realm change), the walker is returned to the dock spot
    // first — otherwise the new branch would fly the camera from the
    // far pocket (y = -3000) to the bike/dive, a 3000-unit flight
    // through space. The mounted interior stays for its 30 s cache
    // and unmounts when the walker is back in freeroam and far.
    if (launchState !== 'hub_freeroam' && shipInteriorRef && shipInteriorRef.current.shipId) {
      const shipRef = shipInteriorRef.current;
      const spot = shipRef.entrySpot;
      if (spot) {
        camera.position.set(spot.x, spot.y, spot.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(camera.rotation.x, spot.exitYaw, 0);
      }
      shipRef.shipId = null;
      shipRef.exitAt = state.clock.elapsedTime;
      shipRef.local = null;
    }
    // SUN BASE EXIT (Merlin, Nov 24 ~07:06): coming OUT of the sun
    // base lands the user just outside the sun on the hub side,
    // facing the hub — the entry pull in reverse. Same 1.4 s
    // (SUN_BASE_PULL_MS), same line, opposite direction: the
    // camera starts deep inside the sun's glare (18 units off the
    // centre — the pull's own target, so the exit starts exactly
    // where the entry ended) and drifts OUT to the exit spawn,
    // ease-out, the flare fading as the user emerges
    // (pull.progress runs 1 -> 0). The camera faces the hub the
    // whole way — the end state Merlin ordered — so no 180° turn
    // at the end. The branch owns the camera from the first frame
    // and hands off to hub_freeroam exactly once; it runs before
    // the pull branch and before every launch-state branch, so
    // the hub intro never gets a frame while an exit is pending.
    // It holds pull.active true while running: the fly-through
    // guard in SunBackground keys off pull.active, and the camera
    // starts deep inside its trigger radius.
    if (sunExit && !exitRef.current) {
      exitRef.current = { active: true, done: false, from: null, target: null, lookAt: null, startMs: 0 };
    }
    const exit = exitRef.current;
    if (exit && exit.active) {
      if (!exit.from) {
        const spawn = sunBaseExitSpawn(ORBIT_CENTER);
        exit.from = new THREE.Vector3(spawn.inner[0], spawn.inner[1], spawn.inner[2]);
        exit.target = new THREE.Vector3(spawn.position[0], spawn.position[1], spawn.position[2]);
        exit.lookAt = new THREE.Vector3(spawn.lookAt[0], spawn.lookAt[1], spawn.lookAt[2]);
        exit.startMs = performance.now();
        if (sunPullRef) {
          sunPullRef.current.active = true;
          sunPullRef.current.progress = 1;
        }
      }
      const e = exitEasedProgress(performance.now() - exit.startMs);
      if (sunPullRef) sunPullRef.current.progress = 1 - e;
      camera.position.lerpVectors(exit.from, exit.target, e);
      camera.lookAt(exit.lookAt.x, exit.lookAt.y, exit.lookAt.z);
      if (e >= 1 && !exit.done) {
        exit.done = true;
        exit.active = false;
        if (sunPullRef) {
          sunPullRef.current.active = false;
          sunPullRef.current.progress = 0;
        }
        setLaunchState('hub_freeroam');
      }
      return;
    }
    // SUN BASE PULL (Merlin, Nov 13 ~22:18): clicking the sun PULLS
    // the user into it — the camera is visibly drawn toward and into
    // the sun, accelerating (ease-in cubic, lib/sun-base.js), the sun
    // flaring as you close (SunBackground reads pull.progress).
    // The pull owns the camera for its 1.4 s: it runs before every
    // launch-state branch, from freeroam and from the bike alike,
    // and hands off to onSunPullDone exactly once at the end.
    const pull = sunPullRef && sunPullRef.current;
    if (pull && pull.active) {
      if (!pull.from) {
        pull.from = camera.position.clone();
        pull.startMs = performance.now();
        // Fly straight at the centre and stop 18 units short of it —
        // deep inside the sun's glare, so the screen is full gold
        // when the base opens. Direction is the approach line, so a
        // fly-through pull continues the line the user was already on.
        const dir = new THREE.Vector3().subVectors(
          pull.from,
          new THREE.Vector3(SUN_CENTER.x, SUN_CENTER.y, SUN_CENTER.z)
        );
        if (dir.lengthSq() < 1) dir.set(0, 0, -1);
        dir.normalize();
        pull.target = new THREE.Vector3(
          SUN_CENTER.x + dir.x * 18,
          SUN_CENTER.y + dir.y * 18,
          SUN_CENTER.z + dir.z * 18
        );
      }
      const p = pullEasedProgress(performance.now() - pull.startMs);
      pull.progress = p;
      camera.position.lerpVectors(pull.from, pull.target, p);
      camera.lookAt(SUN_CENTER.x, SUN_CENTER.y, SUN_CENTER.z);
      if (p >= 1 && !pull.done) {
        pull.done = true;
        pull.active = false;
        if (typeof onSunPullDone === 'function') onSunPullDone();
      }
      return;
    }
    if (launchState === 'hub_intro') {
      // NANO ASSEMBLY (Merlin, Dec 16 2026): the 14 s orbit round is
      // retired. The camera waits AT the spawn/landing spot while red
      // + silver nanobots crawl over the scene silhouettes and fit
      // into place (NanoSwarm, lib/nano-loading.js), then dissolve
      // into the final materials. Any input skips straight to
      // freeroam; the landing edge below re-seats the exact spawn
      // pose, so the handoff is identical to before.
      const time = state.clock.elapsedTime;
      camera.position.set(HUB_SPAWN_POS[0], HUB_SPAWN_POS[1], HUB_SPAWN_POS[2]);
      camera.lookAt(HUB_SPAWN_LOOKAT[0], HUB_SPAWN_LOOKAT[1], HUB_SPAWN_LOOKAT[2]);

      if (time * 1000 > NANO_DURATION_MS + 250 || controls.current.moveX !== 0 || controls.current.moveY !== 0 || controls.current.lookDeltaX !== 0 || controls.current.keyW || controls.current.keyS || controls.current.keyA || controls.current.keyD) {
        setLaunchState('hub_freeroam');
      }
    } 
    else if (launchState === 'hub_freeroam') {
      // HUB LANDING SPOT (Merlin, Nov 27, 2026 — standing order: where
      // he sits at the bottom of his Nov 27 recording looking up at
      // the tree = the hub landing/spawn spot): on the hub_intro ->
      // hub_freeroam edge, place the camera at the fitted spot
      // (lib/hub-landing-spot.js — fitted from the 4 s Nov 27 clip,
      // see ~/workspace/hub-landing-spot/NOTES.md): behind and below
      // the tree, looking up and toward the hub, fov 52 (the repo
      // default — controls.current.zoom is set to 52 too, so the
      // freeroam fov lerp below holds it instead of drifting back to
      // a pinch-zoomed value). Fires exactly once per intro: the
      // sun-exit / sun-pull branches return before the launch-state
      // branches, and prevLaunchRef is assigned at the END of useFrame,
      // so the edge is gone by the next frame. Mutually exclusive
      // with the baseball-return and bike-dismount edges below (each
      // keys off a different prevLaunchRef value). The diagnostic
      // window.__olympusHubLanding lets the headless probe read the
      // landing camera — plain data, no behaviour change.
      if (prevLaunchRef.current === 'hub_intro') {
        // VENUS PORT DIRECT LINK (Merlin, Dec 8, 2026): ?to=venus-port
        // lands the camera facing the Venus Port platform — and the
        // owned docked ships when there are any — instead of the
        // default landing spot. A bad URL or a missing fleet never
        // breaks the landing: the default spot stands.
        let landingPos = HUB_SPAWN_POS;
        let landingLookAt = HUB_SPAWN_LOOKAT;
        hubOrbitState.locked = true; hubOrbitState.angle = 0;
        let landingFov = HUB_LANDING_FOV;
        try {
          if (typeof window !== 'undefined'
            && new URLSearchParams(window.location.search).get('to') === 'venus-port') {
            const platform = venusPortPlatformPosition();
            const anchor = spacePortAnchor(0).position;
            if (platform) {
              const dock = visibleDockLayout(platform, anchor, loadFleet(), null);
              const spot = venusPortViewSpot(platform, anchor, dock.map((d) => d.position));
              if (spot) {
                landingPos = spot.position;
                landingLookAt = spot.lookAt;
                landingFov = spot.fov;
              }
            }
          }
        } catch { /* the default landing spot stands */ }
        camera.position.set(landingPos[0], landingPos[1], landingPos[2]);
        camera.lookAt(landingLookAt[0], landingLookAt[1], landingLookAt[2]);
        if (controls.current) controls.current.zoom = landingFov;
        camera.fov = landingFov;
        camera.updateProjectionMatrix();
        if (typeof window !== 'undefined') {
          window.__olympusHubLanding = {
            position: [...landingPos],
            lookAt: [...landingLookAt],
            fov: landingFov,
          };
        }
      }
      // HUB BASEBALL return (Merlin, Nov 26, 2026): coming back from a
      // flight. A natural end already teleported to the plate viewpoint
      // inside the baseball_flight branch (handedOff), but a QUIT flips
      // appState first, so that branch never runs — without this the
      // camera would stay wherever the ball was when QUIT was tapped
      // (up to 1800 m out) and the plate would be a long fly back.
      // The controller consumes the quit edge earlier in the same
      // frame, so by here the flight is cleared and handedOff is false;
      // teleport exactly once per flight, then freeroam takes over
      // from the plate viewpoint (plate + ball + scoreboard in frame).
      const _bbf = baseballFlightRef && baseballFlightRef.current;
      if (prevLaunchRef.current === 'baseball_flight' && _bbf && !_bbf.handedOff) {
        _bbf.handedOff = true;
        camera.position.set(PLATE_VIEW_POS[0], PLATE_VIEW_POS[1], PLATE_VIEW_POS[2]);
        camera.lookAt(PLATE_VIEW_LOOKAT[0], PLATE_VIEW_LOOKAT[1], PLATE_VIEW_LOOKAT[2]);
      }
      // Dismount edge: coming off the bike — place the rider right BESIDE
      // the bike (offset from the bike's CURRENT position/yaw, never a
      // default spawn point), facing the bike. The page persists the spot
      // per account via onBikeDismount.
      const wasRiding =
        prevLaunchRef.current === 'on_bike' || prevLaunchRef.current === 'to_bike';
      if (wasRiding && bikeRef.current) {
        const bp = bikeRef.current.position;
        const spot = dismountPosition(bp, bikeRef.current.rotation.y);
        // Solid hub: keep the dismount spot out of geometry (slide/deflect).
        resolveFlightCollision(
          { x: camera.position.x, y: camera.position.y, z: camera.position.z },
          spot,
          1.2
        );
        camera.position.set(spot.x, spot.y, spot.z);
        camera.lookAt(bp.x, bp.y + 1.2, bp.z);
        if (typeof onBikeDismount === 'function') {
          try {
            onBikeDismount(spot);
          } catch {
            // Persistence must never break the frame.
          }
        }
      }
      // Glider dismount edge: coming off the glider — the glider
      // DESPAWNS (the speeder's rule, not the bike's park), and the
      // rider returns to first-person exactly where the craft was,
      // facing the way it faced. No persistence write: the glider
      // leaves nothing behind to save.
      const wasGliding =
        prevLaunchRef.current === 'on_glider' || prevLaunchRef.current === 'to_glider';
      if (wasGliding && gliderStateRef && gliderStateRef.current) {
        const pose = dismountGlider(gliderStateRef.current);
        camera.position.set(pose.x, pose.y + DISMOUNT_EYE, pose.z);
        camera.lookAt(
          pose.x + Math.sin(pose.yaw) * 10,
          pose.y + DISMOUNT_EYE + 0.4,
          pose.z + Math.cos(pose.yaw) * 10,
        );
        gliderFlight.current = null;
      }
      // Leaving the bike: hand flight control back to the rig's parked hover
      // around wherever the bike was left.
      if (bikeRef.current && bikeRef.current.userData.flying) {
        bikeRef.current.userData.flying = false;
        bikeRef.current.userData.baseY = bikeRef.current.position.y;
      }
      bikeFlight.current = null;

      // SHIP INTERIOR (mount round, Merlin Dec 8, 2026): the walker
      // is inside a docked ship. appState stays 'hub_freeroam' — the
      // interior ref decides, exactly like the Blade Runner walk mode
      // (interiorRef decides inside vs street). The walker WALKS
      // (4 m/s, grounded, walls block); the hub free-fly climb is off.
      // The exit portal (walk back through the frame, or the tap exit)
      // returns the walker to the exact dock spot facing out.
      if (shipInteriorRef && shipInteriorRef.current.shipId) {
        // ANGLE VIEW (Merlin, Dec 8, 2026): a request made inside a
        // ship interior is cleared here, never fired on exit — the
        // flight only ever starts from open freeroam. The home flight
        // (Merlin, Dec 9, 2026) clears the same way.
        if (angleViewRef && angleViewRef.current) angleViewRef.current.requested = false;
        if (homeFlightRef && homeFlightRef.current) homeFlightRef.current.requested = false;
        const shipRef = shipInteriorRef.current;
        const insideShip = shipRef.shipId;
        // COCKPIT FLASH (cockpit-godsize round, Merlin Dec 9, 2026):
        // the entry fade stays black until the interior scene has
        // actually mounted (or 1 s passes) — the camera teleports
        // the moment the fade peaks, a frame or two before React
        // commits the scene, and on a loaded phone that gap was
        // long enough for the hub to show through the unrendered
        // walls before the wall wrap covered it. Lifting here
        // (after the commit) means the walls are up before the
        // fade clears.
        if (shipRef.fadeLift) {
          const ready = shipRef.interiorReady || Date.now() - (shipRef.enteredAtMs || 0) > 1000;
          if (ready) {
            const lift = shipRef.fadeLift;
            shipRef.fadeLift = null;
            lift();
          }
        }
        const exitFrame = shipInteriorExitFrame(insideShip);
        const local = shipRef.local || shipInteriorEntry(insideShip);
        // Tap exit (the interior exit pane, or Home on any console)
        // requested — run the exit.
        if (shipRef.exitRequested && !shipRef.exiting) {
          shipRef.exiting = true;
          shipRef.exitRequested = false;
          const spot = shipRef.entrySpot;
          startShipFade(shipFadeRef && shipFadeRef.current, () => {
            if (spot) {
              camera.position.set(spot.x, spot.y, spot.z);
              camera.rotation.order = 'YXZ';
              camera.rotation.set(camera.rotation.x, spot.exitYaw, 0);
            }
            shipRef.shipId = null;
            shipRef.fadeLift = null;
            shipRef.exitAt = state.clock.elapsedTime;
            shipRef.local = null;
            shipRef.exiting = false;
            shipRef.boardRequested = null;
          });
          return;
        }
        // A fade/teleport is in flight — hold still.
        if (shipRef.exiting) return;
        // Look (the same drag-look as freeroam).
        if (controls.current.lookDeltaX !== 0 || controls.current.lookDeltaY !== 0) {
          camera.rotation.order = 'YXZ';
          camera.rotation.y -= controls.current.lookDeltaX * 0.003;
          camera.rotation.x -= controls.current.lookDeltaY * 0.003;
          camera.rotation.x = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, camera.rotation.x));
          camera.rotation.z = 0;
          controls.current.lookDeltaX = 0;
          controls.current.lookDeltaY = 0;
        }
        // Walk: forward/back + strafe, no climb. moveY is always
        // forward/back inside (the hub free-fly climb is off) — the
        // horizontal-axis mapping from lib/flight-axis.js.
        const iMoveX = controls.current.moveX + (controls.current.keyD - controls.current.keyA);
        const iMoveY = controls.current.moveY + (controls.current.keyS - controls.current.keyW);
        if (iMoveX !== 0 || iMoveY !== 0) {
          const speed = delta * SHIP_INTERIOR_WALK_SPEED_M_S;
          const m = flightAxisMove({ moveX: iMoveX, moveY: iMoveY, axis: 'horizontal' });
          const yawQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
          const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(yawQuat);
          const rgt = new THREE.Vector3(1, 0, 0).applyQuaternion(yawQuat);
          const dx = (fwd.x * m.forward + rgt.x * m.strafe) * speed;
          const dz = (fwd.z * m.forward + rgt.z * m.strafe) * speed;
          // Exit: the raw step across the exit frame plane, tested
          // before the wall collision (the wall stops the walker at
          // the plane — the raw step is what crosses it).
          const rawNext = { x: local.x + dx, z: local.z + dz, y: local.y };
          if (exitFrame && shipExitCrossing(local, rawNext, exitFrame) === 'exit' && !shipRef.exiting) {
            shipRef.exiting = true;
            const spot = shipRef.entrySpot;
            startShipFade(shipFadeRef && shipFadeRef.current, () => {
              if (spot) {
                camera.position.set(spot.x, spot.y, spot.z);
                camera.rotation.order = 'YXZ';
                camera.rotation.set(camera.rotation.x, spot.exitYaw, 0);
              }
              shipRef.shipId = null;
              shipRef.fadeLift = null;
              shipRef.exitAt = state.clock.elapsedTime;
              shipRef.local = null;
              shipRef.exiting = false;
              shipRef.boardRequested = null;
            });
            return;
          }
          const stepped = stepShipInterior(local, dx, dz, insideShip);
          shipRef.local = { x: stepped.x, y: stepped.y, z: stepped.z, vy: stepped.vy };
        }
        // The camera rides the walker: pocket + local feet + eye height.
        const cur = shipRef.local || local;
        camera.position.set(
          SHIP_INTERIOR_POCKET[0] + cur.x,
          SHIP_INTERIOR_POCKET[1] + cur.y + SHIP_INTERIOR_EYE_HEIGHT_M,
          SHIP_INTERIOR_POCKET[2] + cur.z,
        );
        camera.fov = THREE.MathUtils.lerp(camera.fov, controls.current.zoom, delta * 5);
        camera.updateProjectionMatrix();
        return;
      }

      // ANGLE VIEW (Merlin, Dec 8, 2026): the dedicated angle-view
      // function — a TOGGLE. First tap flies the user OUT to the angled
      // wide view (the plate in front of them, elevation 15°, looking
      // at the hub centre); a second tap flies them BACK to the exact
      // camera pose saved when the first tap was made — position, look
      // and zoom — eased in-out, the universe back in front of them.
      // A tap mid-flight reverses course (out ⇄ back). WITHOUT the
      // orb, moving backwards just travels horizontally across the
      // system — the flight is the only path to the angled wide view.
      // Any stick/key/look input cancels the flight the moment the
      // user takes over (and hands the zoom back to where it was).
      // The flight never runs inside a ship interior: a request made
      // inside is cleared in the interior block above, never fired
      // on exit.
      const angleRef = angleViewRef && angleViewRef.current;
      let angleFlying = false;
      if (angleRef && angleRef.requested) {
        angleRef.requested = false;
        const leg = angleViewToggleLeg({
          viewing: angleRef.viewing,
          active: angleRef.active,
          returning: angleRef.returning,
          home: angleRef.home,
          outTarget: angleRef.outTarget,
        });
        let target = null;
        let returning = false;
        let startZoom = null;
        if (leg === 'back') {
          target = angleViewHomeTarget(angleRef.home);
          returning = true;
          startZoom = camera.fov;
        } else if (leg === 'out-resume') {
          target = angleRef.outTarget;
        } else {
          // Fresh outward flight: save the exact home pose first.
          angleRef.home = {
            position: [camera.position.x, camera.position.y, camera.position.z],
            yaw: camera.rotation.y,
            pitch: camera.rotation.x,
            zoom: controls.current ? controls.current.zoom : camera.fov,
          };
          angleRef.outTarget = angleViewTarget({
            cameraPos: { x: camera.position.x, z: camera.position.z },
            yaw: camera.rotation.y,
          });
          target = angleRef.outTarget;
        }
        if (target) {
          angleRef.target = target;
          angleRef.returning = returning;
          if (startZoom !== null) angleRef.startZoom = startZoom;
          angleRef.active = true;
          angleRef.viewing = false;
          angleRef.legStart = [camera.position.x, camera.position.y, camera.position.z];
          angleRef.legTotal = Math.hypot(
            target.position[0] - camera.position.x,
            target.position[1] - camera.position.y,
            target.position[2] - camera.position.z,
          );
        }
      }
      if (angleRef && angleRef.active && angleRef.target) {
        if (angleViewHasInput(controls.current)) {
          // The user took over: stop the flight and hand the zoom back
          // to the saved home zoom, so cancelling never strands them
          // at the angle-view zoom.
          if (controls.current && angleRef.home) controls.current.zoom = angleRef.home.zoom;
          angleRef.active = false;
          angleRef.target = null;
          angleRef.viewing = false;
          angleRef.returning = false;
          angleRef.home = null;
          angleRef.outTarget = null;
        } else {
          const remaining = Math.hypot(
            angleRef.target.position[0] - camera.position.x,
            angleRef.target.position[1] - camera.position.y,
            angleRef.target.position[2] - camera.position.z,
          );
          const progress = angleRef.legTotal > 0
            ? Math.min(1, Math.max(0, 1 - remaining / angleRef.legTotal))
            : 1;
          // Outward: constant 165 u/s. Return: the same top speed,
          // eased in-out (half speed at both ends, full speed
          // mid-flight) — the glide home.
          const speed = ANGLE_VIEW_BASE_SPEED * ANGLE_VIEW_SPEED_MULT
            * (angleRef.returning ? angleViewEaseFactor(progress) : 1);
          const stepped = angleViewStep({
            from: [camera.position.x, camera.position.y, camera.position.z],
            to: angleRef.target.position,
            speed,
            delta,
          });
          // Solid hub: keep the flight step out of geometry (the same
          // slide/deflect rule as the stick move).
          const safe = { x: stepped.pos[0], y: stepped.pos[1], z: stepped.pos[2] };
          resolveFlightCollision(
            { x: camera.position.x, y: camera.position.y, z: camera.position.z },
            safe,
            1.2,
          );
          camera.position.set(safe.x, safe.y, safe.z);
          const yp = angleViewYawPitch({
            from: [camera.position.x, camera.position.y, camera.position.z],
            lookAt: angleRef.target.lookAt,
          });
          camera.rotation.order = 'YXZ';
          camera.rotation.set(yp.pitch, yp.yaw, 0);
          if (angleRef.returning) {
            // The zoom glides home with the flight: the freeroam
            // end-of-branch lerp follows controls.current.zoom, so
            // easing the target eases the FOV.
            if (controls.current && angleRef.home) {
              const eased = progress * progress * (3 - 2 * progress);
              controls.current.zoom = THREE.MathUtils.lerp(
                angleRef.startZoom ?? camera.fov,
                angleRef.home.zoom,
                eased,
              );
            }
          } else {
            if (controls.current) controls.current.zoom = angleRef.target.zoom;
            camera.fov = angleRef.target.zoom;
          }
          camera.updateProjectionMatrix();
          if (stepped.arrived) {
            if (angleRef.returning && angleRef.home) {
              // Land EXACTLY where the user was: position, look, zoom.
              camera.position.set(
                angleRef.home.position[0],
                angleRef.home.position[1],
                angleRef.home.position[2],
              );
              camera.rotation.order = 'YXZ';
              camera.rotation.set(angleRef.home.pitch, angleRef.home.yaw, 0);
              camera.fov = angleRef.home.zoom;
              if (controls.current) controls.current.zoom = angleRef.home.zoom;
              camera.updateProjectionMatrix();
              angleRef.home = null;
              angleRef.outTarget = null;
            } else {
              angleRef.viewing = true;
            }
            angleRef.active = false;
            angleRef.target = null;
            angleRef.returning = false;
          } else {
            angleFlying = true;
          }
        }
      }

      // HUB HOME FLIGHT (Merlin, Dec 9, 2026): the home orb flies the
      // user back to the hub's initial spawn point — the landing spot
      // a fresh load lands on (lib/hub-landing-spot.js, via
      // hubHomeTarget in lib/hub-angle-view.js). Same eased glide as
      // the angle-view return (165 u/s top speed, eased in-out, zoom
      // gliding home with the flight), landing EXACTLY on the spawn
      // pose: position, look, zoom. A tap mid-flight is ignored — the
      // flight is already taking them home. Any stick/key/look input
      // cancels the flight the moment the user takes over (and hands
      // the zoom back to where it was when they tapped home, so
      // cancelling never strands them at the home zoom). The flight
      // never runs inside a ship interior: a request made inside is
      // cleared in the interior block above, never fired on exit.
      const homeRef = homeFlightRef && homeFlightRef.current;
      let homeFlying = false;
      if (homeRef && homeRef.requested) {
        homeRef.requested = false;
        if (!homeRef.active) {
          const target = hubHomeTarget();
          homeRef.target = target;
          homeRef.startZoom = camera.fov;
          homeRef.active = true;
          homeRef.legStart = [camera.position.x, camera.position.y, camera.position.z];
          homeRef.legTotal = Math.hypot(
            target.position[0] - camera.position.x,
            target.position[1] - camera.position.y,
            target.position[2] - camera.position.z,
          );
        }
      }
      if (homeRef && homeRef.active && homeRef.target) {
        if (angleViewHasInput(controls.current)) {
          // The user took over: stop the flight and hand the zoom back
          // to the zoom they had when they tapped home, so cancelling
          // never strands them at the home zoom.
          if (controls.current) controls.current.zoom = homeRef.startZoom ?? camera.fov;
          homeRef.active = false;
          homeRef.target = null;
        } else {
          const remaining = Math.hypot(
            homeRef.target.position[0] - camera.position.x,
            homeRef.target.position[1] - camera.position.y,
            homeRef.target.position[2] - camera.position.z,
          );
          const progress = homeRef.legTotal > 0
            ? Math.min(1, Math.max(0, 1 - remaining / homeRef.legTotal))
            : 1;
          const speed = ANGLE_VIEW_BASE_SPEED * ANGLE_VIEW_SPEED_MULT
            * angleViewEaseFactor(progress);
          const stepped = angleViewStep({
            from: [camera.position.x, camera.position.y, camera.position.z],
            to: homeRef.target.position,
            speed,
            delta,
          });
          // Solid hub: keep the flight step out of geometry (the same
          // slide/deflect rule as the stick move).
          const safe = { x: stepped.pos[0], y: stepped.pos[1], z: stepped.pos[2] };
          resolveFlightCollision(
            { x: camera.position.x, y: camera.position.y, z: camera.position.z },
            safe,
            1.2,
          );
          camera.position.set(safe.x, safe.y, safe.z);
          const yp = angleViewYawPitch({
            from: [camera.position.x, camera.position.y, camera.position.z],
            lookAt: homeRef.target.lookAt,
          });
          camera.rotation.order = 'YXZ';
          camera.rotation.set(yp.pitch, yp.yaw, 0);
          // The zoom glides home with the flight: the freeroam
          // end-of-branch lerp follows controls.current.zoom, so
          // easing the target eases the FOV.
          if (controls.current) {
            const eased = progress * progress * (3 - 2 * progress);
            controls.current.zoom = THREE.MathUtils.lerp(
              homeRef.startZoom ?? camera.fov,
              homeRef.target.zoom,
              eased,
            );
          }
          camera.updateProjectionMatrix();
          if (stepped.arrived) {
            // Land EXACTLY on the spawn pose: position, look, zoom.
            camera.position.set(
              homeRef.target.position[0],
              homeRef.target.position[1],
              homeRef.target.position[2],
            );
            camera.rotation.order = 'YXZ';
            camera.rotation.set(homeRef.target.pitch, homeRef.target.yaw, 0);
            camera.fov = homeRef.target.zoom;
            if (controls.current) controls.current.zoom = homeRef.target.zoom;
            camera.updateProjectionMatrix();
            homeRef.active = false;
            homeRef.target = null;
          } else {
            homeFlying = true;
          }
        }
      }

      if (!angleFlying && !homeFlying && (controls.current.lookDeltaX !== 0 || controls.current.lookDeltaY !== 0)) {
        camera.rotation.order = 'YXZ'; 
        camera.rotation.y -= controls.current.lookDeltaX * 0.003;
        camera.rotation.x -= controls.current.lookDeltaY * 0.003;
        camera.rotation.x = Math.max(-Math.PI/2 + 0.1, Math.min(Math.PI/2 - 0.1, camera.rotation.x));
        camera.rotation.z = 0; 
        controls.current.lookDeltaX = 0;
        controls.current.lookDeltaY = 0;
      }

      // CLICK-TO-ENTER (Venus Port round, Dec 8 ~05:58): a tap on a
      // docked ship (or its airlock frame) set boardRequested — the
      // same mount path as the portal, but the walker spawns in the
      // COCKPIT (shipCockpitEntry), facing out through the one-way
      // mirror. The entry spot is where the walker stands now (the
      // dock), and the exit yaw faces out of the ship — so every
      // exit path returns the walker here, facing out, exactly as
      // the portal entry does. Runs even while standing still (a tap
      // boards without walking). Ignored while inside / entering.
      if (shipInteriorRef && shipInteriorRef.current.boardRequested && !shipInteriorRef.current.shipId && !shipInteriorRef.current.entering) {
        const boardId = shipInteriorRef.current.boardRequested;
        shipInteriorRef.current.boardRequested = null;
        const boardPortal = shipPortalsRef.current.find((p) => p.interiorId === boardId);
        const boardSpot = { x: camera.position.x, y: camera.position.y, z: camera.position.z, exitYaw: boardPortal ? boardPortal.exitYaw : camera.rotation.y };
        const boardEntry = shipCockpitEntry(boardId);
        shipInteriorRef.current.entering = true;
        // Was this interior already mounted (preload)? Then the
        // scene is already up and the fade can lift at once —
        // otherwise the scene reports ready after its commit.
        const boardWasMounted = shipInteriorRef.current.mounted === boardId;
        const boardFadeLift = startShipFade(shipFadeRef && shipFadeRef.current, () => {
          if (shipInteriorRef.current.mounted && shipInteriorRef.current.mounted !== boardId) {
            setMountedShip(null);
          }
          setMountedShip(boardId);
          shipInteriorRef.current.mounted = boardId;
          shipInteriorRef.current.shipId = boardId;
          shipInteriorRef.current.entrySpot = boardSpot;
          shipInteriorRef.current.entryYaw = boardEntry ? boardEntry.yaw : boardSpot.exitYaw;
          shipInteriorRef.current.local = boardEntry ? { x: boardEntry.x, y: boardEntry.y, z: boardEntry.z, vy: 0 } : null;
          shipInteriorRef.current.entering = false;
          shipInteriorRef.current.interiorReady = boardWasMounted;
          shipInteriorRef.current.enteredAtMs = Date.now();
          if (boardEntry) {
            camera.position.set(
              SHIP_INTERIOR_POCKET[0] + boardEntry.x,
              SHIP_INTERIOR_POCKET[1] + boardEntry.y + SHIP_INTERIOR_EYE_HEIGHT_M,
              SHIP_INTERIOR_POCKET[2] + boardEntry.z,
            );
            camera.rotation.order = 'YXZ';
            camera.rotation.set(camera.rotation.x, boardEntry.yaw, 0);
          }
        }, { manualLift: true });
        shipInteriorRef.current.fadeLift = boardFadeLift;
      }

      const stick = hubNormalStick(controls.current.moveX, controls.current.moveY);
      const moveX = stick.moveX + (controls.current.keyD - controls.current.keyA);
      const moveY = stick.moveY + (controls.current.keyS - controls.current.keyW);
      // ORBIT LOCK (Merlin Dec 20): locked in orbit with the assigned
      // Venus port, facing hub centre, until first stick/key input.
      if (hubOrbitState.locked) {
        if (orbitLockBrokenBy(controls.current)) {
          hubOrbitState.locked = false;
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('olympus:orbit-lock', { detail: { locked: false } }));
        } else {
          const d = -ORBIT_LOCK_SPIN * Math.min(delta, 0.05);
          hubOrbitState.angle += d;
          const np = rotateAboutHub(camera.position, d);
          camera.position.set(np.x, np.y, np.z);
          camera.lookAt(HUB_CENTER.x, HUB_CENTER.y, HUB_CENTER.z);
        }
      } else if (typeof window !== 'undefined') {
        const plats = [0,1,2,3].map((i) => rotateAboutHub(spacePortPlatformPosition(i), hubOrbitState.angle));
        const near = nearestPortWithin(camera.position, plats);
        const nearIdx = near ? near.index : null;
        if (nearIdx !== hubOrbitState.nearPort) {
          hubOrbitState.nearPort = nearIdx;
          window.dispatchEvent(new CustomEvent('olympus:orbit-lock', { detail: { locked: false, nearPort: nearIdx } }));
        }
      }
      
      if (moveX !== 0 || moveY !== 0) {
        const speed = delta * FREE_FLY_SPEED;
        const yawQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), camera.rotation.y);
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(yawQuat);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(yawQuat);

        // Solid hub: sweep the move against every collider and slide/deflect
        // instead of passing through geometry.
        const prevX = camera.position.x;
        const prevY = camera.position.y;
        const prevZ = camera.position.z;

        // Movement mapping lives in lib/flight-axis.js (one source of
        // truth, headless-tested): horizontal = stick up/down drives
        // forward/back on the hub plane; vertical = stick up/down drives
        // climb/descend. Left/right always strafes. Tilt steers climb /
        // descend through the same moveY channel, but only while the
        // axis is vertical (lib/use-tilt.js) — in horizontal mode the
        // phone can tilt freely without drifting up or down.
        const m = flightAxisMove({ moveX, moveY, axis: flightAxis });
        if (m.forward !== 0) camera.position.addScaledVector(forward, m.forward * speed);
        if (m.strafe !== 0) camera.position.addScaledVector(right, m.strafe * speed);
        if (m.climb !== 0) camera.position.y += m.climb * speed;

        // SHIP AIRLOCK ENTRY (mount round): the raw step across an
        // airlock portal plane, tested BEFORE the hub collision (the
        // collision would stop the walker at the hull — the raw step
        // is what crosses the portal). One interior at a time:
        // entering unloads any other mounted interior first.
        if (shipInteriorRef && !shipInteriorRef.current.entering) {
          const prev = { x: prevX, y: prevY, z: prevZ };
          const next = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
          let entered = null;
          for (const portal of shipPortalsRef.current) {
            if (shipAirlockCrossing(prev, next, portal) === 'enter') { entered = portal; break; }
          }
          if (entered) {
            shipInteriorRef.current.entering = true;
            shipInteriorRef.current.boardRequested = null;
            const spot = { x: prevX, y: prevY, z: prevZ, exitYaw: entered.exitYaw };
            const entry = shipInteriorEntry(entered.interiorId);
            const entryWasMounted = shipInteriorRef.current.mounted === entered.interiorId;
            const entryFadeLift = startShipFade(shipFadeRef && shipFadeRef.current, () => {
              if (shipInteriorRef.current.mounted && shipInteriorRef.current.mounted !== entered.interiorId) {
                setMountedShip(null);
              }
              setMountedShip(entered.interiorId);
              shipInteriorRef.current.mounted = entered.interiorId;
              shipInteriorRef.current.shipId = entered.interiorId;
              shipInteriorRef.current.entrySpot = spot;
              shipInteriorRef.current.entryYaw = entered.entryYaw;
              shipInteriorRef.current.local = entry ? { x: entry.x, y: entry.y, z: entry.z, vy: 0 } : null;
              shipInteriorRef.current.entering = false;
              shipInteriorRef.current.interiorReady = entryWasMounted;
              shipInteriorRef.current.enteredAtMs = Date.now();
              if (entry) {
                camera.position.set(
                  SHIP_INTERIOR_POCKET[0] + entry.x,
                  SHIP_INTERIOR_POCKET[1] + entry.y + SHIP_INTERIOR_EYE_HEIGHT_M,
                  SHIP_INTERIOR_POCKET[2] + entry.z,
                );
                camera.rotation.order = 'YXZ';
                camera.rotation.set(camera.rotation.x, entry.yaw, 0);
              }
            }, { manualLift: true });
            shipInteriorRef.current.fadeLift = entryFadeLift;
            return; // skip the hub collision — the fade/teleport owns the camera now
          }
        }

        resolveFlightCollision(
          { x: prevX, y: prevY, z: prevZ },
          camera.position,
          1.2
        );
      }

      // SHIP INTERIOR PRELOAD (mount round): the nearest airlock
      // within 30 m preloads its interior — one at a time (entering
      // another ship unloads the prior one). A mounted interior
      // unmounts when the walker is far AND 30 s have passed since
      // exit (a preload-only mount unmounts once far — the exit clock
      // starts at -1e9, so the grace only bites after a real exit).
      if (shipInteriorRef && !shipInteriorRef.current.shipId && !shipInteriorRef.current.entering) {
        const now = state.clock.elapsedTime;
        let nearest = null;
        let nearestD = Infinity;
        for (const portal of shipPortalsRef.current) {
          const d = Math.hypot(camera.position.x - portal.x, camera.position.y - portal.y, camera.position.z - portal.z);
          if (d < SHIP_INTERIOR_PRELOAD_M && d < nearestD) { nearest = portal.interiorId; nearestD = d; }
        }
        const mounted = shipInteriorRef.current.mounted;
        if (nearest && mounted !== nearest) {
          shipInteriorRef.current.mounted = nearest;
          setMountedShip(nearest);
        } else if (!nearest && mounted) {
          const portal = shipPortalsRef.current.find((p) => p.interiorId === mounted);
          const d = portal ? Math.hypot(camera.position.x - portal.x, camera.position.y - portal.y, camera.position.z - portal.z) : Infinity;
          if (d > SHIP_INTERIOR_PRELOAD_M && now - shipInteriorRef.current.exitAt > SHIP_INTERIOR_CACHE_S) {
            shipInteriorRef.current.mounted = null;
            setMountedShip(null);
          }
        }
      }

      camera.fov = THREE.MathUtils.lerp(camera.fov, controls.current.zoom, delta * 5);
      camera.updateProjectionMatrix();
    }
    else if (launchState === 'baseball_flight') {
      // HUB BASEBALL (Merlin, Nov 26, 2026): the camera IS the ball.
      // Every frame the camera sits at the ball position and looks
      // along the velocity; when speed is ~0 the last real direction
      // holds so the view never snaps. Drag-look is ignored here —
      // the ball steers, the camera follows — and the look deltas are
      // consumed so they can't leak into freeroam after the handoff.
      // When the flight ref reports ended, teleport to the plate
      // viewpoint (plate + ball + scoreboard in frame) and hand off
      // to hub_freeroam exactly once (handedOff guard). The controller
      // fires 'end' to the page in the same frame's earlier useFrame
      // (it mounts before this controller), so the page's submit +
      // state flip land after this teleport, never before it.
      if (controls.current) {
        controls.current.lookDeltaX = 0;
        controls.current.lookDeltaY = 0;
      }
      const bf = baseballFlightRef && baseballFlightRef.current;
      const fl = bf ? bf.flight : null;
      if (fl) {
        if (!bf.lastDir) bf.lastDir = new THREE.Vector3(0, 0, -1);
        flightVec3(fl.pos, _bbPos);
        camera.position.copy(_bbPos);
        flightVec3(fl.vel, _bbLook);
        if (_bbLook.lengthSq() > 0.25) bf.lastDir.copy(_bbLook).normalize();
        _bbLook.copy(_bbPos).addScaledVector(bf.lastDir, 100);
        camera.lookAt(_bbLook);
        if (fl.ended && !bf.handedOff) {
          bf.handedOff = true;
          camera.position.set(PLATE_VIEW_POS[0], PLATE_VIEW_POS[1], PLATE_VIEW_POS[2]);
          camera.lookAt(PLATE_VIEW_LOOKAT[0], PLATE_VIEW_LOOKAT[1], PLATE_VIEW_LOOKAT[2]);
          setLaunchState('hub_freeroam');
        }
      }
      // No flight yet (the swing edge lands a frame after the state
      // flip): hold the camera where it is — the controller starts the
      // flight on the next frame.
    }
    else if (launchState === 'to_bike') {
      // Fly the camera from wherever it is into the rider's seat on the bike.
      // Yaw-aware: the bike may have been left pointing anywhere after a ride.
      lookYaw.current = 0;
      lookPitch.current = 0;
      const bikeObj = bikeRef.current;
      const bp = bikeObj ? bikeObj.position : new THREE.Vector3(...BIKE_PARK_POS);
      const yaw = bikeObj ? bikeObj.rotation.y : 0;
      const off = rotateOffsetByYaw(RIDER_OFFSET, yaw);
      const rider = new THREE.Vector3(bp.x + off.x, bp.y + off.y, bp.z + off.z);
      camera.position.lerp(rider, Math.min(1, delta * 2.5));

      const fwd = bikeForward(yaw);
      const look = new THREE.Vector3(
        bp.x + fwd.x * BIKE_LOOK_AHEAD,
        bp.y + 1.0,
        bp.z + fwd.z * BIKE_LOOK_AHEAD
      );
      const currentQuat = camera.quaternion.clone();
      camera.lookAt(look);
      const targetQuat = camera.quaternion.clone();
      camera.quaternion.copy(currentQuat);
      camera.quaternion.slerp(targetQuat, Math.min(1, delta * 3));

      if (camera.position.distanceTo(rider) < 0.8) {
        // Clean handoff: seed the flight model from the bike's real pose and
        // hand the rig to the controller until dismount.
        const p = bikeObj ? bikeObj.position : new THREE.Vector3(...BIKE_PARK_POS);
        bikeFlight.current = createBikeFlightState([p.x, p.y, p.z], yaw);
        if (bikeObj) {
          bikeObj.userData.flying = true;
          // Park the hover bob at the mount point so there's no pop.
          bikeObj.userData.baseY = p.y;
        }
        setLaunchState('on_bike');
      }
    }
    else if (launchState === 'on_bike') {
      // Mounted flight: W/S (or joystick) throttles, A/D steers, FLIGHT AXIS
      // switches W/S between forward/reverse and climb/descend. The camera
      // rides in the rider's seat, facing the bike's nose; drag looks around.
      // Input mapping lives in lib/flight-axis.js (bikeAxisInput): in
      // vertical mode the same stick/keys that throttle forward now climb
      // and descend instead — tilt steers that channel too, but only
      // while the axis is vertical (lib/use-tilt.js).
      const c = controls.current;
      if (!bikeFlight.current) {
        const p0 = bikeRef.current ? bikeRef.current.position : new THREE.Vector3(...BIKE_PARK_POS);
        const y0 = bikeRef.current ? bikeRef.current.rotation.y : 0;
        bikeFlight.current = createBikeFlightState([p0.x, p0.y, p0.z], y0);
        if (bikeRef.current) bikeRef.current.userData.flying = true;
      }
      const st = bikeFlight.current;
      const input = bikeAxisInput({
        keyW: c.keyW,
        keyS: c.keyS,
        keyA: c.keyA,
        keyD: c.keyD,
        moveX: c.moveX,
        moveY: c.moveY,
        axis: flightAxis,
      });

      const step = Math.min(delta, 0.05);
      const prevPos = { x: st.pos.x, y: st.pos.y, z: st.pos.z };
      stepBikeFlight(st, input, step, BIKE_TUNING);

      // Solid hub: a bump deflects and scrubs speed — never kills the ride.
      if (resolveFlightCollision(prevPos, st.pos, 3)) {
        st.speed *= 0.3;
        st.vertSpeed *= 0.3;
      }

      const t = state.clock.elapsedTime;
      if (bikeRef.current) {
        // Controller owns the mounted ride: pose + gentle hover bob +
        // bank into turns. (No hub bike object anymore — this only runs
        // if a bike ref is ever attached again.)
        bikeRef.current.position.set(
          st.pos.x,
          st.pos.y + Math.sin(t * 2.2) * 0.25,
          st.pos.z
        );
        bikeRef.current.rotation.y = st.yaw;
        bikeRef.current.rotation.z = THREE.MathUtils.lerp(
          bikeRef.current.rotation.z,
          // Bank INTO the turn: positive steer (right) leans the bike right
          // — in the bike's local frame its top tips toward −X, the rider's
          // right when facing the +Z nose, which is positive rotation.z.
          // (Sign flipped with the 2026-10-21 steering fix in bike-flight.)
          input.steer * 0.38,
          Math.min(1, step * 6)
        );
      }

      const off = rotateOffsetByYaw(RIDER_OFFSET, st.yaw);
      camera.position.set(st.pos.x + off.x, st.pos.y + off.y, st.pos.z + off.z);

      lookYaw.current -= c.lookDeltaX * 0.003;
      lookPitch.current -= c.lookDeltaY * 0.003;
      lookPitch.current = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, lookPitch.current));
      c.lookDeltaX = 0;
      c.lookDeltaY = 0;

      camera.rotation.order = 'YXZ';
      camera.rotation.set(lookPitch.current, Math.PI + st.yaw + lookYaw.current, 0);
    }
    else if (launchState === 'to_glider') {
      // Fly the camera from wherever it is into the chase seat
      // behind the glider. The glider materialises ahead of the
      // camera and auto-mounts (the speeder's rule); the flight
      // model is seeded from its real pose. The camera's own
      // forward (pitch-free) sets the spawn heading, so the glider
      // always appears where the rider is already looking.
      lookYaw.current = 0;
      lookPitch.current = 0;
      gliderDist.current = GLIDER_CAM_FOLLOW_DIST;
      const gst = gliderStateRef.current;
      if (!gst.summoned) {
        camera.getWorldDirection(_gliderFwd);
        const fwdLen = Math.hypot(_gliderFwd.x, _gliderFwd.z) || 1;
        const fwdX = _gliderFwd.x / fwdLen;
        const fwdZ = _gliderFwd.z / fwdLen;
        summonGlider(
          gst,
          {
            x: camera.position.x + fwdX * GLIDER_SPAWN_AHEAD,
            y: camera.position.y,
            z: camera.position.z + fwdZ * GLIDER_SPAWN_AHEAD,
            yaw: Math.atan2(fwdX, fwdZ),
          },
          gliderVariant,
        );
        gliderFlight.current = createGliderFlightState(
          [gst.pos.x, gst.pos.y, gst.pos.z],
          gst.yaw,
        );
      }
      if (!gliderFlight.current) {
        gliderFlight.current = createGliderFlightState(
          [gst.pos.x, gst.pos.y, gst.pos.z],
          gst.yaw,
        );
      }
      const st = gliderFlight.current;
      const bobY = gliderBobY(state.clock.elapsedTime);
      if (gliderRef.current) {
        gliderRef.current.position.set(st.pos.x, st.pos.y + bobY, st.pos.z);
        gliderRef.current.rotation.set(0, st.yaw, 0);
      }
      const gpose = gliderCameraPose({
        pos: { x: st.pos.x, y: st.pos.y + bobY, z: st.pos.z },
        yaw: st.yaw,
        speedFrac: 0,
        lookYaw: 0,
        lookPitch: 0,
        dist: GLIDER_CAM_FOLLOW_DIST,
      });
      _gliderCamPos.set(gpose.cx, gpose.cy, gpose.cz);
      camera.position.lerp(_gliderCamPos, Math.min(1, delta * 2.5));

      const currentQuat = camera.quaternion.clone();
      camera.rotation.order = 'YXZ';
      camera.rotation.set(gpose.rotX, gpose.rotY, 0);
      const targetQuat = camera.quaternion.clone();
      camera.quaternion.copy(currentQuat);
      camera.quaternion.slerp(targetQuat, Math.min(1, delta * 3));

      if (camera.position.distanceTo(_gliderCamPos) < 0.8) {
        setLaunchState('on_glider');
      }
    }
    else if (launchState === 'on_glider') {
      // Mounted glider flight: W/S (or joystick) throttles, A/D
      // steers, FLIGHT AXIS switches W/S between forward/reverse
      // and climb/descend — the same input mapping as the bike
      // (lib/flight-axis.js bikeAxisInput). The camera rides the
      // chase pose from lib/hub-glider-camera.js (the one
      // adjustable place); drag looks around and eases back to
      // centred on release (shared recenterLookOffset — the
      // auto-centre the hub bike never had).
      const c = controls.current;
      if (!gliderFlight.current) {
        const gp = gliderStateRef.current;
        gliderFlight.current = createGliderFlightState(
          [gp.pos.x, gp.pos.y, gp.pos.z],
          gp.yaw,
        );
      }
      const st = gliderFlight.current;
      const input = bikeAxisInput({
        keyW: c.keyW,
        keyS: c.keyS,
        keyA: c.keyA,
        keyD: c.keyD,
        moveX: c.moveX,
        moveY: c.moveY,
        axis: flightAxis,
      });

      const step = Math.min(delta, 0.05);
      const prevPos = { x: st.pos.x, y: st.pos.y, z: st.pos.z };
      stepGliderFlight(st, input, step, GLIDER_TUNING);

      // Solid hub: a bump deflects and scrubs speed — never kills the ride.
      if (resolveFlightCollision(prevPos, st.pos, 3)) {
        st.speed *= 0.3;
        st.vertSpeed *= 0.3;
      }

      const t = state.clock.elapsedTime;
      const speedFrac = speedFraction(st.speed, GLIDER_TUNING.maxSpeed);
      // The follow distance eases toward its speed target — a
      // speed change never pops the camera.
      gliderDist.current += (followDistanceAt(speedFrac) - gliderDist.current) * Math.min(1, step * 3);
      const bobY = gliderBobY(t);
      if (gliderRef.current) {
        gliderRef.current.position.set(st.pos.x, st.pos.y + bobY, st.pos.z);
        gliderRef.current.rotation.y = st.yaw;
        gliderRef.current.rotation.z = THREE.MathUtils.lerp(
          gliderRef.current.rotation.z,
          // Bank INTO the turn: positive steer (right) leans the
          // board right — the bike's 0.38, carried in the camera
          // module as GLIDER_CAM_BANK_MAX.
          bankAngleAt(input.steer),
          Math.min(1, step * 6),
        );
      }
      // Keep the summon state in step with the flight model so a
      // dismount plants the rider where the craft actually is.
      const sum = gliderStateRef.current;
      sum.pos.x = st.pos.x;
      sum.pos.y = st.pos.y;
      sum.pos.z = st.pos.z;
      sum.yaw = st.yaw;
      sum.speed = st.speed;

      // Drag-look: follows the finger while dragging; on release
      // the offset eases back to centred (never a snap).
      if (c.lookDeltaX !== 0 || c.lookDeltaY !== 0) {
        lookYaw.current -= c.lookDeltaX * 0.003;
        lookPitch.current -= c.lookDeltaY * 0.003;
        lookPitch.current = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, lookPitch.current));
      } else if (Math.abs(lookYaw.current) > 0.001 || Math.abs(lookPitch.current) > 0.001) {
        const eased = recenterLookOffset({ yaw: lookYaw.current, pitch: lookPitch.current }, step);
        lookYaw.current = eased.yaw;
        lookPitch.current = eased.pitch;
      }
      c.lookDeltaX = 0;
      c.lookDeltaY = 0;

      const gpose2 = gliderCameraPose({
        pos: { x: st.pos.x, y: st.pos.y + bobY, z: st.pos.z },
        yaw: st.yaw,
        speedFrac,
        lookYaw: lookYaw.current,
        lookPitch: lookPitch.current,
        dist: gliderDist.current,
      });
      camera.position.set(gpose2.cx, gpose2.cy, gpose2.cz);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(gpose2.rotX, gpose2.rotY, 0);
      if (Math.abs(camera.fov - gpose2.fov) > 0.01) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, gpose2.fov, Math.min(1, step * 3));
        camera.updateProjectionMatrix();
      }
    }
    else if (launchState === 'returning_to_satellite') {
      // Launching (possibly from the bike): stand the flight model down so
      // the rig resumes its parked hover wherever it was left.
      if (bikeRef.current && bikeRef.current.userData.flying) {
        bikeRef.current.userData.flying = false;
        bikeRef.current.userData.baseY = bikeRef.current.position.y;
      }
      bikeFlight.current = null;
      // Launching from the glider: the glider despawns (its rule —
      // nothing is ever left parked) and its flight model stands down.
      if (gliderStateRef.current && gliderStateRef.current.summoned) {
        dismountGlider(gliderStateRef.current);
      }
      gliderFlight.current = null;

      const viewPos = new THREE.Vector3(dropTarget[0], 65, dropTarget[2] + 35);
      camera.position.lerp(viewPos, delta * 4);

      const currentQuat = camera.quaternion.clone();
      camera.lookAt(new THREE.Vector3(...dropTarget));
      const targetQuat = camera.quaternion.clone();
      camera.quaternion.copy(currentQuat);
      camera.quaternion.slerp(targetQuat, delta * 6);

      if (camera.position.distanceTo(viewPos) < 2) {
        setBulletY(40); 
        setLaunchState('dropping');
      }
    }
    else if (launchState === 'dropping') {
      const newY = bulletY - delta * 15; 
      setBulletY(newY);
      bulletRef.current.position.set(dropTarget[0], newY, dropTarget[2]);
      
      const camTarget = new THREE.Vector3(dropTarget[0], newY + 8, dropTarget[2] + 5);
      camera.position.lerp(camTarget, delta * 5);
      
      const lookPos = new THREE.Vector3(dropTarget[0], newY - 10, dropTarget[2]);
      const currentQuat = camera.quaternion.clone();
      camera.lookAt(lookPos);
      const targetQuat = camera.quaternion.clone();
      camera.quaternion.copy(currentQuat);
      camera.quaternion.slerp(targetQuat, delta * 8);

      if (newY <= ATMOSPHERE_Y + 10) setLaunchState('portal_opening');
    }
    else if (launchState === 'portal_opening') {
      portalRef.current.scale.lerp(new THREE.Vector3(8, 8, 8), delta * 5);
      portalRef.current.rotation.z += delta * 2;
      
      const newY = bulletY - delta * 15;
      setBulletY(newY);
      bulletRef.current.position.set(dropTarget[0], newY, dropTarget[2]);
      
      const camTarget = new THREE.Vector3(dropTarget[0], newY + 5, dropTarget[2] + 2);
      camera.position.lerp(camTarget, delta * 5);
      
      const lookPos = new THREE.Vector3(dropTarget[0], ATMOSPHERE_Y, dropTarget[2]);
      const currentQuat = camera.quaternion.clone();
      camera.lookAt(lookPos);
      const targetQuat = camera.quaternion.clone();
      camera.quaternion.copy(currentQuat);
      camera.quaternion.slerp(targetQuat, delta * 8);

      if (newY <= ATMOSPHERE_Y - 2) setLaunchState('entering');
    }
    else if (launchState === 'entering') {
      camera.position.lerp(new THREE.Vector3(dropTarget[0], ATMOSPHERE_Y - 5, dropTarget[2]), delta * 8);
      portalRef.current.rotation.z += delta * 5;
      
      if (camera.position.y < ATMOSPHERE_Y && !routed.current) {
        routed.current = true;
        // The satellite drop now hands off to the vortex tube (Merlin,
        // 2026-10-29) — the fullscreen ride carries the user the last
        // stretch, then the caller routes. External links skip the tube.
        if (onSatellitePortal) {
          onSatellitePortal(targetRoute);
        } else if (targetRoute.startsWith('http')) {
          window.location.href = targetRoute;
        } else {
          router.push(targetRoute);
        }
      }
    }
    prevLaunchRef.current = launchState;
  });

  return (
    <group>
      {(launchState === 'dropping' || launchState === 'portal_opening') && (
        <mesh ref={bulletRef} position={[dropTarget[0], bulletY, dropTarget[2]]}>
          <cylinderGeometry args={[1.5, 1.5, 6, 32, 1, true]} />
          <meshBasicMaterial map={payloadTex} color="#ffffff" transparent opacity={0.95} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      )}
      {(launchState === 'portal_opening' || launchState === 'entering') && (
        <mesh ref={portalRef} position={PORTAL_POS} rotation={[-Math.PI / 2, 0, 0]} scale={0}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial map={portalTex} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function TextureProvider({ onLaunchExternal, appState, hubFirstFrame }) {
  const [textures, setTextures] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loader = new THREE.TextureLoader();
    const texKeys = ['propTex', 'bodyTex', 'hullTex', 'tailTex', 'adTex', 'backingTex'];
    const urls = [
      '/IMG_3078.jpeg',
      '/IMG_3079.jpeg',
      '/IMG_3077.jpeg',
      '/IMG_3076.jpeg',
      '/98e9a2ae9bd79f47859ccfabbdbc6f51.jpeg',
      // Hub graphics (Dec 8, 2026): the tower backing wrap. A missing
      // catalog entry resolves to null — the loader's error fallback
      // (a 1x1 grey texture) keeps the tower rendering.
      texturePath('god-tower-backing')
    ];
    
    let loadedCount = 0;
    let settled = false;
    const loadedTextures = {};

    const checkComplete = () => {
      if (loadedCount === urls.length && isMounted && !settled) {
        settled = true;
        Object.values(loadedTextures).forEach(t => {
          if (t && t.isTexture) {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            t.colorSpace = THREE.SRGBColorSpace;
          }
        });
        // The ad creative maps onto the single tall 12.64×27.33 panel
        // faces (3-1 conversion, Dec 8, 2026): cover-fit it
        // (center-crop, no stretch) instead of warping the source art.
        // NOTE: this texture is shared with the god panels (whose
        // planes are 3.8x4.5, never fit for themselves) — splitting
        // their fit is a follow-up, not done here.
        // The body/hull/prop/tail textures are cylinder wraps — tiling is
        // correct for those, so they keep plain repeat wrapping.
        try {
          const ad = loadedTextures.adTex;
          if (ad && ad.isTexture && ad.image && ad.image.width > 1) {
            applyCoverFit(ad, ad.image.width, ad.image.height, 12.64, 41.0 / 1.5);
          }
        } catch { /* honest fallback: uncorrected mapping, never a crash */ }
        setTextures(loadedTextures);
      }
    };

    const blankTex = () => {
      const blank = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255]), 1, 1, THREE.RGBAFormat);
      blank.needsUpdate = true;
      return blank;
    };
    urls.forEach((url, i) => {
      loader.load(url, (tex) => {
        if (settled) return;
        loadedTextures[texKeys[i]] = tex;
        loadedCount++;
        checkComplete();
      }, undefined, (err) => {
        if (settled) return;
        loadedTextures[texKeys[i]] = blankTex();
        loadedCount++;
        checkComplete();
      });
    });
    // Dec 28 2026 (hub empty-load footage): TextureProvider returns
    // null until ALL six tower textures land — one hung request
    // (no load, no error) left every tower/board missing forever.
    // After 5 s, missing faces wear the honest blank and the
    // towers mount; late textures are ignored (settled latch).
    const hangTimer = window.setTimeout(() => {
      if (!isMounted || settled) return;
      texKeys.forEach((k) => { if (!loadedTextures[k]) loadedTextures[k] = blankTex(); });
      loadedCount = urls.length;
      checkComplete();
    }, 5000);

    return () => { isMounted = false; window.clearTimeout(hangTimer); };
  }, []);

  // Manager-wired billboards (Merlin, 2026-10-27): the live manifest
  // is repo content written by the builder via the push path — never
  // by the manager page. A missing manifest (or a failed fetch) just
  // means no overrides: the rotating inventory below stays as-is.
  const [billboardManifest, setBillboardManifest] = useState(null);
  useEffect(() => {
    let live = true;
    fetch('/billboards/manifest.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (live) setBillboardManifest(json); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  // Stopped billboard ads (paused for short credit, or cancelled on
  // opt-out): the hub drops their manifest entries so the ad stops
  // showing without a manifest rewrite. A missing endpoint (or a
  // failed fetch) just means nothing is stopped.
  const [stoppedBillboards, setStoppedBillboards] = useState([]);
  useEffect(() => {
    let live = true;
    fetch('/api/billboard-requests/paused')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (live && json) setStoppedBillboards(json.stopped || []); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  // Active solo billboards (whole-space purchases, Merlin's playlist
  // rule 2026-10-27): the hub forces a solo board to the buyer's ad
  // alone from live subscription state, so a solo takes its number
  // immediately — even before the next manifest wire — and the house
  // ad + rotating entries stay off that number for the solo term. A
  // missing endpoint (or a failed fetch) just means no solo boards.
  const [soloBillboards, setSoloBillboards] = useState([]);
  useEffect(() => {
    let live = true;
    fetch('/api/billboards/solo')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (live && json) setSoloBillboards(json.solo || []); })
      .catch(() => {});
    return () => { live = false; };
  }, []);

  // Deterministic ad panels per tower (panel 0 = Merlin's native stake.com
  // slot on every tower; panels 1–3 rotate the real billboard inventory).
  // Memoized so the memoized GodTower never sees a fresh array identity.
  // NOTE: this hook MUST stay above the early return below — React requires
  // every hook to run on every render in the same order. When it sat below
  // `if (!textures) return null`, the first render ran 2 hooks and the
  // post-load render ran 3, throwing React error #310 and white-screening
  // the homepage (2026-10-01). panelsForTower is deterministic and does not
  // depend on `textures`, so hoisting is behavior-preserving.
  // Manager overrides (when the manifest lands) replace the slot for
  // their billboard number — including stake numbers Merlin explicitly
  // sets — and leave every other panel on the base assignment.
  // Stopped ads (paused or cancelled) are dropped from the overrides
  // first, so a billboard whose only ad stopped falls back to its
  // base inventory slot instead of showing a dead ad. Active solos
  // resolve inside manifestToOverrides (solo entry alone on its
  // number, even when the manifest is stale).
  const towerPanels = useMemo(
    () => {
      const soloMap = new Map(
        (soloBillboards || []).map((s) => [Number(s.billboardNumber), s])
      );
      const overrides = dropPausedOverrides(manifestToOverrides(billboardManifest, soloMap), stoppedBillboards);
      // Omega house default (Merlin, Dec 28 2026): every board with
      // no placed/paid ad wears the Omega flag video; a placed ad
      // overrides only its designated board (overrides above).
      return GOD_TOWER_SPOTS.map((_, i) => applyOmegaHouseDefault(
        applyOverridesToTowerPanels(panelsForTower(i), i, overrides), i, billboardNumberFor));
    },
    [billboardManifest, stoppedBillboards, soloBillboards]
  );

  // Billboard video load gate (Merlin, 2026-11-25 — hub crash
  // round): billboard video CONTENT must not load until everything
  // else has loaded AND the hub intro rotation has ended. Release
  // once when all three hold — tower textures loaded (textures
  // non-null), first frame rendered (hubFirstFrame, via
  // FirstFrameReporter → onFirstFrame), and the intro rotation
  // over (appState !== 'hub_intro' — the nano assembly ends on
  // its timer or any user input, and the sun-base exit path lands in
  // hub_freeroam too). One-way latch in GodTower: calling release
  // again is a no-op, and a user already in freeroam releases on
  // the first pass — never re-held. Deliberately NOT gated on the
  // manifest / paused / solo fetches above: they have no timeout
  // and no completion flag, so waiting on them could stall the
  // gate forever. NOTE the timing: the nano assembly usually ends
  // while the entrance/tutorial overlays are still up, so this
  // gate is typically already satisfied before the user sees the
  // hub — that is the order as given (loaded + rotation ended),
  // with no overlays-dismissed condition added.
  useEffect(() => {
    if (textures && hubFirstFrame && appState !== 'hub_intro') {
      releasePanelVideoLoad();
    }
  }, [textures, appState, hubFirstFrame]);

  // Panel videos preload in the BACKGROUND (Merlin, 2026-10-27 fix):
  // towers render immediately on mount — NEVER gated on video load,
  // manifest settle, or any list. The 2026-10-27 gate hid the whole
  // satellite system on his phone: the manifest fetch has no timeout
  // (a stall leaves the gate shut forever), and a detached video
  // element on iOS may never fire canplay, so the 20s per-URL timeout
  // path held towers back for the full window. The preload still
  // runs in strict billboard-number order 1→44 whenever the tower
  // panels change, so downloads start early; each panel swaps its
  // video in the moment its URL is ready, and until then shows the
  // honest branded face, never black or blank.
  useEffect(() => {
    preloadHubPanelVideos(towerPanels).catch(() => {});
    return undefined;
  }, [towerPanels]);

  if (!textures) return null;

  // One tower satellite per god-menu category (Merlin, 2026-09-30) —
  // the Zeus pattern with the name and color changed per category.
  // Colors come from the god bands so towers match their ring satellites.
  return (
    <>
      {GOD_TOWER_SPOTS.map((spot, i) => (
        <GodTower
          key={spot.god}
          god={spot.god}
          color={GOD_BANDS[i].color}
          position={spot.pos}
          onLaunchExternal={(url) => onLaunchExternal(url, spot.pos)}
          textures={textures}
          panels={towerPanels[i]}
          towerIndex={i}
        />
      ))}
    </>
  );
}


// ---------------------------------------------------------------------------
// SystemRings — the grand rings of the planetary system
// (Merlin, 2026-10-20): eleven rainbow rings centered on MARS
// (MARS_CENTER, lib/god-orbits.js) — they belong to the planet, out
// where the planets live. The loading spot is dead center of the hub
// and the satellites' circle (the towers at 150 — no longer colliders
// since Nov 24, pass-through by Merlin's order, so the visual ring
// itself is the boundary) is the boundary: no part of any ring is inside that circle or
// between the loading spot and the satellites (nearest ring arc
// ≈ 201 from ORBIT_CENTER; the planets share this outer zone at
// lanes 195–231 and clear the ring tori by ≈ 17, sampled). The
// first ring (52) sits just
// outside Mars' sphere (r45), the family steps +4 out to 92. Static,
// NOT part of the satellites' counter-rotating assembly. Near-flat
// alternating tilts (SYSTEM_RING_TILTS, ≤ 0.009 rad). Radii/tilts
// live in lib/god-orbits.js.
// ---------------------------------------------------------------------------
function SystemRings() {
  // System ring wrap (Dec 8, 2026): one near-white band graphic, tinted
  // per ring by the build (the hsl colour is the tint). Loaded via
  // useTexture — this sits INSIDE the Suspense boundary in the Canvas.
  const ringTextures = useHubWrapTextures(['hub-rings.zip']);
  const systemBand = wrapTextureForHub(ringTextures, 'system-ring');
  return (
    <group position={[MARS_CENTER.x, MARS_CENTER.y, MARS_CENTER.z]}>
      {SYSTEM_RING_RADII.map((R, i) => (
        <group key={R} rotation={[0, 0, SYSTEM_RING_TILTS[i]]}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[R, 0.2, 8, 256]} />
            <meshBasicMaterial
              map={systemBand || undefined}
              color={`hsl(${Math.round((i * 360) / SYSTEM_RING_RADII.length)}, 85%, 60%)`}
              transparent
              opacity={0.85}
              fog={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}


// ---------------------------------------------------------------------------
// StaticColliders — solid-geometry registration for the hub's big bodies.
// Satellites, Moon, asteroids, and the god towers register their own (live)
// colliders; Earth, Sun, and Mars are static and live here.
// Everything solid: bounce/deflect, never kill. Portals stay the sole
// pass-through exception (they're launch effects, not colliders).
// ---------------------------------------------------------------------------
function StaticColliders({ earthGone }) {
  useEffect(() => {
    // While Earth is gone (Oblivion cycle active) its collider goes
    // too — the countdown cube is not a wall, and the no-barriers
    // law means nothing invisible may block flight where Earth was.
    if (!earthGone) registerCollider('earth', () => ({ ...EARTH_CENTER }), EARTH_RADIUS + 1);
    registerCollider('sun', () => ({ x: 0, y: 158.75, z: 662.5 }), 68);
    registerCollider('mars', () => ({ ...MARS_CENTER }), MARS_RADIUS);
    PLANETS.forEach((p) => registerCollider('planet-' + p.key, () => ({ ...p.center }), p.radius));
    return () => {
      ['earth', 'sun', 'mars', ...PLANETS.map((p) => 'planet-' + p.key)].forEach(unregisterCollider);
    };
  }, [earthGone]);
  return null;
}


// ---------------------------------------------------------------------------
// FirstFrameReporter — fires onFirstFrame once, on the Canvas's first
// frame tick (R3F useFrame runs before that frame draws, so the
// scene's synchronous mount work — geometry, materials, the 24
// generated planet wraps — is done by the time it fires). Renders
// nothing. Lives inside the Canvas because useFrame only works there.
function FirstFrameReporter({ onFirstFrame }) {
  const firedRef = useRef(false);
  useFrame(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    try { onFirstFrame?.(); } catch {}
  });
  return null;
}

// CameraPositionReporter — Solar Suite Round 1 (Merlin, Dec 12,
// 2026): writes the hub camera position into the page-owned
// solarPosRef every frame, so the page can show the solar-suite
// orb once the user flies past the hub boundary and birth a
// system where they stand. Renders nothing.
function CameraPositionReporter({ solarPosRef }) {
  useFrame((state) => {
    if (!solarPosRef) return;
    const p = state.camera.position;
    if (!solarPosRef.current) solarPosRef.current = { x: 0, y: 0, z: 0 };
    solarPosRef.current.x = p.x;
    solarPosRef.current.y = p.y;
    solarPosRef.current.z = p.z;
  });
  return null;
}

// HubScene — the client-only 3D hub scene itself. Mounted by the guarded
// HomeScene wrapper below (app/page.jsx loads the wrapper through
// next/dynamic with ssr:false). All DOM/UI around it stays in the page.
// Canvas props, child order, and every prop below are byte-identical to
// the inline version that used to live in app/page.jsx — pure code-split —
// with ONE deliberate addition: the Canvas onCreated hook that routes a
// live WebGL context loss to the wrapper's fallback.
// ---------------------------------------------------------------------------
function HubScene({
  bgVideoOk,
  appState,
  setAppState,
  satIndex,
  targetRoute,
  controlsRef,
  flightAxis,
  adWindowRef,
  activeSatTarget,
  bikeRef,
  // HUB SOLAR-SAIL GLIDER (Merlin, Nov 27, 2026): the page-owned
  // mesh ref + summon-state ref + picked variant. The wrapper passes
  // every page prop through via {...sceneProps}, so these arrive here
  // with no wrapper change.
  gliderRef,
  gliderStateRef,
  gliderVariant,
  earthQuatRef,
  earthFocus,
  pendingDest,
  arriveEarth,
  beginEarthDive,
  onEarthGlobeClick,
  // The Oblivion cycle state (lib/oblivion/useOblivionState.js,
  // owned by app/page.jsx): while active, Earth is gone.
  oblivion,
  earthPickMode,
  beginMarsDive,
  marsProfile,
  marsTime,
  marsMode,
  marsInputRef,
  marsFocusReq,
  onMarsSelect,
  marsSelectedId,
  beginPlanetDive,
  planetProfile,
  planetTime,
  planetMode,
  planetInputRef,
  planetFocusReq,
  onPlanetSelect,
  planetSelectedId,
  planetPosRef,
  horseRef,
  onLaunchExternal,
  onBikeDismount,
  onSatellitePortal,
  onHubPortal,
  onGodRealmSelect,
  heavenUnlocked,
  onSunClick,
  onSunPullDone,
  sunPullRef,
  sunExit,
  angleViewRef,
  homeFlightRef,
  solarPosRef,
  onMoonClick,
  // STREAMING DRONES (Merlin, Dec 6, 2026): tap-a-drone callback +
  // the live feed angle, passed down from the wrapper (see below).
  onDroneSelect,
  droneFeedAngle,
  onContextLost,
  onFirstFrame,
  vgogh,
  // HUB BASEBALL (Merlin, Nov 26, 2026): page-owned refs + board data +
  // update callback. The wrapper passes every page prop through via
  // {...sceneProps}, so these arrive here with no wrapper change.
  baseballCmdRef,
  baseballHudRef,
  baseballBoard,
  onBaseballUpdate,
  // SHIP INTERIOR MOUNT (Merlin Dec 8, 2026): the entry/exit fade
  // div ref, passed down from the wrapper (see below).
  shipFadeRef,
}) {
  // Keep the quaternion ref initialized without the page needing three.js.
  if (!earthQuatRef.current) earthQuatRef.current = new THREE.Quaternion();

  // Effect-video textures for the black-hole portal and payload bay
  // (browser-compatible MP4; SequenceController falls back to a plain
  // material if a file is missing — honest, never a fake video).
  const [payloadTex, setPayloadTex] = useState(null);
  const [kingHoleTex, setKingHoleTex] = useState(null);
  // LITE MODE (Dec 16 reload-loop round): armed in localStorage by
  // repeat unstable boots (lib/hub-reload-guard.js). Caps the heavy
  // vista at tier 1, DPR 1, no shadows, no Bloom, no effect videos
  // — the hub must survive on a phone that just crashed twice.
  // Read in an effect so SSR/first render agree.
  const [hubLite, setHubLite] = useState(false);
  useEffect(() => { setHubLite(recordHubBoot().lite); }, []);
  useEffect(() => {
    // Effect videos wait for freeroam and never load in lite mode:
    // two autoplaying VideoTextures during assembly were pure
    // decoder + GPU memory pressure (Dec 16 reload-loop round).
    if (hubLite || appState === 'hub_intro') return undefined;
    const delay = window.setTimeout(() => {
    const loadEffectVideo = (src) => {
      const vid = document.createElement("video");
      vid.src = src; vid.crossOrigin = "Anonymous"; vid.loop = true; vid.muted = true; vid.playsInline = true;
      vid.play().catch(e => console.warn("Auto-play prevented", e));
      const tex = new THREE.VideoTexture(vid);
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };

    setKingHoleTex(loadEffectVideo('/chess/assets/effects/gemini_generated_video_758D2655.mp4'));
    setPayloadTex(loadEffectVideo('/gemini_generated_video_65272AD7.mp4'));
    }, 4000);
    return () => window.clearTimeout(delay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hubLite, appState === 'hub_intro']);

  // First frame, tracked for the billboard video load gate: the
  // wrapper's onFirstFrame (fireHubLoadedOnce) still fires exactly
  // as before — this just also records it here so TextureProvider
  // can release the panel-video hold once textures + intro are
  // done too.
  const [hubFirstFrame, setHubFirstFrame] = useState(false);
  // DEFERRED HEAVY VISTA (Merlin, Dec 16 footage: hub loading
  // struggling + reload loop): during hub_intro only sky, stars,
  // seasonal tree/Earth, Mars, sun and the nano swarm render. The
  // heavy groups (towers/panel videos, ports/ships, user/backdrop
  // planets, asteroids, TIE flight, portals, moon, baseball) mount
  // in staggered tiers after assembly so no single frame pays for
  // the whole vista and iOS memory pressure stays down.
  const [heavyTier, setHeavyTier] = useState(0);
  const inHubIntro = appState === 'hub_intro';
  useEffect(() => {
    if (inHubIntro) { setHeavyTier(0); return undefined; }
    // Tiers spread wider (Dec 16): all three used to land inside
    // 1.7 s of freeroam, stacking texture/video allocation into
    // one memory spike. Lite mode caps at tier 1 (rings, towers,
    // god planets — no ports/ships/user planets/asteroids/TIE).
    const cap = hubLite ? 1 : 3;
    // Dec 28 2026 (hub empty-load footage): tier 1 lands almost
    // immediately after freeroam and the stagger tightens, so the
    // hub reads populated, not empty, while still spreading the
    // mount cost. Deps are the intro BOOLEAN, not appState: every
    // freeroam->bike/glider change used to clear and restart all
    // three timers, so an active user could starve tier 2/3
    // (planets/ports/portals/moon) indefinitely.
    const timers = [
      window.setTimeout(() => setHeavyTier((t) => Math.min(cap, Math.max(t, 1))), 150),
      window.setTimeout(() => setHeavyTier((t) => Math.min(cap, Math.max(t, 2))), 1200),
      window.setTimeout(() => setHeavyTier((t) => Math.min(cap, Math.max(t, 3))), 2600),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [inHubIntro, hubLite]);
  const handleFirstFrame = useCallback(() => {
    setHubFirstFrame(true);
    onFirstFrame?.();
  }, [onFirstFrame]);

  // HUB BASEBALL shared flight ref (created here, owned by
  // BaseballController, read by Baseball + SequenceController):
  //   { flight, ballMesh, holeSlots, lastDir, handedOff, nearPlate,
  //     holeVersion }
  // flight: the createFlight state (null at rest). ballMesh/holeSlots:
  // registered by Baseball. lastDir: last real flight direction (the
  // camera lookAt when speed is ~0). handedOff: the plate-viewpoint
  // handoff ran once for this flight's end.
  const baseballFlightRef = useRef({
    flight: null,
    ballMesh: null,
    holeSlots: [],
    lastDir: new THREE.Vector3(0, 0, -1),
    handedOff: false,
    nearPlate: false,
    holeVersion: 0,
  });

  // SHIP INTERIOR MOUNT (Merlin, Dec 8, 2026): the walker-inside-a-
  // ship state. The hub camera IS the walker, so the inside state is
  // a ref flag — exactly like the Blade Runner walk mode (interiorRef
  // decides inside vs street) — while appState stays 'hub_freeroam'.
  //   shipId: which ship the walker is inside (null = outside)
  //   mounted: which interior scene is mounted (preload/cache)
  //   entrySpot: the dock camera position + exitYaw to return to
  //   entryYaw: the yaw the walker faces on entry (from the portal)
  //   exitAt: clock time of the last exit (-1e9 = never, so a
  //     preload-only mount unmounts once far)
  //   entering/exiting: a fade/teleport is in flight (guards)
  //   exitRequested: the tap exit (exit pane / console Home) asked
  //   boardRequested: a tap on a docked ship / airlock frame asked
  //     to board (click-to-enter) — the interior id to mount, or
  //     null. Consumed by the SequenceController hub branch.
  //   local: the walker's feet inside the interior {x, y, z, vy}
  const shipInteriorRef = useRef({
    shipId: null,
    mounted: null,
    entrySpot: null,
    entryYaw: 0,
    exitAt: -1e9,
    entering: false,
    exiting: false,
    exitRequested: false,
    boardRequested: null,
    local: null,
  });
  // Which interior scene is mounted (drives the ShipInteriors render
  // in ShipsDock; the ref above is the useFrame source of truth).
  const [mountedShip, setMountedShip] = useState(null);
  // The tap exit: the interior exit pane + every console's Home
  // button call onRequestExit -> this flag, consumed by the
  // SequenceController interior branch.
  const onRequestShipExit = useCallback(() => {
    if (shipInteriorRef.current) shipInteriorRef.current.exitRequested = true;
  }, []);
  // COCKPIT FLASH (cockpit-godsize round, Merlin Dec 9, 2026): the
  // interior scene reports when it has committed, so the entry
  // fade can lift knowing the walls are up before it clears.
  const onShipInteriorReady = useCallback(() => {
    if (shipInteriorRef.current) shipInteriorRef.current.interiorReady = true;
  }, []);

  // CLICK-TO-ENTER (Venus Port round, Dec 8 ~05:58): tapping a
  // docked ship (or its airlock frame) boards it — the walker
  // spawns in the COCKPIT, facing out through the one-way
  // mirror. Sets the board flag; the SequenceController hub
  // branch consumes it (same mount path as the portal, cockpit
  // landing instead of the decks). Ignored while already inside
  // a ship — the portal is the way out, not a re-board.
  const onBoardShip = useCallback((dockShipId) => {
    if (!shipInteriorRef.current) return;
    if (shipInteriorRef.current.shipId) return;
    shipInteriorRef.current.boardRequested = interiorIdForDockShip(dockShipId);
  }, []);

  // HUB SOLAR ORB (Merlin, Dec 15, 2026): Go to Ship from the
  // hub solar orb menu boards the chosen ship through the same
  // cockpit flow as tapping the docked ship. The menu lives in
  // SolarSuite; this scene owns boarding, so they meet on the
  // house event bus (lib/hub/solar-orb-menu.js).
  useEffect(() => {
    const onGoToShip = (e) => {
      const shipId = e && e.detail && e.detail.shipId;
      if (shipId) onBoardShip(shipId);
    };
    window.addEventListener('olympus:hub-go-to-ship', onGoToShip);
    return () => window.removeEventListener('olympus:hub-go-to-ship', onGoToShip);
  }, [onBoardShip]);

  // Mars realm (Merlin, 2026-10-21): while appState is 'mars_surface'
  // the hub's visuals stand down entirely and the seeded Mars surface
  // (MarsRealmContent, self-lit with its own sky/fog) renders at the
  // origin instead — the same in-Canvas realm pattern as Earth. The
  // camera controllers need no branch for it: SequenceController and
  // EarthFlightController only act on their own states, so the Mars
  // rig (OrbitControls / FirstPerson) owns the camera here, exactly
  // as EarthWalker owns it in earth_roam.
  const inMars = appState === 'mars_surface';
  // Planet realms (Merlin, 2026-10-22): 'planet_surface' is the same
  // realm pattern with the active planet's profile — hub visuals
  // stand down, the seeded surface renders at the origin, and the
  // camera controllers idle (verified: SequenceController and
  // EarthFlightController branch only on their own named states, so
  // 'planet_surface' — like 'mars_surface' — leaves the camera to
  // the realm's own rig).
  const inPlanet = appState === 'planet_surface';
  const inRealm = inMars || inPlanet;

  // Christmas swap (Merlin, Nov 25, 2026 — "tree where earth is"):
  // while the tree stands in the Earth's place the globe hides —
  // the tree IS the Earth for the season (same click, same menu).
  const earthSwappedForTree = treeVisible(new Date());

  return (
    <>
      <NanoProgressOverlay active={appState === 'hub_intro' && !inRealm} />
      <Canvas shadows={hubLite ? false : 'soft'} dpr={hubLite ? [1, 1] : appState === 'hub_intro' ? [1, 1.25] : [1, 1.5]} gl={{ alpha: true, antialias: false, powerPreference: 'default' }} camera={{ position: [ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z], fov: 52, far: 10000 }} style={{ pointerEvents: 'auto' }} onCreated={({ gl }) => {
        // Pixel-ratio cap (2026-10-26 outage repair): uncapped, a
        // phone renders at its full device pixel ratio (up to 3x),
        // tripling the shaded pixels every frame on top of a heavy
        // scene — the "chunky, brutal" feel in Merlin's footage.
        // 1.75 keeps the hub sharp on phones (the Myriad precedent)
        // at roughly a third of the fill-rate cost.
        // Live context loss (GPU reset, driver hiccup, OS sleep): hand it
        // to the wrapper, which swaps in the 2D fallback — never a dead
        // canvas and never the global error screen.
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault();
          if (onContextLost) onContextLost();
        });
      }}>
        {/* Hub-loaded signal (Merlin, 2026-11-19): the first frame is
            up — the Concourse portal menu may mount now. */}
        <FirstFrameReporter onFirstFrame={handleFirstFrame} />
        <CameraPositionReporter solarPosRef={solarPosRef} />
        {!bgVideoOk && !inRealm && (
          <color key={vgogh ? 'vgogh-bg' : 'std-bg'} attach="background" args={[vgogh ? '#0a1030' : '#050505']} />
        )}
        {/* Thin fog: the tower field (~180 out) must read clearly from
            spawn, not vanish into haze. The realms attach their own
            fog, so the hub's stands down while one is mounted.
            Van Gogh mode fades to deep blue, not black. */}
        {!inRealm && (
          <fogExp2 key={vgogh ? 'vgogh-fog' : 'std-fog'} attach="fog" args={[vgogh ? '#101a4a' : '#050505', 0.0016]} />
        )}
        {!inRealm && (
          <>
            {vgogh ? (
              <VanGoghSky />
            ) : (
              // Endless stars (Merlin, Nov 25, 2026 — infinite hub space):
              // the old drei <Stars> shell sat fixed on the origin, so
              // flying out left the sky behind. HubStars renders the
              // same field (400/200/20000/5) in a shell that rides on
              // the camera — the stars never end, nothing pops in.
              <HubStars />
            )}

            {/* Seasonal decoration cycle: date-driven holiday decor + Merlin's
                Christmas tree (Nov 22 - Twelfth Night). Renders nothing off-season. */}
            <SeasonalDecor
              onTreeSelect={appState === 'hub_freeroam' && !earthPickMode ? beginEarthDive : null}
              onTreeGlobeClick={onEarthGlobeClick}
              earthQuatRef={earthQuatRef}
            />
          </>
        )}

        {!inRealm && <ambientLight intensity={0.4} color="#222233" />}
        {/* GLOW RULE (Merlin, Dec 8): one driver updates every
            registered glowing material per frame, and a 0.1 neutral
            ambient floor keeps surfaces that never glow from ever
            rendering pitch black. */}
        <GlowDistanceDriver />
        {/* Nano assembly bots — hub_intro only, zero freeroam cost. */}
        {!inRealm && <NanoSwarm active={appState === 'hub_intro'} />}
        <ambientLight intensity={AMBIENT_FLOOR} color="#ffffff" />

        <group onClick={(e) => { if (e.point) dispatchHubTouch(e.point); }}>
        {/* Dec 28 2026 (hub empty-load footage): each heavy group
            below carries its OWN Suspense boundary. One shared
            fallback={null} meant a single suspending wrap texture
            (garland/rings/god-ring zips) blanked Earth, Mars, sun,
            towers and planets all at once — an empty hub. Now a
            slow group hides only itself; the rest stays populated. */}
        <Suspense fallback={null}>
          {inMars ? (
            <MarsRealmContent
              key={marsProfile.seed}
              profile={marsProfile}
              timeOfDay={marsTime}
              mode={marsMode}
              inputRef={marsInputRef}
              focusReq={marsFocusReq}
              onSelect={onMarsSelect}
              selectedId={marsSelectedId}
              horseRef={horseRef}
            />
          ) : inPlanet ? (
            <PlanetRealmContent
              key={planetProfile.seed}
              profile={planetProfile}
              timeOfDay={planetTime}
              mode={planetMode}
              inputRef={planetInputRef}
              focusReq={planetFocusReq}
              onSelect={onPlanetSelect}
              selectedId={planetSelectedId}
              posRef={planetPosRef}
              horseRef={horseRef}
            />
          ) : (
          <>
            {!['diving_to_street', 'earth_roam'].includes(appState) && (
              <SunBackground
                freeroam={appState === 'hub_freeroam' || appState === 'on_bike' || appState === 'on_glider'}
                onSelect={appState === 'hub_freeroam' || appState === 'on_bike' || appState === 'on_glider' ? onSunClick : null}
                sunPullRef={sunPullRef}
              />
            )}
            {/* THE OMEGA ARCH + EARTH 2 DOOR — REMOVED 2026-10-31 (Merlin):
                both portals stood just beyond the Sun; the Omega portal
                now lives as a street-light lamp at the bottom of the
                Earth chooser (app/page.jsx chooseOmegaPortal — same
                handleSatellitePortal(OMEGA_ROUTE) the arch called),
                and Earth 2 is reached through the chooser's Earth 2
                button. Components kept (OmegaHubGate, Earth2HubGate)
                but no longer mounted in hub space. */}
          {/* The Oblivion cycle (Merlin's canon, Nov 19 ~00:16):
              while Earth is gone, the globe is not rendered and the
              72-hour countdown cube floats where it was. The globe
              tap is gated in app/page.jsx (beginEarthDive shows the
              timer notice while the cycle is active). */}
          {!oblivion?.active && !earthSwappedForTree && (
            <NexusEarth
              onSelect={appState === 'hub_freeroam' && !earthPickMode ? beginEarthDive : null}
              onGlobeClick={onEarthGlobeClick}
              quatRef={earthQuatRef}
              focus={earthFocus}
              phase={appState}
              spinEnabled={appState === 'hub_intro' || appState === 'hub_freeroam'}
              controls={controlsRef}
            />
          )}
          {oblivion?.active && <OblivionTimerCube remainingMs={oblivion.remainingMs} />}
            {!['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><MarsBackground onSelect={appState === 'hub_freeroam' ? beginMarsDive : null} /></Suspense>)}
            {/* Hub vista hides at street level (2026-10-26, street
                QA 3): god labels, towers, satellites and rainbow
                rings bled through the street sky — same gate the
                Moon and NavBeacons already used. NexusEarth itself
                stays: it IS the street. */}
            {heavyTier >= 2 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><BackdropPlanets onPlanetSelect={appState === 'hub_freeroam' ? beginPlanetDive : null} /></Suspense>)}
            {/* SHIPS part (Blade Runner / spacecraft push, Merlin Dec 6, 2026;
                symmetry round, Dec 8, 2026): the space port — 4 structures,
                evenly spaced on the last ring (ring 4). Port #1 (index 0,
                straight ahead) carries the dock row. */}
            {heavyTier >= 2 && !['diving_to_street', 'earth_roam'].includes(appState) && (
              <Suspense fallback={null}><OrbitPortsGroup>
                {[0, 1, 2, 3].map((i) => (
                  <VenusPort key={`space-port-${i}`} anchor={spacePortAnchor(i)} index={i} />
                ))}
                <ShipsDock mountedShip={mountedShip} onRequestExit={onRequestShipExit} onBoardShip={onBoardShip} onInteriorReady={onShipInteriorReady} />
                <SpawnLever />
              </OrbitPortsGroup></Suspense>
            )}
            <HubTouchGlow />
            {/* SHIPS part (ships foundation, Merlin Dec 7, 2026):
                the dock — the three ships parked near the Venus Port
                platform, so the player can see what they are building
                toward. Same gate as the Venus port. */}
            {/* User-forged planets on the outward spiral (Merlin, 2026-10-30) */}
            {heavyTier >= 2 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><UserPlanets /></Suspense>)}
            {/* The planetary system's grand rainbow rings — fixed frame
                around the planets, outside the satellite hollow. */}
            {heavyTier >= 1 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><SystemRings /></Suspense>)}
            {heavyTier >= 1 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><TextureProvider onLaunchExternal={onLaunchExternal} appState={appState} hubFirstFrame={hubFirstFrame} /></Suspense>)}
            {/* Hub satellite constellation — 24 god planets on ring 3.
                The floating video button's satellite menu is the single way
                into programs — except APOLLO (god-planet realms, Round 1,
                Merlin Dec 10, 2026): tapping the Apollo planet enters its
                realm. The click is gated to hub_freeroam, the same gate as
                the ring-1 planet dives; the other 23 planets have no
                handler, exactly as before. */}
            {heavyTier >= 1 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><HubMessages /></Suspense>)}
            {heavyTier >= 1 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><GodOrbitRings angleViewRef={angleViewRef} onGodSelect={['hub_freeroam', 'on_bike', 'on_glider'].includes(appState) ? onGodRealmSelect : null} /></Suspense>)}
            {/* THE HUB PORTALS (Merlin, 2026-11-13): two horizontal
                nanite discs — Heaven above the tower top (locked
                until 1 Nether Realm visit), Nether below Earth.
                Same street-level gate as the rest of the vista. */}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (
              <Suspense fallback={null}><HubPortals heavenUnlocked={heavenUnlocked} onPortalClick={onHubPortal} /></Suspense>
            )}
            {/* The Moon, the asteroid belt, and the waypoint beacons.
                The Moon hides at street level (2026-10-26 outage
                repair): its Billboard label bled through the street
                sky as a faint "MOON" in Merlin's footage — same gate
                as NavBeacons below, orbit views keep it. */}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (
              <Suspense fallback={null}><HubMoon
                freeroam={appState === 'hub_freeroam' || appState === 'on_bike' || appState === 'on_glider'}
                onSelect={appState === 'hub_freeroam' || appState === 'on_bike' || appState === 'on_glider' ? onMoonClick : null}
              /></Suspense>
            )}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><AsteroidField /></Suspense>)}
            {/* Occasional twin-panel fighter fly-throughs across the
                front vista (Merlin, 2026-10-23) — the lane, schedule
                and clearance proof live in lib/hub-flight.js. */}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><HubTieFlight /></Suspense>)}
            {/* Hide waypoint beacons at street level (they're orbit navigation aids) */}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (<Suspense fallback={null}><NavBeacons /></Suspense>)}
            {/* HUB BASEBALL (Merlin, Nov 26, 2026): the ball, home plate,
                black holes and scoreboard. Same street-level gate as the
                rest of the vista — hidden in diving_to_street/earth_roam
                and in the Mars/planet realms (this whole fragment stands
                down there). The controller mounts before
                SequenceController so its useFrame runs first each frame:
                'end' fires before the camera handoff reads it. */}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (
              <Suspense fallback={null}><Baseball
                baseballBoard={baseballBoard}
                baseballHudRef={baseballHudRef}
                flightRef={baseballFlightRef}
              /></Suspense>
            )}
            {heavyTier >= 3 && !['diving_to_street', 'earth_roam'].includes(appState) && (
              <Suspense fallback={null}><BaseballController
                appState={appState}
                controlsRef={controlsRef}
                flightAxis={flightAxis}
                baseballCmdRef={baseballCmdRef}
                baseballHudRef={baseballHudRef}
                onBaseballUpdate={onBaseballUpdate}
                flightRef={baseballFlightRef}
              /></Suspense>
            )}
          <StaticColliders earthGone={oblivion?.active} />
          {/* NOTE (declutter, 2026-09-29): the persistent space-portal gate
              field was removed from the interface — too cluttered. The
              launch-travel portal effects (portalTex/payloadTex in
              SequenceController) are the original portals and stay. Every
              program remains reachable through the floating button's
              satellite menu. */}
            {/* Parked hub bike display removed 2026-10-27 (Merlin: clutter). */}
            {/* HUB SOLAR-SAIL GLIDER (Merlin, Nov 27, 2026): lives
                OUTSIDE the Suspense below (finisher, Nov 27: inside
                the Suspense the mesh rendered but never committed —
                no effect, no frame loop, nothing in the scene). */}
          </>
          )}
        </Suspense>

        <SequenceController
          launchState={appState}
          setLaunchState={setAppState}
          portalTex={kingHoleTex}
          payloadTex={payloadTex}
          targetRoute={targetRoute}
          controls={controlsRef}
          flightAxis={flightAxis}
          adWindowRef={adWindowRef}
          dropTarget={activeSatTarget}
          bikeRef={bikeRef}
          gliderRef={gliderRef}
          gliderStateRef={gliderStateRef}
          gliderVariant={gliderVariant}
          onBikeDismount={onBikeDismount}
          onSatellitePortal={onSatellitePortal}
          sunPullRef={sunPullRef}
          onSunPullDone={onSunPullDone}
          sunExit={sunExit}
          angleViewRef={angleViewRef}
          homeFlightRef={homeFlightRef}
          baseballFlightRef={baseballFlightRef}
          shipInteriorRef={shipInteriorRef}
          setMountedShip={setMountedShip}
          shipFadeRef={shipFadeRef}
        />

        {/* HUB SOLAR-SAIL GLIDER (Merlin, Nov 27, 2026): direct Canvas
            child, outside the Suspense — see the note above. */}
        <HubGliderMesh
          gliderRef={gliderRef}
          gliderStateRef={gliderStateRef}
          gliderVariant={gliderVariant}
        />

        {/* STREAMING DRONES (Merlin, Dec 6, 2026): 4 CGI drone cameras
            hovering above the walker. The hub camera IS the walker, so
            the swarm reads it live. Freeroam / bike / glider only — the
            orbit, intro and dive cameras are not a walker. Tap a drone
            to open its service panel. */}
        {['hub_freeroam', 'on_bike', 'on_glider'].includes(appState) && (
          <DroneSwarm onDroneSelect={onDroneSelect} activeAngle={droneFeedAngle} />
        )}

        <EarthFlightController
          launchState={appState}
          setLaunchState={setAppState}
          quatRef={earthQuatRef}
          focus={earthFocus}
          pendingDest={pendingDest}
          onArriveDest={arriveEarth}
          controls={controlsRef}
        />

        {!hubLite && appState !== 'hub_intro' && (
          <EffectComposer>
            <Bloom luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.6} />
          </EffectComposer>
        )}
        </group>
      </Canvas>
    </>
  );
}


// ---------------------------------------------------------------------------
// WebGL resilience guard (2026-10-15) — the default export.
//
// Why: three.js throws "Error creating WebGL context." synchronously at
// Canvas mount on browsers/devices that cannot create a WebGL context
// (crawlers, GPU-blocklisted or ancient browsers). With no local guard the
// throw escaped to app/global-error.jsx, which replaces the ENTIRE page —
// auth, menus, every DOM control — with the error screen (client_errors
// class B, the site's #1 client error: 47 rows since 2026-10-01).
//
// The guard, in order:
//   1. Pre-flight probe (lib/webgl-support.js): if WebGL is unavailable,
//      the Canvas never mounts — the fallback renders instead.
//   2. SceneErrorBoundary around the scene: any render/mount failure is
//      caught HERE and swapped for the same fallback.
//   3. A webglcontextlost listener (attached in HubScene's Canvas
//      onCreated) routes live context loss to the fallback too.
// The fallback is the scene's dark shell plus a short notice; the page's
// DOM UI is a sibling of this component and stays fully intact and
// functional either way. Capable browsers see zero change.
// ---------------------------------------------------------------------------

// Fire-and-forget report when the fallback engages, so the crew can see
// how often real devices land here (kind 'scene-fallback', distinct from
// the global boundary's reports). Mirrors global-error.jsx's reporter:
// never throws, never blocks rendering. The API route dedupes bursts.
function reportSceneFallback(error) {
  try {
    const payload = JSON.stringify({
      kind: 'scene-fallback',
      message: String((error && error.message) || 'WebGL unavailable').slice(0, 500),
      stack: String((error && error.stack) || '').slice(0, 2500),
      digest: null,
      url: typeof window !== 'undefined' ? window.location.href.slice(0, 300) : '',
      ua: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : '',
    });
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon(
        '/api/client-error',
        new Blob([payload], { type: 'application/json' })
      );
    } else if (typeof fetch !== 'undefined') {
      fetch('/api/client-error', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    /* reporter never throws */
  }
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { failed: true, errorMessage: String((error && error.message) || error || '').slice(0, 300) };
  }

  componentDidCatch(error) {
    reportSceneFallback(error);
    // Store the error message so the fallback UI can display it
    if (this.props.onError) {
      try { this.props.onError(String((error && error.message) || error || '').slice(0, 300)); } catch {}
    }
  }

  render() {
    if (this.state.failed && this.props.fallback) {
      // Clone the fallback element to inject the error message
      const { fallback } = this.props;
      if (isValidElement(fallback)) {
        return cloneElement(fallback, { threeError: this.state.errorMessage });
      }
      return fallback;
    }
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// The dark shell + notice shown in place of the 3D scene. Purely visual
// (inherits the wrapper's pointer-events-none), so nothing on the page
// becomes unclickable because of it. Styled to match global-error.jsx.
// Includes a retry button: iOS Safari sometimes fails the WebGL probe
// transiently (GPU process pressure, context limit), and a re-probe
// after a moment often succeeds.
function ThreeDUnavailableNotice({ onRetry, diagnosis, threeError }) {
  return (
    <div className="absolute inset-0 bg-[#050505] flex items-center justify-center pointer-events-auto" role="status">
      <div className="text-center px-6 max-w-md">
        <div className="text-[0.7rem] tracking-[0.3em] text-cyan-300 mb-4">NEXUS VORTEX</div>
        <h2 className="text-zinc-100 text-xl font-extrabold mb-3">3D is unavailable on this device</h2>
        <p className="text-sm text-zinc-400 leading-relaxed">
          This browser couldn&apos;t start WebGL, so the 3D hub is resting — everything
          else still works: sign-in, menus, and every program in the hub.
        </p>
        {diagnosis && diagnosis.detail && (
          <p className="text-xs text-zinc-500 leading-relaxed mt-3 font-mono">
            {diagnosis.detail}
          </p>
        )}
        {threeError && (
          <p className="text-xs text-red-400/80 leading-relaxed mt-2 font-mono break-words">
            3D error: {threeError}
          </p>
        )}
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-6 px-6 py-3 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-sm font-semibold tracking-wide hover:bg-cyan-500/30 active:scale-95 transition-all"
          >
            Try 3D Again
          </button>
        )}
        <p className="text-[11px] text-zinc-600 leading-relaxed mt-4">
          {diagnosis && diagnosis.suggestion ? diagnosis.suggestion : (
            <>Tip: close other browser tabs, turn off Low Power Mode, and make sure you&apos;re not in Private Browsing.</>
          )}
        </p>
      </div>
    </div>
  );
}

export default function HomeScene(props) {
  // Keep the quaternion ref initialized without the page needing three.js —
  // on every path below, fallback included.
  if (!props.earthQuatRef.current) props.earthQuatRef.current = new THREE.Quaternion();
  // Radio-sheet layering (demo fix, 2026-10-15): the page passes
  // radioSheetOpen while the Nexus Radio library sheet is open; the
  // seasonal overlays below (Halloween badge, season toast, trophy
  // overlay) then hide so they can never render over the sheet. It is a
  // page-UI concern, not a scene prop — keep it out of HubScene's spread.
  const { radioSheetOpen, ...sceneProps } = props;

  // Pre-flight probe, once, before the Canvas ever mounts.
  const [webglOk, setWebglOk] = useState(() => probeWebGL());
  const [diagnosis, setDiagnosis] = useState(() => diagnoseWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // STREAMING DRONES (Merlin, Dec 6, 2026): the tapped drone opens the
  // service panel (DOM overlay, below); the feed state is the single
  // live render — one active angle, director-cut unless locked.
  const [dronePanelDrone, setDronePanelDrone] = useState(null);
  const [droneFeed, setDroneFeed] = useState(() => createFeedState());
  const handleDroneFeedChange = useCallback((angle) => {
    setDroneFeed((feed) => setFeedAngle(feed, angle));
  }, []);
  const handleDroneLockChange = useCallback((angle) => {
    setDroneFeed((feed) => (angle ? lockFeedAngle(feed, angle) : unlockFeedAngle(feed)));
  }, []);
  const reportedRef = useRef(false);
  // SHIP INTERIOR MOUNT (Merlin Dec 8, 2026): the entry/exit fade
  // div ref — SequenceController drives it imperatively (startShipFade
  // in lib/ships/mount.js) for the dock <-> pocket teleport.
  const shipFadeRef = useRef(null);

  // Hub-loaded signal (Merlin, 2026-11-19 — "don't load concourse
  // until after the main hub finishes loading"): the Concourse portal
  // menu waits for this before it mounts, so its 42 autoplay videos
  // never start decoding while the 3D scene is still mounting (his
  // diagnosis: graphics overload). Fires once — on the first frame,
  // or the moment the scene cannot start (probe fail / context lost /
  // mount error) so the menu is never dead-gated on a device without
  // 3D.
  const hubLoadedRef = useRef(false);
  const fireHubLoadedOnce = useCallback(() => {
    if (hubLoadedRef.current) return;
    hubLoadedRef.current = true;
    fireHubLoaded();
  }, []);

  // Van Gogh sky (Merlin, 2026-10-31): separate background option,
  // toggled in Concourse Settings → Sky. Syncs from the ui-settings
  // cache + broadcast event; drives the module flag (canvas labels),
  // the body class (DOM text shadows), and the sky/fog swap below.
  const [vgogh, setVgogh] = useState(false);
  useEffect(() => {
    const apply = () => {
      try {
        const s = resolveUiSettings(readUiSettingsCache(window.localStorage));
        const v = !!s.vgogh;
        setVgogh(v);
        setVanGoghActive(v);
        document.body.classList.toggle(VANGOGH_BODY_CLASS, v);
      } catch {}
    };
    apply();
    window.addEventListener(UI_SETTINGS_EVENT, apply);
    return () => {
      window.removeEventListener(UI_SETTINGS_EVENT, apply);
      try { document.body.classList.remove(VANGOGH_BODY_CLASS); } catch {}
      setVanGoghActive(false);
    };
  }, []);

  // Retry the WebGL probe (iOS Safari transient failures). Reset the
  // memoized verdict, wait a beat for the GPU process to settle, re-probe.
  const retryWebGL = () => {
    resetWebGLProbeCache();
    // Small delay lets Safari's GPU process recover from pressure.
    setTimeout(() => {
      const diag = diagnoseWebGL();
      setDiagnosis(diag);
      setRetryCount((c) => c + 1);
      setWebglOk(diag.ok);
      if (diag.ok) {
        setContextLost(false);
        reportedRef.current = false;
      }
    }, 800);
  };

  useEffect(() => {
    if (!webglOk && !reportedRef.current) {
      reportedRef.current = true;
      reportSceneFallback(new Error('WebGL unavailable (pre-flight probe)'));
    }
  }, [webglOk]);

  const handleContextLost = () => {
    if (!reportedRef.current) {
      reportedRef.current = true;
      reportSceneFallback(new Error('WebGL context lost'));
    }
    setContextLost(true);
  };

  const unavailable = !webglOk || contextLost;

  // The scene cannot start (probe failed, or the context was lost
  // live): that IS the hub settling — no GPU work is coming — so the
  // Concourse gate opens now instead of waiting on a first frame
  // that will never arrive.
  useEffect(() => {
    if (unavailable) fireHubLoadedOnce();
  }, [unavailable, fireHubLoadedOnce]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {unavailable ? (
        <ThreeDUnavailableNotice onRetry={retryWebGL} diagnosis={diagnosis} />
      ) : (
        <SceneErrorBoundary fallback={<ThreeDUnavailableNotice onRetry={retryWebGL} diagnosis={diagnosis} />} onError={fireHubLoadedOnce}>
          <HubScene {...sceneProps} vgogh={vgogh} onContextLost={handleContextLost} onFirstFrame={fireHubLoadedOnce} onDroneSelect={setDronePanelDrone} droneFeedAngle={droneFeed.activeAngle} shipFadeRef={shipFadeRef} />
        </SceneErrorBoundary>
      )}
      {/* Ship interior entry/exit fade (mount round, Merlin Dec 8,
          2026): a black 0.3 s fade covering the dock <-> pocket
          teleport. Driven imperatively by SequenceController via
          shipFadeRef (startShipFade in lib/ships/mount.js). It is
          pointer-events: none and opacity 0 at rest, so it never
          intercepts a tap or shows anything. */}
      <div
        ref={shipFadeRef}
        aria-hidden="true"
        style={{
          position: 'fixed', inset: 0, zIndex: 2147483647, pointerEvents: 'none',
          background: '#000', opacity: 0, transition: 'opacity 150ms ease',
        }}
      />
      <div
        style={radioSheetOpen ? { visibility: 'hidden' } : undefined}
        aria-hidden={radioSheetOpen || undefined}
      >
        {/* The season badge moved into the bottom of the Concourse
            (Merlin, 2026-10-20); toasts and the trophy stay here. */}
        <SeasonToast />
        <TrophyOverlay />
      </div>
      {dronePanelDrone && (
        <DronePanel
          droneId={dronePanelDrone}
          feed={droneFeed}
          onFeedChange={handleDroneFeedChange}
          onLockChange={handleDroneLockChange}
          onClose={() => setDronePanelDrone(null)}
        />
      )}
    </div>
  );
}
