// components/combat/AttackOrbCombat.jsx — THE universal ATTACK orb
// + Enyo COD-style combat buttons (Merlin, Dec 15, 2026 19:23 +
// 19:43 — "I want those call of duty style controls living inside
// the orb to be a universal thing"). One component every realm
// mounts; the host realm owns targeting/damage and passes its
// cluster anchor (bottom/right offsets) so the set coexists with
// that realm's own orbs. State lives in useCombatMode.js; numbers
// in lib/combat/core.js.
//
// The set mirrors Enyo's touch layout (app/enyo/page.jsx): AIM 64
// tap-toggle ADS, FIRE 80 hold bottom-right, left FIRE 64 faded in
// while ADS, JUMP / RELOAD / SWAP 56. No grenade/crouch orb — Enyo
// has neither. Every orb is the plain circle OrbButton (press glow
// included); ATTACK wears the equipped weapon class's delivered
// face art (lib/alien-predator/wraps.js), JUMP/FIRE/SWAP wear their
// shared function faces, AIM/RELOAD are plain labels (no face in
// the catalog — graphics checked first, none invented).
//
// Layout (390 px phone, zero overlaps): combat off — ATTACK 72 at
// right 16 / bottom 96 (the prime slot), the mode column stacks
// above it. Combat on — FIRE takes the prime slot, AIM sits left
// of it, JUMP/RELOAD/SWAP row above, ATTACK shrinks to 56 above
// the row as the toggle-out; the mode column and the zombies
// FIRE/EXIT orbs stand down (the page owns that). RELOAD only
// renders when the weapon spends ammo — no dead buttons.

import { useEffect } from 'react';
import OrbButton from '@/components/world/OrbButton';
import { HUD_RIGHT } from '@/lib/world/hud-layout';

const RED = '#ff2a1e';
const GOLD = '#d4af37';
const CYAN = '#00e5ff';

const RETICLE_GLYPH = { crosshair: '+', chevron: '∧', dot: '•' };

export default function AttackOrbCombat({
  bottom = 96,
  right = 16,
  combatOn = false,
  aiming = false,
  profile = null,
  facePath = null,
  mag = 0,
  magSize = 12,
  reloading = false,
  hitFlash = 0,
  damagePop = null,
  canSwap = false,
  onToggleCombat,
  onAimDown,
  onAimUp,
  onAimCancel,
  onFireDown,
  onFireUp,
  onJump,
  onReload,
  onSwap,
  saber = null,
  onSaberAbility,
  // Target lock (Merlin Dec 23 2026): lock snapshot from
  // useCombatMode ({id,name,distanceM,screen,miss}) + tap.
  lock = null,
  onLockTap,
  // Secondary weapon (Merlin, Dec 27 2026): {label:'CHAIN'|'GAZE',
  // name, gaze:{remaining,limit,retryInMs,ready,label}|null}
  // when chain/head is active, else null — orb only then.
  // Gaze limit Dec 28: 10 uses / rolling 10 min, face shows it.
  secondary = null,
  onSecondaryFire,
  showPill = true,
  // Realms whose ControlsCore already owns the JUMP orb pass
  // showJump={false} — one JUMP orb, never two (Merlin Dec 21).
  showJump = true,
}) {
  const spendsAmmo = !profile || profile.spendsAmmo;
  // Stats top-centre in BOTH states: publish weapon/ammo to the
  // universal VitalsHud block (health/shield/stamina/attack there).
  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent('olympus:combat-stats', { detail: {
        name: (profile && profile.name) || 'Street blaster',
        dmg: profile ? Math.round(profile.damage) : 0,
        ammo: spendsAmmo ? `${mag}/${magSize}` : null,
        reloading,
      } }));
    } catch {}
  });
  const weaponName = (profile && profile.name) || 'Street blaster';
  const reticle = RETICLE_GLYPH[(profile && profile.reticle) || 'crosshair'] || '+';
  const flash = Math.max(0, Math.min(1, hitFlash || 0));

  if (!combatOn) {
    return (
      <OrbButton
        ariaLabel={`Attack — open combat buttons (${weaponName})`}
        title={`ATTACK — ${weaponName}`}
        accent={RED}
        size={HUD_RIGHT.attack.size}
        art={facePath || undefined}
        onClick={onToggleCombat}
        style={{ position: 'absolute', right: HUD_RIGHT.attack.right, top: HUD_RIGHT.attack.top, zIndex: 30 }}
      >
        {/* Label only (Dec 17, 2026): the reticle glyph beside the word
            overflowed the art pill (nowrap, maxWidth 92%) and
            ATTACK clipped. The face art is the icon; the word
            alone fits the 72 px orb with room to spare. */}
        <span style={{ fontSize: 8, letterSpacing: 0, lineHeight: 1, whiteSpace: 'nowrap' }}>ATTACK</span>
      </OrbButton>
    );
  }

  return (
    <>
      {/* Reticle — centre, hit marker X flash on a landed hit. */}
      <div
        aria-hidden="true"
        data-testid="combat-reticle"
        data-hit-flash={flash > 0.05 ? 'true' : undefined}
        className="pointer-events-none absolute z-20"
        style={{
          left: '50%', top: '50%',
          transform: `translate(-50%, -50%) scale(${1 + flash * 0.55})`,
          color: flash > 0.05 ? '#ff6a3c' : (lock && lock.id ? GOLD : CYAN),
          fontSize: 20 + flash * 12,
          fontWeight: 800,
          lineHeight: 1,
          textShadow: flash > 0.05
            ? '0 0 12px rgba(255,106,60,0.95)'
            : '0 1px 4px rgba(0,0,0,0.9)',
        }}
      >
        {flash > 0.05 ? '✕' : reticle}
      </div>

      {/* Target-lock bracket — corner frame on the locked
          target's chest + name/distance, from the host frame
          projection. Hides when the target is behind camera;
          the LOCK orb still names it. */}
      {lock && lock.id && lock.screen && lock.screen.visible && (
        <div
          aria-hidden="true"
          data-testid="target-lock-bracket"
          className="pointer-events-none absolute z-20"
          style={{
            left: `${lock.screen.x * 100}%`, top: `${lock.screen.y * 100}%`,
            transform: 'translate(-50%, -50%)',
            width: 54, height: 54,
          }}
        >
          {[
            { left: 0, top: 0, borderLeft: `3px solid ${GOLD}`, borderTop: `3px solid ${GOLD}` },
            { right: 0, top: 0, borderRight: `3px solid ${GOLD}`, borderTop: `3px solid ${GOLD}` },
            { left: 0, bottom: 0, borderLeft: `3px solid ${GOLD}`, borderBottom: `3px solid ${GOLD}` },
            { right: 0, bottom: 0, borderRight: `3px solid ${GOLD}`, borderBottom: `3px solid ${GOLD}` },
          ].map((s, i) => (
            <span key={i} style={{ position: 'absolute', width: 16, height: 16, ...s }} />
          ))}
          <span style={{
            position: 'absolute', left: '50%', top: '100%', transform: 'translateX(-50%)',
            marginTop: 4, whiteSpace: 'nowrap', color: GOLD, fontSize: 11,
            fontWeight: 800, letterSpacing: 0.5, textShadow: '0 1px 4px rgba(0,0,0,0.95)',
          }}>
            {lock.name} · {Math.round(lock.distanceM)}m
          </span>
        </div>
      )}

      {/* Damage number — pops above the reticle on a landed hit,
          gold + bigger on a kill. Pointer-transparent, clear of
          the reticle glyph itself. */}
      {damagePop && (
        <div
          aria-hidden="true"
          data-testid="combat-damage-pop"
          className="pointer-events-none absolute z-20"
          style={{
            left: '50%', top: 'calc(50% - 54px)',
            transform: 'translateX(-50%)',
            color: damagePop.killed ? GOLD : '#ffffff',
            fontSize: damagePop.killed ? 26 : 20,
            fontWeight: 900, lineHeight: 1,
            textShadow: '0 2px 6px rgba(0,0,0,0.95), 0 0 14px rgba(255,106,60,0.55)',
          }}
        >
          {damagePop.amount}{damagePop.killed ? ' ✕' : ''}
        </div>
      )}

      {/* Weapon + ammo pill — above the cluster, clear of the
          zombies pill and the stick. */}

      {/* Saber stamina = universal stamina bar (top-centre stats). */}

      {/* Saber ability orbs — the crystal style's three signature
          moves, left of the ATTACK toggle-out, cooldown seconds
          on the face while recharging. 44 px on a 52 pitch ending
          8 px clear of ATTACK (Merlin Dec 28 footage: 48/54
          visually touched ATTACK and covered the enemy banner;
          smallest tappable footprint, scene centre clear — slot
          math + no-overlap proof in lib/world/hud-layout.js). */}
      {saber && saber.abilities.map((a, i) => (
        <OrbButton
          key={a.id}
          ariaLabel={`${a.label} ability${a.readyInMs > 0 ? `, ready in ${Math.ceil(a.readyInMs / 1000)} seconds` : ''}`}
          accent={a.readyInMs > 0 ? '#5a5a66' : GOLD}
          active={a.readyInMs <= 0}
          size={HUD_RIGHT.saber.size}
          onPointerDown={() => onSaberAbility && onSaberAbility(a.id)}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: HUD_RIGHT.attack.right + HUD_RIGHT.attack.size + HUD_RIGHT.saber.gap + i * HUD_RIGHT.saber.pitch, top: HUD_RIGHT.saber.top, zIndex: 30 }}
        >
          <span style={{ fontSize: 8, letterSpacing: 0, whiteSpace: 'nowrap' }}>{a.readyInMs > 0 ? `${Math.ceil(a.readyInMs / 1000)}s` : a.label}</span>
        </OrbButton>
      ))}

      {/* One FIRE only (Merlin Dec 21): no duplicate left FIRE. */}
      {/* AIM — tap-toggle ADS (Enyo law): press engages at once,
          release flips the latch; tap again to leave ADS. */}
      <OrbButton
        ariaLabel={saber ? (aiming ? 'Lower saber guard' : 'Raise saber guard — block and deflect') : (aiming ? 'Stop aiming' : 'Aim down sights')}
        aria-pressed={aiming}
        accent={aiming ? GOLD : CYAN}
        active={aiming}
        size={HUD_RIGHT.aim.size}
        onPointerDown={onAimDown}
        onPointerUp={onAimUp}
        onPointerCancel={onAimCancel}
        onClick={(e) => e.preventDefault()}
        style={{ position: 'absolute', right: HUD_RIGHT.aim.right, bottom: HUD_RIGHT.aim.bottom, zIndex: 30 }}
      >
        <span style={{ fontSize: 12 }}>{saber ? 'GUARD' : 'AIM'}</span>
      </OrbButton>

      {/* FIRE — hold to keep firing on the weapon's own beat. */}
      <OrbButton
        ariaLabel={`Fire ${weaponName}`}
        accent={RED}
        size={HUD_RIGHT.fire.size}
        fn="fire"
        onPointerDown={onFireDown}
        onPointerUp={onFireUp}
        onPointerCancel={onFireUp}
        onClick={(e) => e.preventDefault()}
        style={{ position: 'absolute', right: HUD_RIGHT.fire.right, bottom: HUD_RIGHT.fire.bottom, zIndex: 30 }}
      >
        <span style={{ fontSize: 11 }}>FIRE</span>
      </OrbButton>

      {/* SECONDARY FIRE — only while the Flaming Chain or
          Medusa's Head is the active secondary weapon. Plain
          circle orb left of AIM, no overlap (hud-layout). */}
      {secondary && (
        <OrbButton
          ariaLabel={secondary.label === 'CHAIN'
            ? 'Secondary fire — throw the Flaming Chain, tap again to pull and burn'
            : secondary.gaze && !secondary.gaze.ready
              ? `Medusa's gaze spent — 10 uses per 10 minutes${secondary.gaze.source === 'device' ? ' on this device only' : ' on your account'}, next gaze in ${secondary.gaze.label}`
              : `Secondary fire — Medusa's gaze, petrifies foes in front of you${secondary.gaze ? `, ${secondary.gaze.remaining} of ${secondary.gaze.limit} uses left${secondary.gaze.source === 'device' ? ' (this device only — sign in and the limit follows your account)' : ' on your account'}` : ''}`}
          accent={secondary.label === 'CHAIN' ? '#ff6a3c'
            : secondary.gaze && !secondary.gaze.ready ? '#5a5a66' : '#7ee787'}
          active={secondary.label !== 'CHAIN' && !!(secondary.gaze && secondary.gaze.ready)}
          size={HUD_RIGHT.secondary.size}
          onPointerDown={() => onSecondaryFire && onSecondaryFire()}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: HUD_RIGHT.secondary.right, bottom: HUD_RIGHT.secondary.bottom, zIndex: 30 }}
        >
          {/* GAZE face tells the truth (Merlin Dec 28): uses
              left '7/10' under the word, the '9:32' cooldown
              at zero. Account limit when signed in; the
              aria label says "this device only" when the
              device fallback is what is enforcing it.
              CHAIN face unchanged. */}
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.15 }}>
            <span style={{ fontSize: 10, letterSpacing: 0.4, whiteSpace: 'nowrap' }}>{secondary.label}</span>
            {secondary.gaze && (
              <span style={{ fontSize: 9, letterSpacing: 0.4, whiteSpace: 'nowrap', opacity: 0.9 }}>
                {secondary.gaze.label}
              </span>
            )}
          </span>
        </OrbButton>
      )}

      {/* JUMP bottom-right (Merlin Dec 21 night); RELOAD / SWAP rest above FIRE between PACK and JUMP. RELOAD only when the weapon
          spends ammo; SWAP only when the pack holds a weapon. */}
      {showJump && (
        <OrbButton
          ariaLabel="Jump"
          accent={CYAN}
          size={56}
          fn="jump"
          onPointerDown={onJump}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: HUD_RIGHT.jump.right, bottom: HUD_RIGHT.jump.bottom, zIndex: 30 }}
        >
          <span style={{ fontSize: 9 }}>JUMP</span>
        </OrbButton>
      )}
      {spendsAmmo && (
        <OrbButton
          ariaLabel={reloading ? 'Reloading' : 'Reload'}
          accent={reloading ? GOLD : CYAN}
          size={56}
          onPointerDown={onReload}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: HUD_RIGHT.reload.right, bottom: HUD_RIGHT.reload.bottom, zIndex: 30 }}
        >
          <span style={{ fontSize: 9 }}>{reloading ? '···' : 'RELOAD'}</span>
        </OrbButton>
      )}
      {canSwap && (
        <OrbButton
          ariaLabel="Swap weapon"
          accent={CYAN}
          size={56}
          fn="weapon"
          onPointerDown={onSwap}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: HUD_RIGHT.swap.right, bottom: HUD_RIGHT.swap.bottom, zIndex: 30 }}
        >
          <span style={{ fontSize: 9 }}>SWAP</span>
        </OrbButton>
      )}

      {/* LOCK — target lock (Merlin Dec 23 2026): tap acquires
          the target you are looking at, tap again cycles, tap
          past the last releases. Plain circle orb, inner
          column above GRAPPLE. Shows the locked name/distance
          or NO TARGET briefly when nothing is lockable. */}
      <OrbButton
        ariaLabel={lock && lock.id
          ? `Locked on ${lock.name}, ${Math.round(lock.distanceM)} metres. Tap to cycle target, tap past the last to release`
          : 'Target lock — lock onto the target you are looking at'}
        aria-pressed={!!(lock && lock.id)}
        accent={lock && lock.id ? GOLD : CYAN}
        active={!!(lock && lock.id)}
        size={HUD_RIGHT.lock.size}
        onPointerDown={() => onLockTap && onLockTap()}
        onClick={(e) => e.preventDefault()}
        style={{ position: 'absolute', right: HUD_RIGHT.lock.right, bottom: HUD_RIGHT.lock.bottom, zIndex: 30 }}
      >
        <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>◎</span>
        <span style={{ fontSize: 8, letterSpacing: 0.4, whiteSpace: 'nowrap' }}>
          {lock && lock.id ? `${Math.round(lock.distanceM)}m` : (lock && lock.miss ? 'NO TARGET' : 'LOCK')}
        </span>
      </OrbButton>

      {/* ATTACK toggle-out — clicking again leaves combat mode and
          clears every aim/fire latch (the page owns the clearing). */}
      <OrbButton
        ariaLabel="Leave combat mode"
        title={`ATTACK — ${weaponName} (tap to leave combat)`}
        accent={RED}
        active
        size={HUD_RIGHT.attack.size}
        art={facePath || undefined}
        onClick={onToggleCombat}
        style={{ position: 'absolute', right: HUD_RIGHT.attack.right, top: HUD_RIGHT.attack.top, zIndex: 30 }}
      >
        <span style={{ fontSize: 8, letterSpacing: 0.4, lineHeight: 1, whiteSpace: 'nowrap' }}>ATTACK</span>
      </OrbButton>
    </>
  );
}
