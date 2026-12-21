'use client';
import { useState, useEffect, useRef } from 'react';
import { NEXUS_WHEEL, WHEEL_LAYOUT, wheelPoint } from '@/lib/skyscraper/nexus-wheel';

// Nexus wheel: Hub + predominant applications, half paid (labelled
// with exact price/status), Trifold news and Auction House included.
// Labels are full names beneath each disc, counter-rotated so they
// stay upright while the ring turns; the open wheel centres above
// the joystick band, clear of OFF/FREE orbs.
export default function RadialMenu() {
    const [isClient, setIsClient] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [rotation, setRotation] = useState(0);
    const ringDrag = useRef({ dragging: false, startAngle: 0, moved: false });
    const centre = useRef({ x: 195, y: 320 });

    useEffect(() => { setIsClient(true); }, []);
    if (!isClient) return null;

    const open = () => {
        centre.current = { x: window.innerWidth / 2, y: Math.max(240, window.innerHeight / 2 - 40) };
        setIsOpen(true);
    };
    const go = (item) => {
        if (ringDrag.current.moved) return;
        setIsOpen(false);
        window.location.assign(item.route);
    };
    const ringDown = (e) => {
        const c = centre.current;
        ringDrag.current = { dragging: true, moved: false, startAngle: Math.atan2(e.clientY - c.y, e.clientX - c.x) - rotation };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const ringMove = (e) => {
        const d = ringDrag.current;
        if (!d.dragging) return;
        const c = centre.current;
        const a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
        if (Math.abs(a - d.startAngle - rotation) > 0.02) d.moved = true;
        setRotation(a - d.startAngle);
    };
    const ringUp = () => { ringDrag.current.dragging = false; setTimeout(() => { ringDrag.current.moved = false; }, 50); };

    if (!isOpen) {
        return (
            <button type="button" aria-label="Open Nexus wheel" onClick={open} style={{
                position: 'fixed', left: 14, bottom: 152, width: 76, height: 76, borderRadius: '50%',
                background: '#000', border: '3px solid #d4af37', color: '#d4af37', fontWeight: 'bold',
                fontSize: 13, letterSpacing: 2, zIndex: 3000, cursor: 'pointer',
                boxShadow: '0 0 30px rgba(212,175,55,.55), inset 0 0 18px rgba(106,13,173,.9)',
            }}>NEXUS</button>
        );
    }

    const c = centre.current;
    const { disc, labelWidth } = WHEEL_LAYOUT;
    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: 'rgba(2,4,12,.72)', touchAction: 'none' }}
            onPointerDown={ringDown} onPointerMove={ringMove} onPointerUp={ringUp} onPointerCancel={ringUp}>
            {NEXUS_WHEEL.map((item, i) => {
                const p = wheelPoint(i, NEXUS_WHEEL.length, rotation);
                return (
                    <div key={item.route} style={{
                        position: 'absolute', left: c.x + p.x, top: c.y + p.y,
                        transform: 'translate(-50%,-50%)', width: labelWidth,
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                    }}>
                        <button type="button" aria-label={`${item.name} — ${item.price}`}
                            onPointerDown={(e) => e.stopPropagation()} onClick={() => go(item)}
                            style={{
                                width: disc, height: disc, borderRadius: '50%', cursor: 'pointer',
                                background: 'radial-gradient(circle at 35% 30%, #1c2440, #050505 72%)',
                                border: `2px solid ${item.accent}`, color: item.accent, fontSize: 26,
                                boxShadow: `0 0 18px ${item.accent}55, inset 0 0 14px ${item.accent}33`,
                            }}>{item.icon}</button>
                        <div style={{
                            color: '#fff', fontSize: 11, fontWeight: 700, textAlign: 'center', lineHeight: 1.15,
                            textShadow: '0 1px 4px #000', pointerEvents: 'none',
                        }}>{item.name}</div>
                        <div style={{
                            color: item.paid ? '#ffd166' : '#7bed9f', fontSize: 9, fontWeight: 700,
                            textAlign: 'center', lineHeight: 1.15, pointerEvents: 'none',
                            background: 'rgba(0,10,20,.88)', border: `1px solid ${item.paid ? '#ffd16688' : '#7bed9f88'}`,
                            borderRadius: 999, padding: '2px 7px', maxWidth: labelWidth,
                        }}>{item.price}</div>
                    </div>
                );
            })}
            <button type="button" aria-label="Close Nexus wheel" onClick={() => setIsOpen(false)}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                    position: 'absolute', left: c.x, top: c.y, transform: 'translate(-50%,-50%)',
                    width: 84, height: 84, borderRadius: '50%', background: '#000',
                    border: '3px solid #d4af37', color: '#d4af37', fontWeight: 'bold', fontSize: 13,
                    letterSpacing: 2, cursor: 'pointer',
                    boxShadow: '0 0 35px rgba(212,175,55,.6), inset 0 0 20px rgba(106,13,173,.9)',
                }}>NEXUS</button>
            <div style={{
                position: 'absolute', left: 0, right: 0, top: c.y + WHEEL_LAYOUT.radius + 92,
                textAlign: 'center', color: '#cfd8ff', fontSize: 11, pointerEvents: 'none',
                textShadow: '0 1px 4px #000',
            }}>Drag to turn the wheel · tap an orb to go · centre closes</div>
        </div>
    );
}
