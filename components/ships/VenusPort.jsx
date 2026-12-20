// components/ships/VenusPort.jsx
// VENUS PORT — the premade space port (Blade Runner /
// spacecraft push, Merlin Dec 6, 2026).
//
// The port is a PREMADE BASE (built by us, not by the user) that
// sticks out of its anchor along the outward line. SYMMETRY ROUND
// (Dec 8, 2026 — Merlin): the port is no longer only at Venus —
// there are FOUR of them, evenly spaced on the last ring (ring 4),
// and this component takes an `anchor` prop ({ position, outward })
// for its slot. Without an anchor it mounts at Venus, as it always
// did. Entering the port spawns you inside it, outside the solar
// system boundary. You build your SHIP at the port: click the
// platform to build it, paid with Mars-2 resources (iron-ore,
// silicon, titanium-ore, water-ice) from the backpack.
//
// WRAPS (Venus Port round, Merlin Dec 8, 2026): the port wears dark
// blue metallic (Merlin's call) — arm, dome, both hab modules (one
// shared graphic) and the platform, through texturePath() +
// useTexture, one load for the port, mirrored edges. The beacon
// stays a glowing light and the dome door stays invisible — neither
// ever gets a texture. A missing texture falls back to plain dark
// blue, so a graphic never blanks a mesh.
//
// SPAWN (Venus Port round): buying a ship renders it ON the
// platform, centred, at its dock scale (lib/ships/venus-port.js
// platformSpawn — bottom offsets measured from the specs). The
// build dispatches ships:fleet-changed after the save so the dock,
// the portal frames and the hub entry test all refresh from the
// saved fleet; the just-built ship stays off the dock row while it
// sits on the platform (one of each class) and joins the dock on
// reload. The platform-spawned ship carries its own airlock portal
// (platform airlock round, Dec 9, 2026 — platformAirlockPortal in
// lib/ships/venus-port.js): tap its gold frame to board from the
// cockpit, or walk through it to the decks, exactly like a docked
// ship. The build event tells the hub which port spawned it (the
// `index` prop, from HomeScene's mount line), so the frame and the
// entry test sit on the right platform.
//
// Mounted by components/HomeScene.jsx — the ONE HomeScene touch
// for this part, a single delimited mount line. Self-contained:
// the build panel is a drei Html overlay inside this component,
// so HomeScene needs no extra state.

'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useDistanceGlowGroup } from '../GlowDistanceDriver';
import * as THREE from 'three';
import { Html, useTexture } from '@react-three/drei';
import { PLANETS } from '../../lib/god-orbits';
import { SHIP_CLASSES, shipCost } from '../../lib/ships/catalog';
import { texturePath } from '../../lib/textures/catalog';
import { loadFleet, saveFleet, buildShip, ownsShip, notifyFleetChanged, FLEET_CHANGED_EVENT } from '../../lib/ships/fleet';
import { platformSpawn, VENUS_PORT_ARM_LENGTH, spacePortAnchor, spacePortPlatformPosition } from '../../lib/ships/venus-port';
import WrappedGlowLabel from '../hub/WrappedGlowLabel';
import { dispatchHubTouch } from '../hub/HubTouchGlow';
import { PORT_GLOW, PORT_PLATFORM_LIGHT, PORT_BEACON_LIGHT } from '../../lib/ships/glow';
import { RunningLights, FarHalo, useExteriorLights } from './ShipGlowFx';
import { panelFitStyle, makePanelCalculatePosition } from '../../lib/ships/html-panel';
import { MARS_MINE_MATERIAL_IDS, materialById } from '../../lib/economy/materials';
import { useBackpack, updateBackpack } from '../../lib/backpack/store';
import { countItem, removeItem } from '../../lib/backpack/backpack';
import OdysseyShip from './OdysseyShip';
import RotaryShip from './RotaryShip';
import PlaceusShip from './PlaceusShip';

const VENUS_KEY = 'venus';

// The arm length lives in lib/ships/venus-port.js now (single source
// of truth, shared with the space-port anchors). It used to be
// exported from this file; nothing outside it imports it.

/** Fallback dark blue metal when a wrap texture misses — the port
 *  still reads dark blue metallic, never blank. */
const PORT_FALLBACK_BLUE = '#1e3a5f';

/** The port's wrap catalog ids, first-seen order. */
const PORT_WRAP_IDS = ['venus-port-arm', 'venus-port-dome', 'venus-port-hab', 'venus-port-platform', 'ships-glow-venus-port-hab-emissive', 'ships-glow-venus-port-platform-emissive'];

/** Position of the port platform — the REFERENCE port's platform
 * (space port #1 on ring 4, straight ahead on -Z). Single source of
 * truth for the dock, the portal frames and the /?to=venus-port
 * landing: they all read this, so they can never drift apart. */
export function venusPortPlatformPosition() {
  return spacePortPlatformPosition(0);
}

/** The ship a purchase just spawned on the platform, rendered at
 *  its dock scale, centred on the pad (lib/ships/venus-port.js).
 *  Long-axis ships lie along the port's local X (the platform is
 *  circular, r26); the Ixion is a disc, so its orientation does not
 *  matter. */
function PlatformSpawnedShip({ shipId }) {
  const spawn = platformSpawn(shipId);
  if (!spawn) return null;
  return (
    <group position={spawn.position} rotation={[0, spawn.rotationY, 0]} scale={spawn.scale}>
      {shipId === 'astraeus' && <OdysseyShip position={[0, 0, 0]} scale={1} />}
      {shipId === 'ixion-small' && <RotaryShip version="small" position={[0, 0, 0]} scale={1} />}
      {shipId === 'ixion-long' && <RotaryShip version="long" position={[0, 0, 0]} scale={1} />}
      {shipId === 'placeus' && <PlaceusShip position={[0, 0, 0]} scale={1} />}
    </group>
  );
}

export default function VenusPort({ anchor = null, index = 0 }) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [inside, setInside] = useState(false);
  const [notice, setNotice] = useState('');
  const buildPanelRef = useRef(null);
  const insidePanelRef = useRef(null);
  const groupRef = useRef(null);
  const beaconLightRef = useRef(null);
  const platformLightRef = useRef(null);
  // Physical point lights, distance-gated + nearest-port cap
  // (four ports mounted — only the nearest one's lights burn).
  useExteriorLights(`venus-port-${index}`, 'port', groupRef, [beaconLightRef, platformLightRef]);
  const [fleet, setFleet] = useState(() => loadFleet());
  // The ship the last purchase spawned on the platform (this
  // session) — it stays off the dock row while it sits here.
  const [spawnedShipId, setSpawnedShipId] = useState(null);
  // GLOW RULE (Merlin, Dec 8): the port's glow brightens with
  // distance, up to the one unified maximum. Re-runs when the
  // fleet changes so a newly docked ship registers too (a ship's
  // own hook registers it first, with the ship as its anchor).
  // NOTE (hub 3D crash fix, Dec 8): this call MUST sit below the
  // two useState lines above — it reads fleet/spawnedShipId, and
  // calling it first threw "Cannot access 'fleet' before
  // initialization" on every hub load (minified: 'g').
  useDistanceGlowGroup(groupRef, [fleet, spawnedShipId]);
  // Four port instances share one fleet (symmetry round, Dec 8,
  // 2026): a build at any port refreshes every panel's Owned state,
  // so no panel offers a ship another port just built.
  useEffect(() => {
    const onFleetChanged = () => setFleet(loadFleet());
    window.addEventListener(FLEET_CHANGED_EVENT, onFleetChanged);
    const onBuild = (e) => { if (e.detail && e.detail.portIndex === index) { setPanelOpen(true); setInside(false); } };
    window.addEventListener('olympus:venus-port-build', onBuild);
    return () => { window.removeEventListener(FLEET_CHANGED_EVENT, onFleetChanged); window.removeEventListener('olympus:venus-port-build', onBuild); };
  }, [index]);
  const backpackRecord = useBackpack();

  // The port's four wraps, one load (the ship wrap pattern —
  // useTexture with the texturePath() urls, mirrored edges).
  const portTextureUrls = useMemo(
    () => PORT_WRAP_IDS.map((id) => texturePath(id)).filter(Boolean),
    [],
  );
  const portLoaded = useTexture(portTextureUrls);
  const portTextures = useMemo(() => {
    const map = {};
    const list = Array.isArray(portLoaded) ? portLoaded : [portLoaded];
    // urls filters out null paths, so list[i] lines up with the
    // ids whose path exists; ids with no path stay absent (null).
    let j = 0;
    for (const id of PORT_WRAP_IDS) {
      if (!texturePath(id)) continue;
      if (list[j]) {
        // Mirrored at every edge + sRGB, the ship wrap
        // pattern — the emissiveMap below reads true only in
        // the same colour space as the map.
        list[j].wrapS = THREE.MirroredRepeatWrapping;
        list[j].wrapT = THREE.MirroredRepeatWrapping;
        list[j].colorSpace = THREE.SRGBColorSpace;
        map[id] = list[j];
      }
      j += 1;
    }
    return map;
  }, [portLoaded]);

  // A wrapped port surface: the dark blue metallic graphic, or the
  // plain dark blue fallback when the texture misses.
  // PORT GLOW: every port surface emits near-white cool (Dec 15
  // boost — was saturated steel blue filtering the dark wrap
  // darker), fog:false like the god planets, metalness
  // 0.7 -> 0.3 (no env map). The gold beacon stays the
  // saturated accent and stays a light.
  function portMaterial(surfaceId) {
    const tex = portTextures[surfaceId];
    const mask = portTextures[`ships-glow-${surfaceId}-emissive`] || null;
    if (!tex) return <meshStandardMaterial color={PORT_FALLBACK_BLUE} emissive={PORT_GLOW.emissive} emissiveIntensity={PORT_GLOW.emissiveIntensity} roughness={0.55} metalness={0.3} fog={false} />;
    return <meshStandardMaterial map={tex} emissiveMap={mask || tex} color="#ffffff" emissive={PORT_GLOW.emissive} emissiveIntensity={PORT_GLOW.emissiveIntensity} roughness={0.55} metalness={0.3} fog={false} />;
  }

  const venus = useMemo(() => PLANETS.find((p) => p.key === VENUS_KEY) || null, []);
  // The mount: an explicit anchor (a space-port slot on ring 4) wins;
  // without one the port mounts at Venus, as it always did. The
  // anchor is { position, outward } — the slot centre + the radial
  // direction — so the port sticks out from the ring exactly as it
  // used to stick out of Venus.
  const mount = useMemo(() => {
    if (anchor && anchor.position && anchor.outward) {
      const o = new THREE.Vector3(anchor.outward.x, anchor.outward.y, anchor.outward.z).normalize();
      return {
        position: [anchor.position.x, anchor.position.y, anchor.position.z],
        quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), o),
      };
    }
    if (!venus) return { position: [0, 0, 0], quaternion: new THREE.Quaternion() };
    const center = new THREE.Vector3(venus.center.x, venus.center.y, venus.center.z);
    const dir = center.clone().normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const surface = center.clone().add(dir.clone().multiplyScalar(venus.radius));
    return { position: [surface.x, surface.y, surface.z], quaternion };
  }, [venus, anchor]);

  if (!venus && !anchor) return null;

  const wallet = {};
  for (const id of MARS_MINE_MATERIAL_IDS) wallet[id] = countItem(backpackRecord, id);

  function handleBuild(shipId) {
    const result = buildShip(fleet, wallet, shipId);
    if (result.error) {
      setNotice(result.error === 'already-owned'
        ? 'You already own that ship — pick another version.'
        : 'Not enough Mars-2 materials — mine more on Mars 2 first.');
      return;
    }
    const nextWallet = result.wallet;
    updateBackpack((rec) => {
      let next = rec;
      for (const id of Object.keys(nextWallet)) {
        const diff = (wallet[id] || 0) - (nextWallet[id] || 0);
        if (diff > 0) next = removeItem(next, id, diff);
      }
      return next;
    });
    saveFleet(result.fleet);
    setFleet(result.fleet);
    // The purchase spawns on the platform, and the dock, the portal
    // frames and the hub entry test refresh from the saved fleet.
    setSpawnedShipId(shipId);
    notifyFleetChanged(shipId, index);
    setNotice('Ship built — it is waiting on the platform.');
  }

  return (
    <group ref={groupRef} position={mount.position} quaternion={mount.quaternion}>
      {/* Dock arm — grows out of Venus, dark blue metallic. */}
      <mesh position={[0, VENUS_PORT_ARM_LENGTH / 2, 0]}>
        <cylinderGeometry args={[5, 9, VENUS_PORT_ARM_LENGTH, 12]} />
        {portMaterial('venus-port-arm')}
      </mesh>
      {/* Premade base — dome + hab modules at the arm's root, hugging the surface. */}
      <mesh position={[0, 6, 0]}>
        <sphereGeometry args={[14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        {portMaterial('venus-port-dome')}
      </mesh>
      <mesh position={[12, 3, 6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3, 3, 16, 12]} />
        {portMaterial('venus-port-hab')}
      </mesh>
      <mesh position={[-12, 3, -6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3, 3, 16, 12]} />
        {portMaterial('venus-port-hab')}
      </mesh>
      {/* The platform — click it to build your ship. */}
      <mesh
        position={[0, VENUS_PORT_ARM_LENGTH + 2, 0]}
        onClick={(e) => { e.stopPropagation(); dispatchHubTouch(e.point, '#ffd76a'); setPanelOpen(true); setInside(false); }}
      >
        <cylinderGeometry args={[26, 26, 3, 32]} />
        {portMaterial('venus-port-platform')}
      </mesh>
      {/* The ship a purchase just built, spawned on the platform. */}
      {spawnedShipId && <PlatformSpawnedShip shipId={spawnedShipId} />}
      {/* Beacon light on the platform rim — a light, never a
          texture. fog:false + physical intensity (Dec 15
          boost — was 0.6, ~nothing at 10 m). */}
      <mesh position={[0, VENUS_PORT_ARM_LENGTH + 6, 0]}>
        <sphereGeometry args={[1.6, 16, 16]} />
        <meshStandardMaterial color="#ffd76a" emissive="#ffbe4a" emissiveIntensity={1.4} fog={false} />
      </mesh>
      <pointLight ref={beaconLightRef} color={PORT_BEACON_LIGHT.color} intensity={PORT_BEACON_LIGHT.intensity} distance={PORT_BEACON_LIGHT.distance} decay={2} position={[0, VENUS_PORT_ARM_LENGTH + 8, 0]} />
      {/* Cool blue platform light: one light above the pad, so a
          spawned ship and the platform read lit — physical
          intensity since the Dec 15 boost. */}
      <pointLight ref={platformLightRef} color={PORT_PLATFORM_LIGHT.color} intensity={PORT_PLATFORM_LIGHT.intensity} distance={PORT_PLATFORM_LIGHT.distance} decay={2} position={[0, VENUS_PORT_ARM_LENGTH + 10, 0]} />
      {/* Running lights around the platform rim (gold strip,
          port red / starboard green opposite, white strobe at
          the beacon) + the far halo, so the port reads as a
          glowing station from across the hub. */}
      <RunningLights
        size={0.55}
        points={[
          ...Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return { position: [Math.cos(a) * 25.4, VENUS_PORT_ARM_LENGTH + 3.9, Math.sin(a) * 25.4], kind: 'gold', size: 0.45 };
          }),
          { position: [-25.4, VENUS_PORT_ARM_LENGTH + 4.2, 0], kind: 'port' },
          { position: [25.4, VENUS_PORT_ARM_LENGTH + 4.2, 0], kind: 'starboard' },
          { position: [0, VENUS_PORT_ARM_LENGTH + 9.5, 0], kind: 'strobe' },
        ]}
      />
      <FarHalo position={[0, VENUS_PORT_ARM_LENGTH + 2, 0]} radius={30} color={PORT_GLOW.halo} />
      {/* Wrapped glowing port name (Merlin Dec 20): letters filled
          with the port platform graphic, readable at distance. */}
      <WrappedGlowLabel text={`VENUS PORT ${index + 1}`} texture={portTextures['venus-port-platform'] || null} color="#ffd76a" height={64} position={[0, VENUS_PORT_ARM_LENGTH + 58, 0]} />
      {/* Enter the port — the dome is the door. */}
      <mesh
        position={[0, 6, 0]}
        onClick={(e) => { e.stopPropagation(); dispatchHubTouch(e.point, '#ffd76a'); setInside(true); setPanelOpen(false); }}
      >
        <sphereGeometry args={[14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d8b98a" roughness={0.9} metalness={0.05} transparent opacity={0.001} depthWrite={false} fog={false} />
      </mesh>
      {panelOpen && (
        <Html center calculatePosition={makePanelCalculatePosition(buildPanelRef, 300, 400)} position={[0, VENUS_PORT_ARM_LENGTH + 26, 0]} zIndexRange={[30, 0]}>
          <div ref={buildPanelRef} style={{ ...panelFitStyle(300), background: 'rgba(10,10,16,0.92)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 12, padding: 14, fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Venus Port — Build a Ship</strong>
              <button type="button" onClick={() => setPanelOpen(false)} style={{ background: 'none', border: 'none', color: '#f5e9c8', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            <p style={{ fontSize: 12, opacity: 0.8, margin: '8px 0' }}>
              Paid with Mars-2 resources from your backpack. Long-distance ships launch from this platform.
            </p>
            {SHIP_CLASSES.map((ship) => {
              const cost = shipCost(ship.id);
              const owned = ownsShip(fleet, ship.id);
              const affordable = cost.every((c) => (wallet[c.id] || 0) >= c.qty);
              return (
                <div key={ship.id} style={{ borderTop: '1px solid rgba(201,168,106,0.4)', padding: '8px 0' }}>
                  <div style={{ fontWeight: 600 }}>{ship.className} — {ship.displayName}</div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    {cost.map((c) => `${c.qty} ${(materialById(c.id) || {}).name || c.id}`).join(' · ')}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>Launches from: {ship.launchPoint === 'venus-port' ? 'this platform' : 'the tower'} · {ship.range}</div>
                  <button
                    type="button"
                    disabled={owned || !affordable}
                    onClick={() => handleBuild(ship.id)}
                    style={{ marginTop: 6, padding: '6px 12px', borderRadius: 999, border: '1px solid #c9a86a', background: owned || !affordable ? 'transparent' : '#c9a86a', color: owned || !affordable ? '#8a7a55' : '#14100a', cursor: owned || !affordable ? 'default' : 'pointer' }}
                  >
                    {owned ? 'Owned' : affordable ? 'Build' : 'Not enough materials'}
                  </button>
                </div>
              );
            })}
            {notice && <p style={{ fontSize: 12, margin: '8px 0 0', color: '#ffd76a' }}>{notice}</p>}
          </div>
        </Html>
      )}
      {inside && (
        <Html center calculatePosition={makePanelCalculatePosition(insidePanelRef, 280, 400)} position={[0, VENUS_PORT_ARM_LENGTH + 26, 0]} zIndexRange={[30, 0]}>
          <div ref={insidePanelRef} style={{ ...panelFitStyle(280), background: 'rgba(10,10,16,0.92)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 12, padding: 14, fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Inside the Venus Port</strong>
              <button type="button" onClick={() => setInside(false)} style={{ background: 'none', border: 'none', color: '#f5e9c8', fontSize: 18, cursor: 'pointer' }}>×</button>
            </div>
            <p style={{ fontSize: 12, opacity: 0.85 }}>
              You are inside the port — outside the solar system boundary. Build your ship on the platform, then fly out past the hub line to birth a star.
            </p>
          </div>
        </Html>
      )}
    </group>
  );
}
