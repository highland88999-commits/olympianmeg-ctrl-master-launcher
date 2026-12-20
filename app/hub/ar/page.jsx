'use client';
// /hub/ar — the hub injected into the sky (Merlin, Dec 20 2026).
// Scan QR -> tap START -> camera opens -> look at the sky -> hub ring
// hangs there, tap orbs, same functions as the phone hub.
// Honest: iOS Safari has no WebXR/SLAM, so the ring anchors by device
// orientation + parallax (recentre any time); it is not pinned to a
// physical point in space. Drag look works with no motion permission.
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import HubArQr from '@/components/hub/HubArQr';
import { SKY_RING, SKY_CENTRE, skyGuidance, ringOffset, ringScale } from '@/lib/hub/ar-sky';

const orb = (size, hue) => ({
  width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center',
  border: `1.5px solid ${hue}`, background: 'rgba(10,10,28,.78)', color: '#fff',
  textDecoration: 'none', fontSize: 10, fontWeight: 700, letterSpacing: 0.4,
  textAlign: 'center', padding: 4, boxShadow: `0 0 18px ${hue}55`, cursor: 'pointer',
  backdropFilter: 'blur(2px)',
});

export default function HubArPage() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const dragRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [camNote, setCamNote] = useState('');
  const [orient, setOrient] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [infoOn, setInfoOn] = useState(true);
  const [xrNote, setXrNote] = useState('');

  useEffect(() => {
    if (!infoOn) return undefined;
    const t = setTimeout(() => setInfoOn(false), 7000);
    return () => clearTimeout(t);
  }, [infoOn]);
  useEffect(() => () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
  }, []);
  useEffect(() => {
    const onOrient = (ev) => {
      if (ev.alpha == null && ev.beta == null) return;
      setOrient({ alpha: ev.alpha, beta: ev.beta });
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, []);

  const start = useCallback(async () => {
    setStarted(true); setInfoOn(true);
    // Motion permission must come from the tap (iOS).
    try {
      if (typeof DeviceOrientationEvent !== 'undefined'
        && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') setCamNote('Motion was not allowed — drag to look around instead. The hub still works.');
      }
    } catch { setCamNote('Motion is not available here — drag to look around. The hub still works.'); }
    if (navigator.xr && navigator.xr.isSessionSupported) {
      navigator.xr.isSessionSupported('immersive-ar').then((ok) => {
        setXrNote(ok ? 'WebXR AR is available on this device; sky anchoring uses orientation so every phone behaves the same.'
          : 'No WebXR on this browser — orientation anchoring, same hub.');
      }).catch(() => {});
    } else setXrNote('No WebXR on this browser — orientation anchoring, same hub.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } }, audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCamNote('Camera on. Look at the sky through your phone.');
    } catch (e) {
      setCamNote(e && e.name === 'NotAllowedError'
        ? 'Camera permission was denied, so there is no sky to inject into. Allow camera for olympusverse.com in your browser settings, or use the normal hub below — same functions.'
        : 'No camera available here, so the hub hangs on a plain sky instead. Nothing is faked — every orb still works.');
    }
  }, []);

  const recentre = () => { setAnchor(orient); setDrag({ x: 0, y: 0 }); setInfoOn(true); };
  const off = anchor && orient ? ringOffset(anchor, orient) : drag;
  const scale = ringScale(orient ? orient.beta : null);
  const guidance = skyGuidance(orient ? orient.beta : null, !!anchor);
  const R = 132;

  if (!started) {
    return (
      <main style={{ minHeight: '100dvh', background: 'linear-gradient(180deg,#05050f,#1d1440)', color: '#fff', fontFamily: 'system-ui,sans-serif', padding: '26px 16px 90px' }}>
        <div style={{ maxWidth: 520, margin: '0 auto', display: 'grid', gap: 16 }}>
          <h1 style={{ letterSpacing: 3, margin: 0, fontSize: 28, textAlign: 'center' }}>HUB IN THE SKY</h1>
          <p style={{ lineHeight: 1.55, opacity: 0.92, margin: 0, textAlign: 'center' }}>
            Tap START, allow the camera, then look at the sky through your
            phone. The hub ring hangs in the sky — tap any orb, it works
            no different than the phone hub.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <button type="button" onClick={start} aria-label="Start AR hub" style={{ ...orb(84, '#c9a227'), fontSize: 26 }}>◎</button>
              <span style={{ fontSize: 11, letterSpacing: 2 }}>START · CAMERA</span>
            </span>
          </div>
          <HubArQr compact />
          <p style={{ fontSize: 13, opacity: 0.8, lineHeight: 1.5, margin: 0 }}>
            Plain truth: phones cannot pin the hub to a fixed point in the
            real sky yet, so it anchors to how you hold the phone. RECENTRE
            hangs it wherever you are looking.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <Link href="/" aria-label="Normal hub" style={orb(56, '#93c5fd')}>⌂</Link>
              <span style={{ fontSize: 10, letterSpacing: 1.5 }}>NORMAL HUB</span>
            </span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      onPointerDown={(e) => { dragRef.current = { x: e.clientX, y: e.clientY, base: drag }; }}
      onPointerMove={(e) => {
        if (!dragRef.current || anchor) return;
        const d = dragRef.current;
        const clamp = (v) => Math.max(-90, Math.min(90, v));
        setDrag({ x: clamp(d.base.x + e.clientX - d.x), y: clamp(d.base.y + e.clientY - d.y) });
      }}
      onPointerUp={() => { dragRef.current = null; }}
      style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: 'linear-gradient(180deg,#0a1440,#3a5a8c 60%,#8fb6d9)', color: '#fff', fontFamily: 'system-ui,sans-serif', touchAction: 'none' }}>
      <video ref={videoRef} playsInline muted aria-label="Camera view of the sky"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      {/* hub ring in the sky */}
      <div aria-label="Olympus hub ring" style={{
        position: 'absolute', left: '50%', top: '46%', width: 0, height: 0,
        transform: `translate(${off.x}px,${off.y}px) scale(${scale})`,
        transition: anchor ? 'none' : 'transform .15s ease-out',
      }}>
        <div aria-hidden style={{
          position: 'absolute', left: -R - 34, top: -R - 34, width: (R + 34) * 2, height: (R + 34) * 2,
          borderRadius: '50%', border: '1px solid rgba(245,214,123,.55)',
          boxShadow: '0 0 44px rgba(201,162,39,.35) inset, 0 0 44px rgba(201,162,39,.25)',
        }} />
        {SKY_RING.map((d, i) => {
          const a = (i / SKY_RING.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <Link key={d.id} href={d.href} aria-label={d.label} style={{
              ...orb(54, d.hue), position: 'absolute',
              left: Math.cos(a) * R - 27, top: Math.sin(a) * R - 27,
            }}>{d.label}</Link>
          );
        })}
        <Link href={SKY_CENTRE.href} aria-label="Concourse, master portal" style={{
          ...orb(78, SKY_CENTRE.hue), position: 'absolute', left: -39, top: -39, fontSize: 12,
        }}>◎<br />{SKY_CENTRE.label}</Link>
      </div>
      {/* guidance / info, fades after 7s */}
      {infoOn && (
        <div role="status" style={{
          position: 'absolute', top: 64, left: 12, right: 12, textAlign: 'center',
          background: 'rgba(8,8,24,.88)', border: '1px solid rgba(201,162,39,.5)',
          borderRadius: 14, padding: '10px 14px', fontSize: 14, lineHeight: 1.45,
        }}>
          {guidance}{camNote ? <div style={{ opacity: 0.85, marginTop: 4 }}>{camNote}</div> : null}
          {xrNote ? <div style={{ opacity: 0.7, fontSize: 12, marginTop: 4 }}>{xrNote}</div> : null}
        </div>
      )}
      {/* bottom orbs, labels beneath, clear of the ring */}
      <nav aria-label="AR hub controls" style={{
        position: 'absolute', left: 0, right: 0, bottom: 18,
        display: 'flex', justifyContent: 'center', gap: 22,
      }}>
        {[
          { label: anchor ? 'RECENTRE' : 'ANCHOR', glyph: '⌖', onClick: recentre },
          { label: 'INFO', glyph: 'i', onClick: () => setInfoOn(true) },
          { label: 'HUB', glyph: '⌂', href: '/' },
          { label: 'FULL', glyph: '⛶', onClick: () => { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } },
        ].map((b) => (
          <span key={b.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            {b.href
              ? <Link href={b.href} aria-label={b.label} style={orb(54, '#f5d67b')}>{b.glyph}</Link>
              : <button type="button" onClick={b.onClick} aria-label={b.label} style={orb(54, '#f5d67b')}>{b.glyph}</button>}
            <span style={{ fontSize: 10, letterSpacing: 1.5, textShadow: '0 1px 4px #000' }}>{b.label}</span>
          </span>
        ))}
      </nav>
    </main>
  );
}
