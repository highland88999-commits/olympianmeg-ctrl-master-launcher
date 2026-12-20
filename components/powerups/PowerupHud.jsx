'use client';
// Active powerup chips with countdowns — clear of orbs (top centre
// under wave pill via `top` prop). Re-renders each second.
import { useEffect, useState } from 'react';
import { usePowerups } from '@/lib/powerups/store';
import { activePowerups } from '@/lib/powerups/powerups';
export default function PowerupHud({ top = 196 }) {
  const state = usePowerups();
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(t => t + 1), 1000); return () => clearInterval(id); }, []);
  const act = activePowerups(state);
  if (!act.length && !(state.shield > 0)) return null;
  return (
    <div style={{ position: 'absolute', top, left: '50%', transform: 'translateX(-50%)', zIndex: 11,
      display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', pointerEvents: 'none', maxWidth: '92vw' }}>
      {state.shield > 0 && <span style={chip('#4dc9ff')}>🛡 {Math.round(state.shield)}</span>}
      {act.map(p => <span key={p.type} style={chip(p.color)}>{p.label} {Math.ceil(p.remainingMs / 1000)}s</span>)}
    </div>
  );
}
const chip = (c) => ({ background: 'rgba(10,8,4,0.85)', border: `1px solid ${c}`, color: c,
  borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5 });
