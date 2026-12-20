// Add to Solar System orb (Merlin, Dec 19, 2026).
//
// In solar-system context "Add to Hub" becomes "Add to Solar
// System". Merlin's three states, exact:
//   - no solar system yet: the orb takes the user to the step
//     they need to complete (create system / pick your star at
//     /solar-suite?create=star) and the creation is held pending,
//     so it lands on a planet as soon as a system exists;
//   - exactly one system: add to that system (planet slot
//     picker when the system has more than one planet);
//   - more than one system: a dropdown of their systems to pick
//     which one the creation goes to, then the planet slot.
// Placement persists on the planet record (device + account sync
// via lib/solar/sync-client.js). Already placed creations show
// where they live, with Move (re-place) and Remove.
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadSystems, saveSystems, encodeCoordinates } from '@/lib/solar/systems';
import { starById } from '@/lib/solar/stars';
import { archetypeById } from '@/lib/solar/planets';
import {
  addToSolarState, placeCreation, removePlacement,
  placementForCreation, savePendingPlacement,
} from '@/lib/solar/world-placements';
import { syncSystems, pushSystem } from '@/lib/solar/sync-client';
import { wrapBackground, orbFace } from '@/lib/world-engine/wraps';

function systemLabel(system) {
  const star = starById(system.stars && system.stars[0] && system.stars[0].type);
  return `${star ? star.name : 'Star'} system · ${encodeCoordinates(system.coordinates)}`;
}

function planetLabel(planet, index) {
  const arch = archetypeById(planet.archetypeId || planet.kind);
  const base = `Planet ${index + 1}${arch ? ` · ${arch.name}` : ''}`;
  return planet.worldEngine ? `${base} (has ${planet.worldEngine.name})` : base;
}

export default function AddToSolarSystemButton({ item }) {
  const router = useRouter();
  const [systems, setSystems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [systemId, setSystemId] = useState('');
  const [planetId, setPlanetId] = useState('');
  const [note, setNote] = useState('');

  const creationId = item && item.id ? String(item.id) : '';

  useEffect(() => {
    setSystems(loadSystems().systems);
    setLoaded(true);
    let cancelled = false;
    syncSystems().then((result) => {
      if (!cancelled && result && Array.isArray(result.systems)) {
        setSystems(result.systems);
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const placed = placementForCreation(systems, creationId);
  const { state } = addToSolarState(systems);
  const chosenSystem = systems.find((s) => s.id === systemId)
    || (state === 'one' ? systems[0] : null);

  function persist(nextSystems, changedSystemId) {
    saveSystems({ v: 1, systems: nextSystems });
    setSystems(nextSystems);
    const changed = nextSystems.find((s) => s.id === changedSystemId);
    if (changed) {
      pushSystem({ ...changed, updatedAtMs: Date.now() }).catch(() => {});
    }
  }

  function handleOrb() {
    if (!creationId || !loaded) return;
    if (state === 'none') {
      // No system yet: hold the creation and go to the step that
      // needs completing — create your system, pick your star.
      savePendingPlacement(item);
      router.push('/solar-suite?create=star');
      return;
    }
    setOpen((v) => !v);
    setNote('');
    if (state === 'one') setSystemId(systems[0].id);
  }

  function handlePlace() {
    const target = chosenSystem;
    if (!target) { setNote('Pick which solar system first.'); return; }
    const result = placeCreation(systems, {
      systemId: target.id,
      planetId: planetId || undefined,
      creation: item,
    });
    if (result.error === 'no-free-planet') {
      setNote('Every planet in that system already has a creation. Pick a planet to replace, or remove one first.');
      return;
    }
    if (result.error) { setNote('That placement did not work. Try again.'); return; }
    persist(result.systems, result.systemId);
    setNote(`Placed on a planet in your ${systemLabel(target)}. Enter that planet to walk it.`);
    setOpen(false);
  }

  function handleRemove() {
    const result = removePlacement(systems, creationId);
    if (result.removed) {
      persist(result.systems, placed ? placed.systemId : '');
      setNote('Removed from its planet. The creation itself is untouched.');
    }
    setOpen(false);
  }

  const orbLabel = !loaded
    ? 'Solar'
    : placed
      ? 'On planet'
      : 'Solar';

  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative' }}>
      <button
        type="button"
        onClick={handleOrb}
        disabled={!creationId}
        aria-expanded={open}
        title={placed
          ? 'This creation lives on a planet in your solar system. Tap to move or remove it.'
          : state === 'none'
            ? 'Create your solar system first — this creation will be placed on a planet when it exists.'
            : 'Add this creation to a planet in your solar system.'}
        style={{
          width: 56, height: 56, borderRadius: '50%', cursor: 'pointer',
          border: `2px solid ${placed ? '#7ee787' : 'rgba(255,215,106,0.75)'}`,
          color: '#fff', fontSize: 20, display: 'flex', alignItems: 'center',
          justifyContent: 'center', ...orbFace('solar-orb'),
        }}
      >
        <span aria-hidden="true">☀</span>
      </button>
      <span style={{
        fontSize: 11, fontWeight: 700, letterSpacing: 0.4, color: '#e8f2ff',
        background: 'rgba(3,6,10,0.85)', borderRadius: 999, padding: '2px 8px',
        whiteSpace: 'nowrap',
      }}>
        {placed ? 'On planet' : 'Add to Solar System'}
      </span>

      {open && state !== 'none' && (
        <span
          role="dialog"
          aria-label="Add to Solar System"
          style={{
            position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 60,
            width: 'min(320px, calc(100vw - 24px))', borderRadius: 14,
            border: '1px solid rgba(255,215,106,0.45)', padding: 14,
            display: 'flex', flexDirection: 'column', gap: 10,
            color: '#e8f2ff', textAlign: 'left',
            ...wrapBackground('solar-placement-plate'),
          }}
        >
          <strong style={{ fontSize: 14 }}>Add to Solar System</strong>
          {placed && (
            <span style={{ fontSize: 13 }}>
              This creation already lives on a planet. Placing it again moves it.
            </span>
          )}
          {state === 'many' && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              Which solar system?
              <select
                value={systemId}
                onChange={(e) => { setSystemId(e.target.value); setPlanetId(''); }}
                style={{
                  width: '100%', minHeight: 44, borderRadius: 10, padding: '8px 10px',
                  background: '#0a1224', color: '#e8f2ff',
                  border: '1px solid rgba(103,232,249,0.45)', fontSize: 14,
                }}
              >
                <option value="">Choose a system…</option>
                {systems.map((s) => (
                  <option key={s.id} value={s.id}>{systemLabel(s)}</option>
                ))}
              </select>
            </label>
          )}
          {state === 'one' && (
            <span style={{ fontSize: 13 }}>Your system: {systemLabel(systems[0])}</span>
          )}
          {chosenSystem && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              Which planet?
              <select
                value={planetId}
                onChange={(e) => setPlanetId(e.target.value)}
                style={{
                  width: '100%', minHeight: 44, borderRadius: 10, padding: '8px 10px',
                  background: '#0a1224', color: '#e8f2ff',
                  border: '1px solid rgba(103,232,249,0.45)', fontSize: 14,
                }}
              >
                <option value="">First free planet</option>
                {(chosenSystem.planets || []).map((p, i) => (
                  <option key={p.id} value={p.id}>{planetLabel(p, i)}</option>
                ))}
              </select>
            </label>
          )}
          {note && <span style={{ fontSize: 13 }}>{note}</span>}
          <span style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                onClick={handlePlace}
                style={{
                  width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                  border: '2px solid rgba(255,215,106,0.8)', color: '#fff', fontSize: 18,
                  ...orbFace('solar-orb'),
                }}
              >
                <span aria-hidden="true">☀</span>
              </button>
              <span style={{ fontSize: 11, fontWeight: 700 }}>Place it</span>
            </span>
            {placed && (
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <button
                  type="button"
                  onClick={handleRemove}
                  style={{
                    width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                    border: '2px solid rgba(255,122,90,0.8)', color: '#fff', fontSize: 18,
                    ...orbFace('remove-orb'),
                  }}
                >
                  <span aria-hidden="true">↥</span>
                </button>
                <span style={{ fontSize: 11, fontWeight: 700 }}>Remove</span>
              </span>
            )}
          </span>
        </span>
      )}
      {note && !open && (
        <span style={{
          fontSize: 12, color: '#e8f2ff', background: 'rgba(3,6,10,0.9)',
          borderRadius: 10, padding: '6px 10px', maxWidth: 280, textAlign: 'center',
        }}>
          {note}
        </span>
      )}
    </span>
  );
}
