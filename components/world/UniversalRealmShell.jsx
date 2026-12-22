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
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { isUniversalRealmRoute, shouldRequestFullscreen } from '@/lib/world/universal-controls';

export default function UniversalRealmShell() {
  const pathname = usePathname() || '/';
  const attemptedRef = useRef('');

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

  return null;
}
