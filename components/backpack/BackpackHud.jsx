'use client';

// components/backpack/BackpackHud.jsx
// THE BACKPACK, INSIDE A 3D REALM (Merlin, 2026-10-24): the one
// pack, opened from any realm's HUD. It reads the SAME record
// through the SAME store as the profile section (lib/backpack/
// store.js) — no second record, no second schema — and equips a
// weapon by writing record.activeWeaponUid, which the profile
// section reads back. The button rides in the realm's own HUD
// row (flow layout, never overlapping); the panel is a centred
// sheet that only exists while open, so it never blocks the 3D
// canvas when closed. Keyboard, touch and gamepad behaviour are
// untouched while the panel is closed.

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BACKPACK_ICON_SAVE_DEBOUNCE_MS,
  BACKPACK_ICON_SIZE,
  backpackIconKeys,
  backpackIconFracToPx,
  backpackIconPxToFrac,
  clampBackpackIconPx,
  defaultBackpackIconFractions,
  dragBackpackIconTopLeft,
  isBackpackIconDrag,
  resolveBackpackIconPosition,
} from '@/lib/backpack/icon';
import {
  activeSecondaryEntry,
  equippedDamageForSlot,
  equippedWeaponEntry,
  itemsOfKind,
  lightsaberEntry,
  memoryOrbByline,
  setActiveSecondary,
  setActiveWeapon,
  weaponHand,
  weaponReticle,
} from '@/lib/backpack/backpack';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { BACKPACK_KIND_GROUPS } from '@/lib/backpack/groups';
import { dinoStateOf, dinoIdOf, companionJoinItems, eggIsCold, isEggItem } from '@/lib/earth2/breeding';
import { toggleSuperSpeed, stopSuperSpeed, superSpeedState } from '@/lib/powerups/superspeed';
import { trophyDetailFor } from '@/lib/backpack/trophies';
import OrbButton from '@/components/backpack/OrbButton';
import MaterialsOrb from '@/components/backpack/MaterialsOrb';
import {
  MATERIALS_DEFAULT_EXPANDED, materialsAutoExpand, toggleMaterialsExpanded,
} from '@/lib/backpack/materials-orb';
import usePackTrophies from '@/components/backpack/usePackTrophies';
import useEggHatch from '@/components/backpack/useEggHatch';
import { deleteEggRecord } from '@/lib/earth2/hatch';
import PortalGunCard from '@/components/PortalGunCard';
import ElementalAttunementPanel from '@/components/backpack/ElementalAttunementPanel';
import {
  PACK_CARD_EQUIPPED, PACK_CARD_SABER, PACK_HEADER_BANNER, PACK_ICON, packPanelPath,
} from '@/lib/backpack/art';
import {
  CurrencyIcon, EmptySlot, ItemIcon, KindIcon, LockedSlot, PackArtStyle,
  PackDivider, PackFrameEdge, PackImg, WeaponThumb,
} from '@/components/backpack/PackArt';

const RETICLE_GLYPH = { crosshair: '✛', dot: '•', chevron: '»' };

// The HUD's group order, from the ONE canonical list: raised
// dinos first (they are the only entries you summon), then the
// rest in the canonical order. Weapons ride in their own section
// above, so they are not a group here.
const HUD_GROUP_ORDER = ['dino', 'powerup', 'material', 'collectible', 'consumable', 'medusa-head', 'flaming-chain', 'ring', 'tool', 'memory-orb', 'other'];
const KIND_GROUPS = HUD_GROUP_ORDER
  .map((kind) => BACKPACK_KIND_GROUPS.find((g) => g.kind === kind))
  .filter(Boolean);

// Placeholder weapon-class face discs (the delivered round-2 orb
// faces) until the backpack graphics package lands (Merlin,
// Dec 15, 2026) — panel rows read as cards with a face, not a
// plain text list.
// Delivered backpack graphics (Dec 15, 2026): named weapon
// cards + rarity frames + selected slot, via PackArt.
function WeaponFace({ entry, size = 40, selected = false }) {
  return <WeaponThumb entry={entry} size={size} selected={selected} />;
}

// PRESS GLOW for the panel's plain buttons (Merlin, Dec 15, 2026):
// white-hot ring + halo while pressed/held, cleared on release.
function pressGlow(e) {
  e.currentTarget.style.boxShadow = '0 0 0 3px #ffffff, 0 0 22px #ffd98a, 0 0 42px rgba(255,217,138,0.8)';
  e.currentTarget.style.filter = 'brightness(1.55)';
}
function clearGlow(e) {
  e.currentTarget.style.boxShadow = '';
  e.currentTarget.style.filter = '';
}
const PRESS_PROPS = {
  onPointerDown: pressGlow,
  onPointerUp: clearGlow,
  onPointerLeave: clearGlow,
  onPointerCancel: clearGlow,
  onBlur: clearGlow,
};

function weaponLine(entry) {
  const r = weaponReticle(entry);
  const dmg = Math.floor(Number(entry.meta && entry.meta.damage));
  return (
    <>
      {entry.name}
      <span style={{ opacity: 0.65 }}>
        {' '}· {entry.meta && entry.meta.weaponClass ? entry.meta.weaponClass : 'blade'}
        {Number.isFinite(dmg) && dmg > 0 ? ` · ${dmg} dmg` : ''}
        {r ? ` ${RETICLE_GLYPH[r.style] || ''}` : ''}
      </span>
    </>
  );
}

/**
 * Backpack HUD entry for a 3D realm.
 *   realm: id written to the record on equip ('hub', 'earth-2',
 *     'star-wars', 'middle-earth', 'hollow-earth', 'mars', 'planet').
 *   realmLabel: display name for the "last equipped in" note.
 *   combatApplies: true when this realm's combat consumes the
 *     equipped weapon (ME + Hollow Earth hands); false keeps the
 *     realm's native arms and the panel says so (displayNote).
 *   displayNote: plain line for display-only realms (saber line
 *     for Star Wars, etc.). Defaults to the pack-rides-along line.
 *   docked: true when the mount is the realm's backpack HOME —
 *     the circle renders in flow next to that realm's main
 *     controls (its home slot) instead of floating, and persists
 *     under the separate v2 key pair so pre-home parked spots
 *     never win. Dragging still lifts it out of flow to a fixed
 *     spot, which then persists like any dragged spot.
 *   homeFractions: opt-in FIXED home slot for this mount (Earth
 *     2, Merlin 2026-10-26) — viewport fractions where the
 *     circle sits next to the realm's main control buttons, on
 *     screen whether or not any panel is expanded. While it is
 *     set, the mount reads the v2 key pair, so a pre-home parked
 *     spot never pulls it back, and the home is the fallback
 *     until the user drags after the home change. The circle
 *     stays draggable afterwards, like any user-movable control.
 *     Mounts with neither docked nor homeFractions keep the v1
 *     pair and today's behaviour exactly.
 *   headerDeadSpaceMinimize: opt-in (Earth 2) — a click on the
 *     blank area of the backpack dialog's header row closes it
 *     (its minimized state); the close button and the title
 *     text keep their own behaviour.
 *   onDinoSummon: raised dinos summon through this (the realm
 *     spawns the dino beside the walker). onDinoRecall: the
 *     matching send-back (the realm despawns it and the record
 *     flips to 'pack' — the backpack IS home, Merlin 2026-11-14).
 *   onEggHatch: OVERRIDE for the egg hatch (Earth 2 passes its
 *     scene-owned hatch — titles leg + live-allies cap count).
 *     A realm that passes none gets the shared hatch instead
 *     (useEggHatch, the same law: tap the egg and it hatches
 *     RIGHT AWAY, the species picker opens, the baby hatches
 *     INTO the backpack) — so an egg is tappable in EVERY realm
 *     the backpack lives in, not just Earth 2.
 */
export default function BackpackHud({ realm, realmLabel, combatApplies = false, displayNote = null, docked = false, homeFractions = null, headerDeadSpaceMinimize = false, onDinoSummon = null, onDinoRecall = null, onEggHatch = null, onRingWear = null, activeRingId = null, onOpenChange = null }) {
  const record = useBackpack();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try { window.dispatchEvent(new CustomEvent('olympus:panel-open', { detail: { source: 'backpack', open } })); } catch {}
    return () => { try { window.dispatchEvent(new CustomEvent('olympus:panel-open', { detail: { source: 'backpack', open: false } })); } catch {} };
  }, [open]);
  // The host stands its own HUD down while the panel owns the
  // screen (Merlin, Dec 15, 2026: action orbs painted over the
  // panel because the panel's z-index lived inside the trigger
  // wrapper's stacking context).
  useEffect(() => {
    if (typeof onOpenChange === 'function') onOpenChange(open);
  }, [open, onOpenChange]);
  // THE SHARED HATCH (Merlin, 2026-11-14): an egg hatches from
  // the backpack in EVERY realm, not just Earth 2. The hook owns
  // the picker + the cold/cap answers; a realm that passes its
  // own onEggHatch (Earth 2) keeps it and this hook stays idle.
  const eggHatch = useEggHatch({});
  const hatchEgg = onEggHatch || eggHatch.hatch;
  const equipped = equippedWeaponEntry(record);
  const secondary = activeSecondaryEntry(record);
  const weaponsAll = itemsOfKind(record, 'weapon');
  const saber = lightsaberEntry(record);
  const totalQty = record.items.reduce((n, e) => n + e.qty, 0);
  // The selected orb for head / chain / Other rows (tap to
  // select -> the row's detail opens; weapons and dinos use
  // their own state — equipped / out — as their selection).
  const [selectedUid, setSelectedUid] = useState(null);
  const [packQuery, setPackQuery] = useState('');
  const [packCategory, setPackCategory] = useState('all');
  const q = packQuery.trim().toLowerCase();
  const matchesPack = (entry, category) => {
    if (packCategory !== 'all' && packCategory !== category) return false;
    if (!q) return true;
    return `${entry.name || ''} ${entry.kind || ''} ${entry.meta && entry.meta.species ? entry.meta.species : ''}`.toLowerCase().includes(q);
  };
  const categoryOfKind = (kind) => kind === 'dino' ? 'companions'
    : (kind === 'material' || kind === 'consumable') ? 'resources' : 'gear';
  const weapons = weaponsAll.filter((w) => matchesPack(w, 'weapons'));
  // MATERIALS INTO AN ORB (Merlin, Dec 28 2026 late): the
  // Materials group is minimized into its orb by default —
  // clicking the orb expands the materials the user has,
  // clicking it again minimizes the list back into the orb.
  // Closing the pack resets it, so every open starts minimized;
  // searching (or the Resources chip) opens it, because that is
  // the user asking to see their materials, and the orb can
  // still shut it again.
  const [materialsOpen, setMaterialsOpen] = useState(MATERIALS_DEFAULT_EXPANDED);
  useEffect(() => {
    if (!open) setMaterialsOpen(MATERIALS_DEFAULT_EXPANDED);
    else if (materialsAutoExpand({ query: q, category: packCategory })) setMaterialsOpen(true);
  }, [open, q, packCategory]);
  // COLD-EGG DELETE (Merlin, 2026-11-17): a cold egg will never
  // hatch and the pack had no way to clear it — it sat in the
  // pack forever. A cold egg's row carries a small trash button:
  // tap once to arm it ("Delete?"), tap again within 5 s to
  // clear it. Viable eggs never get the button, and the delete
  // runs through updateBackpack, so the egg leaves the device
  // copy instantly and the account copy on the debounced flush.
  const [deleteArmedUid, setDeleteArmedUid] = useState(null);
  const deleteArmTimer = useRef(null);
  useEffect(() => () => {
    if (deleteArmTimer.current) clearTimeout(deleteArmTimer.current);
  }, []);
  const deleteColdEgg = useCallback((eggItem) => {
    if (!eggItem || !isEggItem(eggItem)) return;
    if (deleteArmedUid !== eggItem.uid) {
      setDeleteArmedUid(eggItem.uid);
      if (deleteArmTimer.current) clearTimeout(deleteArmTimer.current);
      deleteArmTimer.current = setTimeout(() => setDeleteArmedUid(null), 5000);
      return;
    }
    if (deleteArmTimer.current) {
      clearTimeout(deleteArmTimer.current);
      deleteArmTimer.current = null;
    }
    setDeleteArmedUid(null);
    updateBackpack((rec) => ({ ...rec, items: deleteEggRecord(rec.items || [], eggItem) }));
  }, [deleteArmedUid]);
  // Trophies + souls, fetched when the panel opens: the server
  // statuses for the head/chain rows, the soul tally, and the
  // heal that puts an earned head (or chain) into the pack.
  const trophies = usePackTrophies(open);

  // --- Circle icon position (item 9b, Merlin 2026-10-26) ------------
  // The trigger is a small draggable CIRCLE, exactly like the
  // Concourse Orb (lib/backpack/icon.js mirrors
  // lib/concourse-icon.js): press-and-move past 8px drags it, a
  // still press taps it open; the spot is viewport fractions,
  // written to localStorage instantly and to /api/ui-state
  // debounced, and the account copy wins on login. Signed out,
  // the device copy stands alone.
  //
  // HOME (Merlin, 2026-10-26): a mount with docked={true} renders
  // the circle IN FLOW inside its parent — its home slot next to
  // that realm's main controls — instead of fixed-position. A
  // docked mount persists under the SEPARATE v2 key pair, so it
  // never reads a pre-home parked spot: while v2 is empty the
  // circle sits in its home; once the user drags it (dragging
  // lifts it out of flow to a fixed spot, exactly like the
  // Concourse Orb), the dropped spot persists and later renders
  // use it. A mount with homeFractions (Earth 2) keeps the fixed
  // circle but homes it at those fractions under the same v2
  // pair, so its pre-home parked spot is likewise superseded —
  // and it stays on screen even when its host panel is shrunk,
  // which an in-flow mount cannot do. Non-homed mounts (Mars/
  // Planet consoles) keep the v1 pair and today's fixed behaviour
  // exactly.
  // The icon is fixed-position when floating — the accepted
  // exception to the no-overlap rule for user-draggable controls,
  // same as the Concourse panels; nothing else here is absolutely
  // positioned except the count badge inside the circle itself.
  // When docked and at home, the button sets pointerEvents auto
  // so it stays tappable inside rows that are pointer-events-none
  // (e.g. Star Wars' zoneTop).
  const fixedHome = docked || homeFractions != null;
  const iconKeys = backpackIconKeys(fixedHome);
  const [iconFrac, setIconFrac] = useState(null);
  const [dragPx, setDragPx] = useState(null);
  const [viewport, setViewport] = useState(null);
  const iconRef = useRef(null);
  const suppressClickRef = useRef(0);
  const saveTimerRef = useRef(null);

  const persistIcon = useCallback((frac) => {
    try {
      localStorage.setItem(iconKeys.storage, JSON.stringify(frac));
    } catch {}
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      let token = null;
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token || null;
      } catch {}
      if (!token) return; // signed out: localStorage only
      try {
        await fetch('/api/ui-state', {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ preferences: { [iconKeys.uiState]: frac } }),
        });
        // NOTE: until the route accepts the key, this answers 400
        // and is ignored — localStorage already holds the spot,
        // and the next drag retries.
      } catch {
        // offline — localStorage already holds it; next drag retries
      }
    }, BACKPACK_ICON_SAVE_DEBOUNCE_MS);
  }, [iconKeys.storage, iconKeys.uiState]);

  // Hydrate: localStorage instantly; the account copy wins when
  // signed in (the Concourse rule — that is what will carry the
  // icon's spot to a new device at login). A resize/rotation listener
  // keeps fractions rendering back inside the viewport at every size.
  // (Keys come from the first render's docked/homeFractions props,
  // which never change for a mount — homed mounts read the v2 pair,
  // so a pre-home parked spot is never picked up; with v2 empty a
  // docked icon stays null here and renders in its in-flow home
  // slot, while a homeFractions icon resolves to its home.)
  useEffect(() => {
    const applyViewport = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    applyViewport();
    window.addEventListener('resize', applyViewport);
    let local = null;
    try {
      const raw = localStorage.getItem(iconKeys.storage);
      local = raw ? JSON.parse(raw) : null;
    } catch {}
    // FIXED HOME (Merlin, Dec 20 2026): a docked/home mount NEVER
    // floats — a previously dragged/parked spot used to throw the
    // orb over Concourse tiles and realm panels. Stored spots are
    // ignored for homed mounts; the orb lives in its home slot.
    const resolved = fixedHome
      ? (homeFractions
        ? resolveBackpackIconPosition({ fallback: homeFractions })
        : null)
      : resolveBackpackIconPosition({
        local,
        fallback: defaultBackpackIconFractions(window.innerWidth, window.innerHeight, BACKPACK_ICON_SIZE),
      });
    setIconFrac(resolved);
    let cancelled = false;
    (async () => {
      let token = null;
      try {
        const { supabase } = await import('@/lib/supabase');
        const { data: { session } } = await supabase.auth.getSession();
        token = session?.access_token || null;
      } catch {}
      if (!token || cancelled) return;
      try {
        const res = await fetch('/api/ui-state', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
        const data = await res.json().catch(() => null);
        const server = resolveBackpackIconPosition({ server: data && data.preferences ? data.preferences[iconKeys.uiState] : null });
        if (!cancelled && server && !fixedHome) setIconFrac(server);
      } catch {
        // offline — the device copy stands
      }
    })();
    return () => {
      window.removeEventListener('resize', applyViewport);
      cancelled = true;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag engine (the Concourse Orb's, via lib/backpack/icon.js):
  // a press that never crosses 8px stays a tap and the click
  // handler opens the panel; a real drag swallows its click, so
  // the two never mix. The grab offset is kept and the top-left
  // is clamped live, so the circle stays fully on screen.
  // touch-none so a touch-drag never fights page scroll.
  const beginIconDrag = (e) => {
    if (fixedHome) return; // home slot is fixed — never floats over panels
    // Multitouch law: non-primary finger is a citizen (pointerId owns).
    if (e.button != null && e.button !== 0) return;
    const el = iconRef.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Drag origin: a floating icon starts from its fractions; a
    // docked icon at home starts from its on-screen box (its row
    // slot), so it never jumps when the drag begins.
    const origin = iconFrac
      ? clampBackpackIconPx(backpackIconFracToPx(iconFrac, vw, vh, BACKPACK_ICON_SIZE), vw, vh, BACKPACK_ICON_SIZE)
      : docked
        ? (() => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top }; })()
        : { x: 16, y: vh - BACKPACK_ICON_SIZE - 16 };
    try { el.setPointerCapture(e.pointerId); } catch {}
    const info = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: origin.x,
      origY: origin.y,
      x: origin.x,
      y: origin.y,
      moved: false,
    };
    const onMove = (ev) => {
      if (ev.pointerId !== info.pointerId) return;
      if (!info.moved && !isBackpackIconDrag(ev.clientX - info.startX, ev.clientY - info.startY)) return; // still a tap
      info.moved = true;
      const tl = dragBackpackIconTopLeft(
        { x: info.origX, y: info.origY },
        { x: info.startX, y: info.startY },
        { x: ev.clientX, y: ev.clientY },
        window.innerWidth,
        window.innerHeight,
        BACKPACK_ICON_SIZE
      );
      info.x = tl.x;
      info.y = tl.y;
      setDragPx(tl);
    };
    const onUp = (ev) => {
      if (ev.pointerId !== info.pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      try { el.releasePointerCapture(info.pointerId); } catch {}
      setDragPx(null);
      if (!info.moved) return; // plain tap — the click handler runs
      suppressClickRef.current = Date.now();
      const next = backpackIconPxToFrac({ x: info.x, y: info.y }, window.innerWidth, window.innerHeight, BACKPACK_ICON_SIZE);
      setIconFrac(next);
      persistIcon(next);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const iconPx = iconFrac && viewport
    ? clampBackpackIconPx(backpackIconFracToPx(iconFrac, viewport.w, viewport.h, BACKPACK_ICON_SIZE), viewport.w, viewport.h, BACKPACK_ICON_SIZE)
    : null;
  // Floating (dragged, or a non-docked mount) renders fixed at
  // its spot; a docked mount with no stored spot renders IN FLOW
  // in its home slot — no left/top/bottom offsets at all.
  const iconPosStyle = dragPx
    ? { left: dragPx.x, top: dragPx.y }
    : iconPx
      ? { left: iconPx.x, top: iconPx.y }
      : docked
        ? {}
        : { left: 16, bottom: 16 };

  const combatNote = (() => {
    if (!combatApplies) {
      return displayNote || 'The pack rides along — this realm keeps its own arms.';
    }
    if (!equipped) return 'Equip a weapon and it arms its hand here.';
    const hand = weaponHand(equipped);
    const dmg = equippedDamageForSlot(equipped, hand);
    return dmg
      ? `⚔ ${equipped.name} arms your ${hand} hand here (${dmg} dmg).`
      : `⚔ ${equipped.name} arms your ${hand} hand here (native damage — this weapon carries no rating).`;
  })();

  return (
    <>
      {/* The shared egg-hatch picker + fallback toast (only
          when no realm passed its own onEggHatch — Earth 2
          renders its own picker and notice instead). They sit
          outside the panel so the picker covers the screen
          and the toast is never hidden behind it. */}
      {!onEggHatch && eggHatch.picker}
      {!onEggHatch && eggHatch.toast}
      {/* The circle icon: a 56px round button (same size as the
          Concourse Orb). When floating it is fixed-position, so
          its owner can drag it anywhere on screen; when docked
          and at home it renders in flow inside its parent row —
          its home slot next to that realm's main controls. The
          equipped weapon's name no longer fits on the circle
          itself — it lives in the title tooltip and in the panel
          header, as before. The count badge sits inside the
          circle itself. */}
      <button
        ref={iconRef}
        type="button"
        onPointerDown={(e) => { pressGlow(e); beginIconDrag(e); }}
        onPointerUp={clearGlow}
        onPointerLeave={clearGlow}
        onPointerCancel={clearGlow}
        onBlur={clearGlow}
        onClick={() => { if (Date.now() - suppressClickRef.current < 500) return; setOpen((v) => !v); }}
        aria-label={open ? 'Close backpack' : 'Open backpack'}
        title={equipped ? `Backpack · equipped: ${equipped.name}` : 'Backpack'}
        style={{
          position: (dragPx || iconPx) ? 'fixed' : (docked ? 'relative' : 'fixed'),
          zIndex: 150,
          width: BACKPACK_ICON_SIZE, height: BACKPACK_ICON_SIZE, borderRadius: '50%',
          border: '2px solid #d8b25c', background: 'rgba(18,16,28,0.85)',
          color: '#fff', cursor: 'pointer', fontSize: 24,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5), 0 0 22px rgba(216,178,92,0.22)',
          touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none',
          pointerEvents: 'auto', flexShrink: 0,
          ...iconPosStyle,
        }}
      >
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
          <PackImg src={PACK_ICON.backpack} size={32} round />
          <span style={{ fontSize: 8, fontWeight: 800, letterSpacing: 1, color: '#ffd98a' }}>PACK</span>
        </span>
        {totalQty > 0 && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute', top: -4, right: -4,
              minWidth: 20, height: 20, padding: '0 5px', borderRadius: 999, whiteSpace: 'nowrap',
              background: '#d8b25c', color: '#1a1426', fontSize: 11, fontWeight: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >{totalQty > 999 ? '999+' : totalQty}</span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Backpack"
          style={{
            position: 'fixed', inset: 0, zIndex: 200, display: 'flex',
            alignItems: 'center', justifyContent: 'center', padding: 12,
            backgroundImage: 'radial-gradient(circle at 50% 38%, rgba(216,178,92,0.16), rgba(0,0,0,0.78) 68%), url(/textures/wallet/backpack-panel-backdrop.jpg)',
            backgroundSize: 'cover', backgroundPosition: 'center',
          }}
          onClick={() => setOpen(false)}
        >
          <div
            style={{
              width: 'min(94vw, 380px)', maxHeight: 'calc(100dvh - 24px)', overflowY: 'auto', boxSizing: 'border-box',
              backgroundImage: `linear-gradient(180deg, rgba(10,10,18,0.72) 0%, rgba(10,10,18,0.84) 45%, rgba(10,10,18,0.92) 100%), url(${packPanelPath(record.style)})`,
              backgroundSize: 'cover', backgroundPosition: 'center',
              border: '2px solid #d8b25c', borderRadius: 20,
              boxShadow: '0 0 0 1px rgba(255,255,255,0.18) inset, 0 0 44px rgba(216,178,92,0.28) inset, 0 18px 54px rgba(0,0,0,0.65), 0 0 34px rgba(143,216,255,0.22)',
              backdropFilter: 'blur(8px)',
              padding: '1rem', color: '#fff', fontFamily: 'inherit', textAlign: 'left',
              lineHeight: 1.45, overflowWrap: 'break-word',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <PackArtStyle />
            <PackFrameEdge />
            <div
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8,
                padding: '0.55rem 0.7rem', borderRadius: 14,
                backgroundImage: `linear-gradient(90deg, rgba(10,10,18,0.55), rgba(10,10,18,0.35) 55%, rgba(10,10,18,0.55)), url(${PACK_HEADER_BANNER})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
                border: '1px solid rgba(255,217,138,0.55)',
                boxShadow: '0 0 20px rgba(216,178,92,0.25) inset',
              }}
              onClick={headerDeadSpaceMinimize ? (e) => {
                // HEADER DEAD-SPACE MINIMIZE (Merlin, 2026-10-26):
                // a click on the blank area of this header row
                // closes the dialog (its minimized state). The
                // close button and the title text keep their own
                // behaviour — only dead space closes.
                if (e.target.closest('button')) return;
                if (e.target.closest('[data-backpack-title]')) return;
                setOpen(false);
              } : undefined}
            >
              <div style={{ fontWeight: 800, letterSpacing: 1, display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 auto', overflowWrap: 'anywhere' }} data-backpack-title>
                <PackImg src={PACK_ICON.backpack} size={30} round /> BACKPACK
              </div>
              <button
                type="button" onClick={() => setOpen(false)} aria-label="Close backpack"
                {...PRESS_PROPS}
                style={{ flexShrink: 0, border: '2px solid rgba(255,217,138,0.8)', background: 'rgba(18,16,28,0.85)', color: '#fff', borderRadius: '50%', width: 40, height: 40, minWidth: 40, minHeight: 40, cursor: 'pointer', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
              ><PackImg src={PACK_ICON.close} size={26} round /></button>
            </div>

            <div style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>
              <CurrencyIcon name="gold" /> {record.tallies.gold.toLocaleString('en-US')} field gold · <CurrencyIcon name="aether" /> {record.tallies.aether.toLocaleString('en-US')} field aether
              {trophies.souls != null && (
                <> · <CurrencyIcon name="soul" /> {trophies.souls.toLocaleString('en-US')} {trophies.souls === 1 ? 'soul' : 'souls'}</>
              )}
              <span style={{ opacity: 0.6 }}> — Earth 2 field tallies, not ledger balances; souls are the underworld ledger</span>
            </div>

            <div className="pack-glow-pulse" style={{ fontSize: 13, marginTop: 10, padding: '0.65rem 0.75rem', borderRadius: 14, backgroundImage: `linear-gradient(135deg, rgba(10,10,18,0.62), rgba(10,10,18,0.78)), url(${PACK_CARD_EQUIPPED})`, backgroundSize: 'cover', backgroundPosition: 'center', border: '1px solid rgba(255,217,138,0.6)' }}>
              {equipped ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <WeaponFace entry={equipped} size={44} selected />
                    <span style={{ minWidth: 0, flex: '1 1 110px', overflowWrap: 'anywhere' }}>⚔ Equipped: {weaponLine(equipped)}</span>
                  </div>
                  <div style={{ opacity: 0.7, fontSize: 12, marginTop: 2 }}>
                    Last equipped in {realmLabel}
                    {' · '}
                    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', marginLeft: 6 }}>
                      <button
                        type="button" aria-label="Unequip weapon"
                        onClick={() => updateBackpack((rec) => setActiveWeapon(rec, null, realm))}
                        {...PRESS_PROPS}
                        style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(216,178,92,0.16)', border: '2px solid rgba(255,217,138,0.8)', color: '#ffd98a', cursor: 'pointer', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                      >✕</button>
                      <span style={{ fontSize: 9, fontWeight: 700, color: '#ffd98a' }}>Unequip</span>
                    </span>
                  </div>
                </>
              ) : 'No weapon equipped.'}
              <div style={{ opacity: 0.85, fontSize: 12, marginTop: 4 }}>{combatNote}</div>
            </div>

            {/* Elemental attunement (Merlin, Dec 22 2026): orbs
                earned in the Monsterverse attune forever; equip
                primary/secondary here, aura travels everywhere. */}
            <ElementalAttunementPanel />

            <div style={{ marginTop: 12 }}>
              <input value={packQuery} onChange={(e) => setPackQuery(e.target.value)}
                placeholder="Search backpack…" aria-label="Search backpack"
                style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 999, border: '1px solid rgba(255,217,138,0.55)', background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 14 }} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                {[['all','All'],['weapons','Weapons'],['companions','Companions'],['resources','Resources'],['gear','Gear']].map(([id,label]) => (
                  <button key={id} type="button" aria-pressed={packCategory===id} onClick={() => setPackCategory(id)}
                    style={{ minHeight: 36, maxWidth: '100%', overflowWrap: 'anywhere', padding: '6px 12px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 12,
                      border: '1px solid rgba(255,217,138,0.65)',
                      background: packCategory===id ? '#d8b25c' : 'rgba(0,0,0,0.5)',
                      color: packCategory===id ? '#1a1426' : '#ffd98a' }}>{label}</button>
                ))}
              </div>
            </div>

            {/* Lightsaber slot (Merlin, 2026-10-24): before the user
                owns a saber this is a link to the crystal forge —
                the Kyber Smith's commissions on the forge
                (/world-engine/weapons?patron=kyber). Once a saber is
                created it lives here in place of the link, with the
                same Equip behaviour as any other weapon. Flow layout,
                no overlap. */}
            {matchesPack(saber || { name: 'Lightsaber' }, 'weapons') && (<div style={{ fontSize: 13, marginTop: 10, padding: '0.5rem 0.7rem', borderRadius: 10, backgroundImage: `linear-gradient(135deg, rgba(6,12,20,0.72), rgba(6,12,20,0.86)), url(${PACK_CARD_SABER})`, backgroundSize: 'cover', backgroundPosition: 'center', border: '1px solid rgba(103,232,249,0.35)' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <PackImg src={PACK_ICON.saberHilt} size={26} /> Lightsaber
              </div>
              {!saber ? (
                <div style={{ marginTop: 2, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <LockedSlot size={42} />
                  <span style={{ minWidth: 0, flex: '1 1 110px', overflowWrap: 'anywhere' }}>
                  <Link href="/saber-forge" style={{ color: '#67e8f9', fontWeight: 700 }}>
                    Forge your first saber →
                  </Link>
                  <span style={{ opacity: 0.7 }}> build your own at the lightsaber forge</span>
                  </span>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
                  <OrbButton
                    selected={!!(equipped && equipped.uid === saber.uid)}
                    tone="cyan"
                    label={equipped && equipped.uid === saber.uid ? `Unequip ${saber.name}` : `Equip ${saber.name}`}
                    onSelect={() => updateBackpack((rec) => setActiveWeapon(rec, equipped && equipped.uid === saber.uid ? null : saber.uid, realm))}
                  />
                  <WeaponFace entry={saber} size={38} selected={!!(equipped && equipped.uid === saber.uid)} />
                  <span style={{ minWidth: 0, flex: '1 1 90px', overflowWrap: 'anywhere' }}>{weaponLine(saber)}</span>
                  {equipped && equipped.uid === saber.uid && (
                    <span style={{ color: '#d8b25c', fontWeight: 700, flexShrink: 0 }}>Equipped</span>
                  )}
                </div>
              )}
              {saber && (
                <div style={{ marginTop: 4, fontSize: 12 }}>
                  <Link href="/saber-forge" style={{ color: '#67e8f9', fontWeight: 700 }}>
                    Re-forge or build another →
                  </Link>
                  <span style={{ opacity: 0.7 }}> at the lightsaber forge</span>
                </div>
              )}
            </div>)}

            {/* Portal Gun (Merlin, 2026-11-13): earned at 10 portals,
                fired from the pack — the same card rides in the
                profile pack. Firing closes this panel first. */}
            {matchesPack({ name: 'Portal Gun' }, 'weapons') && <PortalGunCard onClosePanel={() => setOpen(false)} />}

            <PackDivider />
            <div style={{ fontWeight: 700, fontSize: 13, marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <KindIcon kind="weapon" /> Weapons
            </div>
            {(packCategory === 'all' || packCategory === 'weapons') && weapons.length === 0 && !q && (
              <div style={{ fontSize: 13, opacity: 0.85, marginTop: 6 }}>
                <EmptySlot label="No weapons yet — the Weapons Forge awaits." />
              </div>
            )}
            {(() => {
              // Dedupe display: identical weapons stack ×N; saber
              // and portal gun already have their own cards above.
              const seen = new Map();
              for (const w of weapons) {
                if (saber && w.uid === saber.uid) continue;
                if (w.id === 'portal-gun' || /portal gun/i.test(w.name || '')) continue;
                const k = `${w.name}|${w.meta && w.meta.weaponClass}|${w.meta && w.meta.damage}`;
                if (seen.has(k)) seen.get(k).count += 1;
                else seen.set(k, { w, count: 1 });
              }
              return [...seen.values()];
            })().map(({ w, count }) => {
              const isEq = equipped && equipped.uid === w.uid;
              return (
                <div key={w.uid} style={{
                  display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, flexWrap: 'wrap',
                  padding: '0.45rem 0.55rem', marginTop: 6, borderRadius: 14,
                  background: isEq
                    ? 'linear-gradient(135deg, rgba(216,178,92,0.30), rgba(143,216,255,0.14))'
                    : 'linear-gradient(135deg, rgba(143,216,255,0.10), rgba(18,16,28,0.55))',
                  border: isEq ? '1px solid rgba(255,217,138,0.85)' : '1px solid rgba(143,216,255,0.30)',
                  boxShadow: isEq ? '0 0 18px rgba(216,178,92,0.30)' : '0 0 10px rgba(143,216,255,0.10) inset',
                }}>
                  <OrbButton
                    selected={!!isEq}
                    label={isEq ? `Unequip ${w.name}` : `Equip ${w.name}`}
                    onSelect={() => updateBackpack((rec) => setActiveWeapon(rec, isEq ? null : w.uid, realm))}
                  />
                  <WeaponFace entry={w} size={38} selected={!!isEq} />
                  <span style={{ minWidth: 0, flex: '1 1 90px', overflowWrap: 'anywhere' }}>{weaponLine(w)}{count > 1 ? ` ×${count}` : ''}</span>
                  {isEq && (
                    <span style={{ color: '#d8b25c', fontWeight: 700, flexShrink: 0 }}>Equipped</span>
                  )}
                </div>
              );
            })}

            {KIND_GROUPS.map((g) => {
              const items = itemsOfKind(record, g.kind).filter((it) => matchesPack(it, categoryOfKind(g.kind)));
              if (items.length === 0) return null;
              const isMaterials = g.kind === 'material';
              return (
                <div key={g.kind} style={{ marginTop: 10 }}>
                  <PackDivider />
                  {isMaterials ? (
                    <div style={{ marginTop: 8 }}>
                      <MaterialsOrb
                        items={itemsOfKind(record, 'material')}
                        expanded={materialsOpen}
                        onToggle={() => setMaterialsOpen((v) => toggleMaterialsExpanded(v))}
                      />
                    </div>
                  ) : (
                    <div style={{ fontWeight: 700, fontSize: 13, marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <KindIcon kind={g.kind} /> {g.label}
                    </div>
                  )}
                  {(!isMaterials || materialsOpen) && items.map((it) => {
                    // DINO SUMMON (Merlin, 2026-11-03; recall
                    // 2026-11-14): a raised dino summons from the
                    // backpack to your side, and sends back to
                    // the backpack again — the pack IS home. The
                    // row says where it is; the tap does the move
                    // its state allows. Dinosaurs are individuals
                    // (qty 1) — no × count on the row. A dino in
                    // the pack with travel set reads as travelling
                    // with you on leaving home.
                    const isDino = it.kind === 'dino';
                    const dinoState = isDino ? dinoStateOf(it) : 'pack';
                    // JOIN/DISMISS work in EVERY backpack realm
                    // (Merlin Dec 21: all companions, any user,
                    // whole process). A realm with companion
                    // rendering passes its own summon/recall; a
                    // realm without still flips the record —
                    // JOIN sets out+travel so the companion
                    // spawns beside the owner in companion
                    // realms, DISMISS always recalls to pack.
                    // The row is never dead.
                    const canSummon = isDino && dinoState !== 'out';
                    const canRecall = isDino && dinoState === 'out';
                    const dinoAction = canSummon ? 'summon' : canRecall ? 'recall' : null;
                    const dinoNote = !isDino ? '' : dinoState === 'out'
                      ? ' — with you'
                      : it.meta.travel === true
                        ? ' — in your pack · travels with you'
                        : ' — in your pack';
                    const dinoHint = dinoAction === 'summon'
                      ? ' · tap JOIN to bring them with you'
                      : dinoAction === 'recall'
                        ? ' · tap DISMISS to send to pack'
                        : '';
                    // EGG HATCH (Merlin, 2026-11-14): the user
                    // taps the egg in the backpack and it hatches
                    // RIGHT AWAY — no wait. The tap opens the
                    // species picker; the baby hatches INTO the
                    // backpack. hatchEgg is the realm's own
                    // override when it passes one (Earth 2) and
                    // the shared hook otherwise — so the row is
                    // tappable in every realm the pack lives in.
                    const isEgg = isEggItem(it);
                    const canHatch = isEgg && typeof hatchEgg === 'function';
                    const eggAction = canHatch ? 'hatch' : null;
                    // A cold egg (stolen over 24 h ago) will never
                    // hatch — the row says so instead of promising
                    // a hatch, and carries the delete button. A
                    // viable egg keeps "tap to hatch" and no button.
                    const isColdEgg = isEgg && eggIsCold(it.meta, Date.now());
                    const eggHint = eggAction === 'hatch'
                      ? (isColdEgg ? ' · gone cold' : ' · tap to hatch')
                      : '';
                    const rowAction = dinoAction || eggAction;
                    // ORBS (Merlin, 2026-11-15): the orb is the
                    // selection control. Dinos: lit when with you,
                    // tap the orb to summon / send home. Eggs: tap
                    // the orb to hatch. Chain (Dec 27 2026): the orb
                    // EQUIPS it as the held weapon, like weapons.
                    // Head, ring, tool, Other: the orb selects the
                    // row and opens its detail. Materials and the
                    // rest keep today's display — their use is at
                    // a merchant.
                    const isPowerup = it.kind === 'powerup';
                    const puActive = isPowerup && !!(it.meta && it.meta.active);
                    const puState = isPowerup ? superSpeedState([it]) : null;
                    const puChargeS = puState ? Math.ceil(puState.activeMs / 1000) : 0;
                    const puHeld = puState ? puState.charges : 0;
                    // CHAIN EQUIP (Merlin, Dec 27 2026 recording):
                    // the Flaming Chain row was select-only — tapping
                    // it only expanded the description, no equip
                    // control, so it could never be held. Now its
                    // radio orb equips/unequips it as the ONE held
                    // weapon, exactly like a weapon row; the detail
                    // still opens under it while equipped/selected.
                    const isChain = it.kind === 'flaming-chain';
                    const isSecondary = isChain || it.kind === 'medusa-head';
                    const chainEquipped = isSecondary && !!(secondary && secondary.uid === it.uid);
                    const selectable = it.kind === 'ring' || it.kind === 'tool' || it.kind === 'other' || (it.kind === 'collectible' && it.meta && it.meta.keepsake === true);
                    const selected = (selectable && selectedUid === it.uid) || chainEquipped;
                    const orbLabel = isPowerup ? `${puHeld > 0 ? 'Use one' : puActive ? 'Stop' : 'Activate'} ${it.name} (×${puHeld} held, ${puChargeS}s running)`
                      : dinoAction === 'summon' ? `JOIN — ${it.name} joins you`
                      : dinoAction === 'recall' ? `DISMISS — ${it.name} returns to pack`
                      : eggAction === 'hatch' ? `Hatch ${it.name}`
                      : isSecondary ? (chainEquipped ? `Unequip secondary ${it.name}` : `Equip secondary ${it.name}`)
                      : selectable ? `Select ${it.name}` : null;
                    const onOrb = isPowerup ? () => updateBackpack((rec) => ({ ...rec, items: toggleSuperSpeed(rec.items || []) }))
                      : dinoAction === 'summon' ? () => (typeof onDinoSummon === 'function'
                          ? onDinoSummon(it)
                          : updateBackpack((rec) => ({ ...rec, items: companionJoinItems(rec.items, dinoIdOf(it), true) })))
                      : dinoAction === 'recall' ? () => (typeof onDinoRecall === 'function'
                          ? onDinoRecall(it)
                          : updateBackpack((rec) => ({ ...rec, items: companionJoinItems(rec.items, dinoIdOf(it), false) })))
                      : eggAction === 'hatch' ? () => hatchEgg(it)
                      : isSecondary ? () => updateBackpack((rec) => setActiveSecondary(rec, chainEquipped ? null : it.uid, realm))
                      : selectable ? () => setSelectedUid(selected ? null : it.uid) : undefined;
                    return (
                      <div key={it.uid} style={{
                        display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, minWidth: 0, overflowWrap: 'anywhere', flexWrap: 'wrap',
                        padding: '0.4rem 0.55rem', marginTop: 6, borderRadius: 14,
                        background: selected
                          ? 'linear-gradient(135deg, rgba(216,178,92,0.26), rgba(192,132,252,0.14))'
                          : 'linear-gradient(135deg, rgba(143,216,255,0.08), rgba(18,16,28,0.50))',
                        border: selected ? '1px solid rgba(255,217,138,0.8)' : '1px solid rgba(143,216,255,0.24)',
                      }}>
                        {orbLabel && (
                          <OrbButton
                            selected={isDino ? dinoState === 'out' : selected}
                            label={orbLabel}
                            onSelect={onOrb}
                          />
                        )}
                        <ItemIcon entry={it} size={34} coldEgg={isColdEgg} isEgg={isEgg} />
                        <span style={{ opacity: 0.85, flex: '1 1 100px', minWidth: 0, overflowWrap: 'anywhere', ...(rowAction ? { color: '#6ee7b7', fontWeight: 700 } : {}) }}>
                          <span style={{ display: 'block', fontWeight: 700, lineHeight: 1.25 }}>{it.name}{isDino || it.kind === 'memory-orb' ? '' : ` × ${it.qty}`}{chainEquipped ? <span style={{ color: '#d8b25c' }}> · Secondary equipped</span> : ''}</span>
                          {isSecondary && <span style={{ display: 'block', fontSize: 11, opacity: 0.75, lineHeight: 1.3, marginTop: 2 }}>{chainEquipped ? (isChain ? 'Secondary active — CHAIN orb appears in combat. Tap the circle to unequip.' : 'Secondary active — GAZE orb appears in combat. Tap the circle to unequip.') : 'Tap the circle to equip it as your secondary weapon.'}</span>}
                          {isDino && <span style={{ display: 'block', fontSize: 11, opacity: 0.75, lineHeight: 1.3, marginTop: 2 }}>{dinoAction === 'summon' ? 'JOIN' : dinoAction === 'recall' ? 'DISMISS' : ''}{dinoNote}{dinoHint}</span>}
                          {it.kind === 'memory-orb' && memoryOrbByline(it) && <span style={{ display: 'block', fontSize: 11, opacity: 0.7 }}>{memoryOrbByline(it)}</span>}
                          {isEgg && eggAction && <span style={{ fontSize: 11, opacity: 0.7 }}>{eggHint}</span>}
                          {isPowerup && <span style={{ display: 'block', fontSize: 11, opacity: 0.85, color: puActive ? '#7ee787' : undefined }}>{puActive ? `ACTIVE · 20x · ${puChargeS}s left` : '20x walking speed'} · ×{puHeld} held · tap orb to use one, time stacks{puActive && puHeld > 0 ? ' · STOP pauses' : ''}</span>}
                          {isPowerup && puActive && puHeld > 0 && (
                            <button type="button" aria-label="Stop Super Speed (pause timer)"
                              onClick={() => updateBackpack((rec) => ({ ...rec, items: stopSuperSpeed(rec.items || []) }))}
                              {...PRESS_PROPS}
                              style={{ display: 'inline-block', marginTop: 4, width: 44, height: 44, borderRadius: '50%', border: '2px solid #ffd76a', background: 'transparent', color: '#ffd76a', fontSize: 10, fontWeight: 800, cursor: 'pointer', padding: 0 }}>STOP</button>
                          )}
                          {selected && <span style={{ display: 'block', fontSize: 11, opacity: 0.7, color: '#fff', fontWeight: 400 }}>{trophyDetailFor(it, trophies)}</span>}
                          {selected && it.meta && it.meta.art && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={it.meta.art} alt="The Camelot knighting scroll: Defender of Camelot and all its subsidiaries" style={{ display: 'block', width: '100%', maxWidth: 520, height: 'auto', marginTop: 8, borderRadius: 10, border: '1px solid rgba(255,217,138,0.65)' }} />
                          )}
                        </span>
                        {/* RINGS OF POWER (Middle-earth): a selected
                            ring row wears the ring — one ring worn
                            at a time; the worn row reads Wearing.
                            Realms that pass no onRingWear see no
                            button, exactly as before. */}
                        {selected && it.kind === 'ring' && onRingWear && (
                          it.id === activeRingId
                            ? <span style={{ flexShrink: 0, fontSize: 11, color: '#d8b25c', fontWeight: 700 }}>Wearing</span>
                            : <button
                                type="button"
                                onClick={() => onRingWear(it.id)}
                                {...PRESS_PROPS}
                                aria-label={`Wear ${it.name}`}
                                style={{ flexShrink: 0, width: 40, height: 40, borderRadius: '50%', border: '2px solid #d8b25c', background: 'transparent', color: '#d8b25c', fontSize: 10, fontWeight: 800, cursor: 'pointer', padding: 0 }}
                              >Wear</button>
                        )}
                        {isColdEgg && (
                          <button
                            type="button"
                            onClick={() => deleteColdEgg(it)}
                            {...PRESS_PROPS}
                            aria-label={deleteArmedUid === it.uid ? `Confirm delete of cold ${it.name}` : `Delete cold ${it.name}`}
                            title={deleteArmedUid === it.uid ? 'Tap again to delete this cold egg' : 'Delete this cold egg'}
                            style={deleteArmedUid === it.uid
                              ? { flexShrink: 0, height: 28, padding: '0 10px', borderRadius: 999, border: '1px solid #dc2626', background: '#dc2626', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }
                              : { flexShrink: 0, width: 28, height: 28, borderRadius: '50%', border: '1px solid rgba(248,113,113,0.7)', background: 'transparent', color: '#fca5a5', fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                          >{deleteArmedUid === it.uid ? 'Delete?' : <PackImg src={PACK_ICON.trash} size={20} round />}</button>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            <div style={{ marginTop: 14 }}>
              <PackFrameEdge flip />
            </div>
            <div style={{ marginTop: 10 }}>
              <Link href="/profile" style={{ color: '#d8b25c', fontWeight: 700, fontSize: 13 }}>
                View full profile →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
