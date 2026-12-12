'use client';

// components/EarthWalkScene.jsx — walking on Earth (Merlin, Nov 15, 2026).
//
// "Yes — let me jump around Earth too": the on-foot Earth, the
// Moon's walker under Earth's own real gravity (9.81 m/s²). Same
// 3.0 m/s take-off, so the jump here is a small honest hop — apex
// 0.46 m, hang 0.61 s — against the Moon's 2.78 m / 3.70 s. Walk
// 6 m/s, eye 1.7 m. The walker stands ON the Earth sphere (radius
// 55), up is the surface normal, and the step re-projects onto the
// sphere every frame, so you can never fall through or drift off
// into space — the same physics as the Moon, one shared module
// (lib/planet-walker.js).
//
// Ground: Merlin's day map (public/textures/earth/earth-day.jpg —
// 1600×800 2:1 equirectangular, the exact shape a sphere wants),
// with the procedural earthLike maps as the fallback if the photo
// fails (same pattern as the Moon's sky Earth). Seeded rocks +
// pebbles cover the whole sphere so the far side has features.
// Sky: the Moon hangs 26° up ahead (radius 14 at 180 — the mirror
// of the Moon's Earth); tap it to land back on the Moon. Mars and
// Jupiter are NOT in this sky — from Earth they are bright points,
// not discs you could tap, so no hop is faked for them; the hub
// stays the door to Mars 2 / Jupiter 2. Constant daylight (no
// day/night law wired here yet).

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import VanGoghText from './VanGoghText';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { makeMoonTexture } from './HubMoon';
import { EARTH_RADIUS } from '@/lib/god-orbits';
import {
  EARTH_WALK_PLANET,
  EARTH_WALK_GROUND_PHOTO_URL,
  EARTH_WALK_DEFAULT_LANDING,
  EARTH_WALK_MOON_DIR,
  EARTH_WALK_MOON_DISTANCE,
  EARTH_WALK_MOON_RADIUS,
  EARTH_WALK_SPAWN_FEET,
  earthWalkLandingDirFor,
  earthWalkLandingState,
  earthWalkMoonDir,
  earthWalkRockPlacements,
  earthWalkPebblePlacements,
} from '@/lib/earth-walk';
import {
  LOOK_PITCH_MAX,
  lookTurnForDrag,
  dampLookAngle,
  recenterLookOffset,
  lookOffsetFromHeading,
  sphereTangentBasis,
  stepSphereWalker,
} from '@/lib/planet-walker';
import { EARTHWALK_STEP_STRIDE } from '@/lib/earthwalk/sounds';
import { planetMaps, materialForPlanet } from '@/lib/planet-cgi/textures';

// The Moon as seen from Earth: radius 14 at 180 away, 30° up
// ahead of the arrival facing. The position follows the landing
// site (lib/earth-walk.js earthWalkMoonDir): from New York City
// the old fixed Moon sat below the horizon. Default = the New York
// City landing.
const DEFAULT_MOON_POS = {
  x: EARTH_WALK_MOON_DIR.x * EARTH_WALK_MOON_DISTANCE,
  y: EARTH_WALK_MOON_DIR.y * EARTH_WALK_MOON_DISTANCE,
  z: EARTH_WALK_MOON_DIR.z * EARTH_WALK_MOON_DISTANCE,
};

// Merlin's day map (Nov 15, 2026): his photograph of Earth in
// daylight wraps the ground sphere — a 1600×800 (2:1)
// equirectangular JPEG, the exact shape a sphere wants. The photo
// lives in the ground slot (public/textures/earth/earth-day.jpg).
// No colourising, no new lights, no re-cut. The procedural
// earthLike maps stay as the fallback: the returned texture
// object starts on a canvas painted with the procedural pixels
// and swaps its image to the photo the moment it lands, so a
// failed load never leaves a blank Earth. One texture object is
// shared — a single load, one source of truth, same as the Moon
// (HubMoon makeMoonTexture). The procedural bump map stays (its
// continents do not line up with the photo's real ones, but at
// bumpScale 0.05 it only adds relief — the photo's own shading
// does the work). Node-safe: without a DOM (tests, prerender)
// the procedural maps stand as-is and no loader runs.
export const EARTH_DAY_PHOTO_URL = EARTH_WALK_GROUND_PHOTO_URL;

let earthDayTextureShared = null;

export function makeEarthDayTexture() {
  if (earthDayTextureShared) return earthDayTextureShared;
  const fallback = planetMaps('earthLike', 'earth');
  const out = {
    map: fallback.map,
    bumpMap: fallback.bumpMap,
    roughness: fallback.roughness,
    bumpScale: fallback.bumpScale,
  };
  earthDayTextureShared = out;
  if (typeof document === 'undefined') return out;
  try {
    const src = fallback.map.image;
    const canvas = document.createElement('canvas');
    canvas.width = src.width;
    canvas.height = src.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return out;
    const imgData = ctx.createImageData(src.width, src.height);
    imgData.data.set(src.data);
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.Texture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    // The procedural DataTexture is south-up (flipY false); the
    // canvas must match it or the fallback renders upside down.
    tex.flipY = false;
    tex.needsUpdate = true;
    out.map = tex;
    new THREE.TextureLoader().load(
      EARTH_DAY_PHOTO_URL,
      (loaded) => {
        // The photo is a standard north-up equirectangular map.
        tex.image = loaded.image;
        tex.flipY = true;
        tex.needsUpdate = true;
      },
      undefined,
      () => { /* photo failed: the procedural canvas stays */ },
    );
  } catch {
    // Canvas unavailable: the procedural maps stand as-is.
    out.map = fallback.map;
  }
  return out;
}

function MoonInSky({ onMoonClick, moonPos = DEFAULT_MOON_POS }) {
  const moonMaps = useMemo(makeMoonTexture, []);
  // Tapping the Moon lands back on it on foot (Merlin, Nov 15,
  // 2026): the hop is a plain route change, no hub detour. The
  // handlers ride the mesh so the whole visible disc is
  // clickable; the cursor follows the hub's PlanetBody pattern
  // (HomeScene: pointer = 'pointer' on hover).
  const moonClick = onMoonClick
    ? {
        onClick: (e) => { e.stopPropagation(); onMoonClick(); },
        onPointerOver: (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; },
        onPointerOut: () => { document.body.style.cursor = ''; },
      }
    : {};
  return (
    <group position={[moonPos.x, moonPos.y, moonPos.z]} {...moonClick}>
      <mesh>
        <sphereGeometry args={[EARTH_WALK_MOON_RADIUS, 48, 32]} />
        <meshStandardMaterial map={moonMaps.map} bumpMap={moonMaps.bumpMap} bumpScale={moonMaps.bumpScale} roughness={moonMaps.roughness} metalness={0} />
      </mesh>
    </group>
  );
}

function EarthWalkRig({ moveRef, jumpRef, hudRef, spawnFeet = EARTH_WALK_SPAWN_FEET }) {
  const { camera, gl } = useThree();
  // Arrive facing north (-Z, toward the Moon's azimuth) and
  // slightly up (pitch 0.35 ≈ 20°) — the Moon hangs 30° up ahead
  // on arrival.
  const yaw = useRef(0);
  const pitch = useRef(0.35);
  // Gentle look (the Moon's law, shared): the drag sets a TARGET
  // and the frame loop eases the camera toward it. Targets start
  // at the arrival angles, so the first frame is exactly the
  // arrival view.
  const yawTarget = useRef(0);
  const pitchTarget = useRef(0.35);
  const walker = useRef(earthWalkLandingState(spawnFeet));
  // Set when persistence restores a saved pose: the GPS re-seat
  // below then stands down — resuming where you left beats
  // re-landing at your location over the top of it.
  const restoredRef = useRef(false);
  // Re-seat when the landing spot resolves (New York City default →
  // the user's own position). The camera rides the walker state
  // every frame, so the view follows the re-seat on its own.
  useEffect(() => {
    if (restoredRef.current) return;
    walker.current = earthWalkLandingState(spawnFeet);
  }, [spawnFeet]);
  const keys = useRef(new Set());
  const dragging = useRef(null);
  // Auto-center (Merlin, Nov 16, 2026 — UNIFY): on release after a
  // real drag, the look eases back to where the drag STARTED — the
  // heading when the user glanced aside — at the shared slow rate
  // (recenterLookOffset, 0.8/s), not to the arrival angles: the
  // walker has walked on since arrival. A tap never starts it; a
  // new drag cancels it.
  const recenterRef = useRef(false);
  const lookAnchorRef = useRef({ yaw: 0, pitch: 0.35 });
  const lookMovedRef = useRef(false);
  const jumpQueued = useRef(false);

  // Spawn persistence + return-to-base: resume where you left on
  // the sphere; BASE is the landing spawn. The pose is the feet
  // point on the sphere plus the look angles; a restore re-seats
  // the feet (height above the surface preserved, capped), stills
  // the radial velocity, and moves the look targets + anchor with
  // it so the auto-center never eases back to the old heading.
  useWorldPersistence({
    key: 'earth-walk', route: '/earth-walk', label: 'Earth landing',
    base: { x: spawnFeet.x, y: spawnFeet.y, z: spawnFeet.z, yaw: 0, pitch: 0.35 },
    getPose: () => ({
      x: walker.current.feet.x, y: walker.current.feet.y, z: walker.current.feet.z,
      yaw: yawTarget.current, pitch: pitchTarget.current,
    }),
    setPose: (pose, meta) => {
      if (meta && meta.source === 'restore') restoredRef.current = true;
      const len = Math.hypot(pose.x, pose.y, pose.z);
      if (!(len > 0)) return;
      const height = Math.max(0, Math.min(len - EARTH_RADIUS, 10));
      const scale = (EARTH_RADIUS + height) / len;
      walker.current = {
        feet: { x: pose.x * scale, y: pose.y * scale, z: pose.z * scale },
        vr: 0,
        grounded: height <= 0.01,
      };
      yaw.current = pose.yaw; yawTarget.current = pose.yaw;
      pitch.current = pose.pitch; pitchTarget.current = pose.pitch;
      lookAnchorRef.current = { yaw: pose.yaw, pitch: pose.pitch };
      recenterRef.current = false;
    },
  });
  // Sound hooks (site-wide sounds, Dec 4, 2026): the page listens
  // for 'earthwalk:step' / 'earthwalk:land' and plays the footstep /
  // landing sounds — distance + grounded transitions only, no
  // physics change.
  const stepAccRef = useRef(0);
  const prevFeetRef = useRef(null);
  const prevGroundedRef = useRef(true);

  useEffect(() => {
    const down = (e) => {
      keys.current.add(String(e.key).toLowerCase());
      if (e.code === 'Space' && !e.repeat) {
        jumpQueued.current = true;
        e.preventDefault();
      }
    };
    const up = (e) => keys.current.delete(String(e.key).toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e) => {
      // The drag-look stage takes the gesture: no pull-to-refresh,
      // no long-press callout (the Canvas also carries
      // touch-action: none in app/earth-walk/page.jsx — that is the
      // fix that stops iOS hijacking a downward drag; this is the
      // belt-and-braces for the callout/selection).
      e.preventDefault();
      // The glance starts here — the ease-back returns to this view.
      lookAnchorRef.current = { yaw: yawTarget.current, pitch: pitchTarget.current };
      recenterRef.current = false;
      lookMovedRef.current = false;
      dragging.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      const d = dragging.current;
      if (!d) return;
      lookMovedRef.current = true;
      // The drag moves the look TARGET, not the angle — the frame
      // loop eases the camera toward it. The turn is a fraction of
      // the screen (lookTurnForDrag): one full-width swipe turns
      // 180°, a half-screen swipe 90° — the same feel on a phone
      // and a desktop window. Each event applies only its own
      // delta (the anchor is re-set below), so the turn never
      // compounds. One handler serves touch drag and desktop
      // mouse drag alike.
      // FINGER-FOLLOWS (Merlin, Nov 16, 2026): on THIS rig yaw+
      // is look-right (sphereTangentBasis: yaw π/2 faces east,
      // +X — the viewer's right when facing north), so drag
      // right ADDS the turn. Pitch+ is look-up, so drag down
      // (dy > 0) still SUBTRACTS — drag down looks down. The
      // three.js rigs do it the other way (yaw+ is look-left
      // there, so they subtract); do not "unify" the signs.
      const w = el.clientWidth || window.innerWidth || 1;
      yawTarget.current += lookTurnForDrag(e.clientX - d.x, w);
      pitchTarget.current = Math.max(
        -LOOK_PITCH_MAX,
        Math.min(LOOK_PITCH_MAX, pitchTarget.current - lookTurnForDrag(e.clientY - d.y, w))
      );
      dragging.current = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      // A tap never starts the ease-back — only a real drag does.
      if (lookMovedRef.current) recenterRef.current = true;
      dragging.current = null;
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const k = keys.current;
    let fwd =
      (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    let strafe =
      (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    if (moveRef && moveRef.current) {
      fwd += moveRef.current.y || 0;
      strafe += moveRef.current.x || 0;
    }
    const len = Math.hypot(fwd, strafe);
    if (len > 1) {
      fwd /= len;
      strafe /= len;
    }
    // The JUMP button (page HUD) arms the same edge as the Space key.
    if (jumpRef && jumpRef.current) {
      jumpQueued.current = true;
      jumpRef.current = false;
    }
    // Gentle look: ease the camera toward the drag target instead
    // of snapping to it. The walker step's 0.05 s clamp bounds the
    // ease step too.
    const dtC = Math.min(delta, 0.05);
    // Auto-center: decay the offset the drag opened — yaw from the
    // drag-start heading, pitch from the drag-start pitch — back to
    // zero at the shared slow rate, then snap exactly and stop.
    if (recenterRef.current) {
      const eased = recenterLookOffset(
        { yaw: lookOffsetFromHeading(yawTarget.current, lookAnchorRef.current.yaw), pitch: pitchTarget.current - lookAnchorRef.current.pitch },
        dtC
      );
      yawTarget.current = lookAnchorRef.current.yaw + eased.yaw;
      pitchTarget.current = lookAnchorRef.current.pitch + eased.pitch;
      if (Math.abs(eased.yaw) < 0.005 && Math.abs(eased.pitch) < 0.005) {
        yawTarget.current = lookAnchorRef.current.yaw;
        pitchTarget.current = lookAnchorRef.current.pitch;
        recenterRef.current = false;
      }
    }
    yaw.current = dampLookAngle(yaw.current, yawTarget.current, dtC);
    pitch.current = dampLookAngle(pitch.current, pitchTarget.current, dtC);
    const { up, forward, right } = sphereTangentBasis(walker.current.feet, yaw.current, EARTH_RADIUS);
    walker.current = stepSphereWalker(
      walker.current,
      { fwd, strafe, jump: jumpQueued.current, forward, right },
      dtC,
      EARTH_WALK_PLANET
    );
    jumpQueued.current = false;
    const { feet } = walker.current;
    // Sound hooks: a step every stride walked, a thud on landing.
    if (prevFeetRef.current) {
      stepAccRef.current += Math.hypot(
        feet.x - prevFeetRef.current.x,
        feet.y - prevFeetRef.current.y,
        feet.z - prevFeetRef.current.z
      );
      if (walker.current.grounded && stepAccRef.current >= EARTHWALK_STEP_STRIDE) {
        stepAccRef.current = 0;
        window.dispatchEvent(new CustomEvent('earthwalk:step', { detail: { x: feet.x, y: feet.y, z: feet.z } }));
      }
    }
    prevFeetRef.current = { x: feet.x, y: feet.y, z: feet.z };
    if (walker.current.grounded && !prevGroundedRef.current) {
      window.dispatchEvent(new CustomEvent('earthwalk:land', { detail: { x: feet.x, y: feet.y, z: feet.z } }));
    }
    prevGroundedRef.current = walker.current.grounded;
    // Camera rides the surface normal: position above the feet,
    // up = the normal, so the horizon tilts as you walk the sphere.
    camera.position.set(
      feet.x + up.x * EARTH_WALK_PLANET.eyeHeight,
      feet.y + up.y * EARTH_WALK_PLANET.eyeHeight,
      feet.z + up.z * EARTH_WALK_PLANET.eyeHeight
    );
    camera.up.set(up.x, up.y, up.z);
    const cp = Math.cos(pitch.current);
    const sp = Math.sin(pitch.current);
    camera.lookAt(
      camera.position.x + (forward.x * cp + up.x * sp),
      camera.position.y + (forward.y * cp + up.y * sp),
      camera.position.z + (forward.z * cp + up.z * sp)
    );
    if (hudRef) {
      const h = Math.hypot(feet.x, feet.y, feet.z) - EARTH_RADIUS;
      hudRef.current = { height: h, grounded: walker.current.grounded };
    }
  });

  return null;
}

export default function EarthWalkScene({ moveRef, jumpRef, hudRef, onMoonClick, landing = EARTH_WALK_DEFAULT_LANDING, spawnFeet = EARTH_WALK_SPAWN_FEET }) {
  // One source of truth with the hub orb (HubMoon makeMoonTexture):
  // the shared lunar maps now carry a real bump map. The maps and
  // the rock materials are cache-owned by lib/planet-cgi — never
  // disposed by a consumer.
  const earthMaps = useMemo(makeEarthDayTexture, []);
  // The Moon and the scatter exclusion follow the landing site:
  // the Moon hangs ahead of wherever the walker lands, and the
  // ground stays clear there. Both re-derive when the spot
  // resolves from the New York City default to the user's position.
  const landingDir = useMemo(
    () => earthWalkLandingDirFor(landing.lat, landing.lon),
    [landing.lat, landing.lon]
  );
  const moonPos = useMemo(() => {
    const d = earthWalkMoonDir(landing.lat, landing.lon);
    return {
      x: d.x * EARTH_WALK_MOON_DISTANCE,
      y: d.y * EARTH_WALK_MOON_DISTANCE,
      z: d.z * EARTH_WALK_MOON_DISTANCE,
    };
  }, [landing.lat, landing.lon]);
  const rocks = useMemo(() => earthWalkRockPlacements(landingDir), [landingDir]);
  const pebbles = useMemo(() => earthWalkPebblePlacements(landingDir), [landingDir]);
  const rockMatA = useMemo(() => materialForPlanet('rock', 'earth-rock-a'), []);
  const rockMatB = useMemo(() => materialForPlanet('rock', 'earth-rock-b'), []);

  return (
    <>
      {/* Sunlight: steady daylight — no day/night law wired here yet. */}
      <ambientLight intensity={0.25} />
      <directionalLight position={[50, 80, 40]} intensity={2.2} color="#fff2dd" />
      <Stars radius={300} depth={50} count={5000} factor={4} fade speed={0.5} />

      {/* The Earth itself — the walker stands on this sphere.
          Merlin's day photo wraps it; the procedural maps are the
          fallback if the photo fails to load. */}
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS, 64, 48]} />
        <meshStandardMaterial map={earthMaps.map} bumpMap={earthMaps.bumpMap} bumpScale={earthMaps.bumpScale} roughness={earthMaps.roughness} metalness={0} />
      </mesh>

      {/* The Moon hanging in the sky, hub scene scale (r14 at 180) —
          tap it and you land back on the Moon on foot. */}
      <MoonInSky onMoonClick={onMoonClick} moonPos={moonPos} />
      <Billboard position={[moonPos.x, moonPos.y + EARTH_WALK_MOON_RADIUS + 6, moonPos.z]}>
        <VanGoghText fontSize={4} color="#cfe8ff" anchorX="center" anchorY="middle" outlineWidth={0.4} outlineColor="#000000">
          ◈ MOON
        </VanGoghText>
      </Billboard>

      {/* Scattered rocks across the WHOLE Earth — the ground has
          features everywhere, not just at the landing site. Same
          shared rock material as the Moon's scatter. */}
      {rocks.map((rock, i) => (
        <mesh key={i} position={[rock.pos.x, rock.pos.y, rock.pos.z]} rotation={[0, rock.rot, 0]} material={i % 2 ? rockMatB : rockMatA}>
          <dodecahedronGeometry args={[rock.size, 0]} />
        </mesh>
      ))}

      {/* Pebbles on the ground around the whole sphere. */}
      {pebbles.map((pebble, i) => (
        <mesh key={`peb-${i}`} position={[pebble.pos.x, pebble.pos.y, pebble.pos.z]} rotation={[0, pebble.rot, 0]} material={i % 2 ? rockMatB : rockMatA}>
          <dodecahedronGeometry args={[pebble.size, 0]} />
        </mesh>
      ))}

      <EarthWalkRig moveRef={moveRef} jumpRef={jumpRef} hudRef={hudRef} spawnFeet={spawnFeet} />
    </>
  );
}
