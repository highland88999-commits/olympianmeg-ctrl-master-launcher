// components/ships/ShipInteriorScene.jsx
// SHIP INTERIOR SCENE — one ship's full-scale interior
// (interiors/consoles round, Merlin Dec 8, 2026).
//
// Renders the room model in lib/ships/interiors.js: floors and
// walls wear their interior wraps (one load per ship — the scene
// loads the interior set once, each texture tiled every 4 m,
// mirrored at every edge, the Blade Runner interior tile
// pattern), props dress the rooms, and each console in the model
// mounts a real ShipConsole in its room — never floating in a
// hallway or on a bare wall.
//
// Rooms join by full-height 3 m archways (the Blade Runner
// archway pattern — no lintel); decks join by stair ramps. The
// exit portal stands in the first room: walking through it (or
// tapping it) returns the walker to the exact dock spot facing
// out, via onExit.
//
// NOT YET MOUNTED: the dock mount + walker entry (a
// HomeScene/appState touch — the hub camera IS the walker) is
// the next step after this round. This scene is built and gated
// here; mounting it with a board button the walker cannot follow
// would be a fake, so it stays unmounted until the entry lands.
// Seal rule holds by construction: the scene is one group, only
// ever mounted as a whole, and the portal is the only way in.

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useDistanceGlowGroup } from '../GlowDistanceDriver';
import { Html, useTexture } from '@react-three/drei';
import { SHIP_INTERIOR_POCKET, shipCockpitWindow } from '../../lib/ships/mount';
import OneWayMirror from './OneWayMirror';
import { shipInterior, SHIP_ARCHWAY_WIDTH_M, CONSOLE_BODY_SURFACES, shipOrbCabinet, SHIP_ORB_CABINET_WIDTH, SHIP_ORB_CABINET_HEIGHT, SHIP_ORB_CABINET_DEPTH, SHIP_ORB_CABINET_SLOT_SPACING } from '../../lib/ships/interiors';
import { shipInteriorSections, sectionForRoom, visibleSectionsForPosition } from '../../lib/ships/sections';
import { useShipWrapTextures, wrapTextureFor, tiledTexture } from './shipTextures';
import { INTERIOR_LIGHTING, interiorRoomLight } from '../../lib/ships/glow';
import { texturePath } from '../../lib/textures/catalog';
import {
  ORB_RADIUS,
  ORB_INNER_RADIUS,
  orbLabel,
  loadShipOrbs,
  saveShipOrbs,
  orbsAboard,
  placeOrbAboard,
  takeOrbBack,
  orbItemFor,
  memoryOrbFromItem,
} from '../../lib/ships/orbs';
import { getBackpackRecord, updateBackpack } from '../../lib/backpack/store';
import { addMemoryOrbItem, removeEntry } from '../../lib/backpack/backpack';
import ShipConsole from './ShipConsole';

/** The catalog ship id for an interior ship id. */
export const INTERIOR_CATALOG_IDS = Object.freeze({
  astraeus: 'astraeus',
  ixion: 'ixion-small',
  placeus: 'placeus',
});

const WALL_THICKNESS = 0.2;

/** Split a wall of `length` into solid segments around a gap
 *  centred at `at` with `gapWidth` (or the whole wall when no gap).
 *  Returns [{ centre, len }] along the wall. */
export function wallSegments(length, gapAt, gapWidth) {
  if (gapAt === null || gapAt === undefined) return [{ centre: 0, len: length }];
  const half = length / 2;
  const g0 = gapAt - gapWidth / 2;
  const g1 = gapAt + gapWidth / 2;
  const segs = [];
  if (g0 > -half) segs.push({ centre: (-half + g0) / 2, len: g0 - -half });
  if (g1 < half) segs.push({ centre: (g1 + half) / 2, len: half - g1 });
  return segs;
}

/** Split a wall into solid segments around several gaps — the
 *  same math as lib/ships/mount.js wallSegmentsMulti (the collision
 *  matches these meshes): the archway gap plus the cockpit-window
 *  gap on a cockpit mirror wall. */
export function wallSegmentsMulti(length, gaps) {
  let segs = [{ centre: 0, len: length }];
  for (const gap of [...(gaps || [])].sort((a, b) => a.at - b.at)) {
    const next = [];
    for (const seg of segs) {
      const half = seg.len / 2;
      const g0 = gap.at - gap.width / 2 - seg.centre;
      const g1 = gap.at + gap.width / 2 - seg.centre;
      if (g1 <= -half || g0 >= half) { next.push(seg); continue; }
      if (g0 > -half) next.push({ centre: seg.centre + (-half + g0) / 2, len: g0 - -half });
      if (g1 < half) next.push({ centre: seg.centre + (g1 + half) / 2, len: half - g1 });
    }
    segs = next;
  }
  return segs.filter((sg) => sg.len > 0.001);
}

/** The memory-orb cabinet — the place aboard a ship where orbs
 *  live (ship consoles/orbs round, Merlin Dec 8, 2026). A dark
 *  frame on the wall beside the room's main console, with a clear
 *  glass front and one indent per slot (6). A placed orb is a
 *  clear glass sphere (never texture) with the starburst glowing
 *  inside it — the Memory Vault plan's orb — and a label above it
 *  carrying its title + byline. No new lights: the starburst is
 *  additive and unlit, the glass catches the room light. The
 *  glass materials write no depth, so the starburst inside is
 *  never occluded by the glass in front of it. The labels render
 *  only while `labelsVisible` — drei Html does not hide with a
 *  hidden parent group, so the scene gates them on the cabinet
 *  section's visibility instead. */
function OrbCabinet({ cabinet, orbs, starburstTex, labelsVisible }) {
  const front = SHIP_ORB_CABINET_DEPTH / 2;
  const halfH = SHIP_ORB_CABINET_HEIGHT / 2;
  const slotX = (i) => (i - (cabinet.slots - 1) / 2) * SHIP_ORB_CABINET_SLOT_SPACING;
  return (
    <group position={[cabinet.x, cabinet.y, cabinet.z]} rotation={[0, cabinet.ry, 0]}>
      {/* Back panel. */}
      <mesh position={[0, halfH, -front + 0.025]}>
        <boxGeometry args={[SHIP_ORB_CABINET_WIDTH, SHIP_ORB_CABINET_HEIGHT, 0.05]} />
        <meshStandardMaterial color="#241f1a" roughness={0.8} metalness={0.3} />
      </mesh>
      {/* Top + bottom. */}
      <mesh position={[0, SHIP_ORB_CABINET_HEIGHT - 0.04, 0]}>
        <boxGeometry args={[SHIP_ORB_CABINET_WIDTH, 0.08, SHIP_ORB_CABINET_DEPTH]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[SHIP_ORB_CABINET_WIDTH, 0.08, SHIP_ORB_CABINET_DEPTH]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.4} />
      </mesh>
      {/* Sides. */}
      <mesh position={[-SHIP_ORB_CABINET_WIDTH / 2 + 0.04, halfH, 0]}>
        <boxGeometry args={[0.08, SHIP_ORB_CABINET_HEIGHT, SHIP_ORB_CABINET_DEPTH]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.4} />
      </mesh>
      <mesh position={[SHIP_ORB_CABINET_WIDTH / 2 - 0.04, halfH, 0]}>
        <boxGeometry args={[0.08, SHIP_ORB_CABINET_HEIGHT, SHIP_ORB_CABINET_DEPTH]} />
        <meshStandardMaterial color="#2a2f38" roughness={0.7} metalness={0.4} />
      </mesh>
      {/* Shelf the orbs sit on (top at 0.86 — the orb bottoms
          rest exactly on it). */}
      <mesh position={[0, 0.83, 0.02]}>
        <boxGeometry args={[SHIP_ORB_CABINET_WIDTH - 0.16, 0.06, SHIP_ORB_CABINET_DEPTH - 0.1]} />
        <meshStandardMaterial color="#241f1a" roughness={0.8} metalness={0.3} />
      </mesh>
      {/* Clear glass front. */}
      <mesh position={[0, halfH, front]}>
        <planeGeometry args={[SHIP_ORB_CABINET_WIDTH - 0.16, SHIP_ORB_CABINET_HEIGHT - 0.16]} />
        <meshStandardMaterial color="#cfe8ff" transparent opacity={0.12} roughness={0.05} metalness={0.1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Indents + placed orbs + labels. */}
      {Array.from({ length: cabinet.slots }, (_, i) => {
        const orb = orbs[i] || null;
        const label = orb ? orbLabel(orb) : null;
        return (
          <group key={i}>
            {/* The indent — a dark recess the orb sits in. */}
            <mesh position={[slotX(i), 0.86, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.02, 24]} />
              <meshStandardMaterial color="#101418" roughness={0.9} metalness={0.2} />
            </mesh>
            {orb && (
              <group position={[slotX(i), 1.0, 0.02]}>
                {/* Clear glass sphere — never texture. */}
                <mesh>
                  <sphereGeometry args={[ORB_RADIUS, 24, 24]} />
                  <meshStandardMaterial color="#cfe8ff" transparent opacity={0.25} roughness={0.05} metalness={0.1} depthWrite={false} />
                </mesh>
                {/* The starburst glowing inside — additive, unlit. */}
                {starburstTex && (
                  <mesh>
                    <sphereGeometry args={[ORB_INNER_RADIUS, 24, 24]} />
                    <meshBasicMaterial map={starburstTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
                  </mesh>
                )}
              </group>
            )}
            {orb && label && labelsVisible && (
              <Html position={[slotX(i), 1.35, 0.02]} center zIndexRange={[20, 0]}>
                <div style={{ background: 'rgba(10,10,16,0.9)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 8, padding: '4px 8px', fontSize: 11, whiteSpace: 'nowrap', textAlign: 'center' }}>
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{label.title}</div>
                  {label.byline && <div style={{ fontSize: 10, opacity: 0.8 }}>{label.byline}</div>}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

function RoomWalls({ room, wallTex, windowSpec = null }) {
  const gapsFor = (wall) => {
    const gaps = [];
    const found = (room.archways || []).find((a) => a.wall === wall);
    if (found) gaps.push({ at: found.at, width: SHIP_ARCHWAY_WIDTH_M });
    if (windowSpec && windowSpec.wall === wall) gaps.push({ at: windowSpec.at, width: windowSpec.width });
    return gaps;
  };
  // The wall material for a solid piece (sill/lintel wear the same
  // wrap or plain tint as the wall segments around them).
  // EMISSIVE LIFT (Dec 15 boost): emissiveMap is the SAME
  // memoised tiled clone as the map, at the dark wrapEmissive
  // colour, so corners never read pitch black. The distance-
  // glow driver ramps its intensity to the 0.6 near floor.
  const wallMat = (len, h) => {
    if (!wallTex) {
      return <meshStandardMaterial color="#2e2822" emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} roughness={0.8} metalness={0.3} />;
    }
    const tiled = tiledTexture(wallTex, len, h);
    return <meshStandardMaterial map={tiled} emissiveMap={tiled} emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} color="#ffffff" roughness={0.7} metalness={0.3} />;
  };
  const walls = [];
  const y = room.y0 + room.h / 2;
  // North + south walls run along x (length = room.w).
  for (const [wall, z] of [['north', -room.d / 2], ['south', room.d / 2]]) {
    for (const seg of wallSegmentsMulti(room.w, gapsFor(wall))) {
      walls.push(
        <mesh key={`${wall}-${seg.centre}`} position={[room.x + seg.centre, y, room.z + z]}>
          <boxGeometry args={[seg.len, room.h, WALL_THICKNESS]} />
          {wallMat(seg.len, room.h)}
        </mesh>,
      );
    }
  }
  // West + east walls run along z (length = room.d).
  for (const [wall, x] of [['west', -room.w / 2], ['east', room.w / 2]]) {
    for (const seg of wallSegmentsMulti(room.d, gapsFor(wall))) {
      walls.push(
        <mesh key={`${wall}-${seg.centre}`} position={[room.x + x, y, room.z + seg.centre]}>
          <boxGeometry args={[WALL_THICKNESS, room.h, seg.len]} />
          {wallMat(seg.len, room.h)}
        </mesh>,
      );
    }
  }
  // Cockpit window (cockpit-godsize round, Merlin Dec 9, 2026): the
  // sill below it + the lintel above it stay solid wall, and the
  // opening itself wears a real OneWayMirror — dark mirror from
  // outside, clear glass from inside — so the hub stays visible
  // through the cockpit glass instead of being covered by the wall
  // wrap. The glass is the same material as the canopy, never a wrap.
  if (windowSpec) {
    const win = windowSpec;
    const sillH = win.y0;
    const lintelH = room.h - win.y1;
    const winH = win.y1 - win.y0;
    const winY = room.y0 + (win.y0 + win.y1) / 2;
    const isWE = win.wall === 'west' || win.wall === 'east';
    const wx = isWE ? (win.wall === 'west' ? room.x - room.w / 2 : room.x + room.w / 2) : room.x + win.at;
    const wz = isWE ? room.z + win.at : (win.wall === 'north' ? room.z - room.d / 2 : room.z + room.d / 2);
    if (sillH > 0.001) {
      walls.push(
        <mesh key="window-sill" position={isWE ? [wx, room.y0 + sillH / 2, wz] : [wx, room.y0 + sillH / 2, wz]}>
          <boxGeometry args={isWE ? [WALL_THICKNESS, sillH, win.width] : [win.width, sillH, WALL_THICKNESS]} />
          {wallMat(win.width, sillH)}
        </mesh>,
      );
    }
    if (lintelH > 0.001) {
      walls.push(
        <mesh key="window-lintel" position={[wx, room.y0 + win.y1 + lintelH / 2, wz]}>
          <boxGeometry args={isWE ? [WALL_THICKNESS, lintelH, win.width] : [win.width, lintelH, WALL_THICKNESS]} />
          {wallMat(win.width, lintelH)}
        </mesh>,
      );
    }
    const rotY = win.wall === 'west' ? -Math.PI / 2 : win.wall === 'east' ? Math.PI / 2 : win.wall === 'north' ? Math.PI : 0;
    walls.push(
      <OneWayMirror key="window-glass" position={[wx, winY, wz]} rotation={[0, rotY, 0]}>
        <planeGeometry args={[win.width, winH]} />
      </OneWayMirror>,
    );
  }
  return <>{walls}</>;
}

function RoomMesh({ room, textures, shipId, catalogShipId, onExit, orbProps, lightRef }) {
  const floorTex = wrapTextureFor(textures, shipId, room.floor);
  const wallTex = wrapTextureFor(textures, shipId, room.wall);
  const win = shipCockpitWindow(shipId);
  const windowSpec = win && win.room === room.id ? win : null;
  // Per-room light colour (Dec 15 boost): farm grow, food warm,
  // med cool, cockpit dim blue, reactor orange, halls neutral.
  const roomLight = interiorRoomLight(room.id);
  const floorTiled = floorTex ? tiledTexture(floorTex, room.w, room.d) : null;
  return (
    <group>
      {/* Floor — the room's floor wrap, tiled every 4 m, with
          the emissive lift (same clone as map + emissiveMap). */}
      <mesh position={[room.x, room.y0 - 0.1, room.z]}>
        <boxGeometry args={[room.w, 0.2, room.d]} />
        {floorTiled ? (
          <meshStandardMaterial map={floorTiled} emissiveMap={floorTiled} emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} color="#ffffff" roughness={0.8} metalness={0.2} />
        ) : (
          <meshStandardMaterial color="#2a2f38" emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} roughness={0.8} metalness={0.3} />
        )}
      </mesh>
      {/* Ceiling — plain dark (the plan names no ceiling graphic). */}
      <mesh position={[room.x, room.y0 + room.h + 0.1, room.z]}>
        <boxGeometry args={[room.w, 0.2, room.d]} />
        <meshStandardMaterial color="#1c1a17" roughness={0.9} metalness={0.2} />
      </mesh>
      {/* Ceiling light strips (Dec 15 boost): thin emissive-
          basic bars in the room's light colour, so every room
          reads lit even where the point light falls off.
          toneMapped:false — flagged with the running lights. */}
      {[-room.d / 4, room.d / 4].map((dz) => (
        <mesh key={`strip-${dz}`} position={[room.x, room.y0 + room.h - 0.05, room.z + dz]} raycast={() => null}>
          <boxGeometry args={[room.w * 0.8, 0.06, 0.18]} />
          <meshBasicMaterial color={roomLight.color} toneMapped={false} fog={false} />
        </mesh>
      ))}
      <RoomWalls room={room} wallTex={wallTex} windowSpec={windowSpec} />
      {/* Props — simple boxes, wrapped where the plan names a surface. */}
      {room.props.map((p, i) => {
        const pTex = wrapTextureFor(textures, shipId, p.surface);
        const pTiled = pTex ? tiledTexture(pTex, Math.max(p.w, p.d), p.h) : null;
        return (
          <mesh key={`${p.kind}-${i}`} position={[room.x + p.x, room.y0 + p.h / 2, room.z + p.z]}>
            <boxGeometry args={[p.w, p.h, p.d]} />
            {pTiled ? (
              <meshStandardMaterial map={pTiled} emissiveMap={pTiled} emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} color="#ffffff" roughness={0.7} metalness={0.3} />
            ) : (
              <meshStandardMaterial color="#3a4048" emissive={INTERIOR_LIGHTING.wrapEmissive} emissiveIntensity={1} roughness={0.7} metalness={0.3} />
            )}
          </mesh>
        );
      })}
      {/* The room's console, in the room. */}
      {room.console && (
        <ShipConsole
          variant={room.console.variant}
          shipId={catalogShipId}
          shipName={shipId === 'ixion' ? 'Ixion' : shipId === 'placeus' ? 'Placeus' : 'Astraeus'}
          texture={wrapTextureFor(textures, shipId, CONSOLE_BODY_SURFACES[room.console.variant])}
          position={[room.x + room.console.x, room.y0, room.z + room.console.z]}
          rotation={[0, room.console.ry, 0]}
          onExit={onExit}
          orbAboard={orbProps ? orbProps.aboard : []}
          onPlaceOrb={orbProps ? orbProps.onPlaceOrb : null}
          onTakeOrb={orbProps ? orbProps.onTakeOrb : null}
        />
      )}
      {/* The room's light in its own colour, physical intensity
          (Dec 15 boost — was 0.6, ~nothing across a room).
          Reach = room width + 8. The scene pools these: only
          the <=6 nearest rooms burn (see useFrame). */}
      <pointLight ref={lightRef} color={roomLight.color} intensity={roomLight.intensity} distance={room.w + INTERIOR_LIGHTING.room.distanceExtra} decay={INTERIOR_LIGHTING.room.decay} position={[room.x, room.y0 + room.h - 1, room.z]} />
    </group>
  );
}

export default function ShipInteriorScene({ shipId = 'astraeus', position = [0, 0, 0], onExit = null, onReady = null }) {
  // COCKPIT FLASH (cockpit-godsize round, Merlin Dec 9, 2026): the
  // entry fade stays black until this scene has committed — report
  // ready whenever the mounted ship changes (first mount, or a
  // switch to another ship), so the controller can lift the fade
  // knowing the walls are up before it clears.
  useEffect(() => {
    if (onReady) onReady();
  }, [shipId, onReady]);
  const interior = useMemo(() => shipInterior(shipId), [shipId]);
  const groupRef = useRef(null);
  // GLOW RULE (Merlin, Dec 8): the exit-portal gold trim and any
  // interior wrap glow brighten with distance, up to the one
  // unified maximum. The interior rides the hub Canvas, so the
  // hub driver updates it; this hook registers its materials.
  useDistanceGlowGroup(groupRef, [shipId]);
  const textures = useShipWrapTextures(shipId, 'interior');
  const catalogShipId = INTERIOR_CATALOG_IDS[shipId] || shipId;

  // MEMORY ORBS ABOARD (ship consoles/orbs round, Merlin Dec 8,
  // 2026): the orbs in this ship's cabinet, device-local
  // (lib/ships/orbs.js — the housing-pod precedent, no SQL).
  const [aboardStore, setAboardStore] = useState(() => loadShipOrbs());
  const aboard = orbsAboard(aboardStore, shipId);
  const cabinet = useMemo(() => shipOrbCabinet(shipId), [shipId]);
  const cabinetSectionId = cabinet ? sectionForRoom(shipId, cabinet.roomId) : null;
  const [cabinetVisible, setCabinetVisible] = useState(true);
  const cabinetVisibleRef = useRef(true);
  // The starburst inside each orb — the Vault plan's graphic
  // (blade-runner-proj-starburst), loaded once here.
  const starburstTex = useTexture(texturePath('blade-runner-proj-starburst') || '/textures/blade-runner/proj-starburst.jpg');
  useEffect(() => {
    if (starburstTex) starburstTex.colorSpace = THREE.SRGBColorSpace;
  }, [starburstTex]);

  // Move an orb between the backpack and this ship's cabinet.
  // The console calls these (its 'orbs' view); the scene owns
  // the aboard-orbs state, so the cabinet and every console on
  // the ship agree.
  function handlePlaceOrb(uid) {
    const rec = getBackpackRecord();
    const entry = (rec.items || []).find((e) => e.uid === uid && e.kind === 'memory-orb');
    if (!entry) return { error: 'not-in-pack' };
    const orb = memoryOrbFromItem(entry);
    if (!orb) return { error: 'bad-orb' };
    const placed = placeOrbAboard(aboardStore, shipId, orb);
    if (placed.error) return placed;
    saveShipOrbs(placed.store);
    setAboardStore(placed.store);
    updateBackpack((r) => removeEntry(r, uid));
    return { ok: true };
  }

  function handleTakeOrb(orbId) {
    const taken = takeOrbBack(aboardStore, shipId, orbId);
    if (taken.error) return taken;
    saveShipOrbs(taken.store);
    setAboardStore(taken.store);
    const item = orbItemFor(taken.orb);
    if (item) updateBackpack((r) => addMemoryOrbItem(r, item));
    return { ok: true };
  }

  const orbProps = { aboard, onPlaceOrb: handlePlaceOrb, onTakeOrb: handleTakeOrb };

  if (!interior) return null;

  const firstRoom = interior.rooms[0];
  const exitX = firstRoom ? firstRoom.x - firstRoom.w / 2 + 1.5 : 0;
  const exitZ = firstRoom ? firstRoom.z : 0;
  const exitY = firstRoom ? firstRoom.y0 : 0;
  // SECTIONAL RENDERING (Venus Port round, Dec 8 ~06:02): the
  // interior is bigger than its hull, so it renders by
  // section — the walker's section + its adjacents only.
  const sections = useMemo(() => shipInteriorSections(shipId), [shipId]);
  const firstSectionId = firstRoom ? sectionForRoom(shipId, firstRoom.id) : null;
  const sectionRefs = useRef({});
  const stairRefs = useRef({});
  const roomLightRefs = useRef({});
  useFrame((state) => {
    // The hub camera IS the walker; the scene sits at the
    // pocket, so the local position is the camera minus the
    // pocket offset. Visibility flips imperatively (no React
    // re-render per step) — a hidden section's meshes AND its
    // room lights drop out of the draw and the shader count.
    const cam = state.camera.position;
    const local = {
      x: cam.x - SHIP_INTERIOR_POCKET[0],
      y: cam.y - SHIP_INTERIOR_POCKET[1],
      z: cam.z - SHIP_INTERIOR_POCKET[2],
    };
    const visible = visibleSectionsForPosition(shipId, local.x, local.y, local.z);
    // The orb labels are drei Html (DOM) — they do not hide with
    // a hidden parent group, so gate them on the cabinet
    // section's visibility (state flips only on section change).
    if (cabinetSectionId) {
      const cv = visible.includes(cabinetSectionId);
      if (cv !== cabinetVisibleRef.current) {
        cabinetVisibleRef.current = cv;
        setCabinetVisible(cv);
      }
    }
    for (const [id, g] of Object.entries(sectionRefs.current)) {
      if (g) g.visible = visible.includes(id);
    }
    // LIGHT POOL (Dec 15 boost): at most poolMax (6) room
    // lights on — the nearest rooms to the walker, among the
    // sections actually rendering. The rest visible=false, out
    // of the shader light count (stair lights stay section-
    // gated on top). Sorting <=10 rooms per frame is trivial.
    const pool = [];
    for (const section of sections) {
      if (!visible.includes(section.id)) continue;
      for (const roomId of section.rooms) {
        const room = interior.rooms.find((r) => r.id === roomId);
        const light = roomLightRefs.current[roomId];
        if (!room || !light) continue;
        const dx = room.x - local.x;
        const dy = room.y0 + room.h / 2 - local.y;
        const dz = room.z - local.z;
        pool.push({ light, distSq: dx * dx + dy * dy + dz * dz });
      }
    }
    pool.sort((a, b) => a.distSq - b.distSq);
    pool.forEach((entry, i) => { entry.light.visible = i < INTERIOR_LIGHTING.poolMax; });
    // A stair renders when either endpoint's section renders.
    for (const stair of interior.stairs || []) {
      const g = stairRefs.current[stair.id];
      if (!g) continue;
      g.visible = visible.includes(sectionForRoom(shipId, stair.from)) || visible.includes(sectionForRoom(shipId, stair.to));
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Dim warm ambient over the whole mounted scene (Venus
          Port round, Dec 8) — one light, it lifts the black
          floor everywhere without flooding any room. The
          console glass screens stay clear until pressed:
          nothing here lights a screen as if it were on. */}
      <ambientLight color={INTERIOR_LIGHTING.ambient.color} intensity={INTERIOR_LIGHTING.ambient.intensity} />
      {sections.map((section) => (
        <group
          key={section.id}
          ref={(el) => { sectionRefs.current[section.id] = el; }}
        >
          {section.rooms.map((roomId) => {
            const room = interior.rooms.find((r) => r.id === roomId);
            return room ? (
              <RoomMesh key={room.id} room={room} textures={textures} shipId={shipId} catalogShipId={catalogShipId} onExit={onExit} orbProps={orbProps} lightRef={(el) => { roomLightRefs.current[room.id] = el; }} />
            ) : null;
          })}
          {/* The memory-orb cabinet, in its room's section — it
              hides with that section, and its labels gate on the
              same visibility (see useFrame). */}
          {cabinet && section.id === cabinetSectionId && (
            <OrbCabinet cabinet={cabinet} orbs={aboard} starburstTex={starburstTex} labelsVisible={cabinetVisible} />
          )}
          {/* The exit portal lives in the first room's section
              (Venus Port round, Dec 8): it hides with that
              section — the walker walks back to it to leave.
              Console Home still exits from any section. */}
          {firstRoom && section.id === firstSectionId && (
            <group position={[exitX, exitY, exitZ]}>
              <mesh position={[-1.6, 2, 0]}>
                <boxGeometry args={[0.2, 4, 0.2]} />
                <meshStandardMaterial color="#c9a227" emissive="#c9a227" emissiveIntensity={1.2} />
              </mesh>
              <mesh position={[1.6, 2, 0]}>
                <boxGeometry args={[0.2, 4, 0.2]} />
                <meshStandardMaterial color="#c9a227" emissive="#c9a227" emissiveIntensity={1.2} />
              </mesh>
              <mesh position={[0, 4, 0]}>
                <boxGeometry args={[3.4, 0.2, 0.2]} />
                <meshStandardMaterial color="#c9a227" emissive="#c9a227" emissiveIntensity={1.2} />
              </mesh>
              {onExit && (
                <mesh position={[0, 2, 0]} onClick={(e) => { e.stopPropagation(); onExit(); }}>
                  <planeGeometry args={[3, 4]} />
                  <meshStandardMaterial color="#ffd76a" transparent opacity={0.12} side={THREE.DoubleSide} />
                </mesh>
              )}
            </group>
          )}
        </group>
      ))}
      {/* Stair ramps between decks/levels. */}
      {(interior.stairs || []).map((stair) => {
        const fromRoom = interior.rooms.find((r) => r.id === stair.from);
        const toRoom = interior.rooms.find((r) => r.id === stair.to);
        // STAIR SPAN FIX (mount round, Merlin Dec 8, 2026): the ramp
        // must span the two decks it joins — [min, max] of the two
        // rooms' floor levels. The interiors round centred it on the
        // from-room floor (yFrom + rise/2), so a down-stair rendered
        // one whole rise too high (Placeus farm->food floated at
        // 8..12 instead of 4..8) and never met the lower deck. The
        // rotation is unchanged (+x end low, -x end high); only the
        // centre height moves to the low deck + rise/2.
        const yLow = Math.min(fromRoom ? fromRoom.y0 : 0, toRoom ? toRoom.y0 : 0);
        const slopeLen = Math.sqrt(stair.len * stair.len + stair.rise * stair.rise);
        const angle = Math.atan2(stair.rise, stair.len);
        return (
          <group
            key={stair.id}
            ref={(el) => { stairRefs.current[stair.id] = el; }}
          >
            <mesh
              position={[stair.x + stair.len / 2, yLow + stair.rise / 2, stair.z]}
              rotation={[0, 0, -angle]}
            >
              <boxGeometry args={[slopeLen, 0.3, stair.w]} />
              <meshStandardMaterial color="#3a4048" roughness={0.8} metalness={0.3} />
            </mesh>
            {/* Stair light — one small warm light mid-ramp so
                the climb reads; physical intensity since the
                Dec 15 boost (6, reach 12). */}
            <pointLight color={INTERIOR_LIGHTING.stair.color} intensity={INTERIOR_LIGHTING.stair.intensity} distance={INTERIOR_LIGHTING.stair.distance} decay={INTERIOR_LIGHTING.stair.decay} position={[stair.x + stair.len / 2, yLow + stair.rise / 2 + 1.5, stair.z]} />
          </group>
        );
      })}
    </group>
  );
}
