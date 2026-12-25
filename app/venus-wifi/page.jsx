'use client';

import { useEffect, useRef, useState } from 'react';
import { MicIcon, RadarIcon, SatelliteIcon, EraseIcon, RouteIcon, PinIcon } from '@/lib/hermes-icons';
import { supabase } from '@/lib/supabase';
import { fetchDevicePrefs, LOCATION_ENABLED_KEY } from '@/lib/device-prefs';
import {
  haversineKm,
  bearingDeg,
  compassPoint,
  formatDistance,
  isSpotLive,
  withDistances,
  spotsWithinRadius,
  snapshotCanonicalString,
  snapshotIsStale,
  SNAPSHOT_KEY,
  DEFAULT_RADIUS_KM,
} from '@/lib/venus-wifi/spots';
import { readDeviceConnection, AUTO_SCAN_MS } from '@/lib/venus-wifi/device-scan';
import {
  formatCoordinates,
  gpsAccuracyWords,
  walkingEtaWords,
  turnWords,
  guidanceBand,
  MAP_ZOOMS,
  DEFAULT_ZOOM_INDEX,
  clampZoomIndex,
  fitZoomIndex,
  scaleBar,
  gridStepKm,
  mapsDirectionsUrl,
} from '@/lib/venus-wifi/guidance';

const CSS = `
.vw-root { min-height: 100dvh; display: flex; flex-direction: column; color: #fff;
  background: linear-gradient(rgba(8,8,20,.82), rgba(8,8,20,.9)), url(/textures/worlds-solar-planets/venus-wifi-hero.jpg);
  background-size: cover; background-position: center;
  font-family: 'Courier New', Courier, monospace; position: relative;
  padding-bottom: env(safe-area-inset-bottom); }
.vw-scan { position: absolute; inset: 0; z-index: 60; pointer-events: none;
  background: linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%);
  background-size: 100% 2px; }
.vw-head { background: linear-gradient(rgba(13,13,26,.55), rgba(13,13,26,.72)), url(/textures/worlds-solar-planets/venus-wifi-hero.jpg);
  background-size: cover; background-position: center 30%; border-bottom: 2px solid #00f2ff; padding: 10px 15px;
  display: flex; justify-content: space-between; align-items: center; z-index: 61;
  box-shadow: 0 0 15px rgba(0,243,255,0.35); }
.vw-head h1 { background: url(/textures/worlds-solar-planets/venus-wifi-letter.jpg);
  background-size: 220px; -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 6px rgba(0,243,255,0.55)); }
.vw-readout { background: linear-gradient(rgba(7,7,15,.86), rgba(7,7,15,.86)), url(/textures/worlds-solar-planets/venus-wifi-panel.jpg);
  background-size: auto, 240px; }
.vw-device { z-index: 61; margin: 12px 14px 0; padding: 12px 14px;
  background: linear-gradient(rgba(10,10,26,.82), rgba(10,10,26,.88)), url(/textures/worlds-solar-planets/venus-wifi-panel.jpg);
  background-size: auto, 260px; border: 1px solid rgba(0,243,255,0.45); font-size: 0.85rem; line-height: 1.6; }
.vw-device h2 { margin: 0 0 6px; font-size: 0.95rem; letter-spacing: 1px;
  background: url(/textures/worlds-solar-planets/venus-wifi-letter.jpg); background-size: 200px;
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.vw-device p { margin: 0 0 4px; color: #dff6ff; }
.vw-device .vw-checked { color: #9fd8e8; font-size: 0.75rem; }
.vw-btn svg { vertical-align: -2px; }
.vw-head h1 { margin: 0; font-size: 1.35rem; letter-spacing: 1px; }
.vw-status { color: #39ff14; font-size: 0.8rem; letter-spacing: 1px; }
.vw-dash { display: flex; flex-direction: column; gap: 10px; padding: 14px;
  background: linear-gradient(rgba(13,13,30,.85), rgba(13,13,30,.9)), url(/textures/worlds-solar-planets/venus-wifi-panel.jpg);
  background-size: auto, 280px;
  border-bottom: 1px solid #2a2a4a; z-index: 61; }
.vw-search { display: flex; gap: 8px; }
.vw-search input { flex: 1; background: #07070f; border: 1px solid #00f2ff; color: #fff; padding: 12px;
  font-family: inherit; outline: none; box-shadow: inset 0 0 5px rgba(0,243,255,0.4); font-size: 1rem;
  border-radius: 0; min-width: 0; }
.vw-search input:focus { box-shadow: inset 0 0 5px rgba(0,243,255,0.4), 0 0 12px rgba(0,243,255,0.3); }
.vw-btn { background: linear-gradient(rgba(6,10,24,.72), rgba(6,10,24,.72)), url(/textures/worlds-solar-planets/venus-wifi-orbs.jpg);
  background-size: auto, 180px; border: 1px solid #00f2ff; color: #aef7ff; padding: 10px 14px; border-radius: 999px;
  cursor: pointer; font-family: inherit; text-transform: uppercase; font-weight: 700; font-size: 0.9rem;
  min-height: 48px; min-width: 48px; }
.vw-btn:hover { background: rgba(0,243,255,0.12); }
.vw-btn.pink { border-color: #ff0055; color: #ff0055; }
.vw-btn.pink:hover { background: rgba(255,0,85,0.12); }
.vw-btn.wide { width: 100%; }
.vw-btn.small { min-height: 36px; padding: 6px 8px; font-size: 0.7rem; min-width: 0; }
.vw-banner { z-index: 61; display: flex; justify-content: space-between; align-items: center; gap: 8px;
  padding: 10px 14px; font-size: 0.8rem; background: rgba(57,255,20,0.12); color: #b6ffb0;
  border-bottom: 1px solid rgba(57,255,20,0.5); }
.vw-banner.update { background: rgba(0,242,255,0.1); color: #aef7ff; border-bottom-color: rgba(0,242,255,0.5); }
.vw-mapwrap { position: relative; flex: none; height: 46dvh; min-height: 300px; background: #050510; }
.vw-mapwrap canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.vw-readout { position: absolute; left: 10px; bottom: 10px; z-index: 62; background: rgba(7,7,15,0.85);
  border: 1px solid rgba(0,243,255,0.5); padding: 10px 12px; font-size: 0.78rem; color: #00f2ff;
  line-height: 1.7; max-width: 72vw; }
.vw-panel { padding: 12px 14px calc(12px + env(safe-area-inset-bottom)); z-index: 61;
  background: linear-gradient(rgba(10,10,24,.88), rgba(10,10,24,.92)), url(/textures/worlds-solar-planets/venus-wifi-panel.jpg);
  background-size: auto, 300px;
  display: flex; flex-direction: column; gap: 16px; }
.vw-panel h3 { margin: 0 0 8px; font-size: 0.95rem; letter-spacing: 1px;
  background: url(/textures/worlds-solar-planets/venus-wifi-letter.jpg); background-size: 200px;
  -webkit-background-clip: text; background-clip: text; color: transparent; }
.vw-wp { display: flex; justify-content: space-between; align-items: center; gap: 6px;
  background: linear-gradient(rgba(8,10,24,.8), rgba(8,10,24,.85)), url(/textures/worlds-solar-planets/venus-wifi-orbs.jpg);
  background-size: auto, 200px;
  border: 1px solid rgba(0,243,255,0.25); padding: 8px; margin-bottom: 6px; font-size: 0.8rem; }
.vw-wp button { background: none; border: 1px solid #00f2ff; color: #00f2ff; font-family: inherit;
  font-size: 0.7rem; padding: 6px 8px; cursor: pointer; min-height: 36px; }
.vw-wp button:hover { background: rgba(0,243,255,0.15); }
.vw-wp .vw-del { border-color: #ff0055; color: #ff0055; }
.vw-spot { background: linear-gradient(rgba(8,10,24,.8), rgba(8,10,24,.85)), url(/textures/worlds-solar-planets/venus-wifi-orbs.jpg);
  background-size: auto, 220px;
  border: 1px solid rgba(0,243,255,0.25); padding: 8px; margin-bottom: 6px; font-size: 0.82rem; }
.vw-spot .vw-spot-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.vw-spot .vw-dist { color: #39ff14; font-weight: 700; white-space: nowrap; }
.vw-spot .vw-note { color: #9fd8e8; margin-top: 2px; }
.vw-spot .vw-meta { color: #888; font-size: 0.68rem; margin-top: 2px; }
.vw-spot .vw-actions { display: flex; gap: 6px; margin-top: 6px; }
.vw-empty { color: #666; font-size: 0.75rem; }
.vw-addbar { display: flex; gap: 8px; margin-top: 4px; }
.vw-addbar input { flex: 1; background: #07070f; border: 1px solid rgba(0,243,255,0.4); color: #fff;
  padding: 10px; font-family: inherit; font-size: 0.8rem; min-width: 0; }
.vw-form { display: flex; flex-direction: column; gap: 8px; }
.vw-form input[type="text"] { background: #07070f; border: 1px solid rgba(0,243,255,0.4); color: #fff;
  padding: 10px; font-family: inherit; font-size: 0.85rem; min-width: 0; }
.vw-check { display: flex; gap: 8px; align-items: flex-start; font-size: 0.78rem; color: #cfe; cursor: pointer; }
.vw-check input { margin-top: 2px; width: 18px; height: 18px; accent-color: #00f2ff; flex: none; }
.vw-guide { border: 2px solid #ff0055; padding: 18px 14px;
  background: linear-gradient(rgba(10,10,26,.88), rgba(10,10,26,.92)), url(/textures/worlds-solar-planets/venus-wifi-hero.jpg);
  background-size: cover; background-position: center;
  text-align: center; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.vw-guide .vw-arrow { font-size: 6rem; line-height: 1; color: #ff0055; transition: transform 0.25s linear;
  text-shadow: 0 0 24px rgba(255,0,85,0.6); }
.vw-guide .vw-gdist { font-size: 2.2rem; font-weight: 700; color: #fff; }
.vw-guide .vw-gname { color: #00f2ff; letter-spacing: 1px; }
.vw-guide .vw-gbear { color: #9fd8e8; font-size: 0.9rem; }
.vw-maptools { position: absolute; right: 10px; top: 10px; z-index: 62;
  display: flex; flex-direction: column; gap: 8px; }
.vw-maptools button { width: 48px; height: 48px; border-radius: 50%;
  background: linear-gradient(rgba(6,10,24,.72), rgba(6,10,24,.72)), url(/textures/worlds-solar-planets/venus-wifi-orbs.jpg);
  background-size: auto, 160px; border: 1px solid #00f2ff; color: #aef7ff;
  font-family: inherit; font-size: 1.15rem; font-weight: 700; cursor: pointer; }
.vw-maptools button.vw-fit { font-size: 0.62rem; letter-spacing: 0.5px; }
.vw-guide .vw-geta { color: #b6ffb0; font-size: 1rem; }
.vw-guide .vw-gturn { color: #fff; font-size: 1.25rem; font-weight: 700; }
.vw-guide .vw-gcoords { color: #9fd8e8; font-size: 0.8rem; }
.vw-guide a.vw-btn { text-decoration: none; display: inline-flex; align-items: center; }
.vw-conn { color: #b6ffb0; }
.vw-toast { background: linear-gradient(rgba(6,10,24,.25), rgba(6,10,24,.25)), url(/textures/worlds-solar-planets/venus-wifi-orbs.jpg);
  background-size: auto, 160px; position: fixed; bottom: calc(5rem + 16px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); z-index: 70;
  background: rgba(0,243,255,0.92); color: #000; font-weight: 700; padding: 10px 18px;
  font-size: 0.8rem; white-space: nowrap; max-width: 92vw; overflow: hidden; text-overflow: ellipsis; }
`;

function uid() {
  return 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
}

// The page's own points use { lat, lon } (the console's original shape);
// the shared lib uses { lat, lng }. These adapters bridge the two.
const toLngPt = (p) => ({ lat: p.lat, lng: p.lng ?? p.lon });
const havKm = (a, b) => haversineKm(toLngPt(a), toLngPt(b));
const bearDeg = (a, b) => bearingDeg(toLngPt(a), toLngPt(b));

function agoText(iso) {
  const t = new Date(iso || 0).getTime();
  if (!t) return 'unknown';
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return days + ' days ago';
  const months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : months + ' months ago';
}

async function sha256Hex(text) {
  if (!window.crypto?.subtle) return null;
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Verify a downloaded snapshot against its own checksum. The stored copy
// is only ever replaced by a payload that passes — a corrupt or partial
// download must never wipe a good list.
async function verifySnapshot(payload) {
  if (!payload || !Array.isArray(payload.spots) || !payload.version || !payload.checksum) return false;
  const digest = await sha256Hex(snapshotCanonicalString(payload));
  if (digest === null) return false; // cannot verify -> do not replace
  return digest === payload.checksum;
}

export default function VenusWifiPage() {
  const canvasRef = useRef(null);
  const watchId = useRef(null);
  const hadFixRef = useRef(false);
  const [status, setStatus] = useState('Ready');
  const [query, setQuery] = useState('');
  const [pos, setPos] = useState(null);
  const [gpsOn, setGpsOn] = useState(false);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [waypoints, setWaypoints] = useState([]);
  const [dest, setDest] = useState(null);
  const [route, setRoute] = useState(null);
  const [wpName, setWpName] = useState('');
  const [toast, setToast] = useState('');
  const [ready, setReady] = useState(false);

  // Collective map state
  const [snapshot, setSnapshot] = useState(null); // stored offline copy
  const [liveSpots, setLiveSpots] = useState([]); // fresh radius reads (carry ids)
  const [pendingUpdate, setPendingUpdate] = useState(null); // fetched + verified, awaiting tap
  const [guide, setGuide] = useState(null); // { name, lat, lng }
  const [heading, setHeading] = useState(null); // device compass heading, degrees
  const [logSsid, setLogSsid] = useState('');
  const [logNote, setLogNote] = useState('');
  const [logFree, setLogFree] = useState(false);
  const [logging, setLogging] = useState(false);
  const [device, setDevice] = useState(null); // auto-scan of this device
  const [lastChecked, setLastChecked] = useState(null);
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM_INDEX);
  const [connected, setConnected] = useState(null); // shared map reachable
  const posRef = useRef(null);
  const pinsRef = useRef([]); // projected spot pins for tap-to-guide
  const arrivedRef = useRef(''); // guide target already announced

  // Merged collective spots, deduped: live rows (with ids) win over the
  // snapshot's copies of the same network.
  const spotKey = (s) => (s.id ? 'id:' + s.id : 'k:' + String(s.ssid).toLowerCase() + '|' + Number(s.lat).toFixed(4) + '|' + Number(s.lng).toFixed(4));
  const allSpots = (() => {
    const seen = new Map();
    for (const s of liveSpots) seen.set(spotKey(s), s);
    for (const s of (snapshot?.spots || [])) {
      if (!isSpotLive(s)) continue; // aged out while sitting on the device
      if (!seen.has(spotKey(s))) seen.set(spotKey(s), s);
    }
    return [...seen.values()];
  })();

  const stateRef = useRef({ pos, waypoints, dest, route, spots: [], guide, zoomIdx, heading });
  stateRef.current = { pos, waypoints, dest, route, spots: allSpots, guide, zoomIdx, heading };
  posRef.current = pos;

  const speak = (text) => {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.0;
      window.speechSynthesis.speak(u);
    } catch { /* voice unavailable */ }
  };

  const flash = (msg) => {
    setStatus(msg);
    setToast(msg);
  };

  const authToken = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    } catch { return null; }
  };

  // ----- offline snapshot: check, download, apply -----
  const applySnapshot = (payload) => {
    const stored = {
      version: payload.version,
      generatedAt: payload.generatedAt,
      checksum: payload.checksum,
      spots: payload.spots,
      savedAt: new Date().toISOString(),
    };
    try { window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(stored)); } catch { /* storage full/blocked */ }
    setSnapshot(stored);
    setPendingUpdate(null);
    return stored;
  };

  const fetchSnapshot = async () => {
    const res = await fetch('/api/venus-wifi/snapshot', { cache: 'no-store' });
    if (!res.ok) return null;
    const payload = await res.json();
    if (!payload?.ok) return null;
    return payload;
  };

  // A check never replaces anything by itself — it offers the update.
  const checkForUpdate = async (quiet) => {
    try {
      const payload = await fetchSnapshot();
      if (!payload) { if (!quiet) flash('Could not check for updates. Your saved list still works.'); return; }
      const okChecksum = await verifySnapshot(payload);
      if (!okChecksum) { if (!quiet) flash('That update did not pass its safety check. Your list is untouched.'); return; }
      setSnapshot((current) => {
        if (!current || current.version !== payload.version) {
          setPendingUpdate(payload);
          if (!quiet) flash('A newer Wi-Fi list is available');
          return current;
        }
        // Same list: re-validate the stored copy's age so the monthly
        // prompt does not nag when everything is already current.
        const refreshed = { ...current, savedAt: new Date().toISOString() };
        try { window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(refreshed)); } catch { /* ignore */ }
        if (!quiet) flash('Your Wi-Fi list is up to date');
        return refreshed;
      });
    } catch { if (!quiet) flash('Could not check for updates. Your saved list still works.'); }
  };

  const downloadList = async () => {
    flash('Downloading the Wi-Fi list…');
    try {
      const payload = pendingUpdate || (await fetchSnapshot());
      if (!payload) { flash('Download failed. Is this device online?'); return; }
      const okChecksum = await verifySnapshot(payload);
      if (!okChecksum) { flash('That download did not pass its safety check. Your old list is kept.'); return; }
      const stored = applySnapshot(payload);
      flash('Wi-Fi list saved. ' + stored.spots.length + ' spots. It works offline.');
      speak('WiFi list saved. ' + stored.spots.length + ' spots, works offline.');
    } catch { flash('Download failed. Your old list is kept.'); }
  };

  // ----- live radius read (online only; offline the snapshot carries us) -----
  const fetchNearby = async (p) => {
    if (!p || !navigator.onLine) return;
    try {
      const res = await fetch('/api/venus-wifi/spots?lat=' + p.lat + '&lng=' + p.lng + '&radiusKm=' + DEFAULT_RADIUS_KM, { cache: 'no-store' });
      if (!res.ok) { setConnected(false); return; }
      const data = await res.json();
      if (data?.ok && Array.isArray(data.spots)) {
        setLiveSpots(data.spots);
        setConnected(true);
      } else setConnected(false);
    } catch { setConnected(false); /* offline: the downloaded list carries us */ }
  };

  // Auto-scan (Merlin, Dec 24 2026): the page checks this device on
  // its own — connection kind and speed the device will share, plus a
  // fresh look at the mapped free Wi-Fi around the current position.
  // It runs when the page opens, every AUTO_SCAN_MS, whenever the
  // connection changes, and when the page comes back into view.
  const autoScan = () => {
    setDevice(readDeviceConnection(window.navigator));
    setLastChecked(new Date());
    const p = posRef.current;
    if (p) fetchNearby({ lat: p.lat, lng: p.lon });
  };
  const autoScanRef = useRef(autoScan);
  autoScanRef.current = autoScan;

  useEffect(() => {
    autoScanRef.current();
    const id = setInterval(() => autoScanRef.current(), AUTO_SCAN_MS);
    const onChange = () => autoScanRef.current();
    const onVisible = () => { if (!document.hidden) autoScanRef.current(); };
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    document.addEventListener('visibilitychange', onVisible);
    const conn = window.navigator.connection;
    if (conn && conn.addEventListener) conn.addEventListener('change', onChange);
    return () => {
      clearInterval(id);
      window.removeEventListener('online', onChange);
      window.removeEventListener('offline', onChange);
      document.removeEventListener('visibilitychange', onVisible);
      if (conn && conn.removeEventListener) conn.removeEventListener('change', onChange);
    };
  }, []);

  // Load saved waypoints + the offline snapshot from this device
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('venus-waypoints');
      if (raw) setWaypoints(JSON.parse(raw));
    } catch { /* fresh vault */ }
    let stored = null;
    try {
      const rawSnap = window.localStorage.getItem(SNAPSHOT_KEY);
      if (rawSnap) { stored = JSON.parse(rawSnap); setSnapshot(stored); }
    } catch { /* no snapshot yet */ }
    setReady(true);
    // Auto-scan starts location too, when the master toggle allows it.
    startGPS(true);
    // Monthly refresh: if the stored list is over a month old (or there
    // is none), quietly check for a newer one whenever we are online.
    if (navigator.onLine && (!stored || snapshotIsStale(stored.savedAt))) {
      checkForUpdate(true);
    }
    return () => {
      if (watchId.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem('venus-waypoints', JSON.stringify(waypoints)); } catch { /* ignore */ }
  }, [waypoints, ready]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => { setToast(''); }, 2400);
    return () => clearTimeout(id);
  }, [toast]);

  // Device compass heading while guiding (permission asked on GUIDE tap)
  useEffect(() => {
    if (!guide) return undefined;
    const onOrient = (e) => {
      if (typeof e.webkitCompassHeading === 'number') setHeading(e.webkitCompassHeading);
      else if (typeof e.alpha === 'number' && e.absolute) setHeading((360 - e.alpha) % 360);
    };
    window.addEventListener('deviceorientation', onOrient, true);
    return () => window.removeEventListener('deviceorientation', onOrient, true);
  }, [guide]);

  // Procedural radar map — fully local, no tile servers. Plots the user's
  // own waypoints and the collective free-WiFi spots from the same fix.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let w = 0, h = 0;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      canvas.width = w; canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize);

    const gridStars = Array.from({ length: 160 }, () => ({
      x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 1.5,
      tw: Math.random() * Math.PI * 2, cyan: Math.random() > 0.8,
    }));
    let t = 0;

    // local flat projection around the user position
    const project = (p, center, scale) => {
      const dx = (p.lon - center.lon) * Math.cos((center.lat * Math.PI) / 180) * 111.32;
      const dy = (p.lat - center.lat) * 110.57;
      return [w / 2 + dx * scale, h / 2 - dy * scale];
    };

    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);
      // starfield
      for (const st of gridStars) {
        st.tw += 0.02;
        const a = 0.25 + Math.abs(Math.sin(st.tw)) * 0.55;
        ctx.fillStyle = st.cyan
          ? 'rgba(0,243,255,' + a.toFixed(2) + ')'
          : 'rgba(150,150,200,' + (a * 0.6).toFixed(2) + ')';
        ctx.fillRect(st.x * w, st.y * h, st.s, st.s);
      }
      const { pos: p, waypoints: wps, dest: d, route: r, spots, guide: g, zoomIdx: zi, heading: hd } = stateRef.current;
      const cx = w / 2, cy = h / 2;
      // radar rings
      ctx.strokeStyle = 'rgba(0,243,255,0.25)';
      ctx.lineWidth = 1;
      const maxR = Math.min(w, h) * 0.44;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath(); ctx.arc(cx, cy, (maxR * i) / 3, 0, Math.PI * 2); ctx.stroke();
      }
      // crosshair
      ctx.beginPath(); ctx.moveTo(cx - maxR, cy); ctx.lineTo(cx + maxR, cy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - maxR); ctx.lineTo(cx, cy + maxR); ctx.stroke();
      // sweep
      const sa = t * 0.9;
      const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(sa) * maxR, cy + Math.sin(sa) * maxR);
      grad.addColorStop(0, 'rgba(0,243,255,0.35)');
      grad.addColorStop(1, 'rgba(0,243,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(sa) * maxR, cy + Math.sin(sa) * maxR); ctx.stroke();

      const center = p || { lat: 0, lon: 0 };
      const scale = MAP_ZOOMS[clampZoomIndex(zi)]; // px per km, zoom orbs
      // true map grid with coordinate labels at the edges
      const stepKm = gridStepKm(scale);
      const kmPerDegLat = 110.57;
      const kmPerDegLng = 111.32 * Math.cos((center.lat * Math.PI) / 180);
      ctx.strokeStyle = 'rgba(0,243,255,0.10)';
      ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(159,216,232,0.75)';
      ctx.font = '10px Courier New, monospace';
      const latStep = stepKm / kmPerDegLat;
      const firstLat = Math.ceil((center.lat - (h / 2 / scale) / kmPerDegLat) / latStep) * latStep;
      for (let la = firstLat; la <= center.lat + (h / 2 / scale) / kmPerDegLat; la += latStep) {
        const [, y] = project({ lat: la, lon: center.lon }, center, scale);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        ctx.fillText(Math.abs(la).toFixed(3) + (la >= 0 ? ' N' : ' S'), 6, y - 3);
      }
      const lngStep = stepKm / Math.max(1, kmPerDegLng);
      const firstLng = Math.ceil((center.lon - (w / 2 / scale) / Math.max(1, kmPerDegLng)) / lngStep) * lngStep;
      for (let lo = firstLng; lo <= center.lon + (w / 2 / scale) / Math.max(1, kmPerDegLng); lo += lngStep) {
        const [x] = project({ lat: center.lat, lon: lo }, center, scale);
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        ctx.fillText(Math.abs(lo).toFixed(3) + (lo >= 0 ? ' E' : ' W'), x + 3, h - 6);
      }
      // north arrow
      ctx.save();
      ctx.translate(w - 84, 34);
      ctx.fillStyle = '#aef7ff';
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(6, 8); ctx.lineTo(0, 3); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.font = 'bold 12px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('N', 0, 24);
      ctx.restore();
      ctx.textAlign = 'left';
      // true scale bar
      const bar = scaleBar(scale);
      const barX = w - 16 - bar.px;
      const barY = h - 18;
      ctx.fillStyle = 'rgba(7,7,15,0.75)';
      ctx.fillRect(barX - 6, barY - 16, bar.px + 12, 24);
      ctx.strokeStyle = '#aef7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(barX, barY - 4); ctx.lineTo(barX, barY);
      ctx.lineTo(barX + bar.px, barY); ctx.lineTo(barX + bar.px, barY - 4);
      ctx.stroke();
      ctx.fillStyle = '#aef7ff';
      ctx.font = '11px Courier New, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bar.label, barX + bar.px / 2, barY - 7);
      ctx.textAlign = 'left';
      // route
      if (r && p) {
        const [x2, y2] = project(r.to, center, scale);
        ctx.strokeStyle = '#00f2ff';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
      }
      // guidance line to the chosen hotspot
      if (g && p) {
        const [gx, gy] = project({ lat: g.lat, lon: g.lng }, center, scale);
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 7]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(gx, gy); ctx.stroke();
        ctx.setLineDash([]);
        const gKm = havKm(p, g);
        ctx.fillStyle = '#ff7aa8';
        ctx.font = 'bold 12px Courier New, monospace';
        ctx.fillText(formatDistance(gKm), (cx + gx) / 2 + 8, (cy + gy) / 2 - 6);
      }
      // collective free-WiFi spots (diamonds)
      const pins = [];
      for (const s of spots || []) {
        const pt = { lat: s.lat, lon: s.lng };
        const [x, y] = project(pt, center, scale);
        if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue;
        const isGuide = g && g.name === s.ssid && Math.abs(g.lat - s.lat) < 1e-9 && Math.abs(g.lng - s.lng) < 1e-9;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = isGuide ? '#ff0055' : 'rgba(57,255,20,0.9)';
        const sz = isGuide ? 8 : 5;
        ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
        ctx.restore();
        ctx.fillStyle = isGuide ? '#ff0055' : '#b6ffb0';
        ctx.font = '11px Courier New, monospace';
        const distLabel = p ? '  ' + formatDistance(havKm(p, pt)) : '';
        ctx.fillText(String(s.ssid).slice(0, 16) + distLabel, x + 12, y + 4);
        pins.push({ x, y, spot: s });
      }
      pinsRef.current = pins;
      // waypoints
      for (const wp of wps) {
        const [x, y] = project(wp, center, scale);
        if (x < -40 || x > w + 40 || y < -40 || y > h + 40) continue;
        const isDest = d && d.id === wp.id;
        ctx.fillStyle = isDest ? '#ff0055' : 'rgba(0,243,255,0.9)';
        ctx.beginPath(); ctx.arc(x, y, isDest ? 9 : 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isDest ? '#ff0055' : '#9fd8e8';
        ctx.font = '11px Courier New, monospace';
        ctx.fillText(wp.name.slice(0, 16), x + 12, y + 4);
      }
      // user marker
      if (p) {
        if (p.accuracy) {
          const accPx = Math.max(10, (p.accuracy / 1000) * scale);
          ctx.fillStyle = 'rgba(57,255,20,0.10)';
          ctx.strokeStyle = 'rgba(57,255,20,0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(cx, cy, accPx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        const faceDeg = hd != null ? hd : p.heading;
        if (faceDeg != null && Number.isFinite(faceDeg)) {
          const a = ((faceDeg - 90) * Math.PI) / 180;
          ctx.fillStyle = 'rgba(57,255,20,0.28)';
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, 44, a - 0.42, a + 0.42);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#39ff14';
        ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(57,255,20,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 12 + Math.sin(t * 3) * 3, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#666';
        ctx.font = '12px Courier New, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Location is off', cx, cy);
        ctx.textAlign = 'left';
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);

  const startGPS = async (auto) => {
    if (!navigator.geolocation) { if (!auto) flash('This device cannot share its location'); return; }
    if (gpsOn && !auto) {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
      hadFixRef.current = false;
      setGpsOn(false);
      setPos(null);
      flash('Location turned off');
      return;
    }
    // The onboarding location toggle is the master switch (Merlin, 2026-10-29).
    const prefs = await fetchDevicePrefs(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.access_token || null;
      } catch { return null; }
    });
    if (!prefs[LOCATION_ENABLED_KEY]) {
      if (!auto) {
        flash('Location is off. Turn it on in Device Controls.');
        speak('Location is turned off. Turn it on in Device Controls to log spots.');
      }
      return;
    }
    if (watchId.current != null) return; // already watching
    if (!auto) { flash('Finding your location…'); speak('Finding your location.'); }
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const fix = {
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          accuracy: p.coords.accuracy ?? null,
          altitude: p.coords.altitude ?? null,
          speed: p.coords.speed ?? null,
          heading: p.coords.heading ?? null,
          at: p.timestamp || Date.now(),
        };
        if (!hadFixRef.current) {
          hadFixRef.current = true;
          fetchNearby({ lat: fix.lat, lng: fix.lon });
        }
        setPos(fix);
        setGpsOn(true);
        setGpsDenied(false);
        flash('Location found');
        autoScanRef.current();
      },
      (err) => {
        if (err && err.code === 1) { setGpsDenied(true); if (!auto) flash('Location was not allowed'); }
        else if (!auto) flash('Could not find your location');
        if (!auto) speak('Could not find your location.');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
  };

  // ----- guidance -----
  const startGuide = async (target) => {
    // iOS asks for compass permission from a user gesture — this tap is it.
    try {
      if (typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
        await window.DeviceOrientationEvent.requestPermission();
      }
    } catch { /* compass stays text-only; bearing still shown */ }
    setGuide(target);
    arrivedRef.current = '';
    if (posRef.current) {
      const km = havKm(posRef.current, target);
      setZoomIdx(fitZoomIndex(km));
    }
    if (!gpsOn) flash('Turn on location to start guidance');
    else flash('Guiding you to ' + target.name);
    speak('Guiding to ' + target.name + '.');
  };

  const scanVault = () => {
    const q = query.trim().toLowerCase();
    if (!q) { flash('Type a name to search first'); return; }
    const spotHit = allSpots.find((s) => String(s.ssid).toLowerCase().includes(q));
    if (spotHit) {
      startGuide({ name: spotHit.ssid, lat: spotHit.lat, lng: spotHit.lng });
      return;
    }
    const hit = waypoints.find((wp) => wp.name.toLowerCase().includes(q));
    if (hit) {
      setDest(hit);
      setRoute(null);
      flash('Found ' + hit.name);
      speak('Found ' + hit.name + '.');
    } else {
      flash('No match. You can save this place below.');
      speak('No match found.');
    }
  };

  const startVoice = () => {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) { flash('Voice search is not available on this device'); return; }
    try {
      const rec = new Rec();
      rec.lang = 'en-US';
      speak('Listening.');
      rec.onresult = (e) => {
        const text = e.results[0][0].transcript;
        setQuery(text);
        setTimeout(() => { document.getElementById('vw-scan-btn')?.click(); }, 300);
      };
      rec.onerror = () => flash('Voice search did not work');
      rec.start();
    } catch { flash('Voice search did not work'); }
  };

  // ----- contribute: log a free open network at this position -----
  const logSpot = async () => {
    if (!pos) { flash('Turn on location first'); return; }
    if (!logSsid.trim()) { flash('Type the network name first'); return; }
    if (!logFree) { flash('Tick the box to say it is free first'); return; }
    if (!navigator.onLine) { flash('No connection. Spots are shared when you are back online.'); return; }
    const token = await authToken();
    if (!token) { flash('Sign in to add to the map'); return; }
    setLogging(true);
    try {
      const res = await fetch('/api/venus-wifi/spots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          ssid: logSsid.trim(),
          lat: pos.lat,
          lng: pos.lon,
          openFree: true,
          note: logNote.trim() || undefined,
          source: 'manual',
          accuracyM: pos.accuracy ?? undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        flash(data.merged
          ? 'Already on the shared map. Your confirmation counts.'
          : 'Logged on the shared map at ' + formatCoordinates(pos.lat, pos.lon) + '. Thank you.');
        speak(data.merged ? 'Already mapped. Your confirmation counts.' : 'Spot added to the map.');
        setLogSsid('');
        setLogNote('');
        setLogFree(false);
        fetchNearby({ lat: pos.lat, lng: pos.lon });
      } else if (res.status === 503) {
        flash('The map is not connected yet. Try again soon.');
      } else {
        flash(data?.error || 'Could not save that spot');
      }
    } catch { flash('Could not save that spot'); }
    setLogging(false);
  };

  // ----- "still here" confirm -----
  const confirmSpot = async (spot) => {
    if (!spot.id) { flash('Download the latest list to confirm spots'); return; }
    if (!navigator.onLine) { flash('No connection. Confirm when you are back online.'); return; }
    const token = await authToken();
    if (!token) { flash('Sign in to confirm a spot'); return; }
    try {
      const res = await fetch('/api/venus-wifi/spots/' + spot.id + '/confirm', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        flash('Confirmed. Still here.');
        speak('Confirmed. Still here.');
        setLiveSpots((rows) => rows.map((r) => (r.id === spot.id ? { ...r, ...data.spot } : r)));
      } else {
        flash(data?.error || 'Could not confirm that spot');
      }
    } catch { flash('Could not confirm that spot'); }
  };

  // ----- personal waypoints (this device only) -----
  const saveWaypoint = () => {
    const name = wpName.trim() || query.trim();
    if (!pos) { flash('Turn on location first'); return; }
    if (!name) { flash('Name this place first'); return; }
    const wp = { id: uid(), name, lat: pos.lat, lon: pos.lon };
    setWaypoints((w) => [...w, wp]);
    setWpName('');
    flash('Saved ' + name);
  };

  const lockRoute = (wp) => {
    if (!pos) { flash('Turn on location first'); return; }
    setDest(wp);
    setRoute({ to: wp });
    const km = havKm(pos, wp);
    const b = bearDeg(pos, wp);
    flash('Route set. ' + formatDistance(km) + ' heading ' + compassPoint(b));
    speak('Route set. ' + km.toFixed(1) + ' kilometers heading ' + compassPoint(b) + '.');
  };

  const clearRoute = () => { setRoute(null); setDest(null); flash('Route cleared'); };
  const deleteWp = (id) => {
    setWaypoints((w) => w.filter((x) => x.id !== id));
    if (dest && dest.id === id) { setDest(null); setRoute(null); }
  };

  // Arrival: announce once when guidance reaches the hotspot.
  useEffect(() => {
    if (!guide || !pos) return;
    const km = havKm(pos, guide);
    const key = guide.name + '|' + guide.lat + '|' + guide.lng;
    if (guidanceBand(km) === 'arrived' && arrivedRef.current !== key) {
      arrivedRef.current = key;
      flash('You are here. Look for ' + guide.name + ' in your Wi-Fi list.');
      speak('You have arrived. Look for ' + guide.name + ' in your Wi-Fi list.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide, pos]);

  // Tap a pin on the map to guide to that hotspot.
  const onMapTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let best = null;
    let bestD = 36;
    for (const pin of pinsRef.current) {
      const d = Math.hypot(pin.x - x, pin.y - y);
      if (d < bestD) { bestD = d; best = pin; }
    }
    if (best) startGuide({ name: best.spot.ssid, lat: best.spot.lat, lng: best.spot.lng });
  };

  // ----- derived display data -----
  const origin = pos ? { lat: pos.lat, lng: pos.lon } : null;
  const nearSpots = origin
    ? spotsWithinRadius(allSpots, origin, DEFAULT_RADIUS_KM)
    : withDistances(allSpots, null).sort((a, b) => String(a.ssid).localeCompare(String(b.ssid)));
  const nearest = origin && nearSpots.length ? nearSpots[0] : null;
  const showProximity = nearest && nearest.distanceKm <= 0.25 && !(guide && guide.name === nearest.ssid);

  const fitMap = () => {
    if (guide && pos) setZoomIdx(fitZoomIndex(havKm(pos, guide)));
    else if (nearest) setZoomIdx(fitZoomIndex(nearest.distanceKm));
    else setZoomIdx(DEFAULT_ZOOM_INDEX);
  };


  const guideData = (() => {
    if (!guide) return null;
    if (!origin) return { ...guide, distanceKm: null, bearing: null, rel: null };
    const distanceKm = havKm(origin, guide);
    const bearing = bearDeg(origin, guide);
    const rel = heading != null ? (bearing - heading + 360) % 360 : bearing;
    return { ...guide, distanceKm, bearing, rel };
  })();

  const readout = () => {
    if (!pos) return ['Location is off', 'Turn it on to see free Wi-Fi near you'];
    const lines = [formatCoordinates(pos.lat, pos.lon)];
    const acc = gpsAccuracyWords(pos.accuracy);
    if (acc) lines.push(acc);
    if (pos.speed != null && pos.speed > 0.5) {
      lines.push('Moving at ' + Math.round(pos.speed * 3.6) + ' km an hour' +
        (pos.heading != null ? ', heading ' + compassPoint(pos.heading) : ''));
    } else lines.push('Location is on');
    if (guideData && guideData.distanceKm != null) {
      lines.push('Guiding to ' + String(guideData.name).slice(0, 22));
      lines.push(formatDistance(guideData.distanceKm) + ' away, heading ' + compassPoint(guideData.bearing));
    } else if (route && route.to) {
      const km = havKm(pos, route.to);
      const b = bearDeg(pos, route.to);
      lines.push('Going to ' + route.to.name.slice(0, 22));
      lines.push(formatDistance(km) + ' away, heading ' + compassPoint(b));
    } else if (nearest) {
      lines.push('Nearest free Wi-Fi: ' + String(nearest.ssid).slice(0, 20));
      lines.push(formatDistance(nearest.distanceKm) + ' away');
    }
    return lines;
  };

  return (
    <>
    <main className="vw-root">
      <style>{CSS}</style>
      <div className="vw-scan" aria-hidden="true" />

      <header className="vw-head">
        <h1>Venus Wi-Fi</h1>
        <div className="vw-status" aria-live="polite">{status}</div>
      </header>

      <div className="vw-dash">
        <div className="vw-search">
          <input id="vw-search" type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') scanVault(); }}
            placeholder="Search saved places and free Wi-Fi" aria-label="Search saved places and free Wi-Fi spots" />
          <button className="vw-btn pink" onClick={startVoice} aria-label="Search by voice" title="Search by voice"><MicIcon size={17} /></button>
          <button id="vw-scan-btn" className="vw-btn" onClick={scanVault}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><RadarIcon size={15} />Search</span></button>
        </div>
        <button className="vw-btn wide" onClick={startGPS}>
          {gpsOn ? (<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><SatelliteIcon size={16} />Turn off location</span>) : (<span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><SatelliteIcon size={16} />Turn on location</span>)}
        </button>
      </div>

      <section className="vw-device" aria-label="Your device right now">
        <h2>Your device right now</h2>
        {(device ? device.lines : ['Checking this device…']).map((l, i) => <p key={i}>{l}</p>)}
        <p className="vw-checked">
          {lastChecked ? 'Last checked ' + lastChecked.toLocaleTimeString() + '. ' : ''}
          This page checks on its own every 20 seconds, and whenever your connection changes.
        </p>
        <button className="vw-btn small" onClick={() => autoScanRef.current()}>Check again now</button>
      </section>

      {pendingUpdate && (
        <div className="vw-banner update" role="status">
          <span>A newer Wi-Fi list is available with {pendingUpdate.spots.length} spots.</span>
          <button className="vw-btn small" onClick={downloadList}>Download update</button>
        </div>
      )}
      {!pendingUpdate && snapshot && snapshotIsStale(snapshot.savedAt) && (
        <div className="vw-banner update" role="status">
          <span>Your saved Wi-Fi list is over a month old.</span>
          <button className="vw-btn small" onClick={() => checkForUpdate(false)}>Check for update</button>
        </div>
      )}
      {showProximity && (
        <div className="vw-banner" role="status">
          <span>Free Wi-Fi nearby: {nearest.ssid}, {formatDistance(nearest.distanceKm)} away</span>
          <button className="vw-btn small" onClick={() => startGuide({ name: nearest.ssid, lat: nearest.lat, lng: nearest.lng })}>Guide</button>
        </div>
      )}

      <div className="vw-mapwrap">
        <canvas ref={canvasRef} onClick={onMapTap} aria-label="Map of free Wi-Fi and saved places around you. Tap a spot to get guidance." />
        <div className="vw-maptools" aria-label="Map zoom">
          <button onClick={() => setZoomIdx((i) => clampZoomIndex(i + 1))} aria-label="Zoom in">+</button>
          <button onClick={() => setZoomIdx((i) => clampZoomIndex(i - 1))} aria-label="Zoom out">−</button>
          <button className="vw-fit" onClick={fitMap} aria-label="Fit the map to your target">FIT</button>
        </div>
        <div className="vw-readout" aria-live="polite">
          {readout().map((l, i) => <div key={i}>{l}</div>)}
          {route && <button className="vw-btn pink" style={{ marginTop: 8 }} onClick={clearRoute}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><EraseIcon size={14} />Clear route</span></button>}
        </div>
      </div>

      {guide && guideData && (
        <section className="vw-guide" aria-label={'Guidance to ' + guideData.name}>
          <button className="vw-btn pink small" style={{ alignSelf: 'flex-end' }} onClick={() => setGuide(null)}>Close guidance</button>
          <div className="vw-gname">{guideData.name}</div>
          {guideData.distanceKm != null ? (
            <>
              <div className="vw-arrow" style={{ transform: 'rotate(' + guideData.rel.toFixed(0) + 'deg)' }} aria-hidden="true">▲</div>
              <div className="vw-gdist">{formatDistance(guideData.distanceKm)}</div>
              <div className="vw-gturn">{heading != null ? turnWords(guideData.rel) : 'Head ' + compassPoint(guideData.bearing)}</div>
              <div className="vw-geta">{walkingEtaWords(guideData.distanceKm)}</div>
              <div className="vw-gbear">
                Head {compassPoint(guideData.bearing)}, about {guideData.bearing.toFixed(0)} degrees on a compass.
                {heading == null ? ' The arrow points from north. Allow compass access and it will turn with you.' : ' The arrow turns with you.'}
              </div>
              <div className="vw-gcoords">{formatCoordinates(guideData.lat, guideData.lng)}</div>
              <a className="vw-btn" href={mapsDirectionsUrl(guideData.lat, guideData.lng)} target="_blank" rel="noreferrer">
                Open in Maps
              </a>
            </>
          ) : (
            <div className="vw-gbear">Turn on location above to see how far this spot is and which way to walk. It is on your downloaded list, so this works with no connection.</div>
          )}
        </section>
      )}

      <div className="vw-panel">
        <section aria-label="Free WiFi near you">
          <h3>Free Wi-Fi near you</h3>
          <p className="vw-empty" style={{ margin: '0 0 8px' }}>
            {snapshot
              ? 'Saved list on this device: ' + snapshot.spots.length + ' spots, saved ' + new Date(snapshot.savedAt).toLocaleDateString() + '. A fresh copy is offered about once a month. Reading it never needs a connection.'
              : 'No saved list on this device yet. Download it once and this page works with no connection at all, spots, distances and guidance included.'}
          </p>
          {connected === true && (
            <p className="vw-empty vw-conn" style={{ margin: '0 0 8px' }}>
              Shared map connected. Hotspots people log, with their coordinates, appear here for everyone.
            </p>
          )}
          {connected === false && (
            <p className="vw-empty" style={{ margin: '0 0 8px' }}>
              Shared map not reached right now. Your downloaded list below still works.
            </p>
          )}
          <button className="vw-btn wide" onClick={downloadList} style={{ marginBottom: 10 }}>
            {snapshot ? 'Download the latest Wi-Fi list' : 'Download the Wi-Fi list'}
          </button>
          {nearSpots.length === 0 && (
            <p className="vw-empty">
              {origin
                ? 'No free Wi-Fi has been mapped within ' + DEFAULT_RADIUS_KM + ' km yet. Be the first to add one below.'
                : 'Turn on location to see the spots around you, nearest first. Or download the list and read it offline.'}
            </p>
          )}
          {nearSpots.map((s) => (
            <div className="vw-spot" key={spotKey(s)}>
              <div className="vw-spot-top">
                <span>{String(s.ssid).slice(0, 30)}</span>
                <span className="vw-dist">{s.distanceKm != null ? formatDistance(s.distanceKm) : '—'}</span>
              </div>
              {s.note ? <div className="vw-note">{s.note}</div> : null}
              <div className="vw-meta">
                {formatCoordinates(s.lat, s.lng)}
                {s.accuracyM ? ' · ' + gpsAccuracyWords(s.accuracyM) : ''}
              </div>
              <div className="vw-meta">
                Last confirmed {agoText(s.lastConfirmed)}, confirmed {s.confirmations ?? 1} times{s.id ? '' : ', from your downloaded list'}
              </div>
              <div className="vw-actions">
                <button className="vw-btn small" onClick={() => startGuide({ name: s.ssid, lat: s.lat, lng: s.lng })}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><RouteIcon size={13} />Guide</span>
                </button>
                {s.id ? (
                  <button className="vw-btn small" onClick={() => confirmSpot(s)}>Still here ✓</button>
                ) : null}
                <a className="vw-btn small" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                  href={mapsDirectionsUrl(s.lat, s.lng)} target="_blank" rel="noreferrer">Maps</a>
              </div>
            </div>
          ))}
          <p className="vw-empty" style={{ marginTop: 8 }}>
            Spots nobody has confirmed for 12 months drop off the map. Nearby alerts appear while this page is open. A web page cannot watch in the background.
          </p>
        </section>

        <section aria-label="Log a free WiFi spot">
          <h3>Add free Wi-Fi here</h3>
          <p className="vw-empty" style={{ margin: '0 0 8px' }}>
            On a free network with no password right now? Add it here and everyone can find it when they are out of data.
            Your location is only taken when you add a spot, and only to place that network on the map. Who added it is never shown.
          </p>
          {gpsDenied ? (
            <p className="vw-empty">Location is off, so new spots cannot be placed right now. You can still read the downloaded list and walk to spots.</p>
          ) : (
            <div className="vw-form">
              {pos && (
                <p className="vw-empty" style={{ margin: 0 }}>
                  Logged at {formatCoordinates(pos.lat, pos.lon)}
                  {gpsAccuracyWords(pos.accuracy) ? '. ' + gpsAccuracyWords(pos.accuracy) + '.' : '.'}
                </p>
              )}
              <input type="text" value={logSsid} onChange={(e) => setLogSsid(e.target.value)}
                placeholder="Network name, exactly as it shows on your phone" aria-label="Network name" maxLength={64} />
              <input type="text" value={logNote} onChange={(e) => setLogNote(e.target.value)}
                placeholder="Note if you like, for example library lobby" aria-label="Spot note" maxLength={280} />
              <label className="vw-check">
                <input type="checkbox" checked={logFree} onChange={(e) => setLogFree(e.target.checked)} />
                <span>This network is free and needs no password.</span>
              </label>
              <button className="vw-btn wide" onClick={logSpot} disabled={logging || !pos}>
                {pos ? (logging ? 'Adding…' : 'Add this spot for everyone') : 'Turn on location first, a spot needs its place on the map'}
              </button>
            </div>
          )}
        </section>

        <section aria-label="Your saved places">
          <h3>Your saved places</h3>
          {waypoints.length === 0 && <p className="vw-empty">Nothing saved yet. Turn on location, name a place, and save it.</p>}
          {waypoints.map((wp) => (
            <div className="vw-wp" key={wp.id}>
              <span>{wp.name.slice(0, 20)}</span>
              <span style={{ display: 'flex', gap: 4 }}>
                <button onClick={() => lockRoute(wp)}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><RouteIcon size={13} />Route</span></button>
                <button className="vw-del" onClick={() => deleteWp(wp.id)} aria-label={'Delete ' + wp.name}>✕</button>
              </span>
            </div>
          ))}
          <div className="vw-addbar">
            <input value={wpName} onChange={(e) => setWpName(e.target.value)}
              placeholder="Name this place" aria-label="Name this place" maxLength={30} />
            <button className="vw-btn" onClick={saveWaypoint}><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><PinIcon size={14} />Save</span></button>
          </div>
          <p className="vw-empty" style={{ marginTop: 8 }}>
            Your saved places live on this device only. The shared Wi-Fi map above is downloaded to this device too, so it works with no connection.
          </p>
        </section>
      </div>

      {toast && <div className="vw-toast" role="status">{toast}</div>}
    </main>
    {/* Safari bottom-bar clearance: blank space under the console */}
    <div aria-hidden="true" className="player-clear" />
    </>
  );
}
