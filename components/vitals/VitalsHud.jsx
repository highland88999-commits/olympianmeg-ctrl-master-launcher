'use client';
// components/vitals/VitalsHud.jsx — the universal health / shield /
// stamina HUD (Merlin Dec 21 2026). Mounted once in the root
// layout so every realm shows the same bars; hidden on tool /
// commerce / account pages where there is no player body.
// Top-centre, pointer-events none, below the social banners —
// never overlaps the corner orbs or the joystick band.
// Also the regen heartbeat: ticks the vitals store 4x/s.
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useVitals, tickPlayerVitals } from '@/lib/vitals/store';
import { vitalsSummary } from '@/lib/vitals/vitals';
import { loadSoulControlState, furyWindowCount, starsFor } from '@/lib/soul-control/population';
import { useBackpack } from '@/lib/backpack/store';
import { getPowerups } from '@/lib/powerups/store';
import { activePowerups } from '@/lib/powerups/powerups';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { STATS_HUD_STORAGE_KEY, STATS_HUD_UI_STATE_KEY, parseStatsHud, sanitizeStatsHud } from '@/lib/world/universal-controls';
import { useElementalAttunement } from '@/lib/combat/elemental-attunement-store';
import { auraFor } from '@/lib/combat/elemental-attunement';

const HIDDEN_PREFIXES = [
  '/store', '/wallet', '/profile', '/settings', '/checkout', '/cart',
  '/admin', '/login', '/signup', '/auth', '/request-billboard',
  '/ad-spaces', '/privacy', '/terms', '/how', '/b2b', '/affiliates',
  // Non-3D programs: no motion/stats overlay (Merlin Dec 22 —
  // controls were overlaying Omega Comms).
  '/omega-comms', '/phone-home', '/music',
  // Browser's Castle is a tool page: the STATS orb sat on its
  // tab strip (Merlin Dec 25 2026 footage).
  '/browsers-castle',
  // Master World (Merlin Dec 26 18:40): STATS function hidden in
  // Master World ONLY — the exact route, never globally and never
  // the rest of /rem.
  '/rem/master-world',
  // Risk Mode (Merlin Dec 29 2026): STAT icon hidden in this
  // realm — no player body, no use for it here.
  '/risk-mode',
];

function Bar({ label, value, max, color, dim }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <span style={{ width: 52, fontSize: 8, fontWeight: 900, letterSpacing: 1, color, textAlign: 'right', textShadow: '0 1px 2px #000' }}>{label}</span>
      <div style={{ flex: 1, height: 7, background: 'rgba(0,0,0,0.72)', border: `1px solid ${color}88`, borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: dim ? `${color}66` : color, borderRadius: 3, transition: 'width 0.25s ease' }} />
      </div>
      <span style={{ width: 58, fontSize: 8, fontWeight: 700, color: '#e8f4ff', textShadow: '0 1px 2px #000' }}>
        {max > 0 ? `${Math.ceil(value)}/${max}` : '— mine one'}
      </span>
    </div>
  );
}

export default function VitalsHud() {
  const pathname = usePathname() || '/';
  const vitals = useVitals();
  const backpack = useBackpack();
  // Elemental attunement aura (Merlin, Dec 22 2026): travels
  // every world, so the stats panel wears it everywhere.
  const aura = auraFor(useElementalAttunement());
  const [powerups, setPowerups] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  useEffect(() => {
    const sources = new Set();
    const onPanel = (e) => {
      const src = (e.detail && e.detail.source) || 'panel';
      if (e.detail && e.detail.open) sources.add(src); else sources.delete(src);
      setPanelOpen(sources.size > 0);
    };
    window.addEventListener('olympus:panel-open', onPanel);
    return () => window.removeEventListener('olympus:panel-open', onPanel);
  }, []);
  const [weapon, setWeapon] = useState(null);
  const [heat, setHeat] = useState({ window: 0, stars: 0 });
  // Stats minimizable orb (Merlin Dec 21 2026): minimized = plain
  // circle STATS orb, click expands the current panel; the choice
  // persists on the device AND the account (/api/ui-state).
  const [statsMinimized, setStatsMinimized] = useState(false);
  useEffect(() => {
    try { setStatsMinimized(parseStatsHud(window.localStorage.getItem(STATS_HUD_STORAGE_KEY)).minimized); } catch {}
    let live = true;
    fetch('/api/ui-state', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const pref = j && j.preferences && j.preferences[STATS_HUD_UI_STATE_KEY];
        if (live && pref) setStatsMinimized(sanitizeStatsHud(pref).minimized);
      })
      .catch(() => {});
    return () => { live = false; };
  }, []);
  const toggleStats = () => {
    const next = !statsMinimized;
    setStatsMinimized(next);
    try { window.localStorage.setItem(STATS_HUD_STORAGE_KEY, JSON.stringify({ minimized: next })); } catch {}
    fetch('/api/ui-state', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferences: { [STATS_HUD_UI_STATE_KEY]: { minimized: next } } }),
    }).catch(() => {});
  };
  useEffect(() => {
    const onStats = (e) => setWeapon(e.detail || null);
    window.addEventListener('olympus:combat-stats', onStats);
    const readHeat = () => { try { const st = loadSoulControlState(); setHeat({ window: furyWindowCount(st), stars: starsFor(st) }); } catch {} };
    readHeat(); try { setPowerups(getPowerups()); } catch {}
    const id = setInterval(() => { readHeat(); try { setPowerups(getPowerups()); } catch {} }, 1000);
    return () => { window.removeEventListener('olympus:combat-stats', onStats); clearInterval(id); };
  }, []);
  const hidden = HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // Publish our bottom edge (Merlin Dec 28 phone footage: the
  // chain banner stack at top 118 painted over the STATS orb,
  // bottom 124). Realm banner stacks park below
  // var(--olympus-stats-bottom) instead of guessing our height —
  // minimized orb and expanded panel both measured live.
  const statsRef = useRef(null);
  useEffect(() => {
    const el = statsRef.current;
    if (!el || hidden || panelOpen) {
      document.documentElement.style.removeProperty('--olympus-stats-bottom');
      return undefined;
    }
    const publish = () => {
      const r = el.getBoundingClientRect();
      document.documentElement.style.setProperty(
        '--olympus-stats-bottom', `${Math.ceil(r.bottom)}px`);
    };
    publish();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(publish) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', publish);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', publish);
      document.documentElement.style.removeProperty('--olympus-stats-bottom');
    };
  }, [hidden, panelOpen, statsMinimized, weapon, aura, backpack, powerups]);

  useEffect(() => {
    if (hidden) return undefined;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      tickPlayerVitals(Math.min(1, (now - last) / 1000));
      last = now;
    }, 250);
    return () => clearInterval(id);
  }, [hidden]);

  if (hidden || panelOpen) return null; // panels own the screen; stats never paint over them (Dec 26 footage)
  const s = vitalsSummary(vitals);
  if (statsMinimized) {
    return (
      <div ref={statsRef} style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 72px)', left: '50%', transform: 'translateX(-50%)', zIndex: 60 }}>
        <OrbButton accent={aura ? aura.color : '#8cc8ff'} size={52} ariaLabel="Expand stats panel" onClick={toggleStats}>
          <OrbLabel>STATS</OrbLabel>
        </OrbButton>
      </div>
    );
  }
  return (
    <div
      ref={statsRef}
      data-testid="vitals-hud"
      aria-label={`Health ${Math.ceil(s.hp)} of ${s.maxHp}, shield ${Math.ceil(s.shield)} of ${s.maxShield}, stamina ${Math.ceil(s.stamina)} of ${s.maxStamina}`}
      style={{
        position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 72px)',
        left: '50%', transform: 'translateX(-50%)',
        // Narrowed clear of both orb columns at phone width
        // (lib/world/hud-layout.js statsWidthForViewport).
        width: 'min(224px, max(150px, calc(100vw - 176px)))', zIndex: 60, pointerEvents: 'auto',
        background: 'rgba(4,10,18,0.55)',
        border: `1px solid ${aura ? aura.color : 'rgba(140,200,255,0.25)'}`,
        boxShadow: aura ? `0 0 14px ${aura.color}66, 0 0 6px ${aura.color}44 inset` : 'none',
        borderRadius: 10, padding: '5px 8px', display: 'flex', flexDirection: 'column', gap: 3,
      }}
    >
      {/* Kill/soul heat ABOVE the stats, centred (Merlin Dec 21):
          stars (500-kill cycle) + Fury window count /40. */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 9, fontWeight: 900, letterSpacing: 1, textAlign: 'center', color: heat.window >= 40 ? '#ff5a1e' : '#ffb37a', textShadow: '0 1px 2px #000' }}>
          {'★'.repeat(heat.stars)}{'☆'.repeat(Math.max(0, 5 - heat.stars))} SOUL HEAT {heat.window}/40
        </div>
        <OrbButton accent="#8cc8ff" size={36} ariaLabel="Minimize stats to orb" onClick={toggleStats}>
          <OrbLabel>STATS</OrbLabel>
        </OrbButton>
      </div>
      <Bar label="HEALTH" value={s.hp} max={s.maxHp} color="#3dff8a" />
      <Bar label="SHIELD" value={s.shield} max={s.maxShield} color="#4dc9ff" />
      <Bar label={s.exhausted ? 'TIRED' : 'STAMINA'} value={s.stamina} max={s.maxStamina} color="#ffd76a" dim={s.exhausted} />
      {/* Stats visible attack open AND closed (Merlin Dec 21):
          attack, weapon, ammo always in the top-centre block. */}
      <div style={{ fontSize: 8, fontWeight: 900, letterSpacing: 1, color: '#ff8a7a', textAlign: 'center', textShadow: '0 1px 2px #000', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        ATTACK +{Math.round((s.attackMult - 1) * 100)}%
        {weapon ? ` · ${weapon.name} · ${weapon.dmg} dmg${weapon.ammo != null ? ` · ${weapon.ammo}` : ''}${weapon.reloading ? ' · RELOADING' : ''}` : ''}
      </div>
      {aura && (
        <div style={{ fontSize: 8, fontWeight: 900, letterSpacing: 1, color: aura.color, textAlign: 'center', textShadow: '0 1px 2px #000', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {aura.primary ? aura.primary.icon : ''} {aura.label.toUpperCase()}
          {aura.secondary ? ` ${aura.secondary.icon}` : ''}
        </div>
      )}
      {/* Stat objects (Merlin Dec 21): Ring of Power equipped/
          active + live timed powerups, inside the stats panel
          both combat states — rows wrap, never overlap orbs. */}
      {(() => {
        const rings = (backpack && backpack.items ? backpack.items : []).filter((i) => i.kind === 'ring');
        const active = activePowerups(powerups);
        if (!rings.length && !active.length) return null;
        return (
          <div style={{ fontSize: 8, fontWeight: 900, letterSpacing: 1, textAlign: 'center', textShadow: '0 1px 2px #000', lineHeight: 1.5 }}>
            {rings.map((r) => (
              <div key={r.uid || r.id} style={{ color: r.meta && r.meta.enabled ? '#ffd76a' : '#9fb6c9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                ◯ {r.name || 'Ring of Power'} · {r.meta && r.meta.enabled ? 'ACTIVE' : 'EQUIPPED'}
              </div>
            ))}
            {active.length > 0 && (
              <div style={{ color: '#b8ffd8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {active.map((a) => `${a.label} ${Math.ceil(a.remainingMs / 1000)}s`).join(' · ')}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
