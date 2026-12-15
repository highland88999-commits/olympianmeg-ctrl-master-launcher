// components/ships/ShipInteriors.jsx
// SHIP INTERIORS MANAGER — airlock portals on the docked ships +
// the platform-spawned ship (platform airlock, Dec 9, 2026) +
// the mounted interior scene (ship interior mount, Merlin Dec 8,
// 2026).
//
// One interior at a time (Blade Runner pattern): approach within
// 30 m preloads, exit caches 30 s, entering a different ship
// unloads the prior interior first. The interior scene sits in a
// far pocket (SHIP_INTERIOR_POCKET, y = -3000) so it is invisible
// from the hub; the seal holds because the pocket is far away and
// the interior is a closed box. The portal is the only way in; the
// exit portal (tap the pane, or walk back through the frame, or
// Home on any console) returns the walker to the exact dock spot
// facing out.
//
// The walker movement + entry/exit detection live in
// SequenceController (components/HomeScene.jsx) — the hub camera IS
// the walker, and only the controller owns it. This component only
// renders: the portal frames on the docked ships and the mounted
// interior scene at the pocket. It never moves the walker itself.
//
// CLICK-TO-ENTER (Venus Port round, Dec 8 ~05:58): tapping a
// ship's airlock frame boards it too (onBoardShip, HomeScene —
// the walker spawns in the COCKPIT). The portal (walk through the
// frame) still works as built, landing on the decks at the airlock.
//
// MUTUAL EXCLUSION, CORRECTED (Venus Port round, Dec 8 ~06:02):
// while the walker is inside a ship, that ship's airlock frame
// hides with its exterior (visible={false} — cached, not
// destroyed), so the exterior graphics do not render from inside.
// The hub space itself still renders (the walker can see out
// through the cockpit one-way mirror).
//
// Rendered by ShipsDock (next to the ships), under the same
// appState gate. The dock layout entries arrive as props, so the
// frames sit exactly on the rendered ships.

'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SHIP_INTERIOR_POCKET, airlockPortalForEntry } from '../../lib/ships/mount';
import { AIRLOCK_LIGHT } from '../../lib/ships/glow';
import { useExteriorLights } from './ShipGlowFx';
import ShipInteriorScene from './ShipInteriorScene';

/** Olympus gold — the airlock neon (matches the interior exit frame). */
const SHIP_PORTAL_NEON = '#c9a227';

/** Name plate texture (Blade Runner portal pattern): dark plate,
 *  gold border, ship name + AIRLOCK. */
function namePlateTexture(label, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#0a0a12';
  g.fillRect(0, 0, 512, 96);
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.strokeRect(4, 4, 504, 88);
  g.fillStyle = color;
  g.font = 'bold 40px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label.toUpperCase(), 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** The neon frame + name plate + glow face, in the portal's own
 *  frame: local +x runs along the face, local +z points OUT of the
 *  frame's front (toward the walker). 3 m wide x 4 m tall, base at
 *  local y = 0. Tapping the frame boards the ship (click-to-enter);
 *  walking through it boards it too (the mount round's portal). */
function ShipPortalFrame({ portal, hidden = false, onBoardShip = null }) {
  const plateTex = useMemo(
    () => namePlateTexture(`${portal.interiorId} — airlock`, SHIP_PORTAL_NEON),
    [portal.interiorId],
  );
  const groupRef = useRef(null);
  const lightRef = useRef(null);
  // Gold airlock light, physical intensity (Dec 15 boost),
  // distance-gated — nearest frame only (lib exterior gate).
  useExteriorLights(`airlock-${portal.shipId}`, 'airlock', groupRef, [lightRef]);
  const ry = Math.atan2(portal.normal.x, portal.normal.z);
  return (
    <group
      ref={groupRef}
      position={[portal.x, portal.y0, portal.z]}
      rotation-y={ry}
      visible={!hidden}
      onClick={(e) => {
        e.stopPropagation();
        if (onBoardShip) onBoardShip(portal.shipId);
      }}
    >
      {/* glow face */}
      <mesh position={[0, 2, 0.02]}>
        <planeGeometry args={[2.7, 3.7]} />
        <meshBasicMaterial color={SHIP_PORTAL_NEON} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
      </mesh>
      {/* neon frame: 4 bars, 3 m wide x 4 m tall */}
      <mesh position={[0, 3.95, 0.05]}><boxGeometry args={[3.2, 0.12, 0.12]} /><meshBasicMaterial color={SHIP_PORTAL_NEON} toneMapped={false} fog={false} /></mesh>
      <mesh position={[0, 0.05, 0.05]}><boxGeometry args={[3.2, 0.12, 0.12]} /><meshBasicMaterial color={SHIP_PORTAL_NEON} toneMapped={false} fog={false} /></mesh>
      <mesh position={[-1.55, 2, 0.05]}><boxGeometry args={[0.12, 4, 0.12]} /><meshBasicMaterial color={SHIP_PORTAL_NEON} toneMapped={false} fog={false} /></mesh>
      <mesh position={[1.55, 2, 0.05]}><boxGeometry args={[0.12, 4, 0.12]} /><meshBasicMaterial color={SHIP_PORTAL_NEON} toneMapped={false} fog={false} /></mesh>
      {/* Gold spill in front of the frame (Dec 15 boost) — the
          nearest frame only, gated in lib/ships/glow.js. */}
      <pointLight ref={lightRef} color={AIRLOCK_LIGHT.color} intensity={AIRLOCK_LIGHT.intensity} distance={AIRLOCK_LIGHT.distance} decay={2} position={[0, 2, 1.4]} />
      {/* name plate above the frame */}
      <mesh position={[0, 4.7, 0.05]}>
        <planeGeometry args={[4.4, 0.82]} />
        <meshBasicMaterial map={plateTex} transparent toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

export default function ShipInteriors({ layout = [], mountedShip = null, onRequestExit = null, onBoardShip = null, onInteriorReady = null, extraPortals = [] }) {
  const portals = useMemo(() => {
    const out = [];
    for (const entry of layout) {
      const portal = airlockPortalForEntry(entry);
      if (portal) out.push(portal);
    }
    // PLATFORM AIRLOCK (Dec 9, 2026): the portal of the ship
    // sitting on its build platform, already in hub world coords
    // (platformAirlockPortal) — same gold frame, same tap and
    // walk-through boarding as the docked ships. It never
    // duplicates a dock portal: the platform ship stays off the
    // dock row until reload.
    for (const portal of extraPortals || []) {
      if (portal) out.push(portal);
    }
    return out;
  }, [layout, extraPortals]);

  return (
    <group>
      {portals.map((portal) => (
        <ShipPortalFrame
          key={`airlock-${portal.shipId}`}
          portal={portal}
          hidden={mountedShip !== null && portal.interiorId === mountedShip}
          onBoardShip={onBoardShip}
        />
      ))}
      {mountedShip && (
        <ShipInteriorScene
          shipId={mountedShip}
          position={SHIP_INTERIOR_POCKET}
          onExit={onRequestExit}
          onReady={onInteriorReady}
        />
      )}
    </group>
  );
}
