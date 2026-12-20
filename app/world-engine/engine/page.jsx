// World Engine — 3D engine page: live canvas + circle-orb HUD +
// library. Walk mode: the Walk orb (or V) dispatches a
// 'world-engine:toggle-walk' event the engine listens for; the
// engine answers with 'world-engine:walk-mode' and this page swaps
// its label. Orbit stays the default.
//
// Merlin Dec 19, 2026: HUD is plain circle orbs with labels
// beneath (Dashboard / Hub / Walk / Generate / Add to Solar
// System), panels full-width and opaque, master-orb clearance on
// the right, account/aether panel compact under its own orb.
// Entering a solar-suite planet that holds a creation lands here
// with ?seed=… so you walk the generated world itself.
'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import CreditsPanel from '@/components/world-engine/CreditsPanel';
import NeuralBackpack from '@/components/world-engine/NeuralBackpack';
import AddToSolarSystemButton from '@/components/world-engine/AddToSolarSystemButton';
import { useEngineStore } from '@/lib/world-engine/useEngineStore';
import { readSeed, withSeed } from '@/lib/world-engine/world-seed';
import { orbFace } from '@/lib/world-engine/wraps';
import { ENGINE_CONTROLS_HINT, ENGINE_WALK_HINT } from '@/lib/world-engine/datasheets/engine';

const WorldCanvas = dynamic(() => import('@/components/world-engine/WorldCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-black font-mono text-[#00ffcc] tracking-widest">
      Starting 3D engine...
    </div>
  ),
});

function Orb({ href, onClick, face, glyph, label, pressed }) {
  const inner = (
    <>
      <span
        aria-hidden="true"
        style={{
          width: 56, height: 56, borderRadius: '50%', display: 'flex',
          alignItems: 'center', justifyContent: 'center', fontSize: 20,
          border: `2px solid ${pressed ? '#7ee787' : 'rgba(0,255,204,0.65)'}`,
          color: '#fff', ...orbFace(face),
        }}
      >
        {glyph}
      </span>
      <span style={{
        fontSize: 11, fontWeight: 700, letterSpacing: 0.4, color: '#e8f2ff',
        background: 'rgba(3,6,10,0.85)', borderRadius: 999, padding: '2px 8px',
        whiteSpace: 'nowrap',
      }}>
        {label}
      </span>
    </>
  );
  const style = {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    background: 'none', border: 'none', cursor: 'pointer', padding: 0,
    textDecoration: 'none', pointerEvents: 'auto',
  };
  if (href) return <Link href={href} style={style} aria-label={label}>{inner}</Link>;
  return (
    <button type="button" onClick={onClick} style={style} aria-label={label} aria-pressed={pressed}>
      {inner}
    </button>
  );
}

export default function EnginePage() {
  const [mode, setMode] = useState('orbit');
  const [showAccount, setShowAccount] = useState(false);
  const world = useEngineStore((s) => s.world);
  const setWorldParams = useEngineStore((s) => s.setWorldParams);
  const worldSeed = readSeed(world || {});

  // Planet entry: ?seed=… walks that generated world.
  useEffect(() => {
    try {
      const seed = new URLSearchParams(window.location.search).get('seed');
      if (seed && seed !== readSeed(useEngineStore.getState().world || {})) {
        setWorldParams(withSeed(useEngineStore.getState().world || {}, seed));
      }
    } catch {
      // no seed in the link — the saved draft stands
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const engineItem = {
    id: worldSeed ? 'world-seed:' + worldSeed : 'world-draft',
    kind: 'world',
    name: worldSeed ? 'World ' + worldSeed : 'My world',
    seed: worldSeed || undefined,
    source: 'world-engine:engine',
  };

  useEffect(() => {
    const onWalkMode = (e) => {
      if (e && e.detail && (e.detail.mode === 'walk' || e.detail.mode === 'orbit')) {
        setMode(e.detail.mode);
      }
    };
    window.addEventListener('world-engine:walk-mode', onWalkMode);
    return () => window.removeEventListener('world-engine:walk-mode', onWalkMode);
  }, []);

  const toggleWalk = () => {
    window.dispatchEvent(new CustomEvent('world-engine:toggle-walk'));
  };

  return (
    <>
      <main className="relative h-dvh w-full overflow-hidden bg-black text-white">
        <div className="absolute inset-0 z-0">
          <WorldCanvas />
        </div>

        {/* HUD: orbs only, right side clear of the master portal. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingLeft: '0.75rem',
            paddingRight: '6.5rem',
          }}
        >
          <div className="flex items-start gap-3">
            <Orb href="/world-engine/dashboard" face="dashboard-orb" glyph="▦" label="Dashboard" />
            <Orb href="/" face="hub-orb" glyph="⌂" label="Hub" />
          </div>
          <div className="flex items-start gap-3">
            <Orb
              onClick={toggleWalk}
              face="walk-orb"
              glyph={mode === 'walk' ? '⟳' : '🚶'}
              label={mode === 'walk' ? 'Orbit' : 'Walk'}
              pressed={mode === 'walk'}
            />
            <Orb href="/world-engine/architect" face="generate-orb" glyph="✦" label="Generate" />
            <span className="pointer-events-auto">
              <AddToSolarSystemButton item={engineItem} />
            </span>
          </div>
        </div>

        {/* Account / aether: compact, toggled by its orb, never
            under the master portal. */}
        <div
          className="absolute z-20 flex flex-col items-start gap-2"
          style={{
            left: '0.75rem',
            bottom: 'calc(7rem + env(safe-area-inset-bottom))',
            maxWidth: 'min(320px, calc(100vw - 7.5rem))',
          }}
        >
          {showAccount && <CreditsPanel />}
          <Orb
            onClick={() => setShowAccount((v) => !v)}
            face="credits-plate"
            glyph="◉"
            label="Account"
            pressed={showAccount}
          />
        </div>

        <div
          className="pointer-events-auto absolute z-20"
          style={{
            left: '0.75rem',
            bottom: 'calc(1rem + env(safe-area-inset-bottom))',
          }}
        >
          <NeuralBackpack />
        </div>

        <div className="pointer-events-none absolute bottom-6 right-24 z-10 hidden md:block">
          <p className="font-mono text-[10px] text-gray-300 tracking-widest text-right leading-relaxed bg-black/70 rounded-lg px-2 py-1">
            {mode === 'walk' ? ENGINE_WALK_HINT : ENGINE_CONTROLS_HINT}
          </p>
        </div>
      </main>
      <div aria-hidden="true" className="player-clear" />
    </>
  );
}
