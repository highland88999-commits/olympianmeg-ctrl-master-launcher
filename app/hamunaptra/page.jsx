'use client';

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';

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
const HamunaptraScene = dynamic(
    () => import('@/app/skyscraper/components/HamunaptraUniverseScene'),
    { ssr: false, loading: () => null }
);

export default function HamunaptraPage() {
    return (
        <div style={{ position: 'fixed', inset: 0, background: '#010103' }}>
            <a
                href="/skyscraper"
                style={{
                    position: 'absolute', top: '20px', right: '20px', zIndex: 7001,
                    background: 'rgba(212,175,55,0.2)', border: '1px solid #d4af37',
                    color: '#d4af37', padding: '10px 20px', cursor: 'pointer',
                    fontWeight: 'bold', textDecoration: 'none', letterSpacing: '1px',
                }}
            >
                ESCAPE THE SANDS
            </a>
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 50, 1000], fov: 60, near: 1, far: 20000 }}>
                <Suspense fallback={null}><HamunaptraScene /></Suspense>
            </Canvas>
        </div>
    );
}
