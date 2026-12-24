'use client';
import React, { useMemo, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { searchDestinations } from '@/lib/skyscraper/elevator';
import { SEARCH_PANEL_TOP_PX } from '@/lib/world/hud-layout';

// Phase 1 elevator picker: grouped destinations, search inside
// picker, current marked, under-construction labelled, CLOSE
// cancels, SKIP orb during ride. GROUND always first group.
export default function FloorMenu({ animState, setAnimState, currentFloor, setCurrentFloor }) {
    const [q, setQ] = useState('');
    const destinations = useMemo(() => searchDestinations(q, currentFloor), [q, currentFloor]);
    const groups = useMemo(() => {
        const g = {};
        destinations.forEach((d) => { (g[d.group] = g[d.group] || []).push(d); });
        return Object.entries(g);
    }, [destinations]);

    if (animState === 'ELEVATOR_MOVING') {
        return (
            <div style={{ position: 'fixed', bottom: 168, left: '50%', transform: 'translateX(-50%)', zIndex: 9000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div role="status" style={{ background: 'rgba(0,15,30,0.9)', border: '1px solid #00ffff', borderRadius: 999, padding: '7px 16px', color: '#00ffff', fontSize: 12, fontWeight: 'bold', letterSpacing: 2, whiteSpace: 'nowrap' }}>
                    ELEVATOR · {currentFloor === 0 ? 'GROUND' : 'REALM FLOOR'}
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

    const selectFloor = (floorNum) => {
        if (floorNum === currentFloor) return;
        setCurrentFloor(floorNum);
        setAnimState('ELEVATOR_MOVING');
    };

    return (
        <div style={{ position: 'fixed', top: `calc(env(safe-area-inset-top, 0px) + ${SEARCH_PANEL_TOP_PX}px)`, left: '50%', transform: 'translateX(-50%)', width: 'min(360px, 92vw)', height: 'min(560px, calc(100dvh - 140px))', border: '2px solid #00ffff', boxShadow: '0 0 25px rgba(0,255,255,0.6)', borderRadius: 12, display: 'flex', flexDirection: 'column', background: 'rgba(0,15,30,0.94)', zIndex: 9000, pointerEvents: 'auto', overflow: 'hidden', padding: 14 }}>
            <h2 style={{ textAlign: 'center', color: '#00ffff', margin: '4px 0', fontSize: 20, letterSpacing: 3 }}>SELECT DESTINATION</h2>
            <div style={{ textAlign: 'center', color: '#88a0b5', fontSize: 12, letterSpacing: 2 }}>
                {currentFloor === 0 ? 'YOU ARE ON THE GROUND' : '297 REALM FLOORS · GROUPED BY GOD SECTION'}
            </div>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search realms, god sections, worlds…" aria-label="Search destinations"
                style={{ width: '100%', padding: 11, marginTop: 10, borderRadius: 999, border: '1px solid #00ffff', background: '#000', color: '#fff', fontSize: 16 }} />
            <div style={{ flexGrow: 1, overflowY: 'auto', marginTop: 8 }}>
                {groups.map(([group, list]) => (
                    <div key={group}>
                        <div style={{ color: '#ffaa00', letterSpacing: 2, fontSize: 12, margin: '12px 0 4px' }}>{group.toUpperCase()}</div>
                        {list.map((d) => (
                            <div key={d.floor} onClick={() => selectFloor(d.floor)} aria-disabled={d.current}
                                style={{ padding: '13px 10px', textAlign: 'center', fontSize: 14, lineHeight: 1.35, minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', overflowWrap: 'anywhere', cursor: d.current ? 'default' : 'pointer', color: d.current ? '#39ff14' : '#fff', borderBottom: '1px solid rgba(255,255,255,0.1)', background: d.current ? 'rgba(57,255,20,0.12)' : 'rgba(0,0,0,0.4)' }}>
                                <span>
                                    <span style={{ display: 'block', fontWeight: 'bold' }}>{d.title || d.name}{d.current ? ' · YOU ARE HERE' : ''}</span>
                                    <span style={{ display: 'block', color: '#a8c8dc', fontSize: 12, marginTop: 3 }}>{d.description}</span>
                                    <span style={{ display: 'block', color: '#88a0b5', fontSize: 11, marginTop: 2 }}>{d.name}{d.route ? ` · ${d.route}` : ''}</span>
                                </span>
                            </div>
                        ))}
                    </div>
                ))}
                {destinations.length === 0 && <p style={{ color: '#88a0b5', textAlign: 'center' }}>No realm matches “{q}”.</p>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10 }}>
                <OrbButton fn="close" accent="#ff00ff" size={56} ariaLabel="Cancel elevator, step back out" onClick={() => setAnimState('PUSHING_OUT')}>
                    <OrbLabel>CLOSE</OrbLabel>
                </OrbButton>
            </div>
        </div>
    );
}
