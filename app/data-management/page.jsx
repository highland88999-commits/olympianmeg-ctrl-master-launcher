'use client';

/*
 * PROJECT OLYMPUS // MISSION CONTROL — holographic diagnostic deck.
 * Rebuilt from the single-file original as a self-contained module.
 * The original loaded Google Fonts from fonts.googleapis.com; this build
 * uses system font stacks only. No external requests of any kind.
 * Deck position persists on this device only (localStorage).
 */

import { useEffect, useRef, useState } from 'react';
import { NODE_LOGIC, LIVE_INFRA, DATA_CLAIMS, RECOMMENDATION, ROADMAP, BACKUP_STATUS, formatBytes, storagePercent } from '../../lib/data-management/logic.js';
import { supabase } from '@/lib/supabase';
import { dataWrap } from '../../lib/data-management/wraps.js';

const TITLE = 'PROJECT OLYMPUS // MISSION CONTROL';
const STORAGE_KEY = 'mission-control.deck.v1';
const NODE_COUNT = 60;

const DECKS = [
  '01 // YOUR DATA',
  '02 // PHONE NODES',
  '03 // THE DOME',
  '04 // WATER',
  '05 // THE MESH',
];

/* ATHENA interior treatment: inline SVG glyph set for the deck buttons.
   Stroke inherits the button color; zero image weight. */
function McGlyph({ size = 15, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
const DECK_GLYPHS = [
  <McGlyph key="home"><path d="M4 11 L12 4 L20 11" /><path d="M6.5 9.5 V20 H17.5 V9.5" /></McGlyph>,
  <McGlyph key="engine"><rect x="7.5" y="7.5" width="9" height="9" rx="2" /><path d="M10 2.5v3 M14 2.5v3 M10 18.5v3 M14 18.5v3 M2.5 10h3 M2.5 14h3 M18.5 10h3 M18.5 14h3" /></McGlyph>,
  <McGlyph key="grid"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 3.5v17 M3.5 12h17 M6 6l12 12 M18 6L6 18" /></McGlyph>,
  <McGlyph key="hydro"><path d="M12 3.5 C12 3.5 6.5 11 6.5 14.8 a5.5 5.5 0 0 0 11 0 C17.5 11 12 3.5 12 3.5 Z" /></McGlyph>,
  <McGlyph key="synapse"><circle cx="9" cy="12" r="5" /><circle cx="16.5" cy="7.5" r="2.8" /><circle cx="16.5" cy="16.5" r="2.8" /><path d="M12.5 10.2l1.8-1.4 M12.5 13.8l1.8 1.4" /></McGlyph>,
];
const GlyphFault = (
  <McGlyph><path d="M12 3.5 L21.5 20 H2.5 Z" /><path d="M12 9.5v4.5 M12 17.2v.3" /></McGlyph>
);
const GlyphReset = (
  <McGlyph><path d="M4.5 9.5 a7.5 7.5 0 1 1 -1.2 4.8" /><path d="M4.5 4v5.5h5.5" /></McGlyph>
);
const GlyphRadar = (
  <McGlyph size={34}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12 L17.5 6.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></McGlyph>
);

const CSS = `
.mc-wrap { box-sizing: border-box; margin: 0; padding: 0; font-family: ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, monospace; color: #e0f7fc; overflow: hidden; height: 100dvh; width: 100vw; user-select: none;
  background: linear-gradient(rgba(2,8,19,0.78), rgba(2,8,19,0.86)), url('/images/data-management/bg.webp') center / cover no-repeat, #020813; }
.mc-wave { position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 1; pointer-events: none; opacity: 0.7; }
.mc-holo { position: fixed; top: 0; left: 0; width: 100%; height: 100%; z-index: 2; pointer-events: none; background: linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%), linear-gradient(90deg, rgba(255,0,0,0.06), rgba(0,255,0,0.02), rgba(0,0,255,0.06)); background-size: 100% 4px, 6px 100%; }
.mc-shell { position: relative; z-index: 3; display: flex; flex-direction: column; height: 100dvh; width: 100vw; padding: 20px; box-sizing: border-box; }
.mc-header { display: flex; flex-wrap: wrap; gap: 8px 16px; justify-content: space-between; align-items: center; border-bottom: 2px solid #00f2ff; padding-bottom: 10px; margin-bottom: 16px;
  background: linear-gradient(rgba(2,8,19,0.55), rgba(2,8,19,0.75)), url('/images/data-management/header.webp') center / cover no-repeat; }
.mc-header h1 { font-family: system-ui, 'Segoe UI', sans-serif; font-weight: 900; letter-spacing: 3px; color: #00f2ff; font-size: 1.8rem; margin: 0; }
.mc-status { font-size: 0.9rem; color: #ffaa00; text-align: right; }
.mc-status span { color: #00ff66; animation: mcPulse 1.5s infinite; }
.mc-viewport { flex: 1; overflow: hidden; position: relative; border: 1px solid rgba(0,243,255,0.2); border-radius: 4px; min-height: 0; }
.mc-carousel { display: flex; height: 100%; width: 500%; transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
.mc-page { width: 20%; height: 100%; overflow-y: auto; padding: 30px; padding-bottom: calc(4.5rem + env(safe-area-inset-bottom)); box-sizing: border-box; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); background: rgba(2,16,32,0.45); scrollbar-width: thin; scrollbar-color: #00f2ff transparent; }
.mc-page::-webkit-scrollbar { width: 6px; }
.mc-page::-webkit-scrollbar-thumb { background: #00f2ff; border-radius: 3px; }
.mc-page h2 { font-family: system-ui, 'Segoe UI', sans-serif; color: #00f2ff; margin: 0 0 20px; text-transform: uppercase; letter-spacing: 2px; border-left: 4px solid #ff0055; padding-left: 10px; }
.mc-page h3 { font-family: system-ui, 'Segoe UI', sans-serif; color: #00f2ff; margin: 24px 0 12px; }
.mc-page p { font-size: 1.05rem; line-height: 1.6; margin: 0 0 20px; text-align: justify; }
.mc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); gap: 20px; margin-bottom: 25px; }
.mc-card { border: 1px solid rgba(0,243,255,0.15); padding: 20px; position: relative; border-radius: 2px;
  background: linear-gradient(rgba(2,12,24,0.55), rgba(2,12,24,0.62)), url('/images/data-management/panel-tile.webp'); }
.mc-card::before { content: ''; position: absolute; top: 0; left: 0; width: 10px; height: 10px; border-top: 2px solid #00f2ff; border-left: 2px solid #00f2ff; }
.mc-card .t { font-size: 0.85rem; color: rgba(0,243,255,0.7); text-transform: uppercase; margin-bottom: 5px; }
.mc-card .v { font-size: 2rem; font-weight: bold; font-family: system-ui, 'Segoe UI', sans-serif; color: #ff0055; text-shadow: 0 0 10px rgba(255,0,85,0.3); }
.mc-card .s { font-size: 0.85rem; color: #ffaa00; margin-top: 5px; }
.mc-tablewrap { width: 100%; overflow-x: auto; margin: 20px 0; border: 1px solid rgba(0,243,255,0.2); background: rgba(1,10,20,0.6); scrollbar-width: thin; }
.mc-table { width: 100%; border-collapse: collapse; min-width: 600px; text-align: left; }
.mc-th, .mc-td { padding: 12px 15px; border-bottom: 1px solid rgba(0,243,255,0.1); }
.mc-th { background: rgba(0,243,255,0.1); color: #00f2ff; text-transform: uppercase; font-family: system-ui, 'Segoe UI', sans-serif; font-size: 0.9rem; }
.mc-tr:hover { background: rgba(255,0,85,0.05); }
.mc-nodes { display: grid; grid-template-columns: repeat(20, 1fr); gap: 4px; margin: 15px 0; background: rgba(0,0,0,0.3); padding: 10px; border-radius: 4px; }
.mc-dot { aspect-ratio: 1; background-color: #00ff66; border-radius: 2px; box-shadow: 0 0 4px #00ff66; animation: mcFlicker 3s infinite ease-in-out; border: 0; padding: 0; cursor: pointer; }
.mc-dot.warn { background-color: #ffaa00; box-shadow: 0 0 4px #ffaa00; animation: none; }
.mc-dot.fault { background-color: #ff2255; box-shadow: 0 0 8px #ff2255; animation: none; }
.mc-legend { font-size: 0.9rem; color: #00f2ff; margin-bottom: 20px; }
.mc-boot { position: fixed; inset: 0; z-index: 60; background: #020813; display: flex;
  flex-direction: column; align-items: center; justify-content: center; gap: 16px;
  color: #00f2ff; font-size: 0.75rem; letter-spacing: 4px; text-transform: uppercase;
  animation: mc-boot-out 0.6s ease 1s forwards; pointer-events: none; }
.mc-boot svg { animation: mc-boot-breathe 1.6s ease-in-out infinite; }
@keyframes mc-boot-out { to { opacity: 0; visibility: hidden; } }
@keyframes mc-boot-breathe { 0%, 100% { opacity: 0.5; } 50% { opacity: 1; } }
.mc-nominal { display: flex; align-items: center; gap: 10px; border: 1px solid rgba(0,255,102,0.4);
  background: linear-gradient(rgba(2,12,24,0.55), rgba(2,12,24,0.62)), url('/images/data-management/panel-tile.webp');
  border-radius: 4px; padding: 12px 16px; margin-bottom: 20px; color: #00ff66;
  font-size: 0.85rem; letter-spacing: 2px; text-transform: uppercase; }
@keyframes mcPulse { 0%,100% { opacity: 0.6; } 50% { opacity: 1; text-shadow: 0 0 8px #00ff66; } }
@keyframes mcFlicker { 0%,100% { opacity: 1; } 45% { opacity: 0.8; } 50% { opacity: 0.3; } 55% { opacity: 1; } }
@media (max-width: 768px) { .mc-shell { padding: 10px; } .mc-header h1 { font-size: 1.15rem; letter-spacing: 1px; } .mc-status { text-align: left; } .mc-page { padding: 15px; padding-bottom: calc(4.5rem + env(safe-area-inset-bottom)); } .mc-card .v { font-size: 1.5rem; } .mc-nodes { grid-template-columns: repeat(10, 1fr); } .mc-page p { text-align: left; } }
.mc-honest { border: 1px solid rgba(255,170,0,0.55); background: rgba(42,28,2,0.72); color: #ffd27a; border-radius: 6px; padding: 14px 16px; margin: 0 0 20px; line-height: 1.55; font-size: 0.95rem; }
.mc-honest strong { color: #ffaa00; text-transform: uppercase; letter-spacing: 1px; }
.mc-orbnav { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin-bottom: 6px; }
.mc-orbwrap { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 64px; }
.mc-orb { width: 56px; height: 56px; border-radius: 50%; border: 1px solid #00f2ff; background: rgba(0,243,255,0.07); color: #00f2ff; cursor: pointer; display: flex; align-items: center; justify-content: center; flex: none; }
.mc-orb.active { background: #00f2ff; color: #020813; box-shadow: 0 0 15px #00f2ff; }
.mc-orb:active { box-shadow: 0 0 18px #00f2ff; }
.mc-orblabel { font-size: 0.62rem; letter-spacing: 1px; text-transform: uppercase; color: #9adfe8; text-align: center; line-height: 1.2; }
.mc-deckname { text-align: center; font-size: 0.8rem; letter-spacing: 2px; color: #00f2ff; margin: 0 0 12px; text-transform: uppercase; }
.mc-phoneviz { display: flex; gap: 18px; flex-wrap: wrap; align-items: flex-end; margin: 0 0 20px; }
.mc-phone { width: 74px; height: 150px; border: 2px solid #00f2ff; border-radius: 14px; background: linear-gradient(160deg, #0a2a44, #04101f); position: relative; flex: none; }
.mc-phone::after { content: ''; position: absolute; left: 50%; bottom: 10px; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: #00ff66; box-shadow: 0 0 8px #00ff66; }
.mc-phonecap { font-size: 0.82rem; color: #9adfe8; max-width: 340px; line-height: 1.55; }
.mc-linkorbs { display: flex; gap: 14px; flex-wrap: wrap; margin: 0 0 20px; }
.mc-linkorb { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 76px; text-decoration: none; }
.mc-badge { display: inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid currentColor; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 1px; white-space: nowrap; }
.mc-meter { height: 18px; border: 1px solid rgba(0,243,255,0.4); border-radius: 999px; overflow: hidden; background: rgba(0,0,0,0.45); margin: 8px 0; }
.mc-meterfill { height: 100%; background: linear-gradient(90deg, #00f2ff, #00ff66); }
.mc-nodemap { width: 100%; height: auto; display: block; margin: 0 0 20px; background: rgba(1,10,20,0.6); border: 1px solid rgba(0,243,255,0.2); border-radius: 6px; }
.mc-badge.live { color: #00ff66; } .mc-badge.blueprint { color: #ffaa00; } .mc-badge.simulation { color: #00f2ff; } .mc-badge.optimistic { color: #ff7ab0; }
`;

const HOME_CARDS = [
  { t: 'Total Compute Mass', v: '3.0 EXAFLOPS', s: 'Peak performance under extreme parallel computation' },
  { t: 'Internal Core Power Draw', v: '25.0 MW', s: 'Baseline operational capacity for 1,000,000 cells' },
  { t: 'Total Facility Capacity', v: '27.5 MW', s: 'Factoring an ultra-efficient PUE threshold of 1.1' },
  { t: 'On-Site Energy Generation', v: '> 30.0 MW', s: 'Sustained output via kinetic VAWT & thin-film solar array' },
];

const HOME_TABLE = [
  ['01 // Energy Intake', 'Wind Kinetic, Solar Radiation', 'Dual-Tier VAWT Arrays & Polycarbonate Solar Skin', 'DC Voltage Stream to Main Bus', 'Excess redirected to LFP Transient Buffers'],
  ['02 // Compute Array', 'Raw System Tasks, Inbound Packets', 'Three-Tier Cluster Node Pipeline', '1 Exabyte Decentralized Cryptographic Storage', 'Thermal Output (Waste Heat) at 65°C'],
  ['03 // Hydro Loop', 'Untreated/Industrial Inflow', 'Thermal Evaporation + Graphene Filtration', 'Purified Coolant and Potable Reserves', 'Pre-heated coolant loop returned to data core'],
  ['04 // Thermal Harvest', 'High-Temp Coolant Return', 'Direct-to-Chip Closed Heat Exchangers', 'Facility Interior Climate Comfort (-50°C Shield)', 'Cooled fluid recycled to compute elements'],
];

const CELL_TABLE = [
  ['Processor Shell', 'Screenless, High-Density Form', 'Anodized T6-6061 Aluminum Alloy', 'Direct mating to micro-channel cooling plates'],
  ['On-Board Energy Storage', 'Integrated Backup Layer', 'Lithium Iron Phosphate (LFP) Cells', 'High-cycle stability, zero risk of thermal runaway'],
  ['Network Interface', 'Dual Native Bus', 'Blind-Mate Combined Power/Data Rails', 'Eliminates consumer wiring tangles completely'],
];

const GRID_TABLE = [
  ['Deep Winterization', 'Temperatures drop below -30°C', 'Aramid tension lines tighten automatically', 'Retract blinders to maximize solar absorption'],
  ['Kinetic Dampening', 'Extreme high winds / Tornado threat', 'Superstructure shifts geometries flexibly', 'Circulating fluid acts as a natural stabilizer'],
  ['Faraday Grounding', 'Severe electrical / Lightning strikes', 'Conductive titanium skin engages', 'Shunts current safely away from data core'],
];

const HYDRO_TABLE = [
  ['01 // Intake', 'Automated Monitoring Nodes', 'Checks raw input water parameters', 'Baseline turbidity and mineral density logging'],
  ['02 // Thermal Exchange', 'Micro-Channel Cold Plates', 'Server waste heat boosts water temperature', 'Maintains core processor temperatures below 70°C'],
  ['03 // Purification', 'Nanofiltration Array', 'Heated water undergoes rapid filtration', 'Removes particulates down to molecular sizes'],
  ['04 // Discharge', 'End-Point Sensor Units', 'Validates status of clean reserves', 'Ensures safe municipal-grade standards'],
];

const SYNAPSE_TABLE = [
  ['Intake Pipeline', 'Custom High-Throughput Buffers', 'Balances inbound workloads efficiently', 'Instantly re-routes traffic if lines saturate'],
  ['Compute Engine', 'Hardened Distributed Kernels', 'Processes isolated code segments in parallel', 'Failing nodes drop out; adjacent units pick up tasks'],
  ['Storage Matrix', 'Decentralized File Network', '3x internal data replication factor', 'Rebuilds lost data segments onto active blades'],
];

function MetricCard({ t, v, s }) {
  return (
    <div className="mc-card">
      <div className="t">{t}</div>
      <div className="v">{v}</div>
      <div className="s">{s}</div>
    </div>
  );
}

function DataTable({ heads, rows }) {
  return (
    <div className="mc-tablewrap">
      <table className="mc-table">
        <thead>
          <tr>{heads.map((h) => <th className="mc-th" key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr className="mc-tr" key={i}>{r.map((c, j) => <td className="mc-td" key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function MissionControlPage() {
  const waveRef = useRef(null);
  const viewportRef = useRef(null);
  const [deck, setDeck] = useState(0);
  const [nodes, setNodes] = useState(() => Array.from({ length: NODE_COUNT }, () => 'ok'));
  const [booted, setBooted] = useState(false); // loading veil: fades once first paint lands
  const [storage, setStorage] = useState(null); // null=loading, {error} or quota
  const [dataMsg, setDataMsg] = useState('');
  const [confirmLocalDelete, setConfirmLocalDelete] = useState(false);
  const startX = useRef(0);

  useEffect(() => {
    document.title = TITLE;
    const bootTimer = setTimeout(() => setBooted(true), 700);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const n = JSON.parse(raw).deck;
        if (typeof n === 'number' && n >= 0 && n < DECKS.length) setDeck(n);
      }
    } catch { /* start on deck 0 if storage is unavailable */ }

    // Ambient wave canvas.
    const canvas = waveRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    let raf = 0;
    let offset = 0;
    const resize = () => {
      if (canvas) { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    };
    resize();
    window.addEventListener('resize', resize);
    const drawWave = (color, freq, amp, off) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height);
      for (let x = 0; x <= canvas.width; x += 10) {
        ctx.lineTo(x, canvas.height - 150 + Math.sin(x * freq + off) * amp);
      }
      ctx.lineTo(canvas.width, canvas.height);
      ctx.closePath();
      ctx.fill();
    };
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawWave('rgba(0, 243, 255, 0.08)', 0.004, 30, offset);
      drawWave('rgba(255, 0, 85, 0.04)', 0.006, 20, offset + Math.PI);
      offset += 0.015;
      raf = requestAnimationFrame(loop);
    };
    if (ctx) loop();
    return () => {
      clearTimeout(bootTimer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const authHeaders = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      return token ? { Authorization: `Bearer ${token}` } : null;
    } catch { return null; }
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      const headers = await authHeaders();
      if (!headers) { if (alive) setStorage({ error: 'Sign in to see your real storage meter.' }); return; }
      try {
        const res = await fetch('/api/fortress/quota', { headers });
        const body = await res.json().catch(() => ({}));
        if (!alive) return;
        if (!res.ok) setStorage({ error: body.error || 'Storage meter is unavailable right now.' });
        else setStorage(body);
      } catch { if (alive) setStorage({ error: 'Storage meter is unavailable right now.' }); }
    })();
    return () => { alive = false; };
  }, []);
  const exportMyData = async () => {
    setDataMsg('Gathering your data…');
    const headers = await authHeaders();
    const grab = async (url) => {
      if (!headers) return { note: 'not signed in' };
      try { const r = await fetch(url, { headers }); return await r.json().catch(() => ({ error: 'unreadable' })); }
      catch { return { error: 'unavailable' }; }
    };
    const payload = {
      exportedAt: new Date().toISOString(),
      note: 'Your Olympus profile, storage position and vault file list. Vault file contents download from the Fortress.',
      profile: await grab('/api/profiles/me'),
      storage: await grab('/api/fortress/quota'),
      vaultFiles: await grab('/api/fortress/vault/list'),
      thisDevice: { deck },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'my-olympus-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
    setDataMsg(headers ? 'Export downloaded.' : 'Export downloaded (this device only — sign in for account data).');
  };
  const deleteLocalData = () => {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
    setConfirmLocalDelete(false);
    setDeck(0);
    setDataMsg('This page\'s saved spot on this device is deleted.');
  };
  const switchPage = (i) => {
    const n = Math.max(0, Math.min(DECKS.length - 1, i));
    setDeck(n);
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ deck: n })); } catch { /* noop */ }
  };

  const injectFault = () => {
    setNodes((prev) => {
      const next = [...prev];
      let placed = 0;
      while (placed < 5) {
        const idx = (Math.random() * next.length) | 0;
        if (next[idx] === 'ok') { next[idx] = placed < 3 ? 'warn' : 'fault'; placed++; }
      }
      return next;
    });
  };

  const clearFaults = () => setNodes(Array.from({ length: NODE_COUNT }, () => 'ok'));
  const cycleNode = (idx) => {
    setNodes((prev) => {
      const next = [...prev];
      next[idx] = next[idx] === 'ok' ? 'warn' : next[idx] === 'warn' ? 'fault' : 'ok';
      return next;
    });
  };
  const warnCount = nodes.filter((n) => n === 'warn').length;
  const faultCount = nodes.filter((n) => n === 'fault').length;

  // Swipe support on mobile (horizontal tables keep their own scrolling).
  const onTouchStart = (e) => { startX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    const dx = startX.current - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 60 && !e.target.closest('.mc-tablewrap')) {
      if (dx > 0 && deck < DECKS.length - 1) switchPage(deck + 1);
      else if (dx < 0 && deck > 0) switchPage(deck - 1);
    }
  };

  return (
    <div className="mc-wrap">
      <style>{CSS}</style>
      {!booted && (
        <div className="mc-boot" aria-hidden="true">
          {GlyphRadar}
          <span>Initializing diagnostic deck</span>
        </div>
      )}
      <canvas ref={waveRef} className="mc-wave" aria-hidden="true" />
      <div className="mc-holo" aria-hidden="true" />

      <div className="mc-shell">
        <header className="mc-header">
          <div>
            <h1>YOUR DATA</h1>
            <div style={{ fontSize: '0.8rem', color: '#00f2ff' }}>PLAIN AND SIMPLE — WHAT IS LIVE, WHAT IS A PLAN</div>
          </div>
          <div className="mc-status">
            STATUS: <span>BLUEPRINT // NOT BUILT</span><br />
            DESIGN SITE: STURGEON COUNTY, AB
          </div>
        </header>

        <nav className="mc-orbnav" aria-label="Decks">
          {DECKS.map((label, i) => (
            <span key={label} className="mc-orbwrap">
              <button type="button" aria-label={label} aria-pressed={deck === i} className={'mc-orb' + (deck === i ? ' active' : '')} onClick={() => switchPage(i)}>
                {DECK_GLYPHS[i]}
              </button>
              <span className="mc-orblabel">{label.split('//')[1].trim()}</span>
            </span>
          ))}
        </nav>
        <p className="mc-deckname">{DECKS[deck]}</p>

        <div
          className="mc-viewport"
          ref={viewportRef}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="mc-carousel" style={{ transform: `translateX(-${deck * 20}%)` }}>

            <section className="mc-page">
              <h2>Your data, plain and simple</h2>
              <div className="mc-honest" role="note">
                <strong>Honest label — blueprint, not live infrastructure.</strong>{' '}
                Yes, Merlin: the logic is each node is a <strong>phone-sized computational device</strong> —
                a screenless compute cell about one phone footprint — a million of them in a distributed
                mesh, inside a treatment plant that cools and cleans at the same time. None of that
                facility is built yet. Live Olympus today runs on Supabase (accounts/database), Vercel
                (hosting) and Backblaze B2 (Fortress vault files). Numbers below are design targets.
              </div>
              <div className="mc-phoneviz">
                <div className="mc-phone" role="img" aria-label="One phone-sized screenless compute cell" />
                <p className="mc-phonecap">
                  One node = one {NODE_LOGIC.form}. {NODE_LOGIC.footprint}.{' '}
                  {NODE_LOGIC.count.toLocaleString()} of them form the mesh: {NODE_LOGIC.mesh}.{' '}
                  The building is a {NODE_LOGIC.treatment}.
                </p>
              </div>
              <h3>Live today vs blueprint</h3>
              <DataTable heads={['System', 'Role', 'Status']} rows={LIVE_INFRA.map((r) => [r.name, r.role, r.status])} />
              <div className="mc-linkorbs">
                {[['/fortress-of-solitude', 'Fortress vault'], ['/profile#vault', 'Vault (in Profile)'], ['/cloud-phone', 'Cloud phone']].map(([href, label]) => (
                  <a key={href} className="mc-linkorb" href={href}>
                    <span className="mc-orb" style={{ background: dataWrap('data-panel-tile').fallback }}>{DECK_GLYPHS[0]}</span>
                    <span className="mc-orblabel">{label}</span>
                  </a>
                ))}
              </div>
              <p>{RECOMMENDATION}</p>
              <h3>Your storage (real meter)</h3>
              {storage === null ? <p>Loading your storage…</p> : storage.error ? <p>{storage.error}</p> : (
                <div>
                  <p style={{ marginBottom: 4 }}>{formatBytes(storage.usedBytes)} used of {formatBytes(storage.quotaBytes)} ({storage.tierLabel || storage.tier})</p>
                  <div className="mc-meter" role="img" aria-label={`Storage ${Math.round(storagePercent(storage.usedBytes, storage.quotaBytes) || 0)} percent used`}>
                    <div className="mc-meterfill" style={{ width: `${storagePercent(storage.usedBytes, storage.quotaBytes) || 0}%` }} />
                  </div>
                </div>
              )}
              <h3>Export or delete your data</h3>
              <div className="mc-linkorbs">
                <span className="mc-orbwrap"><button type="button" aria-label="Export my data" className="mc-orb" onClick={exportMyData}>{DECK_GLYPHS[4]}</button><span className="mc-orblabel">Export mine</span></span>
                <span className="mc-orbwrap"><button type="button" aria-label="Delete this page data on this device" className="mc-orb" onClick={() => setConfirmLocalDelete(true)}>{GlyphFault}</button><span className="mc-orblabel">Delete local</span></span>
                <a className="mc-linkorb" href="/fortress-of-solitude"><span className="mc-orb">{DECK_GLYPHS[0]}</span><span className="mc-orblabel">Delete vault files</span></a>
                <a className="mc-linkorb" href="/privacy"><span className="mc-orb">{DECK_GLYPHS[1]}</span><span className="mc-orblabel">Privacy</span></a>
              </div>
              {confirmLocalDelete && (
                <div className="mc-honest" role="alertdialog" aria-label="Confirm delete local data">
                  Delete this page's saved spot on this device? Your account and vault files are not touched.{' '}
                  <button type="button" className="mc-orb" aria-label="Yes, delete local data" onClick={deleteLocalData}>{GlyphReset}</button>{' '}
                  <button type="button" className="mc-orb" aria-label="Cancel delete" onClick={() => setConfirmLocalDelete(false)}>{DECK_GLYPHS[0]}</button>
                </div>
              )}
              <p>Account deletion is not a button here yet — building it properly is on the roadmap below, not faked. Vault files delete one by one in the Fortress, so nothing goes by accident.</p>
              {dataMsg && <p role="status">{dataMsg}</p>}
              <h3>Backups, honestly</h3>
              <p>{BACKUP_STATUS.vault} {BACKUP_STATUS.database} {BACKUP_STATUS.note}</p>
              <h3>Roadmap — no invented dates</h3>
              <DataTable heads={['When', 'What']} rows={ROADMAP.map((r) => [r.when, r.items.join(' · ')])} />
              <h3>Node map (future mesh)</h3>
              <svg className="mc-nodemap" viewBox="0 0 360 170" role="img" aria-label="Map of the future mesh: intake nodes feed compute nodes, which feed storage nodes, all phone-sized">
                {[['INTAKE', 60], ['COMPUTE', 180], ['STORAGE', 300]].map(([label, cx]) => (
                  <g key={label}>
                    {[35, 85, 135].map((cy) => <rect key={cy} x={cx - 13} y={cy - 22} width="26" height="44" rx="6" fill="#0a2a44" stroke="#00f2ff" />)}
                    <text x={cx} y="165" fill="#9adfe8" fontSize="11" textAnchor="middle">{label}</text>
                  </g>
                ))}
                <path d="M78 85 H162 M198 85 H282" stroke="#00ff66" strokeWidth="2" fill="none" />
                <path d="M60 35 C140 5 220 5 300 35" stroke="#ffaa00" strokeWidth="1.5" fill="none" strokeDasharray="4 4" />
              </svg>
              <p>Phone-node explainer: each box is one phone-sized, screenless computer. Intake nodes sort the work, compute nodes do the work, storage nodes keep the results. If one dies, its neighbours pick up its jobs. The dashed line is the mesh talking to itself. This map is the plan — those nodes do not exist yet.</p>
              <h3>Accuracy audit — every claim</h3>
              <div className="mc-tablewrap"><table className="mc-table">
                <thead><tr><th className="mc-th">Claim</th><th className="mc-th">Status</th><th className="mc-th">Evidence</th></tr></thead>
                <tbody>{DATA_CLAIMS.map((c) => (
                  <tr className="mc-tr" key={c.claim}><td className="mc-td">{c.claim}</td>
                  <td className="mc-td"><span className={'mc-badge ' + c.status}>{c.status}</span></td>
                  <td className="mc-td">{c.evidence}</td></tr>))}
                </tbody></table></div>
              <p>Welcome to Project Olympus. This blueprint details an autonomous, high-density computing platform designed to operate independent of external grid reliance. By integrating 1,000,000 phone-sized screenless compute cells directly into a physical structural matrix, we eliminate the division between energy transport, structural weight, and processing load.</p>
              <div className="mc-grid">{HOME_CARDS.map((c) => <MetricCard key={c.t} {...c} />)}</div>
              <h3>Input/Output Operational Pipeline</h3>
              <DataTable heads={['Phase', 'Input Resources', 'Processing Mechanism', 'Output/Product', 'Regulated Feedback']} rows={HOME_TABLE} />
            </section>

            <section className="mc-page">
              <h2>02 // Phone-sized nodes</h2>
              <p>Each node is a <strong>phone-sized computational device</strong>: phone footprint, phone-class power (about 25 W at design load), but no screen, no consumer operating system. Instead of fragile consumer smartphones, Project Olympus uses specialized, screenless <strong>Intelligent Compute Cells</strong> — the phone form factor, rebuilt as pure compute. Every unit is cast within a sealed, thermally conductive aluminum housing that acts as a direct chassis mount and heat sink.</p>
              <div className="mc-grid">
                <MetricCard t="Node Form" v="PHONE-SIZED" s="One screenless compute cell per phone footprint (blueprint)" />
                <MetricCard t="Memory Profile" v="16 GB LPDDR5X" s="Dedicated ultra-low latency RAM per individual cell (target)" />
                <MetricCard t="Flash Array" v="1 TB NVMe SSD" s="High-speed physical storage layer per node" />
              </div>
              <h3>Micro-LED Interactive Node Simulation</h3>
              <p>The exterior of each cell is fitted with an IP68-rated, silicone-encapsulated LED indicator node. Tap any node to cycle its state, or run a fault drill to see how the deck reports.</p>
              <div className="mc-linkorbs">
                <span className="mc-orbwrap"><button type="button" aria-label="Run fault drill" className="mc-orb" onClick={injectFault}>{GlyphFault}</button><span className="mc-orblabel">Fault drill</span></span>
                <span className="mc-orbwrap"><button type="button" aria-label="Reset all nodes" className="mc-orb" onClick={clearFaults}>{GlyphReset}</button><span className="mc-orblabel">Reset nodes</span></span>
              </div>
              {warnCount + faultCount === 0 ? (
                <div className="mc-nominal" role="status">
                  <McGlyph><path d="M4.5 12.5 L10 18 L19.5 6.5" /></McGlyph>
                  <span>All systems nominal — no faults on the deck</span>
                </div>
              ) : (
                <div className="mc-legend">
                  🟢 GREEN = Operating Optimal ({NODE_COUNT - warnCount - faultCount}) &nbsp;|&nbsp; 🟡 AMBER = Transient Cache Throttle ({warnCount}) &nbsp;|&nbsp; 🔴 RED = Fault Identified ({faultCount})
                </div>
              )}
              <div className="mc-nodes" role="group" aria-label="Compute cell node indicators">
                {nodes.map((state, i) => (
                  <button key={i} type="button" className={'mc-dot' + (state === 'ok' ? '' : ' ' + state)} aria-label={`Node ${i + 1}: ${state}`} onClick={() => cycleNode(i)} />
                ))}
              </div>
              <h3>Hardware Component Matrix</h3>
              <DataTable heads={['Component', 'Specification', 'Industrial Material Class', 'Operational Benefit']} rows={CELL_TABLE} />
            </section>

            <section className="mc-page">
              <h2>03 // The dome (future)</h2>
              <p>Project Olympus abandons rigid, fracture-prone architecture. The entire facility is suspended off the ground using a pre-stressed tensegrity system that functions like a mechanical spiderweb. When external forces alter the envelope, the structural nodes oscillate and distribute kinetic energy evenly across the entire frame.</p>
              <div className="mc-grid">
                <MetricCard t="Structural Core" v="TI-GRADE 5" s="Titanium compression struts for lightweight durability" />
                <MetricCard t="Tension Networks" v="ARAMID / KEVLAR" s="Near-zero thermal expansion coefficient down to -50°C" />
              </div>
              <h3>Environmental Adaptation Profile</h3>
              <p>To survive intense Alberta blizzards, wind gusts, and storms, the dome features an automated, active system designed to preserve system performance.</p>
              <DataTable heads={['Weather Matrix Mode', 'Environmental Trigger', 'Structural Configuration', 'Thermal Management Response']} rows={GRID_TABLE} />
            </section>

            <section className="mc-page">
              <h2>04 // Water: cool and clean (future)</h2>
              <p><strong>Treatment plant logic (blueprint):</strong> the data centre cools and cleans simultaneously. Water treatment and high-performance computing are joined into a single process. Server waste heat is recycled to power the purification of incoming water, creating a clean cycle that keeps the system performing efficiently.</p>
              <div className="mc-grid">
                <MetricCard t="Coolant Medium" v="PROPYLENE GLYCOL" s="Non-toxic fluid mix to prevent sub-zero line freezing" />
                <MetricCard t="Primary Filter Class" v="GRAPHENE-OXIDE" s="Molecular-level filtration for ultimate purity" />
              </div>
              <h3>Hydrological Flow Architecture</h3>
              <DataTable heads={['Stage', 'Sub-System Element', 'Mechanical Process', 'Quality Control Metric']} rows={HYDRO_TABLE} />
            </section>

            <section className="mc-page">
              <h2>05 // The mesh (future)</h2>
              <p><strong>Distributed mesh (blueprint):</strong> phone-sized nodes, no single master. The entire facility is designed to run on a custom, stripped-down operating system. To eliminate data congestion and network bottlenecks, the one-million-node cluster is split into three equal, dedicated tiers that run concurrently.</p>
              <div className="mc-grid">
                <MetricCard t="Queue Intake (1/3 Base)" v="333,333 NODES" s="Handles data organization and task distribution" />
                <MetricCard t="Core Processing (1/3 Base)" v="333,334 NODES" s="Dedicated completely to heavy parallel computation" />
                <MetricCard t="Output & Storage (1/3 Base)" v="333,333 NODES" s="Manages data caching and distributed storage" />
              </div>
              <h3>Cluster Network Management</h3>
              <p>Instead of a traditional hierarchy, the cluster uses a distributed gossip protocol. Nodes constantly monitor adjacent hardware states, adjusting resources instantly if a unit goes offline.</p>
              <DataTable heads={['Tier Classification', 'Primary Software Stack', 'Network Routing Behavior', 'Fault Tolerance Action']} rows={SYNAPSE_TABLE} />
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}
