'use client';

// components/renewal/RenewalWorldPage.jsx — one page shell for the
// nine Renewal worlds (eight parts + combined). Universal
// ControlsCore (Skyscraper template): joystick, INFO/REALM orbs,
// character picker, grapple, 1ST/3RD. Drag/swipe look is user-owned
// and persistent; portals travel by walking through or tapping.

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  RENEWAL_FLOWS, worldBySlug, portalsFor, combinedPortals, ATLANTIS_ROUTE,
} from '@/lib/renewal/worlds';

const RenewalScene = dynamic(() => import('@/components/renewal/RenewalScene'), { ssr: false, loading: () => null });

export default function RenewalWorldPage({ slug = null, titleOverride = null, extraInfo = null, hideModule = false }) {
  const router = useRouter();
  const combined = !slug;
  const world = combined ? null : worldBySlug(slug);
  const inputRef = useRef({ x: 0, y: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0.32 });
  const viewRef = useRef('third');
  const keysRef = useRef(new Set());
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  const [hud, setHud] = useState(null);
  const [notice, setNotice] = useState('');

  const title = titleOverride || (combined ? 'RENEWAL — ALL EIGHT PARTS' : `${world.index} · ${world.title}`);
  const accent = combined ? '#5eead4' : world.accent;
  const portals = combined ? combinedPortals() : portalsFor(world);

  useEffect(() => { document.title = `${title} — Olympus`; }, [title]);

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

  const info = combined ? (
    <>
      <p style={{ margin: '6px 0' }}>
        All eight Renewal parts live together here as one merged world — and every part
        still keeps its own individual world. Atlantis (7) sits at the centre; purifiers,
        tracking, Aetheris business, Aura Genesis, waste extraction, Mordor and Beyond the
        Gods ring it in chain order, joined by walkable causeways and live shipping routes
        (labelled simulation).
      </p>
      <p style={{ margin: '6px 0' }}>
        Aura Genesis and the purifiers are factory-built. Mordor smelting runs remote with
        no employees on site. Walk through a glowing portal — or tap it — to enter any part
        on its own, the full Atlantis island, or the Omega Tower elevator (Floor 17,
        Renewal &amp; Olympus Works). Joystick moves true to your view; swipe to look.
      </p>
      <ul style={{ margin: '6px 0', paddingLeft: 18 }}>
        {RENEWAL_FLOWS.map((f) => (
          <li key={`${f.from}-${f.to}-${f.label}`}>{f.from} → {f.to}: {f.label}</li>
        ))}
      </ul>
      <p style={{ margin: '6px 0' }}>
        Honest status: digital system built; Aura Genesis prototype, Beyond the Gods future,
        physical factory/material/vehicle/island not built yet.
      </p>
    </>
  ) : (
    <>
      <p style={{ margin: '6px 0' }}>{world.summary}</p>
      <p style={{ margin: '6px 0' }}><strong>Systems:</strong> {world.systems.join(' · ')}</p>
      <p style={{ margin: '6px 0' }}><strong>Process:</strong> {world.process.join(' → ')}</p>
      <p style={{ margin: '6px 0' }}><strong>Shipping:</strong> {world.shipping.join(' · ')}</p>
      {world.factory && <p style={{ margin: '6px 0' }}>Factory-built in this world — assembly line and shipping dock included.</p>}
      {world.remote && <p style={{ margin: '6px 0' }}>Remote operation only — no employees on site.</p>}
      <p style={{ margin: '6px 0' }}>
        Portals connect this world to its neighbours in the chain, Atlantis, the combined
        world and the Omega Tower elevator. Walk through one or tap it. Joystick moves true
        to your view; swipe to look.
      </p>
      <p style={{ margin: '6px 0' }}>{world.honest}</p>
      {extraInfo}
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
      <RenewalScene slug={slug} inputRef={inputRef} lookRef={lookRef} viewRef={viewRef} onPortal={onPortal} onHud={onHud} />

      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(430px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(2,12,20,0.82)', border: `1px solid ${accent}`, borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{title}</div>
        {hud && (
          <div role="status" style={{
            marginTop: 6, background: 'rgba(2,12,20,0.72)', borderRadius: 999, padding: '5px 12px',
            fontSize: 11.5, color: '#d7f4ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {hud.processWorld}: {hud.process.stageLabel} · {hud.process.units}% (simulation)
            {hud.nearestPortal ? ` · portal ${hud.nearestPortal} ${hud.nearestDist} m` : ''}
          </div>
        )}
        {notice && (
          <div role="status" style={{ marginTop: 6, fontSize: 12, color: accent }}>{notice}</div>
        )}
      </div>

      <ControlsCore
        world={combined ? 'renewal-combined' : `renewal-${world.slug}`}
        accent={accent}
        viewMode={viewMode}
        onToggleView={toggleView}
        onMove={(x, y) => { if (keysRef.current.size === 0) { inputRef.current.x = x; inputRef.current.y = y; } }}
        infoTitle={title}
        info={info}
        hint="Joystick walks · swipe looks · portals travel"
      >
        {portals.map((portal) => (
          <OrbButton
            key={portal.route + portal.label}
            accent={portal.kind === 'elevator' ? '#fbbf24' : accent}
            ariaLabel={`Portal to ${portal.label}`}
            onClick={() => onPortal(portal)}
          >
            <OrbLabel>{portal.kind === 'elevator' ? 'LIFT' : portal.kind === 'combined' ? 'ALL 8' : portal.label.split('·')[0].trim().slice(0, 6).toUpperCase()}</OrbLabel>
          </OrbButton>
        ))}
        {!combined && !hideModule && world.legacy && world.legacy !== ATLANTIS_ROUTE && (
          <OrbButton accent={accent} href={world.legacy} ariaLabel={`Open the original ${world.short} module`}>
            <OrbLabel>MODULE</OrbLabel>
          </OrbButton>
        )}
        {/* portal orbs above already cover every part/combined/elevator — no duplicate orbs */}
      </ControlsCore>
    </main>
  );
}
