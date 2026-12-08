// components/ships/ShipsDock.jsx
// SHIPS DOCK — the three ships parked near the Venus Port (ships
// foundation, Merlin Dec 7, 2026).
//
// A showroom row: the Astraeus (long-range), the small Ixion
// (circular, in-system) and the Placeus (seed) docked near the
// Venus Port platform, so the player can see what they are
// building toward. Positions, rotations and scales come from
// lib/ships/dock.js, computed from the Venus Port platform
// position (single source of truth) plus the Venus centre — so
// the dock moves with the port if Venus ever moves.
//
// Mounted by components/HomeScene.jsx — the ONE HomeScene touch
// for this part, a single delimited mount line next to VenusPort,
// same appState gate. Self-contained: no HomeScene state, except
// the ship-interior mount (Merlin Dec 8, 2026): HubScene passes
// mountedShip + onRequestExit, and the dock renders the
// ShipInteriors manager (airlock portals + the mounted interior
// scene) alongside the ships. The manager never moves the walker —
// the hub camera is owned by SequenceController.
//
// NOTE (foundation): the dock shows all three ships as a
// showroom, regardless of ownership. Ownership-gating the dock
// display (show only the ships you own, plus the showroom) is a
// later stage, with the Venus port build — where built ships
// spawn for purchase.

'use client';

import { useMemo } from 'react';
import { PLANETS } from '../../lib/god-orbits';
import { venusPortPlatformPosition } from './VenusPort';
import { dockLayout } from '../../lib/ships/dock';
import OdysseyShip from './OdysseyShip';
import RotaryShip from './RotaryShip';
import PlaceusShip from './PlaceusShip';
import ShipInteriors from './ShipInteriors';

export default function ShipsDock({ mountedShip = null, onRequestExit = null }) {
  const layout = useMemo(() => {
    const venus = PLANETS.find((p) => p.key === 'venus') || null;
    if (!venus) return [];
    const platform = venusPortPlatformPosition();
    return dockLayout(platform, venus.center);
  }, []);

  if (layout.length === 0) return null;

  return (
    <group>
      <ShipInteriors layout={layout} mountedShip={mountedShip} onRequestExit={onRequestExit} />
      {layout.map((entry) => {
        const pos = [entry.position.x, entry.position.y, entry.position.z];
        // The wrapper group carries the dock position, the lateral
        // rotation and the render scale; each ship renders at its
        // own origin, so no ship component needs a rotation prop.
        return (
          <group key={entry.shipId} position={pos} rotation={[0, entry.rotationY, 0]} scale={entry.scale}>
            {entry.shipId === 'astraeus' && <OdysseyShip position={[0, 0, 0]} scale={1} />}
            {entry.shipId === 'ixion-small' && <RotaryShip version="small" position={[0, 0, 0]} scale={1} />}
            {entry.shipId === 'placeus' && <PlaceusShip position={[0, 0, 0]} scale={1} />}
          </group>
        );
      })}
    </group>
  );
}
