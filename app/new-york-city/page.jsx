'use client';
// New York City accurate mirror around Lady Liberty (Merlin
// Dec 16 2026). Circle orbs only, INFO 7 s fade, universal ATTACK
// orb, horse orbs, joystick true directions, fullscreen top-right,
// zero overlaps.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import WalkJoystick from '@/components/world/WalkJoystick';
import AttackOrbCombat from '@/components/combat/AttackOrbCombat';
import { combatHudProps, useCombatMode } from '@/components/combat/useCombatMode';
import { NYC_BOROUGHS, NYC_RESEARCH } from '@/lib/nyc/city';
import { SUBWAY_LINES, SUBWAY_STATIONS, TRUNK_COLOURS, builtStations } from '@/lib/nyc/subway';
import { FARE } from '@/lib/nyc/subway-ride';
import { useHorseMount, HorseOrbs } from '@/components/horse/HorseMount';
import { nearNycPortal } from '@/lib/coney-island/park';

const NycScene = dynamic(() => import('@/components/nyc/NycScene'), { ssr: false });
const ACCENT = '#f5b81e';

export default function NewYorkCityPage() {
  const inputRef = useRef({ x: 0, y: 0, up: 0 });
  const modeRef = useRef('walk');
  const fireRef = useRef(null);
  const [mode, setMode] = useState('walk');
  const [infoOpen, setInfoOpen] = useState(true);
  const [infoPage, setInfoPage] = useState('city');
  const [transitState, setTransitState] = useState(null);
  const transitRef = useRef({ action: null, state: null, justBoarded: false });
  const fadeRef = useRef(null);
  const armFade = useCallback(() => {
    if (fadeRef.current) clearTimeout(fadeRef.current);
    fadeRef.current = setTimeout(() => setInfoOpen(false), 7000);
  }, []);
  useEffect(() => { document.title = 'New York City — Olympus'; armFade(); }, [armFade]);
  useEffect(() => {
    const id = setInterval(() => {
      const tr = transitRef.current;
      if (tr.justBoarded) { tr.justBoarded = false; setInfoOpen(true); armFade(); }
      setTransitState((prev) => (JSON.stringify(prev) === JSON.stringify(tr.state) ? prev : tr.state));
    }, 300);
    return () => clearInterval(id);
  }, [armFade]);
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
  }, []);
  const horse = useHorseMount();
  // Coney Island gate: the Wonder Wheel landmark in Brooklyn is the
  // portal into the amusement park (Merlin, Dec 16 2026).
  const nearConey = !!(transitState && typeof transitState.x === 'number'
    && nearNycPortal(transitState.x, transitState.z));
  const combat = useCombatMode({
    realm: 'new-york-city',
    onFire: (profile) => (fireRef.current ? fireRef.current(profile) : { hit: false }),
    onJump: () => {},
  });
  const toggleMode = () => {
    const next = mode === 'walk' ? 'fly' : 'walk';
    setMode(next); modeRef.current = next;
  };
  return (
    <main style={{ position: 'fixed', inset: 0, background: '#0a1018', overflow: 'hidden',
      fontFamily: 'system-ui, sans-serif', color: '#eef2f6' }}>
      <NycScene inputRef={inputRef} modeRef={modeRef} combatRef={combat.combatRef} horseRef={horse.horseRef}
        transitRef={transitRef}
        registerFire={(fn) => { fireRef.current = fn; }} />
      <header style={{ position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 14px)', left: 16,
        maxWidth: 'calc(100vw - 170px)', pointerEvents: 'none', zIndex: 5,
        textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
        <div style={{ fontSize: 11, letterSpacing: 4, color: ACCENT }}>OLYMPUS // EARTH 1</div>
        <h1 style={{ margin: '4px 0 2px', fontSize: 'clamp(1.4rem,6vw,2.3rem)', letterSpacing: 4, fontWeight: 800 }}>
          NEW YORK CITY
        </h1>
        <div style={{ fontSize: 12 }}>Five boroughs · 1811 grid · Liberty harbour</div>
      </header>
      <OrbButton fn="fullscreen" accent={ACCENT} ariaLabel="Fullscreen"
        onClick={() => { const el = document.documentElement;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }}
        style={{ position: 'absolute', right: 10, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>FULL</OrbLabel>
      </OrbButton>
      <OrbButton fn="info" accent={ACCENT} active={infoOpen} ariaLabel="Toggle info"
        onClick={() => { setInfoOpen((v) => !v); if (!infoOpen) armFade(); }}
        style={{ position: 'absolute', right: 76, top: 'calc(env(safe-area-inset-top,0px) + 14px)', zIndex: 6 }}>
        <OrbLabel>INFO</OrbLabel>
      </OrbButton>
      {infoOpen && (
        <section aria-label="New York information" style={{
          position: 'absolute', left: 12, top: 'calc(env(safe-area-inset-top,0px) + 104px)',
          width: 'min(330px, calc(100vw - 24px))', maxHeight: 'min(400px, calc(100dvh - 480px))',
          overflowY: 'auto', zIndex: 5, borderRadius: 16, border: `1px solid ${ACCENT}`,
          padding: '14px 16px', background: 'rgba(8,12,18,0.92)', fontSize: 13.5, lineHeight: 1.55 }}>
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
                  background: transitState.readout.colour, color: '#fff', fontWeight: 800,
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  {transitState.readout.service}
                </span>
                <span>
                  {transitState.readout.atStation
                    ? `At ${transitState.readout.atStation}`
                    : `Next: ${transitState.readout.nextStation}`}
                  <br />to {transitState.readout.terminal}
                  {transitState.readout.express ? ' · express' : ' · local'}
                  {transitState.readout.underRiver ? ' · under the river' : ''}
                </span>
              </div>
            )}
          </div>
          {infoPage === 'map' ? (
            <>
              <svg viewBox="0 0 300 230" style={{ width: '100%', height: 230, display: 'block',
                background: '#10141c', borderRadius: 10 }} aria-label="Subway map">
                {SUBWAY_LINES.map((line, li) => (
                  <polyline key={li} fill="none" strokeWidth="1.6" opacity="0.85"
                    stroke={TRUNK_COLOURS[line.trunk]}
                    points={line.stops.map((st) =>
                      `${((st.x + 420) / 2350) * 300},${((st.z + 5750) / 7200) * 230}`).join(' ')} />
                ))}
                {builtStations().map((st) => (
                  <circle key={st.id} r="1.7" fill="#f2ead8"
                    cx={((st.x + 420) / 2350) * 300} cy={((st.z + 5750) / 7200) * 230} />
                ))}
                {transitState && typeof transitState.x === 'number' && (
                  <circle r="4.5" fill="none" stroke="#ffffff" strokeWidth="2"
                    cx={((transitState.x + 420) / 2350) * 300}
                    cy={((transitState.z + 5750) / 7200) * 230} />
                )}
              </svg>
              <p style={{ margin: '8px 0 0' }}>
                The real subway: {NYC_RESEARCH.subwayStations} stations,{' '}
                {NYC_RESEARCH.subwayRoutes} routes, {NYC_RESEARCH.subwayTrackMiles} track-miles,
                running 24/7 since 1904. Here {SUBWAY_STATIONS.length} stations are mapped and{' '}
                {builtStations().length} are built to enter and ride — green-iron entrance,
                stairs, mezzanine, platform, train. Express trains skip local stops.
                Staten Island has no subway; its railway is labelled as itself.
                Riding is free — {FARE.status}.
              </p>
            </>
          ) : (
            <>
              <p style={{ margin: '0 0 8px' }}>
                A mirror of the real city: {NYC_BOROUGHS.map((b) => b.name).join(', ')} in
                their real places, {NYC_RESEARCH.population.toLocaleString()} people, about{' '}
                {(NYC_RESEARCH.buildingsTotal / 1000000).toFixed(2)} million buildings — most of
                them low. Only {NYC_RESEARCH.over100ft.toLocaleString()} pass 100 feet, so the
                towers cluster downtown and midtown over a low carpet, the way the real skyline does.
              </p>
              <p style={{ margin: '0 0 8px' }}>
                Manhattan follows the 1811 grid — 12 avenues, long narrow blocks, Broadway
                cutting diagonally through it, Central Park carved out between 59th and 110th.
                Sidewalks keep their furnishing, clear path and frontage; pedestrians cross on
                the walk signal; taxis, buses and trucks obey their lights. Grand Central,
                Penn Station, the Met, the library, the UN and Yankee Stadium are walk-in.
              </p>
              <p style={{ margin: 0 }}>
                {transitState && transitState.station
                  ? `Nearest station: ${transitState.station}. `
                  : ''}
                Find a green-iron subway entrance with globe lamps, walk down through the
                turnstiles, and ride — BOARD and EXIT orbs appear at the platform. Joystick
                walks, drag looks, FLY rises over the skyline, the horse orb summons your
                horse. Down in Brooklyn the Wonder Wheel gate at Coney Island
                portals into the amusement park — walk up and tap CONEY. Everything solid is visible, the city streams by region, and it never
                ends — no walls anywhere.
              </p>
            </>
          )}
        </section>
      )}
      <div style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)', zIndex: 6 }}>
        <WalkJoystick size={118} onMove={(x, y) => { inputRef.current.x = x; inputRef.current.y = y; }} />
      </div>
      <div style={{ position: 'absolute', right: 10, bottom: 'calc(env(safe-area-inset-bottom,0px) + 236px)',
        display: 'flex', flexDirection: 'column', gap: 10, zIndex: 6 }}>
        <OrbButton accent={ACCENT} active={mode === 'fly'} ariaLabel="Toggle fly" onClick={toggleMode}>
          <OrbLabel>{mode === 'fly' ? 'WALK' : 'FLY'}</OrbLabel>
        </OrbButton>
        {mode === 'fly' && (
          <>
            <OrbButton accent={ACCENT} ariaLabel="Fly up"
              onClick={() => { inputRef.current.up = inputRef.current.up > 0 ? 0 : 1; }}>
              <OrbLabel>UP</OrbLabel>
            </OrbButton>
            <OrbButton accent={ACCENT} ariaLabel="Fly down"
              onClick={() => { inputRef.current.up = inputRef.current.up < 0 ? 0 : -1; }}>
              <OrbLabel>DOWN</OrbLabel>
            </OrbButton>
          </>
        )}
        <OrbButton accent={ACCENT} href="/statue-of-liberty" ariaLabel="Visit Lady Liberty exhibit">
          <OrbLabel>LIBERTY</OrbLabel>
        </OrbButton>
        <OrbButton accent={ACCENT} href="/" ariaLabel="Leave New York, return to hub">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </div>
      {nearConey && !(transitState && (transitState.canBoard || transitState.canExit)) && (
        <OrbButton accent={ACCENT} href="/coney-island"
          ariaLabel="Enter Coney Island amusement park through the Wonder Wheel gate"
          style={{ position: 'absolute', left: 16,
            bottom: 'calc(env(safe-area-inset-bottom,0px) + 304px)', zIndex: 6 }}>
          <OrbLabel>CONEY</OrbLabel>
        </OrbButton>
      )}
      {transitState && (transitState.canBoard || transitState.canExit) && (
        <OrbButton accent={ACCENT} ariaLabel={transitState.canExit ? 'Exit train' : 'Board train'}
          onClick={() => { transitRef.current.action = transitState.canExit ? 'exit' : 'board'; }}
          style={{ position: 'absolute', left: 16,
            bottom: 'calc(env(safe-area-inset-bottom,0px) + 304px)', zIndex: 6 }}>
          <OrbLabel>{transitState.canExit ? 'EXIT' : 'BOARD'}</OrbLabel>
        </OrbButton>
      )}
      <HorseOrbs horse={horse} accent={ACCENT}
        style={{ left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 238px)' }} />
      <AttackOrbCombat {...combatHudProps(combat, { bottom: 104, right: 16 })} />
    </main>
  );
}
