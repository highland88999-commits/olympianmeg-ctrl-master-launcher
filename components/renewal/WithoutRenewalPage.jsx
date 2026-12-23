'use client';

// components/renewal/WithoutRenewalPage.jsx — fullscreen shell for
// the world if the Renewal Plan never happens. Same universal
// ControlsCore (Skyscraper template) as the Renewal worlds:
// joystick, INFO/REALM orbs, character picker, grapple, 1ST/3RD,
// portal orbs out to the chain that corrects this world.

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  WITHOUT_ZONES, WITHOUT_RENEWAL_TITLE, withoutZonePosition, withoutPortals,
  WITHOUT_YEAR_MIN, WITHOUT_YEAR_MAX, WITHOUT_YEAR_STEP, clampWithoutYear, withoutTimeline,
} from '@/lib/renewal/without-renewal';

const WithoutRenewalScene = dynamic(() => import('@/components/renewal/WithoutRenewalScene'), { ssr: false, loading: () => null });

export default function WithoutRenewalPage() {
  const router = useRouter();
  const inputRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0.32 });
  const viewRef = useRef('third');
  const keysRef = useRef(new Set());
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  const [hud, setHud] = useState(null);
  const [notice, setNotice] = useState('');
  const [year, setYear] = useState(WITHOUT_YEAR_MIN);
  const [playing, setPlaying] = useState(false);
  const yearRef = useRef(WITHOUT_YEAR_MIN);
  const setYearBoth = useCallback((y) => {
    const clamped = clampWithoutYear(y);
    yearRef.current = clamped;
    setYear(clamped);
  }, []);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      const next = yearRef.current + WITHOUT_YEAR_STEP;
      if (next > WITHOUT_YEAR_MAX) { setPlaying(false); return; }
      setYearBoth(next);
    }, 650);
    return () => clearInterval(id);
  }, [playing, setYearBoth]);
  const accent = '#f59e0b';
  const portals = withoutPortals();

  useEffect(() => { document.title = `${WITHOUT_RENEWAL_TITLE} — Olympus`; }, []);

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
    if (e.target.closest && e.target.closest('button,a')) return;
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

  const info = (
    <>
      <p style={{ margin: '6px 0' }}>
        This is the world if the Renewal Plan never happens — if we don&apos;t deal with
        the problems the chain corrects. Eight failure zones mirror the eight parts.
        The centre is the garbage patch: no Atlantis ever stands there.
      </p>
      <ol style={{ margin: '6px 0', paddingLeft: 20 }}>
        {WITHOUT_ZONES.map((z) => (
          <li key={z.index}>
            <strong>{z.index} · {z.name}</strong> — {z.failure} <em>{z.scene}</em>
          </li>
        ))}
      </ol>
      <p style={{ margin: '6px 0' }}>
        Honest simulation: a labelled what-if model for contrast, not a forecast and
        not measured data. The counters cycle for show and say so.
      </p>
      <p style={{ margin: '6px 0' }}>
        Scrub the timeline from 100 to 10,000 years in 100-year steps — or press play — and watch it worsen: smog thickens, the sun dims, landfill mountains grow, the garbage patch spreads, the sea rises, towers crumble, raw fires spread, traffic dies, even the gulls leave. Portals lead out to the world that corrects this one: the Renewal system with
        all eight parts, Atlantis, the Renewal Plan, and the Omega Tower elevator
        (Floor 17). Walk through a portal or tap it. Joystick moves true to your
        view; swipe to look.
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
      <WithoutRenewalScene inputRef={inputRef} lookRef={lookRef} viewRef={viewRef} yearRef={yearRef} onPortal={onPortal} onHud={onHud} />

      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(430px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(20,12,4,0.85)', border: `1px solid ${accent}`, borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{WITHOUT_RENEWAL_TITLE}</div>
        {hud && (
          <div role="status" style={{
            marginTop: 6, background: 'rgba(20,12,4,0.75)', borderRadius: 999, padding: '5px 12px',
            fontSize: 11.5, color: '#fde8c8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {hud.process.stageLabel} · {hud.process.units}% worse (simulation)
            {hud.nearestPortal ? ` · portal ${hud.nearestPortal} ${hud.nearestDist} m` : ''}
          </div>
        )}
        {notice && (
          <div role="status" style={{ marginTop: 6, fontSize: 12, color: accent }}>{notice}</div>
        )}
      </div>

      {hud && (
        <div aria-label="Compass to every failure zone" style={{
          position: 'absolute', left: '50%', top: 232, transform: 'translateX(-50%)', zIndex: 8,
          width: 'min(430px, calc(100vw - 150px))', height: 30, pointerEvents: 'none',
          background: 'rgba(20,12,4,0.75)', border: '1px solid rgba(245,158,11,0.55)',
          borderRadius: 999, overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', left: '50%', top: 2, bottom: 2, width: 2, background: accent, transform: 'translateX(-50%)' }} />
          {WITHOUT_ZONES.map((z) => {
            const p = withoutZonePosition(z.index);
            const dx = p.x - hud.x; const dz = p.z - hud.z;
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

      <div aria-label="Timeline: years without renewal" style={{
        position: 'absolute', left: '50%', top: 118, transform: 'translateX(-50%)', zIndex: 9,
        width: 'min(430px, calc(100vw - 150px))', pointerEvents: 'auto',
        background: 'rgba(20,12,4,0.85)', border: '1px solid rgba(245,158,11,0.65)',
        borderRadius: 18, padding: '7px 12px 9px', textAlign: 'center',
      }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: 0.6, color: '#fde8c8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          YEAR {year.toLocaleString()} WITHOUT RENEWAL
        </div>
        <div style={{ fontSize: 11, color: '#e8dcc8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {withoutTimeline(year).era} · simulation
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 5 }}>
          <button type="button" aria-label={playing ? 'Pause timeline' : 'Play timeline'}
            onClick={() => { if (!playing && year >= WITHOUT_YEAR_MAX) setYearBoth(WITHOUT_YEAR_MIN); setPlaying(!playing); }}
            style={{ flex: '0 0 auto', width: 34, height: 34, borderRadius: '50%', border: `1px solid ${accent}`, background: 'rgba(245,158,11,0.18)', color: '#fde8c8', fontWeight: 900, fontSize: 13 }}>
            {playing ? '❚❚' : '▶'}
          </button>
          <span style={{ fontSize: 10.5, color: '#e8dcc8' }}>100</span>
          <input type="range" aria-label="Years without renewal, 100 to 10000 in steps of 100"
            min={WITHOUT_YEAR_MIN} max={WITHOUT_YEAR_MAX} step={WITHOUT_YEAR_STEP} value={year}
            onChange={(e) => { setPlaying(false); setYearBoth(Number(e.target.value)); }}
            style={{ flex: 1, accentColor: accent, minWidth: 0 }} />
          <span style={{ fontSize: 10.5, color: '#e8dcc8' }}>10,000</span>
        </div>
        <div aria-hidden="true" style={{ position: 'relative', height: 16, margin: '2px 44px 0 78px' }}>
          {Array.from({ length: 21 }, (_, i) => i * 500).map((tickYear) => {
            const major = tickYear % 2500 === 0 || tickYear === 100;
            const left = tickYear === 100 ? 0 : ((tickYear - 100) / 9900) * 100;
            return (
              <span key={tickYear} style={{
                position: 'absolute', left: `${left}%`, top: 0, transform: 'translateX(-50%)',
                width: major ? 2 : 1, height: major ? 8 : 5,
                background: major ? accent : 'rgba(232,220,200,0.55)',
              }} />
            );
          })}
          {[100, 2500, 5000, 7500, 10000].map((labelYear) => (
            <span key={labelYear} style={{
              position: 'absolute', top: 8, transform: 'translateX(-50%)',
              left: `${labelYear === 100 ? 0 : ((labelYear - 100) / 9900) * 100}%`,
              fontSize: 8.5, color: '#cbb89a', whiteSpace: 'nowrap',
            }}>{labelYear.toLocaleString()}</span>
          ))}
        </div>
      </div>

      <ControlsCore
        world="renewal-without-renewal"
        accent={accent}
        viewMode={viewMode}
        onToggleView={toggleView}
        onMove={(x, y) => { if (keysRef.current.size === 0) { inputRef.current.x = x; inputRef.current.y = y; } }}
        infoTitle={WITHOUT_RENEWAL_TITLE}
        info={info}
        hint="Joystick walks · swipe looks · portals lead to Renewal"
      >
        {portals.map((portal) => (
          <OrbButton
            key={portal.route + portal.label}
            accent={portal.kind === 'elevator' ? '#fbbf24' : portal.kind === 'atlantis' ? '#00d4ff' : '#5eead4'}
            ariaLabel={`Portal to ${portal.label}`}
            onClick={() => onPortal(portal)}
          >
            <OrbLabel>{portal.kind === 'elevator' ? 'LIFT' : portal.kind === 'combined' ? 'ALL 8' : portal.kind === 'plan' ? 'PLAN' : '7'}</OrbLabel>
          </OrbButton>
        ))}
      </ControlsCore>
    </main>
  );
}
