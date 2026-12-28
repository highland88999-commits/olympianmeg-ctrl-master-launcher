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
// BOARD LEGIBILITY (Dec 28): labels declutter by priority
// (never overlapping, readable), bottom panel minimizable
// and height-capped so it never covers the board or orbs,
// transparent blue star wrap over every flag fill with the
// flag visible beneath (lib/master-world/legibility.js).
// and Navigation (framing locked, tap a province to pick it
// and ENTER its true-size world) — both genuinely work.
import { useEffect, useRef, useState, useCallback } from 'react';
import {
  OMEGA_GOLD, omegaAlphaForSpan, flagAlphaForSpan, omegaFontPx,
  streetBuildings, placeLabel, bookmarkNameFontPx, carouselStep,
  BOOKMARK_NAME_MAX_PX,
} from '@/lib/master-world/omega-blend';
import {
  loadBookmarks, addBookmark, removeBookmark,
  loadOverlayPrefs, saveOverlayPrefs,
} from '@/lib/master-world/bookmarks';
import {
  declutterLabels, labelFontPx, masterWorldLayout,
  BLUE_STAR_WRAP, starPoints, starWrapCentres,
} from '@/lib/master-world/legibility';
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


// Street level (Merlin Dec 27): click the map with the STREET
// orb armed and you stand on that true place's street — a
// modelled street grown deterministically from its coords
// (same place, same street), labelled modelled until that
// place's R.E.M. street layer is under your feet. Drag to
// look along it; the WORLD orb takes you back to the map.
function StreetLevel({ place, onBack, onSave }) {
  const ref = useRef(null);
  const lookRef = useRef(0);
  const dragRef = useRef(null);
  const drawStreet = useCallback(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const look = lookRef.current;
    const horizon = h * 0.52;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#000000'); sky.addColorStop(1, '#0a1a2e');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon);
    ctx.save();
    ctx.globalAlpha = 0.16; ctx.fillStyle = OMEGA_GOLD;
    ctx.font = `900 ${omegaFontPx(w, h) * 0.7}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('\u03a9', w / 2 - look * 0.3, horizon * 0.62);
    ctx.restore();
    ctx.fillStyle = '#0b0f14'; ctx.fillRect(0, horizon, w, h - horizon);
    // Road in perspective to the vanishing point.
    const vx = w / 2 - look;
    ctx.beginPath();
    ctx.moveTo(vx - w * 0.03, horizon); ctx.lineTo(vx + w * 0.03, horizon);
    ctx.lineTo(w * 0.86 - look * 1.6, h); ctx.lineTo(w * 0.14 - look * 1.6, h);
    ctx.closePath(); ctx.fillStyle = '#161c22'; ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.85)'; ctx.lineWidth = 3;
    ctx.setLineDash([26, 22]);
    ctx.beginPath(); ctx.moveTo(vx, horizon);
    ctx.lineTo(w / 2 - look * 1.6, h); ctx.stroke();
    ctx.setLineDash([]);
    // Buildings both sides, far to near.
    const buildings = streetBuildings(place.lat, place.lon, 16)
      .sort((a, b) => b.depth - a.depth);
    for (const b of buildings) {
      const t = 1 - b.depth / 8; // 1 near, ~0 far
      const scale = 0.12 + t * t * 1.5;
      const bw = w * 0.16 * b.width * scale;
      const bh = h * 0.62 * b.height * scale;
      const baseY = horizon + (h - horizon) * t * t * 0.92;
      const roadHalf = w * (0.03 + t * t * 0.33);
      const x = b.side < 0
        ? vx - roadHalf - bw - look * (0.4 + t)
        : vx + roadHalf - look * (0.4 + t);
      ctx.fillStyle = `hsl(${b.hue} 28% ${10 + t * 10}%)`;
      ctx.fillRect(x, baseY - bh, bw, bh);
      ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 1;
      ctx.strokeRect(x, baseY - bh, bw, bh);
      // Lit windows.
      const cols = Math.max(2, Math.floor(bw / 16));
      const rows = Math.max(3, Math.floor(bh / 22));
      for (let cx = 0; cx < cols; cx++) for (let ry = 0; ry < rows; ry++) {
        if (((cx * 7 + ry * 13 + b.depth * 3) % 10) / 10 > b.lit) continue;
        ctx.fillStyle = 'rgba(255,214,120,0.9)';
        ctx.fillRect(x + 4 + cx * (bw - 8) / cols,
          baseY - bh + 5 + ry * (bh - 10) / rows, 4, 6);
      }
    }
    // Streetlights down both kerbs.
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const y = horizon + (h - horizon) * t * t * 0.9;
      const spread = w * (0.05 + t * t * 0.36);
      for (const side of [-1, 1]) {
        const x = vx + side * spread - look * (0.4 + t);
        ctx.strokeStyle = 'rgba(226,232,240,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x, y - h * 0.16 * (0.2 + t)); ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y - h * 0.16 * (0.2 + t), 3 + t * 4, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe9a8'; ctx.fill();
      }
    }
  }, [place]);
  useEffect(() => {
    drawStreet();
    const onResize = () => drawStreet();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawStreet]);
  const orbBtn = (label, onClick, href) => {
    const style = {
      width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
      border: `2px solid ${OMEGA_GOLD}`, background: '#000000',
      color: '#ffffff', fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      textAlign: 'center', textDecoration: 'none', cursor: 'pointer',
      padding: 4, boxSizing: 'border-box', lineHeight: 1.15,
    };
    return href
      ? <a key={label} href={href} style={style}>{label}</a>
      : <button key={label} type="button" onClick={onClick} style={style}>{label}</button>;
  };
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 7, background: '#000' }}>
      <canvas ref={ref}
        onPointerDown={(e) => { dragRef.current = { x: e.clientX, look: lookRef.current }; }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          lookRef.current = Math.max(-160, Math.min(160,
            dragRef.current.look + (dragRef.current.x - e.clientX) * 0.6));
          drawStreet();
        }}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }} />
      <header style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 20px 8px', textAlign: 'center', pointerEvents: 'none' }}>
        <h2 style={{ margin: 0, fontSize: 20, letterSpacing: 2, fontWeight: 900, color: OMEGA_GOLD }}>{place.name}</h2>
        <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#e2e8f0' }}>
          Street level · {placeLabel(place.lat, place.lon)} · modelled street at the true place — drag to look
        </p>
      </header>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)', display: 'flex', justifyContent: 'center', gap: 14 }}>
        {orbBtn('WORLD', onBack)}
        {orbBtn('SAVE', onSave)}
        {place.route ? orbBtn('ENTER', null, place.route) : null}
      </div>
    </div>
  );
}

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
  const flagsRef = useRef({});
  // Omega blend round (Merlin Dec 27): street level, bookmarks
  // holographic overlay, persistent minimized prefs.
  const [streetArmed, setStreetArmed] = useState(false);
  const [street, setStreet] = useState(null);
  const [placeNote, setPlaceNote] = useState(null);
  const [bmOpen, setBmOpen] = useState(false);
  const [bmTab, setBmTab] = useState('saved');
  const [bmItems, setBmItems] = useState(null); // null = not loaded
  const [bmIdx, setBmIdx] = useState(0);
  const [bmNote, setBmNote] = useState(null);
  const [overlayMinimized, setOverlayMinimized] = useState(false);
  // Board legibility (Merlin Dec 28): the bottom info panel
  // minimizes away to one INFO orb and never covers the board;
  // vp drives masterWorldLayout so controls cannot overlap or
  // clip at phone portrait.
  const [panelMinimized, setPanelMinimized] = useState(false);
  const [vp, setVp] = useState({ w: 390, h: 844 });
  const prefsRef = useRef({ minimized: false, tab: 'saved', travelMode: null, panelMinimized: false });
  const prefsTouchedRef = useRef(false); // a tap before prefs land wins over the load
  const bmSwipeRef = useRef(null);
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

    // Omega blend (Merlin Dec 27): black edge to edge, one gold
    // Omega sized off the longer device edge bleeding off every
    // side, behind the flags and behind every control. It fades
    // as you go deep; the flags fade deep too, revealing the
    // world under them.
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = omegaAlphaForSpan(v.spanLon);
    ctx.fillStyle = OMEGA_GOLD;
    ctx.font = `900 ${omegaFontPx(w, h)}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('\u03a9', w / 2, h / 2);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';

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
      ctx.globalAlpha = flagAlphaForSpan(v.spanLon);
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
      // Transparent blue star wrap (Merlin Dec 28): translucent
      // blue wash + star field clipped inside the shape, over
      // the flag image so the one actual flag stays visible
      // beneath it; border wrap and labels draw after, on top.
      // Small shapes get the wash only (no star clutter).
      ctx.fillStyle = BLUE_STAR_WRAP.wash;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = BLUE_STAR_WRAP.star;
      for (const [sx, sy] of starWrapCentres({ x0, y0, x1, y1 })) {
        ctx.beginPath();
        starPoints(sx, sy, BLUE_STAR_WRAP.starRadius)
          .forEach(([px, py], i) => {
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
        ctx.closePath(); ctx.fill();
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

    // Labels, decluttered (Merlin Dec 28): every name used to
    // draw unconditionally, so provinces/regions sat on top of
    // each other unreadable. Candidates carry a priority
    // (bigger place wins, selected always wins); a name draws
    // only if its whole box is on screen, clear of the
    // header/search and the bottom panel, and touching no kept
    // label. Zoom spreads centres apart and hidden names
    // return. Font scales gently with zoom, readable floor.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const layout = masterWorldLayout(w, h, { panelMinimized });
    const drawLabels = (candidates, fontPx, fill) => {
      ctx.font = `700 ${fontPx}px system-ui, sans-serif`;
      const sized = candidates.map((c) => ({
        ...c, width: ctx.measureText(c.text).width + 6,
        height: fontPx + 5,
      }));
      for (const c of declutterLabels(sized, {
        width: w, height: h, obstacles: layout.labelObstacles,
      })) {
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(c.text, c.x, c.y);
        ctx.fillStyle = c.fill || fill;
        ctx.fillText(c.text, c.x, c.y);
      }
    };
    const areaOf = (b) => Math.max(0, (b.lonMax - b.lonMin))
      * Math.max(0, (b.latMax - b.latMin));
    if (mode === 'world') {
      const fontPx = labelFontPx(v.spanLon, 12);
      const candidates = [];
      for (const c of CONTINENTS) {
        const lats = c.outline.map((o) => o[0]);
        const lons = c.outline.map((o) => o[1]);
        candidates.push({
          id: c.id, text: c.name.toUpperCase(), priority: 1e6,
          x: X((Math.min(...lons) + Math.max(...lons)) / 2),
          y: Y((Math.min(...lats) + Math.max(...lats)) / 2),
          fill: '#e2e8f0',
        });
      }
      for (const c of layerCountries) {
        const wpx = (c.bounds.lonMax - c.bounds.lonMin) * pxPerLon;
        if (wpx < 34) continue;
        candidates.push({
          id: c.iso2 || c.name, text: c.name,
          priority: areaOf(c.bounds), x: X(c.lon), y: Y(c.lat),
        });
      }
      drawLabels(candidates, fontPx, '#172554');
    } else if (mode === 'country' && activeCountry) {
      const fontPx = labelFontPx(v.spanLon, 11);
      const candidates = [];
      if (v.spanLon <= 200) {
        for (const st of activeCountry.stations || []) {
          candidates.push({
            id: st.slug, text: st.name, priority: 1e5,
            x: X(st.lon), y: Y(st.lat) - 10,
            clamp: !!(selected && selected.station
              && selected.slug === st.slug),
          });
        }
      }
      for (const a of activeCountry.admin1) {
        const wpx = (a.bounds.lonMax - a.bounds.lonMin) * pxPerLon;
        if (wpx < 14) continue;
        ctx.font = `700 ${fontPx}px system-ui, sans-serif`;
        const text = ctx.measureText(a.name).width <= Math.max(wpx, 34)
          ? a.name : (a.code || '');
        if (!text) continue;
        const isSel = !!(selected && selected.slug === a.slug
          && selected.countryName === activeCountry.name);
        candidates.push({
          id: a.slug, text, x: X(a.lon), y: Y(a.lat),
          priority: isSel ? 1e9 : areaOf(a.bounds), clamp: isSel,
        });
      }
      drawLabels(candidates, fontPx, '#172554');
    } else if (mode === 'usa') {
      const fontPx = labelFontPx(v.spanLon, 11);
      drawLabels(USA_STATES.map((st) => {
        let latMin = 90, latMax = -90, lonMin = 180, lonMax = -180;
        for (const o of st.outlines) for (const [la, lo] of o) {
          if (la < latMin) latMin = la;
          if (la > latMax) latMax = la;
          if (lo < lonMin) lonMin = lo;
          if (lo > lonMax) lonMax = lo;
        }
        const isSel = !!(selected && selected.slug === st.slug);
        return {
          id: st.slug, text: st.code, x: X(st.lon), y: Y(st.lat),
          priority: isSel ? 1e9 : (lonMax - lonMin) * (latMax - latMin),
          clamp: isSel,
        };
      }), fontPx, '#172554');
    } else {
      const fontPx = labelFontPx(v.spanLon, 11);
      drawLabels(CANADA_PROVINCES.map((prov) => {
        const lats = prov.outline.map((o) => o[0]);
        const lons = prov.outline.map((o) => o[1]);
        const short = prov.name.replace('British Columbia', 'B.C.')
          .replace('Prince Edward Island', 'P.E.I.')
          .replace('Newfoundland and Labrador', 'Nfld. & Lab.')
          .replace('Northwest Territories', 'N.W.T.')
          .replace('Saskatchewan', 'Sask.').replace('Manitoba', 'Man.');
        const isSel = !!(selected && selected.slug === prov.slug);
        return {
          id: prov.slug, text: short,
          x: X((Math.min(...lons) + Math.max(...lons)) / 2),
          y: Y((Math.min(...lats) + Math.max(...lats)) / 2),
          priority: isSel ? 1e9 : areaOf(prov.bounds), clamp: isSel,
        };
      }), fontPx, '#8f0416');
    }
    ctx.textBaseline = 'alphabetic';
  }, [mode, selected, americas, europe, africa, asia, oceania, antarctica, activeCountry, panelMinimized]);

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
  // Persistent overlay (Merlin Dec 27): prefs load first, per
  // user in Supabase (device until that SQL runs). Minimized
  // stays minimized — the overlay does not load open again,
  // and the bookmark list is not fetched until the orb opens it.
  useEffect(() => {
    let live = true;
    loadOverlayPrefs().then(({ prefs, note }) => {
      if (!live) return;
      if (prefsTouchedRef.current) return; // user already chose
      prefsRef.current = prefs;
      setOverlayMinimized(prefs.minimized);
      setPanelMinimized(!!prefs.panelMinimized);
      setBmTab(prefs.tab);
      if (prefs.travelMode) setTravelMode(prefs.travelMode);
      if (note) setBmNote(note);
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  const persistPrefs = (patch) => {
    prefsRef.current = { ...prefsRef.current, ...patch };
    saveOverlayPrefs(prefsRef.current).then((r) => {
      if (r && r.note) setBmNote(r.note);
    }).catch(() => {});
  };
  const ensureBookmarks = () => {
    if (bmItems !== null) return;
    loadBookmarks().then(({ items, note }) => {
      setBmItems(items);
      if (note) setBmNote(note);
    }).catch(() => setBmItems([]));
  };
  const recordTravelled = (b) => {
    addBookmark({ ...b, kind: 'travelled' }).then(({ item }) => {
      setBmItems((prev) => (prev === null ? prev
        : [item, ...prev.filter((x) => !(x.kind === 'travelled'
          && x.name === item.name))].slice(0, 120)));
    }).catch(() => {});
  };
  const currentPlace = () => {
    if (street) return { ...street, viewMode: 'street', spanLon: 12 };
    const v = viewRef.current;
    if (selected) return {
      name: selected.name,
      lat: selected.lat ?? (selected.bounds
        ? (selected.bounds.latMin + selected.bounds.latMax) / 2 : v.lat),
      lon: selected.lon ?? (selected.bounds
        ? (selected.bounds.lonMin + selected.bounds.lonMax) / 2 : v.lon),
      spanLon: v.spanLon,
      viewMode: mode, route: selected.route || null,
      flag: selected.flag || selected.countryFlag || null,
    };
    if (activeCountry) return {
      name: activeCountry.name, lat: activeCountry.lat,
      lon: activeCountry.lon, spanLon: v.spanLon, viewMode: 'country',
      flag: activeCountry.flag || null,
    };
    return {
      name: mode === 'canada' ? 'Canada' : mode === 'usa'
        ? 'United States' : `Master World ${placeLabel(v.lat, v.lon)}`,
      lat: v.lat, lon: v.lon, spanLon: v.spanLon, viewMode: mode,
      flag: mode === 'canada' ? CANADA.flag : mode === 'usa' ? USA.flag : null,
    };
  };
  const saveCurrent = () => {
    const b = { ...currentPlace(), kind: 'saved', travelMode };
    addBookmark(b).then(({ item, note }) => {
      setBmItems((prev) => (prev === null ? [item]
        : [item, ...prev].slice(0, 120)));
      setPlaceNote(`Saved ${item.name} to your bookmarks.`);
      if (note) setBmNote(note);
    }).catch(() => setPlaceNote('That save did not land — try again.'));
  };
  const openBookmarks = () => {
    prefsTouchedRef.current = true;
    setBmOpen(true);
    setOverlayMinimized(false);
    persistPrefs({ minimized: false });
    ensureBookmarks();
  };
  const minimizeBookmarks = () => {
    prefsTouchedRef.current = true;
    setBmOpen(false);
    setOverlayMinimized(true);
    persistPrefs({ minimized: true, tab: bmTab });
  };
  const togglePanel = (minimized) => {
    prefsTouchedRef.current = true;
    setPanelMinimized(minimized);
    persistPrefs({ panelMinimized: minimized });
  };
  const travelToBookmark = (b) => {
    setTravelMode(b.travelMode || 'navigation');
    persistPrefs({ travelMode: b.travelMode || 'navigation' });
    if (b.viewMode === 'street') {
      setStreet({ name: b.name, lat: b.lat, lon: b.lon,
        flag: b.flag, route: b.route });
    } else {
      setStreet(null);
      viewRef.current = { lat: b.lat, lon: b.lon,
        spanLon: b.spanLon || 60 };
      setSpanLon(viewRef.current.spanLon);
      setMode(['canada', 'usa', 'world'].includes(b.viewMode)
        ? b.viewMode : 'world');
      setSelected(null); setContinent(null);
      requestAnimationFrame(draw);
    }
    setPlaceNote(`Travelled to ${b.name} (${placeLabel(b.lat, b.lon)}).`);
    recordTravelled(b);
    minimizeBookmarks();
  };
  useEffect(() => {
    const onResize = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      draw();
    };
    onResize();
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
    // Street level orb armed: this map click drops you to
    // street level at the true place clicked, either mode.
    if (streetArmed) {
      setStreetArmed(false);
      const c = countryAt(layerCountries, lat, lon);
      const p = provinceAt(lat, lon) || stateAt(lat, lon);
      const a = c ? admin1At(c, lat, lon) : null;
      const place = {
        name: a ? `${a.name}, ${c.name}` : p ? p.name
          : c ? c.name : `Street ${placeLabel(lat, lon)}`,
        lat, lon, flag: (a && a.flag) || (p && p.flag)
          || (c && c.flag) || null,
        route: (p && p.route) || (a && a.route) || null,
      };
      setStreet(place);
      recordTravelled({ ...place, viewMode: 'street', spanLon: 12,
        travelMode });
      return;
    }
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
          countryName: activeCountry.name, accent: activeCountry.accent });
        setContinent(null);
        return;
      }
      const a = admin1At(activeCountry, lat, lon);
      if (a) { selectAdmin(activeCountry, a); setContinent(null); }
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
    persistPrefs({ travelMode: next });
    if (next === 'free-roam') { setSelected(null); setContinent(null); }
  };

  // Genuine search (Merlin Dec 26 18:40): only real places on
  // the master world; selecting centres + highlights the place
  // and, for a province, offers ENTER into its existing world.
  const results = searchMasterWorld(query, layerCountries);
  const pickResult = (r) => {
    setQuery('');
    recordTravelled({ name: r.name, lat: r.lat, lon: r.lon,
      spanLon: r.spanLon, viewMode: 'world', travelMode: 'navigation',
      flag: r.flag || null });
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
  const orb = (label, active, onClick, size = 64) => {
    // Longest word fits inside the circle at any orb size —
    // NAVIGATION/AMERICAS never clip at the edge.
    const longest = Math.max(...label.split(' ').map((w) => w.length));
    const fontSize = Math.max(6, Math.min(10,
      Math.floor((size - 10) / (longest * 0.66))));
    return (
    <button type="button" onClick={onClick} aria-pressed={active}
      style={{
        width: size, height: size, borderRadius: '50%',
        border: `2px solid ${active ? CANADA_WRAP.red : '#e2e8f0'}`,
        background: active ? CANADA_WRAP.red : '#0b2239',
        color: '#ffffff', fontSize, fontWeight: 800, letterSpacing: 0.2,
        cursor: 'pointer', flex: '0 0 auto', padding: 4, lineHeight: 1.15,
        boxSizing: 'border-box', overflowWrap: 'break-word',
      }}>{label}</button>
    );
  };
  // One layout geometry for every control (lib legibility):
  // header, search, orb columns, RISK and the bottom panel
  // cannot overlap or clip at phone portrait. While search
  // results are open the orb columns hide, so results never
  // cover a control.
  const layout = masterWorldLayout(vp.w, vp.h, { panelMinimized });
  const searching = !!query.trim();
  const columnStyle = {
    opacity: searching ? 0 : 1,
    pointerEvents: searching ? 'none' : 'auto',
    transition: 'opacity 0.25s ease', zIndex: 4,
  };

  return (
    <main style={{ position: 'fixed', inset: 0, background: '#000000', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif', overflow: 'hidden' }}>
      <canvas ref={canvasRef}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onWheel={onWheel}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', cursor: 'grab' }} />
      <style>{`@keyframes mwNeon{from{filter:hue-rotate(0deg)}to{filter:hue-rotate(360deg)}}`}</style>
      <header style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: `calc(env(safe-area-inset-top, 0px) + ${layout.headerTop}px) 16px 0`, textAlign: 'center', pointerEvents: 'none' }}>
        <h1 style={{ margin: 0, fontSize: 20, letterSpacing: 4, fontWeight: 900, color: OMEGA_GOLD }}>MASTER WORLD</h1>
        <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#bae6fd' }}>
          Every continent · one actual flag per country
        </p>
      </header>
      {/* Genuine search bar: centred under the header, clear of
          the corner orbs above and the side orb columns/panel
          below; results drop under it, honest no-match. */}
      <div style={{
        position: 'absolute', top: `calc(env(safe-area-inset-top, 0px) + ${layout.searchTop}px)`,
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
      <div style={{ position: 'absolute', left: 12, bottom: `calc(env(safe-area-inset-bottom, 0px) + ${layout.columnBottom}px)`, display: 'grid', gridTemplateColumns: `repeat(${layout.continentCols}, ${layout.continentOrb}px)`, gap: layout.continentGap, ...columnStyle }}>
        {orb('WORLD', mode === 'world', () => goView('world'), layout.continentOrb)}
        {orb('AMERICAS', !!(activeCountry && !['Europe', 'Africa', 'Asia', 'Oceania', 'Antarctica'].includes(activeCountry.continent)), () => goView('americas'), layout.continentOrb)}
        {orb('EUROPE', !!(activeCountry && activeCountry.continent === 'Europe'), () => goView('europe'), layout.continentOrb)}
        {orb('AFRICA', !!(activeCountry && activeCountry.continent === 'Africa'), () => goView('africa'), layout.continentOrb)}
        {orb('ASIA', !!(activeCountry && activeCountry.continent === 'Asia'), () => goView('asia'), layout.continentOrb)}
        {orb('OCEANIA', !!(activeCountry && activeCountry.continent === 'Oceania'), () => goView('oceania'), layout.continentOrb)}
        {orb('CANADA', mode === 'canada', () => goView('canada'), layout.continentOrb)}
        {orb('USA', mode === 'usa', () => goView('usa'), layout.continentOrb)}
      </div>
      {/* Free Roam / Navigation plain circle orb toggle — right
          column, clear of the left view orbs, header and panel. */}
      <div style={{ position: 'absolute', right: 12, bottom: `calc(env(safe-area-inset-bottom, 0px) + ${layout.columnBottom}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: layout.rightGap, ...columnStyle }}>
        {orb(streetArmed ? 'TAP MAP' : 'STREET', streetArmed,
          () => setStreetArmed((a) => !a), layout.rightOrb)}
        <button type="button" onClick={openBookmarks}
          aria-label={overlayMinimized
            ? 'Open bookmarks (overlay minimized, remembered for you)'
            : 'Open bookmarks'}
          style={{
            width: layout.rightOrb, height: layout.rightOrb, borderRadius: '50%', flex: '0 0 auto',
            border: `2px solid ${OMEGA_GOLD}`, boxSizing: 'border-box',
            background: 'rgba(0,20,30,0.45)', color: '#7df9ff',
            fontSize: 26, fontWeight: 900, cursor: 'pointer',
            backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)',
            textShadow: '0 0 10px #22d3ee, 0 0 22px rgba(212,175,55,0.8)',
            boxShadow: '0 0 14px rgba(34,211,238,0.55), inset 0 0 14px rgba(212,175,55,0.35)',
            animation: 'mwNeon 60s linear infinite', padding: 0,
          }}>{'\u03a9'}</button>
        {orb('SAVE', false, saveCurrent, layout.rightOrb)}
        {MASTER_WORLD_MODES.map((m) => (
          <span key={m.id} style={{ display: 'contents' }}>
            {orb(m.label, travelMode === m.id, () => goTravelMode(m.id), layout.modeOrb)}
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
        const tooDeep = spanLon < 34 || searching;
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
              top: `calc(env(safe-area-inset-top, 0px) + ${layout.risk.y0}px)`,
              width: layout.riskOrb, height: layout.riskOrb, borderRadius: '50%',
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
      {/* Bottom info panel (Merlin Dec 28): height capped by
          the layout, text scrolls inside it, orb columns sit
          above its tallest top — it can never grow under the
          orbs or cover their text. MINIMIZE folds it away to
          one INFO orb (ENTER stays if a place is picked) so
          the board is clear; the choice is remembered. */}
      {panelMinimized ? (
        <div style={{
          position: 'absolute', left: 12,
          bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
          display: 'flex', alignItems: 'center', gap: 10, zIndex: 4,
        }}>
          {orb('INFO', false, () => togglePanel(false), 48)}
          {selected && selected.route ? (
            <a href={selected.route} aria-label={`Enter ${selected.name}`}
              onClick={() => recordTravelled({ ...currentPlace(), travelMode })}
              style={{
                width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
                border: `2px solid ${CANADA_WRAP.red}`, color: '#fff',
                textDecoration: 'none', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                background: CANADA_WRAP.red, boxSizing: 'border-box',
              }}>ENTER</a>
          ) : null}
        </div>
      ) : (
      <section style={{
        position: 'absolute', left: 12, right: 12,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
        minHeight: 64, maxHeight: layout.panelMaxH, boxSizing: 'border-box',
        borderRadius: 18, border: '1px solid rgba(125,211,252,0.35)',
        background: 'rgba(4,16,31,0.88)', padding: '10px 14px',
        display: 'flex', alignItems: 'center', gap: 12, zIndex: 4,
      }}>
        {selected ? (
          <>
            <div style={{ flex: 1, minWidth: 0, maxHeight: layout.panelMaxH - 20, overflowY: 'auto' }}>
              <strong style={{ color: selected.accent || CANADA_WRAP.red }}>{selected.name}</strong>
              <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                {selected.route
                  ? <>Wearing its actual flag at its true place · spawn {selected.spawn} · {selected.registerCount.toLocaleString()} R.E.M. places</>
                  : selected.station
                    ? <>Research station/base in {selected.countryName} at its true place (GeoNames register{selected.registerPopulation ? ` · register population ${selected.registerPopulation}` : ''}) · Antarctica is not a country — no regions, claims frozen under the Antarctic Treaty</>
                    : selected.countryName
                    ? <>{selected.type} of {selected.countryName} · {selected.flag
                        ? 'wearing its actual flag at its true place'
                        : 'no verified flag for this region yet — country tint + label, no flag faked'}{selected.registerCount != null
                        ? ` · ${selected.registerCount.toLocaleString()} registered places` : ''}</>
                    : <>Wearing its actual flag at its true place · {selected.registerCount.toLocaleString()} registered places in the world register · state world layering in</>}
              </div>
            </div>
            {selected.route ? <a href={selected.route} aria-label={`Enter ${selected.name}`}
              onClick={() => recordTravelled({ ...currentPlace(), travelMode })}
              style={{
                width: 56, height: 56, borderRadius: '50%', flex: '0 0 auto',
                boxSizing: 'border-box',
                border: `2px solid ${CANADA_WRAP.red}`, color: '#fff', textDecoration: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                background: CANADA_WRAP.red,
              }}>ENTER</a> : null}
          </>
        ) : placeNote ? (
          <div style={{ flex: 1, minWidth: 0, maxHeight: layout.panelMaxH - 20, overflowY: 'auto', fontSize: 13, color: '#e2e8f0' }}>
            {placeNote}
            <div style={{ fontSize: 10.5, color: '#7d93a8', marginTop: 3 }}>
              STREET orb, then tap the map for street level · {'\u03a9'} orb opens your Saved / Travelled bookmarks.
            </div>
          </div>
        ) : continent ? (
          <div style={{ flex: 1, minWidth: 0, maxHeight: layout.panelMaxH - 20, overflowY: 'auto', fontSize: 13 }}>
            <strong style={{ color: continent.accent }}>{continent.name}</strong>
            <div style={{ color: '#cbd5e1' }}>{continent.note}. Every continent is built country by country.</div>
          </div>
        ) : (
          <div style={{ flex: 1, minWidth: 0, maxHeight: layout.panelMaxH - 20, overflowY: 'auto', fontSize: 13, color: '#cbd5e1' }}>
            {mode === 'world'
              ? (layerError
                ? 'A country layer could not load — Canada and the United States are here; check your connection and reload for every continent.'
                : 'One actual flag per country on every continent. Tap a country to open the region flags inside it. Antarctica is not a country — tap it for research stations under the Antarctic Treaty.')
              : mode === 'country' && activeCountry
                ? (activeCountry.stations && activeCountry.stations.length
                  ? `${activeCountry.name}: not a country — no regions and no official flag; wearing the True South proposed flag, labelled proposed/unofficial. ${activeCountry.stations.length} research stations/bases from the register at their true places.${activeCountry.note ? ` ${activeCountry.note}.` : ''} ${travelMode === 'free-roam' ? 'Free Roam: drag to roam, pinch or scroll to zoom; switch to NAVIGATION to pick a station.' : 'Navigation: framing locked. Tap a station dot to read it.'}`
                  : `${activeCountry.name}: every region in its true place inside one unified border — verified region flags where they exist, country tint + label where no verified flag exists yet.${activeCountry.note ? ` ${activeCountry.note}.` : ''} ${travelMode === 'free-roam' ? 'Free Roam: drag to roam, pinch or scroll to zoom; switch to NAVIGATION to pick a region.' : 'Navigation: framing locked. Tap a region to see its registered places.'}`)
                : travelMode === 'free-roam'
                  ? 'Free Roam: drag to roam, pinch or scroll to zoom. Every province/state wears its actual flag where it geographically goes, inside one unified border. Switch to NAVIGATION to pick one, or search above.'
                  : mode === 'usa'
                    ? 'Navigation: framing locked. Every state wears its actual flag at its true place. Tap one — Washington, Oregon and California are built true-size worlds with ENTER; the rest show registered places while layering continues.'
                    : 'Navigation: framing locked. Every province wears its actual flag at its true place — shared borders meet exactly. Tap one, then ENTER its true-size world.'}
            <div style={{ fontSize: 10.5, color: '#7d93a8', marginTop: 3 }}>
              Transparent blue star wrap over each flag, flag visible beneath. Flag graphics: Wikimedia Commons, licence checked per file (credits in public/flags/README.md). Outlines simplified from Natural Earth.
            </div>
          </div>
        )}
        {orb('MINIMIZE', false, () => togglePanel(true), 44)}
      </section>
      )}
      {street ? (
        <StreetLevel place={street} onBack={() => setStreet(null)}
          onSave={saveCurrent} />
      ) : null}
      {bmOpen ? (() => {
        const list = (bmItems || []).filter((b) => b.kind === bmTab);
        const idx = list.length ? Math.min(bmIdx, list.length - 1) : 0;
        const cur = list[idx] || null;
        const switchTab = (tab) => {
          setBmTab(tab); setBmIdx(0);
          persistPrefs({ tab });
        };
        const tabOrb = (tab, label) => (
          <button key={tab} type="button" onClick={() => switchTab(tab)}
            aria-pressed={bmTab === tab}
            style={{
              width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
              border: `2px solid ${bmTab === tab ? OMEGA_GOLD : 'rgba(125,249,255,0.6)'}`,
              background: bmTab === tab ? 'rgba(212,175,55,0.25)' : 'rgba(0,20,30,0.45)',
              color: '#ffffff', fontSize: 9.5, fontWeight: 800,
              letterSpacing: 0.4, cursor: 'pointer', padding: 4,
              lineHeight: 1.15, boxSizing: 'border-box',
            }}>{label}</button>
        );
        return (
          <div role="dialog" aria-label="Master World bookmarks"
            style={{
              position: 'absolute', inset: 0, zIndex: 8,
              background: 'rgba(0,0,0,0.55)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: 12, boxSizing: 'border-box',
            }}>
            <div style={{
              position: 'relative', width: 'min(92vw, 430px)',
              maxHeight: '88dvh', overflowY: 'auto', borderRadius: 24,
              border: `2px solid ${OMEGA_GOLD}`,
              background: 'rgba(0,16,26,0.72)',
              backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
              boxShadow: '0 0 34px rgba(34,211,238,0.45), inset 0 0 44px rgba(212,175,55,0.16)',
              color: '#e2e8f0', padding: '16px 14px 18px',
              boxSizing: 'border-box', textAlign: 'center',
            }}>
              <div aria-hidden="true" style={{
                position: 'absolute', inset: 0, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 'clamp(170px, 68vw, 300px)', fontWeight: 900, color: OMEGA_GOLD,
                opacity: 0.1, pointerEvents: 'none', overflow: 'hidden',
                fontFamily: "Georgia, 'Times New Roman', serif",
              }}>{'\u03a9'}</div>
              <div style={{ position: 'relative' }}>
                <h2 style={{ margin: 0, fontSize: 17, letterSpacing: 3, color: OMEGA_GOLD }}>BOOKMARKS</h2>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 12 }}>
                  {tabOrb('saved', 'SAVED')}
                  {tabOrb('travelled', 'TRAVELLED')}
                  {orb('BACK', false, minimizeBookmarks, 64)}
                </div>
                <p style={{ fontSize: 11.5, color: '#a5f3fc', margin: '10px 4px 0' }}>
                  Works in Navigation and Free Roam. Minimizing is
                  remembered for you — it will not load open again.
                </p>
                {bmItems === null ? (
                  <p style={{ fontSize: 13, marginTop: 22 }}>Loading your bookmarks…</p>
                ) : !cur ? (
                  <p style={{ fontSize: 13, marginTop: 22, lineHeight: 1.5 }}>
                    {bmTab === 'saved'
                      ? 'Nothing saved yet — tap SAVE on the map or at street level and the place lands here.'
                      : 'Nowhere travelled yet — search, street level and ENTER record where you have been.'}
                  </p>
                ) : (
                  <>
                    <div
                      onPointerDown={(e) => { bmSwipeRef.current = e.clientX; }}
                      onPointerUp={(e) => {
                        if (bmSwipeRef.current == null) return;
                        const dx = e.clientX - bmSwipeRef.current;
                        bmSwipeRef.current = null;
                        if (Math.abs(dx) > 36) {
                          setBmIdx(carouselStep(idx, list.length, dx < 0 ? 1 : -1));
                        }
                      }}
                      style={{ marginTop: 14, touchAction: 'pan-y' }}>
                      <div style={{
                        width: 132, height: 132, margin: '0 auto',
                        borderRadius: '50%', overflow: 'hidden',
                        border: '3px solid #22d3ee',
                        boxShadow: '0 0 26px rgba(34,211,238,0.75), inset 0 0 24px rgba(212,175,55,0.4)',
                        background: 'rgba(0,20,30,0.6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        animation: 'mwNeon 60s linear infinite',
                      }}>
                        {cur.flag ? (
                          <img src={cur.flag} alt="" draggable={false}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span aria-hidden="true" style={{
                            fontSize: 76, fontWeight: 900, color: '#7df9ff',
                            textShadow: '0 0 18px #22d3ee',
                            fontFamily: "Georgia, 'Times New Roman', serif",
                          }}>{'\u03a9'}</span>
                        )}
                      </div>
                      <div style={{
                        margin: '10px auto 0', maxWidth: BOOKMARK_NAME_MAX_PX,
                        fontSize: bookmarkNameFontPx(cur.name),
                        fontWeight: 800, lineHeight: 1.15, color: '#7df9ff',
                        textShadow: '0 0 12px rgba(34,211,238,0.9)',
                        animation: 'mwNeon 60s linear infinite',
                        overflowWrap: 'break-word',
                      }}>{cur.name}</div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 5 }}>
                        {placeLabel(cur.lat, cur.lon)} · {cur.viewMode === 'street' ? 'street level' : cur.viewMode}
                        {' · '}{cur.travelMode === 'free-roam' ? 'Free Roam' : 'Navigation'}
                        {' · '}{idx + 1} of {list.length}
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
                      {orb('PREV', false, () => setBmIdx(carouselStep(idx, list.length, -1)), 52)}
                      {orb('TRAVEL', true, () => travelToBookmark(cur), 64)}
                      {cur.route ? (
                        <a href={cur.route} aria-label={`Enter ${cur.name}`}
                          onClick={() => recordTravelled(cur)}
                          style={{
                            width: 64, height: 64, borderRadius: '50%', flex: '0 0 auto',
                            border: `2px solid ${OMEGA_GOLD}`, background: '#000',
                            color: '#fff', textDecoration: 'none',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 10, fontWeight: 800, letterSpacing: 0.6,
                            boxSizing: 'border-box',
                          }}>ENTER</a>
                      ) : null}
                      {orb('NEXT', false, () => setBmIdx(carouselStep(idx, list.length, 1)), 52)}
                    </div>
                    {bmTab === 'saved' ? (
                      <button type="button"
                        onClick={() => {
                          removeBookmark(cur).catch(() => {});
                          setBmItems((prev) => (prev || []).filter((x) => x.id !== cur.id));
                          setBmIdx(0);
                        }}
                        style={{
                          marginTop: 12, background: 'none', border: 'none',
                          color: '#fda4af', fontSize: 12.5, fontWeight: 700,
                          cursor: 'pointer', textDecoration: 'underline',
                        }}>Remove this bookmark</button>
                    ) : null}
                  </>
                )}
                {bmNote ? (
                  <p style={{ fontSize: 11, color: '#fde68a', margin: '14px 4px 0', lineHeight: 1.45 }}>{bmNote}</p>
                ) : null}
                <div style={{ marginTop: 14 }}>
                  {orb('MINIMIZE', false, minimizeBookmarks, 64)}
                </div>
              </div>
            </div>
          </div>
        );
      })() : null}
    </main>
  );
}
