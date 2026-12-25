'use client';
import React, { useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import FloorDirectory from './FloorDirectory';
import { floorName } from '@/lib/skyscraper/tower-directory';
import { hallMinimap, hallTheme } from '@/lib/skyscraper/tower-halls';

// DIRECTORY button (Merlin Dec 25 2026): opens the same
// FLOOR DIRECTORY the elevator button opens — one god
// planet centred in a vertical carousel, search across
// every program, Ground / Flame 99 / Miles 100 specials.
// One directory, two doors. Minimap + LOBBY orb unchanged.
export default function TowerDirectory({
  currentFloor, setCurrentFloor, setAnimState,
  chosenGod = null, onRidePlanet,
}) {
  const [open, setOpen] = useState(false);
  const go = (route) => window.location.assign(route);
  const ride = (floor) => {
    setOpen(false);
    if (floor !== currentFloor) { setCurrentFloor(floor); setAnimState('ELEVATOR_MOVING'); }
  };
  return (<>
    <div style={{ position: 'absolute', top: 186, left: 14, zIndex: 8000 }}>
      <OrbButton fn="map" accent="#ffaa00" size={56} ariaLabel="Floor directory, god planets and search every program" onClick={() => setOpen(true)}><OrbLabel>DIRECTORY</OrbLabel></OrbButton>
    </div>
    {currentFloor > 0 && (
      <div aria-label={`Minimap floor ${currentFloor} ${floorName(currentFloor)}`} style={{ position: 'absolute', top: 322, left: 14, zIndex: 8000, width: 72, height: 72, borderRadius: '50%', border: `2px solid ${hallTheme(currentFloor).accent}`, background: 'rgba(5,5,12,0.82)', overflow: 'hidden' }}>
        {hallMinimap(currentFloor).map((pt) => (
          <button key={pt.route} aria-label={`Go to ${pt.name}`} title={pt.name} onClick={() => go(pt.route)}
            style={{ position: 'absolute', left: `${50 + pt.x * 1.35}%`, top: `${50 + pt.z * 1.35}%`, width: 9, height: 9, borderRadius: '50%', border: 'none', background: hallTheme(currentFloor).accent, transform: 'translate(-50%,-50%)', cursor: 'pointer', padding: 0 }} />
        ))}
        <div style={{ position: 'absolute', bottom: 7, width: '100%', textAlign: 'center', color: '#fff', fontSize: 9, letterSpacing: 1 }}>F{currentFloor} MAP</div>
      </div>)}
    {currentFloor > 0 && (
      <div style={{ position: 'absolute', top: 406, left: 14, zIndex: 8000 }}>
        <OrbButton fn="home" accent="#39ff14" size={56} ariaLabel="Return to lobby" onClick={() => ride(0)}><OrbLabel>LOBBY</OrbLabel></OrbButton>
      </div>)}
    {open && (
      <FloorDirectory
        initialGod={chosenGod}
        onRidePlanet={(planet) => { setOpen(false); onRidePlanet(planet); }}
        onRideFloor={ride}
        onClose={() => setOpen(false)}
      />
    )}
  </>);
}
