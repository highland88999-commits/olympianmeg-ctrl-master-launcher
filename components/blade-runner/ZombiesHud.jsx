// components/blade-runner/ZombiesHud.jsx — the ZOMBIES mode HUD:
// health / shield / points / wave / remaining in one bottom-centre
// pill (clear of the left stick, the right orb column and the
// top-right fullscreen orb), the plain circle FIRE orb, the exit
// orb, and the game-over panel with restart / exit orbs. Circle
// orbs only — no rectangles under the game screen.
//
// Delivered art (Dec 12, 2026) worn here: wave / fast-wave banner
// behind the pill, points-counter plate behind the points, results
// panel behind game over, sliced horn icons beside horn counts,
// sliced orb faces on the exit (return-to-base) and again (wave)
// orbs. Every art background rides under a dark overlay so text
// stays readable; a missing file leaves the dark plate, never white.

import { useEffect, useRef } from 'react';
import OrbButton from '@/components/world/OrbButton';
import { HORNS, HORN_KEYS } from '@/lib/blade-runner/zombies';
import { BRZ_HORN_ICONS, BRZ_ORB_FACES, wrapForSurface } from '@/lib/blade-runner/zombies-wraps';

function artBg(surfaceId, overlay = 'rgba(10, 8, 12, 0.78)') {
  const wrap = wrapForSurface(surfaceId);
  if (!wrap) return {};
  return {
    backgroundImage: `linear-gradient(${overlay}, ${overlay}), url(${wrap.path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

const RED = '#ff2a1e';
const GOLD = '#d4af37';

function Bar({ label, value, max, color }) {
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{ fontSize: 9, letterSpacing: 1, color: '#c9c2b2' }}>{label}</span>
      <span style={{ width: 34, height: 7, borderRadius: 4, background: 'rgba(255,255,255,0.14)', overflow: 'hidden', display: 'inline-block' }}>
        <span style={{ display: 'block', width: `${Math.round(frac * 100)}%`, height: '100%', background: color }} />
      </span>
      <span style={{ fontSize: 11, fontWeight: 700, color: '#f2ead8', minWidth: 22 }}>
        {value}{max ? `/${max}` : ''}
      </span>
    </span>
  );
}

export default function ZombiesHud({ hud, mode, onFire, onExit, onRestart, controlsHidden = false }) {
  // FIRE hold-to-repeat (Dec 15, 2026): press fires at once, holding
  // keeps firing on the gun's own cooldown beat; release / leave /
  // cancel stops it. The click that follows a pointer press is
  // swallowed so one press never fires twice; a keyboard click
  // (no pointer press before it) still fires once.
  const fireTimerRef = useRef(null);
  const pointerFiredAtRef = useRef(0);
  const stopFireRepeat = () => {
    if (fireTimerRef.current) {
      clearInterval(fireTimerRef.current);
      fireTimerRef.current = null;
    }
  };
  useEffect(() => stopFireRepeat, []);
  if (!hud) return null;
  const onFoot = mode === 'walk' && !controlsHidden;
  const startFireRepeat = () => {
    pointerFiredAtRef.current = Date.now();
    onFire();
    stopFireRepeat();
    fireTimerRef.current = setInterval(() => {
      pointerFiredAtRef.current = Date.now();
      onFire();
    }, 360);
  };
  const fireClick = () => {
    if (Date.now() - pointerFiredAtRef.current < 600) return;
    onFire();
  };
  const hornsHeld = HORN_KEYS.filter((k) => (hud.hornCounts[k] || 0) > 0);
  return (
    <>
      {/* Status pill — bottom centre, above nothing, below the orbs. */}
      <div
        data-testid="zombies-hud"
        className="pointer-events-none absolute z-30"
        style={{
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 8,
          width: 'min(430px, calc(100vw - 24px))',
          background: 'rgba(10, 8, 12, 0.82)',
          ...artBg(hud.fastRound ? 'brz-ui-fast-wave-banner' : 'brz-ui-wave-banner'),
          border: `1px solid ${hud.fastRound ? RED : 'rgba(212,175,55,0.55)'}`,
          borderRadius: 999,
          padding: '7px 16px 8px',
          textAlign: 'center',
          color: '#f2ead8',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'nowrap', alignItems: 'center', overflow: 'hidden' }}>
          <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: hud.fastRound ? RED : GOLD }}>
            {hud.phase === 'ended'
              ? 'GAME OVER'
              : hud.phase === 'intermission'
                ? `WAVE ${hud.round} CLEAR — NEXT IN ${hud.intermissionLeftS}s`
                : `WAVE ${hud.round}${hud.fastRound ? ' — FAST ONES' : ''} · ${hud.remaining} LEFT`}
          </span>
          <span
            style={{
              fontSize: 12, fontWeight: 800, borderRadius: 999, padding: '2px 10px',
              ...artBg('brz-ui-points-counter', 'rgba(16, 12, 4, 0.72)'),
            }}
          >
            {hud.points} PTS
          </span>
          <span style={{ fontSize: 11, color: '#c9c2b2' }}>
            {hud.presence === 'live' ? `co-op · ${hud.peers} here` : 'solo'}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'nowrap', marginTop: 3, overflow: 'hidden' }}>
          <Bar label="HP" value={hud.health} max={hud.maxHealth} color={hud.health > hud.maxHealth * 0.3 ? '#57c46b' : RED} />
          <Bar label="SHIELD" value={hud.shield} max={hud.maxShield} color="#3fa7c4" />
          <Bar label="STAM" value={hud.stamina} max={hud.maxStamina} color="#b57a1e" />
        </div>
        {(hud.notice || hornsHeld.length > 0) && (
          <div style={{ fontSize: 11, marginTop: 3, color: '#ffd27a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {hud.notice}
            {hud.notice && hornsHeld.length > 0 ? ' · ' : ''}
            {hornsHeld.map((k) => (
              <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, marginLeft: 6 }}>
                <img
                  src={BRZ_HORN_ICONS[k]}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  width={16}
                  height={16}
                  style={{ borderRadius: '50%', display: 'inline-block' }}
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
                {HORNS[k].name.replace('Horn of ', '')} ×{hud.hornCounts[k]}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* FIRE — plain circle orb, only while zombies are active and
          the player is on foot. Sits left of the ATTACK orb (Dec 15,
          2026); in combat mode this orb stands down and the combat
          FIRE takes over (controlsHidden). */}
      {hud.active && onFoot && (
        <OrbButton
          ariaLabel="Fire at the zombies"
          accent={RED}
          size={76}
          onClick={fireClick}
          onPointerDown={startFireRepeat}
          onPointerUp={stopFireRepeat}
          onPointerLeave={stopFireRepeat}
          onPointerCancel={stopFireRepeat}
          style={{ position: 'absolute', right: 100, bottom: 96, zIndex: 30 }}
        >
          <span aria-hidden="true" style={{ fontSize: 24, lineHeight: 1 }}>◎</span>
          <span style={{ fontSize: 10 }}>FIRE</span>
        </OrbButton>
      )}

      {/* Exit the mode — small circle above FIRE, same column. */}
      {hud.active && onFoot && (
        <OrbButton
          ariaLabel="Leave zombies mode"
          accent={GOLD}
          size={52}
          art={BRZ_ORB_FACES.base}
          onClick={onExit}
          style={{ position: 'absolute', right: 112, bottom: 184, zIndex: 30 }}
        />
      )}

      {/* Game over — results + restart / exit orbs. */}
      {hud.phase === 'ended' && (
        <div
          data-testid="zombies-game-over"
          className="absolute z-40"
          style={{
            left: '50%',
            top: '34%',
            transform: 'translate(-50%, -50%)',
            width: 'min(340px, calc(100vw - 32px))',
            background: 'rgba(12, 8, 12, 0.92)',
            ...artBg('brz-ui-results-panel', 'rgba(12, 8, 12, 0.82)'),
            border: `1px solid ${RED}`,
            borderRadius: 20,
            padding: '20px 18px 16px',
            textAlign: 'center',
            color: '#f2ead8',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3, color: RED }}>GAME OVER</div>
          <p style={{ fontSize: 13, marginTop: 8, color: '#e8dcc4' }}>
            You fell on wave {hud.round}. {hud.kills} zombies down, {hud.points} points.
            Your horns stay in your backpack.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginTop: 14 }}>
            <OrbButton ariaLabel="Restart zombies" accent={GOLD} size={68} art={BRZ_ORB_FACES.wave} onClick={onRestart} />
            <OrbButton ariaLabel="Leave zombies mode" accent={RED} size={68} art={BRZ_ORB_FACES.base} onClick={onExit} />
          </div>
        </div>
      )}
    </>
  );
}
