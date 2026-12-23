'use client';

// app/british-columbia/page.jsx — British Columbia exact mirror
// (Merlin, Dec 22 2026): fullscreen 3D province, universal
// ControlsCore (joystick, JUMP, CHARACTER, INFO, GRAPPLE, 1ST/3RD),
// compass strip to labelled places + infrastructure, FLY/WALK,
// UNDERGROUND layer toggle (tunnel bores, water + sewer pipes),
// portals to the Omega Tower elevator, Renewal and Atlantis.
// Honest scaled mirror: true relative positions, compressed.

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  BC_PLACES, BC_ROADS, BC_RAILWAYS, BC_RIVERS, BC_LAKES, BC_MOUNTAINS,
  BC_RANGES, BC_FOREST_ZONES, BC_BRIDGES, BC_DAMS, BC_PORTS, BC_PARKS,
  BC_FARMS, BC_LANDMARKS, BC_FERRIES, BC_FERRY_TERMINALS,
  BC_TRAIN_STATIONS, BC_TUNNELS, BC_WATER_SYSTEMS, BC_CAVES,
  BC_PICNIC_SITES, BC_STREETS, BC_STREET_CITIES, BC_COMPASS_SIGHTS,
  BC_PORTALS, bcSummary,
} from '@/lib/british-columbia/geography';

const BritishColumbiaScene = dynamic(
  () => import('@/components/british-columbia/BritishColumbiaScene'),
  { ssr: false, loading: () => null },
);

const ACCENT = '#2dd4bf';
const names = (list) => list.map((i) => i.name).join(', ');

export default function BritishColumbiaPage() {
  const router = useRouter();
  const inputRef = useRef({ x: 0, y: 0, up: false, down: false, jump: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0.32 });
  const viewRef = useRef('third');
  const modeRef = useRef('walk');
  const undergroundRef = useRef(false);
  const keysRef = useRef(new Set());
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  const [mode, setMode] = useState('walk');
  const [underground, setUnderground] = useState(false);
  const [hud, setHud] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => { document.title = 'British Columbia — Olympus'; }, []);
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const applyKeys = useCallback(() => {
    const k = keysRef.current;
    inputRef.current.y = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    inputRef.current.x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
    inputRef.current.up = k.has('r') || k.has(' ');
    inputRef.current.down = k.has('f');
  }, []);
  useEffect(() => {
    const down = (e) => {
      const key = String(e.key || '').toLowerCase();
      if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'r', 'f'].includes(key)) return;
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
  const toggleMode = () => {
    const next = mode === 'fly' ? 'walk' : 'fly';
    setMode(next); modeRef.current = next;
  };
  const toggleUnderground = () => {
    const next = !underground;
    setUnderground(next); undergroundRef.current = next;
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

  const s = bcSummary();
  const info = (
    <>
      <p style={{ margin: '6px 0' }}>
        <strong>British Columbia — exact mirror province.</strong> The Pacific coast,
        Vancouver Island and Haida Gwaii in the west, the Strait of Georgia, the Fraser
        River and delta, the Coast Mountains, the Interior Plateau, the Rockies on the
        east border, Okanagan and Kootenay/Arrow lakes, Thompson and Cariboo country,
        the Nechako, Skeena, Peace and Columbia rivers — every place at its true
        latitude and longitude relative to every other, north up, then compressed so
        the whole province is walkable and flyable (1 scene unit is about 0.87 km).
        A labelled mirror model, not a survey: coastlines and bends are simplified.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>{s.places} cities and towns</strong> with signposts and building
        clusters: {names(BC_PLACES)}.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Highways:</strong> {names(BC_ROADS)}. <strong>Railways and trains</strong>{' '}
        (moving in-world): {names(BC_RAILWAYS)}. The Rocky Mountaineer Rainforest to
        Gold Rush route is labelled former — it was announced in 2026 as not running
        in 2027. <strong>{s.trainStations} train stations</strong> labelled:{' '}
        {names(BC_TRAIN_STATIONS)}.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Mountains:</strong> {BC_MOUNTAINS.map((m) => `${m.name} (${m.elevM.toLocaleString()} m)`).join(', ')}
        {' '}— Mount Baker is across the border and labelled USA. <strong>Ranges:</strong>{' '}
        {names(BC_RANGES)}. <strong>Forest zones</strong> with distinct wraps and signs:{' '}
        {BC_FOREST_ZONES.map((z) => `${z.name} (${z.trees})`).join('; ')}.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Rivers:</strong> {names(BC_RIVERS)}. <strong>Lakes:</strong> {names(BC_LAKES)}.
        {' '}<strong>Ferries</strong> on dotted routes with moving ships: {names(BC_FERRIES)}.
        {' '}<strong>{s.ferryTerminals} ferry terminals</strong>: {names(BC_FERRY_TERMINALS)}.
        Inland lake ferries (Kootenay, Arrow, Francois) are the free provincial highway
        ferries, not BC Ferries — labelled so.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Bridges:</strong> {names(BC_BRIDGES)} — the Pattullo was replaced by the
        stal̕əw̓asəm Bridge in 2026 and is labelled so. Streetlights line the highways
        near towns. <strong>Dams and power grid:</strong>{' '}
        {BC_DAMS.map((d) => (d.mw > 0 ? `${d.name} (${d.mw.toLocaleString()} MW, ${d.reservoir})` : `${d.name} (${d.reservoir})`)).join('; ')}
        {' '}— Site C is now the John Horgan Dam, fully running since 2025. Transmission
        pylons carry the lines to substations in the cities.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Ports</strong> with cranes, containers and ships: {names(BC_PORTS)}.
        {' '}<strong>Landmarks:</strong> {names(BC_LANDMARKS)}. <strong>Parks:</strong>{' '}
        {names(BC_PARKS)}. <strong>Farm country</strong> with field patchwork and barns:{' '}
        {names(BC_FARMS)}.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>City streets and addresses:</strong> {s.streets} named streets,
        avenues, crescents, drives, roads and boulevards form a labelled grid over{' '}
        {BC_STREET_CITIES.join(', ')} — Granville, Robson, Hastings, West and East
        Broadway, Burrard, Georgia, Davie, Denman, Commercial Drive, Main, Kingsway,
        Marine Drive, 41st and 49th Avenues, Oak, Cambie and Arbutus in Vancouver;
        Douglas, Government, Wharf, Belleville, Yates, Fort, Cook, Quadra and
        Blanshard in Victoria; Harvey Avenue (Highway 97), Bernard, Gordon and
        Lakeshore in Kelowna; Victoria, Tranquille and Columbia in Kamloops;
        Victoria, George, 15th Avenue, Ospika and Foothills in Prince George;
        Terminal Avenue, Bowen and Rutherford in Nanaimo; and in Fraser Lake,
        Chowsunket Street is the main street, with Carrier, Nadina and Tunasa
        Crescents, Endako and Taluk Avenues, Francois Drive and Francois Lake Road
        (research correction: the lake road is a Road, not a Drive). Every street
        sign carries its address number range and the direction numbers rise, block
        signs along each street show the block numbers climbing (like 1200 Granville
        St), and gold number plaques on the buildings alternate odd numbers on the
        west/north side with even numbers on the east/south side. Vancouver numbering
        divides east/west at Ontario Street (Carrall Street downtown), Broadway
        stands in for 9th Avenue, and Fraser Valley east-west addresses run to five
        digits. Street names are real; grid positions and exact ranges are a scaled
        mirror approximation, not a survey. Full street list:{' '}
        {BC_STREETS.map((st) => `${st.city} ${st.rangeLabel}`).join('; ')}.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Picnic tables and benches</strong> mirror researched counts where BC
        Parks publishes them — the sign says <em>(researched)</em> — and honest estimate
        ranges where no exact count is published — the sign says <em>(estimate)</em>,
        never a fake exact number: {BC_PICNIC_SITES.map((p) => p.label).join('; ')}.
        Pentagon benches ring each picnic ground: tap one to sit, move to stand.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Tunnels</strong> with portals in the mountains: {names(BC_TUNNELS)}.
        {' '}<strong>Drinking water and sewer systems</strong>, labelled honestly
        including treated-effluent outfalls: {names(BC_WATER_SYSTEMS)}.
        {' '}<strong>Natural caves:</strong> {names(BC_CAVES)}. Press the UNDERGROUND
        orb in the REALM menu to see tunnel bores, water pipes and sewer pipes glowing
        under the terrain.
      </p>
      <p style={{ margin: '6px 0' }}>
        <strong>Controls:</strong> joystick walks true to your view, swipe to look,
        JUMP bottom-right, GRAPPLE reaches 200 m, 1ST/3RD swaps camera, FLY in the
        REALM menu takes you over the whole province (UP/DOWN orbs while flying).
        The compass strip points to {BC_COMPASS_SIGHTS.map((c) => c.label).join(', ')}.
        Portals near the Vancouver spawn lead to the Omega Tower Elevator, Renewal
        and Atlantis — walk through one or tap it. Every surface carries its own
        texture wrap; the sky has a wrap, a sun, and ambient-floor lighting so
        nothing is fully dark.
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
      <BritishColumbiaScene
        inputRef={inputRef}
        lookRef={lookRef}
        viewRef={viewRef}
        modeRef={modeRef}
        undergroundRef={undergroundRef}
        onPortal={onPortal}
        onHud={onHud}
      />

      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(460px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(6,32,48,0.85)', border: `1px solid ${ACCENT}`, borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>BRITISH COLUMBIA · EXACT MIRROR</div>
        {hud && (
          <div role="status" style={{
            marginTop: 6, background: 'rgba(6,32,48,0.75)', borderRadius: 999, padding: '5px 12px',
            fontSize: 11.5, color: '#d8f3ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {hud.nearestPlace} {hud.nearestKm} km · {hud.mode === 'fly' ? 'flying' : 'walking'}
            {hud.sitting ? ' · sitting' : ''}
            {hud.underground ? ' · underground shown' : ''}
            {hud.nearestPortal ? ` · portal ${hud.nearestPortal}` : ''}
            {hud.notice ? ` · ${hud.notice}` : ''}
          </div>
        )}
        {notice && (
          <div role="status" style={{ marginTop: 6, fontSize: 12, color: ACCENT }}>{notice}</div>
        )}
      </div>

      {hud && (
        <div aria-label="Compass to labelled places and infrastructure" style={{
          position: 'absolute', left: '50%', top: 138, transform: 'translateX(-50%)', zIndex: 8,
          width: 'min(460px, calc(100vw - 150px))', height: 46, pointerEvents: 'none',
          background: 'rgba(6,32,48,0.75)', border: `1px solid ${ACCENT}`,
          borderRadius: 999, overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', left: '50%', top: 2, bottom: 2, width: 2, background: ACCENT, transform: 'translateX(-50%)' }} />
          {BC_COMPASS_SIGHTS.map((sight, i) => {
            const dx = sight.x - hud.x; const dz = sight.z - hud.z;
            const fx = -Math.sin(hud.lookYaw || 0); const fz = -Math.cos(hud.lookYaw || 0);
            const rel = Math.atan2(fx * dz - fz * dx, fx * dx + fz * dz);
            const left = 50 + Math.max(-47, Math.min(47, (rel / Math.PI) * 94));
            return (
              <div key={sight.code} title={sight.label} style={{
                position: 'absolute', left: `${left}%`, top: i % 2 === 0 ? 3 : 24,
                transform: 'translateX(-50%)',
                minWidth: 23, height: 19, borderRadius: 999, textAlign: 'center', lineHeight: '19px',
                padding: '0 5px', fontSize: 9.5, fontWeight: 900, color: '#06202e',
                background: ACCENT, opacity: Math.abs(rel) > 2.4 ? 0.4 : 1,
              }}>{sight.code}</div>
            );
          })}
        </div>
      )}

      <ControlsCore
        world="british-columbia"
        accent={ACCENT}
        viewMode={viewMode}
        onToggleView={toggleView}
        onMove={(x, y) => { if (keysRef.current.size === 0) { inputRef.current.x = x; inputRef.current.y = y; } }}
        onJump={() => { inputRef.current.jump += 1; }}
        infoTitle="British Columbia · Exact Mirror"
        info={info}
        hint="Joystick walks · swipe looks · compass points to places · FLY in REALM menu"
      >
        <OrbButton
          accent={mode === 'fly' ? '#fbbf24' : ACCENT}
          ariaLabel={mode === 'fly' ? 'Walk mode' : 'Fly over British Columbia'}
          active={mode === 'fly'}
          onClick={toggleMode}
        >
          <OrbLabel>{mode === 'fly' ? 'WALK' : 'FLY'}</OrbLabel>
        </OrbButton>
        {mode === 'fly' && (
          <>
            <OrbButton
              accent="#7dd3fc"
              ariaLabel="Fly up (hold)"
              onPointerDown={() => { inputRef.current.up = true; }}
              onPointerUp={() => { inputRef.current.up = false; }}
              onPointerLeave={() => { inputRef.current.up = false; }}
            >
              <OrbLabel>UP</OrbLabel>
            </OrbButton>
            <OrbButton
              accent="#7dd3fc"
              ariaLabel="Fly down (hold)"
              onPointerDown={() => { inputRef.current.down = true; }}
              onPointerUp={() => { inputRef.current.down = false; }}
              onPointerLeave={() => { inputRef.current.down = false; }}
            >
              <OrbLabel>DOWN</OrbLabel>
            </OrbButton>
          </>
        )}
        <OrbButton
          accent={underground ? '#f5c542' : '#c8d2da'}
          ariaLabel="Toggle underground layer: tunnel bores, water and sewer pipes"
          active={underground}
          onClick={toggleUnderground}
        >
          <OrbLabel>UNDER</OrbLabel>
        </OrbButton>
        {BC_PORTALS.map((portal) => (
          <OrbButton
            key={portal.route}
            accent={portal.kind === 'elevator' ? '#fbbf24' : portal.kind === 'city' ? '#7dd3fc' : '#5eead4'}
            ariaLabel={`Portal to ${portal.label}`}
            onClick={() => onPortal(portal)}
          >
            <OrbLabel>{portal.short}</OrbLabel>
          </OrbButton>
        ))}
        <OrbButton accent="#e8a35c" ariaLabel="Leave British Columbia" href="/">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </ControlsCore>
    </main>
  );
}
