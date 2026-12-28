'use client';
// components/world/UniversalRealmShell.jsx — fullscreen is the
// DEFAULT universal state of every realm (Merlin, Dec 21 2026).
// Mounted once in the root layout. There is NO fullscreen button
// and NO minimize button: browsers only grant real fullscreen
// from a user gesture, so the first gesture inside a 3D realm
// requests it (once per realm entry); stages are full-viewport
// CSS regardless, which is also the iPhone Safari path (no
// element fullscreen there). Leaving the realm never forces an
// exit — the browser's own gesture owns that.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isUniversalRealmRoute, shouldRequestFullscreen } from '@/lib/world/universal-controls';
import { controlsLayout } from '@/lib/world/controls-core';
import { UniversalThanosSnap } from '@/components/combat/ThanosSnap';
import { isThanosCharacter } from '@/lib/combat/thanos-snap';
import { resolveSurfaceCharacterId } from '@/lib/characters/embodiment';

export default function UniversalRealmShell() {
  const pathname = usePathname() || '/';
  const attemptedRef = useRef('');
  // THANOS SNAP in EVERY realm (Merlin Dec 27 2026): ControlsCore
  // realms mount the snap themselves (panel-aware). Bespoke
  // realms (no core) get it here, from the same orientation
  // layout, once the core has had a beat to announce itself.
  // Hub controls are never touched; the Skyscraper keeps its
  // bespoke snap host. A realm that never answers the registry
  // request snaps an empty world and says so honestly.
  const [snapReady, setSnapReady] = useState(false);
  const [pickId, setPickId] = useState(null);
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  const slug = pathname.replace(/^\/+/, '').replace(/\/+$/, '') || 'hub';
  useEffect(() => {
    setSnapReady(false);
    if (!isUniversalRealmRoute(pathname)) return undefined;
    if (pathname === '/hub' || pathname === '/skyscraper') return undefined;
    // Travelling pick re-read (SNAP persists across realms with
    // Thanos): entry, storage change, refocus.
    const reread = () => {
      try { setPickId(resolveSurfaceCharacterId(slug)); } catch { setPickId(null); }
    };
    reread();
    window.addEventListener('storage', reread);
    window.addEventListener('focus', reread);
    const measure = () => setViewport({
      width: window.innerWidth, height: window.innerHeight,
    });
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    const onPick = (e) => {
      const d = (e && e.detail) || {};
      setPickId(d.characterId || null);
    };
    window.addEventListener('olympus:character-pick', onPick);
    const timer = setTimeout(() => {
      let corePresent = false;
      try { corePresent = Boolean(window.__olympusControlsCore); } catch { /* ignore */ }
      if (!corePresent) setSnapReady(true);
    }, 700);
    // If a ControlsCore realm unmounts its core mid-visit, the
    // shell takes the snap back over instead of losing it.
    const coreWatch = setInterval(() => {
      try { if (!window.__olympusControlsCore) setSnapReady(true); } catch { /* ignore */ }
    }, 2000);
    const onCore = () => { setSnapReady(false); };
    window.addEventListener('olympus:controls-core', onCore);
    return () => {
      clearTimeout(timer);
      clearInterval(coreWatch);
      window.removeEventListener('storage', reread);
      window.removeEventListener('focus', reread);
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
      window.removeEventListener('olympus:character-pick', onPick);
      window.removeEventListener('olympus:controls-core', onCore);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const isRealm = isUniversalRealmRoute(pathname);
    try {
      document.documentElement.dataset.olympusRealmFullscreen = isRealm ? 'default' : '';
    } catch { /* dataset is a courtesy marker */ }
    if (!isRealm) return undefined;
    if (attemptedRef.current === pathname) return undefined;

    const attempt = () => {
      const el = document.documentElement;
      const supported = Boolean(el && el.requestFullscreen);
      const already = Boolean(document.fullscreenElement);
      if (!shouldRequestFullscreen({ isRealm, alreadyFullscreen: already, supported, attempted: attemptedRef.current === pathname })) return;
      attemptedRef.current = pathname;
      try {
        const p = el.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      } catch { /* full-viewport CSS stands */ }
    };
    window.addEventListener('pointerdown', attempt, { passive: true });
    window.addEventListener('keydown', attempt);
    return () => {
      window.removeEventListener('pointerdown', attempt);
      window.removeEventListener('keydown', attempt);
    };
  }, [pathname]);

  if (!snapReady || !isThanosCharacter(pickId)) return null;
  const layout = controlsLayout({
    width: viewport.width, height: viewport.height,
  });
  const R = layout.rects;
  return (
    <div aria-label="Thanos snap" style={{
      position: 'fixed', inset: 0, zIndex: 30, pointerEvents: 'none',
    }}>
      <UniversalThanosSnap
        world={slug}
        size={R.snap.w}
        style={{ left: R.snap.x, top: R.snap.y }}
        toastStyle={{
          left: R.snapToast.x, top: R.snapToast.y,
          width: R.snapToast.w, boxSizing: 'border-box',
        }}
      />
    </div>
  );
}
