// components/ships/ShipsDock.jsx
// SHIPS DOCK — the ships you own, parked near the reference space
// port (ships foundation, Merlin Dec 7, 2026; ownership gating,
// Venus Port round, Merlin Dec 8, 2026; symmetry round, Dec 8,
// 2026: the port moved to ring 4, and the dock rides with the
// reference port — port #1, straight ahead on -Z).
//
// The dock is a row near the reference port's platform: the ships
// you OWN, parked in a line so the player can see their fleet. It
// used to be a showroom of all three ships regardless of ownership —
// since the Venus Port round it shows only owned ships (the build
// panel at the port is where unowned ships are bought, and a
// purchase spawns on the platform). Positions, rotations and scales
// come from lib/ships/dock.js, computed from the reference port's
// platform position (single source of truth) plus the port's anchor
// — so the dock moves with the port if the port ever moves. The
// layout is filtered through lib/ships/venus-port.js
// (visibleDockShipIds), the SAME filtered layout the portal frames
// and the hub entry test use, so the rendered ships, the frames and
// the entry test can never drift apart.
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
// CLICK-TO-ENTER (Venus Port round, Dec 8 ~05:58): tapping a
// docked ship boards it — the wrapper group carries an onClick
// that calls onBoardShip (HomeScene: the walker spawns in the
// COCKPIT, facing out through the one-way mirror). The portal
// (walk through the gold airlock frame) still works as built,
// landing on the decks at the airlock.
//
// MUTUAL EXCLUSION, CORRECTED (Venus Port round, Dec 8 ~06:02):
// when the walker is INSIDE a ship, that ship's EXTERIOR GRAPHICS
// do not render — the dock group hides (visible={false}), so its
// wraps, glow, booster flames and lights drop out of the draw and
// the shader count — but the group stays mounted (cached, not
// destroyed), so the exterior is visible again the instant the
// walker exits. The hub SPACE itself still renders (the stars,
// the other ships) so the walker can see out through the cockpit
// one-way mirror. The interior graphics render only when mounted
// (the scene mounts on entry/preload, unmounts 30 s after exit).
//
// The dock holds its own fleet state (device-local localStorage,
// like the port panel) and refreshes it whenever the port
// dispatches ships:fleet-changed after a build. The just-built ship
// stays off the dock row while it sits on the platform (one of each
// class — it must not appear twice) and joins the dock on reload.

'use client';

import { useState, useEffect, useMemo } from 'react';
import { venusPortPlatformPosition } from './VenusPort';
import WrappedGlowLabel from '../hub/WrappedGlowLabel';
import { dispatchHubTouch } from '../hub/HubTouchGlow';
import { spacePortPlatformPosition } from '../../lib/ships/venus-port';
import { ownsShip } from '../../lib/ships/fleet';
import { shipById } from '../../lib/ships/catalog';
import { dockLayout } from '../../lib/ships/dock';
import { interiorIdForDockShip } from '../../lib/ships/mount';
import { loadFleet, FLEET_CHANGED_EVENT } from '../../lib/ships/fleet';
import { visibleDockShipIds, spacePortAnchor, platformAirlockPortal } from '../../lib/ships/venus-port';
import OdysseyShip from './OdysseyShip';
import RotaryShip from './RotaryShip';
import PlaceusShip from './PlaceusShip';
import ShipInteriors from './ShipInteriors';

export default function ShipsDock({ mountedShip = null, onRequestExit = null, onBoardShip = null, onInteriorReady = null }) {
  const [fleet, setFleet] = useState(() => loadFleet());
  // The ship the last purchase spawned on the platform (this
  // session) — off the dock row until it joins on reload. It
  // keeps its own airlock portal on the platform (platform
  // airlock round, Dec 9, 2026) — same gold frame, same boarding
  // as a docked ship — until reload moves it to the dock row.
  const [platformShipId, setPlatformShipId] = useState(null);
  // Which of the 4 ports the platform ship spawned on (the build
  // event carries it — the dock rides with port #1, but a build
  // can happen at any port).
  const [spawnPort, setSpawnPort] = useState(null);

  useEffect(() => {
    const onFleetChanged = (e) => {
      setFleet(loadFleet());
      setPlatformShipId((e && e.detail && e.detail.builtShipId) || null);
      setSpawnPort((e && e.detail && typeof e.detail.spawnPortIndex === 'number') ? e.detail.spawnPortIndex : null);
    };
    window.addEventListener(FLEET_CHANGED_EVENT, onFleetChanged);
    return () => window.removeEventListener(FLEET_CHANGED_EVENT, onFleetChanged);
  }, []);

  const layout = useMemo(() => {
    // Merlin Dec 20: ships spawn at EACH Venus port — every class
    // docked at all four ports, labelled owned / not built. Owned
    // tap boards; unowned tap opens that port's build panel.
    const rows = [];
    for (let i = 0; i < 4; i++) {
      const anchor = spacePortAnchor(i);
      for (const entry of dockLayout(spacePortPlatformPosition(i), anchor.position, null)) {
        rows.push({ ...entry, portIndex: i, owned: ownsShip(fleet, entry.shipId) });
      }
    }
    return rows;
  }, [fleet, platformShipId]);

  // The platform ship's portal, in hub world coords — the same
  // lib helper the hub entry test uses (HomeScene), so the
  // rendered frame and the entry test can never drift apart.
  // Empty when nothing sits on a platform this session.
  const platformPortals = useMemo(() => {
    if (!platformShipId || spawnPort === null) return [];
    const spawnAnchor = spacePortAnchor(spawnPort);
    const portal = platformAirlockPortal(platformShipId, spawnAnchor.position, spawnAnchor.outward);
    return portal ? [portal] : [];
  }, [platformShipId, spawnPort]);

  // A fleet of one just-built ship has an empty dock row — but the
  // platform portal still renders, so the early return must not
  // fire while a platform ship sits waiting.
  if (layout.length === 0 && platformPortals.length === 0) return null;
  const portalLayout = layout.filter((e) => e.owned && e.portIndex === 0);

  return (
    <group>
      <ShipInteriors layout={portalLayout} mountedShip={mountedShip} onRequestExit={onRequestExit} onBoardShip={onBoardShip} onInteriorReady={onInteriorReady} extraPortals={platformPortals} />
      {layout.map((entry) => {
        const pos = [entry.position.x, entry.position.y, entry.position.z];
        // The wrapper group carries the dock position, the lateral
        // rotation and the render scale; each ship renders at its
        // own origin, so no ship component needs a rotation prop.
        // Hidden (cached, not destroyed) while the walker is inside
        // this ship — the corrected mutual-exclusion rule.
        const insideThisShip = mountedShip !== null && interiorIdForDockShip(entry.shipId) === mountedShip;
        return (
          <group
            key={`${entry.portIndex}-${entry.shipId}`}
            position={pos}
            rotation={[0, entry.rotationY, 0]}
            scale={entry.scale}
            visible={!insideThisShip}
            onClick={(e) => {
              e.stopPropagation();
              dispatchHubTouch(e.point, entry.owned ? '#7dd3fc' : '#ffd76a');
              if (entry.owned) { if (onBoardShip) onBoardShip(entry.shipId); }
              else if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('olympus:venus-port-build', { detail: { portIndex: entry.portIndex, shipId: entry.shipId } }));
            }}
          >
            {entry.shipId === 'astraeus' && <OdysseyShip position={[0, 0, 0]} scale={1} />}
            {entry.shipId === 'ixion-small' && <RotaryShip version="small" position={[0, 0, 0]} scale={1} />}
            {entry.shipId === 'ixion-long' && <RotaryShip version="long" position={[0, 0, 0]} scale={1} />}
            {entry.shipId === 'placeus' && <PlaceusShip position={[0, 0, 0]} scale={1} />}
            <WrappedGlowLabel
              text={`${(shipById(entry.shipId) || {}).className || entry.shipId} ${entry.owned ? '· OWNED' : '· NOT BUILT'}`}
              color={entry.owned ? '#7dd3fc' : '#ffd76a'}
              height={90}
              position={[0, 150, 0]}
            />
          </group>
        );
      })}
    </group>
  );
}
