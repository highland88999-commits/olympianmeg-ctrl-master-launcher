// World Engine — 3D engine page: live canvas + credit HUD + library.
// Walk mode: the "🚶 Walk" / "🔄 Orbit" button (or V) dispatches a
// 'world-engine:toggle-walk' event the engine listens for; the engine
// answers with 'world-engine:walk-mode' and this page swaps its label
// and footer hint. Orbit stays the default.
'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import NeuralBackpack from '@/components/world-engine/NeuralBackpack';
import AddToSolarSystemButton from '@/components/world-engine/AddToSolarSystemButton';
import UserWorldControls from '@/components/world/UserWorldControls';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { useEngineStore } from '@/lib/world-engine/useEngineStore';
import { readSeed } from '@/lib/world-engine/world-seed';
import { ENGINE_CONTROLS_HINT, ENGINE_WALK_HINT } from '@/lib/world-engine/datasheets/engine';

const WorldCanvas = dynamic(() => import('@/components/world-engine/WorldCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-black font-mono text-[#00ffcc] tracking-widest">
      Starting 3D engine...
    </div>
  ),
});

export default function EnginePage() {
  const [mode, setMode] = useState('orbit');

  // ADD TO HUB (Merlin, Nov 27, 2026 — Part 14): the world open in
  // this engine goes to the hub's orbit rings. Its identity is its
  // seed (lib/world-engine/world-seed.js) when it has one, else the
  // unsaved draft. NOTE — circle-orb tension, flagged not hidden:
  // this is a game screen, where the orb law governs controls, but
  // this page's existing controls are already rectangular pills
  // (Dashboard, Walk/Orbit), not orbs — so the Part 12 unified
  // rectangular .btn follows the page as it is, rather than breaking
  // either rule silently. Merlin's call whether this page goes orbs.
  const world = useEngineStore((s) => s.world);
  const worldSeed = readSeed(world || {});
  const engineHubItem = {
    id: worldSeed ? 'world-seed:' + worldSeed : 'world-draft',
    kind: 'world',
    name: worldSeed ? 'World ' + worldSeed : 'My world',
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

      <UserWorldControls
        accent="#00ffcc"
        info={mode === 'walk'
          ? 'Walking your world. Joystick walks true — push right to go right, up to go forward. Swipe to look; the view eases back to centre while you move. BASE returns to where you landed. Your place is saved on this device.'
          : 'Orbiting your world. Drag to look around it, pinch or scroll to zoom. Tap WALK to land and walk it with the universal controls.'}
        showJoystick={mode === 'walk'}
        onJoystick={(x, y) => window.dispatchEvent(new CustomEvent('world-engine:joystick', { detail: { x, y } }))}
      >
        <OrbButton accent="#00ffcc" href="/world-engine/dashboard" ariaLabel="Back to dashboard"><OrbLabel>DASH</OrbLabel></OrbButton>
        {mode === 'walk' && (
          <OrbButton accent="#00ffcc" ariaLabel="Return to base spawn"
            onClick={() => window.dispatchEvent(new CustomEvent('world-engine:base'))}><OrbLabel>BASE</OrbLabel></OrbButton>
        )}
      </UserWorldControls>
      <div style={{ position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 30, display: 'flex', gap: 6 }}>
        <OrbButton accent="#00ffcc" active={mode === 'walk'} ariaLabel={mode === 'walk' ? 'Orbit view' : 'Walk this world'} onClick={toggleWalk}>
          <OrbLabel>{mode === 'walk' ? 'ORBIT' : 'WALK'}</OrbLabel>
        </OrbButton>
      </div>
      <div style={{ position: 'absolute', right: 12, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 30 }}>
        <AddToSolarSystemButton item={engineHubItem} />
      </div>
      
      <div style={{ position: 'absolute', right: 12, bottom: 'calc(env(safe-area-inset-bottom,0px) + 196px)', zIndex: 30 }}>
        <NeuralBackpack />
      </div>

      <div className="pointer-events-none absolute bottom-6 right-6 z-10 hidden md:block">
        <p className="font-mono text-[10px] text-gray-500 tracking-widest text-right leading-relaxed">
          {mode === 'walk' ? ENGINE_WALK_HINT : ENGINE_CONTROLS_HINT}
        </p>
      </div>
    </main>
    {/* Safari bottom-bar clearance: blank space under the fixed 3D viewport */}
    <div aria-hidden="true" className="player-clear" />
    </>
  );
}
