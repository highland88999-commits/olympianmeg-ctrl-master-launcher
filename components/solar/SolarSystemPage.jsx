'use client';
// components/solar/SolarSystemPage.jsx
// THE SYSTEM PAGE (Solar Suite Round 2; plan §13 Round 2: "a
// route/page that mounts createUserSystemScene for a system").
// Lists the systems born on this device, mounts the scene for
// the chosen one (SystemView: fullscreen orb top-right, close
// orb, Build orb, 7-second info pill), and saves building
// changes back device-local and up to the server (Round 3:
// sync on load migrates device systems to the account and pulls
// the account copy down; the share-link route is /systems/<id>).

import { useEffect, useState } from 'react';
import { SystemView } from './SolarSuite';
import {
  loadSystems, saveSystems, encodeCoordinates,
} from '@/lib/solar/systems';
import { starById, STAR_TYPES } from '@/lib/solar/stars';
import { starTextureFor } from '@/lib/stars/textures';
import {
  loadPendingPlacement, clearPendingPlacement, applyPendingPlacement,
  removePlacement, placementWalkPath,
} from '@/lib/solar/world-placements';
import { wrapBackground, orbFace } from '@/lib/world-engine/wraps';
import { archetypeById } from '@/lib/solar/planets';
import { graphicsAllowance } from '@/lib/solar/wraps';
import { systemSharePath } from '@/lib/solar/systems';
import { syncSystems, pushSystem, syncStatusLine } from '@/lib/solar/sync-client';
import { isSystemOwner } from '@/lib/solar/bases';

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
  const [syncLine, setSyncLine] = useState('');
  const [createStep, setCreateStep] = useState(false);
  const [pickedStar, setPickedStar] = useState('yellow');
  const [pendingName, setPendingName] = useState('');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('create') === 'star') setCreateStep(true);
      const pending = loadPendingPlacement();
      if (pending) setPendingName(pending.name);
    } catch { /* plain visit */ }
    setStore(loadSystems());
    setLoaded(true);
    let cancelled = false;
    syncSystems().then((result) => {
      if (cancelled) return;
      let systems = result.systems;
      // A creation held while the user made their first system
      // lands on a planet now that a system exists.
      const pending = loadPendingPlacement();
      if (pending && systems.length > 0) {
        const applied = applyPendingPlacement(systems, pending);
        if (!applied.error) {
          systems = applied.systems;
          clearPendingPlacement();
          setPendingName('');
          saveSystems({ v: 1, systems });
          const changed = systems.find((x) => x.id === applied.systemId);
          if (changed) pushSystem({ ...changed, updatedAtMs: Date.now() }).catch(() => {});
          setSyncLine(`“${pending.name}” was placed on a planet in your solar system.`);
        }
      }
      setStore({ v: 1, systems });
      setSyncLine((line) => line || syncStatusLine(result));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  function handleSystemChange(next) {
    const stamped = { ...next, updatedAtMs: Date.now() };
    const nextStore = {
      v: 1,
      systems: store.systems.map((s) => (s.id === stamped.id ? stamped : s)),
    };
    saveSystems(nextStore);
    setStore(nextStore);
    setViewSystem(stamped);
    pushSystem(stamped).then((r) => setSyncLine(syncStatusLine(r))).catch(() => {});
  }

  function handleRemovePlacement(creationId, systemId) {
    const result = removePlacement(store.systems, creationId);
    if (!result.removed) return;
    const nextStore = { v: 1, systems: result.systems };
    saveSystems(nextStore);
    setStore(nextStore);
    const changed = result.systems.find((x) => x.id === systemId);
    if (changed) {
      pushSystem({ ...changed, updatedAtMs: Date.now() }).catch(() => {});
    }
    setSyncLine('Creation removed from its planet. The creation itself is untouched.');
  }

  function copyShare(system) {
    const url = `${window.location.origin}${systemSharePath(system)}`;
    try { navigator.clipboard.writeText(url); setSyncLine(`Share link copied: ${url}`); }
    catch { setSyncLine(`Share link: ${url}`); }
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

        {(createStep || (loaded && store.systems.length === 0)) && (
          <div style={{
            border: '1px solid rgba(255,215,106,0.45)', borderRadius: 14,
            padding: 14, display: 'flex', flexDirection: 'column', gap: 10,
            ...wrapBackground('create-system-plate'),
          }}>
            <strong style={{ fontSize: 16 }}>Create your solar system</strong>
            {pendingName && (
              <div style={{ fontSize: 14 }}>
                “{pendingName}” is waiting — as soon as your system exists,
                it will be placed on one of its planets.
              </div>
            )}
            <div style={{ fontSize: 14, lineHeight: 1.5 }}>
              1 · Pick your star below. 2 · Build a ship at the Venus Port and
              mine helium. 3 · Fly past the hub boundary — the solar suite orb
              appears and your star is born where you stand, wearing the
              texture you picked. Then place World Engine creations on its planets.
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 10,
            }}>
              {STAR_TYPES.map((star) => {
                const tex = starTextureFor(star.id);
                const picked = pickedStar === star.id;
                return (
                  <button
                    key={star.id}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => setPickedStar(star.id)}
                    style={{
                      textAlign: 'center', cursor: 'pointer', color: '#e8f2ff',
                      padding: 10, borderRadius: 12, background: '#0a1224',
                      border: `${picked ? 2 : 1}px solid ${picked ? '#ffd76a' : 'rgba(103,232,249,0.3)'}`,
                      boxShadow: picked ? '0 0 0 2px rgba(255,215,106,0.45)' : 'none',
                    }}
                  >
                    <span aria-hidden="true" style={{
                      display: 'block', width: 64, height: 64, margin: '0 auto',
                      borderRadius: '50%', backgroundColor: star.color,
                      backgroundImage: tex ? `url(${tex.file})` : undefined,
                      backgroundSize: 'cover', backgroundPosition: 'center',
                      boxShadow: 'inset -14px -8px 20px rgba(0,0,0,0.55)',
                    }} />
                    <span style={{ display: 'block', fontWeight: 800, fontSize: 13, marginTop: 8 }}>
                      {tex ? tex.title : star.name}{picked ? ' ✓' : ''}
                    </span>
                    <span style={{ display: 'block', fontSize: 12, opacity: 0.9 }}>
                      {star.heliumCost} helium
                    </span>
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <a href="/" aria-label="Go to the hub to create your system"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                <span aria-hidden="true" style={{
                  width: 56, height: 56, borderRadius: '50%', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 20,
                  border: '2px solid rgba(255,215,106,0.8)', color: '#fff',
                  ...orbFace('solar-orb'),
                }}>☀</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#e8f2ff' }}>Create in hub</span>
              </a>
              <a href="/world-engine/dashboard" aria-label="World Engine builders"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                <span aria-hidden="true" style={{
                  width: 56, height: 56, borderRadius: '50%', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 20,
                  border: '2px solid rgba(0,255,204,0.65)', color: '#fff',
                  ...orbFace('generate-orb'),
                }}>✦</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#e8f2ff' }}>World Engine</span>
              </a>
            </div>
          </div>
        )}

        {loaded && store.systems.length === 0 && !createStep && (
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
                <button type="button" style={chipStyle(false)} onClick={() => copyShare(system)}>
                  Copy share link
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
              {system.planets.map((planet, i) => {
                const arch = archetypeById(planet.archetypeId || planet.kind);
                const placedCreation = planet.worldEngine;
                return (
                  <div key={planet.id} style={{
                    display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                    border: '1px solid rgba(103,232,249,0.22)', borderRadius: 12,
                    padding: '8px 10px', ...wrapBackground('planet-slot-plate'),
                  }}>
                    <span style={{ flex: 1, minWidth: 170, fontSize: 13 }}>
                      Planet {i + 1}{arch ? ` · ${arch.name}` : ''}
                      {placedCreation
                        ? <> — <strong>“{placedCreation.name}”</strong> lives here</>
                        : ' — no creation yet'}
                    </span>
                    {placedCreation ? (
                      <>
                        <a href={placementWalkPath(placedCreation)}
                          aria-label={`Walk ${placedCreation.name}`}
                          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                          <span aria-hidden="true" style={{
                            width: 48, height: 48, borderRadius: '50%', display: 'flex',
                            alignItems: 'center', justifyContent: 'center', fontSize: 17,
                            border: '2px solid rgba(126,231,135,0.8)', color: '#fff',
                            ...orbFace('walk-orb'),
                          }}>🚶</span>
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#e8f2ff' }}>Walk it</span>
                        </a>
                        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                          <button type="button"
                            aria-label={`Remove ${placedCreation.name} from this planet`}
                            onClick={() => handleRemovePlacement(placedCreation.creationId, system.id)}
                            style={{
                              width: 48, height: 48, borderRadius: '50%', cursor: 'pointer',
                              border: '2px solid rgba(255,122,90,0.8)', color: '#fff', fontSize: 17,
                              ...orbFace('remove-orb'),
                            }}>
                            <span aria-hidden="true">↥</span>
                          </button>
                          <span style={{ fontSize: 11, fontWeight: 700 }}>Remove</span>
                        </span>
                      </>
                    ) : (
                      <a href="/world-engine/engine"
                        aria-label="Add a World Engine creation to this planet"
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, textDecoration: 'none' }}>
                        <span aria-hidden="true" style={{
                          width: 48, height: 48, borderRadius: '50%', display: 'flex',
                          alignItems: 'center', justifyContent: 'center', fontSize: 17,
                          border: '2px solid rgba(255,215,106,0.8)', color: '#fff',
                          ...orbFace('solar-orb'),
                        }}>☀</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#e8f2ff' }}>Add creation</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        <div style={{ fontSize: 12, opacity: 0.8 }}>
          {syncLine || 'Systems save to your account; share links work anywhere.'}
        </div>
      </div>

      {viewSystem && (
        <SystemView
          system={viewSystem}
          owner={isSystemOwner(viewSystem, {
            callsign: typeof localStorage !== 'undefined'
              ? localStorage.getItem('nexus_user') : null,
            deviceSystemIds: store.systems.map((s) => s.id),
          })}
          onClose={() => setViewSystem(null)}
          onSystemChange={handleSystemChange}
        />
      )}
    </main>
  );
}
