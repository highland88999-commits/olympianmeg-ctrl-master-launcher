"use client";
// MultiverseWorld — the walkable seeded-world mode of the Hitchhiker's
// Guide (Merlin, Dec 29 2026). One unified program: the seed in the URL
// grows the whole populated world (lib/world-engine/multiverse.js) and
// the link IS the distribution — anyone opening it walks the same world.
// Seed gallery: signed-in accounts sync across devices via
// /api/hitchhiker/seeds (device gallery merges in on first
// sync); guests / table-not-yet keep device-only, labelled.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  generateMultiverseWorld, mintMultiverseSeed, normalizeSeed, worldSharePath,
  stepAgents, applyAttack, heightAt, WATER_LEVEL,
} from '../../lib/world-engine/multiverse.js';
import {
  sanitizeSeedGallery, mergeSeedGalleries, upsertSeed, removeSeed,
} from '../../lib/world-engine/seed-gallery.js';
import { createWorldScene } from './world3d.js';

const GALLERY_KEY = 'hitchhiker-world-gallery';

async function getToken() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch { return null; }
}

async function seedsApi(method, body) {
  const token = await getToken();
  if (!token) return null;
  const res = await fetch('/api/hitchhiker/seeds', {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return res.ok && data && Array.isArray(data.seeds) ? sanitizeSeedGallery(data.seeds) : null;
}
const ACCENT = '#00ff88';

function Orb({ label, size = 68, accent = ACCENT, onClick, children, style }) {
  return (
    <button
      type="button" aria-label={label} onClick={onClick}
      className="rounded-full font-bold tracking-widest uppercase active:scale-95 touch-none flex flex-col items-center justify-center"
      style={{
        width: size, height: size, flex: 'none', fontSize: 10,
        border: `2px solid ${accent}`, color: accent,
        background: 'rgba(2,10,8,0.72)', ...style,
      }}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export default function MultiverseWorld({ seed, onSeed, onExit }) {
  const world = useMemo(() => generateMultiverseWorld(seed), [seed]);
  const canvasRef = useRef(null);
  const playerRef = useRef({ x: world.spawn.x, z: world.spawn.z });
  const yawRef = useRef(0);
  const pitchRef = useRef(0.32);
  const keysRef = useRef({});
  const joyRef = useRef({ x: 0, y: 0 });
  const agentsRef = useRef({});
  const attackRef = useRef(0);
  const [playerHealth, setPlayerHealth] = useState(100);
  const healthRef = useRef(100);
  const [notice, setNotice] = useState('');
  const [gallery, setGallery] = useState([]);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [synced, setSynced] = useState(false);
  const [seedDraft, setSeedDraft] = useState(seed);
  const [infoOpen, setInfoOpen] = useState(true);
  const [foesDown, setFoesDown] = useState(0);

  useEffect(() => { setSeedDraft(seed); }, [seed]);
  useEffect(() => {
    if (!infoOpen) return undefined;
    const id = setTimeout(() => setInfoOpen(false), 7000);
    return () => clearTimeout(id);
  }, [infoOpen]);

  useEffect(() => {
    let alive = true;
    let device = [];
    try {
      device = sanitizeSeedGallery(JSON.parse(window.localStorage.getItem(GALLERY_KEY) || '[]'));
    } catch { device = []; }
    const next = upsertSeed(device, seed, world.name);
    setGallery(next);
    try { window.localStorage.setItem(GALLERY_KEY, JSON.stringify(next)); } catch {}
    // Cross-device: merge device gallery into the account (first
    // sync migrates it), account result wins and caches locally.
    seedsApi('POST', { seeds: next }).then((account) => {
      if (!alive) return;
      if (account) {
        const merged = mergeSeedGalleries(next, account);
        setGallery(merged);
        setSynced(true);
        try { window.localStorage.setItem(GALLERY_KEY, JSON.stringify(merged)); } catch {}
      } else setSynced(false);
    }).catch(() => { if (alive) setSynced(false); });
    return () => { alive = false; };
  }, [seed, world.name]);

  async function saveSeed(entrySeed, name) {
    const next = upsertSeed(gallery, entrySeed, name || '');
    setGallery(next);
    try { window.localStorage.setItem(GALLERY_KEY, JSON.stringify(next)); } catch {}
    const account = await seedsApi('PUT', { seed: entrySeed, name: name || '' }).catch(() => null);
    if (account) { setGallery(mergeSeedGalleries(next, account)); setSynced(true); }
  }

  async function deleteSeed(entrySeed) {
    const next = removeSeed(gallery, entrySeed);
    setGallery(next);
    try { window.localStorage.setItem(GALLERY_KEY, JSON.stringify(next)); } catch {}
    const account = await seedsApi('DELETE', { seed: entrySeed }).catch(() => null);
    if (account) { setGallery(account); setSynced(true); }
  }

  async function shareSeed(entrySeed) {
    const url = `${window.location.origin}${worldSharePath(entrySeed)}`;
    try {
      if (navigator.share) { await navigator.share({ title: entrySeed, text: `Walk this world: ${entrySeed}`, url }); setNotice('Shared — the link carries the whole world.'); return; }
      throw new Error('no share sheet');
    } catch {
      try { await navigator.clipboard.writeText(url); setNotice('Link copied — anyone opening it walks this exact world.'); }
      catch { setNotice(url); }
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    playerRef.current = { x: world.spawn.x, z: world.spawn.z };
    agentsRef.current = {};
    healthRef.current = 100;
    setPlayerHealth(100);
    setFoesDown(0);
    const view = createWorldScene(canvas, world);
    let raf = 0;
    let last = performance.now();
    const resize = () => view.resize(canvas.clientWidth, canvas.clientHeight);
    resize();
    window.addEventListener('resize', resize);
    const down = (e) => { keysRef.current[e.key.toLowerCase()] = true; };
    const up = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const k = keysRef.current;
      let mx = joyRef.current.x;
      let mz = joyRef.current.y;
      if (k.w || k.arrowup) mz -= 1;
      if (k.s || k.arrowdown) mz += 1;
      if (k.a || k.arrowleft) mx -= 1;
      if (k.d || k.arrowright) mx += 1;
      const len = Math.hypot(mx, mz);
      if (len > 0.05) {
        const p = playerRef.current;
        const wet = heightAt(world, p.x, p.z) <= WATER_LEVEL ? 0.5 : 1;
        const speed = 11 * wet * Math.min(1, len);
        const sin = Math.sin(yawRef.current); const cos = Math.cos(yawRef.current);
        // mz -1 = forward (away from camera), mx +1 = right.
        p.x += ((sin * -mz) + (cos * mx)) / (len || 1) * speed * dt;
        p.z += ((cos * -mz) + (-sin * mx)) / (len || 1) * speed * dt;
      }
      const stepped = stepAgents(world, agentsRef.current, playerRef.current, dt, Math.random);
      agentsRef.current = stepped.state;
      if (attackRef.current > 0) {
        attackRef.current = 0;
        const res = applyAttack(world, agentsRef.current, playerRef.current);
        agentsRef.current = res.state;
        const downed = res.hit.filter((h) => h.down).length;
        if (downed) setFoesDown((n) => n + downed);
        if (res.hit.length) setNotice(res.hit.map((h) => (h.down ? `${h.name} is down` : `${h.name} hit — ${h.health} health left`)).join(' · '));
        else setNotice('No foe in reach — get closer.');
      }
      if (stepped.playerDamage > 0 && healthRef.current > 0) {
        healthRef.current = Math.max(0, healthRef.current - stepped.playerDamage);
        setPlayerHealth(healthRef.current);
        if (healthRef.current <= 0) {
          setNotice('You were brought down — waking at the settlement.');
          playerRef.current = { x: world.spawn.x, z: world.spawn.z };
          healthRef.current = 100;
          setPlayerHealth(100);
        }
      }
      view.sync(playerRef.current, yawRef.current, pitchRef.current, agentsRef.current);
      view.render(dt);
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      view.dispose();
    };
  }, [world]);

  // Drag on the scene to look around; the look stays where you leave it.
  const lookRef = useRef(null);
  function onLookDown(e) { lookRef.current = { x: e.clientX, y: e.clientY }; }
  function onLookMove(e) {
    if (!lookRef.current) return;
    yawRef.current -= (e.clientX - lookRef.current.x) * 0.005;
    pitchRef.current = Math.min(1.1, Math.max(0.05, pitchRef.current + (e.clientY - lookRef.current.y) * 0.004));
    lookRef.current = { x: e.clientX, y: e.clientY };
  }
  function onLookUp() { lookRef.current = null; }

  // Joystick orb: drag from centre.
  const joyBaseRef = useRef(null);
  function onJoy(e) {
    const el = joyBaseRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    const cl = Math.min(1, len);
    joyRef.current = { x: (dx / len) * cl, y: (dy / len) * cl };
  }

  async function share() {
    const url = `${window.location.origin}${worldSharePath(seed)}`;
    try {
      if (navigator.share) { await navigator.share({ title: world.name, text: `Walk this world: ${seed}`, url }); setNotice('Shared — the link carries the whole world.'); return; }
      throw new Error('no share sheet');
    } catch {
      try { await navigator.clipboard.writeText(url); setNotice('Link copied — anyone opening it walks this exact world.'); }
      catch { setNotice(url); }
    }
  }

  const c = world.counts;
  return (
    <div className="relative w-full h-[100dvh] bg-black text-cyan-100 overflow-hidden select-none">
      <canvas
        ref={canvasRef} className="absolute inset-0 w-full h-full touch-none"
        aria-label={`Walkable seeded world ${seed}`}
        onPointerDown={onLookDown} onPointerMove={onLookMove}
        onPointerUp={onLookUp} onPointerCancel={onLookUp} onPointerLeave={onLookUp}
      />

      <div className="absolute top-0 left-0 right-0 pt-8 px-20 text-center pointer-events-none">
        <h1 className="text-lg md:text-2xl font-bold tracking-[0.25em] uppercase" style={{ color: ACCENT }}>
          {world.name}
        </h1>
        <p className="text-[11px] tracking-[0.25em] uppercase text-zinc-200 mt-1">
          Seed {seed} · same seed, same world
        </p>
        <div className="mx-auto mt-2 w-44 h-3 rounded-full border border-white/40 bg-black/60 overflow-hidden" aria-label={`Your health ${playerHealth} of 100`}>
          <div style={{ width: `${playerHealth}%`, height: '100%', background: playerHealth > 55 ? '#35e065' : playerHealth > 28 ? '#ffb02e' : '#ff4040' }} />
        </div>
        <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-1">Your health {playerHealth}/100</p>
      </div>

      {infoOpen ? (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-36 w-[min(92vw,560px)] text-center rounded-2xl px-5 py-3" style={{ background: 'rgba(2,10,8,0.78)', border: `1px solid ${ACCENT}55` }} role="status">
          <p className="text-[11px] tracking-widest uppercase text-zinc-100">
            {c.landmasses} landmasses · {c.settlements} settlements ({world.settlements.map((s) => s.name).join(', ')}) · {c.roads} roads · {c.buildings} buildings
          </p>
          <p className="text-[11px] tracking-widest uppercase text-zinc-100 mt-1">
            {c.friendlies} friendlies · {c.foes} foes{foesDown ? ` (${foesDown} down)` : ''} · {c.animals} animals · {c.flora} trees &amp; rocks
          </p>
          <p className="text-[10px] tracking-[0.2em] uppercase mt-1" style={{ color: ACCENT }}>
            Drag to look · stick or WASD to walk · no walls anywhere
          </p>
          {notice ? <p className="text-[11px] text-amber-200 mt-1">{notice}</p> : null}
        </div>
      ) : null}

      {galleryOpen ? (
        <div className="absolute right-3 top-32 w-[min(78vw,300px)] rounded-2xl px-4 py-3" style={{ background: 'rgba(2,10,8,0.88)', border: `1px solid ${ACCENT}55` }}>
          <p className="text-[11px] font-bold tracking-widest uppercase" style={{ color: ACCENT }}>Your worlds</p>
          {synced
            ? <p className="text-[10px] text-zinc-300 mt-0.5">Saved to your account — same worlds on every device. Share a link to distribute a world.</p>
            : <p className="text-[10px] text-zinc-300 mt-0.5">Saved on this device. Sign in and your worlds follow you to every device.</p>}
          <div className="flex gap-2 mt-2">
            <input
              value={seedDraft} onChange={(e) => setSeedDraft(e.target.value)}
              aria-label="World seed" placeholder="Type a seed"
              className="flex-1 min-w-0 rounded-full bg-black/70 border border-white/30 px-3 py-2 text-xs text-white"
            />
            <button type="button" className="rounded-full border px-3 text-[11px] font-bold uppercase tracking-widest" style={{ borderColor: ACCENT, color: ACCENT }}
              onClick={() => { onSeed(normalizeSeed(seedDraft)); setGalleryOpen(false); }}>
              Go
            </button>
          </div>
          <button type="button" className="mt-2 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest" style={{ borderColor: '#ffd166', color: '#ffd166' }}
            onClick={() => saveSeed(seed, world.name)}>
            Save this world
          </button>
          <ul className="mt-2 max-h-56 overflow-y-auto">
            {gallery.map((g) => (
              <li key={g.seed} className="flex items-center gap-2 py-1">
                <button type="button" className="flex-1 min-w-0 text-left text-xs py-1.5 text-zinc-100" onClick={() => { onSeed(g.seed); setGalleryOpen(false); }}>
                  {g.name ? `${g.name} · ` : ''}{g.seed}{g.seed === seed ? ' — here now' : ''}
                </button>
                <button type="button" aria-label={`Share ${g.seed}`} className="rounded-full border px-2 py-1 text-[10px] font-bold uppercase tracking-widest" style={{ borderColor: ACCENT, color: ACCENT }} onClick={() => shareSeed(g.seed)}>Share</button>
                <button type="button" aria-label={`Delete ${g.seed}`} className="rounded-full border border-red-400 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-red-300" onClick={() => deleteSeed(g.seed)}>Delete</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Left: move stick (plain circle). Right: action orbs. Top corners: mode + info. */}
      <div
        ref={joyBaseRef}
        role="application" aria-label="Move stick — drag to walk"
        className="absolute left-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] rounded-full touch-none flex items-center justify-center"
        style={{ width: 118, height: 118, border: `2px solid ${ACCENT}`, background: 'rgba(2,10,8,0.55)', color: ACCENT }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onJoy(e); }}
        onPointerMove={(e) => { if (e.buttons) onJoy(e); }}
        onPointerUp={() => { joyRef.current = { x: 0, y: 0 }; }}
        onPointerCancel={() => { joyRef.current = { x: 0, y: 0 }; }}
      >
        <span className="text-[10px] font-bold tracking-widest uppercase pointer-events-none">Move</span>
      </div>

      <div className="absolute right-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3">
        <Orb label="Attack" size={84} accent="#ff5d5d" onClick={() => { attackRef.current = 1; }} />
        <div className="flex gap-3">
          <Orb label="New world" size={68} accent="#66e0ff" onClick={() => onSeed(mintMultiverseSeed())} />
          <Orb label="Share" size={68} accent="#ff8dff" onClick={share} />
        </div>
        <Orb label="Worlds" size={60} accent="#ffd166" onClick={() => setGalleryOpen((o) => !o)} />
      </div>

      <div className="absolute left-4 top-8 flex flex-col gap-3">
        <Orb label="Hole" size={60} accent="#b388ff" onClick={onExit} />
      </div>
      <div className="absolute right-4 top-8">
        <Orb label="Info" size={60} onClick={() => setInfoOpen(true)}>
          <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>i</span>
        </Orb>
      </div>
    </div>
  );
}
