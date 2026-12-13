'use client';
// components/solar/SolarSystemPage.jsx
// THE SYSTEM PAGE (Solar Suite Round 2; plan §13 Round 2: "a
// route/page that mounts createUserSystemScene for a system").
// Lists the systems born on this device, mounts the scene for
// the chosen one (SystemView: fullscreen orb top-right, close
// orb, Build orb, 7-second info pill), and saves building
// changes back device-local. This is NOT the share-link route —
// that shape is still Merlin's call (plan §14 call 16) and lands
// with server storage in Round 3.

import { useEffect, useState } from 'react';
import { SystemView } from './SolarSuite';
import {
  loadSystems, saveSystems, encodeCoordinates,
} from '@/lib/solar/systems';
import { starById } from '@/lib/solar/stars';
import { archetypeById } from '@/lib/solar/planets';
import { graphicsAllowance } from '@/lib/solar/wraps';

const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '6px 12px',
  fontSize: 13, cursor: 'pointer',
});

export default function SolarSystemPage() {
  const [store, setStore] = useState({ v: 1, systems: [] });
  const [viewSystem, setViewSystem] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setStore(loadSystems());
    setLoaded(true);
  }, []);

  function handleSystemChange(next) {
    const nextStore = {
      v: 1,
      systems: store.systems.map((s) => (s.id === next.id ? next : s)),
    };
    saveSystems(nextStore);
    setStore(nextStore);
    setViewSystem(next);
  }

  return (
    <main style={{
      minHeight: '100dvh', background: '#04060e', color: '#e8f2ff',
      padding: 'max(1rem, env(safe-area-inset-top)) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
    }}>
      <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1, margin: 0 }}>YOUR SOLAR SYSTEMS</h1>
            <div style={{ fontSize: 13, opacity: 0.9 }}>
              View a system, build on its planets, dress their surfaces.
            </div>
          </div>
          <a
            href="/"
            aria-label="Back to the hub"
            title="Back to the hub"
            style={{
              width: 52, height: 52, borderRadius: '50%', flex: '0 0 auto',
              border: '2px solid rgba(103,232,249,0.55)', background: '#0a1224',
              color: '#fff', display: 'flex', alignItems: 'center',
              justifyContent: 'center', textDecoration: 'none', fontSize: 20,
            }}
          >
            <span aria-hidden="true">⌂</span>
          </a>
        </div>

        {loaded && store.systems.length === 0 && (
          <div style={{
            border: '1px solid rgba(103,232,249,0.35)', borderRadius: 14,
            background: 'rgba(10,18,36,0.85)', padding: 14, fontSize: 14,
          }}>
            No systems on this device yet. Build a ship at the Venus Port, mine helium,
            fly past the hub boundary, and the solar suite orb appears — create your
            first system there, then build on its planets here.
          </div>
        )}

        {store.systems.map((system) => {
          const star = starById(system.stars[0] && system.stars[0].type);
          const allowance = graphicsAllowance(system);
          const placed = system.planets.reduce(
            (n, p) => n + ((p.placements || []).length), 0,
          );
          return (
            <div key={system.id} style={{
              border: '1px solid rgba(103,232,249,0.35)', borderRadius: 14,
              background: 'rgba(10,18,36,0.85)', padding: 14,
              display: 'flex', flexDirection: 'column', gap: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span aria-hidden="true" style={{ color: star ? star.color : '#fff', fontSize: 20 }}>●</span>
                <strong style={{ flex: 1, minWidth: 180 }}>
                  {star ? star.name : 'Star'} system · {encodeCoordinates(system.coordinates)}
                </strong>
                <button type="button" style={chipStyle(true)} onClick={() => setViewSystem(system)}>
                  View + build
                </button>
              </div>
              <div style={{ fontSize: 13, opacity: 0.92 }}>
                {system.ringCount || 1} ring{(system.ringCount || 1) === 1 ? '' : 's'} ·{' '}
                {system.planets.map((p) => {
                  const a = archetypeById(p.archetypeId || p.kind);
                  return a ? a.name : p.kind;
                }).join(', ')}
                {placed > 0 ? ` · ${placed} blueprint${placed === 1 ? '' : 's'} placed` : ''}
                {' '}· graphics {allowance.used}/{allowance.freeAllowance} free
              </div>
            </div>
          );
        })}

        <div style={{ fontSize: 12, opacity: 0.8 }}>
          Systems live on this device for now; server storage, visiting and share
          links arrive in a later round.
        </div>
      </div>

      {viewSystem && (
        <SystemView
          system={viewSystem}
          onClose={() => setViewSystem(null)}
          onSystemChange={handleSystemChange}
        />
      )}
    </main>
  );
}
