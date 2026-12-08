// components/mars2/Mars2Space.jsx — MARS 2 SPACE (Merlin, Nov 17, 2026).
//
// The space layer around Mars 2: the atmosphere thinning as you
// climb, the full-sphere star field, the sun and the red moon as
// real 3D bodies you can fly to and enter, the planets of our
// solar system hanging in the sky, and the see-through orb that
// gets you there. The hub is the model: the hub sun is a body
// you tap or fly through into /sun-base, the hub Moon a walkable
// world — Mars 2's sun IS that Sun (same /sun-base) and its red
// moon is its own walkable world (/mars-moon).
//
// The ship (redesigned Nov 17 ~23:37 from Merlin's phone video):
// a SEE-THROUGH ORB the user sits inside — it floats up out of
// Mars, no runway, and the user looks out in all directions from
// inside it. So the flight camera sits INSIDE the orb (first
// person, looking out), not chasing behind it.
//
// The cross-fade, by altitude (lib/mars2/space.js — the air thins
// 60 → 150 m): on the ground the sky, fog and dome stars read
// exactly as before; in space the sky is black, the fog is gone,
// the dome stars hand over to the full-sphere field, the sky moon
// hands over to the moon body, and the rig's sun disc stays the
// bright core in front of the sun body. Nothing here edits the
// shared DayNightRig — the space layer owns its own fades.
//
// Entry is the hub Sun Base motion (lib/sun-base.js): tap a body
// in space, or fly into it, and the camera is pulled in for
// 1.4 s (ease-in cubic), then the destination opens. The bodies
// are only enterable from space (spaceF ≥ 0.5) — you fly there
// first; a tap on the sun from the dunes does nothing.

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { getParticleTexture } from '@/lib/particles/sprites';
import { makeMoonTexture } from '../HubMoon';
import VanGoghText from '../VanGoghText';
import { planetMaps, saturnRingTexture, spotSwirlTexture, spotAnchorOnSphere, GREAT_RED_SPOT_UV } from '@/lib/planet-cgi/textures';
import { CRYSTAL_FROST_IMAGE } from '@/lib/fortress/frost-textures';
// Ship light (Merlin, Dec 6, 2026): the orb had NO lights — its
// frost ring is unlit — so night flight was a dark sphere over a
// black world. A warm point light inside the orb, night-gated.
import { shipLightIntensity, SHIP_LIGHT_DISTANCE, SHIP_LIGHT_DECAY } from '@/lib/mars2/night-lighting';
import { dayNightFor, dateMsForSolarTime, getDayNightPlace, rgbStr } from '@/lib/day-night';
import { dampLookAngle } from '@/lib/planet-walker';
import { clampLookPitch, applyLookOffset } from '@/lib/look-hold';
import { pullEasedProgress } from '@/lib/sun-base';
import {
  spaceFactorForAltitude,
  spaceBodyPositions,
  isMarsSunTriggerPoint,
  isMarsMoonTriggerPoint,
  pullTargetFor,
  spaceStarDirections,
  solarPlanetPositions,
  solarPlanetPosition,
  seededSolarPlanets,
  planetVertexDisplacement,
  planetBiomeColor,
  featureSurfacePoint,
  planetCreatures,
  latLonToVec,
  isSolarPlanetTriggerPoint,
  planetPushOut,
  SOLAR_PLANET_PULL_STOP_M,
  SOLAR_PLANET_VISIT_CLEARANCE_M,
  SPACE_STAR_RADIUS_M,
  MARS_SUN_BODY_RADIUS_M,
  MARS_SUN_PULL_STOP_M,
  MARS_MOON_BODY_RADIUS_M,
  MARS_MOON_PULL_STOP_M,
} from '@/lib/mars2/space';
import {
  ORB_RADIUS_M,
  SHIP_OUTPOST_AIR_M,
  SHIP_BODY_R_M,
  updateShip,
  shipIsLanded,
  dismountShip,
  canDismountShip,
  shipSpeedKmh,
  createShipCamera,
  updateShipCamera,
} from '@/lib/mars2/spaceship';
import { WORLD_RADIUS, EYE_HEIGHT, outpostCollide } from '@/lib/mars2/world';

// The destinations the pull opens. The sun is the hub's Sun
// Base — the same Sun, the same interior — with ?from=mars-2 so
// its way back returns to Mars 2 instead of the hub.
export const MARS_SUN_ENTRY_ROUTE = '/sun-base?from=mars-2';
export const MARS_MOON_ENTRY_ROUTE = '/mars-moon';

const SPACE_BLACK = new THREE.Color(0x000000);

// --- the atmosphere thinning + the sky going black ------------------
// Reads the camera's altitude every frame, writes the shared
// space factor (0 on the ground → 1 in space) for the stars, the
// fog and the sky moon to read, and lerps the scene background
// from the rig's daylight colour toward black. The rig still
// owns the ground colour (recomputed from the same law, same
// timeOfDay, once a second) — this only darkens it with height.
export function Mars2SpaceSky({ timeOfDay, spaceFRef }) {
  const { scene } = useThree();
  const bg = useMemo(() => new THREE.Color(), []);
  const groundTop = useRef(new THREE.Color('#3a1c0d'));
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const topStr = useMemo(() => {
    try {
      const place = getDayNightPlace();
      const dateMs = Number.isFinite(timeOfDay)
        ? dateMsForSolarTime(timeOfDay, place.lat, place.lon, Date.now())
        : Date.now();
      return rgbStr(dayNightFor(dateMs, place.lat, place.lon).palette.top);
    } catch {
      return '#3a1c0d';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeOfDay, tick]);
  useEffect(() => {
    try {
      groundTop.current.set(topStr);
    } catch {}
  }, [topStr]);
  useFrame((state) => {
    const alt = state.camera.position.y;
    const spaceF = spaceFactorForAltitude(alt);
    spaceFRef.current.spaceF = spaceF;
    spaceFRef.current.altitudeM = alt;
    bg.copy(groundTop.current).lerp(SPACE_BLACK, spaceF);
    scene.background = bg;
  });
  return null;
}

// --- the space star field --------------------------------------------
// The shared sky law's 700 field stars as a full sphere around
// the camera (not a dome — space has stars below you too), at 600
// m: inside the 900 far plane, past the sun/moon bodies. It
// follows the camera (stars are effectively at infinity — no
// parallax) and fades in with the space factor, handing over from
// the surface dome stars. Brightness follows each star's
// magnitude; positions refresh once a minute with the real sky.
export function Mars2SpaceStars({ spaceFRef }) {
  const groupRef = useRef();
  const [directions, setDirections] = useState(() => {
    try {
      return spaceStarDirections(Date.now());
    } catch {
      return [];
    }
  });
  useEffect(() => {
    const id = setInterval(() => {
      try {
        setDirections(spaceStarDirections(Date.now()));
      } catch {}
    }, 60000);
    return () => clearInterval(id);
  }, []);
  const points = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(directions.length * 3);
    const col = new Float32Array(directions.length * 3);
    directions.forEach((s, i) => {
      pos[i * 3] = s.x * SPACE_STAR_RADIUS_M;
      pos[i * 3 + 1] = s.y * SPACE_STAR_RADIUS_M;
      pos[i * 3 + 2] = s.z * SPACE_STAR_RADIUS_M;
      const b = Math.max(0.5, Math.min(1, 1.15 - (s.mag - 3.6) * 0.25));
      col[i * 3] = b;
      col[i * 3 + 1] = b * 0.96;
      col[i * 3 + 2] = b * 0.9;
    });
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff, size: 1.6, map: getParticleTexture('star') || undefined,
      sizeAttenuation: false, transparent: true, opacity: 0,
      depthWrite: false, fog: false, vertexColors: true,
    });
    return new THREE.Points(geo, mat);
  }, [directions]);
  useEffect(() => () => {
    points.geometry.dispose();
    points.material.dispose();
  }, [points]);
  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    g.position.copy(state.camera.position);
    points.material.opacity = spaceFRef.current.spaceF || 0;
  });
  return (
    <group ref={groupRef}>
      <primitive object={points} />
    </group>
  );
}

// --- the sun + the red moon as bodies --------------------------------
// Real 3D spheres on the live sun/moon directions, past the sky
// visuals (sun 520 / moon 480, vs the sky's 380) — approachable
// and enterable. The sun body is the world behind the rig's disc
// (the disc stays the bright core in front of it); the moon body
// wears the moon wrap tinted red, the same tint as the sky moon
// it replaces in space. Each fades with its own visibility law
// (the sun gone at night, the moon gone by day / at new moon),
// so space never shows a body the surface sky does not have.
// Tap one in space, or fly into it, and the hub pull carries you
// in (1.4 s, ease-in cubic) — then onEnter opens the destination.
// --- one seed-grown surface feature on an orb planet -------------------
// The same 8 kinds lib/world-engine/world-builder.js builds, scaled to
// the planet's radiusM (feature.size is a fraction of a radius-2 world,
// so x radiusM / 2): crater-field = torus rim + dark disc, lake = flat
// blue disc, canyon = long thin dark box, dune-sea = flattened sphere,
// mountain-range = 3 cones, ruin = 3 small boxes, outpost = box + dome,
// monolith = tall thin box. Unlit (MeshBasicMaterial), like the planets
// themselves, so they read at night; they fade in with the space factor
// through registerMat. Named feature:<kind>:<i>, like the world engine.
function SeedFeatureMesh({ feature, radiusM, registerMat }) {
  const sizeM = feature.size * radiusM * 0.5;
  const spin = ((Number.isFinite(feature.rotation) ? feature.rotation : 0) * Math.PI) / 180;
  const quat = useMemo(() => {
    const n = new THREE.Vector3(feature.dir.x, feature.dir.y, feature.dir.z);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin));
    return q;
  }, [feature, spin]);
  const name = `feature:${feature.kind}:${feature.index}`;
  const mat = (color) => (
    <meshBasicMaterial ref={registerMat} color={color} fog={false} transparent opacity={0} depthWrite={false} />
  );
  return (
    <group position={[feature.point.x, feature.point.y, feature.point.z]} quaternion={quat}>
      {feature.kind === 'crater-field' && (
        <>
          <mesh name={name} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <torusGeometry args={[sizeM, sizeM * 0.12, 8, 32]} />
            {mat('#2a2a33')}
          </mesh>
          <mesh name={name} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
            <circleGeometry args={[sizeM * 0.85, 32]} />
            {mat('#1c1c26')}
          </mesh>
        </>
      )}
      {feature.kind === 'lake' && (
        <mesh name={name} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <circleGeometry args={[sizeM, 32]} />
          {mat('#1a6fa8')}
        </mesh>
      )}
      {feature.kind === 'canyon' && (
        <mesh name={name} position={[0, 0.02, 0]}>
          <boxGeometry args={[sizeM * 2, sizeM * 0.06, sizeM * 0.36]} />
          {mat('#1a1a22')}
        </mesh>
      )}
      {feature.kind === 'dune-sea' && (
        <mesh name={name} scale={[1, 0.28, 0.7]} position={[0, 0.02, 0]}>
          <sphereGeometry args={[sizeM, 20, 12]} />
          {mat('#d9b380')}
        </mesh>
      )}
      {feature.kind === 'mountain-range' && (
        <>
          {[[0.9, -0.95], [1.35, 0], [1.0, 0.95]].map(([hMul, off]) => (
            <mesh key={off} name={name} position={[off * sizeM, (sizeM * hMul) / 2 - 0.02, 0]}>
              <coneGeometry args={[sizeM * 0.32, sizeM * hMul, 10]} />
              {mat('#8a7a6a')}
            </mesh>
          ))}
        </>
      )}
      {feature.kind === 'ruin' && (
        <>
          {[[1.4, 0, 0], [0.9, 0.55, 0.3], [1.7, -0.5, 0.45]].map(([hMul, ox, oz]) => (
            <mesh key={ox} name={name} position={[ox * sizeM, (sizeM * hMul) / 2, oz * sizeM]}>
              <boxGeometry args={[sizeM * 0.3, sizeM * hMul, sizeM * 0.3]} />
              {mat('#9a938a')}
            </mesh>
          ))}
        </>
      )}
      {feature.kind === 'outpost' && (
        <>
          <mesh name={name} position={[0, sizeM * 0.25, 0]}>
            <boxGeometry args={[sizeM * 0.9, sizeM * 0.5, sizeM * 0.9]} />
            {mat('#b8b0a4')}
          </mesh>
          <mesh name={name} position={[0, sizeM * 0.5, 0]}>
            <sphereGeometry args={[sizeM * 0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat('#d8d2c6')}
          </mesh>
        </>
      )}
      {feature.kind === 'monolith' && (
        <mesh name={name} position={[0, sizeM * 1.1, 0]}>
          <boxGeometry args={[sizeM * 0.18, sizeM * 2.2, sizeM * 0.18]} />
          {mat('#22222e')}
        </mesh>
      )}
    </group>
  );
}

export function Mars2SpaceBodies({ timeOfDay, spaceFRef, onEnter, shipRef }) {
  const { camera } = useThree();
  const [positions, setPositions] = useState(() => {
    try {
      return spaceBodyPositions(timeOfDay);
    } catch {
      return { sunPos: { x: 0, y: 520, z: 0 }, moonPos: { x: 0, y: 480, z: 0 }, sunVis: 0, moonVis: 0, sunColor: [255, 200, 120] };
    }
  });
  useEffect(() => {
    const id = setInterval(() => {
      try {
        setPositions(spaceBodyPositions(timeOfDay));
      } catch {}
    }, 1000);
    return () => clearInterval(id);
  }, [timeOfDay]);
  const moonMaps = useMemo(() => makeMoonTexture(), []);
  const glowTex = useMemo(() => getParticleTexture('glow') || undefined, []);
  // The solar system (Merlin, Nov 17, 2026 — redesigned): the
  // planets hang at fixed positions in the space layer. Each one
  // wears its own procedural map UNLIT: the wrap itself is the
  // light. The old lit material + flat emissive tint went dark
  // on the night side — at night the lit term died and only the
  // uniform emissive showed, so every planet read as a flat
  // tinted disc (Merlin's Mars 2 video: Jupiter plain tan, no
  // bands). Unlit carries the map in all light, the way the Moon
  // photo and the sun/moon bodies already do in this file. The
  // maps are cached per family+seed, so each planet owns only
  // its material, never the shared map — the fade below mutates
  // opacity alone. Band softness is per planet (SOLAR_PLANETS):
  // Jupiter keeps its hard bands; Venus, Uranus, Neptune and
  // Saturn soften toward their mean band colour.
  // Seed-grown (Part 3): every planet carries its registry seed +
  // terrain/biome/life fields; the Moon carries seed: null and no
  // derived fields. Positions are computed from the seeded rows, so
  // routes/radii/triggers are exactly as before.
  const planets = useMemo(() => seededSolarPlanets().map((seeded) => ({
    ...seeded,
    pos: solarPlanetPosition(seeded),
  })), []);
  const planetMats = useMemo(() => planets.map((p) => {
    if (p.photo) return null; // the Moon wears the photo (own JSX material)
    const maps = planetMaps(p.family, `${p.key}-space`, { softBands: p.bandSoftness ?? 0 });
    return new THREE.MeshBasicMaterial({
      map: maps.map,
      color: new THREE.Color(p.tint),
      transparent: true,
      vertexColors: !!p.terrainSeed,
    });
  }), [planets]);
  useEffect(() => () => {
    planetMats.forEach((m) => { if (m) m.dispose(); });
  }, [planetMats]);
  // Seeded planet geometry (Part 3): displaced spheres with
  // per-vertex biome colours. 64x48 segments so the seed relief
  // reads; the Moon keeps its flat 32x32 photo sphere — no
  // displacement, no biome tint, the photo untouched. Displacement
  // is +/-5% of radiusM, so the silhouette stays the planet.
  const planetGeometries = useMemo(() => planets.map((planet) => {
    const geo = new THREE.SphereGeometry(
      planet.radiusM,
      planet.terrainSeed ? 64 : 32,
      planet.terrainSeed ? 48 : 32,
    );
    if (!planet.terrainSeed) return geo;
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const dir = new THREE.Vector3();
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      dir.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      const d = planetVertexDisplacement(
        planet.terrainSeed.noise,
        { x: dir.x, y: dir.y, z: dir.z },
        planet.radiusM,
      );
      pos.setXYZ(i, pos.getX(i) + dir.x * d, pos.getY(i) + dir.y * d, pos.getZ(i) + dir.z * d);
      col.set(planetBiomeColor(
        planet.biomeSeed,
        { x: dir.x, y: dir.y, z: dir.z },
        planet.tint,
      ));
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }), [planets]);
  useEffect(() => () => {
    planetGeometries.forEach((g) => g.dispose());
  }, [planetGeometries]);
  // Seed features per planet (Part 3): the terrainSeed's features with
  // their displaced-surface point + surface direction. The Moon has no
  // terrainSeed, so no feature meshes on the photo sphere.
  const planetFeatures = useMemo(() => planets.map((planet) => {
    if (!planet.terrainSeed) return [];
    return planet.terrainSeed.features.map((f, i) => ({
      ...f,
      index: i,
      point: featureSurfacePoint(planet, f),
      dir: latLonToVec(f.lat, f.lon),
    }));
  }), [planets]);
  // Seed creatures per planet (Part 4). The Moon has none.
  const planetCreaturesList = useMemo(
    () => planets.map((planet) => planetCreatures(planet.key)),
    [planets],
  );
  // Mutable per-creature runtime for the useFrame behaviour below:
  // lat/lon drift over time; bodyR is the rendered body radius.
  const creatureStates = useMemo(() => {
    const states = [];
    planetCreaturesList.forEach((list, pi) => {
      const planet = planets[pi];
      list.forEach((c, ci) => {
        states.push({
          key: `${planet.key}:${ci}`,
          planetIndex: pi,
          radiusM: planet.radiusM,
          lat: c.lat,
          lon: c.lon,
          hostile: c.hostile,
          speed: c.speed,
          size: c.size,
          bodyR: c.size * planet.radiusM * 0.035 * (c.hostile ? 1.4 : 1),
          phase: ((ci * 2.39 + pi * 1.71) % (Math.PI * 2)),
        });
      });
    });
    return states;
  }, [planets, planetCreaturesList]);
  const creatureStateByKey = useMemo(
    () => new Map(creatureStates.map((s) => [s.key, s])),
    [creatureStates],
  );
  const featureMatsRef = useRef([]);
  const creatureMatsRef = useRef([]);
  const creatureGroupsRef = useRef(new Map());
  const registerFeatureMat = (m) => {
    if (m && !featureMatsRef.current.includes(m)) featureMatsRef.current.push(m);
  };
  const registerCreatureMat = (m) => {
    if (m && !creatureMatsRef.current.includes(m)) creatureMatsRef.current.push(m);
  };
  // Jupiter's Great Red Spot: a rust swirl decal riding the surface
  // at its UV (southern temperate belt), long axis along the
  // latitude — east is up × normal, north is normal × east, so
  // the spot lies flat on the sphere instead of spinning to an
  // arbitrary angle. Static: the planets here do not turn, so a
  // spinning spot would read as a bug, not a storm.
  const jupiterSpot = useMemo(() => {
    const j = planets.find((p) => p.key === 'jupiter');
    if (!j) return null;
    const anchor = spotAnchorOnSphere(GREAT_RED_SPOT_UV, j.radiusM, 0.6);
    const n = new THREE.Vector3(anchor.normal.x, anchor.normal.y, anchor.normal.z);
    const east = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n);
    if (east.lengthSq() < 1e-6) east.set(1, 0, 0);
    east.normalize();
    const north = new THREE.Vector3().crossVectors(n, east).normalize();
    const m = new THREE.Matrix4().makeBasis(east, north, n);
    return {
      position: [anchor.position.x, anchor.position.y, anchor.position.z],
      quaternion: new THREE.Quaternion().setFromRotationMatrix(m),
    };
  }, [planets]);
  const jupiterSpotTex = useMemo(() => spotSwirlTexture(), []);
  const saturnRingTex = useMemo(() => saturnRingTexture(), []);
  const photoMatRef = useRef();
  const planetRingRef = useRef();
  const jupiterSpotMatRef = useRef();
  const labelsGroupRef = useRef();
  const sunMatRef = useRef();
  const sunHaloRef = useRef();
  const moonMatRef = useRef();
  const moonHaloRef = useRef();
  const enteredRef = useRef(false);
  const pullRef = useRef({ active: false, from: null, target: null, center: null, startMs: 0, route: null });

  // A pull carries the camera to a body. route null means a VISIT:
  // a world-less planet — the orb flies to a hover just off its
  // surface instead of opening a world. A real entry latches
  // (one pull, one destination); a visit does not latch, so the
  // pilot can visit another planet after.
  const startPull = (bodyPos, route, stopShort, fromPos) => {
    if (enteredRef.current || !onEnter) return;
    const from = fromPos ? { x: fromPos.x, y: fromPos.y, z: fromPos.z } : { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    if (route) enteredRef.current = true;
    spaceFRef.current.pullActive = true;
    pullRef.current = {
      active: true,
      visit: !route,
      from: new THREE.Vector3(from.x, from.y, from.z),
      target: new THREE.Vector3(),
      center: new THREE.Vector3(bodyPos.x, bodyPos.y, bodyPos.z),
      startMs: performance.now(),
      route,
    };
    const t = pullTargetFor(bodyPos, from, stopShort);
    pullRef.current.target.set(t.x, t.y, t.z);
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05);
    const spaceF = spaceFRef.current.spaceF || 0;
    if (sunMatRef.current) sunMatRef.current.opacity = 0.95 * positions.sunVis * spaceF;
    if (sunHaloRef.current) sunHaloRef.current.opacity = 0.55 * positions.sunVis * spaceF;
    if (moonMatRef.current) moonMatRef.current.opacity = 0.95 * positions.moonVis * spaceF;
    if (moonHaloRef.current) moonHaloRef.current.opacity = 0.4 * positions.moonVis * spaceF;
    // The planets fade in with the space factor, like the bodies.
    planets.forEach((p, i) => {
      const m = p.photo ? photoMatRef.current : planetMats[i];
      if (m) m.opacity = spaceF;
    });
    if (planetRingRef.current) planetRingRef.current.opacity = spaceF * 0.7;
    if (jupiterSpotMatRef.current) jupiterSpotMatRef.current.opacity = spaceF;
    // Seed features + creatures fade in with the space factor, like
    // the planets themselves.
    featureMatsRef.current.forEach((m) => { if (m) m.opacity = spaceF; });
    creatureMatsRef.current.forEach((m) => { if (m) m.opacity = spaceF; });
    // Creature behaviour (Part 4): hostile creatures drift along the
    // surface TOWARD the camera's azimuth (approach); peaceful ones
    // wander/graze with a seeded bob + slow drift.
    {
      const t = state.clock.elapsedTime;
      const upVec = new THREE.Vector3(0, 1, 0);
      creatureStates.forEach((s) => {
        const g = creatureGroupsRef.current.get(s.key);
        if (!g) return;
        const planet = planets[s.planetIndex];
        const camLon = (Math.atan2(
          state.camera.position.z - planet.pos.z,
          state.camera.position.x - planet.pos.x,
        ) * 180) / Math.PI;
        if (s.hostile) {
          const dLon = ((camLon - s.lon + 540) % 360) - 180;
          const rate = s.speed * 2; // degrees per second toward the camera
          s.lon = ((s.lon + Math.max(-rate * dt, Math.min(rate * dt, dLon)) + 540) % 360) - 180;
        } else {
          s.lon = ((s.lon + Math.sin(t * 0.11 + s.phase) * 0.6 * dt + 540) % 360) - 180;
          s.lat = Math.max(-65, Math.min(65, s.lat + Math.cos(t * 0.07 + s.phase) * 0.3 * dt));
        }
        const dir = latLonToVec(s.lat, s.lon);
        const disp = planet.terrainSeed
          ? planetVertexDisplacement(planet.terrainSeed.noise, dir, planet.radiusM)
          : 0;
        const bob = s.hostile ? 0 : Math.sin(t * 1.2 + s.phase) * 0.12;
        const r = planet.radiusM + disp + s.bodyR * 0.6 + 0.1 + bob;
        g.position.set(dir.x * r, dir.y * r, dir.z * r);
        g.quaternion.setFromUnitVectors(upVec, new THREE.Vector3(dir.x, dir.y, dir.z));
      });
    }
    if (labelsGroupRef.current) labelsGroupRef.current.visible = spaceF > 0.05;
    const pull = pullRef.current;
    if (pull.active) {
      const p = pullEasedProgress(performance.now() - pull.startMs);
      state.camera.position.lerpVectors(pull.from, pull.target, p);
      // The pull owns the camera POSITION, but the user's look
      // steers the ORIENTATION: the pull direction takes the
      // ShipRig's persistent look offset (look stays where left,
      // Merlin Dec 6), published on spaceFRef each frame.
      const pullDir = {
        x: pull.center.x - state.camera.position.x,
        y: pull.center.y - state.camera.position.y,
        z: pull.center.z - state.camera.position.z,
      };
      const lookDir = applyLookOffset(
        pullDir,
        (spaceFRef.current.lookYaw || 0),
        (spaceFRef.current.lookPitch || 0),
      );
      state.camera.lookAt(
        state.camera.position.x + lookDir.x,
        state.camera.position.y + lookDir.y,
        state.camera.position.z + lookDir.z,
      );
      if (pull.visit) {
        // A visit carries the SHIP, not just the camera — the
        // ShipRig resumes from the ship's position when the pull
        // ends, so the orb itself must arrive at the hover point.
        const ship = shipRef && shipRef.current;
        if (ship) {
          ship.x = pull.from.x + (pull.target.x - pull.from.x) * p;
          ship.y = pull.from.y + (pull.target.y - pull.from.y) * p;
          ship.z = pull.from.z + (pull.target.z - pull.from.z) * p;
        }
      }
      if (p >= 1) {
        pull.active = false;
        spaceFRef.current.pullActive = false;
        if (pull.visit) {
          const ship = shipRef && shipRef.current;
          if (ship) {
            // Face the planet: the rig's gaze resumes from the
            // ship heading, so turn the orb to look at its visit.
            // Forward is (-sin h, -cos h) — the rover's law.
            const dx = pull.center.x - ship.x;
            const dz = pull.center.z - ship.z;
            ship.heading = Math.atan2(-dx, -dz);
            ship.speed = 0;
            ship.vy = 0;
          }
        } else if (pull.route && onEnter) {
          onEnter(pull.route);
        }
      }
      return;
    }
    if (enteredRef.current || !onEnter) return;
    const cam = state.camera.position;
    if (isMarsSunTriggerPoint(cam, positions)) {
      startPull(positions.sunPos, MARS_SUN_ENTRY_ROUTE, MARS_SUN_PULL_STOP_M, cam);
    } else if (isMarsMoonTriggerPoint(cam, positions)) {
      startPull(positions.moonPos, MARS_MOON_ENTRY_ROUTE, MARS_MOON_PULL_STOP_M, cam);
    } else {
      // Fly into a planet and the pull carries you there: a
      // destination opens its world; a world-less planet takes
      // a visit pull to a hover just off its surface (the rig
      // keeps the orb out of the surface either way).
      for (const p of planets) {
        if (isSolarPlanetTriggerPoint(cam, p)) {
          if (p.route) startPull(p.pos, p.route, SOLAR_PLANET_PULL_STOP_M, cam);
          else startPull(p.pos, null, p.radiusM + SOLAR_PLANET_VISIT_CLEARANCE_M, cam);
          break;
        }
      }
    }
  });

  // Bodies are only enterable from space — a tap on the sun from
  // the dunes does nothing (you fly there first), and a body
  // with no light (night sun, day moon) is not a destination.
  const inSpace = () => (spaceFRef.current.spaceF || 0) >= 0.5;
  const sunClick = (e) => {
    if (e.delta > 10) return;
    e.stopPropagation();
    if (!inSpace() || positions.sunVis <= 0.05) return;
    startPull(positions.sunPos, MARS_SUN_ENTRY_ROUTE, MARS_SUN_PULL_STOP_M);
  };
  const moonClick = (e) => {
    if (e.delta > 10) return;
    e.stopPropagation();
    if (!inSpace() || positions.moonVis <= 0.05) return;
    startPull(positions.moonPos, MARS_MOON_ENTRY_ROUTE, MARS_MOON_PULL_STOP_M);
  };
  // A planet, tapped in space: a destination pulls you into its
  // world; a world-less planet pulls the orb to a hover just off
  // its surface for a close look (the visit) — no navigation,
  // because there is no world to land in.
  const planetClick = (planet) => (e) => {
    if (e.delta > 10) return;
    e.stopPropagation();
    if (!inSpace()) return;
    if (planet.route) startPull(planet.pos, planet.route, SOLAR_PLANET_PULL_STOP_M);
    else startPull(planet.pos, null, planet.radiusM + SOLAR_PLANET_VISIT_CLEARANCE_M);
  };
  const pointerProps = (click) => ({
    onClick: click,
    onPointerOver: (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; },
    onPointerOut: () => { document.body.style.cursor = ''; },
  });

  return (
    <group>
      {/* the sun as a body: the world behind the rig's disc */}
      <mesh position={[positions.sunPos.x, positions.sunPos.y, positions.sunPos.z]} {...pointerProps(sunClick)}>
        <sphereGeometry args={[MARS_SUN_BODY_RADIUS_M, 32, 32]} />
        <meshBasicMaterial ref={sunMatRef} color={rgbStr(positions.sunColor)} fog={false} transparent opacity={0} depthWrite={false} />
      </mesh>
      <sprite position={[positions.sunPos.x, positions.sunPos.y, positions.sunPos.z]} scale={[300, 300, 1]}>
        <spriteMaterial ref={sunHaloRef} map={glowTex} color={rgbStr(positions.sunColor)} fog={false} transparent opacity={0} depthWrite={false} />
      </sprite>
      {/* the red moon as a body: the moon wrap, tinted red */}
      <mesh position={[positions.moonPos.x, positions.moonPos.y, positions.moonPos.z]} {...pointerProps(moonClick)}>
        <sphereGeometry args={[MARS_MOON_BODY_RADIUS_M, 32, 32]} />
        <meshBasicMaterial ref={moonMatRef} map={moonMaps.map} color="#ff6a4a" fog={false} transparent opacity={0} depthWrite={false} />
      </mesh>
      <sprite position={[positions.moonPos.x, positions.moonPos.y, positions.moonPos.z]} scale={[110, 110, 1]}>
        <spriteMaterial ref={moonHaloRef} map={glowTex} color="#ff4a2a" fog={false} transparent opacity={0} depthWrite={false} />
      </sprite>
      {/* the solar system: real bodies to fly to and look at */}
      {planets.map((p, i) => (
        <group key={p.key} position={[p.pos.x, p.pos.y, p.pos.z]}>
          <mesh {...pointerProps(planetClick(p))} material={p.photo ? undefined : planetMats[i]} geometry={planetGeometries[i]}>
            {p.photo ? (
              <meshBasicMaterial ref={photoMatRef} map={moonMaps.map} color="#ffffff" fog={false} transparent opacity={0} depthWrite={false} />
            ) : null}
          </mesh>
          {p.rings ? (
            <mesh rotation={[Math.PI / 2 - 0.35, 0, 0]}>
              <ringGeometry args={[p.radiusM * 1.3, p.radiusM * 2.2, 64]} />
              <meshBasicMaterial ref={planetRingRef} map={saturnRingTex} color="#ffffff" fog={false} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ) : null}
          {p.key === 'jupiter' && jupiterSpot ? (
            <mesh position={jupiterSpot.position} quaternion={jupiterSpot.quaternion} renderOrder={1}>
              <planeGeometry args={[14, 9]} />
              <meshBasicMaterial ref={jupiterSpotMatRef} map={jupiterSpotTex} fog={false} transparent opacity={0} depthWrite={false} />
            </mesh>
          ) : null}
          {/* seed-grown surface features (Part 3) — none on the Moon,
              which has no terrainSeed */}
          {planetFeatures[i].map((f) => (
            <SeedFeatureMesh key={`feature-${f.kind}-${f.index}`} feature={f} radiusM={p.radiusM} registerMat={registerFeatureMat} />
          ))}
          {/* seed-grown creatures (Part 4) — small primitive-composed
              bodies riding just above the surface: hostile ones wear a
              red/amber spike and run larger, peaceful ones wear their
              life-seed colour. None on the Moon. */}
          {planetCreaturesList[i].map((c, ci) => {
            const st = creatureStateByKey.get(`${p.key}:${ci}`);
            if (!st) return null;
            const dir = latLonToVec(c.lat, c.lon);
            const disp = p.terrainSeed
              ? planetVertexDisplacement(p.terrainSeed.noise, dir, p.radiusM)
              : 0;
            const r = p.radiusM + disp + st.bodyR * 0.6 + 0.1;
            return (
              <group
                key={`creature-${c.archetype}-${ci}`}
                position={[dir.x * r, dir.y * r, dir.z * r]}
                ref={(g) => { if (g) creatureGroupsRef.current.set(st.key, g); }}
              >
                <mesh name={`creature:${c.archetype}:${ci}`}>
                  <sphereGeometry args={[st.bodyR, 16, 12]} />
                  <meshBasicMaterial ref={registerCreatureMat} color={c.color} fog={false} transparent opacity={0} depthWrite={false} />
                </mesh>
                <mesh name={`creature-spike:${c.archetype}:${ci}`} position={[0, st.bodyR * 0.9, 0]}>
                  <coneGeometry args={[st.bodyR * 0.5, st.bodyR * 1.2, 8]} />
                  <meshBasicMaterial ref={registerCreatureMat} color={c.hostile ? '#ff5a1f' : c.accent} fog={false} transparent opacity={0} depthWrite={false} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
      {/* planet names — visible once the planets fade in. The font
          is BUNDLED (public/fonts/DejaVuSans.ttf), never the
          troika/drei default: the default resolves its font through
          the jsdelivr CDN, and if that fetch never returns, the
          font load suspends the R3F first render forever — Canvas
          onCreated never fires and all of Mars 2 stays on
          SYNTHESIZING (found headlessly Nov 18, 2026, where
          jsdelivr is unreachable; on a phone it loads, but the
          scene must never hang on one CDN). An explicit font loads
          straight from /fonts, no resolver, no CDN. */}
      <group ref={labelsGroupRef} visible={false}>
        {planets.map((p) => (
          <Billboard key={`label-${p.key}`} position={[p.pos.x, p.pos.y + p.radiusM + Math.max(4, p.radiusM * 0.35), p.pos.z]}>
            <VanGoghText font="/fonts/DejaVuSans.ttf" fontSize={Math.max(3, p.radiusM * 0.3)} color="#ffe3cc" anchorX="center" anchorY="middle" outlineWidth={0.4} outlineColor="#000000">
              ◈ {p.name.toUpperCase()}
            </VanGoghText>
          </Billboard>
        ))}
      </group>
    </group>
  );
}

// --- the orb's model -----------------------------------------------------
// The ship is a SEE-THROUGH ORB the user sits inside (Merlin, Nov
// 17, 2026 — redesigned): a transparent bubble, 2.5 m radius, with
// a thin glowing ring around its equator and a small platform disc
// under the rider's feet. No GLB — the orb is procedural, like the
// rover. The shell is DoubleSide and depthWrite-off, so the camera
// sitting at the centre sees the planets and stars through it in
// every direction, and from outside it reads as a glass bubble.
// The orb itself never pitches or banks — a bubble stays level;
// the ring turns slowly, so the craft still feels alive.
export function ShipModel({ shipRef, nightFRef }) {
  const groupRef = useRef();
  const ringRef = useRef();
  // Night lighting (Merlin, Dec 6, 2026): a warm point light
  // inside the orb — the ship reads at night, and its light
  // spills onto the ground below while flying low.
  const shipLightRef = useRef();
  useFrame(() => {
    if (shipLightRef.current) {
      shipLightRef.current.intensity = shipLightIntensity(nightFRef ? nightFRef.current : 0);
    }
  });
  // The ring's wrap (Merlin, Dec 2, 2026): his frost photograph —
  // the database entry fortress-crystal-frost (the sent image IS
  // that photograph, so no duplicate entry). Mirrored in every
  // edge (the standing wrap rule), tiled 6× around the ring.
  // Unlit, like the ring was — the frost reads at night in space.
  const frostTex = useMemo(() => {
    const tex = new THREE.TextureLoader().load(CRYSTAL_FROST_IMAGE);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(6, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useFrame((state) => {
    const g = groupRef.current;
    const ship = shipRef.current;
    if (!g) return;
    if (!ship || (!ship.active && !ship.parked)) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(ship.x, ship.y, ship.z);
    if (ringRef.current) ringRef.current.rotation.y = state.clock.elapsedTime * 0.25;
  });
  return (
    <group ref={groupRef} visible={false}>
      {/* cabin light — warm, inside the orb (Merlin, Dec 6, 2026):
          night-gated, 0 by day, so the ship reads after dark. */}
      <pointLight ref={shipLightRef} position={[0, 0.4, 0]} color="#ffc98a" intensity={0} distance={SHIP_LIGHT_DISTANCE} decay={SHIP_LIGHT_DECAY} />
      {/* the glass shell */}
      <mesh renderOrder={10}>
        <sphereGeometry args={[ORB_RADIUS_M, 48, 32]} />
        <meshStandardMaterial color="#bfefff" transparent opacity={0.16} roughness={0.08} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* the equator ring — wrapped in the frost texture */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} renderOrder={11}>
        <torusGeometry args={[ORB_RADIUS_M, 0.07, 12, 64]} />
        <meshBasicMaterial color="#7fe8e0" map={frostTex} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      {/* the platform under the rider's feet */}
      <mesh position={[0, -ORB_RADIUS_M + 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={11}>
        <circleGeometry args={[1.1, 32]} />
        <meshBasicMaterial color="#1a2e33" transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// --- the flight rig --------------------------------------------------------
// Fly mode: the same keys as walk/drive fly the orb (the page's
// stick + WASD). The camera sits INSIDE the orb, at its heart,
// looking out in every direction — the whole point of a
// see-through ship — so there is no chase camera: the gaze rides
// the orb's heading, a drag swings the look around (finger
// follows, the Moon rig's law), and the look STAYS where the drag
// leaves it — no ease-back onto the heading (Merlin, Dec 6 —
// "Look stays where left"). The drag never steers the ship: the
// heading stays stick/keys only. Pitch runs to the hub's ±84°
// (clampLookPitch, lib/look-hold.js). While a planet-visit or
// entry pull owns the camera the rig skips ship movement and the
// camera-set, but it keeps damping the look and publishing the
// offset on spaceFRef (lookYaw / lookPitch) so the pull can steer
// orientation with it. OUT while airborne starts the
// auto-landing; the rig completes the dismount the moment the orb
// has touched down slow — the walker steps out beside it, facing
// the same way, and the page drops back to walk.
export function ShipRig({ inputRef, mode, groundHeight, walkerRef, yawRef, pitchRef, shipRef, onShipChange, outpost, spaceFRef, flightAxisRef }) {
  const { camera, gl } = useThree();
  const dragging = useRef(false);
  const last = useRef([0, 0]);
  const lookYaw = useRef(0);
  const lookPitch = useRef(0);
  const lookYawTarget = useRef(0);
  const lookPitchTarget = useRef(0);
  // Orb-spaceship camera rule (Merlin, Dec 7 ~06:09–06:11): the
  // camera auto-faces the direction of motion when the direction
  // changes. camRef holds the pure rule state; shipActiveRef spots
  // the boarding transition so the camera starts on the heading.
  const camRef = useRef(createShipCamera(0));
  const shipActiveRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const lastTelemetry = useRef(0);
  const planets = useMemo(() => solarPlanetPositions(), []);

  useEffect(() => {
    const el = gl.domElement;
    const s = (e) => {
      if (modeRef.current !== 'fly') return;
      dragging.current = true;
      last.current = [e.clientX, e.clientY];
    };
    const m = (e) => {
      if (!dragging.current || modeRef.current !== 'fly') return;
      const dx = e.clientX - last.current[0];
      const dy = e.clientY - last.current[1];
      last.current = [e.clientX, e.clientY];
      // Finger-follows (the Moon rig's law): drag right turns the
      // gaze right, drag down looks down.
      lookYawTarget.current += dx * 0.004;
      lookPitchTarget.current = clampLookPitch(lookPitchTarget.current - dy * 0.004);
    };
    const e = () => {
      dragging.current = false;
    };
    const ts = (e2) => {
      if (modeRef.current !== 'fly') return;
      const t = e2.touches[0];
      dragging.current = true;
      last.current = [t.clientX, t.clientY];
    };
    const tm = (e2) => {
      if (!dragging.current || modeRef.current !== 'fly') return;
      const t = e2.touches[0];
      const dx = t.clientX - last.current[0];
      const dy = t.clientY - last.current[1];
      last.current = [t.clientX, t.clientY];
      lookYawTarget.current += dx * 0.005;
      lookPitchTarget.current = clampLookPitch(lookPitchTarget.current - dy * 0.005);
    };
    el.addEventListener('mousedown', s);
    window.addEventListener('mousemove', m);
    window.addEventListener('mouseup', e);
    el.addEventListener('touchstart', ts, { passive: true });
    el.addEventListener('touchmove', tm, { passive: true });
    el.addEventListener('touchend', e);
    return () => {
      el.removeEventListener('mousedown', s);
      window.removeEventListener('mousemove', m);
      window.removeEventListener('mouseup', e);
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', e);
    };
  }, [gl]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (mode !== 'fly') return;
    if (spaceFRef.current.pullActive) {
      // A planet-visit or entry pull owns the camera POSITION —
      // the rig skips ship movement, collision, landing and the
      // camera-set — but the user's look still steers the pull's
      // ORIENTATION: keep damping the look toward its targets
      // and publish the damped offset for the pull code to apply.
      lookYaw.current = dampLookAngle(lookYaw.current, lookYawTarget.current, dt);
      lookPitch.current = dampLookAngle(lookPitch.current, lookPitchTarget.current, dt);
      spaceFRef.current.lookYaw = lookYaw.current;
      spaceFRef.current.lookPitch = lookPitch.current;
      return;
    }
    const ship = shipRef.current;
    if (ship && ship.active && !shipActiveRef.current) {
      // Boarded: the camera starts facing the ship's heading.
      camRef.current = createShipCamera(ship.heading);
      lookYawTarget.current = 0;
      lookYaw.current = 0;
    }
    shipActiveRef.current = Boolean(ship && ship.active);
    if (!ship || !ship.active) return;
    const k = inputRef.current.keys;
    updateShip(ship, k, flightAxisRef.current, dt, groundHeight, WORLD_RADIUS);
    // The outpost's domes are solid to a low-flying orb too —
    // it cannot clip through the habitat at rooftop height.
    if (outpost && ship.y < SHIP_OUTPOST_AIR_M) {
      const c = outpostCollide(ship.x, ship.z, outpost, SHIP_BODY_R_M);
      ship.x = c.x;
      ship.z = c.z;
    }
    // Visible-only planets are solid: the orb slides around
    // them instead of clipping through a planet's surface (a
    // collider, not a wall — flight itself stays unbounded).
    for (const p of planets) {
      if (p.route) continue;
      const fixed = planetPushOut(ship, p, SHIP_BODY_R_M);
      ship.x = fixed.x;
      ship.y = fixed.y;
      ship.z = fixed.z;
    }
    // The auto-landing touched down: step the walker out beside
    // the orb and hand the page back to walk.
    if (ship.landing && shipIsLanded(ship)) {
      const spot = dismountShip(ship);
      walkerRef.current.set(spot.x, groundHeight(spot.x, spot.z) + EYE_HEIGHT, spot.z);
      // Look stays where left (orb-spaceship camera rule): the
      // walker steps out facing the way the camera was facing,
      // not snapped back to the ship's heading.
      yawRef.current = spot.heading + lookYaw.current;
      pitchRef.current = lookPitch.current;
      if (onShipChange) {
        onShipChange({ active: false, speedKmh: 0, altitudeM: 0, landed: true, landing: false, landBlocked: false, canLand: true });
      }
      return;
    }
    // Orb-spaceship camera rule (Merlin, Dec 7 ~06:09–06:11):
    // the camera auto-faces the direction of motion when the
    // direction changes (motion starts, or the heading turns past
    // ~15°); in between, the look stays where the user left it;
    // while gliding after the stick is released, and after
    // landing, there is no correction and no snap.
    const camNext = updateShipCamera(camRef.current, ship, lookYawTarget.current);
    camRef.current = camNext;
    lookYawTarget.current = camNext.offset;
    // The gaze: the heading, swung by the drag — and the look
    // STAYS where the drag leaves it (Merlin, Dec 6). The offset
    // is published on spaceFRef so a planet-visit or entry pull
    // can steer its orientation with it.
    lookYaw.current = dampLookAngle(lookYaw.current, lookYawTarget.current, dt);
    lookPitch.current = dampLookAngle(lookPitch.current, lookPitchTarget.current, dt);
    spaceFRef.current.lookYaw = lookYaw.current;
    spaceFRef.current.lookPitch = lookPitch.current;
    // Inside the orb: the camera sits at the orb's heart and
    // looks out — forward is (-sin h, -cos h), the rover's law.
    camera.position.set(ship.x, ship.y, ship.z);
    const lookYawTotal = ship.heading + lookYaw.current;
    const cp = Math.cos(lookPitch.current);
    camera.lookAt(
      ship.x - Math.sin(lookYawTotal) * cp,
      ship.y + Math.sin(lookPitch.current),
      ship.z - Math.cos(lookYawTotal) * cp,
    );
    // The walker rides with the orb, so a dismount starts here.
    walkerRef.current.set(ship.x, ship.y + EYE_HEIGHT, ship.z);
    yawRef.current = ship.heading;
    const now = state.clock.elapsedTime;
    if (now - lastTelemetry.current > 0.25) {
      lastTelemetry.current = now;
      if (onShipChange) {
        onShipChange({
          active: true,
          speedKmh: shipSpeedKmh(Math.abs(ship.speed)),
          altitudeM: Math.max(0, ship.y - groundHeight(ship.x, ship.z)),
          landed: false,
          landing: ship.landing,
          landBlocked: ship.landBlocked,
          canLand: canDismountShip(ship),
        });
      }
    }
  });
  return null;
}
