'use client';

// components/master-world/MasterWorld.jsx — Master World view
// (Merlin, Dec 25-26 2026): CANADA FIRST — the view opens on
// Canada, its 13 built province/territory worlds fitted where
// they geographically go in one shared lat/lon frame. ONE
// ACTUAL FLAG GRAPHIC PER COUNTRY (Merlin Dec 26 18:40):
// Canada wears the real Canada flag clipped inside its shape
// at world level; clicking Canada opens it and every
// province/territory wears its own actual flag graphic
// clipped inside its true fitted place (Wikimedia Commons,
// public domain — public/flags/README.md), all inside one
// unified white-and-red border wrap. A genuine search bar
// finds Canada, provinces/territories and continents.
// AMERICAS BATCH 1 (Dec 26 2026, "keep going until done"): the
// country layer is data-driven — public/master-world/americas.json
// (Natural Earth outlines + GeoNames counts + licence-checked
// Commons flags) drives Mexico, Central America, the Caribbean
// and South America through lib/master-world/engine.js. Verified
// admin1 flags where they exist; honest country-tint + label
// fallback where none is verified. EUROPE BATCH 2 (Dec 26
// 2026): same engine, public/master-world/europe.json — every
// Natural Earth Europe country/territory (51, Russia whole and
// transcontinental; Turkey/Cyprus/Caucasus stay for Asia, no
// duplicates). AFRICA BATCH 3 (Dec 26 2026): same engine,
// public/master-world/africa.json — every Natural Earth Africa
// country/territory incl. Cameroon (58 with Mauritius/
// Seychelles/Saint Helena; Bir Tawil unclaimed, no flag;
// Mayotte/Réunion stay inside France, not duplicated).
// ASIA BATCH 4 (Dec 26 2026): same engine,
// public/master-world/asia.json — every Natural Earth Asia
// country/territory (61 with Maldives/British Indian Ocean
// Territory; Turkey/Cyprus/Georgia/Armenia/Azerbaijan/
// Kazakhstan whole here, Russia whole in Europe, no
// duplicates; no-own-flag features tint + label, named).
// OCEANIA + ANTARCTICA FINAL BATCH 5 (Dec 26 2026): same
// engine, public/master-world/oceania.json (28: every NE
// Oceania feature + US Minor Outlying Islands + Clipperton)
// and antarctica.json (4: Antarctica + sub-Antarctic
// territories). Antarctica is NOT a country: no regions, no
// official flag — True South proposed flag labelled
// proposed/unofficial, real research stations as dots,
// claims frozen under the Antarctic Treaty, named not drawn.
// Every continent is now built country by country.
// Plain circle orbs toggle Free Roam
// (default: drag pan + wheel/pinch zoom, taps pick nothing)
// and Navigation (framing locked, tap a province to pick it
// and ENTER its true-size world) — both genuinely work.
import { useEffect, useRef, useState, useCallback } from 'react';
import {
  CONTINENTS, CANADA, CANADA_OUTLINE, CANADA_PROVINCES, provinceAt,
  continentAt, canadaAt, searchMasterWorld,
  USA, USA_STATES, USA_OUTLINES, USA_BORDER_WRAP, stateAt, usaAt,
  countryAt, admin1At, spanForBounds, centreOfBounds,
  CANADA_WRAP, CANADA_BORDER_WRAP, MASTER_WORLD_MODES,
  DEFAULT_MASTER_WORLD_MODE, modeAllowsRoam, modeAllowsPick,
} from '@/lib/master-world/world';

const VIEWS = {
  world: { lat: 28, lon: -30, spanLon: 340 },
  americas: { lat: 10, lon: -88, spanLon: 155 },
  europe: { lat: 50, lon: 16, spanLon: 78 },
  africa: { lat: 6, lon: 17, spanLon: 82 },
  asia: { lat: 28, lon: 92, spanLon: 150 },
  oceania: { lat: -20, lon: 175, spanLon: 165 },
  canada: { lat: 58, lon: -97, spanLon: 105 },
  usa: { lat: 39.5, lon: -98.35, spanLon: 95 },
};

export default function MasterWorld() {
  const canvasRef = useRef(null);
  const viewRef = useRef({ ...VIEWS.canada });
  const dragRef = useRef(null);
  const [mode, setMode] = useState('canada');
  const [travelMode, setTravelMode] = useState(DEFAULT_MASTER_WORLD_MODE);
  const [selected, setSelected] = useState(null);
  const [continent, setContinent] = useState(null);
  // Americas layer data (lazy-fetched JSON — the data-driven
  // country engine; later continents arrive the same way).
  const [americas, setAmericas] = useState([]);
  const [europe, setEurope] = useState([]);
  const [africa, setAfrica] = useState([]);
  const [asia, setAsia] = useState([]);
  const [oceania, setOceania] = useState([]);
  const [antarctica, setAntarctica] = useState([]);
  const layerCountries = [...americas, ...europe, ...africa, ...asia,
    ...oceania, ...antarctica];
  const [activeCountry, setActiveCountry] = useState(null);
  const [layerError, setLayerError] = useState(false);
  const [query, setQuery] = useState('');
  const [spanLon, setSpanLon] = useState(VIEWS.canada.spanLon);
  const [panelOpen, setPanelOpen] = useState(true);
  // New pick/mode reopens the info panel (ENTER lives there);
  // tapping the panel hides it (Merlin Dec 29).
  useEffect(() => { setPanelOpen(true); }, [selected, continent, mode, travelMode]);
  const flagsRef = useRef({});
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
    // Actual flag graphics (Merlin Dec 26 18:40): the real flag
    // image, cover-fitted and clipped inside the true shape.
    // World view = ONE flag per country (Canada's flag inside
    // Canada; no other country built, continents stay honest
    // placed landmasses). Canada view = each province/territory
    // wears its own actual flag in its geographic place.
    const trace = (outline, shift = 0) => {
      ctx.beginPath();
      outline.forEach(([lat, lon], i) => {
        if (i === 0) ctx.moveTo(X(lon + shift), Y(lat));
        else ctx.lineTo(X(lon + shift), Y(lat));
      });
      ctx.closePath();
    };
    const paintFlag = (outline, flagSrc, fallback, highlight, shift = 0) => {
      const lons = outline.map((o) => o[1] + shift);
      const lats = outline.map((o) => o[0]);
      const x0 = X(Math.min(...lons)), x1 = X(Math.max(...lons));
      const y0 = Y(Math.max(...lats)), y1 = Y(Math.min(...lats));
      ctx.save();
      trace(outline, shift); ctx.clip();
      ctx.fillStyle = fallback;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      const img = flagsRef.current[flagSrc];
      if (img && img.complete && img.naturalWidth > 0) {
        // Cover-fit: the flag design fills the shape's bounds,
        // centre-cropped, never stretched out of shape.
        const scale = Math.max((x1 - x0) / img.naturalWidth,
          (y1 - y0) / img.naturalHeight);
        const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
        ctx.drawImage(img, (x0 + x1 - dw) / 2, (y0 + y1 - dh) / 2, dw, dh);
      }
      if (highlight) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      ctx.restore();
    };
    const borderWrap = (outline, isSel, wrap = CANADA_BORDER_WRAP, shift = 0) => {
      trace(outline, shift);
      ctx.strokeStyle = wrap.outer;
      ctx.lineWidth = wrap.outerWidth; ctx.stroke();
      trace(outline, shift);
      ctx.strokeStyle = wrap.inner;
      ctx.lineWidth = isSel ? wrap.innerWidth + 1.4
        : wrap.innerWidth; ctx.stroke();
    };
    const paintFlagOutlines = (outlines, flagSrc, fallback, highlight, shift = 0) => {
      for (const o of outlines) paintFlag(o, flagSrc, fallback, highlight, shift);
    };
    // Pacific wrap: layer countries also drawn one world-width
    // either side, so Fiji/Kiribati/New Zealand and the eastern
    // Pacific read whole across the antimeridian, never cut.
    const SHIFTS = [-360, 0, 360];
    if (mode === 'world') {
      paintFlag(CANADA_OUTLINE, CANADA.flag, CANADA_WRAP.white, false);
      borderWrap(CANADA_OUTLINE, false);
      paintFlagOutlines(USA_OUTLINES, USA.flag, '#1d4ed8', false);
      for (const o of USA_OUTLINES) borderWrap(o, false, USA_BORDER_WRAP);
      // Every continent built: each country/territory wears its
      // one actual flag, clipped in its simplified Natural Earth
      // shape, unified border wrap (Antarctica: True South
      // proposed flag, labelled not a country).
      for (const shift of SHIFTS) {
        for (const c of layerCountries) {
          paintFlagOutlines(c.outlines, c.flag, c.accent, false, shift);
        }
        for (const c of layerCountries) {
          for (const o of c.outlines) borderWrap(o, false, c.wrap, shift);
        }
      }
    } else if (mode === 'country' && activeCountry) {
      // Country shape under its regions/stations (Antarctica has
      // no regions: True South flag shape + station dots).
      for (const shift of SHIFTS) {
        paintFlagOutlines(activeCountry.outlines, activeCountry.flag,
          activeCountry.accent, false, shift);
      }
      for (const shift of SHIFTS) {
        for (const a of activeCountry.admin1) {
          // Verified admin1 flag where one exists; honest fallback
          // is the country tint + label, never a faked flag.
          paintFlagOutlines(a.outlines, a.flag,
            a.flag ? activeCountry.accent : `${activeCountry.accent}66`,
            !!(selected && selected.slug === a.slug
              && selected.countryName === activeCountry.name), shift);
        }
        for (const a of activeCountry.admin1) {
          for (const o of a.outlines) {
            borderWrap(o, !!(selected && selected.slug === a.slug
              && selected.countryName === activeCountry.name),
            activeCountry.wrap, shift);
          }
        }
        // Research stations: real places, plain dots (Antarctica).
        for (const s of activeCountry.stations || []) {
          const isSel = !!(selected && selected.station
            && selected.slug === s.slug);
          ctx.beginPath();
          ctx.arc(X(s.lon + shift), Y(s.lat), isSel ? 6 : 4, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#facc15' : '#ffffff';
          ctx.fill();
          ctx.strokeStyle = '#0b2a4a'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
    } else if (mode === 'usa') {
      for (const st of USA_STATES) {
        paintFlagOutlines(st.outlines, st.flag, '#1d4ed8',
          !!(selected && selected.slug === st.slug));
      }
      for (const st of USA_STATES) {
        for (const o of st.outlines) {
          borderWrap(o, !!(selected && selected.slug === st.slug), USA_BORDER_WRAP);
        }
      }
    } else {
      for (const p of CANADA_PROVINCES) {
        paintFlag(p.outline, p.flag, p.accent,
          !!(selected && selected.slug === p.slug));
      }
      // Unified border wrap: ONE white-outer / red-inner border,
      // identical on every province — shared borders meet as
      // one country, never 13 different outlines.
      for (const p of CANADA_PROVINCES) {
        borderWrap(p.outline, !!(selected && selected.slug === p.slug));
      }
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
        ctx.fillText(c.id === 'antarctica'
          ? 'not a country — Treaty continent, tap Antarctica for research stations'
          : 'one actual flag per country — tap a country for its flags inside',
        X(clon), Y(clat) + 14);
        ctx.font = '700 13px system-ui, sans-serif';
      }
      // Country names where they fit at this zoom (no overlaps).
      ctx.font = '700 10px system-ui, sans-serif';
      for (const c of layerCountries) {
        const wpx = (c.bounds.lonMax - c.bounds.lonMin) * pxPerLon;
        if (wpx < 52 || ctx.measureText(c.name).width > wpx) continue;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(c.name, X(c.lon), Y(c.lat));
        ctx.fillStyle = '#172554';
        ctx.fillText(c.name, X(c.lon), Y(c.lat));
      }
    } else if (mode === 'country' && activeCountry) {
      ctx.font = '700 10px system-ui, sans-serif';
      for (const s of activeCountry.stations || []) {
        if (v.spanLon > 200) continue;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(s.name, X(s.lon), Y(s.lat) - 8);
        ctx.fillStyle = '#172554';
        ctx.fillText(s.name, X(s.lon), Y(s.lat) - 8);
      }
      for (const a of activeCountry.admin1) {
        const wpx = (a.bounds.lonMax - a.bounds.lonMin) * pxPerLon;
        const label = ctx.measureText(a.name).width <= Math.max(wpx, 30)
          ? a.name : (a.code || '');
        if (!label || wpx < 16) continue;
        if (ctx.measureText(label).width > wpx + 26) continue;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(label, X(a.lon), Y(a.lat));
        ctx.fillStyle = '#172554';
        ctx.fillText(label, X(a.lon), Y(a.lat));
      }
    } else if (mode === 'usa') {
      ctx.font = '700 10px system-ui, sans-serif';
      for (const st of USA_STATES) {
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(st.code, X(st.lon), Y(st.lat));
        ctx.fillStyle = '#172554';
        ctx.fillText(st.code, X(st.lon), Y(st.lat));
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
  }, [mode, selected, americas, europe, africa, asia, oceania, antarctica, activeCountry]);

  // Preload the actual flag graphics; redraw as each lands so a
  // slow flag never leaves a blank province.
  useEffect(() => {
    let live = true;
    for (const [src, set] of [['/master-world/americas.json', setAmericas],
      ['/master-world/europe.json', setEurope],
      ['/master-world/africa.json', setAfrica],
      ['/master-world/asia.json', setAsia],
      ['/master-world/oceania.json', setOceania],
      ['/master-world/antarctica.json', setAntarctica]]) {
      fetch(src)
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((data) => { if (live) set(data.countries || []); })
        .catch(() => { if (live) setLayerError(true); });
    }
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const layerFlags = [
      ...layerCountries.map((c) => c.flag),
      ...(activeCountry ? activeCountry.admin1.map((a) => a.flag) : []),
    ].filter(Boolean);
    for (const src of [CANADA.flag, USA.flag, ...CANADA_PROVINCES.map((p) => p.flag), ...USA_STATES.map((st) => st.flag), ...layerFlags]) {
      if (flagsRef.current[src]) continue;
      const img = new Image();
      img.onload = () => draw();
      img.src = src;
      flagsRef.current[src] = img;
    }
  }, [draw, americas, europe, africa, asia, oceania, antarctica, activeCountry]);
  useEffect(() => { draw(); }, [draw]);
  useEffect(() => {
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [draw]);

  const goView = (next) => {
    setMode(['americas', 'europe', 'africa', 'asia', 'oceania'].includes(next) ? 'world' : next);
    viewRef.current = { ...VIEWS[next] };
    setSpanLon(VIEWS[next].spanLon);
    setSelected(null); setContinent(null); setQuery('');
    if (next !== 'country') setActiveCountry(null);
    requestAnimationFrame(draw);
  };
  const selectAdmin = (country, a) => setSelected(a ? {
    ...a, countryName: country.name, accent: country.accent,
    countryFlag: country.flag,
  } : null);
  const goCountry = (country, admin) => {
    setMode('country');
    setActiveCountry(country);
    // frame (where generated) opens on the home landmass for
    // countries whose true bounds span oceans (France overseas
    // departments, Russia to the antimeridian); bounds stay true.
    const centre = centreOfBounds(country.bounds);
    viewRef.current = country.frame || {
      lat: centre.lat, lon: centre.lon,
      spanLon: spanForBounds(country.bounds),
    };
    setSpanLon(viewRef.current.spanLon);
    setContinent(null); setQuery('');
    selectAdmin(country, admin || null);
    // Antarctica finish: AQ has no admin1 — the continent unit
    // itself is the built world, selected ready for ENTER.
    if (!admin && country.route) {
      setSelected({ ...country, countryName: country.name });
    }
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
        setSpanLon(span);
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
    const tap = toLatLon(e);
    const lat = tap.lat;
    const lon = ((tap.lon + 540) % 360) - 180;
    // Clicking a country opens it (Merlin Dec 26 18:40): a still
    // tap on Canada at world level — either travel mode — swaps
    // the one country flag for the province/territory flags in
    // their places. In Navigation the tapped province is picked
    // ready for ENTER.
    if (mode === 'world' && canadaAt(lat, lon)) {
      const p = modeAllowsPick(travelMode) ? provinceAt(lat, lon) : null;
      goView('canada');
      if (p) setSelected(p);
      return;
    }
    if (mode === 'world' && usaAt(lat, lon)) {
      const st = modeAllowsPick(travelMode) ? stateAt(lat, lon) : null;
      goView('usa');
      if (st) setSelected(st);
      return;
    }
    if (mode === 'world') {
      const c = countryAt(layerCountries, lat, lon);
      if (c) {
        goCountry(c, modeAllowsPick(travelMode)
          ? admin1At(c, lat, lon) : null);
        return;
      }
    }
    // Navigation picks; Free Roam taps pick nothing else.
    if (!modeAllowsPick(travelMode)) return;
    if (mode === 'country' && activeCountry) {
      // Nearest research station wins its tap (Antarctica).
      let bestStation = null; let bestDist = Infinity;
      for (const s of activeCountry.stations || []) {
        const d = Math.hypot(s.lat - lat, s.lon - lon);
        if (d < bestDist) { bestDist = d; bestStation = s; }
      }
      if (bestStation && bestDist < Math.max(2.5, viewRef.current.spanLon * 0.03)) {
        setSelected({ ...bestStation, station: true,
          countryName: activeCountry.name, accent: activeCountry.accent,
          route: activeCountry.route || null,
          spawn: activeCountry.spawn || null });
        setContinent(null);
        return;
      }
      const a = admin1At(activeCountry, lat, lon);
      if (a) { selectAdmin(activeCountry, a); setContinent(null); }
      else if (activeCountry.route) {
        setSelected({ ...activeCountry, countryName: activeCountry.name });
        setContinent(null);
      }
      return;
    }
    const p = mode === 'usa' ? stateAt(lat, lon) : provinceAt(lat, lon);
    if (p) { setSelected(p); setContinent(null); return; }
    const c = continentAt(lat, lon);
    setSelected(null); setContinent(c);
  };
  const onWheel = (e) => {
    if (!modeAllowsRoam(travelMode)) return;
    const v = viewRef.current;
    const span = Math.max(28, Math.min(360, v.spanLon * (e.deltaY > 0 ? 1.18 : 0.85)));
    viewRef.current = { ...v, spanLon: span };
    setSpanLon(span);
    draw();
  };
  const goTravelMode = (next) => {
    setTravelMode(next);
    if (next === 'free-roam') { setSelected(null); setContinent(null); }
  };

  // Genuine search (Merlin Dec 26 18:40): only real places on
  // the master world; selecting centres + highlights the place
  // and, for a province, offers ENTER into its existing world.
  const results = searchMasterWorld(query, layerCountries);
  const pickResult = (r) => {
    setQuery('');
    setTravelMode('navigation');
    viewRef.current = { lat: r.lat, lon: r.lon, spanLon: r.spanLon };
    setSpanLon(r.spanLon);
    if (r.kind === 'province') {
      setMode('canada'); setContinent(null);
      setSelected(CANADA_PROVINCES.find((p) => p.slug === r.slug) || null);
    } else if (r.kind === 'state') {
      setMode('usa'); setContinent(null);
      setSelected(USA_STATES.find((st) => st.slug === r.slug) || null);
    } else if (r.kind === 'admin1') {
      const c = layerCountries.find((x) => x.iso2 === r.iso2);
      if (c) {
        goCountry(c, c.admin1.find((a) => a.slug === r.adminSlug) || null);
        viewRef.current = { lat: r.lat, lon: r.lon, spanLon: r.spanLon };
      }
    } else if (r.kind === 'station') {
      const c = layerCountries.find((x) => x.iso2 === r.iso2);
      if (c) {
        goCountry(c, null);
        const s = (c.stations || []).find((x) => x.slug === r.stationSlug);
        if (s) setSelected({ ...s, station: true,
          countryName: c.name, accent: c.accent });
        viewRef.current = { lat: r.lat, lon: r.lon, spanLon: 140 };
      }
    } else if (r.kind === 'country' && r.iso2) {
      const c = layerCountries.find((x) => x.iso2 === r.iso2);
      if (c) goCountry(c, null);
    } else if (r.kind === 'country') {
      setMode(r.slug === 'united-states' ? 'usa' : 'canada');
      setActiveCountry(null);
      setSelected(null); setContinent(null);
    } else {
      setMode('world'); setSelected(null);
      setContinent(CONTINENTS.find((c) => c.id === r.slug) || null);
    }
    requestAnimationFrame(draw);
  };

  // Plain circle orbs (circle-orb law): solid face, plain ring,
  // no gradient, no glow.
  const orb = (label, active, onClick, size = 64) => (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{
        width: size, height: size, borderRadius: '50%',
        border: `2px solid ${active ? CANADA_WRAP.red : '#e2e8f0'}`,
        background: active ? CANADA_WRAP.red : '#0b2239',
        color: '#ffffff', fontSize: size < 64 ? 8 : 10, fontWeight: 800, letterSpacing: size < 64 ? 0.2 : 0.6,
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
          Every continent · one actual flag per country · Antarctica not a country — research stations inside
        </p>
      </header>
      {/* Genuine search bar: centred under the header, clear of
          the corner orbs above and the side orb columns/panel
          below; results drop under it, honest no-match. */}
      <div style={{
        position: 'absolute', top: 'calc(env(safe-area-inset-top, 0px) + 84px)',
        left: '50%', transform: 'translateX(-50%)',
        width: 'min(400px, calc(100vw - 32px))', zIndex: 5,
      }}>
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a country, province, state or region"
          aria-label="Search Master World"
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 999,
            border: '2px solid rgba(255,255,255,0.45)',
            background: 'rgba(3,10,20,0.88)', color: '#fff',
            fontSize: 16, outline: 'none', boxSizing: 'border-box',
          }} />
        {query.trim() && (
          <div style={{
            marginTop: 8, borderRadius: 16, overflow: 'hidden',
            border: '1px solid rgba(125,211,252,0.4)',
            background: 'rgba(4,16,31,0.94)',
            maxHeight: '42dvh', overflowY: 'auto',
          }}>
            {results.length === 0 ? (
              <div style={{ padding: '12px 14px', fontSize: 13, color: '#cbd5e1' }}>
                Nothing by that name on the Master World — every
                continent is built country by country; try a country,
                region, province, state or research station name.
              </div>
            ) : results.map((r) => (
              <button key={`${r.kind}-${r.slug}`} type="button"
                onClick={() => pickResult(r)}
                aria-label={`Go to ${r.name}`}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  width: '100%', padding: '9px 12px', textAlign: 'left',
                  background: 'none', border: 'none',
                  borderBottom: '1px solid rgba(125,211,252,0.18)',
                  color: '#e2e8f0', cursor: 'pointer', boxSizing: 'border-box',
                }}>
                {r.flag ? (
                  <img src={r.flag} alt="" aria-hidden="true" draggable={false}
                    style={{ width: 40, height: 26, objectFit: 'cover', borderRadius: 4, flex: '0 0 auto' }} />
                ) : null}
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 800, fontSize: 14 }}>{r.name}</span>
                  <span style={{ display: 'block', fontSize: 12, color: '#bae6fd' }}>{r.detail}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {/* Eight plain circle orbs at 40px fit a phone clear of
          search above and panel below, no overlap. Antarctica
          has no orb (its name cannot read in a 40px circle) —
          world tap + search open it. */}
      <div style={{ position: 'absolute', left: 12, bottom: 96, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {orb('WORLD', mode === 'world', () => goView('world'), 40)}
        {orb('AMERICAS', !!(activeCountry && !['Europe', 'Africa', 'Asia', 'Oceania', 'Antarctica'].includes(activeCountry.continent)), () => goView('americas'), 40)}
        {orb('EUROPE', !!(activeCountry && activeCountry.continent === 'Europe'), () => goView('europe'), 40)}
        {orb('AFRICA', !!(activeCountry && activeCountry.continent === 'Africa'), () => goView('africa'), 40)}
        {orb('ASIA', !!(activeCountry && activeCountry.continent === 'Asia'), () => goView('asia'), 40)}
        {orb('OCEANIA', !!(activeCountry && activeCountry.continent === 'Oceania'), () => goView('oceania'), 40)}
        {orb('CANADA', mode === 'canada', () => goView('canada'), 40)}
        {orb('USA', mode === 'usa', () => goView('usa'), 40)}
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
      {/* RISK MODE floating plain orb (Merlin Dec 27 2026):
          divided map view only — continent / divided country.
          It fades out when the view goes too deep (zoomed past
          the divided map toward province/state depth), and the
          game adjusts to the map clicked: the open country, the
          Canada/USA divided view, or the continent in frame. */}
      {(() => {
        const tooDeep = spanLon < 34;
        const riskHref = activeCountry
          ? `/risk-mode?country=${encodeURIComponent(activeCountry.slug)}`
          : mode === 'canada' ? '/risk-mode?country=canada'
            : mode === 'usa' ? '/risk-mode?country=united-states'
              : continent ? `/risk-mode?continent=${encodeURIComponent(continent.name)}`
                : '/risk-mode';
        return (
          <a href={riskHref} aria-label="Risk Mode on this divided map"
            aria-hidden={tooDeep} tabIndex={tooDeep ? -1 : 0}
            style={{
              position: 'absolute', right: 12,
              top: '38%',
              width: 64, height: 64, borderRadius: '50%',
              border: '2px solid #d4af37', background: '#0b0b10',
              color: '#ffffff', textDecoration: 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', fontSize: 10, fontWeight: 800,
              letterSpacing: 0.6, lineHeight: 1.15, padding: 4,
              boxSizing: 'border-box', zIndex: 4,
              opacity: tooDeep ? 0 : 1,
              pointerEvents: tooDeep ? 'none' : 'auto',
              transition: 'opacity 0.45s ease',
            }}>RISK MODE</a>
        );
      })()}
      {!panelOpen && (
        <button type="button" onClick={() => setPanelOpen(true)}
          aria-label="Show Master World info panel"
          style={{
            position: 'absolute', right: 12, bottom: 12, width: 44, height: 44,
            borderRadius: '50%', border: '2px solid #e2e8f0', background: '#0b2239',
            color: '#fff', fontSize: 9, fontWeight: 800, letterSpacing: 0.6,
            cursor: 'pointer', zIndex: 5, padding: 2,
          }}>INFO</button>
      )}
      {panelOpen && (
      <section onClick={() => setPanelOpen(false)}
        role="button" aria-label="Hide info panel" title="Tap to hide"
        style={{
        position: 'absolute', left: 60, right: 84, bottom: 12, minHeight: 64,
        maxHeight: '26dvh', overflowY: 'auto', cursor: 'pointer', zIndex: 5,
        borderRadius: 18, border: '1px solid rgba(125,211,252,0.35)',
        background: 'rgba(4,16,31,0.88)', padding: '10px 14px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        {selected ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ color: selected.accent || CANADA_WRAP.red }}>{selected.name}</strong>
              <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                {selected.station
                  ? <>Research station/base in {selected.countryName} at its true place (GeoNames register{selected.registerPopulation ? ` · register population ${selected.registerPopulation}` : ''}) · Antarctica is not a country — no regions, claims frozen under the Antarctic Treaty{selected.route ? ` · ENTER the Antarctica world, spawn ${selected.spawn}` : ''}</>
                  : selected.route
                    ? <>{selected.slug === 'antarctica'
                        ? 'Not a country — True South proposed flag labelled proposed/unofficial, claims frozen under the Antarctic Treaty'
                        : 'Wearing its actual flag at its true place'} · spawn {selected.spawn} · {selected.registerCount.toLocaleString()} R.E.M. places</>
                    : selected.countryName
                    ? <>{selected.type} of {selected.countryName} · {selected.flag
                        ? 'wearing its actual flag at its true place'
                        : 'no verified flag for this region yet — country tint + label, no flag faked'}{selected.registerCount != null
                        ? ` · ${selected.registerCount.toLocaleString()} registered places` : ''}</>
                    : <>Wearing its actual flag at its true place · {selected.registerCount.toLocaleString()} registered places in the world register · state world layering in</>}
              </div>
            </div>
            {selected.route ? <a href={selected.route} onClick={(e) => e.stopPropagation()} aria-label={selected.station ? `Enter Antarctica world from ${selected.name}` : `Enter ${selected.name}`}
              style={{
                width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
                border: `2px solid ${CANADA_WRAP.red}`, color: '#fff', textDecoration: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                background: CANADA_WRAP.red,
              }}>ENTER</a> : null}
          </>
        ) : continent ? (
          <div style={{ fontSize: 13 }}>
            <strong style={{ color: continent.accent }}>{continent.name}</strong>
            <div style={{ color: '#cbd5e1' }}>{continent.note}. Every continent is built country by country.</div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: '#cbd5e1' }}>
            {mode === 'world'
              ? (layerError
                ? 'A country layer could not load — Canada and the United States are here; check your connection and reload for every continent.'
                : 'One actual flag per country on every continent. Tap a country to open the region flags inside it. Antarctica is not a country — tap it for research stations under the Antarctic Treaty.')
              : mode === 'country' && activeCountry
                ? (activeCountry.stations && activeCountry.stations.length
                  ? `${activeCountry.name}: not a country — no regions and no official flag; wearing the True South proposed flag, labelled proposed/unofficial. ${activeCountry.stations.length} research stations/bases from the register at their true places.${activeCountry.note ? ` ${activeCountry.note}.` : ''} ${travelMode === 'free-roam' ? 'Free Roam: drag to roam, pinch or scroll to zoom; switch to NAVIGATION to pick a station.' : 'Navigation: framing locked. Tap a station dot to read it, then ENTER the Antarctica true-size world (spawn McMurdo Station).'}`
                  : `${activeCountry.name}: every region in its true place inside one unified border — verified region flags where they exist, country tint + label where no verified flag exists yet.${activeCountry.note ? ` ${activeCountry.note}.` : ''} ${travelMode === 'free-roam' ? 'Free Roam: drag to roam, pinch or scroll to zoom; switch to NAVIGATION to pick a region.' : 'Navigation: framing locked. Tap a region to see its registered places.'}`)
                : travelMode === 'free-roam'
                  ? 'Free Roam: drag to roam, pinch or scroll to zoom. Every province/state wears its actual flag where it geographically goes, inside one unified border. Switch to NAVIGATION to pick one, or search above.'
                  : mode === 'usa'
                    ? 'Navigation: framing locked. Every state wears its actual flag at its true place. Tap one — Washington, Oregon and California are built true-size worlds with ENTER; the rest show registered places while layering continues.'
                    : 'Navigation: framing locked. Every province wears its actual flag at its true place — shared borders meet exactly. Tap one, then ENTER its true-size world.'}
            <div style={{ fontSize: 10.5, color: '#7d93a8', marginTop: 3 }}>
              Flag graphics: Wikimedia Commons, licence checked per file (credits in public/flags/README.md). Outlines simplified from Natural Earth.
            </div>
          </div>
        )}
        <span aria-hidden="true" style={{
          position: 'absolute', top: 4, right: 10, fontSize: 9,
          color: '#7d93a8', letterSpacing: 0.6, fontWeight: 700,
        }}>TAP TO HIDE</span>
      </section>
      )}
    </main>
  );
}
