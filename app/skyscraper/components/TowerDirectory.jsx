'use client';
import React, { useMemo, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { DIRECTORY, floorName, searchDirectory } from '@/lib/skyscraper/tower-directory';
import { groupedRealmFloors, addressEntry } from '@/lib/skyscraper/realm-floors';
import { hallMinimap, hallTheme } from '@/lib/skyscraper/tower-halls';
import { SEARCH_PANEL_TOP_PX } from '@/lib/world/hud-layout';

// Phase 1 anti-trap: lobby directory/search/fast-travel for every
// categorized route. GO = fast-travel to the program itself.
// RIDE = elevator journey to its floor hall. Recent/favourites
// device-local. Only this panel loads — never 336 worlds.
export default function TowerDirectory({ currentFloor, setCurrentFloor, setAnimState }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState(() => { try { return JSON.parse(localStorage.getItem('tower.recent') || '[]'); } catch { return []; } });
  const results = useMemo(() => searchDirectory(q, 80), [q]);
  const go = (e) => {
    const next = [e.route, ...recent.filter((r) => r !== e.route)].slice(0, 6);
    setRecent(next); try { localStorage.setItem('tower.recent', JSON.stringify(next)); } catch {}
    window.location.assign(e.route);
  };
  const ride = (floor) => { setOpen(false); if (floor !== currentFloor) { setCurrentFloor(floor); setAnimState('ELEVATOR_MOVING'); } };
  // 293 realm floors grouped under god planet sections.
  const realmGroups = [{ group: 'Ground', floors: [{ floor: 0, name: 'Arrival Plaza & Lobby', title: 'Arrival Plaza and Lobby', description: 'Welcome in. Start here and choose any floor, realm, or adventure.' }] },
    ...groupedRealmFloors().map((g) => ({ group: `${g.god} section · ${g.floors.length} realm floors`, floors: g.floors })),
    { group: 'Crown', floors: [{ floor: 99, name: 'Eternal Flame', title: 'The Eternal Flame', description: 'Step through the flame and return to the Olympus hub.' }, { floor: 100, name: "Miles' Planet", title: 'Miles Planet', description: 'A special top floor made with love for Miles.' }] }];
  return (<>
    <div style={{ position: 'absolute', top: 186, left: 14, zIndex: 8000 }}>
      <OrbButton fn="map" accent="#ffaa00" size={56} ariaLabel="Tower directory, search every program" onClick={() => setOpen(true)}><OrbLabel>DIRECTORY</OrbLabel></OrbButton>
    </div>
    {currentFloor > 0 && (
      <div aria-label={`Minimap floor ${currentFloor} ${floorName(currentFloor)}`} style={{ position: 'absolute', top: 322, left: 14, zIndex: 8000, width: 72, height: 72, borderRadius: '50%', border: `2px solid ${hallTheme(currentFloor).accent}`, background: 'rgba(5,5,12,0.82)', overflow: 'hidden' }}>
        {hallMinimap(currentFloor).map((pt) => (
          <button key={pt.route} aria-label={`Go to ${pt.name}`} title={pt.name} onClick={() => go(pt)}
            style={{ position: 'absolute', left: `${50 + pt.x * 1.35}%`, top: `${50 + pt.z * 1.35}%`, width: 9, height: 9, borderRadius: '50%', border: 'none', background: hallTheme(currentFloor).accent, transform: 'translate(-50%,-50%)', cursor: 'pointer', padding: 0 }} />
        ))}
        <div style={{ position: 'absolute', bottom: 7, width: '100%', textAlign: 'center', color: '#fff', fontSize: 9, letterSpacing: 1 }}>F{currentFloor} MAP</div>
      </div>)}
    {currentFloor > 0 && (
      <div style={{ position: 'absolute', top: 406, left: 14, zIndex: 8000 }}>
        <OrbButton fn="home" accent="#39ff14" size={56} ariaLabel="Return to lobby" onClick={() => ride(0)}><OrbLabel>LOBBY</OrbLabel></OrbButton>
      </div>)}
    {open && (
      <div style={{ position: 'fixed', top: `calc(env(safe-area-inset-top, 0px) + ${SEARCH_PANEL_TOP_PX}px)`, left: '50%', transform: 'translateX(-50%)', width: 'min(94vw,520px)', height: 'min(calc(100dvh - 140px),680px)', zIndex: 9000, border: '2px solid #ffaa00', borderRadius: 12, background: 'rgba(10,6,0,0.96)', display: 'flex', flexDirection: 'column', padding: 16, color: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, color: '#ffaa00', letterSpacing: 3, fontSize: 18 }}>TOWER DIRECTORY</h2>
          <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Close directory" onClick={() => setOpen(false)}><OrbLabel>CLOSE</OrbLabel></OrbButton>
        </div>
        <p style={{ color: '#c9b48a', fontSize: 12, margin: '6px 0' }}>293 realm floors, one per realm, grouped by god section. {DIRECTORY.length} programs addressed. GO fast-travels. RIDE takes the elevator to its realm floor. Hub portal lives inside the Eternal Flame.</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any program…" aria-label="Search programs"
          style={{ width: '100%', padding: 12, borderRadius: 999, border: '1px solid #ffaa00', background: '#000', color: '#fff', fontSize: 16 }} />
        {!q && recent.length > 0 && <div style={{ fontSize: 12, color: '#88a0b5', marginTop: 8 }}>Recent: {recent.join(' · ')}</div>}
        <div style={{ overflowY: 'auto', flex: 1, marginTop: 10 }}>
          {!q && realmGroups.map(({ group, floors }) => (
            <div key={group}>
              <div style={{ color: '#ffaa00', letterSpacing: 2, fontSize: 12, margin: '14px 0 6px' }}>{group.toUpperCase()}</div>
              {floors.map((f) => (
                <div key={f.floor} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div><b>{f.title || f.name}</b>{f.floor === currentFloor ? ' · YOU ARE HERE' : ''}</div>
                    <div style={{ color: '#c9b48a', fontSize: 12, lineHeight: 1.35 }}>{f.description}</div>
                    <div style={{ color: '#88a0b5', fontSize: 11 }}>{f.name}{f.route ? ` · ${f.route}` : ''}</div>
                  </div>
                  <OrbButton fn="orbit" accent="#00ffff" size={48} ariaLabel={`Ride elevator to ${f.name}`} onClick={() => ride(f.floor)}><OrbLabel>RIDE</OrbLabel></OrbButton>
                </div>))}
            </div>))}
          {q && results.map((e) => (
            <div key={e.route} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.name}</div>
                <div style={{ color: '#c9b48a', fontSize: 12, lineHeight: 1.35 }}>{addressEntry(e).realmTitle} — {addressEntry(e).realmDescription}</div>
                <div style={{ color: '#88a0b5', fontSize: 12 }}>{addressEntry(e).address} · {e.type} · {e.route}</div>
              </div>
              <OrbButton fn="portal" accent="#39ff14" size={48} ariaLabel={`Go to ${e.name}`} onClick={() => go(e)}><OrbLabel>GO</OrbLabel></OrbButton>
              <OrbButton fn="orbit" accent="#00ffff" size={48} ariaLabel={`Ride to ${addressEntry(e).address}`} onClick={() => ride(addressEntry(e).realmFloor)}><OrbLabel>RIDE</OrbLabel></OrbButton>
            </div>))}
          {q && results.length === 0 && <p style={{ color: '#88a0b5' }}>No program matches “{q}”. Try a world, tool, or god name.</p>}
        </div>
      </div>)}
  </>);
}
