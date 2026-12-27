'use client';

// components/master-world/MasterWorld.jsx — Master World view
// (Merlin, Dec 25-26 2026): CANADA FIRST — the view opens on
// Canada, its 13 built province/territory worlds fitted where
// they geographically go in one shared lat/lon frame, wearing
// a Canada flag-inspired wrap (red/white, maple-inspired
// motif) and one unified white-and-red border wrap on Canada
// and every province. Plain circle orbs toggle Free Roam
// (default: drag pan + wheel/pinch zoom, taps pick nothing)
// and Navigation (framing locked, tap a province to pick it
// and ENTER its true-size world) — both genuinely work. No
// other country is built: other continents are placed
// landmasses awaiting their R.E.M. build — labelled honestly.
import { useEffect, useRef, useState, useCallback } from 'react';
import {
  CONTINENTS, CANADA, CANADA_PROVINCES, provinceAt, continentAt,
  CANADA_WRAP, CANADA_BORDER_WRAP, MASTER_WORLD_MODES,
  DEFAULT_MASTER_WORLD_MODE, modeAllowsRoam, modeAllowsPick,
} from '@/lib/master-world/world';

const VIEWS = {
  world: { lat: 28, lon: -30, spanLon: 340 },
  canada: { lat: 58, lon: -97, spanLon: 105 },
};

export default function MasterWorld() {
  const canvasRef = useRef(null);
  const viewRef = useRef({ ...VIEWS.canada });
  const dragRef = useRef(null);
  const [mode, setMode] = useState('canada');
  const [travelMode, setTravelMode] = useState(DEFAULT_MASTER_WORLD_MODE);
  const [selected, setSelected] = useState(null);
  const [continent, setContinent] = useState(null);
  const pointersRef = useRef(new Map());
  const pinchRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const v = viewRef.current;
    const pxPerLon = w / v.spanLon;
    const pxPerLat = pxPerLon * 1.35;
    const X = (lon) => w / 2 + (lon - v.lon) * pxPerLon;
    const Y = (lat) => h / 2 - (lat - v.lat) * pxPerLat;

    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#04101f'); sea.addColorStop(1, '#071a2e');
    ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(125,211,252,0.12)'; ctx.lineWidth = 1;
    for (let lon = -180; lon <= 180; lon += 20) {
      ctx.beginPath(); ctx.moveTo(X(lon), 0); ctx.lineTo(X(lon), h); ctx.stroke();
    }
    for (let lat = -60; lat <= 80; lat += 20) {
      ctx.beginPath(); ctx.moveTo(0, Y(lat)); ctx.lineTo(w, Y(lat)); ctx.stroke();
    }

    const poly = (outline, fill, stroke, width) => {
      ctx.beginPath();
      outline.forEach(([lat, lon], i) => {
        if (i === 0) ctx.moveTo(X(lon), Y(lat)); else ctx.lineTo(X(lon), Y(lat));
      });
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.2; ctx.stroke(); }
    };

    for (const c of CONTINENTS) {
      poly(c.outline, `${c.accent}26`, `${c.accent}99`, 1.4);
    }
    // Canada flag-inspired wrap: each fitted province is clipped
    // and painted red-white-red bands with a maple-inspired
    // motif at its centre (inspired by the flag, not the flag).
    const trace = (outline) => {
      ctx.beginPath();
      outline.forEach(([lat, lon], i) => {
        if (i === 0) ctx.moveTo(X(lon), Y(lat)); else ctx.lineTo(X(lon), Y(lat));
      });
      ctx.closePath();
    };
    const mapleMotif = (cx, cy, s, colour) => {
      // Stylised maple-inspired leaf: spiked fan + stem.
      const pts = [[0,-1],[0.18,-0.55],[0.55,-0.8],[0.45,-0.35],[0.9,-0.3],[0.55,0.05],
        [0.8,0.35],[0.35,0.3],[0.3,0.75],[0.08,0.45],[0.08,1],[-0.08,1],[-0.08,0.45],
        [-0.3,0.75],[-0.35,0.3],[-0.8,0.35],[-0.55,0.05],[-0.9,-0.3],[-0.45,-0.35],
        [-0.55,-0.8],[-0.18,-0.55]];
      ctx.beginPath();
      pts.forEach(([dx, dy], i) => {
        if (i === 0) ctx.moveTo(cx + dx * s, cy + dy * s);
        else ctx.lineTo(cx + dx * s, cy + dy * s);
      });
      ctx.closePath();
      ctx.fillStyle = colour; ctx.fill();
    };
    for (const p of CANADA_PROVINCES) {
      const isSel = selected && selected.slug === p.slug;
      const lons = p.outline.map((o) => o[1]);
      const lats = p.outline.map((o) => o[0]);
      const x0 = X(Math.min(...lons)), x1 = X(Math.max(...lons));
      const y0 = Y(Math.max(...lats)), y1 = Y(Math.min(...lats));
      ctx.save();
      trace(p.outline); ctx.clip();
      ctx.fillStyle = CANADA_WRAP.white;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = isSel ? CANADA_WRAP.deepRed : CANADA_WRAP.red;
      const band = Math.max(3, (x1 - x0) * 0.22);
      ctx.globalAlpha = isSel ? 0.95 : 0.82;
      ctx.fillRect(x0, y0, band, y1 - y0);
      ctx.fillRect(x1 - band, y0, band, y1 - y0);
      ctx.globalAlpha = 1;
      const motifSize = Math.max(5, Math.min(16, (x1 - x0) * 0.16));
      mapleMotif((x0 + x1) / 2, (y0 + y1) / 2, motifSize,
        isSel ? CANADA_WRAP.deepRed : CANADA_WRAP.red);
      ctx.restore();
    }
    // Unified border wrap: ONE white-outer / red-inner border,
    // identical on Canada's provinces — shared borders meet as
    // one country, never 13 different outlines.
    for (const p of CANADA_PROVINCES) {
      trace(p.outline);
      ctx.strokeStyle = CANADA_BORDER_WRAP.outer;
      ctx.lineWidth = CANADA_BORDER_WRAP.outerWidth; ctx.stroke();
      trace(p.outline);
      ctx.strokeStyle = selected && selected.slug === p.slug
        ? CANADA_WRAP.deepRed : CANADA_BORDER_WRAP.inner;
      ctx.lineWidth = CANADA_BORDER_WRAP.innerWidth; ctx.stroke();
    }

    ctx.textAlign = 'center';
    if (mode === 'world') {
      ctx.font = '700 13px system-ui, sans-serif';
      for (const c of CONTINENTS) {
        const lats = c.outline.map((o) => o[0]), lons = c.outline.map((o) => o[1]);
        const clat = (Math.min(...lats) + Math.max(...lats)) / 2;
        const clon = (Math.min(...lons) + Math.max(...lons)) / 2;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(c.name.toUpperCase(), X(clon), Y(clat));
        ctx.font = '600 9px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(186,230,253,0.9)';
        ctx.fillText(c.id === 'north-america'
          ? 'Canada mastered — fitted'
          : 'awaiting R.E.M. build', X(clon), Y(clat) + 14);
        ctx.font = '700 13px system-ui, sans-serif';
      }
    } else {
      ctx.font = '700 11px system-ui, sans-serif';
      for (const p of CANADA_PROVINCES) {
        const lats = p.outline.map((o) => o[0]), lons = p.outline.map((o) => o[1]);
        const clat = (Math.min(...lats) + Math.max(...lats)) / 2;
        const clon = (Math.min(...lons) + Math.max(...lons)) / 2;
        const short = p.name.replace('British Columbia', 'B.C.')
          .replace('Prince Edward Island', 'P.E.I.')
          .replace('Newfoundland and Labrador', 'Nfld. & Lab.')
          .replace('Northwest Territories', 'N.W.T.')
          .replace('Saskatchewan', 'Sask.').replace('Manitoba', 'Man.');
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(short, X(clon), Y(clat));
        ctx.fillStyle = '#8f0416';
        ctx.fillText(short, X(clon), Y(clat));
      }
    }
  }, [mode, selected]);

  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [draw]);

  const goView = (next) => {
    setMode(next);
    viewRef.current = { ...VIEWS[next] };
    setSelected(null); setContinent(null);
    requestAnimationFrame(draw);
  };

  const toLatLon = (e) => {
    const canvas = canvasRef.current;
    const r = canvas.getBoundingClientRect();
    const v = viewRef.current;
    const pxPerLon = r.width / v.spanLon;
    const pxPerLat = pxPerLon * 1.35;
    return {
      lon: v.lon + (e.clientX - r.left - r.width / 2) / pxPerLon,
      lat: v.lat - (e.clientY - r.top - r.height / 2) / pxPerLat,
    };
  };

  const onPointerDown = (e) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && modeAllowsRoam(travelMode)) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        view: { ...viewRef.current },
      };
      dragRef.current = null;
    } else {
      dragRef.current = { x: e.clientX, y: e.clientY, moved: false, view: { ...viewRef.current } };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    // Free Roam pinch zoom (two fingers); Navigation never moves.
    if (pinchRef.current && pointersRef.current.size === 2) {
      if (!modeAllowsRoam(travelMode)) return;
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist > 0 && pinchRef.current.dist > 0) {
        const span = Math.max(28, Math.min(360,
          pinchRef.current.view.spanLon * (pinchRef.current.dist / dist)));
        viewRef.current = { ...pinchRef.current.view, spanLon: span };
        draw();
      }
      return;
    }
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (!d.moved || !modeAllowsRoam(travelMode)) return;
    const canvas = canvasRef.current;
    const pxPerLon = canvas.clientWidth / d.view.spanLon;
    viewRef.current = {
      ...d.view,
      lon: d.view.lon - dx / pxPerLon,
      lat: d.view.lat + dy / (pxPerLon * 1.35),
    };
    draw();
  };
  const onPointerUp = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.moved) return;
    // Navigation picks; Free Roam taps pick nothing — roam only.
    if (!modeAllowsPick(travelMode)) return;
    const { lat, lon } = toLatLon(e);
    const p = provinceAt(lat, lon);
    if (p) { setSelected(p); setContinent(null); return; }
    const c = continentAt(lat, lon);
    setSelected(null); setContinent(c);
  };
  const onWheel = (e) => {
    if (!modeAllowsRoam(travelMode)) return;
    const v = viewRef.current;
    const span = Math.max(28, Math.min(360, v.spanLon * (e.deltaY > 0 ? 1.18 : 0.85)));
    viewRef.current = { ...v, spanLon: span };
    draw();
  };
  const goTravelMode = (next) => {
    setTravelMode(next);
    if (next === 'free-roam') { setSelected(null); setContinent(null); }
  };

  // Plain circle orbs (circle-orb law): solid face, plain ring,
  // no gradient, no glow.
  const orb = (label, active, onClick) => (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{
        width: 64, height: 64, borderRadius: '50%',
        border: `2px solid ${active ? CANADA_WRAP.red : '#e2e8f0'}`,
        background: active ? CANADA_WRAP.red : '#0b2239',
        color: '#ffffff', fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
        cursor: 'pointer', flex: '0 0 auto', padding: 4, lineHeight: 1.15,
      }}>{label}</button>
  );

  return (
    <main style={{ position: 'fixed', inset: 0, background: '#04101f', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif', overflow: 'hidden' }}>
      <canvas ref={canvasRef}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }} />
      <header style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '14px 84px 8px', textAlign: 'center', pointerEvents: 'none' }}>
        <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 4, fontWeight: 900 }}>MASTER WORLD</h1>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#bae6fd' }}>
          Canada first · fitted province by province · {CANADA.registerTotal.toLocaleString()} R.E.M. places · other continents awaiting their R.E.M. build
        </p>
      </header>
      <div style={{ position: 'absolute', left: 12, bottom: 96, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {orb('WORLD', mode === 'world', () => goView('world'))}
        {orb('CANADA', mode === 'canada', () => goView('canada'))}
      </div>
      {/* Free Roam / Navigation plain circle orb toggle — right
          column, clear of the left view orbs, header and panel. */}
      <div style={{ position: 'absolute', right: 12, bottom: 96, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {MASTER_WORLD_MODES.map((m) => (
          <span key={m.id} style={{ display: 'contents' }}>
            {orb(m.label, travelMode === m.id, () => goTravelMode(m.id))}
          </span>
        ))}
      </div>
      <section style={{
        position: 'absolute', left: 12, right: 12, bottom: 12, minHeight: 64,
        borderRadius: 18, border: '1px solid rgba(125,211,252,0.35)',
        background: 'rgba(4,16,31,0.88)', padding: '10px 14px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        {selected ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ color: CANADA_WRAP.red }}>{selected.name}</strong>
              <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                Fitted at its true place · spawn {selected.spawn} · {selected.registerCount.toLocaleString()} R.E.M. places
              </div>
            </div>
            <a href={selected.route} aria-label={`Enter ${selected.name}`}
              style={{
                width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
                border: `2px solid ${CANADA_WRAP.red}`, color: '#fff', textDecoration: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                background: CANADA_WRAP.red,
              }}>ENTER</a>
          </>
        ) : continent ? (
          <div style={{ fontSize: 13 }}>
            <strong style={{ color: continent.accent }}>{continent.name}</strong>
            <div style={{ color: '#cbd5e1' }}>{continent.note}. No other country is built yet — Canada is the mastered fit.</div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#cbd5e1' }}>
            {travelMode === 'free-roam'
              ? 'Free Roam: drag to roam, pinch or scroll to zoom. Canada wears its flag-inspired wrap inside one unified border. Switch to NAVIGATION to pick a province.'
              : mode === 'canada'
                ? 'Navigation: framing locked. Every province sits where it geographically goes — shared borders meet exactly. Tap one, then ENTER its true-size world.'
                : 'Navigation: tap a continent. Canada is mastered; the rest await their R.E.M. build — no other country is built yet.'}
          </div>
        )}
      </section>
    </main>
  );
}
