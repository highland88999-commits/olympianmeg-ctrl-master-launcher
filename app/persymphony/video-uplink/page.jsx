'use client';

// /persymphony/video-uplink — VIDEO UPLINK, its own program: the
// Skyscraper VIDEO MATRIX UPLINK screens adapted as a
// Persephone/Persymphony option. Spiral rings of video panels
// around a main uplink screen. Demo feeds for now — a live artist
// uplink is not wired yet, and the page says so plainly.

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';

const VideoUplinkScene = dynamic(
  () => import('@/components/persymphony/VideoUplinkScene'),
  { ssr: false, loading: () => null });

export default function VideoUplinkPage() {
  const lookRef = useRef({ yaw: 0, pitch: 0.3 });
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  useEffect(() => { document.title = 'Video Uplink — Persymphony — Olympus'; }, []);

  const onPointerDown = (e) => {
    if (e.target.closest && e.target.closest('button,a')) return;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (d.id !== e.pointerId) return;
    lookRef.current.yaw -= (e.clientX - d.x) * 0.0052;
    lookRef.current.pitch = Math.max(-0.1, Math.min(1.0, lookRef.current.pitch + (e.clientY - d.y) * 0.004));
    d.x = e.clientX; d.y = e.clientY;
  };
  const onPointerUp = (e) => { if (dragRef.current.id === e.pointerId) dragRef.current.id = null; };

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-black text-white"
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <VideoUplinkScene lookRef={lookRef} />
      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(430px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(2,12,20,0.82)', border: '1px solid #00e5ff', borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>VIDEO UPLINK</div>
      </div>
      <ControlsCore
        world="persymphony-video-uplink"
        accent="#00e5ff"
        viewMode={viewMode}
        onToggleView={() => setViewMode(viewMode === 'first' ? 'third' : 'first')}
        onMove={() => {}}
        infoTitle="VIDEO UPLINK"
        info={(
          <>
            <p style={{ margin: '6px 0' }}>
              The Skyscraper VIDEO MATRIX UPLINK screens, now their own program and a
              Persephone/Persymphony option: a main uplink screen with spiral rings of
              video panels turning around it. Swipe to look around the ring.
            </p>
            <p style={{ margin: '6px 0' }}>
              Honest status: these are demo feeds. A live artist uplink is not wired yet —
              when a Persephone show streams in, its feed takes the main screen and the
              ring carries the other stages.
            </p>
          </>
        )}
        hint="Swipe looks · ring turns on its own"
      >
        <OrbButton accent="#fbbf24" href="/persymphony" ariaLabel="Back to the Persymphony Music Arena">
          <OrbLabel>ARENA</OrbLabel>
        </OrbButton>
        <OrbButton accent="#c4b5fd" href="/persephone" ariaLabel="Open Persephone shows">
          <OrbLabel>SHOWS</OrbLabel>
        </OrbButton>
        <OrbButton accent="#5eead4" href="/renewal" ariaLabel="Enter the Renewal 3D system">
          <OrbLabel>CHAIN</OrbLabel>
        </OrbButton>
      </ControlsCore>
    </main>
  );
}
