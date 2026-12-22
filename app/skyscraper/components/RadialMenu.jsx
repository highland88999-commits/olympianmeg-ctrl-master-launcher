'use client';
import { useState, useEffect, useRef } from 'react';
import { NEXUS_WHEEL, WHEEL_LAYOUT, wheelPoint } from '@/lib/skyscraper/nexus-wheel';
import { texturePath } from '@/lib/textures/catalog';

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
        if (ringDrag.current.dragging) return; // pointer ownership
        const c = centre.current;
        ringDrag.current = { dragging: true, pointerId: e.pointerId, moved: false, startAngle: Math.atan2(e.clientY - c.y, e.clientX - c.x) - rotation };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const ringMove = (e) => {
        const d = ringDrag.current;
        if (!d.dragging || e.pointerId !== d.pointerId) return;
        const c = centre.current;
        const a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
        if (Math.abs(a - d.startAngle - rotation) > 0.02) d.moved = true;
        setRotation(a - d.startAngle);
    };
    const ringUp = (e) => { if (e && ringDrag.current.pointerId != null && e.pointerId !== ringDrag.current.pointerId) return; ringDrag.current.dragging = false; ringDrag.current.pointerId = null; setTimeout(() => { ringDrag.current.moved = false; }, 50); };

    if (!isOpen) {
        return (
            <button type="button" aria-label="Open Nexus wheel" onClick={open} style={{
                position: 'fixed', left: 14, bottom: 140, width: 56, height: 56, borderRadius: '50%',
                backgroundImage: `linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.65)), url(${texturePath('eternal-flame-golden')})`, backgroundSize: '152px 152px', backgroundPosition: 'center', backgroundRepeat: 'repeat', border: '3px solid #d4af37', color: '#fff3c4', fontWeight: 'bold', textShadow: '0 1px 5px #000',
                fontSize: 10, letterSpacing: 1, zIndex: 3000, cursor: 'pointer',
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
                const wrap = item.wrap ? texturePath(item.wrap) : null;
                const priceScale = WHEEL_LAYOUT.priceRadius / WHEEL_LAYOUT.radius;
                return (
                    <div key={item.route}>
                        <div style={{
                            position: 'absolute', left: c.x + p.x, top: c.y + p.y,
                            transform: 'translate(-50%,-50%)', width: disc,
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                        }}>
                            <button type="button" aria-label={`${item.name} — ${item.price}`}
                                onPointerDown={(e) => e.stopPropagation()} onClick={() => go(item)}
                                style={{
                                    width: disc, height: disc, borderRadius: '50%', cursor: 'pointer',
                                    // Catalog graphic background, mirrored
                                    // tiling (2x disc tile, repeat) + glow.
                                    backgroundImage: wrap ? `linear-gradient(rgba(2,4,12,.38), rgba(2,4,12,.62)), url(${wrap})` : 'radial-gradient(circle at 35% 30%, #1c2440, #050505 72%)',
                                    backgroundSize: `${disc * 2}px ${disc * 2}px`,
                                    backgroundPosition: 'center',
                                    backgroundRepeat: 'repeat',
                                    border: `2px solid ${item.accent}`, color: '#fff',
                                    boxShadow: `0 0 20px ${item.accent}88, inset 0 0 16px ${item.accent}55`,
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, padding: 4,
                                }}>
                                <span aria-hidden="true" style={{ fontSize: 17, lineHeight: 1, textShadow: '0 1px 4px #000' }}>{item.icon}</span>
                                <span style={{ fontSize: 9.5, fontWeight: 900, lineHeight: 1.05, textAlign: 'center', textShadow: '0 1px 4px #000, 0 0 6px #000' }}>{item.name}</span>
                            </button>
                        </div>
                        {/* Price pill radially outside the ring */}
                        <div style={{
                            position: 'absolute', left: c.x + p.x * priceScale, top: c.y + p.y * priceScale,
                            transform: 'translate(-50%,-50%)', width: labelWidth,
                            color: item.paid ? '#ffd166' : '#7bed9f', fontSize: 9, fontWeight: 800,
                            textAlign: 'center', lineHeight: 1.15, pointerEvents: 'none',
                            background: 'rgba(0,10,20,.92)', border: `1px solid ${item.paid ? '#ffd166' : '#7bed9f'}`,
                            borderRadius: 999, padding: '3px 6px',
                            boxShadow: `0 0 10px ${item.paid ? '#ffd16655' : '#7bed9f55'}`,
                        }}>{item.price}</div>
                    </div>
                );
            })}
            <button type="button" aria-label="Close Nexus wheel" onClick={() => setIsOpen(false)}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                    position: 'absolute', left: c.x, top: c.y, transform: 'translate(-50%,-50%)',
                    width: 84, height: 84, borderRadius: '50%', backgroundImage: `linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.65)), url(${texturePath('eternal-flame-golden')})`, backgroundSize: '168px 168px', backgroundPosition: 'center', backgroundRepeat: 'repeat',
                    border: '3px solid #d4af37', color: '#d4af37', fontWeight: 'bold', fontSize: 13,
                    letterSpacing: 2, cursor: 'pointer',
                    boxShadow: '0 0 35px rgba(212,175,55,.6), inset 0 0 20px rgba(106,13,173,.9)',
                }}>NEXUS</button>
            <div style={{
                position: 'absolute', left: 0, right: 0, top: c.y + WHEEL_LAYOUT.priceRadius + 34,
                textAlign: 'center', color: '#cfd8ff', fontSize: 11, pointerEvents: 'none',
                textShadow: '0 1px 4px #000',
            }}>Drag to turn the wheel · tap an orb to go · centre closes</div>
        </div>
    );
}
