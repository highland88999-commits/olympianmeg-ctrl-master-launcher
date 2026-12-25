'use client';
import React from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import FloorDirectory from './FloorDirectory';

// Main elevator menu (Merlin Dec 25 2026): pressing the
// elevator button opens the FLOOR DIRECTORY — one god
// planet centred in a vertical carousel, the planets are
// the floors. Tapping the centred planet rides the
// elevator to that planet (centre of its platform).
// Ground / Eternal Flame 99 / Miles' Planet 100 ride as
// special floors. CLOSE steps back out; SKIP ends a ride.
export default function FloorMenu({
    animState, setAnimState, currentFloor, setCurrentFloor,
    chosenGod = null, pendingPlanet = null, onRidePlanet, onSkipRide,
}) {
    if (pendingPlanet) {
        return (
            <div style={{ position: 'fixed', bottom: 168, left: '50%', transform: 'translateX(-50%)', zIndex: 9000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div role="status" style={{ background: 'rgba(0,15,30,0.9)', border: `1px solid ${pendingPlanet.accent}`, borderRadius: 999, padding: '7px 16px', color: '#fff', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'nowrap' }}>
                    ELEVATOR · RIDING TO THE {pendingPlanet.god.toUpperCase()} PLANET
                </div>
                <OrbButton fn="orbit" accent="#00ffff" size={56} ariaLabel="Skip elevator ride" onClick={onSkipRide}>
                    <OrbLabel>SKIP</OrbLabel>
                </OrbButton>
            </div>
        );
    }
    if (animState === 'ELEVATOR_MOVING') {
        return (
            <div style={{ position: 'fixed', bottom: 168, left: '50%', transform: 'translateX(-50%)', zIndex: 9000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div role="status" style={{ background: 'rgba(0,15,30,0.9)', border: '1px solid #00ffff', borderRadius: 999, padding: '7px 16px', color: '#00ffff', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'nowrap' }}>
                    ELEVATOR · {currentFloor === 0 ? 'GROUND' : 'RIDING'}
                </div>
            </div>
        );
    }
    if (animState === 'ELEVATOR_SCENE') {
        return (
            <div style={{ position: 'fixed', bottom: 168, left: '50%', transform: 'translateX(-50%)', zIndex: 9000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div role="status" style={{ background: 'rgba(0,15,30,0.9)', border: '1px solid #00ffff', borderRadius: 999, padding: '7px 16px', color: '#00ffff', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'nowrap' }}>
                    ELEVATOR · PRESSING THE BUTTON
                </div>
            </div>
        );
    }
    if (animState !== 'UI_ACTIVE') return null;

    const rideFloor = (floorNum) => {
        if (floorNum === currentFloor) { setAnimState('PUSHING_OUT'); return; }
        setCurrentFloor(floorNum);
        setAnimState('ELEVATOR_MOVING');
    };

    return (
        <FloorDirectory
            initialGod={chosenGod}
            onRidePlanet={onRidePlanet}
            onRideFloor={rideFloor}
            onClose={() => setAnimState('PUSHING_OUT')}
        />
    );
}
