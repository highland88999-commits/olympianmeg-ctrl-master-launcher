// app/land-of-the-dead/world3d.js — THE LAND OF THE DEAD, the 3D scene.
//
// A FLAT ENDLESS world (Dec 5, 2026 — Merlin, from the phone video:
// "Make sure the land of the dead has a floor, is walkable, is an
// infinite landscape"). The old shape was a 55 m sphere and the
// video proved it: the ground curved away underfoot, the whole view
// read as cloud/fog, the trees read as floating, and the world ended
// after one lap. Now the floor is the Nov 18 afterlife pattern —
// the shared streaming ground (components/afterlife/StreamingGround,
// lib/afterlife/streaming.js) tiling the flat plane around the
// walker, no edge, no wall, no turn-back. You walk the ashen ground
// at y = 0 on a flat first-person rig (walk 6 m/s, eye 1.7 m,
// Earth's gravity, jump 3.0 m/s), among dead trees, tilted
// gravestones, cold wisps, the 18 drift shades, and the souls
// themselves — ledger souls rendered as figures in the ghost-aura
// wrap, drifting around their anchors.
//
// Drag-look is the shared law: the drag sets a TARGET, the frame loop
// eases the camera toward it (dampLookAngle, 20/s) — and the look
// STAYS where the drag leaves it. No ease-back, no recenter:
// Merlin, Dec 6 — "Look stays where left", freeroam-style. His
// Nov 3 ease-back-to-centre flight law does NOT apply here. A drag
// turns the walker and it stays turned: movement follows
// forward(yaw), so the drag steers where you walk. Pitch clamps at
// the hub's ±(π/2 − 0.1) ≈ ±84° (clampLookPitch, lib/look-hold.js),
// so the user can look straight up at the moon/sky or straight
// down at the floor.
// Finger-follows on the flat rig: drag right → look right, so the
// yaw target DECREASES (three.js rotation.y turns left as it grows
// — the flat-rig sign, not the old sphere rig's sign). Drag up →
// look up: the pitch target rises the same way it always did.
//
// Procedural CGI only — no GLB, no video. The one piece of art is the
// page header banner (public/images/land-of-the-dead/land-of-the-dead-banner.webp).
// The floor + sky videos (public/videos/land-of-the-dead/) are live
// textures, not geometry: the floor video tiles the streaming ground,
// the sky video rides the dome, and the painted ground + static sky
// image stand in while either loads.

import { useEffect, useMemo, useRef } from 'react';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import AfterlifeWeather from '@/components/AfterlifeWeather'; // copy wears its origin realm's weather (Dec 24 2026)
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { HELL_PORTAL_NAME, HELL_PORTAL_POS, isInHellPortal } from '@/lib/anti-life/kill-field';
import * as THREE from 'three';
import {
  lookTurnForDrag,
  dampLookAngle,
} from '@/lib/planet-walker';
import { clampLookPitch } from '@/lib/look-hold';
import {
  SPAWN,
  WALK_SPEED,
  EYE_HEIGHT,
  GRAVITY,
  JUMP_SPEED,
  LOTD_MOON_DIR,
  LOTD_MOON_DISTANCE,
  LOTD_MOON_RADIUS,
  PALE_GATE_POS,
  RETURN_PORTAL_POS,
  REGIONS,
  makeWorld,
  regionAt,
  forward,
  right,
  stepPosition,
  soulPlacementFor,
  mulberry32,
  WISP_COLORS,
} from '@/lib/land-of-the-dead/world';
import { LandOfTheDeadReturn } from '@/components/world/FloorDrop';
import {
  createPortalEntryGuard,
  isInReturnPortalTrigger,
  portalEntryGuardShouldFire,
} from '@/lib/world/floor-drop';
import { useWorldPersistence } from '@/components/world/WorldPersistence';
import { useSceneContextGuard } from '@/components/SceneContextGuard';
import RealmSkyDome from '@/components/RealmSkyDome';
import StreamingGround from '@/components/afterlife/StreamingGround';
import ShadeFigure from '@/components/afterlife/ShadeFigure';
import GhostCreatureFigure from '@/components/afterlife/GhostCreatureFigure';
import { makeMoonTexture } from '@/components/HubMoon';
import { FLOOR_EMISSIVE_INTENSITY } from '@/lib/portal/realm-surfaces';
import { floorVideoUrlForRealm, useNetherVideoTexture } from '@/lib/nether-realm/video-wraps';
import { makeGhostAuraMaterial, scrollGhostAura } from '@/lib/textures/ghost-aura';

// --- palette ----------------------------------------------------------------
const GROUND_COLOR = '#23282a'; // ashen dead ground
const TREE_COLOR = '#141412'; // dead black trunks
const STONE_COLOR = '#5d6663'; // weathered grey-green stone
const GATE_COLOR = '#cfd8cc'; // pale bone pillars
const FOG_COLOR = '#0d1210';
const SKY_COLOR = '#0b0f0e';
// The three named ground discs (y = 0.05, just above the streaming
// floor): orchard darker ash, mere slate water, gate pale bone.
const ORCHARD_DISC_COLOR = '#272d28';
const MERE_DISC_COLOR = '#6a7a78';
const GATE_DISC_COLOR = '#aab4a4';

// --- flat ground dressing ----------------------------------------------------
// Everything stands on the flat ground (y = 0). Trunks sink 0.3 m and
// stones 0.12 m so they read as rooted, never floating.

// SHARED DRESSING GEOMETRY + MATERIALS (Dec 27 2026 load fix):
// every tree trunk/branch, stone and wisp used to mint its own
// geometry + material (~216 unique pairs for static dressing).
// Unit shapes scaled per instance share one of each — same
// silhouettes, same colours, a fraction of the GPU programs and
// buffers. Created lazily on first render (client only, inside
// the Canvas); never disposed, they serve every mount.
let dressingShared = null;
function sharedDressing() {
  if (!dressingShared) {
    dressingShared = {
      trunkGeo: new THREE.CylinderGeometry(0.09, 0.24, 1, 6),
      branchGeo: new THREE.CylinderGeometry(0.02, 0.06, 1, 5),
      stoneGeo: new THREE.BoxGeometry(0.62, 1, 0.16),
      wispGeo: new THREE.SphereGeometry(1, 10, 10),
      treeMat: new THREE.MeshStandardMaterial({ color: TREE_COLOR, roughness: 1 }),
      stoneMat: new THREE.MeshStandardMaterial({ color: STONE_COLOR, roughness: 0.95 }),
      wispMats: Object.fromEntries(Object.entries(WISP_COLORS).map(([hue, c]) => [
        hue, new THREE.MeshBasicMaterial({ color: c.light, transparent: true, opacity: 0.85 }),
      ])),
    };
  }
  return dressingShared;
}

function DeadTree({ tree }) {
  const shared = sharedDressing();
  const branches = useMemo(() => {
    const out = [];
    for (let i = 0; i < tree.branches; i += 1) {
      const a = (i / Math.max(tree.branches, 1)) * Math.PI * 2 + tree.rot;
      out.push({ angle: a, tilt: 0.7 + ((tree.id + i) % 3) * 0.25, len: tree.h * (0.42 + ((tree.id + i) % 3) * 0.06) });
    }
    return out;
  }, [tree.branches, tree.rot, tree.id, tree.h]);
  return (
    <group position={[tree.x, 0, tree.z]}>
      <group rotation={[0, tree.rot, tree.lean]}>
        {/* Trunk, sunk a little so it reads as rooted, not floating. */}
        <mesh position={[0, tree.h / 2 - 0.3, 0]} geometry={shared.trunkGeo}
          material={shared.treeMat} scale={[tree.size, tree.h, tree.size]} />
        {branches.map((b, i) => (
          <mesh key={i} position={[Math.cos(b.angle) * 0.3, tree.h * 0.72, Math.sin(b.angle) * 0.3]}
            rotation={[Math.sin(b.angle) * b.tilt, 0, Math.cos(b.angle) * b.tilt]}
            geometry={shared.branchGeo} material={shared.treeMat} scale={[1, b.len, 1]} />
        ))}
      </group>
    </group>
  );
}

function Gravestone({ stone }) {
  const shared = sharedDressing();
  return (
    <group position={[stone.x, 0, stone.z]}>
      <group rotation={[stone.tilt, stone.rot, stone.tilt * 0.5]}>
        <mesh position={[0, stone.h / 2 - 0.12, 0]} geometry={shared.stoneGeo}
          material={shared.stoneMat} scale={[stone.size, stone.h, stone.size]} />
      </group>
    </group>
  );
}

function Wisp({ wisp, index, register }) {
  const shared = sharedDressing();
  const r = 0.16 * wisp.size + 0.08;
  return (
    <group position={[wisp.x, 0, wisp.z]}>
      {/* MeshBasicMaterial is unlit — the wisp glows on its own in
          the fog, so no per-wisp point light: 24 real lights would
          sink a phone (Duat's whole budget is 12). */}
      <mesh ref={(el) => register(index, el)} position={[0, wisp.lift, 0]}
        geometry={shared.wispGeo} material={shared.wispMats[wisp.hue]} scale={[r, r, r]} />
    </group>
  );
}


function Wisps({ wisps }) {
  const refs = useRef([]);
  const clock = useRef(0);
  const register = (i, el) => { refs.current[i] = el; };
  useFrame((state, dt) => {
    clock.current += Math.min(dt, 0.05);
    const t = clock.current;
    for (let i = 0; i < wisps.length; i += 1) {
      const m = refs.current[i];
      if (!m) continue;
      // Bob gently above the ground, never leaving it.
      m.position.y = wisps[i].lift + Math.sin(t * 0.5 + wisps[i].phase) * 0.3;
    }
  });
  return (
    <group>
      {wisps.map((w, i) => <Wisp key={w.id} wisp={w} index={i} register={register} />)}
    </group>
  );
}

// The three named ground discs: flat tints on the streaming floor
// so the Bone Orchard, the Grey Mere and the Pale Gate read as
// places underfoot, not just names in the placebar.
function RegionDiscs() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[REGIONS[1].x, 0.05, REGIONS[1].z]}>
        <circleGeometry args={[REGIONS[1].r, 40]} />
        <meshStandardMaterial color={ORCHARD_DISC_COLOR} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[REGIONS[2].x, 0.06, REGIONS[2].z]}>
        <circleGeometry args={[REGIONS[2].r, 40]} />
        <meshStandardMaterial color={MERE_DISC_COLOR} roughness={0.35} metalness={0.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[REGIONS[3].x, 0.05, REGIONS[3].z]}>
        <circleGeometry args={[REGIONS[3].r, 40]} />
        <meshStandardMaterial color={GATE_DISC_COLOR} roughness={1} />
      </mesh>
    </group>
  );
}

// The Pale Gate is this realm's doorway gate (Gates): two pale
// pillars, 7 m tall, 4 m apart, with a lintel across the top — a
// STATIC vertical stone doorway on the far side of the home region,
// where the dead pass onward. No bar, no label, no turning part: it
// cannot take the transit treatment, and the gates suite pins it as
// a documented exception under the standard reason.
function Gates() {
  return (
    <group position={[PALE_GATE_POS.x, 0, PALE_GATE_POS.z]}>
      {/* Two pale pillars, 7 m tall, 4 m apart, with a lintel across the top. */}
      <mesh position={[-2, 3.5, 0]}>
        <boxGeometry args={[0.9, 7, 0.9]} />
        <meshStandardMaterial color={GATE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[2, 3.5, 0]}>
        <boxGeometry args={[0.9, 7, 0.9]} />
        <meshStandardMaterial color={GATE_COLOR} roughness={0.9} />
      </mesh>
      <mesh position={[0, 7.2, 0]}>
        <boxGeometry args={[5.6, 0.8, 1]} />
        <meshStandardMaterial color={GATE_COLOR} roughness={0.9} />
      </mesh>
    </group>
  );
}

// VIDEO WRAP (Merlin, Nov 16 ~04:19): the cracked ashen-earth floor
// video when it is live; the painted ashen ground until then. Same
// texture call as the nether Ground() (Hell's pattern: map +
// emissiveMap at FLOOR_EMISSIVE_INTENSITY, white colour while the
// video is live so it is not multiplied dark), now on the shared
// streaming ground: the video tiles 6× across the old 800 m disc
// so the cloud reads as ground detail instead of one soft wash.
// A missing or blocked video can never blank the ground.
function Ground({ playerRef }) {
  const videoTex = useNetherVideoTexture(floorVideoUrlForRealm('land-of-the-dead'));
  useEffect(() => {
    if (!videoTex) return undefined;
    videoTex.repeat.set(6, 6);
    return undefined;
  }, [videoTex]);
  const materialProps = videoTex
    ? { map: videoTex, emissiveMap: videoTex, emissive: '#ffffff', emissiveIntensity: FLOOR_EMISSIVE_INTENSITY, color: '#ffffff', roughness: 1, metalness: 0 }
    : { color: GROUND_COLOR, roughness: 1, metalness: 0 };
  return (
    <StreamingGround materialProps={materialProps} followRef={playerRef} />
  );
}

// DRIFT SHADES (the afterlife drift figures): the 18 shade cells,
// one shared ShadeFigure per cell, grouped by disc — three textual
// usages (one per disc, in areas order), so the humanoid-operators
// suite keeps matching the renderer's colours disc by disc. The
// colour strings are LITERAL in the JSX: the suite matches them by
// regex, so color={...} would not count. Bob is a shared sine per
// cell, so the shades drift without ever leaving the ground.
function DriftShades({ shades }) {
  const refs = useRef([]);
  const register = (i, el) => { refs.current[i] = el; };
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < shades.length; i += 1) {
      const m = refs.current[i];
      if (!m) continue;
      m.position.y = 1.3 + Math.sin(t * 0.5 + i * 1.7) * 0.3;
    }
  });
  const orchard = shades.filter((s) => s.area === 'bone-orchard');
  const mere = shades.filter((s) => s.area === 'grey-mere');
  const gate = shades.filter((s) => s.area === 'pale-gate');
  return (
    <group>
      {/* Bone Orchard shades — pale. */}
      {orchard.map((s, i) => (
        <ShadeFigure key={s.id} ref={(m) => register(i, m)} position={[s.x, 1.3, s.z]} color="#e8e8ee" opacity={0.45} seed={i} />
      ))}
      {/* Grey Mere shades — pale green. */}
      {mere.map((s, i) => (
        <ShadeFigure key={s.id} ref={(m) => register(8 + i, m)} position={[s.x, 1.3, s.z]} color="#bfe8d8" opacity={0.5} seed={i} />
      ))}
      {/* Pale Gate shades — dark. */}
      {gate.map((s, i) => (
        <ShadeFigure key={s.id} ref={(m) => register(14 + i, m)} position={[s.x, 1.3, s.z]} color="#2a2a33" opacity={0.7} seed={i} />
      ))}
    </group>
  );
}

// SOUL FIGURES (Dec 5, 2026 — the ledger souls, rendered): each soul
// the server ledger holds stands in the world as a figure wearing
// the ghost-aura wrap ("Dust-pale wisp", lib/textures/ghost-aura.js)
// — a shroud with a head, not a bare shape — drifting around the
// deterministic anchor soulPlacementFor gives it. One shared
// material for all figures; the wrap scrolls upward like breath.
// Capped at 40 figures so a long ledger never sinks a phone; the
// page's DOM panel names the whole field.
const SOUL_FIGURE_CAP = 40;

function SoulFigures({ souls }) {
  const auraMat = useMemo(() => makeGhostAuraMaterial(THREE, 7), []);
  const figures = useMemo(
    () => (Array.isArray(souls) ? souls.slice(0, SOUL_FIGURE_CAP) : []).map((soul, i) => ({
      soul, place: soulPlacementFor(soul, i),
    })),
    [souls],
  );
  const refs = useRef([]);
  useFrame((state, dt) => {
    scrollGhostAura(auraMat.map, dt);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < figures.length; i += 1) {
      const g = refs.current[i];
      if (!g) continue;
      const p = figures[i].place;
      const w = (t * Math.PI * 2) / p.driftSeconds + p.driftDelaySeconds;
      g.position.set(
        p.x + Math.sin(w) * p.wanderM,
        Math.sin(w * 0.5) * 0.25,
        p.z + Math.cos(w * 0.7) * p.wanderM,
      );
    }
  });
  return (
    <group>
      {figures.map((f, i) => (
        <group
          key={f.soul.id}
          ref={(g) => { refs.current[i] = g; }}
          position={[f.place.x, 0, f.place.z]}
          scale={[f.place.scale, f.place.scale, f.place.scale]}
        >
          {/* ONE shared aura material for every figure (Dec 27
            load fix): each figure used to mint its own material
            + 128x256 texture — 40 of each — and only this shared
            one's map was scrolled. */}
        <GhostCreatureFigure soul={f.soul} seed={i} material={auraMat} />
        </group>
      ))}
    </group>
  );
}

function Stars() {
  const positions = useMemo(() => {
    const rand = mulberry32(20261116);
    const out = new Float32Array(360 * 3);
    for (let i = 0; i < 360; i += 1) {
      // Uniform over the sky sphere, radius 420 — far beyond the fog.
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      out[i * 3] = Math.cos(a) * s * 420;
      out[i * 3 + 1] = u * 420;
      out[i * 3 + 2] = Math.sin(a) * s * 420;
    }
    return out;
  }, []);
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={1.4} sizeAttenuation={false} color="#cfe8d8" transparent opacity={0.75} />
    </points>
  );
}

// The pale moon follows the walker (its group rides at the walker's
// position + the moon's direction × distance), so the moon stays
// 26° up ahead no matter how far the walker roams — the same
// follow-the-walker law the sky dome and the rig lights use.
function MoonFollower({ playerRef, moonMaps }) {
  const groupRef = useRef();
  useFrame(() => {
    const g = groupRef.current;
    const p = playerRef && playerRef.current;
    if (!g || !p) return;
    g.position.set(
      p.x + LOTD_MOON_DIR.x * LOTD_MOON_DISTANCE,
      LOTD_MOON_DIR.y * LOTD_MOON_DISTANCE,
      p.z + LOTD_MOON_DIR.z * LOTD_MOON_DISTANCE,
    );
  });
  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[LOTD_MOON_RADIUS, 24, 24]} />
        <meshBasicMaterial map={moonMaps.map} fog={false} />
      </mesh>
    </group>
  );
}

// --- the walker rig (flat first-person, the aaru shape) ---------------------

function LandOfTheDeadRig({ moveRef, jumpRef, hudRef, onRegion, playerRef, poseRef }) {
  const { camera, gl } = useThree();
  // Arrive facing north (-Z, toward the pale moon's azimuth) and
  // slightly up (pitch 0.05) — the moon hangs 26° up ahead on
  // arrival, and the flat ground fills the lower frame.
  const yaw = useRef(0);
  const pitch = useRef(0.05);
  const yawTarget = useRef(0);
  const pitchTarget = useRef(0.05);
  const player = useRef({ x: SPAWN.x, z: SPAWN.z, y: 0, vy: 0, grounded: true });
  const keys = useRef(new Set());
  const dragging = useRef(null);
  const jumpQueued = useRef(false);
  const regionRef = useRef('');

  // Spawn persistence + return-to-base: resume where you left in
  // the fields; BASE is the Arrival Field spawn.
  useWorldPersistence({
    key: 'land-of-the-dead', route: '/land-of-the-dead', label: 'The Arrival Field',
    base: { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: 0, pitch: 0.05 },
    getPose: () => ({
      x: player.current.x, y: player.current.y, z: player.current.z,
      yaw: yawTarget.current, pitch: pitchTarget.current,
    }),
    setPose: (pose, meta) => {
      // ENTRY NEVER KICKS HOME (Dec 28, 2026 footage): leaving
      // through the return (or Hell) portal saves the pose ON that
      // portal, so restoring it verbatim drops the walker inside
      // its trigger. A restore landing inside either portal
      // trigger starts at the Arrival Field spawn instead — the
      // fields load in place, every time. (The portals' own
      // arm-on-exit guards are the second lock; BASE return,
      // source 'base', is untouched.)
      const restoreOnPortal = meta && meta.source === 'restore'
        && (isInReturnPortalTrigger(pose.x, pose.z, RETURN_PORTAL_POS)
          || isInHellPortal(pose.x, pose.z));
      const at = restoreOnPortal
        ? { x: SPAWN.x, y: 0, z: SPAWN.z, yaw: 0, pitch: 0.05 }
        : pose;
      player.current.x = at.x;
      player.current.z = at.z;
      player.current.y = Math.max(0, at.y || 0);
      player.current.vy = 0;
      player.current.grounded = player.current.y <= 0.01;
      yaw.current = at.yaw; yawTarget.current = at.yaw;
      pitch.current = at.pitch; pitchTarget.current = at.pitch;
      if (playerRef) playerRef.current = { x: at.x, z: at.z };
    },
  });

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
      e.preventDefault();
      dragging.current = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      const d = dragging.current;
      if (!d) return;
      const w = el.clientWidth || window.innerWidth || 1;
      // Flat rig: drag right looks right, so the yaw target
      // DECREASES (three.js rotation.y grows leftward).
      yawTarget.current -= lookTurnForDrag(e.clientX - d.x, w);
      // The look stays where the drag leaves it — no recenter —
      // and the pitch runs to the hub's ±84° (clampLookPitch).
      pitchTarget.current = clampLookPitch(pitchTarget.current - lookTurnForDrag(e.clientY - d.y, w));
      dragging.current = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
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
    if (jumpRef && jumpRef.current) {
      jumpQueued.current = true;
      jumpRef.current = false;
    }
    const dtC = Math.min(delta, 0.05);
    // No auto-center: the look stays where the drag left it
    // (Merlin, Dec 6 — "Look stays where left").
    yaw.current = dampLookAngle(yaw.current, yawTarget.current, dtC);
    pitch.current = dampLookAngle(pitch.current, pitchTarget.current, dtC);
    // Walk on the flat ground: no rim, no clamp — stepPosition
    // lands where it lands, however far the walker roams.
    const fw = forward(yaw.current);
    const rt = right(yaw.current);
    const dx = (fw.x * fwd + rt.x * strafe) * WALK_SPEED * dtC;
    const dz = (fw.z * fwd + rt.z * strafe) * WALK_SPEED * dtC;
    const next = stepPosition(player.current.x, player.current.z, dx, dz);
    player.current.x = next.x;
    player.current.z = next.z;
    // Jump + gravity on the flat floor: the floor is y = 0, the
    // walker lands back on it.
    if (jumpQueued.current && player.current.grounded) {
      player.current.vy = JUMP_SPEED;
      player.current.grounded = false;
    }
    jumpQueued.current = false;
    if (!player.current.grounded) {
      player.current.vy -= GRAVITY * dtC;
      player.current.y += player.current.vy * dtC;
      if (player.current.y <= 0) {
        player.current.y = 0;
        player.current.vy = 0;
        player.current.grounded = true;
      }
    }
    const { x, z, y } = player.current;
    camera.position.set(x, EYE_HEIGHT + y, z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;
    camera.rotation.z = 0;
    if (playerRef) {
      playerRef.current = { x, z };
    }
    // The hunt aims from here: pose for the page's FIRE orb.
    if (poseRef) {
      poseRef.current = { x, z, yaw: yaw.current };
    }
    if (hudRef) {
      hudRef.current = { height: y, grounded: player.current.grounded };
    }
    if (onRegion) {
      const name = regionAt(x, z);
      if (name !== regionRef.current) {
        regionRef.current = name;
        onRegion(name);
      }
    }
  });

  return null;
}

// --- scene composition -------------------------------------------------------

// FLOOR-DROP RETURN (WS-C, Nov 16): the portal in the floor, 10 m
// north of spawn along the ground — ahead on arrival, toward the
// moon — so the user can find it. Walking onto it carries the user
// back to the realm they dropped from.
function ReturnPortal({ onReturn, playerRef }) {
  // Flat ground: no surface quaternion — an explicit identity, so
  // the portal stands upright on the floor (never an undefined prop).
  const identityQ = useMemo(() => new THREE.Quaternion(), []);
  return (
    <LandOfTheDeadReturn
      anchor={{ x: RETURN_PORTAL_POS.x, y: 0, z: RETURN_PORTAL_POS.z }}
      quaternion={identityQ}
      playerRef={playerRef}
      onReturn={onReturn}
    />
  );
}

// THE HELL PORTAL (Merlin, Dec 26 2026): Anti-Life victims spawn
// in this copy under Hell; this arch, east of the Arrival Field,
// is the portal back to Hell — clearly labelled, walk through it.
// The floor-drop return portal (0,-10) is untouched; Hell's own
// pit portal to the skyscraper is untouched.
function HellPortal({ playerRef, onHellPortal }) {
  // Same arm-on-exit law as the return portal (Dec 28, 2026):
  // restoring a saved pose inside this trigger must not kick the
  // walker to Hell on entry — only a genuine walk-in fires.
  const entryGuardRef = useRef(createPortalEntryGuard());
  const wrapTex = useMemo(() => {
    try {
      const t = new THREE.TextureLoader().load('/textures/worlds-creatures-dark/anti-life-hero.jpg');
      t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    } catch { return null; }
  }, []);
  useFrame((state) => {
    const p = playerRef && playerRef.current;
    if (!p) return;
    const inside = isInHellPortal(p.x, p.z);
    if (portalEntryGuardShouldFire(
        entryGuardRef.current, inside, state.clock.elapsedTime * 1000)
        && onHellPortal) {
      onHellPortal();
    }
  });
  return (
    <group position={[HELL_PORTAL_POS.x, 0, HELL_PORTAL_POS.z]} name="hell-portal">
      {/* ember disc on the ash */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[2.6, 36]} />
        <meshStandardMaterial color="#3a0d08" emissive="#ff3b1f" emissiveIntensity={0.55} roughness={1} />
      </mesh>
      {/* two black pillars + lintel, anti-life wrap mirrored emissive */}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 3.4, 0]}>
          <boxGeometry args={[0.9, 6.8, 0.9]} />
          <meshStandardMaterial color="#17100e" roughness={0.9}
            map={wrapTex || undefined} emissiveMap={wrapTex || undefined}
            emissive="#7a1a08" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 7.1, 0]}>
        <boxGeometry args={[5.8, 0.9, 1]} />
        <meshStandardMaterial color="#17100e" roughness={0.9}
          map={wrapTex || undefined} emissiveMap={wrapTex || undefined}
          emissive="#7a1a08" emissiveIntensity={0.5} />
      </mesh>
      {/* the burning doorway itself */}
      <mesh position={[0, 3.3, 0]}>
        <planeGeometry args={[3.6, 6.6]} />
        <meshBasicMaterial color="#ff5a2a" transparent opacity={0.34}
          side={THREE.DoubleSide} depthWrite={false}
          map={wrapTex || undefined} />
      </mesh>
      <Html center position={[0, 8.3, 0]} zIndexRange={[20, 0]}
        style={{ pointerEvents: 'none' }}>
        <div style={{
          background: 'rgba(20,4,2,0.82)', border: '1px solid #ff5a2a',
          borderRadius: 999, padding: '5px 14px', color: '#ffd9c9',
          fontSize: 13, fontWeight: 900, letterSpacing: 3, whiteSpace: 'nowrap',
        }}>
          {HELL_PORTAL_NAME} — PORTAL BACK TO HELL
        </div>
      </Html>
    </group>
  );
}

export default function LandOfTheDeadScene({ moveRef, jumpRef, hudRef, onRegion, onReturn, onHellPortal, souls = [], poseRef, copyKey = 'the-fields' }) {
  const world = useMemo(() => makeWorld(20261116), []);
  // MOON WRAP (Merlin's photo, Nov 17): the equirectangular lunar
  // surface on the moon sphere — shared with the hub moon, procedural
  // fallback, so a failed photo load never leaves a blank moon.
  const moonMaps = useMemo(makeMoonTexture, []);
  // The followers' shared position: the scene's walker, in flat (x, z).
  const playerRef = useRef({ x: SPAWN.x, z: SPAWN.z });
  const sceneGuard = useSceneContextGuard({ label: 'LAND OF THE DEAD' });
  return (
    <Canvas
      onCreated={sceneGuard.onCreated}
      // LOAD FIX (Merlin, Dec 27 2026 — crashing / failing to load
      // him in): this was the heaviest canvas shape on the
      // platform — antialias + dpr 2 over two live video textures
      // (sky dome + floor), ~800 draw calls of mostly transparent
      // figures, and a 320-figure animated SVG field under the
      // stage. Hell's canvas shape (antialias off) + dpr capped
      // at 1.5 keeps the same world at a fraction of the fill
      // cost; the population itself is untouched.
      dpr={[1, 1.5]}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      camera={{ position: [SPAWN.x, EYE_HEIGHT, SPAWN.z], fov: 60, near: 0.1, far: 1000 }}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={[SKY_COLOR]} />
      <fog attach="fog" args={[FOG_COLOR, 12, 200]} />
      <ambientLight intensity={0.32} color="#b8c8bc" />
      {/* Pale moonlight from the moon's direction — the only strong light. */}
      <directionalLight position={[LOTD_MOON_DIR.x * LOTD_MOON_DISTANCE, LOTD_MOON_DIR.y * LOTD_MOON_DISTANCE, LOTD_MOON_DIR.z * LOTD_MOON_DISTANCE]} intensity={0.55} color="#d8e8d8" />
      {/* The pale moon, hanging 26° up ahead on arrival — now
          wearing Merlin's moon photo on the same sphere — and
          following the walker, so it never gets left behind. */}
      <MoonFollower playerRef={playerRef} moonMaps={moonMaps} />
      {/* VIDEO WRAP (Merlin, Nov 16 ~04:19): the blood-red-moon storm
          sky video on the shared dome; the static sky image
          (public/art/realms/land-of-the-dead-sky.jpg) is the fallback
          while it loads. The pale moon mesh stays as the light anchor
          — its red video moon is part of the dome, so the sky carries
          two moons until Merlin says otherwise. The photo wrap above
          does NOT fix that: the mesh moon is now photographic, the
          dome still carries its own red one. The dome follows the
          walker, so the sky stays overhead anywhere. */}
      <RealmSkyDome realmKey="land-of-the-dead" followRef={playerRef} />
      <Stars />
      {/* HEAVEN & HELL WEATHER (Merlin, Dec 24 2026): this copy of
          the fields wears the weather of the realm it dropped
          from — Helheim snow, Hell embers, Heaven lightfall. */}
      <AfterlifeWeather realm={copyKey} followRef={playerRef} />
      <Ground playerRef={playerRef} />
      <RegionDiscs />
      {world.deadTrees.map((t) => <DeadTree key={t.id} tree={t} />)}
      {world.gravestones.map((s) => <Gravestone key={s.id} stone={s} />)}
      <Wisps wisps={world.wisps} />
      <DriftShades shades={world.shades} />
      <SoulFigures souls={souls} />
      <Gates />
      {/* FLOOR-DROP RETURN (WS-C, Nov 16): the portal in the floor that
          carries the user back to the realm they dropped from. */}
      <ReturnPortal onReturn={onReturn} playerRef={playerRef} />
      {/* HELL PORTAL (Dec 26): back to Hell, east of spawn. */}
      <HellPortal playerRef={playerRef} onHellPortal={onHellPortal} />
      <LandOfTheDeadRig moveRef={moveRef} jumpRef={jumpRef} hudRef={hudRef} onRegion={onRegion} playerRef={playerRef} poseRef={poseRef} />
          <CharacterDroneSwarm anchorRef={playerRef} />
    </Canvas>
  );
}
