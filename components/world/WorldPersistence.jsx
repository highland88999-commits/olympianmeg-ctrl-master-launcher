'use client';

// WorldPersistence — the React seat of the shared player-state
// persistence (lib/world/player-state.js record,
// lib/world/player-state-client.js store + adapter registry).
//
// Two exports:
//   · useWorldPersistence(adapter, deps?) — a world calls this
//     once it can accept a pose restore; the adapter registers
//     for the component's lifetime (saved pose restores on
//     register, poses save periodically/on unmount/on hide).
//     getPose/setPose/etc. always delegate to the LATEST adapter
//     object, so inline closures never go stale; re-registration
//     happens only when key/route (or caller deps) change.
//   · <WorldPersistence /> (default) — mount ONCE in the app
//     shell. Renders the plain circle BASE orb (fn="home") at
//     the left middle of the screen, ONLY when a world adapter
//     is registered for the current route — or, for adapters
//     without a route, when a full-viewport game canvas marks
//     the page as a realm (lib/realm-surface). No adapter, no
//     button: never a dead control. Left-middle placement keeps
//     clear of the bottom-left joystick and the top-right
//     fullscreen orb.

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { canvasCoversViewport } from '@/lib/realm-surface';
import {
  canReturnToBase,
  getWorldAdapterForRoute,
  getWorldAdapters,
  registerWorldAdapter,
  returnToBase,
  saveWorldAdapter,
  subscribeWorldAdapters,
} from '@/lib/world/player-state-client';

/**
 * Register a world adapter for this component's lifetime.
 * Returns { returnToBase, save } bound to the adapter's key.
 */
export function useWorldPersistence(adapter, deps) {
  const latestRef = useRef(adapter);
  latestRef.current = adapter;
  const key = adapter ? adapter.key : null;
  const route = adapter ? adapter.route : null;
  const routeKey = Array.isArray(route) ? route.join('|') : route;

  useEffect(() => {
    if (!key) return undefined;
    const latest = () => latestRef.current || {};
    const wrapper = {
      key,
      route: latest().route,
      get label() { return latest().label; },
      // Client resolves pose | () => pose; hand it the latest base.
      base: () => latest().base,
      getPose: () => latest().getPose(),
      setPose: (pose, meta) => latest().setPose(pose, meta),
      // Optional safe-ground hooks for the PvP 400 m respawn
      // (Dec 28): a world may say where its ground is / what
      // counts as safe landing; absent = ring point stands.
      groundYAt: (x, z) => (typeof latest().groundYAt === 'function'
        ? latest().groundYAt(x, z) : null),
      isSafeGround: (x, z) => (typeof latest().isSafeGround === 'function'
        ? latest().isSafeGround(x, z) : true),
      getExtra: () => (
        typeof latest().getExtra === 'function' ? latest().getExtra() : undefined
      ),
      canReturn: () => {
        const gate = latest().canReturn;
        return typeof gate === 'function' ? !!gate() : gate !== false;
      },
      // Only delegate the custom glide when the world provides
      // one at call time; otherwise the client setPose path runs.
      returnToBase: (target) => {
        const fn = latest().returnToBase;
        // false = not handled; the client falls back to setPose.
        return typeof fn === 'function' ? fn(target) : false;
      },
      matchRoute: (pathname) => (
        typeof latest().matchRoute === 'function'
          ? !!latest().matchRoute(pathname)
          : false
      ),
    };
    // matchRoute must not shadow route matching when the world
    // didn't provide one (the client prefers matchRoute).
    if (!adapter || typeof adapter.matchRoute !== 'function') {
      delete wrapper.matchRoute;
    }
    return registerWorldAdapter(wrapper);
    // Caller deps (when given) join key/route as re-register triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, routeKey, ...(deps || [])]);

  return {
    returnToBase: () => (key ? returnToBase(key) : null),
    save: () => (key ? saveWorldAdapter(key, { force: true }) : null),
  };
}

function pageHasGameCanvas() {
  try {
    const rects = [...document.querySelectorAll('canvas')].map((c) => {
      const r = c.getBoundingClientRect();
      return { width: r.width, height: r.height };
    });
    return canvasCoversViewport(rects, window.innerWidth, window.innerHeight);
  } catch {
    return false;
  }
}

export default function WorldPersistence() {
  const pathname = usePathname();
  const [, setTick] = useState(0);

  // Re-render when adapters register/unregister, on route change,
  // and once a second while mounted (canvases mount late, and a
  // world's canReturn gate can open/close as play state changes).
  useEffect(() => subscribeWorldAdapters(() => setTick((t) => t + 1)), []);
  useEffect(() => {
    setTick((t) => t + 1);
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [pathname]);

  const adapters = getWorldAdapters();
  if (adapters.length === 0) return null;

  // Route match first; otherwise a full-viewport canvas marks a
  // realm page and the most recently registered adapter owns it.
  let adapter = getWorldAdapterForRoute(pathname);
  if (!adapter) {
    if (typeof window === 'undefined' || !pageHasGameCanvas()) return null;
    adapter = adapters[adapters.length - 1];
  }
  if (!adapter || !canReturnToBase(adapter.key)) return null;

  const label = typeof adapter.label === 'string' && adapter.label
    ? adapter.label
    : null;
  const ariaLabel = label ? `Return to base — ${label}` : 'Return to base';

  return (
    <div
      style={{
        position: 'fixed',
        left: 14,
        top: '50%',
        transform: 'translateY(-50%)',
        zIndex: 40,
        pointerEvents: 'auto',
      }}
    >
      <OrbButton
        fn="home"
        ariaLabel={ariaLabel}
        title={ariaLabel}
        onClick={() => returnToBase(adapter.key)}
      >
        <OrbLabel>BASE</OrbLabel>
      </OrbButton>
    </div>
  );
}
