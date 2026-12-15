'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import ControlsCore from '../../components/world/ControlsCore';

// Hamunaptra (Dec 2, 2026): the Egyptian desert city used to live
// only as an in-Skyscraper plot — but the trip from the Skyscraper
// navigated to /hamunaptra, which never existed, so it 404'd (and
// the portal overlay's dead external app showed a "deployment
// paused" screen first). This route renders the same
// HamunaptraUniverseScene the plot uses, full-screen, with the
// same camera the plot uses — plus an ESCAPE link back to
// /skyscraper. No new art: the scene IS the art. The
// space-station splash the 404 showed was wrong for an Egyptian
// desert city and is gone with the 404.
//
// DEC 2 FIX ROUND (controls): the route now wears the shared
// Universal Controls Core — joystick bottom-left, JUMP orb,
// fullscreen orb top-right, hint pill that fades after 5 s — wired
// into the scene through moveRef/jumpRef (the Krampus pattern).
// The ESCAPE link moved off the top-right (the fullscreen orb
// takes that corner, per the orb law) to bottom-centre above the
// control row — top-left would have covered the hint pill and the
// wave counter, and bottom-centre on the control row would have
// covered the joystick. Same gold rectangle as the Skyscraper
// plot's ESCAPE button; only the position changed.
const HamunaptraScene = dynamic(
    () => import('@/app/skyscraper/components/HamunaptraUniverseScene'),
    { ssr: false, loading: () => null }
);

export default function HamunaptraPage() {
    const joyRef = useRef({ x: 0, y: 0 });
    const jumpRef = useRef(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
    }, []);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: '#010103' }}>
            <a
                href="/skyscraper"
                style={{
                    position: 'absolute', bottom: 'calc(150px + env(safe-area-inset-bottom))', left: '50%', transform: 'translateX(-50%)', zIndex: 10,
                    background: 'rgba(212,175,55,0.2)', border: '1px solid #d4af37',
                    color: '#d4af37', padding: '10px 20px', cursor: 'pointer',
                    fontWeight: 'bold', textDecoration: 'none', letterSpacing: '1px',
                    whiteSpace: 'nowrap',
                }}
            >
                ESCAPE THE SANDS
            </a>
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 50, 1000], fov: 60, near: 1, far: 20000 }}>
                <Suspense fallback={null}><HamunaptraScene moveRef={joyRef} jumpRef={jumpRef} persistPose /></Suspense>
            </Canvas>
            <ControlsCore
                world="hamunaptra"
                accent="#d4af37"
                onMove={(x, y) => { joyRef.current = { x, y }; }}
                onJump={() => { jumpRef.current = true; }}
                columnBottom={96}
                hint="Joystick to walk · drag to look"
                fullscreen={isFullscreen}
                onToggleFullscreen={toggleFullscreen}
            />
        </div>
    );
}
