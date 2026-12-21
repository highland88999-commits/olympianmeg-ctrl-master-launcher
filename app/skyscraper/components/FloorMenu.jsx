'use client';
import React, { useMemo } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { elevatorDestinations } from '@/lib/skyscraper/elevator';

// Elevator destination menu. Merlin Dec 20 2026: "Is the elevator
// working?" The ride worked, but this menu trapped the rider —
// no GROUND destination and no cancel, so once in, the only way
// out was another floor. Now: GROUND first, current floor marked,
// CLOSE orb cancels back out to the floor you called from.
export default function FloorMenu({ animState, setAnimState, currentFloor, setCurrentFloor }) {
    const destinations = useMemo(
        () => elevatorDestinations(currentFloor),
        [currentFloor]
    );

    if (animState !== 'UI_ACTIVE') return null;

    const selectFloor = (floorNum) => {
        if (floorNum === currentFloor) return;
        // Swap the pocket universe in the background, then warp.
        setCurrentFloor(floorNum);
        setAnimState('ELEVATOR_MOVING');
    };

    const cancel = () => setAnimState('PUSHING_OUT');

    return (
        <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 'min(340px, 85vw)', height: 'min(520px, 70vh)', border: '2px solid #00ffff', boxShadow: '0 0 25px rgba(0, 255, 255, 0.6), inset 0 0 15px rgba(0, 255, 255, 0.3)', borderRadius: '12px', display: 'flex', flexDirection: 'column', background: 'rgba(0, 15, 30, 0.92)', zIndex: 6000, pointerEvents: 'auto', overflow: 'hidden' }}>
            <h2 style={{ textAlign: 'center', color: '#00ffff', margin: '18px 0 4px 0', fontSize: '22px', letterSpacing: '3px', textShadow: '0 0 10px #00ffff' }}>
                SELECT DESTINATION
            </h2>
            <div style={{ textAlign: 'center', color: '#88a0b5', fontSize: '12px', letterSpacing: '2px', marginBottom: '8px' }}>
                {currentFloor === 0 ? 'YOU ARE ON THE GROUND' : `YOU ARE ON FLOOR ${currentFloor}`}
            </div>

            <ul style={{ flexGrow: 1, overflowY: 'auto', margin: '6px 12px 10px 12px', padding: 0, listStyle: 'none', borderTop: '1px solid rgba(0, 255, 255, 0.4)', borderBottom: '1px solid rgba(0, 255, 255, 0.4)', transform: 'translateZ(0)' }}>
                {destinations.map((d) => (
                    <li
                        key={d.floor}
                        onClick={() => selectFloor(d.floor)}
                        aria-disabled={d.current}
                        style={{
                            padding: '14px', textAlign: 'center', fontSize: '17px',
                            cursor: d.current ? 'default' : 'pointer',
                            color: d.current ? '#39ff14' : (d.built ? '#fff' : '#88a0b5'),
                            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                            background: d.current ? 'rgba(57,255,20,0.12)' : 'rgba(0, 0, 0, 0.4)',
                        }}
                    >
                        {d.label}{d.current ? ' · YOU ARE HERE' : ''}
                    </li>
                ))}
            </ul>

            <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0 14px 0' }}>
                <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Cancel elevator, step back out" onClick={cancel}>
                    <OrbLabel>CLOSE</OrbLabel>
                </OrbButton>
            </div>
        </div>
    );
}
