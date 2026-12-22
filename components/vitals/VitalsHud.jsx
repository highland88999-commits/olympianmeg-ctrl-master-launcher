'use client';
// components/vitals/VitalsHud.jsx — the universal health / shield /
// stamina HUD (Merlin Dec 21 2026). Mounted once in the root
// layout so every realm shows the same bars; hidden on tool /
// commerce / account pages where there is no player body.
// Top-centre, pointer-events none, below the social banners —
// never overlaps the corner orbs or the joystick band.
// Also the regen heartbeat: ticks the vitals store 4x/s.
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useVitals, tickPlayerVitals } from '@/lib/vitals/store';
import { vitalsSummary } from '@/lib/vitals/vitals';
import { loadSoulControlState, furyWindowCount, starsFor } from '@/lib/soul-control/population';
import { useBackpack } from '@/lib/backpack/store';
import { getPowerups } from '@/lib/powerups/store';
import { activePowerups } from '@/lib/powerups/powerups';

const HIDDEN_PREFIXES = [
  '/store', '/wallet', '/profile', '/settings', '/checkout', '/cart',
  '/admin', '/login', '/signup', '/auth', '/request-billboard',
  '/ad-spaces', '/privacy', '/terms', '/how', '/b2b', '/affiliates',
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
  const [powerups, setPowerups] = useState(null);
  const [weapon, setWeapon] = useState(null);
  const [heat, setHeat] = useState({ window: 0, stars: 0 });
  useEffect(() => {
    const onStats = (e) => setWeapon(e.detail || null);
    window.addEventListener('olympus:combat-stats', onStats);
    const readHeat = () => { try { const st = loadSoulControlState(); setHeat({ window: furyWindowCount(st), stars: starsFor(st) }); } catch {} };
    readHeat(); try { setPowerups(getPowerups()); } catch {}
    const id = setInterval(() => { readHeat(); try { setPowerups(getPowerups()); } catch {} }, 1000);
    return () => { window.removeEventListener('olympus:combat-stats', onStats); clearInterval(id); };
  }, []);
  const hidden = HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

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

  if (hidden) return null;
  const s = vitalsSummary(vitals);
  return (
    <div
      data-testid="vitals-hud"
      aria-label={`Health ${Math.ceil(s.hp)} of ${s.maxHp}, shield ${Math.ceil(s.shield)} of ${s.maxShield}, stamina ${Math.ceil(s.stamina)} of ${s.maxStamina}`}
      style={{
        position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
        left: '50%', transform: 'translateX(-50%)',
        width: 'min(242px, 62vw)', zIndex: 60, pointerEvents: 'none',
        background: 'rgba(4,10,18,0.55)', border: '1px solid rgba(140,200,255,0.25)',
        borderRadius: 10, padding: '5px 8px', display: 'flex', flexDirection: 'column', gap: 3,
      }}
    >
      {/* Kill/soul heat ABOVE the stats, centred (Merlin Dec 21):
          stars (500-kill cycle) + Fury window count /40. */}
      <div style={{ fontSize: 9, fontWeight: 900, letterSpacing: 1, textAlign: 'center', color: heat.window >= 40 ? '#ff5a1e' : '#ffb37a', textShadow: '0 1px 2px #000' }}>
        {'★'.repeat(heat.stars)}{'☆'.repeat(Math.max(0, 5 - heat.stars))} SOUL HEAT {heat.window}/40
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
