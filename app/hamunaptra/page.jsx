'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import ControlsCore from '../../components/world/ControlsCore';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { useCombatMode, combatHudProps } from '@/components/combat/useCombatMode';
import BackpackHud from '@/components/backpack/BackpackHud';
import MedusaStatues from '@/components/combat/MedusaStatues';

// Hamunaptra (Dec 2, 2026; house-standard round Dec 16, 2026):
// universal ATTACK orb + backpack, ESCAPE is a circle orb (was a
// gold rectangle), INFO orb holds the writing (7 s fade, tap to
// bring back), fullscreen top-right. Army of Anubis jackal
// warriors with HP, pyramids solid on 3 sides with the entrance
// side open and gold hidden inside, element drops walk-over.
const HamunaptraScene = dynamic(
    () => import('@/app/skyscraper/components/HamunaptraUniverseScene'),
    { ssr: false, loading: () => null }
);

const orb = {
    width: 56, height: 56, borderRadius: '50%', display: 'flex',
    flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    background: 'rgba(20,12,2,0.72)', border: '1px solid #d4af37',
    color: '#f3d98a', fontSize: 9, letterSpacing: 1, fontWeight: 700,
    cursor: 'pointer', textDecoration: 'none', zIndex: 12,
    WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation',
};

export default function HamunaptraPage() {
    const joyRef = useRef({ x: 0, y: 0 });
    const jumpRef = useRef(false);
    const fireRef = useRef(null);
    const [isFullscreen, setIsFullscreen] = useState(true) // fullscreen default (Dec 21 2026), no FULL/minimize button;
    const [info, setInfo] = useState(true);

    const combat = useCombatMode({
        realm: 'hamunaptra',
        onFire: (profile) => (fireRef.current ? fireRef.current(profile) : { hit: false }),
        onJump: () => { jumpRef.current = true; },
    });

    useEffect(() => {
        const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFullscreenChange);
        // Fullscreen load-in on first touch (browsers require a gesture).
        const goFull = () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen?.().catch(() => {});
            }
        };
        window.addEventListener('pointerdown', goFull, { once: true });
        return () => {
            document.removeEventListener('fullscreenchange', onFullscreenChange);
            window.removeEventListener('pointerdown', goFull);
        };
    }, []);

    useEffect(() => {
        if (!info) return undefined;
        const id = setTimeout(() => setInfo(false), 7000);
        return () => clearTimeout(id);
    }, [info]);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: '#010103', overflow: 'hidden' }}>
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 50, 1000], fov: 60, near: 1, far: 20000 }}>
                <Suspense fallback={null}>
                    <HamunaptraScene moveRef={joyRef} jumpRef={jumpRef} fireRef={fireRef} persistPose onStatueDirectHit={(hit) => combat.statues.tryCrumble(hit)} />
                    {/* Persistent statues (Merlin, Dec 28): shared realm layer */}
                    <MedusaStatues statues={combat.statues.list} scale={20} />
                </Suspense>
            </Canvas>

            {/* ESCAPE + INFO orbs, top-left stack — clear of the
                fullscreen orb (top-right) and the hint pill. */}
            <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', flexDirection: 'column', gap: 10, zIndex: 12 }}>
                <a href="/skyscraper" style={orb} aria-label="Escape the sands">
                    <span style={{ fontSize: 17 }}>𓂀</span><span>ESCAPE</span>
                </a>
                <button type="button" style={orb} aria-label="Toggle information"
                    aria-pressed={info} onClick={() => setInfo(v => !v)}>
                    <span style={{ fontSize: 17 }}>i</span><span>INFO</span>
                </button>
                <BackpackHud realm="hamunaptra" realmLabel="Hamunaptra" combatApplies docked
                    displayNote="Fire Essence from the Army of Anubis stacks here." />
            </div>

            {info && (
                <div role="note" style={{
                    position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
                    width: 'min(320px, 72vw)', zIndex: 11, pointerEvents: 'none',
                    background: 'rgba(16,10,2,0.82)', border: '1px solid rgba(212,175,55,0.6)',
                    borderRadius: 14, padding: '10px 14px', color: '#f3e2b8',
                    fontSize: 13, lineHeight: 1.45, textAlign: 'center',
                }}>
                    <b style={{ letterSpacing: 2 }}>HAMUNAPTRA</b><br />
                    Joystick to walk · drag to look · ATTACK orb fires your
                    backpack weapon. The Army of Anubis drops Fire Essence —
                    walk over it to collect. Pyramids are solid on three
                    sides; enter from the south, gold is hidden inside.
                </div>
            )}

            <AttackOrbCombat {...combatHudProps(combat, { bottom: 262, right: 16 })} showJump={false} />

            <ControlsCore
                world="hamunaptra"
                accent="#d4af37"
                onMove={(x, y) => { joyRef.current = { x, y }; }}
                onJump={() => { jumpRef.current = true; }}
                columnBottom={96}
                hint="Joystick to walk · drag to look"
            />
        </div>
    );
}
