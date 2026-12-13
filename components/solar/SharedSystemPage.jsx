'use client';
// components/solar/SharedSystemPage.jsx
// THE SHARE-LINK LANDING (Solar Suite Round 3; plan §9).
// Opening /systems/<id>?at=<x,y,z> loads the system from the
// server by its ID and arrives like fast travel: the visitor
// parks at the system's edge, never at the owner's port. Falls
// back to this device's cache when the server cannot answer, and
// says so plainly. Bookmarking the visited system is one tap
// (bookmarks stay device-local, plan §9).

import { useEffect, useState } from 'react';
import { SystemView } from './SolarSuite';
import {
  loadSystems, saveSystems, loadBookmarks, saveBookmarks, addBookmark,
  bookmarkFor, encodeCoordinates,
} from '@/lib/solar/systems';
import { fetchSharedSystem, pushSystem } from '@/lib/solar/sync-client';
import { isSystemOwner } from '@/lib/solar/bases';
import { travelPlan } from '@/lib/solar/sync';
import { starById } from '@/lib/solar/stars';

const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '8px 14px',
  fontSize: 14, cursor: 'pointer',
});

export default function SharedSystemPage({ systemId }) {
  const [state, setState] = useState({ kind: 'loading' });
  const [viewing, setViewing] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await fetchSharedSystem(systemId);
      if (cancelled) return;
      if (result.status === 'ok') {
        setState({ kind: 'ready', system: result.system, source: 'server' });
        return;
      }
      const cached = loadSystems().systems.find((s) => s.id === systemId);
      if (cached) {
        setState({ kind: 'ready', system: cached, source: 'device' });
        return;
      }
      if (result.status === 'pending') {
        setState({
          kind: 'pending',
          message: 'Solar system storage is not live on the server yet, so this link cannot load its system here. The system itself is safe with its owner.',
        });
        return;
      }
      setState({
        kind: 'missing',
        message: result.message || 'No system with that link exists yet.',
      });
    })();
    return () => { cancelled = true; };
  }, [systemId]);

  const system = state.kind === 'ready' ? state.system : null;
  const star = system ? starById(system.stars[0] && system.stars[0].type) : null;
  const plan = system ? travelPlan(system) : null;

  return (
    <main style={{
      minHeight: '100dvh', background: '#04060e', color: '#e8f2ff',
      padding: 'max(1rem, env(safe-area-inset-top)) 1rem calc(env(safe-area-inset-bottom, 0px) + 1.5rem)',
    }}>
      <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1, margin: 0 }}>
              {system ? `${star ? star.name : 'Star'} SYSTEM` : 'SOLAR SYSTEM'}
            </h1>
            <div style={{ fontSize: 13, opacity: 0.9 }}>
              {system
                ? `${encodeCoordinates(system.coordinates)} · ${system.ringCount || 1} ring${(system.ringCount || 1) === 1 ? '' : 's'} · ${system.planets.length} planet${system.planets.length === 1 ? '' : 's'}`
                : 'A system someone created in Olympus.'}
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

        {state.kind === 'loading' && (
          <div role="status" style={{ fontSize: 15 }}>Loading this system…</div>
        )}

        {(state.kind === 'pending' || state.kind === 'missing') && (
          <div style={{
            border: '1px solid rgba(103,232,249,0.35)', borderRadius: 14,
            background: 'rgba(10,18,36,0.85)', padding: 14, fontSize: 15,
          }}>
            {state.message}
          </div>
        )}

        {system && (
          <div style={{
            border: '1px solid rgba(103,232,249,0.35)', borderRadius: 14,
            background: 'rgba(10,18,36,0.85)', padding: 14,
            display: 'flex', flexDirection: 'column', gap: 10,
          }}>
            <div style={{ fontSize: 15 }}>
              You arrive like fast travel: your ship parks at the edge of this
              system{plan ? `, ${plan.parkDistance} units out` : ''}, and you fly in from there.
              Visitors park at the edge — the port inside is the owner&apos;s.
            </div>
            {state.source === 'device' && (
              <div style={{ fontSize: 13, opacity: 0.9 }}>
                Loaded from this device&apos;s copy — the server could not be reached.
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" style={chipStyle(true)} onClick={() => setViewing(true)}>
                Enter this system
              </button>
              <button
                type="button"
                style={chipStyle(false)}
                disabled={bookmarked}
                onClick={() => {
                  const next = addBookmark(loadBookmarks(), bookmarkFor(system));
                  saveBookmarks(next);
                  setBookmarked(true);
                }}
              >
                {bookmarked ? 'Bookmarked ✓' : 'Bookmark this system'}
              </button>
            </div>
          </div>
        )}
      </div>

      {viewing && system && (
        <SystemView
          system={system}
          owner={isSystemOwner(system, {
            callsign: typeof localStorage !== 'undefined'
              ? localStorage.getItem('nexus_user') : null,
            deviceSystemIds: loadSystems().systems.map((s) => s.id),
          })}
          onClose={() => setViewing(false)}
          onSystemChange={(next) => {
            // Only the owner's own device copy persists (helium
            // collection, base state); a visitor's view never
            // writes the owner's system.
            const store = loadSystems();
            if (!store.systems.some((s) => s.id === next.id)) return;
            const stamped = { ...next, updatedAtMs: Date.now() };
            saveSystems({
              v: 1,
              systems: store.systems.map((s) => (s.id === stamped.id ? stamped : s)),
            });
            pushSystem(stamped).catch(() => {});
          }}
        />
      )}
    </main>
  );
}
