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

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SHIP_INTERIOR_POCKET } from '../../lib/ships/mount';
import { shipInterior, SHIP_ARCHWAY_WIDTH_M, CONSOLE_BODY_SURFACES } from '../../lib/ships/interiors';
import { shipInteriorSections, sectionForRoom, visibleSectionsForPosition } from '../../lib/ships/sections';
import { useShipWrapTextures, wrapTextureFor, tiledTexture } from './shipTextures';
import { INTERIOR_LIGHTING } from '../../lib/ships/glow';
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

function RoomWalls({ room, wallTex }) {
  const gapFor = (wall) => {
    const found = (room.archways || []).find((a) => a.wall === wall);
    return found ? found.at : null;
  };
  const walls = [];
  const y = room.y0 + room.h / 2;
  // North + south walls run along x (length = room.w).
  for (const [wall, z] of [['north', -room.d / 2], ['south', room.d / 2]]) {
    for (const seg of wallSegments(room.w, gapFor(wall), SHIP_ARCHWAY_WIDTH_M)) {
      walls.push(
        <mesh key={`${wall}-${seg.centre}`} position={[room.x + seg.centre, y, room.z + z]}>
          <boxGeometry args={[seg.len, room.h, WALL_THICKNESS]} />
          {wallTex ? (
            <meshStandardMaterial map={tiledTexture(wallTex, seg.len, room.h)} color="#ffffff" roughness={0.7} metalness={0.4} />
          ) : (
            <meshStandardMaterial color="#2e2822" roughness={0.8} metalness={0.3} />
          )}
        </mesh>,
      );
    }
  }
  // West + east walls run along z (length = room.d).
  for (const [wall, x] of [['west', -room.w / 2], ['east', room.w / 2]]) {
    for (const seg of wallSegments(room.d, gapFor(wall), SHIP_ARCHWAY_WIDTH_M)) {
      walls.push(
        <mesh key={`${wall}-${seg.centre}`} position={[room.x + x, y, room.z + seg.centre]}>
          <boxGeometry args={[WALL_THICKNESS, room.h, seg.len]} />
          {wallTex ? (
            <meshStandardMaterial map={tiledTexture(wallTex, seg.len, room.h)} color="#ffffff" roughness={0.7} metalness={0.4} />
          ) : (
            <meshStandardMaterial color="#2e2822" roughness={0.8} metalness={0.3} />
          )}
        </mesh>,
      );
    }
  }
  return <>{walls}</>;
}

function RoomMesh({ room, textures, shipId, catalogShipId, onExit }) {
  const floorTex = wrapTextureFor(textures, shipId, room.floor);
  const wallTex = wrapTextureFor(textures, shipId, room.wall);
  return (
    <group>
      {/* Floor — the room's floor wrap, tiled every 4 m. */}
      <mesh position={[room.x, room.y0 - 0.1, room.z]}>
        <boxGeometry args={[room.w, 0.2, room.d]} />
        {floorTex ? (
          <meshStandardMaterial map={tiledTexture(floorTex, room.w, room.d)} color="#ffffff" roughness={0.8} metalness={0.2} />
        ) : (
          <meshStandardMaterial color="#2a2f38" roughness={0.8} metalness={0.3} />
        )}
      </mesh>
      {/* Ceiling — plain dark (the plan names no ceiling graphic). */}
      <mesh position={[room.x, room.y0 + room.h + 0.1, room.z]}>
        <boxGeometry args={[room.w, 0.2, room.d]} />
        <meshStandardMaterial color="#1c1a17" roughness={0.9} metalness={0.2} />
      </mesh>
      <RoomWalls room={room} wallTex={wallTex} />
      {/* Props — simple boxes, wrapped where the plan names a surface. */}
      {room.props.map((p, i) => {
        const pTex = wrapTextureFor(textures, shipId, p.surface);
        return (
          <mesh key={`${p.kind}-${i}`} position={[room.x + p.x, room.y0 + p.h / 2, room.z + p.z]}>
            <boxGeometry args={[p.w, p.h, p.d]} />
            {pTex ? (
              <meshStandardMaterial map={tiledTexture(pTex, Math.max(p.w, p.d), p.h)} color="#ffffff" roughness={0.7} metalness={0.3} />
            ) : (
              <meshStandardMaterial color="#3a4048" roughness={0.7} metalness={0.4} />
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
        />
      )}
      {/* Warm light — the console's glow and the room's lamps.
          One per room, reach = room width + 8 (room-sized —
          it never lights the next room). Raised 0.4 -> 0.6
          this round so big-room corners read. */}
      <pointLight color={INTERIOR_LIGHTING.room.color} intensity={INTERIOR_LIGHTING.room.intensity} distance={room.w + INTERIOR_LIGHTING.room.distanceExtra} position={[room.x, room.y0 + room.h - 1, room.z]} />
    </group>
  );
}

export default function ShipInteriorScene({ shipId = 'astraeus', position = [0, 0, 0], onExit = null }) {
  const interior = useMemo(() => shipInterior(shipId), [shipId]);
  const textures = useShipWrapTextures(shipId, 'interior');
  const catalogShipId = INTERIOR_CATALOG_IDS[shipId] || shipId;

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
    for (const [id, g] of Object.entries(sectionRefs.current)) {
      if (g) g.visible = visible.includes(id);
    }
    // A stair renders when either endpoint's section renders.
    for (const stair of interior.stairs || []) {
      const g = stairRefs.current[stair.id];
      if (!g) continue;
      g.visible = visible.includes(sectionForRoom(shipId, stair.from)) || visible.includes(sectionForRoom(shipId, stair.to));
    }
  });

  return (
    <group position={position}>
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
              <RoomMesh key={room.id} room={room} textures={textures} shipId={shipId} catalogShipId={catalogShipId} onExit={onExit} />
            ) : null;
          })}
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
            {/* Stair light (Venus Port round, Dec 8) — the ramps
                had no light of their own. One small warm
                light mid-ramp, reach 10, so the climb reads. */}
            <pointLight color={INTERIOR_LIGHTING.stair.color} intensity={INTERIOR_LIGHTING.stair.intensity} distance={INTERIOR_LIGHTING.stair.distance} position={[stair.x + stair.len / 2, yLow + stair.rise / 2 + 1.5, stair.z]} />
          </group>
        );
      })}
    </group>
  );
}
