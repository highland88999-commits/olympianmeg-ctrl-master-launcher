// components/ships/VenusPort.jsx
// VENUS PORT — the premade space port off Venus (Blade Runner /
// spacecraft push, Merlin Dec 6, 2026).
//
// The port is a PREMADE BASE (built by us, not by the user) that
// sticks out of Venus in the hub — and it must look like part of
// the planet, so it wears Venus colours (cream + ochre) and grows
// out of the surface along the planet's outward line. Entering the
// port spawns you inside it, outside the solar system boundary.
// You build your SHIP at the port: click the platform to build it,
// paid with Mars-2 resources (iron-ore, silicon, titanium-ore,
// water-ice) from the backpack.
//
// Mounted by components/HomeScene.jsx — the ONE HomeScene touch
// for this part, a single delimited mount line. Self-contained:
// the build panel is a drei Html overlay inside this component,
// so HomeScene needs no extra state.

'use client';

import { useState, useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { PLANETS } from '../../lib/god-orbits';
import { SHIP_CLASSES, shipCost } from '../../lib/ships/catalog';
import { loadFleet, saveFleet, buildShip, ownsShip } from '../../lib/ships/fleet';
import { MARS_MINE_MATERIAL_IDS, materialById } from '../../lib/economy/materials';
import { useBackpack, updateBackpack } from '../../lib/backpack/store';
import { countItem, removeItem } from '../../lib/backpack/backpack';

const VENUS_KEY = 'venus';

/** The port's dock arm length, in hub units, out from the surface. */
export const VENUS_PORT_ARM_LENGTH = 70;

/** Position of the port platform, derived from Venus (single source of truth). */
export function venusPortPlatformPosition() {
  const venus = PLANETS.find((p) => p.key === VENUS_KEY);
  if (!venus) return { x: 0, y: 0, z: 0 };
  const dir = new THREE.Vector3(venus.center.x, venus.center.y, venus.center.z).normalize();
  const reach = venus.radius + VENUS_PORT_ARM_LENGTH;
  return {
    x: venus.center.x + dir.x * reach,
    y: venus.center.y + dir.y * reach,
    z: venus.center.z + dir.z * reach,
  };
}

export default function VenusPort() {
  const [panelOpen, setPanelOpen] = useState(false);
  const [inside, setInside] = useState(false);
  const [notice, setNotice] = useState('');
  const [fleet, setFleet] = useState(() => loadFleet());
  const backpackRecord = useBackpack();

  const venus = useMemo(() => PLANETS.find((p) => p.key === VENUS_KEY) || null, []);
  const mount = useMemo(() => {
    if (!venus) return { position: [0, 0, 0], quaternion: new THREE.Quaternion() };
    const center = new THREE.Vector3(venus.center.x, venus.center.y, venus.center.z);
    const dir = center.clone().normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const surface = center.clone().add(dir.clone().multiplyScalar(venus.radius));
    return { position: [surface.x, surface.y, surface.z], quaternion };
  }, [venus]);

  if (!venus) return null;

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
    setNotice('Ship built — it is waiting on the platform.');
  }

  return (
    <group position={mount.position} quaternion={mount.quaternion}>
      {/* Dock arm — grows out of Venus, Venus colours so it reads as part of the planet. */}
      <mesh position={[0, VENUS_PORT_ARM_LENGTH / 2, 0]}>
        <cylinderGeometry args={[5, 9, VENUS_PORT_ARM_LENGTH, 12]} />
        <meshStandardMaterial color="#d8b98a" roughness={0.9} metalness={0.05} />
      </mesh>
      {/* Premade base — dome + hab modules at the arm's root, hugging the surface. */}
      <mesh position={[0, 6, 0]}>
        <sphereGeometry args={[14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c9a86a" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh position={[12, 3, 6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3, 3, 16, 12]} />
        <meshStandardMaterial color="#b98a4a" roughness={0.9} metalness={0.05} />
      </mesh>
      <mesh position={[-12, 3, -6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[3, 3, 16, 12]} />
        <meshStandardMaterial color="#b98a4a" roughness={0.9} metalness={0.05} />
      </mesh>
      {/* The platform — click it to build your ship. */}
      <mesh
        position={[0, VENUS_PORT_ARM_LENGTH + 2, 0]}
        onClick={(e) => { e.stopPropagation(); setPanelOpen(true); setInside(false); }}
      >
        <cylinderGeometry args={[26, 26, 3, 32]} />
        <meshStandardMaterial color="#e8d5a8" roughness={0.8} metalness={0.1} />
      </mesh>
      {/* Beacon light on the platform rim. */}
      <mesh position={[0, VENUS_PORT_ARM_LENGTH + 6, 0]}>
        <sphereGeometry args={[1.6, 16, 16]} />
        <meshStandardMaterial color="#ffd76a" emissive="#ffbe4a" emissiveIntensity={1.4} />
      </mesh>
      <pointLight color="#ffd76a" intensity={0.6} distance={60} position={[0, VENUS_PORT_ARM_LENGTH + 8, 0]} />
      {/* Enter the port — the dome is the door. */}
      <mesh
        position={[0, 6, 0]}
        onClick={(e) => { e.stopPropagation(); setInside(true); setPanelOpen(false); }}
      >
        <sphereGeometry args={[14, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d8b98a" roughness={0.9} metalness={0.05} transparent opacity={0.001} depthWrite={false} />
      </mesh>
      {panelOpen && (
        <Html center distanceFactor={320} position={[0, VENUS_PORT_ARM_LENGTH + 26, 0]} zIndexRange={[30, 0]}>
          <div style={{ width: 300, background: 'rgba(10,10,16,0.92)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 12, padding: 14, fontFamily: 'system-ui, sans-serif' }}>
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
        <Html center distanceFactor={320} position={[0, VENUS_PORT_ARM_LENGTH + 26, 0]} zIndexRange={[30, 0]}>
          <div style={{ width: 280, background: 'rgba(10,10,16,0.92)', color: '#f5e9c8', border: '1px solid #c9a86a', borderRadius: 12, padding: 14, fontFamily: 'system-ui, sans-serif' }}>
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
