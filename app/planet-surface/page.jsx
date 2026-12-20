'use client';
// Planet surface spawn (Merlin Dec 16): click a solar planet,
// land and walk it. Circle orbs, INFO 7 s, universal ATTACK.
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import WalkJoystick from '@/components/world/WalkJoystick';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import { archetypeById } from '@/lib/solar/planets';
import { SURFACE_IDENTITY } from '@/components/planet-surface/PlanetSurfaceScene';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';

const Scene = dynamic(() => import('@/components/planet-surface/PlanetSurfaceScene'), { ssr: false });

function Surface() {
  const params = useSearchParams();
  const kind = params.get('kind') || 'terran';
  const arch = archetypeById(kind);
  const name = params.get('name') || (arch ? arch.name : 'Planet');
  const accent = (SURFACE_IDENTITY[kind] || SURFACE_IDENTITY.terran).accent;
  const inputRef = useRef({ x: 0, y: 0, up: 0 });
  const modeRef = useRef('walk');
  const fireRef = useRef(null);
  const [mode, setMode] = useState('walk');
  const [infoOpen, setInfoOpen] = useState(true);
  const fadeRef = useRef(null);
  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), 7000);
  }, []);
  useEffect(() => { document.title = `${name} surface — Olympus`; armFade(); }, [name, armFade]);
  const horse = useHorseMount();
  const combat = useCombatMode({ realm: `planet-${kind}`,
    onFire: (p) => (fireRef.current ? fireRef.current(p) : { hit: false }), onJump: () => {} });
  const toggleMode = () => { const n = mode === 'walk' ? 'fly' : 'walk'; setMode(n); modeRef.current = n; };
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#04060e', overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif', color: '#eef2f6' }}>
      <Scene kind={kind} inputRef={inputRef} modeRef={modeRef} horseRef={horse.horseRef}
        registerFire={(fn) => { fireRef.current = fn; }} />
      <header style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 14px)', left: 16,
        maxWidth: 'calc(100vw - 170px)', pointerEvents: 'none', zIndex: 5,
        textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: accent }}>OLYMPUS // PLANET SURFACE</div>
        <h1 style={{ margin: '4px 0 2px', fontSize: 'clamp(1.4rem,6vw,2.3rem)', letterSpacing: 4, fontWeight: 800 }}>
          {String(name).toUpperCase()}
        </h1>
        <div style={{ fontSize: 12 }}>{arch ? arch.blurb : 'Walkable endless surface'}</div>
      </header>
      <OrbButton fn="fullscreen" accent={accent} ariaLabel="Fullscreen"
        onClick={() => { const el = document.documentElement;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      <OrbButton fn="info" accent={accent} active={infoOpen} ariaLabel="Toggle info"
        onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      {infoOpen && (
        <section style={{ position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 104px)',
          width: 'min(320px, calc(100vw - 24px))', zIndex: 5, borderRadius: 16,
          border: `1px solid ${accent}`, padding: '14px 16px', background: 'rgba(6,10,14,0.92)',
          fontSize: 13.5, lineHeight: 1.55 }}>
          You landed on {name}. The surface streams by region and never ends.
          Trees and rocks are solid, creatures roam, joystick walks true,
          drag looks, FLY rises. Click any planet in solar space to land on it.
        </section>
      )}
      <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 6 }}>
        <WalkJoystick size={118} onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }} />
      </div>
      {/* Mode column stands down in combat (mega-city pattern): the
          combat cluster anchored at bottom 162 spans up to ~378 and
          would sit on this column (bottom 236+). Leaving combat via
          the ATTACK toggle-out brings the column back. */}
      {!combat.combatOn && (
      <div style={{ position: 'absolute', right: 10, bottom: 'calc(env(safe-area-inset-bottom,0px) + 236px)',
        display: 'flex', flexDirection: 'column', gap: 10, zIndex: 6 }}>
        <OrbButton accent={accent} active={mode === 'fly'} ariaLabel="Toggle fly" onClick={toggleMode}>
          <OrbLabel>{mode === 'fly' ? 'WALK' : 'FLY'}</OrbLabel>
        </OrbButton>
        {mode === 'fly' && (<>
          <OrbButton accent={accent} ariaLabel="Fly up"
            onClick={() => { inputRef.current.up = inputRef.current.up > 0 ? 0 : 1; }}><OrbLabel>UP</OrbLabel></OrbButton>
          <OrbButton accent={accent} ariaLabel="Fly down"
            onClick={() => { inputRef.current.up = inputRef.current.up < 0 ? 0 : -1; }}><OrbLabel>DOWN</OrbLabel></OrbButton>
        </>)}
        <OrbButton accent={accent} href="/solar-suite" ariaLabel="Return to solar space">
          <OrbLabel>ORBIT</OrbLabel>
        </OrbButton>
        <OrbButton accent={accent} href="/" ariaLabel="Leave, return to hub">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      )}
      <HorseOrbs horse={horse} accent={accent}
        style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 238px)' }} />
      {/* bottom 162: 104 sat on the Concourse master orb (96-152). */}
      <AttackOrbCombat {...combatHudProps(combat, { bottom: 162, right: 16 })} />
    </main>
  );
}
export default function PlanetSurfacePage() {
  return <Suspense fallback={null}><Surface /></Suspense>;
}
