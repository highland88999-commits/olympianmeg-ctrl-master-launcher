// components/GodOrbitRings.jsx
// The hub's physical satellite constellation: 24 god planets — one per
// god menu — evenly spaced (15° apart) on ONE orbit ring (ring 3,
// 1965.6) around ORBIT_CENTER. SYMMETRY ROUND (Dec 8, 2026 — Merlin):
// the old 24 lanes (195–231, tilted) are gone; every god planet shares
// the third ring, flat on the ring plane, and the 24 coincident band
// tori collapse to ONE band torus below. The labels were tuned for
// 84–164 from spawn; at ring 3 they read only when flown out to.
//
// - The whole assembly rotates AS ONE UNIT about the polar (Y) axis,
//   OPPOSITE Earth's spin (Earth: +0.05 rad/s; rings: rotation.y goes
//   negative at RING_SPIN). The analytic orbitPositionFor() in
//   lib/god-orbits.js mirrors this exactly.
// - Each satellite hull wears its own INVENTED wrap (Merlin, Nov 18,
//   2026 — "Invent planet wraps for them"): a procedural surface
//   generated per god in its god colour (lib/hub-planet-wraps.js),
//   one of 12 pattern families, seeded by the god's name — proper
//   surface texture with bump relief, never plain glowing orbs and
//   never a flat colour. The old banner-art hulls are gone: the 14
//   nether-realm planets had no banner (texture: null), so they fell
//   back to flat colour and read as flat discs from hub distance.
//   Lighting is kept modest so the wraps read.
// - Each satellite's rings match its planet (Merlin, Nov 18 ~20:58):
//   the orbit ring and the equatorial accent ring wear the god colour
//   the wrap itself is generated from, so ring + planet read as one thing.
// - Satellites are solid: each registers a sphere collider in the hub
//   collision registry (bounce/deflect, never kill).
// - VISUAL/PHYSICAL ONLY — except APOLLO (god-planet realms, Round 1,
//   Merlin Dec 10, 2026 — "Green light it"): the Apollo planet is
//   clickable and enters its realm (/apollo-realm). The other 23
//   planets have no click handler, exactly as before. Program
//   navigation otherwise still lives in the floating satellite menu;
//   the rings launch nothing else.
// - PERFECT-CIRCLE BILLBOARD + EXPONENTIAL PLANET RINGS (Merlin,
//   Nov 27, 2026 — Part 13): the assembly tilts to face the camera
//   once scrolled out (blend 250–700 units from the hub centre), so
//   the rings read as perfect circles at any camera angle instead of
//   the squashed ellipse a flat horizontal ring projects (2.34x wider
//   than tall at 25° elevation). At the hub the layout is exactly as
//   before. The exponential planet rings (lib/hub-orbit-rings.js:
//   hub + 3 rings, radii 2x outward) ride the same assembly.
//   ANGLE-VIEW GATE (Merlin, Dec 9, 2026 — axis rule): the tilt is
//   gated on the angle-view button — the distance blend only tilts
//   the rings while the angle-view flight/view is active, so the
//   plate stays flat during all normal movement.

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { registerGlowMaterial } from '../lib/glow-distance';
import { useDistanceGlowMaterial } from './GlowDistanceDriver';
import PlanetBeacon from './PlanetBeacon';
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import {
  GOD_BANDS,
  ORBIT_CENTER,
  EARTH_CENTER,
  EARTH_RADIUS,
  RING_SPIN,
  orbitTime,
  menuSatellitePosition,
} from '@/lib/god-orbits';
import {
  HUB_ORBIT_RING_RADII,
  orbitRingBillboardBlend,
  orbitRingBillboardGate,
  ORBIT_RING_BILLBOARD_GATE_RATE,
  loadHubOrbitItems,
  drawnHubOrbitRingRadii,
  HUB_ORBIT_ITEMS_CHANGED_EVENT,
} from '@/lib/hub-orbit-rings';
import { godPlanetWrap } from '@/lib/hub-planet-wraps';
import { godPlanetSurface, godPlanetZips } from '@/lib/hub/wraps';
import { PLANET_SURFACE_EMISSIVE_INTENSITY, PLANET_GLOW_SHELL_SCALE } from '@/lib/ships/glow';
import { useHubWrapTextures, wrapTextureForHub } from './hub/hubTextures';
import { registerCollider, unregisterCollider } from '@/lib/hub-collision';

// 2026-10-20 (Merlin): satellites baked 1.5× bigger (was 2.6) so the
// banner ads on their hulls read at hub distances; every satellite-
// derived dimension (accent ring, labels) scales in ratio.
// Later the same day Merlin asked for bigger still: 3.9 → 5.9, with
// the bands spread and the tower ring pushed out to match (below).
// Expansion pass, same day: satellites doubled once more, 5.9 → 11.8,
// and everything else moved out to accommodate (lanes 84–164, tower
// ring 190, planets + rings further still) so no PLANET ever passes
// in front of a satellite. The hub's PLANETS (Mars, the Sun) are a
// separate system on the far side of the satellites — their grand
// rings (SYSTEM_RING_RADII in lib/god-orbits.js) live with them in
// components/HomeScene.jsx, not in this constellation.
// BIGGER GOD PLANETS (cockpit-godsize round, Merlin Dec 9, 2026 —
// "make the god planets bigger": at 11.8 they read as small dots /
// rings from the hub): SAT_RADIUS 11.8 → 45, the ring-1 planet
// scale (Uranus 45; ring 1 runs Mercury 20 → Jupiter 88), so the
// gods read as planets from spawn. Diameter 90 against the 513
// adjacent spacing on ring 3 (24 planets, 15° apart, radius
// 1965.6) leaves ~423 clear — no crowding. Every satellite-derived
// dimension scales in ratio (×45/11.8 ≈ 3.81, the Oct 20 pattern):
// accent ring, labels, label distances, collider. The glow shell
// (1.04×), the hull emissive and the sun are NOT touched — Merlin
// says the glow is PERFECT, phone-proven; only the size changes.
// TRIPLE SIZE (god-planets-triple-size round, Merlin Dec 9, 2026 —
// "triple the size they are as seen in the footage": at 45 the
// distant read is glow-only, the themed graphics don't read from
// the hub): SAT_RADIUS 45 → 135. Diameter 270 against the 513
// adjacent spacing on ring 3 leaves ~243 clear — no crowding, no
// overlap. Every satellite-derived dimension scales in ratio (×3):
// accent ring, labels, label distances, collider. The glow shell
// (1.04×), the hull emissive and the sun are NOT touched again.
const SAT_RADIUS = 135;

// God-name label distance behaviour (demo fix, 2026-10-15): at spawn the
// camera sits ~84–164 units from every satellite (lanes after the
// 2026-10-20 expansion pass), where the label's fixed world size reads
// exactly as designed. Flying close used to blow the name across the
// whole viewport ("DIONYSU…"), and a far-side label clipped through
// Earth unreadably. So inside LABEL_REF_DIST the label shrinks with
// distance — its on-screen size never exceeds the normal-orbit size —
// and fades out as you arrive; a label whose sightline passes through
// Earth fades to a whisper instead of clipping through the planet. At
// normal orbit distance nothing changes: full size, full opacity.
// The three distances scale with the satellites (135 hull, was 45) so the
// close-approach behaviour is identical in relative terms.
const LABEL_REF_DIST = 687; // at/above this distance: full size (229 x 3)
const LABEL_FADE_NEAR = 114; // at/below this distance: fully faded (38 x 3)
const LABEL_FADE_FULL = 366; // at/above this distance: fully opaque (122 x 3)
const LABEL_MIN_SCALE = 0.1;
const EARTH_C = new THREE.Vector3(EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z);
const _wp = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _ec = new THREE.Vector3();
// PERFECT-CIRCLE BILLBOARD (Merlin, Nov 27, 2026 — Part 13): the ring
// assembly tilts to face the camera once scrolled out, so the orbit
// rings read as perfect circles instead of the squashed ellipse a flat
// horizontal ring projects at an angle (at 25° elevation the mean lane
// reads 2.34x wider than tall). Scratch state for the per-frame
// orientation — see GodOrbitRings' useFrame. The analytic model in
// lib/god-orbits.js is untouched: it stays the horizontal home model
// (drop targets, flight lanes, tests all read it).
const _center = new THREE.Vector3(ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z);
const _viewDir = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
const _qHome = new THREE.Quaternion();
const _qAlign = new THREE.Quaternion();
const _qSpin = new THREE.Quaternion();
const _satPos = new THREE.Vector3();

function HubSatellite({ band, index, blendRef, textures, onSelect }) {
  // Invented wrap for this god (Merlin, Nov 18, 2026): generated in
  // its god colour, cached per god, deterministic — no network fetch,
  // no flat-colour fallback possible.
  const wrap = useMemo(
    () => godPlanetWrap(band.god, band.color, index),
    [band.god, band.color, index]
  );
  const angle = band.phase;
  const R = band.radius;
  const satRef = useRef();
  const tiltRef = useRef();
  const labelRef = useRef();
  const textRef = useRef();
  const labelState = useRef({ scale: -1, opacity: -1 });

  // Distance-driven label scale cap + fade (see constants above).
  useFrame(({ camera }) => {
    // Billboard tilt fade (Part 13): at the hub the band keeps its
    // analytic tilt; scrolled out the tilt eases to 0 so the ring and
    // its satellite sit exactly on the camera-facing circle.
    const tilt = tiltRef.current;
    if (tilt) {
      const blend = blendRef ? blendRef.current : 0;
      tilt.rotation.z = band.tiltRad * (1 - blend);
    }
    const sat = satRef.current;
    const label = labelRef.current;
    if (!sat || !label) return;
    sat.getWorldPosition(_wp);
    const dist = camera.position.distanceTo(_wp);

    const scale = THREE.MathUtils.clamp(dist / LABEL_REF_DIST, LABEL_MIN_SCALE, 1);
    let opacity = THREE.MathUtils.smoothstep(dist, LABEL_FADE_NEAR, LABEL_FADE_FULL);

    // Far-side fade: does the camera→label sightline pass through Earth?
    _dir.copy(_wp).sub(camera.position);
    const len = _dir.length();
    if (len > 0.001) {
      _dir.divideScalar(len);
      _ec.copy(EARTH_C).sub(camera.position);
      const t = _ec.dot(_dir);
      if (t > 0) {
        const closestSq = _ec.lengthSq() - t * t;
        const earthDist = camera.position.distanceTo(EARTH_C);
        if (closestSq < (EARTH_RADIUS + 2) * (EARTH_RADIUS + 2) && dist > earthDist) {
          opacity *= 0.08;
        }
      }
    }

    const st = labelState.current;
    if (Math.abs(scale - st.scale) > 0.004) {
      st.scale = scale;
      label.scale.setScalar(scale);
    }
    const text = textRef.current;
    if (text && Math.abs(opacity - st.opacity) > 0.02) {
      st.opacity = opacity;
      text.fillOpacity = opacity;
      text.outlineOpacity = opacity;
    }
    const vis = opacity > 0.02;
    if (label.visible !== vis) label.visible = vis;
  });

  // Solid satellite: register a live sphere collider at the RENDERED
  // position (matches the billboarded transform exactly). The analytic
  // home position is the fallback for the first frame / unmounted ref.
  // The analytic model itself is untouched (lib/god-orbits.js).
  useEffect(() => {
    registerCollider(
      `hubsat-${band.god}`,
      () => {
        const sat = satRef.current;
        if (sat) {
          sat.getWorldPosition(_satPos);
          return { x: _satPos.x, y: _satPos.y, z: _satPos.z };
        }
        return menuSatellitePosition(index, orbitTime());
      },
      SAT_RADIUS + 20.58
    );
    return () => unregisterCollider(`hubsat-${band.god}`);
  }, [band.god, index]);

  // Real graphic for this god (Graphics Muse, Dec 8, 2026): the map
  // AND the glow, replacing the procedural wrap one planet at a time.
  // A missing graphic resolves to null and the planet keeps its
  // procedural wrap — the fallback, never a blank.
  // FOG FIX (Merlin, Dec 9, 2026 — god planets read as dark dots at
  // ring 3): the hub fog (density 0.0016, tuned for the ~180-unit
  // tower field) swallows these hulls at 1965.6 units — the fog
  // factor is ~1.0 there, so the hull renders as pure fog colour
  // no matter what the graphic says. The hulls ignore fog, like
  // the accent ring, the orbit rings, the moon, the sun, the
  // beacons and the gates already do. Glow, size and sun untouched.
  const realTex = wrapTextureForHub(textures, godPlanetSurface(band.god));
  const hullMat = useMemo(
    () =>
      realTex
        ? new THREE.MeshStandardMaterial({
            map: realTex,
            emissiveMap: realTex,
            emissive: new THREE.Color('#ffffff'),
            emissiveIntensity: PLANET_SURFACE_EMISSIVE_INTENSITY,
            color: '#ffffff',
            roughness: 0.6,
            metalness: 0.05,
            fog: false,
          })
        : new THREE.MeshStandardMaterial({
            map: wrap.map,
            bumpMap: wrap.bumpMap,
            bumpScale: wrap.bumpScale,
            color: '#ffffff',
            roughness: wrap.roughness,
            metalness: 0.05,
            // Gentle god-color sheen — never enough to wash out the wrap.
            emissive: new THREE.Color(band.color),
            emissiveIntensity: 0.12,
            fog: false,
          }),
    [wrap, band.color, realTex]
  );
  useEffect(() => () => hullMat.dispose(), [hullMat]);
  // GLOW RULE (Merlin, Dec 8): the satellite hull's god-colour
  // sheen brightens with distance, up to the one unified maximum.
  useEffect(() => {
    const anchor = satRef.current;
    if (!anchor) return undefined;
    return registerGlowMaterial(hullMat, anchor);
  }, [hullMat]);

  // GOD-PLANET GLOW SHELL (Merlin, Dec 9, 2026): the light inside —
  // the same additive atmosphere halo the hub planets wear
  // (HomeScene.jsx PlanetGlowShell), Mars wears (MarsBackground)
  // and Earth wears, in this god's own colour, so the graphic
  // glows at the same lighting as everything else. Same shader,
  // same 1.04 scale (PLANET_GLOW_SHELL_SCALE). A shader material
  // has no emissiveIntensity, so the distance driver leaves it
  // alone — exactly like the hub planets' shells, whose brightness
  // is constant while the surface ramps underneath.
  const shellUniforms = useMemo(
    () => ({ glowColor: { value: new THREE.Color(band.color) } }),
    [band.color]
  );
  useEffect(() => {
    shellUniforms.glowColor.value.set(band.color);
  }, [shellUniforms, band.color]);

  return (
    <group ref={tiltRef} rotation={[0, 0, band.tiltRad]}>
      {/* The band torus is SHARED now (symmetry round, Dec 8, 2026):
          one torus for all 24 god planets, drawn once in
          GodOrbitRings below — 24 coincident tori would z-fight. */}
      {/* The satellite, fixed at its even-spacing angle */}
      <group ref={satRef} position={[R * Math.cos(angle), 0, R * Math.sin(angle)]}>
        {/* Clickable — APOLLO ONLY (god-planet realms, Round 1): tapping
            the Apollo planet enters its realm. The other 23 planets get
            no onSelect, so they keep working exactly as today. The
            handler sits on the hull mesh, the ring-1 PlanetBody pattern
            (HomeScene.jsx): stopPropagation + pointer cursor. */}
        <mesh
          onClick={onSelect ? (e) => { e.stopPropagation(); onSelect(band.god); } : undefined}
          onPointerOver={onSelect ? (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; } : undefined}
          onPointerOut={onSelect ? () => { document.body.style.cursor = ''; } : undefined}
        >
          <sphereGeometry args={[SAT_RADIUS, 32, 24]} />
          <primitive object={hullMat} attach="material" />
        </mesh>
        {/* God-planet glow shell — the light inside (see above). */}
        <mesh scale={[PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE, PLANET_GLOW_SHELL_SCALE]}>
          <sphereGeometry args={[SAT_RADIUS, 48, 48]} />
          <shaderMaterial
            blending={THREE.AdditiveBlending}
            side={THREE.BackSide}
            transparent={true}
            depthWrite={false}
            uniforms={shellUniforms}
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
        {/* Equatorial accent ring in the god's color — same band graphic,
            tinted per god. */}
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[SAT_RADIUS + 28.38, 4.8, 8, 64]} />
          <meshBasicMaterial map={wrapTextureForHub(textures, 'god-orbit-accent-ring') || undefined} color={band.color} fog={false} />
        </mesh>
        {/* God-name marker — scale-capped and faded by camera distance
            (see the useFrame above), so it can never fill the viewport
            at close range or clip through Earth unreadably. */}
        <Billboard ref={labelRef} position={[0, SAT_RADIUS + 87, 0]}>
          <Text
            ref={textRef}
            fontSize={87}
            color={band.color}
            anchorX="center"
            anchorY="middle"
            outlineWidth={2.76}
            outlineColor="#000000"
          >
            {band.label}
          </Text>
        </Billboard>
        {/* No number under the satellite (Merlin, 2026-10-20): the
            ad numbering moved onto the billboard inventory itself —
            every god-tower panel now wears its own badge from the
            single 1–44 run (components/GodTower.jsx). */}
      </group>
    </group>
  );
}

// A creation sent to the hub (Part 14). It rides the billboarded
// assembly on its ring, so it stays on the ring at every camera
// angle — and its label is a Billboard, so the name stays upright
// and readable even while the assembly tilts (Part 13 second
// refinement: horizontal axis + readable labels). The thin green
// accent ring is the Treasure Planet glowing-ring look, at item
// scale. Position is local to the assembly (centred on ORBIT_CENTER),
// so the stored hub centre is offset back; y is 0 — the item sits
// on the flat horizontal ring plane.
function HubOrbitItem({ item, textures }) {
  const itemGroupRef = useRef();
  const itemMatRef = useRef();
  // GLOW RULE (Merlin, Dec 8): the hub-orbit item's wrap light
  // brightens with distance, up to the one unified maximum.
  useDistanceGlowMaterial(itemMatRef, itemGroupRef);
  if (!item || !item.center) return null;
  const size = item.kind === 'world' || item.kind === 'planet' ? 14 : 8;
  return (
    <group
      ref={itemGroupRef}
      position={[
        item.center.x - ORBIT_CENTER.x,
        item.center.y - ORBIT_CENTER.y,
        item.center.z - ORBIT_CENTER.z,
      ]}
    >
      <mesh>
        <sphereGeometry args={[size, 24, 18]} />
        {/* Hub graphics (Dec 8, 2026): the item wrap, map AND emissiveMap
            at the existing 0.35 — the light under the wrap so it reads
            from a distance. Colour white so the graphic reads true. */}
        {/* fog={false} (ships/planets glow round, Dec 15, 2026): hub
            items ride the far rings — the hub fog ate their hulls
            like the god planets' before Dec 9. God planets untouched. */}
        <meshStandardMaterial ref={itemMatRef} map={wrapTextureForHub(textures, 'hub-orbit-item') || undefined} emissiveMap={wrapTextureForHub(textures, 'hub-orbit-item') || undefined} color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} roughness={0.6} metalness={0.1} fog={false} />
      </mesh>
      {/* Far beacon (Dec 15), tinted the item's green ring colour
          (derived tint — items carry no colour field). */}
      <PlanetBeacon radius={size} color="#5aff8a" />
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[size + 2.5, 0.5, 8, 64]} />
        {/* Hub graphics (Dec 8, 2026): the green glow band. The graphic
            IS green — colour white so it reads true. */}
        <meshBasicMaterial map={wrapTextureForHub(textures, 'hub-orbit-item-ring') || undefined} color="#ffffff" transparent opacity={0.85} fog={false} />
      </mesh>
      <Billboard position={[0, size + 8, 0]}>
        <Text
          fontSize={6}
          color="#d9d9d9"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.2}
          outlineColor="#000000"
        >
          {item.name || item.kind}
        </Text>
      </Billboard>
    </group>
  );
}

export default function GodOrbitRings({ angleViewRef, onGodSelect }) {
  // Hub ring wraps (Dec 8, 2026): loaded once via useTexture — this
  // component sits INSIDE the Suspense boundary in HomeScene, so the
  // hook suspends safely. A missing graphic resolves to null and the
  // ring falls back to its plain colour.
  // Hub ring wraps + god-planet graphics (Dec 8, 2026): the 24 real
  // god-planet graphics load here alongside the rings, one hook call.
  const ringTextures = useHubWrapTextures(['hub-rings.zip', ...godPlanetZips()]);
  const spinRef = useRef();
  // Billboard blend shared with the satellites (drives their tilt fade).
  const blendRef = useRef(0);
  // Eased angle-view gate (0..1) — see the useFrame below.
  const gateRef = useRef(0);
  // ANGLE-VIEW GATE (Merlin, Dec 9, 2026 — axis rule): the billboard
  // tilt is gated on the angle-view state, so the rings stay flat
  // during all normal movement and only tilt while the angle-view
  // flight/view is active. The gate eases at
  // ORBIT_RING_BILLBOARD_GATE_RATE so a mid-flight cancel un-tilts
  // smoothly instead of snapping the rings flat in one frame.

  // HUB ORBIT ITEMS (Merlin, Nov 27, 2026 — Part 14): creations sent
  // to the hub with Add to Hub live in localStorage; this assembly
  // reads them so they render on their rings. Refreshes live via the
  // hub-orbit-items-changed event (same tab) and the storage event
  // (another tab) — no hub reload needed after adding.
  const [hubItems, setHubItems] = useState([]);
  useEffect(() => {
    const refresh = () => setHubItems(loadHubOrbitItems());
    refresh();
    window.addEventListener(HUB_ORBIT_ITEMS_CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(HUB_ORBIT_ITEMS_CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  // Rings are drawn as they are made (Part 13 second refinement):
  // the three Part 13 rings always, plus any further ring an item
  // has actually landed on by fill-up.
  const drawnRingRadii = useMemo(() => drawnHubOrbitRingRadii(hubItems), [hubItems]);

  useFrame(({ camera }, delta) => {
    // One unit, counter-rotating against Earth's +Y spin. Driven from the
    // shared orbitTime() clock so orbitPositionFor() always agrees.
    // PERFECT CIRCLE (Part 13): the assembly's plane faces the camera
    // once scrolled out. At the hub (blend 0) the orientation is
    // exactly rotation.y = -RING_SPIN * orbitTime() — today's horizontal
    // layout, pixel-identical. Scrolled out (blend 1) the plane's
    // normal is the view direction, so every ring — god lanes and the
    // exponential planet rings below — projects as a perfect circle,
    // with the counter-rotation carried as an in-plane spin.
    // ANGLE-VIEW GATE (Merlin, Dec 9, 2026 — axis rule): the tilt is
    // gated on the angle-view state — blend is 0 unless the angle-view
    // flight is running or the user is parked at the angle view, so
    // the plate stays flat while moving out after home and only tilts
    // when the angle-view button is pressed. The gate eases toward
    // its target so a mid-flight cancel un-tilts smoothly; at a tap
    // the camera is near home (distance blend 0) and at a return
    // landing the distance blend is back to 0, so neither tap pops.
    const group = spinRef.current;
    if (!group) return;
    const camDist = camera.position.distanceTo(_center);
    const angleState = angleViewRef && angleViewRef.current;
    const gateTarget = orbitRingBillboardGate(angleState);
    const gateStep = Math.min(1, Math.max(0, delta || 0) * ORBIT_RING_BILLBOARD_GATE_RATE);
    const gate = gateRef.current;
    gateRef.current = gate + Math.max(-gateStep, Math.min(gateStep, gateTarget - gate));
    const blend = orbitRingBillboardBlend(camDist) * gateRef.current;
    blendRef.current = blend;
    const spinAngle = -RING_SPIN * orbitTime();
    _qHome.setFromAxisAngle(_Y, spinAngle);
    if (blend <= 0) {
      group.quaternion.copy(_qHome);
      return;
    }
    _viewDir.copy(camera.position).sub(_center);
    if (_viewDir.lengthSq() < 1e-6) _viewDir.copy(_Y);
    else _viewDir.normalize();
    _qAlign.setFromUnitVectors(_Y, _viewDir);
    _qSpin.setFromAxisAngle(_Y, spinAngle);
    _qAlign.multiply(_qSpin);
    if (blend >= 1) group.quaternion.copy(_qAlign);
    else group.quaternion.copy(_qHome).slerp(_qAlign, blend);
  });

  return (
    <group
      ref={spinRef}
      position={[ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z]}
    >
      {/* Exponential planet rings (Merlin, Nov 27, 2026 — Part 13):
          concentric perfect circles centred on the hub, radii growing
          2x outward from the hub's edge (lib/hub-orbit-rings.js). They
          ride the billboarded assembly, so they read as circles at
          every camera angle. First circle is the hub itself; each ring
          holds user-created planets and house-made planets alike.
          GLOW LOOK (Part 13 second refinement — Treasure Planet
          reference: bright glowing green ring): each ring wears a
          green glow torus beside its gold core. Rings beyond the
          three drawn here appear only once fill-up creates them. */}
      {drawnRingRadii.map((R) => (
        <group key={R}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[R, 0.35, 8, 256]} />
            {/* Hub graphics (Dec 8, 2026): the gold ring band. The
                graphic IS gold — colour white so it reads true. */}
            <meshBasicMaterial map={wrapTextureForHub(ringTextures, 'exp-ring-gold') || undefined} color="#ffffff" transparent opacity={0.45} fog={false} />
          </mesh>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[R, 1.1, 8, 256]} />
            {/* Hub graphics (Dec 8, 2026): the green glow band. */}
            <meshBasicMaterial map={wrapTextureForHub(ringTextures, 'exp-ring-green') || undefined} color="#ffffff" transparent opacity={0.18} fog={false} />
          </mesh>
        </group>
      ))}
      {hubItems.map((item) => (
        <HubOrbitItem key={item.id} item={item} textures={ringTextures} />
      ))}
      {/* The god-planets' band — ONE torus for all 24 (symmetry round,
          Dec 8, 2026): every band shares ring 3 (1965.6), so 24
          coincident tori would z-fight. White tint, the god-orbit-line
          wrap — the map itself is the light. It rides the billboarded
          assembly like the exponential rings above. */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[GOD_BANDS[0].radius, 0.28, 8, 160]} />
        <meshBasicMaterial map={wrapTextureForHub(ringTextures, 'god-orbit-line') || undefined} color="#ffffff" transparent opacity={0.45} />
      </mesh>
      {GOD_BANDS.map((band, i) => (
        <HubSatellite key={band.god} band={band} index={i} blendRef={blendRef} textures={ringTextures} onSelect={band.god === 'APOLLO' ? onGodSelect : null} />
      ))}
    </group>
  );
}
