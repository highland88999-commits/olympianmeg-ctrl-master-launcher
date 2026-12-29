'use client';

// TrueSizeProvincePage — Layer 0+1+2+3+4+5: REM register + water +
// validated placement + roads/streetlights + rail/stations/trains on
// true-size landmass/terrain (1 unit = 1 metre) with scale-to-fit
// zoom (Merlin, Dec 22-23 2026). Finishes the Olympus Map Node
// vision on open data: REM search (name or type) -> target-lock
// sheet (name/type/source/population/true distance/ETA estimate)
// -> zoom-flight -> standing there; camera lock / free pan /
// RE-CENTER; pinch + wheel + orb zoom from province fit to one
// street. No Google runtime, no telemetry, no copied keys —
// MAP SEARCH is REM's own cross-check link pattern only.

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import ControlsCore from '@/components/world/ControlsCore';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  trueSpanM, trueDistanceM, ZOOM, scaleBarForAltM, formatDistanceM, etaLabel,
} from '@/lib/provinces/true-size';
import { searchBcRegister, bcMapSearchUrl } from '@/lib/rem/bc-register';
import { withBcPlacement } from '@/lib/rem/bc-placement';

const TrueSizeTerrainScene = dynamic(
  () => import('@/components/provinces/TrueSizeTerrainScene'),
  { ssr: false, loading: () => null },
);

export default function TrueSizeProvincePage({ data: D }) {
  const router = useRouter();
  const inputRef = useRef({ x: 0, y: 0, up: false, down: false, jump: 0 });
  const lookRef = useRef({ yaw: 0, pitch: 0.32 });
  const viewRef = useRef('third');
  const modeRef = useRef('walk');
  const speedRef = useRef(1);
  const zoomRef = useRef({
    altM: D.introDescent ? (D.fitAltM || 1450000) : 900,
    locked: true, panX: 0, panZ: 0, touched: false,
  });
  const targetRef = useRef(null);
  const flyRef = useRef({ nonce: 0, lat: 0, lon: 0, name: '' });
  const keysRef = useRef(new Set());
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(0);
  const dragRef = useRef({ id: null, x: 0, y: 0 });
  const [viewMode, setViewMode] = useState('third');
  const [mode, setMode] = useState('walk');
  const [speed, setSpeed] = useState(1);
  const [hud, setHud] = useState(null);
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState(null);
  const [remOpen, setRemOpen] = useState(false);
  const [remType, setRemType] = useState('All');
  const ACCENT = D.accent;
  const span = trueSpanM(D.bounds);
  const register = D.register || [];
  // Generic register search (territories); BC keeps its own search
  // + placement join. Same REM pattern: name or type, target-lock.
  const results = !register.length || !query.trim() ? []
    : D.infoLines && D.infoLines.length
      ? register.filter((e) => `${e.name} ${e.type}`.toLowerCase()
          .includes(query.trim().toLowerCase())).slice(0, 8)
      : searchBcRegister(query, 8).map(withBcPlacement);
  const remTypes = ['All', ...new Set(register.map((e) => e.type))];
  const remList = register.filter((e) => remType === 'All' || e.type === remType);

  useEffect(() => { document.title = `${D.name} True Size — Olympus`; }, [D.name]);
  useEffect(() => {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement)
      el.requestFullscreen().catch(() => {});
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
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const key = String(e.key || '').toLowerCase();
      if (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'r', 'f'].includes(key)) return;
      e.preventDefault(); keysRef.current.add(key); applyKeys();
    };
    const up = (e) => { keysRef.current.delete(String(e.key || '').toLowerCase()); applyKeys(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [applyKeys]);
  const onHud = useCallback((h) => setHud(h), []);
  const toggleView = () => {
    const next = viewMode === 'first' ? 'third' : 'first';
    setViewMode(next); viewRef.current = next;
  };
  const toggleMode = () => {
    const next = mode === 'fly' ? 'walk' : 'fly';
    setMode(next); modeRef.current = next;
  };
  const cycleSpeed = () => {
    const next = speed >= 100 ? 1 : speed * 10;
    setSpeed(next); speedRef.current = next;
  };
  const zoomBy = (factor) => {
    zoomRef.current.touched = true;
    zoomRef.current.altM = Math.max(ZOOM.minAltM,
      Math.min(ZOOM.maxAltM, zoomRef.current.altM * factor));
  };
  const fitProvince = () => {
    zoomRef.current.touched = true;
    zoomRef.current.locked = true;
    zoomRef.current.altM = D.fitAltM || 1450000;
  };
  const recenter = () => {
    zoomRef.current.touched = true;
    zoomRef.current.locked = true;
  };
  const lockTarget = (entry) => {
    setTarget(entry);
    targetRef.current = entry;
    setQuery('');
  };
  const flyToTarget = () => {
    if (!target) return;
    flyRef.current = {
      nonce: flyRef.current.nonce + 1,
      lat: target.lat, lon: target.lon, name: target.name,
    };
  };
  const clearTarget = () => { setTarget(null); targetRef.current = null; };

  const onPointerDown = (e) => {
    if (e.target.closest && e.target.closest('button,a,input')) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = Math.hypot(a.x - b.x, a.y - b.y);
      dragRef.current.id = null;
    } else {
      dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  };
  const onPointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchRef.current > 0 && dist > 0) zoomBy(pinchRef.current / dist);
      pinchRef.current = dist;
      return;
    }
    const d = dragRef.current;
    if (d.id !== e.pointerId) return;
    lookRef.current.yaw -= (e.clientX - d.x) * 0.0052;
    lookRef.current.pitch = Math.max(-0.15,
      Math.min(1.15, lookRef.current.pitch + (e.clientY - d.y) * 0.004));
    d.x = e.clientX; d.y = e.clientY;
  };
  const onPointerUp = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (dragRef.current.id === e.pointerId) dragRef.current.id = null;
    if (pointersRef.current.size < 2) pinchRef.current = 0;
  };
  const onWheel = (e) => { zoomBy(e.deltaY > 0 ? 1.18 : 1 / 1.18); };

  const targetDistM = target && hud
    ? trueDistanceM({ lat: hud.lat, lon: hud.lon }, target)
    : null;
  const bar = hud ? scaleBarForAltM(hud.altM) : null;

  const info = (
    <>
      <p style={{ margin: '6px 0' }}>
        <strong>{D.name} — {D.layerHeading}</strong>{' '}
        1 unit = 1 metre, no compression: this land really spans about{' '}
        {Math.round(span.widthM / 1000).toLocaleString()} km east–west by{' '}
        {Math.round(span.heightM / 1000).toLocaleString()} km north–south.
        The view scales to fit like zoom — pinch, scroll, or ZOOM orbs from
        whole territory down to one street; distances stay true at every band.
      </p>
      {D.registerMeta && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Register:</strong> {D.registerMeta.total} municipalities plotted
          at true positions — {D.registerMeta.remCount} from Merlin&apos;s REM
          (Reverse Engineered Maps) verbatim (gold dots) +{' '}
          {D.registerMeta.patchCount} official patches REM was missing (cyan
          dots), diffed against the Province of BC official list (
          {D.registerMeta.officialTotal} total). Coordinates/population:
          GeoNames (CC BY 4.0). Search any name or type, lock the target,
          FLY THERE zooms you down to standing in it. Type disagreements:{' '}
          {D.registerMeta.typeDisagreements.join('; ')}.
        </p>
      )}
      {D.placementSummary && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 3 placement validation:</strong> every register
          point run against the Province of BC legally-defined municipal
          polygons (ABMS, Open Government Licence – BC) and cross-checked
          with NRCan Canadian Geographical Names ({D.placementSummary.cgnMatched}/161
          matched, median point difference {D.placementSummary.medianCgnM.toLocaleString()} m —
          representative points differ by definition).{' '}
          {D.placementSummary.inside}/161 points already inside their
          official polygon; {D.placementSummary.corrected} outliers
          corrected to a verified-inside point (6 CGNDB, 2 official
          polygon centroids for Langley Township / North Vancouver
          District). Median distance to polygon centroid{' '}
          {D.placementSummary.medianCentroidM.toLocaleString()} m; worst{' '}
          {D.placementSummary.worstCentroid} at{' '}
          {(D.placementSummary.worstCentroidM / 1000).toFixed(1)} km —
          a large-area district whose community sits at one end, not a
          placement error. Signposts show name + REM type; footprint
          discs are population-tier symbols, not boundaries. No buildings
          yet — placement proven before dressing.
        </p>
      )}
      {(D.infoLines || []).map((line, i) => (
        <p key={i} style={{ margin: '6px 0' }}>{line}</p>
      ))}
      <p style={{ margin: '6px 0' }}>
        <strong>Evidence:</strong> WGS84 degree lengths place every metre;
        Google Maps is the MAP SEARCH cross-check only — no Google data,
        tiles, telemetry or keys are used. Elevation between researched
        anchors is interpolated relief, not a surveyed DEM yet.
      </p>
      {D.water && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 2 water:</strong> Pacific Ocean, Strait of Georgia,
          Queen Charlotte Sound, Hecate Strait and Juan de Fuca at sea level;{' '}
          {D.water.summary.lakes} lakes/reservoirs ({D.water.summary.reservoirs}{' '}
          reservoirs) at researched surface elevations — Williston, Nechako,
          Atlin, Babine, Okanagan, Kootenay, Arrow, Kinbasket and more;{' '}
          {D.water.summary.rivers} rivers source→mouth (Fraser 1,370 km,
          Columbia 801 km in Canada, Skeena, Peace, Liard…);{' '}
          {D.water.summary.waterfalls} waterfalls at researched heights
          (Della 440 m, Hunlen 396 m total, Takakkaw 373 m, Shannon 335 m,
          Helmcken 141 m). Honest limits: shorelines are researched
          simplified geometry, not Freshwater Atlas extraction yet;
          reservoir surfaces are operating levels inside licensed ranges;
          river widths are representative true metres (real width varies
          by reach) with a centreline symbol at province zoom where true
          width is sub-pixel. HUD names the water under screen centre.
        </p>
      )}
      {D.roads && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 4 roads + streetlights:</strong> real road
          centrelines from Statistics Canada&apos;s National Road Network
          (Open Government Licence – Canada) — all{' '}
          {D.roads.summary.routes} numbered provincial highway routes (
          {D.roads.summary.highwayKm.toLocaleString()} km of centreline;
          dual carriageways count twice, so that runs longer than route
          length — Hwy 97 is 2,081 km of route), the{' '}
          {D.roads.summary.heldStreetsMatched} researched named streets in
          12 cities matched to real geometry, and Fraser Lake&apos;s full
          named village grid ({D.roads.summary.streets} streets total).
          Roads render at representative true widths by class (freeway
          22 m, highway 11 m, arterial 10 m, collector 9 m, local 8 m)
          with a centreline symbol at province zoom where true width is
          sub-pixel. Streetlights are modelled placement to BC municipal
          spacing/heights (local 7.6 m poles every 37 m, collector 9.1 m
          every 55 m staggered, arterial every 40 m; highways lit only
          near towns, like real rural BC), not a fixture inventory. NRN
          is relative-position mapping data, not a survey; chains are
          simplified (highways 320 m, streets 10 m). HUD names the
          nearest road. BC&apos;s Digital Road Atlas was not copied —
          its licence is not clearly open.
        </p>
      )}
      {D.rail && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 5 rail + stations + trains:</strong> real track
          and station geometry from the National Railway Network
          (NRWN, Open Government Licence – Canada) —{' '}
          {D.rail.summary.trackSegmentsFetched.toLocaleString()} BC track
          segments chained into {D.rail.summary.trackKm.toLocaleString()} km
          of simplified centreline ({D.rail.summary.mainKm.toLocaleString()} km
          main line; parallel tracks count separately, so centreline
          runs longer than route length) across{' '}
          {D.rail.summary.subdivisions.length} subdivisions: CN, CPKC,
          BC Rail (CN-operated), SRY Rail Link, Island Corridor, BNSF,
          SkyTrain Expo/Millennium/Canada lines and short lines.
          All {D.rail.summary.stations} NRWN stations plot at true
          places ({D.rail.summary.passengerStations} passenger,{' '}
          {D.rail.summary.mixedStations} mixed,{' '}
          {D.rail.summary.freightStations} freight). Modelled trains
          run real paths at true speeds — VIA The Canadian and
          Jasper–Prince Rupert at 97 km/h, Rocky Mountaineer at 64,
          West Coast Express and SkyTrain at 80, CN/CPKC freight at
          64, shortline/tourist at 40 — consists are modelled, not
          live positions or timetables. Honest vintage: NRWN extract
          is FEB2020, so Canadian Pacific is labelled CPKC (renamed
          2023) and suspended Island Corridor passenger service is
          not shown running; chains simplified (main 220 m, other
          90 m), ballast width representative. HUD names the nearest
          station. Bridges/tunnels/ferry structures are Layer 6.
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 6 bridges + tunnels + ferries + ports:</strong> real
          highway structure geometry from BC MOT Road Structures (BMIS,
          Open Government Licence – BC) — 4,003 open bridges and 362
          tunnels/underpasses at true places, named bridges with true
          spans (Lions Gate, Alex Fraser, Port Mann, Pattullo, Kicking
          Horse…), named road/rail/natural tunnels, 184 port facilities,
          67 ferry terminals and 39 ferry routes with modelled sailings
          at true crossing speeds (modelled, not live positions or
          timetables). Deck/tower detail is representative; structure
          length and position are the published record.
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 7 power + dams + water/sewer underground:</strong> 42
          generating stations with published MW (32 BC Hydro hydro,
          Kemano 896 MW, Columbia Power, FortisBC, Forrest Kerr;
          capacity, never live output), 5 storage dams at honest 0 MW,
          22 modelled transmission corridors (3,978 km modelled of
          BC Hydro&apos;s published 18,000+ km; 500/287/230/138 kV,
          corridors labelled modelled, not surveyed right-of-way — no
          open BC Hydro geometry exists), 39 major named substations
          (of 292 published), 30 water/wastewater facilities with
          treatment levels (primary/secondary/tertiary named; combined
          overflow and untreated storm runoff labelled honestly), 15
          modelled pipes and 14 underground places (caves, Kemano and
          Capilano–Seymour bores, underground powerhouses) below
          surface. BC Dams register (1,900+ dams, OGL-BC) and Vancouver
          pipe networks are lawful extraction gates not yet pulled.
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 8 buildings + landmarks + addresses:</strong> 10
          landmarks at true places/heights (Canada Place sails,
          Harbour Centre, BC Parliament, Empress, Science World…),
          tallest towers to 215.8 m (Two Gilmore Place, Burnaby), modelled
          building clusters for 31 places (31,320 modelled buildings,
          density by tier, heights capped per place — modelled
          archetypes, not footprint extracts; lawful footprint sources
          named in evidence), 83 researched named streets with address
          ranges and 498 gold number plaques on the odd/even law
          (odd west/north side, even east/south).
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 9 parks + farms + forests + picnic benches:</strong> 16
          held parks (7 national, 9 provincial) at researched areas
          totalling 3,954,630 ha of BC Parks&apos; published system
          (1,048 units, 14,419,474 ha) — boundaries are simplified
          discs, not surveyed; 9 farm regions as modelled patchwork;
          9 of 16 real BEC forest zones with species/heights; 23 picnic
          sites, 12 exact researched table counts and 11 labelled
          estimates (382–519 tables), tables at true 1.8 m size,
          sittable scale. Bench counts mirror researched counts where
          known, never invented silently.
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Airports layer:</strong> 35 curated airports (3 large,
          17 regional, 11 small, 4 seaplane) with 46 runways at true
          length/width/heading (YVR longest 3,505 m), 33 modelled
          routes (25 inside BC) flown by 10 aircraft types at true
          cruise speeds/altitudes (737 MAX 8 at 838 km/h, Dash 8 Q400
          at 556, floatplanes harbour to harbour) — modelled scheduled
          pattern, not live positions, timetables, or navigation data.
          BC has roughly 420 airfields in open data; this is the
          researched subset, disagreements flagged in evidence.
        </p>
      )}
      {D.extraLayers && !(D.infoLines && D.infoLines.length) && (
        <p style={{ margin: '6px 0' }}>
          <strong>Layer 10 life:</strong> ecosystem traffic at true road
          speeds (120 km/h Coquihalla down to 30 km/h school zones),
          13 vessel types on 14 modelled boat routes at true knots
          (Spirit-class ferries 19.5 kn), people density by place,
          20 animal habitat patterns (orca, grizzly, spirit bear,
          caribou… — habitat, not tracked animals), 8 climate-normal
          stations (normals, not live weather; true local time clock
          governs day/night), and 12 sound zones per the world-sounds
          rule. All life is modelled at true speeds, never live
          tracking.
        </p>
      )}
      <p style={{ margin: '6px 0' }}>
        <strong>REM connected:</strong> Merlin&apos;s Reverse Engineered Maps
        register lives in-world — tap the REM orb for the full directory
        ({D.registerMeta ? D.registerMeta.total : 161} {D.registerNoun || 'municipalities'}{D.registerMeta && D.registerMeta.registerTotal
          ? <> plotted of {D.registerMeta.registerTotal.toLocaleString()} registered places</>
          : <> = {D.registerMeta ? D.registerMeta.remCount : 115} REM originals + {D.registerMeta ? D.registerMeta.patchCount : 46} official patches,
        patches marked cyan</>}), filter by type, tap any entry to
        target-lock it at its true plotted position, then FLY THERE.
        Search, route line, distance/ETA preview and RE-CENTER finish
        the Olympus Map Node pattern on open data — no Google runtime,
        telemetry or copied keys. ETA is still a straight-line estimate
        until road routing lands.
      </p>
      {D.wraps && (
        <p style={{ margin: '6px 0' }}>
          <strong>Texture wraps, every layer:</strong> {D.wrapSummary.surfaces}{' '}
          wrapped surfaces across Layers 0–10, airports and REM — catalog
          art where the texture database has a fit (sea, tunnel portals,
          underground rock, landmarks), procedural pattern everywhere
          else, every wrap mirrored in every edge so it tiles with no
          seams. Map-symbol lines (centrelines, ferry/air routes, power
          corridors, pipes) wear dashed wrap patterns instead of flat
          colour. No bare surfaces.
        </p>
      )}
      <p style={{ margin: '6px 0' }}>
        <strong>Controls:</strong> pinch/scroll zoom, drag look, joystick
        walks at ground level and pans the map when zoomed out (RE-CENTER
        relocks), JUMP bottom-right, 1ST/3RD, FLY + SPEED in REALM.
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
      onWheel={onWheel}
    >
      <TrueSizeTerrainScene
        data={D}
        inputRef={inputRef}
        lookRef={lookRef}
        viewRef={viewRef}
        modeRef={modeRef}
        speedRef={speedRef}
        onHud={onHud}
        zoomRef={zoomRef}
        targetRef={targetRef}
        flyRef={flyRef}
      />
      <div style={{
        position: 'absolute', left: '50%', top: 64, transform: 'translateX(-50%)', zIndex: 8,
        maxWidth: 'min(460px, calc(100vw - 150px))', textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{
          background: 'rgba(6,32,48,0.85)', border: `1px solid ${ACCENT}`, borderRadius: 999,
          padding: '7px 16px', fontWeight: 900, letterSpacing: 1.2, fontSize: 13,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{D.name.toUpperCase()} · TRUE SIZE 1:1{hud ? ` · ${hud.band.toUpperCase()}` : ''}</div>
        {hud && (
          <div role="status" style={{
            marginTop: 6, background: 'rgba(6,32,48,0.75)', borderRadius: 999, padding: '5px 12px',
            fontSize: 11.5, color: '#d8f3ff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {hud.lat.toFixed(4)}°, {hud.lon.toFixed(4)}° · {hud.elevM.toLocaleString()} m ·{' '}
            {hud.nearestPlace} {hud.nearestKm.toFixed(1)} km · screen ≈ {formatDistanceM(hud.viewKm * 1000)}
            {hud.inProvince ? '' : ` · outside ${D.name}`}
            {hud.water ? ` · ${hud.water.name}${hud.water.surfaceElevM !== null && hud.water.surfaceElevM !== undefined ? ` ${hud.water.surfaceElevM} m` : ''}` : ''}
            {hud.road ? ` · ${hud.road.name} ${hud.road.distM < 1000 ? `${hud.road.distM} m` : `${(hud.road.distM / 1000).toFixed(1)} km`}` : ''}
            {hud.rail ? ` · ${hud.rail.name} Station ${hud.rail.distM < 1000 ? `${hud.rail.distM} m` : `${(hud.rail.distM / 1000).toFixed(1)} km`}` : ''}
            {hud.flying ? ` · flying to ${hud.flying}` : ''}
            {!hud.locked ? ' · free pan' : ''}
          </div>
        )}
        {bar && (
          <div style={{ marginTop: 6, display: 'flex', justifyContent: 'center' }}>
            <div style={{ width: `${Math.max(8, bar.fraction * 100)}%`, minWidth: 44 }}>
              <div style={{
                height: 5, borderLeft: '2px solid #f5c542', borderRight: '2px solid #f5c542',
                borderBottom: '2px solid #f5c542',
              }} />
              <div style={{ fontSize: 10.5, color: '#ffe9a8', fontWeight: 800 }}>
                {formatDistanceM(bar.barM)}
              </div>
            </div>
          </div>
        )}
      </div>

      {register.length > 0 && (
        <div style={{
          position: 'absolute', left: '50%', bottom: 118, transform: 'translateX(-50%)',
          zIndex: 9, width: 'min(420px, calc(100vw - 170px))', textAlign: 'center',
        }}>
          {target && (
            <div onClick={clearTarget} role="button"
              aria-label="Hide place info" title="Tap to hide"
              style={{
              background: 'rgba(6,32,48,0.92)', border: `1px solid ${ACCENT}`,
              borderRadius: 22, padding: '10px 14px', marginBottom: 8,
              cursor: 'pointer',
            }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>
                {target.name} <span style={{ color: '#ffe9a8', fontSize: 12 }}>
                  {target.type} · {target.remOriginal ? 'REM original' : 'official patch'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#d8f3ff', marginTop: 2 }}>
                {target.corporate} · pop {target.pop ? target.pop.toLocaleString() : '—'} ·{' '}
                {target.lat.toFixed(4)}°, {target.lon.toFixed(4)}°
                {target.placement && (
                  <> · placement {target.placement.inside
                    ? (D.infoLines && D.infoLines.length ? 'validated on land polygon' : 'inside official polygon')
                    : `corrected ${(target.placement.correctionM / 1000).toFixed(1)} km to validated land point`}</>
                )}
                {targetDistM !== null && (
                  <> · {formatDistanceM(targetDistM)} away · {etaLabel(targetDistM)}</>
                )}
              </div>
              <div style={{
                display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap',
              }}>
                <button type="button" onClick={(e) => { e.stopPropagation(); flyToTarget(); }} style={{
                  background: '#f5c542', color: '#1a1206', border: 'none', borderRadius: 999,
                  padding: '8px 18px', fontWeight: 900, cursor: 'pointer',
                }}>FLY THERE</button>
                <a href={D.infoLines && D.infoLines.length ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${target.name}, ${D.name}, ${D.country || 'Canada'}`)}` : bcMapSearchUrl(target)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{
                  background: 'rgba(45,212,191,0.18)', color: '#99f6e4', borderRadius: 999,
                  padding: '8px 14px', fontWeight: 800, textDecoration: 'none', fontSize: 13,
                }}>MAP SEARCH</a>
                <button type="button" onClick={clearTarget} style={{
                  background: 'transparent', color: '#d8f3ff', border: '1px solid rgba(216,243,255,0.5)',
                  borderRadius: 999, padding: '8px 14px', fontWeight: 800, cursor: 'pointer',
                }}>CLEAR</button>
              </div>
            </div>
          )}
          {results.length > 0 && (
            <div style={{
              background: 'rgba(6,32,48,0.94)', border: `1px solid ${ACCENT}`,
              borderRadius: 18, padding: 6, marginBottom: 8, textAlign: 'left',
            }}>
              {results.map((entry) => (
                <button
                  key={`${entry.name}-${entry.type}`}
                  type="button"
                  onClick={() => lockTarget(entry)}
                  style={{
                    display: 'flex', justifyContent: 'space-between', width: '100%',
                    background: 'transparent', border: 'none', color: '#eaf6ff',
                    padding: '8px 10px', cursor: 'pointer', fontSize: 14, borderRadius: 12,
                  }}
                >
                  <span style={{ fontWeight: 800 }}>{entry.name}</span>
                  <span style={{ color: entry.remOriginal ? '#ffe9a8' : '#67e8f9', fontSize: 12 }}>
                    {entry.type} · {entry.remOriginal ? 'REM' : 'patch'}
                  </span>
                </button>
              ))}
            </div>
          )}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${register.length} ${D.registerNoun || 'municipalities'} (name or type)…`}
            aria-label="Search municipalities"
            style={{
              width: '100%', boxSizing: 'border-box', borderRadius: 999,
              border: `1px solid ${ACCENT}`, background: 'rgba(6,32,48,0.92)',
              color: '#eaf6ff', padding: '11px 18px', fontSize: 15, outline: 'none',
              textAlign: 'center',
            }}
          />
        </div>
      )}


      {remOpen && register.length > 0 && (
        <div style={{
          position: 'absolute', left: '50%', top: 118, transform: 'translateX(-50%)',
          zIndex: 10, width: 'min(460px, calc(100vw - 36px))',
          maxHeight: 'calc(100dvh - 300px)', display: 'flex', flexDirection: 'column',
          background: 'rgba(6,32,48,0.96)', border: `1px solid ${ACCENT}`,
          borderRadius: 22, padding: 14,
        }}>
          <div style={{ fontWeight: 900, fontSize: 16, textAlign: 'center' }}>
            REM · Reverse Engineered Maps
          </div>
          <div style={{ fontSize: 12, color: '#d8f3ff', textAlign: 'center', marginTop: 2 }}>
            {register.length} municipalities = {D.registerMeta ? D.registerMeta.remCount : 115} REM originals
            + {D.registerMeta ? D.registerMeta.patchCount : 46} official patches (cyan) · tap to target-lock
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', margin: '10px 0' }}>
            {remTypes.map((t) => (
              <button key={t} type="button" onClick={() => setRemType(t)} style={{
                background: remType === t ? '#f5c542' : 'rgba(45,212,191,0.16)',
                color: remType === t ? '#1a1206' : '#99f6e4', border: 'none',
                borderRadius: 999, padding: '6px 12px', fontWeight: 800, cursor: 'pointer', fontSize: 12,
              }}>{t}</button>
            ))}
          </div>
          <div style={{ overflowY: 'auto', minHeight: 0 }}>
            {remList.map((entry) => (
              <button
                key={`${entry.name}-${entry.type}`}
                type="button"
                onClick={() => { lockTarget(entry); setRemOpen(false); }}
                style={{
                  display: 'flex', justifyContent: 'space-between', width: '100%',
                  background: 'transparent', border: 'none', color: '#eaf6ff',
                  padding: '8px 10px', cursor: 'pointer', fontSize: 14, borderRadius: 12,
                }}
              >
                <span style={{ fontWeight: 800 }}>{entry.name}</span>
                <span style={{ color: entry.remOriginal ? '#ffe9a8' : '#67e8f9', fontSize: 12 }}>
                  {entry.type} · {entry.remOriginal ? 'REM' : 'patch'}
                </span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setRemOpen(false)} style={{
            marginTop: 10, background: 'transparent', color: '#d8f3ff',
            border: '1px solid rgba(216,243,255,0.5)', borderRadius: 999,
            padding: '8px 14px', fontWeight: 800, cursor: 'pointer',
          }}>CLOSE REM</button>
        </div>
      )}

      <ControlsCore
        world={D.slug}
        accent={ACCENT}
        viewMode={viewMode}
        onToggleView={toggleView}
        onMove={(x, y) => { if (keysRef.current.size === 0) { inputRef.current.x = x; inputRef.current.y = y; } }}
        onJump={() => { inputRef.current.jump += 1; }}
        infoTitle={`${D.name} · True Size Complete + REM`}
        info={info}
        hint={`Pinch to zoom ${D.regionKind || 'province'}→street · search a place · FLY THERE`}
      >
        <OrbButton accent="#f5c542" ariaLabel="Zoom in" onClick={() => zoomBy(1 / 1.9)}>
          <OrbLabel>ZOOM+</OrbLabel>
        </OrbButton>
        <OrbButton accent="#f5c542" ariaLabel="Zoom out" onClick={() => zoomBy(1.9)}>
          <OrbLabel>ZOOM−</OrbLabel>
        </OrbButton>
        <OrbButton accent="#7dd3fc" ariaLabel={`Fit whole ${D.regionKind || 'province'}`} onClick={fitProvince}>
          <OrbLabel>{D.slug === 'british-columbia' ? 'FIT BC' : 'FIT'}</OrbLabel>
        </OrbButton>
        {hud && !hud.locked && (
          <OrbButton accent="#fbbf24" ariaLabel="Re-center on character" onClick={recenter}>
            <OrbLabel>RE-CENTER</OrbLabel>
          </OrbButton>
        )}
        <OrbButton
          accent={mode === 'fly' ? '#fbbf24' : ACCENT}
          ariaLabel={mode === 'fly' ? 'Walk mode' : `Fly over ${D.name}`}
          active={mode === 'fly'}
          onClick={toggleMode}
        >
          <OrbLabel>{mode === 'fly' ? 'WALK' : 'FLY'}</OrbLabel>
        </OrbButton>
        <OrbButton accent="#7dd3fc" ariaLabel="Cycle speed multiplier" onClick={cycleSpeed}>
          <OrbLabel>{`×${speed}`}</OrbLabel>
        </OrbButton>
        <OrbButton accent="#f5c542" ariaLabel={`Open REM ${D.registerNoun || 'municipality'} directory`} active={remOpen} onClick={() => setRemOpen(!remOpen)}>
          <OrbLabel>REM</OrbLabel>
        </OrbButton>
        {D.portals.map((portal) => (
          <OrbButton
            key={portal.route}
            accent={portal.kind === 'elevator' ? '#fbbf24' : '#5eead4'}
            ariaLabel={`Portal to ${portal.label}`}
            onClick={() => router.push(portal.route)}
          >
            <OrbLabel>{portal.short}</OrbLabel>
          </OrbButton>
        ))}
        <OrbButton accent="#e8a35c" ariaLabel={`Leave ${D.name}`} href="/">
          <OrbLabel>LEAVE</OrbLabel>
        </OrbButton>
      </ControlsCore>
    </main>
  );
}
