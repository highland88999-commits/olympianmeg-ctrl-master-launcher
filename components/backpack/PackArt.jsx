'use client';

// components/backpack/PackArt.jsx
// The delivered backpack graphics, rendered (Merlin, Dec 15,
// 2026). Shared by the realm HUD panel and the profile section
// so the pack wears the same art everywhere. Wrap rules: panel
// art mirrors at every edge (background repeat mirrored via
// size/position layering) and the light animates — a slow glow
// pulse on frames/cards, still under prefers-reduced-motion.
// Every image is decorative (aria-hidden, empty alt): names and
// numbers stay text, and a missing file hides itself instead
// of breaking the row.

import { saberBladeColour } from '@/lib/saber-forge/saber-forge';
import {
  PACK_DIVIDER,
  PACK_FRAME_EDGE,
  PACK_ICON,
  PACK_KIND_ICON,
  PACK_RARITY_FRAME,
  PACK_SLOT,
  packItemIconPath,
  packWeaponCardPath,
} from '@/lib/backpack/art';

const WEAPON_FACE_CLASSES = ['firearm', 'bow', 'spear', 'blade', 'blunt', 'staff', 'cane', 'saber'];

/** Keyframes for the animated light. Render once per panel. */
export function PackArtStyle() {
  return (
    <style>{`
      @keyframes packGlowPulse {
        0%, 100% { box-shadow: 0 0 14px rgba(216,178,92,0.30), inset 0 0 10px rgba(216,178,92,0.18); }
        50% { box-shadow: 0 0 26px rgba(255,217,138,0.55), inset 0 0 16px rgba(255,217,138,0.30); }
      }
      @keyframes packFrameDrift {
        0% { background-position: 0 0; }
        100% { background-position: 234px 0; }
      }
      .pack-glow-pulse { animation: packGlowPulse 3.2s ease-in-out infinite; }
      .pack-frame-drift { animation: packFrameDrift 14s linear infinite; }
      @media (prefers-reduced-motion: reduce) {
        .pack-glow-pulse, .pack-frame-drift { animation: none; }
      }
    `}</style>
  );
}

function hideOnError(e) {
  e.currentTarget.style.display = 'none';
}

/** One decorative pack image at a fixed square size. */
export function PackImg({ src, size = 22, round = false, style = null }) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src} alt="" aria-hidden="true" width={size} height={size}
      onError={hideOnError}
      style={{
        display: 'block', flexShrink: 0, width: size, height: size,
        objectFit: 'cover', borderRadius: round ? '50%' : 6,
        pointerEvents: 'none', ...style,
      }}
    />
  );
}

/** Kind-group header icon (weapon/material/dino/…). */
export function KindIcon({ kind, size = 22 }) {
  return <PackImg src={PACK_KIND_ICON[kind]} size={size} />;
}

/** Currency/item icon by PACK_ICON key. */
export function CurrencyIcon({ name, size = 20 }) {
  return <PackImg src={PACK_ICON[name]} size={size} style={{ display: 'inline-block', verticalAlign: '-4px' }} />;
}

/**
 * Weapon thumbnail: the named card art when the weapon has one,
 * else the delivered class face disc; the rarity frame rides
 * over it as a decorative overlay, and the selected slot tile
 * lights the equipped weapon.
 */
export function WeaponThumb({ entry, size = 42, selected = false }) {
  const card = packWeaponCardPath(entry);
  const bladeColour = saberBladeColour(entry);
  const cls = entry && entry.meta && entry.meta.weaponClass;
  const face = `/textures/alien-predator/orb-pack-${WEAPON_FACE_CLASSES.includes(cls) ? cls : 'blade'}.webp`;
  const rarity = entry && entry.meta && PACK_RARITY_FRAME[entry.meta.rarity];
  return (
    <span
      aria-hidden="true"
      className={selected ? 'pack-glow-pulse' : undefined}
      style={{
        position: 'relative', flexShrink: 0, width: size, height: size,
        borderRadius: card ? 10 : '50%', overflow: 'hidden', display: 'block',
        border: bladeColour
          ? `2px solid ${bladeColour}`
          : selected ? '2px solid rgba(255,217,138,0.95)' : '2px solid rgba(216,178,92,0.55)',
        boxShadow: bladeColour ? `0 0 12px ${bladeColour}88` : undefined,
        background: 'radial-gradient(circle at 35% 35%, rgba(255,217,138,0.30), rgba(18,16,28,0.9) 70%)',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={card || face} alt="" width={size} height={size} onError={hideOnError}
        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
      />
      {rarity && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={rarity} alt="" width={size} height={size} onError={hideOnError}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%',
            objectFit: 'cover', pointerEvents: 'none', opacity: 0.9,
          }}
        />
      )}
      {selected && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={PACK_SLOT.selected} alt="" width={size} height={size} onError={hideOnError}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%',
            objectFit: 'cover', pointerEvents: 'none', opacity: 0.55,
          }}
        />
      )}
    </span>
  );
}

/** Item-row icon: specific item art, else the kind icon. */
export function ItemIcon({ entry, size = 34, coldEgg = false, isEgg = false }) {
  const specific = packItemIconPath(entry, { coldEgg })
    || (isEgg ? PACK_ICON.egg : null);
  const src = specific || (entry && PACK_KIND_ICON[entry.kind]);
  if (!src) return null;
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative', flexShrink: 0, width: size, height: size,
        borderRadius: 8, overflow: 'hidden', display: 'block',
        backgroundImage: `url(${PACK_SLOT.filled})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src} alt="" width={size} height={size} onError={hideOnError}
        style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
      />
    </span>
  );
}

/** Empty-slot tile for an empty section (weapons / whole pack). */
export function EmptySlot({ size = 46, label = null }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, maxWidth: '100%' }}>
      <PackImg src={PACK_SLOT.empty} size={size} style={{ borderRadius: 10, opacity: 0.9 }} />
      {label && <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{label}</span>}
    </span>
  );
}

/** Locked-slot tile (saber before forging). */
export function LockedSlot({ size = 42 }) {
  return <PackImg src={PACK_SLOT.locked} size={size} style={{ borderRadius: 10, opacity: 0.95 }} />;
}

/** Section divider strip, mirrored repeat, light drifting. */
export function PackDivider() {
  return (
    <div
      aria-hidden="true"
      className="pack-frame-drift"
      style={{
        height: 12, marginTop: 12, borderRadius: 6, opacity: 0.9,
        backgroundImage: `url(${PACK_DIVIDER})`,
        backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x',
        backgroundPosition: '0 0', pointerEvents: 'none',
      }}
    />
  );
}

/** Frame-edge strip (panel top/bottom), mirrored repeat. */
export function PackFrameEdge({ flip = false }) {
  return (
    <div
      aria-hidden="true"
      className="pack-frame-drift"
      style={{
        height: 10, borderRadius: 5, opacity: 0.95,
        transform: flip ? 'scaleY(-1)' : undefined,
        backgroundImage: `url(${PACK_FRAME_EDGE})`,
        backgroundSize: 'auto 100%', backgroundRepeat: 'repeat-x',
        backgroundPosition: '0 0', pointerEvents: 'none',
      }}
    />
  );
}
