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

import OrbButton from '@/components/world/OrbButton';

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
  showPill = true,
  // Realms whose ControlsCore already owns the JUMP orb pass
  // showJump={false} — one JUMP orb, never two (Merlin Dec 21).
  showJump = true,
}) {
  const spendsAmmo = !profile || profile.spendsAmmo;
  const weaponName = (profile && profile.name) || 'Street blaster';
  const reticle = RETICLE_GLYPH[(profile && profile.reticle) || 'crosshair'] || '+';
  const flash = Math.max(0, Math.min(1, hitFlash || 0));

  if (!combatOn) {
    return (
      <OrbButton
        ariaLabel={`Attack — open combat buttons (${weaponName})`}
        title={`ATTACK — ${weaponName}`}
        accent={RED}
        size={72}
        art={facePath || undefined}
        onClick={onToggleCombat}
        style={{ position: 'absolute', right, bottom, zIndex: 30 }}
      >
        {/* Label only (Dec 17, 2026): the reticle glyph beside the word
            overflowed the art pill (nowrap, maxWidth 92%) and
            ATTACK clipped. The face art is the icon; the word
            alone fits the 72 px orb with room to spare. */}
        <span style={{ fontSize: 10, letterSpacing: 0.5, lineHeight: 1, whiteSpace: 'nowrap' }}>ATTACK</span>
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
          color: flash > 0.05 ? '#ff6a3c' : CYAN,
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
      {showPill && (<div
        data-testid="combat-weapon-pill"
        className="pointer-events-none absolute z-30"
        style={{
          right, bottom: bottom + 228, maxWidth: 250,
          background: 'rgba(10, 8, 12, 0.82)',
          border: `1px solid ${aiming ? GOLD : 'rgba(0,229,255,0.5)'}`,
          borderRadius: 999, padding: '5px 14px',
          color: '#f2ead8', fontSize: 12, fontWeight: 700,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}
      >
        {weaponName}
        {` · ${profile ? Math.round(profile.damage) : 0} dmg`}
        {spendsAmmo
          ? (reloading ? ' · RELOADING…' : ` · ${mag}/${magSize}`)
          : ''}
        {aiming ? ' · AIMING' : ''}
        {saber ? ` · ${saber.style}${saber.guarding ? ' · GUARD' : ''}${saber.exhausted ? ' · WINDED' : ''}` : ''}
      </div>)}

      {/* Saber stamina bar — Battlefront law: swings and guard
          drain it, empty means winded. Sits under the pill. */}
      {saber && (
        <div
          data-testid="saber-stamina"
          className="pointer-events-none absolute z-30"
          style={{
            right, bottom: bottom + 216, width: 180, height: 8,
            background: 'rgba(10,8,12,0.82)', borderRadius: 999,
            border: '1px solid rgba(255,255,255,0.35)', overflow: 'hidden',
          }}
        >
          <div style={{
            width: `${Math.max(0, Math.min(100, saber.stamina))}%`, height: '100%',
            background: saber.exhausted ? RED : saber.stamina < 30 ? '#e0a83c' : CYAN,
            transition: 'width 120ms linear',
          }} />
        </div>
      )}

      {/* Saber ability orbs — the crystal style's three signature
          moves, left of the ATTACK toggle-out, cooldown seconds
          on the face while recharging. */}
      {saber && saber.abilities.map((a, i) => (
        <OrbButton
          key={a.id}
          ariaLabel={`${a.label} ability${a.readyInMs > 0 ? `, ready in ${Math.ceil(a.readyInMs / 1000)} seconds` : ''}`}
          accent={a.readyInMs > 0 ? '#5a5a66' : GOLD}
          active={a.readyInMs <= 0}
          size={56}
          onPointerDown={() => onSaberAbility && onSaberAbility(a.id)}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right: right + 68 * (i + 1), bottom: bottom + 160, zIndex: 30 }}
        >
          <span style={{ fontSize: 9 }}>{a.readyInMs > 0 ? `${Math.ceil(a.readyInMs / 1000)}s` : a.label}</span>
        </OrbButton>
      ))}

      {/* Left FIRE — CoD while ADS: the left index fires while the
          right thumb drag-aims. Faded in only while aiming, always
          mounted so it never unmounts mid-touch. Sits below the
          backpack dock (Enyo's top 26% would cover it here). */}
      <div
        style={{
          position: 'absolute', left: 20, top: 216, zIndex: 30,
          opacity: aiming ? 1 : 0,
          pointerEvents: aiming ? 'auto' : 'none',
          transition: 'opacity 140ms ease',
        }}
      >
        <OrbButton
          ariaLabel="Fire (left)"
          accent={RED}
          size={64}
          onPointerDown={onFireDown}
          onPointerUp={onFireUp}
          onPointerCancel={onFireUp}
          onClick={(e) => e.preventDefault()}
        >
          <span style={{ fontSize: 12 }}>FIRE</span>
        </OrbButton>
      </div>

      {/* AIM — tap-toggle ADS (Enyo law): press engages at once,
          release flips the latch; tap again to leave ADS. */}
      <OrbButton
        ariaLabel={saber ? (aiming ? 'Lower saber guard' : 'Raise saber guard — block and deflect') : (aiming ? 'Stop aiming' : 'Aim down sights')}
        aria-pressed={aiming}
        accent={aiming ? GOLD : CYAN}
        active={aiming}
        size={64}
        onPointerDown={onAimDown}
        onPointerUp={onAimUp}
        onPointerCancel={onAimCancel}
        onClick={(e) => e.preventDefault()}
        style={{ position: 'absolute', right: right + 92, bottom, zIndex: 30 }}
      >
        <span style={{ fontSize: 12 }}>{saber ? 'GUARD' : 'AIM'}</span>
      </OrbButton>

      {/* FIRE — hold to keep firing on the weapon's own beat. */}
      <OrbButton
        ariaLabel={`Fire ${weaponName}`}
        accent={RED}
        size={80}
        fn="fire"
        onPointerDown={onFireDown}
        onPointerUp={onFireUp}
        onPointerCancel={onFireUp}
        onClick={(e) => e.preventDefault()}
        style={{ position: 'absolute', right, bottom, zIndex: 30 }}
      >
        <span style={{ fontSize: 11 }}>FIRE</span>
      </OrbButton>

      {/* JUMP / RELOAD / SWAP row. RELOAD only when the weapon
          spends ammo; SWAP only when the pack holds a weapon. */}
      {showJump && (
        <OrbButton
          ariaLabel="Jump"
          accent={CYAN}
          size={56}
          fn="jump"
          onPointerDown={onJump}
          onClick={(e) => e.preventDefault()}
          style={{ position: 'absolute', right, bottom: bottom + 92, zIndex: 30 }}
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
          style={{ position: 'absolute', right: right + 68, bottom: bottom + 92, zIndex: 30 }}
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
          style={{ position: 'absolute', right: right + (spendsAmmo ? 136 : 68), bottom: bottom + 92, zIndex: 30 }}
        >
          <span style={{ fontSize: 9 }}>SWAP</span>
        </OrbButton>
      )}

      {/* ATTACK toggle-out — clicking again leaves combat mode and
          clears every aim/fire latch (the page owns the clearing). */}
      <OrbButton
        ariaLabel="Leave combat mode"
        title={`ATTACK — ${weaponName} (tap to leave combat)`}
        accent={RED}
        active
        size={56}
        art={facePath || undefined}
        onClick={onToggleCombat}
        style={{ position: 'absolute', right, bottom: bottom + 160, zIndex: 30 }}
      >
        <span style={{ fontSize: 8, letterSpacing: 0.4, lineHeight: 1, whiteSpace: 'nowrap' }}>ATTACK</span>
      </OrbButton>
    </>
  );
}
