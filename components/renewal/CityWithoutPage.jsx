'use client';

// components/renewal/CityWithoutPage.jsx — fullscreen shell for
// Moscow / London, England if the Renewal Plan never happens.
// Same universal ControlsCore (Skyscraper template) as the Renewal
// worlds and New York Without Renewal: joystick, INFO/REALM orbs,
// character picker, grapple, 1ST/3RD, timeline slider with notches
// where the compass would be, compass below it, portal orbs out.
//
// CLEAN MODE (clean prop, Merlin Dec 22 2026): the same shell for
// the clean living mirrors (/moscow, /london) — no timeline at
// all, compass below the title stack pointing to the landmarks,
// clean INFO. Default off: the Without pages render as before.

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  CITY_YEAR_MIN, CITY_YEAR_MAX, CITY_YEAR_STEP,
  clampCityYear, cityTimeline, cityPortals,
} from '@/lib/renewal/city-without';
import { cleanPortals } from '@/lib/renewal/city-clean';

const CityWithoutScene = dynamic(() => import('@/components/renewal/CityWithoutScene'), { ssr: false, loading: () => null });

export default function CityWithoutPage({ city, clean = false }) {
  const router = useRouter();
  const inputRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0.32 });
  const viewRef = useRef('third');
  const keysRef = useRef(new Set());
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  const [hud, setHud] = useState(null);
  const [notice, setNotice] = useState('');
  const [year, setYear] = useState(CITY_YEAR_MIN);
  const [playing, setPlaying] = useState(false);
  const yearRef = useRef(CITY_YEAR_MIN);
  const setYearBoth = useCallback((y) => {
    const clamped = clampCityYear(y);
    yearRef.current = clamped;
    setYear(clamped);
  }, []);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      const next = yearRef.current + CITY_YEAR_STEP;
      if (next > CITY_YEAR_MAX) { setPlaying(false); return; }
      setYearBoth(next);
    }, 650);
    return () => clearInterval(id);
  }, [playing, setYearBoth]);
  const accent = city.accent;
  const portals = clean ? cleanPortals(city) : cityPortals(city);

  useEffect(() => { document.title = `${city.title} — Olympus`; }, [city.title]);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  }, []);

  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) return;
      e.preventDefault(); keysRef.current.add(key); applyKeys();
    };
    const up = (e) => { keysRef.current.delete(String(e.key || '').toLowerCase()); applyKeys(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [applyKeys]);

  const onPortal = useCallback((portal) => {
    setNotice(`Portal → ${portal.label}`);
    router.push(portal.route);
  }, [router]);
  const onHud = useCallback((h) => setHud(h), []);
  const toggleView = () => {
    const next = viewMode === 'first' ? 'third' : 'first';
    setViewMode(next); viewRef.current = next;
  };

  const onPointerDown = (e) => {
    if (e.target.closest && e.target.closest('button,a,input')) return;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (d.id !== e.pointerId) return;
    lookRef.current.yaw -= (e.clientX - d.x) * 0.0052;
    lookRef.current.pitch = Math.max(-0.15, Math.min(1.15, lookRef.current.pitch + (e.clientY - d.y) * 0.004));
    d.x = e.clientX; d.y = e.clientY;
  };
  const onPointerUp = (e) => { if (dragRef.current.id === e.pointerId) dragRef.current.id = null; };

  const info = clean ? (
    <>
      <p style={{ margin: '6px 0' }}>{city.intro}</p>
      <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
        {city.sights.map((z) => (
          <li key={z.index}>
            <strong>{z.index} · {z.name}</strong> — {z.blurb}
          </li>
        ))}
      </ol>
      <p style={{ margin: '6px 0' }}>
        Landmarks mirrored and labelled: {city.landmarks.map((l) => l.name.split(' — ')[0]).join(', ')}.
        Streets mirrored and labelled: {[...new Set(city.streets.map((st) => st.name))].join(', ')}.
        Parks: {city.parks.map((park) => park.name).join(', ')} — green and open.
      </p>
      <p style={{ margin: '6px 0' }}>
        Honest mirror: this is the clean, living {city.name} in the exact same
        layout as {city.name} Without Renewal — same river bend, same streets,
        same landmarks in their true places relative to each other — a labelled
        mirror model, not a survey. Blue sky wrap and sun, clean river with
        boats out, traffic moving, street trees and lamps lit, screens lit,
        the {city.transitName} running. Every surface in the city carries its
        own texture wrap. There is no timeline here: this city is simply alive.
        Portals lead out: {city.name} Without Renewal for contrast, the sister
        clean city, Paris, New York City, the Renewal system with all eight
        parts, and the Omega Tower elevator (Floor 17). Walk through a portal
        or tap it. Joystick moves true to your view; swipe to look; the compass
        points to each landmark.
      </p>
    </>
  ) : (
    <>
      <p style={{ margin: '6px 0' }}>{city.intro}</p>
      <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
        {city.zones.map((z) => (
          <li key={z.index}>
            <strong>{z.index} · {z.name}</strong> — {z.failure}
          </li>
        ))}
      </ol>
      <p style={{ margin: '6px 0' }}>
        Landmarks mirrored and labelled: {city.landmarks.map((l) => l.name.split(' — ')[0]).join(', ')}.
        Streets mirrored and labelled: {[...new Set(city.streets.map((s) => s.name))].join(', ')}.
      </p>
      <p style={{ margin: '6px 0' }}>
        Honest simulation: a labelled what-if model for contrast, not a forecast and
        not measured data. The counters cycle for show and say so.
      </p>
      <p style={{ margin: '6px 0' }}>
        It starts TODAY: we are managing pretty good, but there is still garbage
        everywhere you go and the centre is pretty bad already — litter underfoot,
        centre piles standing, light garbage and cardboard blowing in the wind.
        Scrub the timeline from today to 10,000 years in 100-year steps — or press
        play — and watch it worsen: garbage piles grow over the streets, the waste
        plants outgrow the skyline, smog thickens, the sun dims, the river and the
        {' '}{city.transitName} flood, towers crumble, traffic dies, even the gulls
        leave. The garbage flying in the wind — paper, cardboard, bags, cans —
        grows in ratio to the landfills themselves, and the windstorm gusts shove
        the cars sideways; now and then a cardboard sheet slaps you in the face,
        sticks a beat, then blows off. Every surface in the city carries its own
        texture wrap. Portals lead out: the Without Renewal world, the sister
        cities without renewal, the Renewal system with all eight parts, the
        Renewal Plan, and the Omega Tower elevator (Floor 17). Walk through a
        portal or tap it. Joystick moves true to your view; swipe to look.
      </p>
    </>
  );

  return (
    <main
      className="fixed inset-0 overflow-hidden bg-black text-white"
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <CityWithoutScene city={city} clean={clean} inputRef={inputRef} lookRef={lookRef} viewRef={viewRef} yearRef={yearRef} onPortal={onPortal} onHud={onHud} />

      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(430px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: clean ? 'rgba(6,32,48,0.85)' : 'rgba(20,12,4,0.85)', border: `1px solid ${accent}`, borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{city.title}</div>
        {hud && (
          <div role="status" style={{
            marginTop: 6, background: clean ? 'rgba(6,32,48,0.75)' : 'rgba(20,12,4,0.75)', borderRadius: 999, padding: '5px 12px',
            fontSize: 11.5, color: clean ? '#d8f3ff' : '#fde8c8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {clean ? `${hud.process.stageLabel} · living city` : `${hud.process.stageLabel} · ${hud.process.units}% worse (simulation)`}
            {hud.nearestPortal ? ` · portal ${hud.nearestPortal} ${hud.nearestDist} m` : ''}
          </div>
        )}
        {notice && (
          <div role="status" style={{ marginTop: 6, fontSize: 12, color: accent }}>{notice}</div>
        )}
      </div>

      {hud && (
        <div aria-label={clean ? 'Compass to landmarks' : 'Compass to every problem zone'} style={{
          position: 'absolute', left: '50%', top: clean ? 156 : 232, transform: 'translateX(-50%)', zIndex: 8,
          width: 'min(430px, calc(100vw - 150px))', height: 30, pointerEvents: 'none',
          background: clean ? 'rgba(6,32,48,0.75)' : 'rgba(20,12,4,0.75)', border: `1px solid ${accent}`,
          borderRadius: 999, overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', left: '50%', top: 2, bottom: 2, width: 2, background: accent, transform: 'translateX(-50%)' }} />
          {city.zones.map((z) => {
            const dx = z.x - hud.x; const dz = z.z - hud.z;
            const dist = Math.round(Math.hypot(dx, dz));
            const fx = -Math.sin(hud.lookYaw || 0); const fz = -Math.cos(hud.lookYaw || 0);
            const rel = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz);
            const left = 50 + Math.max(-48, Math.min(48, (rel / Math.PI) * 96));
            return (
              <div key={z.index} title={`${z.index} ${z.short} ${dist} m`} style={{
                position: 'absolute', left: `${left}%`, top: 3, transform: 'translateX(-50%)',
                width: 23, height: 23, borderRadius: '50%', textAlign: 'center', lineHeight: '23px',
                fontSize: 11, fontWeight: 900, color: '#1a1206', background: z.accent,
                opacity: Math.abs(rel) > 2.4 ? 0.45 : 1,
              }}>{z.index}</div>
            );
          })}
        </div>
      )}

      {!clean && (
      <div aria-label={`Timeline: years ${city.name} without renewal`} style={{
        position: 'absolute', left: '50%', top: 118, transform: 'translateX(-50%)', zIndex: 9,
        width: 'min(430px, calc(100vw - 150px))', pointerEvents: 'auto',
        background: 'rgba(20,12,4,0.85)', border: `1px solid ${accent}`,
        borderRadius: 18, padding: '7px 12px 9px', textAlign: 'center',
      }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: 0.6, color: '#fde8c8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {year === 0 ? `${city.name.toUpperCase()} · TODAY` : `${city.name.toUpperCase()} · YEAR ${year.toLocaleString()} WITHOUT RENEWAL`}
        </div>
        <div style={{ fontSize: 11, color: '#e8dcc8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {cityTimeline(city, year).era} · simulation
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
          <button type="button" aria-label={playing ? 'Pause timeline' : 'Play timeline'}
            onClick={() => { if (!playing && year >= CITY_YEAR_MAX) setYearBoth(CITY_YEAR_MIN); setPlaying(!playing); }}
            style={{ flex: '0 0 auto', width: 34, height: 34, borderRadius: '50%', border: `1px solid ${accent}`, background: 'rgba(245,158,11,0.18)', color: '#fde8c8', fontWeight: 900, fontSize: 13 }}>
            {playing ? '❚❚' : '▶'}
          </button>
          <span style={{ fontSize: 10.5, color: '#e8dcc8' }}>TODAY</span>
          <input type="range" aria-label={`Years ${city.name} without renewal, today to 10000 in steps of 100`}
            min={CITY_YEAR_MIN} max={CITY_YEAR_MAX} step={CITY_YEAR_STEP} value={year}
            onChange={(e) => { setPlaying(false); setYearBoth(Number(e.target.value)); }}
            style={{ flex: 1, accentColor: accent, minWidth: 0 }} />
          <span style={{ fontSize: 10.5, color: '#e8dcc8' }}>10,000</span>
        </div>
        <div aria-hidden="true" style={{ position: 'relative', height: 16, margin: '2px 44px 0 78px' }}>
          {Array.from({ length: 21 }, (_, i) => i * 500).map((tickYear) => {
            const major = tickYear % 2500 === 0;
            const left = (tickYear / 10000) * 100;
            return (
              <span key={tickYear} style={{
                position: 'absolute', left: `${left}%`, top: 0, transform: 'translateX(-50%)',
                width: major ? 2 : 1, height: major ? 8 : 5,
                background: major ? accent : 'rgba(232,220,200,0.55)',
              }} />
            );
          })}
          {[0, 2500, 5000, 7500, 10000].map((labelYear) => (
            <span key={labelYear} style={{
              position: 'absolute', top: 8, transform: 'translateX(-50%)',
              left: `${(labelYear / 10000) * 100}%`,
              fontSize: 8.5, color: '#cbb89a', whiteSpace: 'nowrap',
            }}>{labelYear === 0 ? 'TODAY' : labelYear.toLocaleString()}</span>
          ))}
        </div>
      </div>
      )}

      <ControlsCore
        world={clean ? `clean-${city.slug}` : `renewal-${city.slug}-without`}
        accent={accent}
        viewMode={viewMode}
        onToggleView={toggleView}
        onMove={(x, y) => { if (keysRef.current.size === 0) { inputRef.current.x = x; inputRef.current.y = y; } }}
        infoTitle={city.title}
        info={info}
        hint={clean ? 'Joystick walks · swipe looks · compass points to each landmark' : 'Joystick walks · swipe looks · compass points to each problem'}
      >
        {portals.map((portal) => (
          <OrbButton
            key={portal.route + portal.label}
            accent={portal.kind === 'elevator' ? '#fbbf24' : portal.kind === 'city' ? '#7dd3fc' : portal.kind === 'without' ? '#f59e0b' : '#5eead4'}
            ariaLabel={`Portal to ${portal.label}`}
            onClick={() => onPortal(portal)}
          >
            <OrbLabel>{portal.short}</OrbLabel>
          </OrbButton>
        ))}
      </ControlsCore>
    </main>
  );
}
