'use client';
/* HOLOFRAME — many monitors, multitask without losing your place.
   Each monitor hosts a tool: native shell, or the tool's real route.
   Maximize one in the stage, expand one full screen with full
   control and no capability restrictions (tiny minimize orb at
   the top-centre edge brings it back), minimize to the dock,
   restore exact state (monitors stay mounted; minimized ones
   are hidden, never destroyed). */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import shellEngine from '../terminal/engine.js';
import registry from '@/lib/tools/registry.js';
import { wrapPlate, wrapText, wrapOrb } from '@/lib/holoframe/wraps.js';
import { IFRAME_ALLOW, tinyMinimizeStyle, requestFrameFullscreen, exitFrameFullscreen } from '@/lib/holoframe/fullscreen.js';
import ElevatorCarousel from '@/components/holoframe/ElevatorCarousel.jsx';
import { supabase } from '@/lib/supabase';
const { MONITOR_TOOLS, MAX_MONITORS, MODES, makeMonitor, addMonitor, removeMonitor,
  setMonitorTool, setMonitorRoute, setMinimized, visibleMonitors, rotateActive, sanitizeMonitors } = registry;
const { createState, runCommand, promptFor, resolvePath } = shellEngine;
const ACCENTS = ['#22d3ee', '#e879f9', '#39ff14', '#fbbf24', '#a78bfa', '#38bdf8', '#f472b6', '#a3e635'];
const CSS = `
.hf-root{min-height:100dvh;display:flex;flex-direction:column;background:#030712;color:#e0f7ff;font-family:ui-sans-serif,system-ui,sans-serif}
.hf-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;padding-right:104px;border-bottom:1px solid rgba(34,211,238,.35)}
.hf-title{font-weight:900;letter-spacing:.18em;font-size:1.05rem}
.hf-sub{font-size:.72rem;letter-spacing:.14em;color:#bfe9f5;text-transform:uppercase}
.hf-orbwrap{display:inline-flex;flex-direction:column;align-items:center;gap:3px}
.hf-orb{width:50px;height:50px;border-radius:50%;border:2px solid rgba(34,211,238,.7);background:#0a1a26;color:#a5f3fc;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center}
.hf-orb:active,.hf-orb.on{filter:brightness(1.65);color:#eaffff;box-shadow:0 0 16px rgba(34,211,238,.85)}
.hf-orb:disabled{opacity:.35}
.hf-orblabel{font-size:.62rem;letter-spacing:.06em;text-transform:uppercase;color:#e0f7ff;text-align:center;max-width:70px}
.hf-stage{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;padding:14px;overflow-y:auto}
.hf-monitor{border:2px solid rgba(34,211,238,.55);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;min-height:420px;flex:1}
.hf-monitor.max{min-height:0}
.hf-monitor.fs{position:fixed;inset:0;z-index:9999;border:0;border-radius:0;min-height:0;height:100dvh;background:#030712}
.hf-monitor.fs .hf-mhead{display:none}
.hf-monitor:fullscreen{border:0;border-radius:0;background:#030712}
.hf-monitor:fullscreen .hf-mhead{display:none}
.hf-tinymin:active,.hf-tinymin:hover{opacity:1!important}
.hf-mhead{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.16);flex-wrap:wrap}
.hf-mname{font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:.85rem;margin-right:auto}
.hf-mbody{flex:1;min-height:0;position:relative}
.hf-mbody iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}
.hf-picker{position:absolute;inset:0;overflow-y:auto;padding:16px;z-index:5}
.hf-picker h3{margin:0 0 12px;letter-spacing:.14em;text-transform:uppercase;font-size:.9rem}
.hf-pickgrid{display:flex;flex-wrap:wrap;gap:14px}
.hf-dock{display:flex;gap:12px;align-items:flex-end;padding:10px 14px;border-top:1px solid rgba(255,255,255,.16);overflow-x:auto}
.hf-docklabel{font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;color:#bfe9f5;padding-bottom:18px;white-space:nowrap}
.hf-foot{display:flex;gap:12px;align-items:flex-end;justify-content:center;flex-wrap:wrap;padding:10px 14px calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(34,211,238,.35)}
.hf-line{white-space:pre-wrap;word-break:break-word;line-height:1.45}
.hf-empty{text-align:center;padding:36px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.16)}
`;
function Orb({ label, glyph, onClick, on, disabled }) {
  return (<span className="hf-orbwrap">
    <button type="button" className={'hf-orb' + (on ? ' on' : '')} style={wrapOrb()} onClick={onClick} disabled={disabled} aria-label={label}>{glyph}</button>
    <span className="hf-orblabel">{label}</span></span>);
}
function MiniShell({ index, accent }) {
  const shellRef = useRef(null);
  const [lines, setLines] = useState([]);
  const [input, setInput] = useState('');
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  useEffect(() => {
    const s = createState();
    s.user = 'node' + String(index + 1).padStart(2, '0');
    shellRef.current = s;
    setLines([{ text: 'Monitor ' + (index + 1) + ' shell ready. Type "help".', cls: 'accent' }]);
  }, [index]);
  useEffect(() => { const el = bodyRef.current; if (el) el.scrollTop = el.scrollHeight; }, [lines]);
  const exec = (raw) => {
    const s = shellRef.current; if (!s) return;
    setLines((p) => [...p, { text: promptFor(s) + ' ' + raw, cls: 'prompt' }].slice(-300));
    if (!raw.trim()) return;
    const res = runCommand(s, raw.trim());
    if (res.action && res.action.type === 'clear') setLines([]);
    else setLines((p) => [...p, ...res.lines].slice(-300));
    void resolvePath;
  };
  const color = (cls) => cls === 'err' ? '#ff8080' : cls === 'dim' ? 'rgba(255,255,255,.55)' : cls === 'warn' ? '#fbbf24' : accent;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', ...wrapPlate('shell-plate') }}
      onClick={() => inputRef.current && inputRef.current.focus()}>
      <div ref={bodyRef} style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', fontSize: 13, fontFamily: 'ui-monospace,monospace' }}>
        {lines.map((l, i) => <div key={i} className="hf-line" style={{ color: color(l.cls) }}>{l.text || ' '}</div>)}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,.16)' }}>
        <span style={{ color: accent, fontFamily: 'ui-monospace,monospace', fontSize: 13 }}>
          {shellRef.current ? promptFor(shellRef.current) : '$'}</span>
        <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { exec(input); setInput(''); } }}
          style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, outline: 'none', color: '#fff', fontSize: 16, fontFamily: 'ui-monospace,monospace' }}
          autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label={'monitor ' + (index + 1) + ' shell input'} />
      </div>
    </div>
  );
}
export default function HoloframePage() {
  const router = useRouter();
  const [monitors, setMonitors] = useState(() => [makeMonitor('shell'), makeMonitor('notepad'), makeMonitor('calculator')]);
  const [mode, setMode] = useState('single');
  const [activeId, setActiveId] = useState(null);
  const [maxId, setMaxId] = useState(null);
  const [pickingId, setPickingId] = useState(null);
  const [ready, setReady] = useState(false);
  const [ownerPortal, setOwnerPortal] = useState(false);
  const [fsId, setFsId] = useState(null);
  const frameRefs = useRef({});
  const nativeFsRef = useRef(false);
  // Merlin's extra Ares portal: ask the server, which checks
  // the Supabase session itself. No session, no portal.
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!live || !session) return;
      try {
        const res = await fetch('/api/holoframe/ares-portal', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ access_token: session.access_token }),
        });
        if (live && res.ok) setOwnerPortal(true);
      } catch (e) { /* portal stays hidden */ }
    }).catch(() => { /* signed out */ });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const onFsChange = () => {
      if (nativeFsRef.current && !document.fullscreenElement && !document.webkitFullscreenElement) {
        nativeFsRef.current = false;
        setFsId(null);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem('holoframe-v2') || 'null');
      if (raw) {
        const m = sanitizeMonitors(raw.monitors);
        if (m) { setMonitors(m); setActiveId(m[0].id); }
        if (MODES.includes(raw.mode)) setMode(raw.mode);
      }
    } catch (e) { /* defaults */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem('holoframe-v2', JSON.stringify({ monitors, mode })); } catch (e) { /* ignore */ }
  }, [monitors, mode, ready]);
  const visible = visibleMonitors(monitors, mode, activeId, maxId);
  const visibleIds = new Set(visible.map((m) => m.id));
  const docked = monitors.filter((m) => m.min);
  const toolOf = (m) => MONITOR_TOOLS.find((t) => t.key === m.tool) || MONITOR_TOOLS[0];
  const nameOf = (m) => (m.route ? (m.name || m.route) : toolOf(m).name);
  // Every new frame is born with the elevator inside it:
  // god-planet carousel first, tools section underneath,
  // capped at 8 frames.
  const add = () => { const next = addMonitor(monitors, 'elevator'); setMonitors(next); const m = next[next.length - 1]; if (m) { setActiveId(m.id); setPickingId(null); } };
  const pickRoute = (m, route, name) => { setMonitors(setMonitorRoute(monitors, m.id, route, name)); setPickingId(null); setActiveId(m.id); };
  const pickTool = (m, key) => { setMonitors(setMonitorTool(monitors, m.id, key)); setPickingId(null); setActiveId(m.id); };
  // Expand one frame full screen: true browser full screen where
  // the device allows it, full-viewport overlay everywhere (that
  // overlay is the whole story on iPhone). The program inside
  // keeps full control — its iframe carries every capability.
  const enterFullscreen = (m) => {
    setPickingId(null); setActiveId(m.id);
    requestFrameFullscreen(frameRefs.current[m.id])
      .then((ok) => { nativeFsRef.current = ok; });
    setFsId(m.id);
  };
  const exitFullscreen = () => {
    nativeFsRef.current = false;
    setFsId(null);
    exitFrameFullscreen(document);
  };
  return (
    <div className="hf-root" style={wrapPlate('star-plate', 0.42)}><style>{CSS}</style>
      <header className="hf-head" style={wrapPlate('hero-plate')}>
        <div>
          <div className="hf-title" style={wrapText('letter-wrap')}>HOLOFRAME</div>
          <div className="hf-sub" style={wrapText('letter-wrap', 'rgba(210,246,255,0.45)')}>{monitors.length} of {MAX_MONITORS} frames · every frame opens the Floor Directory</div>
        </div>
        <Orb label="Tools" glyph="⌂" onClick={() => router.push('/tools')} />
        <Orb label="Add" glyph="+" onClick={add} disabled={monitors.length >= MAX_MONITORS} />
      </header>
      <main className="hf-stage">
        {visible.length === 0 && (
          <div className="hf-empty" style={wrapPlate('empty-plate')}>
            <p>Every monitor is minimized. Tap one in the dock below to bring it back — nothing was lost.</p>
          </div>
        )}
        {monitors.map((m, i) => {
          const tool = toolOf(m);
          const shown = visibleIds.has(m.id);
          return (
            <section key={m.id} ref={(el) => { if (el) frameRefs.current[m.id] = el; else delete frameRefs.current[m.id]; }}
              className={'hf-monitor' + (maxId === m.id ? ' max' : '') + (fsId === m.id ? ' fs' : '')}
              style={{ display: (shown || fsId === m.id) ? 'flex' : 'none', ...wrapPlate(maxId === m.id ? 'max-plate' : 'frame-plate', 0.8), borderColor: ACCENTS[i % ACCENTS.length] }}
              aria-label={'Frame ' + (i + 1) + ' ' + nameOf(m)}>
              <div className="hf-mhead" style={wrapPlate('frame-plate')}>
                <span className="hf-mname" style={wrapText('letter-wrap', ACCENTS[i % ACCENTS.length] + '59')}>
                  {i + 1} · {nameOf(m)}</span>
                <Orb label="Tool" glyph="▦" on={pickingId === m.id}
                  onClick={() => setPickingId(pickingId === m.id ? null : m.id)} />
                {maxId === m.id
                  ? <Orb label="Shrink" glyph="⤡" onClick={() => setMaxId(null)} />
                  : <Orb label="Max" glyph="⤢" onClick={() => { setMaxId(m.id); setActiveId(m.id); }} />}
                <Orb label="Full" glyph="⛶" onClick={() => enterFullscreen(m)} />
                <Orb label="Min" glyph="—" onClick={() => { setMonitors(setMinimized(monitors, m.id, true)); if (maxId === m.id) setMaxId(null); if (fsId === m.id) exitFullscreen(); }} />
                <Orb label="Remove" glyph="×" disabled={monitors.length <= 1}
                  onClick={() => { setMonitors(removeMonitor(monitors, m.id)); if (maxId === m.id) setMaxId(null); if (fsId === m.id) exitFullscreen(); }} />
              </div>
              <div className="hf-mbody">
                {m.route
                  ? <iframe title={nameOf(m)} src={m.route} allow={IFRAME_ALLOW} allowFullScreen />
                  : tool.key === 'shell'
                    ? <MiniShell index={i} accent={ACCENTS[i % ACCENTS.length]} />
                    : tool.key === 'elevator'
                      ? <ElevatorCarousel tools={MONITOR_TOOLS.filter((t) => t.key !== 'elevator')}
                          ownerPortal={ownerPortal}
                          onPickRoute={(route, name) => pickRoute(m, route, name)}
                          onPickTool={(key) => pickTool(m, key)} />
                      : <iframe title={tool.name} src={tool.route} allow={IFRAME_ALLOW} allowFullScreen />}
                {pickingId === m.id && (
                  <div className="hf-picker" style={wrapPlate('picker-plate')}>
                    <ElevatorCarousel tools={MONITOR_TOOLS.filter((t) => t.key !== 'elevator')}
                      ownerPortal={ownerPortal}
                      onPickRoute={(route, name) => pickRoute(m, route, name)}
                      onPickTool={(key) => pickTool(m, key)} />
                  </div>
                )}
              </div>
              {fsId === m.id && (
                <button type="button" className="hf-tinymin"
                  style={{ ...wrapOrb(), ...tinyMinimizeStyle() }}
                  onClick={exitFullscreen}
                  aria-label="Minimize full screen frame" title="Minimize">⤡</button>
              )}
            </section>
          );
        })}
      </main>
      {docked.length > 0 && (
        <div className="hf-dock" style={wrapPlate('dock-plate')}>
          <span className="hf-docklabel" style={wrapText('letter-wrap', 'rgba(210,246,255,0.45)')}>Dock</span>
          {docked.map((m) => (
            <Orb key={m.id} label={toolOf(m).name} glyph="▣"
              onClick={() => { setMonitors(setMinimized(monitors, m.id, false)); setActiveId(m.id); }} />
          ))}
        </div>
      )}
      <footer className="hf-foot" style={wrapPlate(mode === 'stacked' ? 'stacked-plate' : mode === 'carousel' ? 'carousel-plate' : 'frame-plate')}>
        <Orb label="Single" glyph="▭" on={mode === 'single'} onClick={() => { setMode('single'); setMaxId(null); }} />
        <Orb label="Carousel" glyph="↻" on={mode === 'carousel'} onClick={() => { setMode('carousel'); setMaxId(null); }} />
        <Orb label="Stacked" glyph="☰" on={mode === 'stacked'} onClick={() => { setMode('stacked'); setMaxId(null); }} />
        {(mode === 'carousel' || mode === 'single') && <>
          <Orb label="Prev" glyph="←" onClick={() => setActiveId(rotateActive(monitors, activeId, -1))} />
          <Orb label="Next" glyph="→" onClick={() => setActiveId(rotateActive(monitors, activeId, 1))} />
        </>}
      </footer>
    </div>
  );
}
