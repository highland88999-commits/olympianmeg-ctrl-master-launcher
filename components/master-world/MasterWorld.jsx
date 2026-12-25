'use client';

// components/master-world/MasterWorld.jsx — Master World view
// (Merlin, Dec 25 2026): all continents on one master world,
// Canada's 13 built province/territory worlds fitted where they
// geographically go in one shared lat/lon frame. Tap a province
// to enter its full true-size world. Other continents are placed
// landmasses awaiting their R.E.M. build — labelled honestly.
import { useEffect, useRef, useState, useCallback } from 'react';
import { CONTINENTS, CANADA, CANADA_PROVINCES, provinceAt, continentAt } from '@/lib/master-world/world';

const VIEWS = {
  world: { lat: 28, lon: -30, spanLon: 340 },
  canada: { lat: 58, lon: -97, spanLon: 105 },
};

export default function MasterWorld() {
  const canvasRef = useRef(null);
  const viewRef = useRef({ ...VIEWS.canada });
  const dragRef = useRef(null);
  const [mode, setMode] = useState('canada');
  const [selected, setSelected] = useState(null);
  const [continent, setContinent] = useState(null);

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
    // Canada's fitted provinces wear their own world accents.
    for (const p of CANADA_PROVINCES) {
      const isSel = selected && selected.slug === p.slug;
      poly(p.outline, `${p.accent}${isSel ? 'cc' : '55'}`, isSel ? '#ffffff' : p.accent, isSel ? 2.4 : 1.3);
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
      }
    } else {
      ctx.font = '700 11px system-ui, sans-serif';
      for (const p of CANADA_PROVINCES) {
        const lats = p.outline.map((o) => o[0]), lons = p.outline.map((o) => o[1]);
        const clat = (Math.min(...lats) + Math.max(...lats)) / 2;
        const clon = (Math.min(...lons) + Math.max(...lons)) / 2;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const short = p.name.replace('British Columbia', 'B.C.')
          .replace('Prince Edward Island', 'P.E.I.')
          .replace('Newfoundland and Labrador', 'Nfld. & Lab.')
          .replace('Northwest Territories', 'N.W.T.')
          .replace('Saskatchewan', 'Sask.').replace('Manitoba', 'Man.');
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
    dragRef.current = { x: e.clientX, y: e.clientY, moved: false, view: { ...viewRef.current } };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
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
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.moved) return;
    const { lat, lon } = toLatLon(e);
    const p = provinceAt(lat, lon);
    if (p) { setSelected(p); setContinent(null); return; }
    const c = continentAt(lat, lon);
    setSelected(null); setContinent(c);
  };
  const onWheel = (e) => {
    const v = viewRef.current;
    const span = Math.max(28, Math.min(360, v.spanLon * (e.deltaY > 0 ? 1.18 : 0.85)));
    viewRef.current = { ...v, spanLon: span };
    draw();
  };

  const orb = (label, active, onClick) => (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{
        width: 64, height: 64, borderRadius: '50%', border: `2px solid ${active ? '#fbbf24' : 'rgba(125,211,252,0.6)'}`,
        background: 'radial-gradient(circle at 35% 30%, rgba(56,189,248,0.45), rgba(4,16,31,0.92) 70%)',
        color: '#e0f2fe', fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
        cursor: 'pointer', flex: '0 0 auto',
      }}>{label}</button>
  );

  return (
    <main style={{ position: 'fixed', inset: 0, background: '#04101f', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif', overflow: 'hidden' }}>
      <canvas ref={canvasRef}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onWheel={onWheel}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }} />
      <header style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '14px 84px 8px', textAlign: 'center', pointerEvents: 'none' }}>
        <h1 style={{ margin: 0, fontSize: 22, letterSpacing: 4, fontWeight: 900 }}>MASTER WORLD</h1>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#bae6fd' }}>
          All continents · Canada fitted province by province · {CANADA.registerTotal.toLocaleString()} R.E.M. places
        </p>
      </header>
      <div style={{ position: 'absolute', left: 12, bottom: 96, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {orb('WORLD', mode === 'world', () => goView('world'))}
        {orb('CANADA', mode === 'canada', () => goView('canada'))}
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
              <strong style={{ color: selected.accent }}>{selected.name}</strong>
              <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                Fitted at its true place · spawn {selected.spawn} · {selected.registerCount.toLocaleString()} R.E.M. places
              </div>
            </div>
            <a href={selected.route} aria-label={`Enter ${selected.name}`}
              style={{
                width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
                border: `2px solid ${selected.accent}`, color: '#fff', textDecoration: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                background: `radial-gradient(circle at 35% 30%, ${selected.accent}88, rgba(4,16,31,0.92) 72%)`,
              }}>ENTER</a>
          </>
        ) : continent ? (
          <div style={{ fontSize: 13 }}>
            <strong style={{ color: continent.accent }}>{continent.name}</strong>
            <div style={{ color: '#cbd5e1' }}>{continent.note}. Tap Canada for the mastered fit.</div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#cbd5e1' }}>
            {mode === 'canada'
              ? 'Every province sits where it geographically goes — shared borders meet exactly. Tap one to enter its true-size world.'
              : 'Seven continents placed in one frame. Canada is mastered; the rest await their R.E.M. build.'}
          </div>
        )}
      </section>
    </main>
  );
}
