'use client';

// Nano progress readout (Merlin, Dec 16, 2026) — DOM only, no three.js,
// so app/page.jsx can mount it the moment hub_intro starts, before the
// heavy scene chunk even arrives. Reads the swarm's progress clock
// (window.__olympusNano); until the swarm starts it shows a gentle
// indeterminate climb so the wait never reads as a hang.

import { useEffect, useState } from 'react';

// DOM progress readout for the assembly (Merlin, Dec 16): percent +
// bar + skip hint, bottom-centre clear of the orb rows. Reads the
// swarm's own progress clock; unmounts with hub_intro.
export default function NanoProgressOverlay({ active }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      const nano = typeof window !== 'undefined' ? window.__olympusNano : null;
      const p = nano && typeof nano.progress === 'number'
        ? nano.progress
        : Math.min(0.12, (performance.now() - t0) / 20000);
      setPct(Math.round(Math.min(1, p) * 100));
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [active]);
  if (!active) return null;
  return (
    <div
      role="status"
      aria-label={`Assembling Olympus, ${pct} percent`}
      style={{
        position: 'fixed', left: '50%', bottom: 'max(18px, env(safe-area-inset-bottom))',
        transform: 'translateX(-50%)', zIndex: 65, pointerEvents: 'none',
        width: 'min(320px, calc(100vw - 48px))', textAlign: 'center',
        color: '#ffe9c4', fontFamily: 'system-ui, sans-serif',
        textShadow: '0 1px 6px rgba(0,0,0,0.9)',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 2 }}>
        ASSEMBLING OLYMPUS… {pct}%
      </div>
      <div style={{
        marginTop: 6, height: 6, borderRadius: 999, overflow: 'hidden',
        background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(245,197,66,0.55)',
      }}>
        <div style={{
          width: `${pct}%`, height: '100%', borderRadius: 999,
          background: 'linear-gradient(90deg, #c8102e, #f5c542, #2e7fff)',
          transition: 'width 120ms linear',
        }} />
      </div>
      <div style={{ marginTop: 5, fontSize: 11, opacity: 0.85 }}>nano bots at work — tap to skip</div>
    </div>
  );
}
