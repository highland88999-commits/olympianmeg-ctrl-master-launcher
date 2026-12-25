'use client';
/* ElevatorCarousel — the new elevator system inside a
   Holoframe frame (Merlin Dec 25 2026). FLOOR DIRECTORY:
   one god planet centred in a vertical carousel, god name
   below, the 9 sun graphics dissolving behind with the god
   accent tint. Tap the centred planet to open its portals;
   tap a portal and this frame opens that program. The tools
   section underneath picks what the frame opens instead.
   Every program in the new system is reachable: 24 planets,
   all their portals, plus search across the whole system. */
import { useRef, useState } from 'react';
import { ELEVATOR_GODS, portalsForGod, searchElevator } from '@/lib/holoframe/elevator.js';
import { wrapPlate, wrapText, wrapOrb } from '@/lib/holoframe/wraps.js';

const CSS = `
.hfe-root{position:absolute;inset:0;overflow-y:auto;color:#e0f7ff;font-family:ui-sans-serif,system-ui,sans-serif;background:#030712}
.hfe-sun{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.5;transition:opacity .9s ease;pointer-events:none}
.hfe-tint{position:absolute;inset:0;pointer-events:none;transition:background .9s ease}
.hfe-inner{position:relative;padding:14px 14px 22px;display:flex;flex-direction:column;align-items:center;gap:10px}
.hfe-title{font-weight:900;letter-spacing:.22em;font-size:1rem;text-align:center}
.hfe-sub{font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:#d8f4ff;text-align:center}
.hfe-search{width:min(420px,92%);padding:10px 14px;border-radius:999px;border:2px solid rgba(255,255,255,.45);background:rgba(3,10,20,.82);color:#fff;font-size:16px;outline:none}
.hfe-planet{border-radius:50%;border:3px solid rgba(255,255,255,.55);background-size:cover;background-position:center;cursor:pointer;padding:0;flex:none}
.hfe-centre{width:min(240px,62vw);aspect-ratio:1}
.hfe-neighbour{width:64px;height:64px;opacity:.55}
.hfe-godname{font-weight:900;letter-spacing:.2em;font-size:1.25rem;text-transform:uppercase;text-align:center}
.hfe-domain{font-size:.78rem;color:#e8f8ff;text-align:center;max-width:420px}
.hfe-row{display:flex;gap:14px;align-items:flex-end;justify-content:center;flex-wrap:wrap}
.hfe-orbwrap{display:inline-flex;flex-direction:column;align-items:center;gap:3px}
.hfe-orb{width:50px;height:50px;border-radius:50%;border:2px solid rgba(255,255,255,.65);background:rgba(4,18,30,.88);color:#e0f7ff;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.hfe-orb:active{filter:brightness(1.65);color:#eaffff}
.hfe-orblabel{font-size:.62rem;letter-spacing:.06em;text-transform:uppercase;text-align:center;max-width:76px}
.hfe-portals{width:100%;display:flex;flex-direction:column;gap:8px}
.hfe-portal{display:flex;align-items:center;gap:12px;text-align:left;width:100%;padding:10px 14px;border-radius:14px;border:2px solid rgba(255,255,255,.35);background:rgba(3,12,24,.86);color:#e0f7ff;cursor:pointer}
.hfe-portal:active{border-color:#22d3ee}
.hfe-pname{font-weight:800;letter-spacing:.04em}
.hfe-pdesc{font-size:.78rem;color:#cdeffb}
.hfe-pfloor{margin-left:auto;font-size:.7rem;letter-spacing:.08em;white-space:nowrap;color:#ffe9b8}
.hfe-tools{width:100%;border:1px solid rgba(255,255,255,.3);border-radius:16px;padding:12px 10px 16px}
.hfe-tools h3{margin:0 0 10px;letter-spacing:.16em;text-transform:uppercase;font-size:.82rem;text-align:center}
`;

function Orb({ label, glyph, onClick }) {
  return (<span className="hfe-orbwrap">
    <button type="button" className="hfe-orb" style={wrapOrb()} onClick={onClick} aria-label={label}>{glyph}</button>
    <span className="hfe-orblabel">{label}</span></span>);
}

export default function ElevatorCarousel({ tools, onPickRoute, onPickTool, ownerPortal }) {
  const [index, setIndex] = useState(0);
  const [openGod, setOpenGod] = useState(null);
  const [query, setQuery] = useState('');
  const touchY = useRef(null);
  const god = ELEVATOR_GODS[index];
  const prev = ELEVATOR_GODS[(index - 1 + ELEVATOR_GODS.length) % ELEVATOR_GODS.length];
  const next = ELEVATOR_GODS[(index + 1) % ELEVATOR_GODS.length];
  const move = (dir) => {
    setIndex((i) => (i + dir + ELEVATOR_GODS.length) % ELEVATOR_GODS.length);
    setOpenGod(null);
  };
  const results = searchElevator(query, { owner: !!ownerPortal });
  const portals = openGod ? portalsForGod(openGod, { owner: !!ownerPortal }) : [];
  const portalRow = (p, godName) => (
    <button key={p.route + p.name} type="button" className="hfe-portal" style={wrapPlate('picker-plate', 0.74)}
      onClick={() => onPickRoute(p.route, p.name)}>
      <span>
        <span className="hfe-pname">{p.name}</span>
        <span className="hfe-pdesc"> — {p.description}</span>
      </span>
      <span className="hfe-pfloor">{p.ownerOnly ? 'MERLIN ONLY' : `Floor ${p.floor} · ${godName}`}</span>
    </button>
  );
  return (
    <div className="hfe-root" style={wrapPlate('star-plate', 0.35)}>
      <style>{CSS}</style>
      {god.sun && <div key={god.sun.file} className="hfe-sun"
        style={{ backgroundImage: `url(${god.sun.file})` }} />}
      <div className="hfe-tint" style={{ background: `radial-gradient(circle at 50% 38%, ${god.accent}55, rgba(3,7,18,.88) 72%)` }} />
      <div className="hfe-inner"
        onTouchStart={(e) => { touchY.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => {
          if (touchY.current == null) return;
          const dy = e.changedTouches[0].clientY - touchY.current;
          touchY.current = null;
          if (dy < -48) move(1); else if (dy > 48) move(-1);
        }}>
        <div className="hfe-title" style={wrapText('letter-wrap')}>FLOOR DIRECTORY</div>
        <div className="hfe-sub" style={wrapText('letter-wrap', 'rgba(210,246,255,0.45)')}>Pick a god planet, then a portal — this frame opens it</div>
        <input className="hfe-search" style={wrapPlate('frame-plate', 0.72)} value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search every program" aria-label="Search every program" />
        {query.trim() ? (
          <div className="hfe-portals">
            {results.length === 0 && <div className="hfe-domain">Nothing by that name in the directory.</div>}
            {results.map((p) => portalRow(p, p.god))}
          </div>
        ) : (<>
          <button type="button" className="hfe-planet hfe-neighbour" aria-label={`Previous planet ${prev.god}`}
            style={{ backgroundImage: `url(${prev.planet})` }} onClick={() => move(-1)} />
          <button type="button" className="hfe-planet hfe-centre"
            aria-label={`${god.god} planet — open its portals`}
            style={{ backgroundImage: `url(${god.planet})`, boxShadow: `0 0 44px ${god.accent}` }}
            onClick={() => setOpenGod(openGod === god.god ? null : god.god)} />
          <button type="button" className="hfe-planet hfe-neighbour" aria-label={`Next planet ${next.god}`}
            style={{ backgroundImage: `url(${next.planet})` }} onClick={() => move(1)} />
          <div className="hfe-godname" style={wrapText('letter-wrap', god.accent + '59')}>{god.god}</div>
          <div className="hfe-domain">{god.domain} · {portalsForGod(god.god, { owner: !!ownerPortal }).length} portals — tap the planet to {openGod === god.god ? 'close' : 'open'} them</div>
          <div className="hfe-row">
            <Orb label="Prev planet" glyph="↑" onClick={() => move(-1)} />
            <Orb label="Next planet" glyph="↓" onClick={() => move(1)} />
          </div>
          {openGod === god.god && (
            <div className="hfe-portals">{portals.map((p) => portalRow(p, god.god))}</div>
          )}
        </>)}
        <div className="hfe-tools" style={wrapPlate('dock-plate', 0.72)}>
          <h3 style={wrapText('letter-wrap', 'rgba(210,246,255,0.4)')}>Tools — or open a tool in this frame</h3>
          <div className="hfe-row">
            {tools.map((t) => (
              <Orb key={t.key} label={t.name} glyph="●" onClick={() => onPickTool(t.key)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
