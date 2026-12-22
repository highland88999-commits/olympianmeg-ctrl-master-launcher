'use client';
// Paris around the guillotine plaza (Merlin Dec 16 2026).
// Circle orbs only, INFO 7 s fade, universal ATTACK orb, horse
// orbs, joystick true directions, fullscreen top-right, zero
// overlaps. GUILLOTINE orb links the existing /guillotine game.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import ControlsCore from '@/components/world/ControlsCore'; // universal controls (Dec 21 2026): old joystick deleted
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';
import VehicleSpawnPanel from '@/components/world/VehicleSpawnPanel';
import {
  FARE, METRO_LINES, METRO_STATIONS, PARIS_RESEARCH, PARIS_WRAP_CATALOG,
  SEINE_POINTS, parisSummary,
} from '@/lib/paris/city';

const wrapUrl = (key) => `/textures/${PARIS_WRAP_CATALOG[key]}.jpg`;

const ParisScene = dynamic(() => import('@/components/paris/ParisScene'), { ssr: false });
const ACCENT = '#d8a83c';
const SUMMARY = parisSummary();
const mapX = (x) => ((x + 1750) / 3750) * 300;
const mapZ = (z) => ((z + 1150) / 2500) * 230;

export default function ParisPage() {
  const inputRef = useRef({ x: 0, y: 0, up: 0 });
  const modeRef = useRef('walk');
  const fireRef = useRef(null);
  const [mode, setMode] = useState('walk');
  const [infoOpen, setInfoOpen] = useState(true);
  const [infoPage, setInfoPage] = useState('city');
  const [transitState, setTransitState] = useState(null);
  const [spawnOpen, setSpawnOpen] = useState(false);
  const transitRef = useRef({ action: null, state: null, justBoarded: false });
  const fadeRef = useRef(null);
  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), 7000);
  }, []);
  useEffect(() => { document.title = 'Paris — Olympus'; armFade(); }, [armFade]);
  useEffect(() => {
    const id = setInterval(() => {
      const tr = transitRef.current;
      if (tr.justBoarded) { tr.justBoarded = false; setInfoOpen(true); armFade(); }
      setTransitState((prev) =>
        (JSON.stringify(prev) === JSON.stringify(tr.state) ? prev : tr.state));
    }, 300);
    return () => clearInterval(id);
  }, [armFade]);
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement)
      el.requestFullscreen().catch(() => {});
  }, []);
  const horse = useHorseMount();
  const [skyMode, setSkyMode] = useState('auto'); // auto | day | night
  const skyRef = useRef('auto');
  const cycleSky = () => {
    const next = skyMode === 'auto' ? 'day' : skyMode === 'day' ? 'night' : 'auto';
    setSkyMode(next); skyRef.current = next;
  };
  // Stable identity (Merlin Dec 20 snap-back root cause): an inline
  // registerFire changed every render, ParisScene's effect listed
  // it as a dependency, so the whole scene rebuilt — player reset
  // to spawn — on every transit-state update.
  const registerFire = useCallback((fn) => { fireRef.current = fn; }, []);
  const combat = useCombatMode({
    realm: 'paris',
    onFire: (profile) => (fireRef.current ? fireRef.current(profile) : { hit: false }),
    onJump: () => {},
  });
  const toggleMode = () => {
    const next = mode === 'walk' ? 'fly' : 'walk';
    setMode(next); modeRef.current = next;
  };
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#0d1016', overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif', color: '#f2ead8' }}>
      <ParisScene inputRef={inputRef} modeRef={modeRef} combatRef={combat.combatRef}
        horseRef={horse.horseRef} transitRef={transitRef} skyRef={skyRef}
        registerFire={registerFire} />
      <header style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 14px)', left: 16,
        maxWidth: 'calc(100vw - 170px)', pointerEvents: 'none', zIndex: 5,
        padding: '10px 14px', borderRadius: 14,
        backgroundImage: `linear-gradient(rgba(10,10,18,0.42), rgba(10,10,18,0.55)), url(${wrapUrl('hero')})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: ACCENT }}>OLYMPUS // EARTH 1</div>
        <h1 style={{ margin: '4px 0 2px', fontSize: 'clamp(1.4rem,6vw,2.3rem)', letterSpacing: 6, fontWeight: 800 }}>
          PARIS
        </h1>
        <div style={{ fontSize: 12 }}>Place de la Concorde · the guillotine plaza</div>
      </header>
      
      <OrbButton fn="info" accent={ACCENT} active={infoOpen} ariaLabel="Toggle info"
        onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      {infoOpen && (
        <section aria-label="Paris information" style={{
          position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 104px)',
          width: 'min(330px, calc(100vw - 24px))', maxHeight: 'min(400px, calc(100dvh - 480px))',
          overflowY: 'auto', zIndex: 5, borderRadius: 16, border: `1px solid ${ACCENT}`,
          padding: '14px 16px', fontSize: 13.5, lineHeight: 1.55,
          backgroundImage: `linear-gradient(rgba(10,10,14,0.88), rgba(10,10,14,0.92)), url(${wrapUrl(infoPage === 'map' ? 'metroMapPanel' : 'infoPanel')})`,
          backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            {[['city', 'CITY'], ['map', 'MAP']].map(([page, label]) => (
              <button key={page} type="button" aria-label={`Info ${label}`}
                onClick={() => { setInfoPage(page); armFade(); }}
                style={{ width: 46, height: 46, borderRadius: '50%', cursor: 'pointer',
                  border: `2px solid ${ACCENT}`, fontWeight: 800, fontSize: 10,
                  background: infoPage === page ? ACCENT : 'rgba(0,0,0,0.55)',
                  color: infoPage === page ? '#160a04' : ACCENT }}>{label}</button>
            ))}
            {transitState && transitState.readout && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                  background: transitState.readout.colour,
                  color: transitState.readout.service === '1' ? '#181c22' : '#fff',
                  fontWeight: 800, display: 'inline-flex', alignItems: 'center',
                  justifyContent: 'center' }}>
                  {transitState.readout.service}
                </span>
                <span>
                  {transitState.readout.atStation
                    ? `At ${transitState.readout.atStation}`
                    : `Next: ${transitState.readout.nextStation}`}
                  <br />to {transitState.readout.terminal}
                </span>
              </div>
            )}
          </div>
          {infoPage === 'map' ? (
            <>
              <svg viewBox="0 0 300 230" style={{ width: '100%', height: 230, display: 'block',
                borderRadius: 10,
                backgroundImage: `linear-gradient(rgba(16,20,28,0.82), rgba(16,20,28,0.82)), url(${wrapUrl('metroMapPanel')})`,
                backgroundSize: 'cover', backgroundPosition: 'center' }} aria-label="Métro map">
                <polyline fill="none" stroke="#3d6d7d" strokeWidth="7" opacity="0.8"
                  points={SEINE_POINTS.map(([x, z]) => `${mapX(x)},${mapZ(z)}`).join(' ')} />
                {METRO_LINES.map((line) => (
                  <polyline key={line.id} fill="none" strokeWidth="1.8" opacity="0.9"
                    stroke={line.colour}
                    points={line.stations.map((name) => {
                      const st = METRO_STATIONS[name];
                      return `${mapX(st.x)},${mapZ(st.z)}`;
                    }).join(' ')} />
                ))}
                {Object.values(METRO_STATIONS).map((st) => (
                  <circle key={st.name} r="1.6" fill="#f2ead8"
                    cx={mapX(st.x)} cy={mapZ(st.z)} />
                ))}
                {transitState && typeof transitState.x === 'number' && (
                  <circle r="4.5" fill="none" stroke="#ffffff" strokeWidth="2"
                    cx={mapX(transitState.x)} cy={mapZ(transitState.z)} />
                )}
              </svg>
              <p style={{ margin: '8px 0 0' }}>
                The real Métro: {PARIS_RESEARCH.metroLines} lines,{' '}
                {PARIS_RESEARCH.metroStations} stations, {PARIS_RESEARCH.metroKm} km,
                opened {PARIS_RESEARCH.metroOpened}. Here {SUMMARY.metroLinesBuilt} lines
                and {SUMMARY.metroStationsBuilt} stations are built to enter and ride —
                green Guimard entrance, stairs, mezzanine, vaulted platform, train.
                Line 6 runs on its viaduct in the west. Riding is free — {FARE.status}.
              </p>
            </>
          ) : (
            <>
              <p style={{ margin: '0 0 8px' }}>
                You stand in Place de la Concorde, Paris&apos;s largest square. As Place
                de la Révolution it held the guillotine: Louis XVI on 21 January 1793,
                Marie Antoinette that October, {PARIS_RESEARCH.concordeGuillotinings.toLocaleString()}{' '}
                executions here in all. The Luxor Obelisk rose at its centre in 1836.
                The scaffold to the west marks the site — the GUILLOTINE orb opens the game.
              </p>
              <p style={{ margin: '0 0 8px' }}>
                Around you: {PARIS_RESEARCH.arrondissements} arrondissements in their
                spiral, the Seine and its islands and bridges, Haussmann boulevards of
                cream limestone under zinc roofs, café terraces, Morris columns and
                Wallace fountains. Climb the Eiffel Tower by its leg stairs or the LIFT
                orb, floor by floor to the tip platform. Under Denfert-Rochereau the
                Catacombs wait — real ossuary 20 m down, remains of some{' '}
                {(PARIS_RESEARCH.catacombsRemains / 1000000).toFixed(0)} million Parisians;
                here the galleries run at mirror depth, entrance to exit.
              </p>
              <p style={{ margin: 0 }}>
                {transitState && transitState.arrondissement
                  ? `You are in the ${transitState.arrondissement}. `
                  : ''}
                {transitState && transitState.station
                  ? `Nearest Métro: ${transitState.station}. `
                  : ''}
                {transitState && transitState.catacombsFeature
                  ? `Catacombs: ${transitState.catacombsFeature}. `
                  : ''}
                {transitState && transitState.eiffelFloor
                  ? `Eiffel Tower: ${transitState.eiffelFloor}. `
                  : ''}
                Joystick walks, drag looks, FLY rises over the zinc roofs, the horse orb
                summons your horse. Everything solid is visible, the city streams by
                region, and it never ends — no walls anywhere.
              </p>
            </>
          )}
        </section>
      )}
      <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 6 }}>
        <ControlsCore world="paris" accent={ACCENT} joystickBg={wrapUrl('joystickBase')} onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }}>
          {(!combat.combatOn || (transitState && transitState.canLift
            && !(transitState.canBoard || transitState.canExit))) ? (<>
          {!combat.combatOn && (
            <OrbButton accent={ACCENT} art={wrapUrl('guillotineOrb')} size={72} href="/guillotine" ariaLabel="Play the guillotine game">
              <OrbLabel>GUILLOTINE</OrbLabel>
            </OrbButton>
          )}
          {transitState && transitState.canLift
            && !(transitState.canBoard || transitState.canExit) && (
            <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} ariaLabel={transitState.liftLabel || 'Eiffel lift'}
              onClick={() => { transitRef.current.action = 'lift'; }}>
              <OrbLabel>LIFT</OrbLabel>
            </OrbButton>
          )}
          {transitState?.vehicle?.cutscene ? (
            <OrbButton accent={ACCENT} active ariaLabel="Skip vehicle entry"
              onClick={() => { transitRef.current.action = 'skip-cutscene'; }}>
              <OrbLabel>SKIP</OrbLabel>
            </OrbButton>
          ) : transitState?.vehicle?.driving ? (
            <OrbButton accent={ACCENT} active ariaLabel="Exit vehicle"
              onClick={() => { transitRef.current.action = 'exit-car'; }}>
              <OrbLabel>EXIT</OrbLabel>
            </OrbButton>
          ) : (<>
            {transitState?.vehicle?.near && (
              <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} active
                ariaLabel="Grab or hijack nearest vehicle"
                onClick={() => { transitRef.current.action = 'grab'; }}>
                <OrbLabel>GRAB</OrbLabel>
              </OrbButton>
            )}
            <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} active={spawnOpen}
              ariaLabel="Spawn vehicle list" onClick={() => setSpawnOpen((v) => !v)}>
              <OrbLabel>VEHICLE</OrbLabel>
            </OrbButton>
          </>)}
          </>) : null}
        </ControlsCore>
      </div>
      {/* Mode column stands down in combat (mega-city pattern): the
          combat cluster anchored at bottom 162 spans up to ~378 and
          would sit on this column (bottom 236+). Leaving combat via
          the ATTACK toggle-out brings the column back. */}
      {!combat.combatOn && (
      <div style={{ position: 'absolute', right: 10, bottom: 'calc(env(safe-area-inset-bottom,0px) + 236px)',
        display: 'flex', flexDirection: 'column', gap: 10, zIndex: 6 }}>
        <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} active={mode === 'fly'} ariaLabel="Toggle fly" onClick={toggleMode}>
          <OrbLabel>{mode === 'fly' ? 'WALK' : 'FLY'}</OrbLabel>
        </OrbButton>
        {mode === 'fly' && (
          <>
            <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} ariaLabel="Fly up"
              onClick={() => { inputRef.current.up = inputRef.current.up > 0 ? 0 : 1; }}>
              <OrbLabel>UP</OrbLabel>
            </OrbButton>
            <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} ariaLabel="Fly down"
              onClick={() => { inputRef.current.up = inputRef.current.up < 0 ? 0 : -1; }}>
              <OrbLabel>DOWN</OrbLabel>
            </OrbButton>
          </>
        )}
        <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} active={skyMode !== 'auto'}
          ariaLabel={`Sky ${skyMode} — tap to cycle auto, day, night`} onClick={cycleSky}>
          <OrbLabel>{skyMode === 'auto' ? 'AUTO' : skyMode === 'day' ? 'DAY' : 'NIGHT'}</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} href="/" ariaLabel="Leave Paris, return to hub">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      )}
      {transitState && (transitState.canBoard || transitState.canExit) && (
        <OrbButton accent={ACCENT} art={wrapUrl('orbFace')} ariaLabel={transitState.canExit ? 'Exit train' : 'Board train'}
          onClick={() => { transitRef.current.action = transitState.canExit ? 'exit' : 'board'; }}
          style={{ position: 'absolute', left: 16,
            bottom: 'calc(env(safe-area-inset-bottom,0px) + 370px)', zIndex: 6 }}>
          <OrbLabel>{transitState.canExit ? 'EXIT' : 'BOARD'}</OrbLabel>
        </OrbButton>
      )}
      {transitState?.vehicle?.notice && (
        <div style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
          bottom: 'calc(env(safe-area-inset-bottom,0px) + 240px)', zIndex: 6,
          background: 'rgba(8,12,18,0.88)', border: `1px solid ${ACCENT}`, borderRadius: 999,
          padding: '7px 14px', fontSize: 12.5, fontWeight: 700, pointerEvents: 'none',
          maxWidth: 'calc(100vw - 180px)', textAlign: 'center' }}>
          {transitState.vehicle.notice}
          {transitState.vehicle.heat > 0 ? ` · HEAT ${'★'.repeat(Math.min(5, transitState.vehicle.heat))}` : ''}
          {transitState.vehicle.driving && !transitState.vehicle.cutscene
            ? ` · ${transitState.vehicle.speedKmh} km/h` : ''}
        </div>
      )}
      {spawnOpen && !transitState?.vehicle?.driving && (
        <VehicleSpawnPanel accent={ACCENT}
          onPick={(id) => { transitRef.current.action = `spawn:${id}`; setSpawnOpen(false); }} />
      )}
      <HorseOrbs horse={horse} accent={ACCENT}
        style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 238px)' }} />
      {/* bottom 162: 104 sat on the Concourse master orb (96-152). */}
      <AttackOrbCombat {...combatHudProps(combat, { bottom: 162, right: 16 })} />
    </main>
  );
}
