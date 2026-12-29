'use client';

// components/profile/BackpackSection.jsx
// THE BACKPACK on the profile (Merlin, 2026-10-23): the pack that
// follows the traveller into every realm. The header reads the
// REAL server balances (gold + aether from their ledgers, gold
// bars from the refinery save) — the pack displays the currency,
// the ledgers own it. Below: the chosen pack style (GTA-flavoured
// packs lead the shelf) rendered as the pack's frame, and the
// contents grouped Weapons / Materials / Collectibles /
// Consumables. Earth 2's field tallies (Dracula & Hammond
// counters) ride in the record too and are labelled as what they
// are — field tallies, not ledger balances.
//
// Contents come from the backpack store (lib/backpack/store.js):
// account-persisted when signed in, device-local when not — the
// section says which, in plain words. The groups come from the
// ONE canonical list (lib/backpack/groups.js) so every kind has
// a visible home: Medusa's head, the flaming chain and Other all
// render here. Raised dinos do NOT render here — they live in
// the realm panel (the companion panel), and duplicating them
// would show each dino twice. Souls ride in the currency header
// as a tally (the underworld ledger owns them; the pack displays
// them, never mints them).

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  BACKPACK_STYLES,
  activeSecondaryEntry,
  backpackStyleById,
  equippedWeaponEntry,
  itemsOfKind,
  lightsaberEntry,
  memoryOrbByline,
  setActiveSecondary,
  setActiveWeapon,
  setBackpackStyle,
} from '@/lib/backpack/backpack';
import { BACKPACK_KIND_GROUPS } from '@/lib/backpack/groups';
import { useBackpack, updateBackpack } from '@/lib/backpack/store';
import { fossilItemsFromRecord, sacCount } from '@/lib/backpack/earth2-bridge';
import OrbButton, { OrbVisual, HOLO_SHEEN } from '@/components/backpack/OrbButton';
import MaterialsOrb from '@/components/backpack/MaterialsOrb';
import {
  MATERIALS_DEFAULT_EXPANDED, toggleMaterialsExpanded,
} from '@/lib/backpack/materials-orb';
import usePackTrophies from '@/components/backpack/usePackTrophies';
import { trophyDetailFor } from '@/lib/backpack/trophies';
import PortalGunCard from '@/components/PortalGunCard';
import CurrencyTiles from '@/components/wallet/CurrencyTiles';
import {
  PACK_CARD_EQUIPPED, PACK_CARD_SABER, PACK_HEADER_BANNER, PACK_ICON,
  PACK_PANEL_BY_STYLE, packPanelPath,
} from '@/lib/backpack/art';
import {
  CurrencyIcon, EmptySlot, ItemIcon, KindIcon, LockedSlot, PackArtStyle,
  PackDivider, PackFrameEdge, PackImg, WeaponThumb,
} from '@/components/backpack/PackArt';

async function authHeaders() {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data && data.session && data.session.access_token;
    return token ? { Authorization: `Bearer ${token}` } : null;
  } catch {
    return null;
  }
}

const RETICLE_GLYPH = { crosshair: '✛', dot: '•', chevron: '»' };

export default function BackpackSection() {
  const record = useBackpack();
  const [balances, setBalances] = useState({ gold: null, aether: null, bars: null, usdCents: null, cadCents: null, souls: null });
  const [signedIn, setSignedIn] = useState(null); // null = checking (never flash "signed out")
  const [balancesLoading, setBalancesLoading] = useState(true);
  const [balanceReasons, setBalanceReasons] = useState(null);
  // The selected orb for head / chain / Other rows (tap to
  // select -> the row's detail opens; weapons use the equipped
  // state itself as their selection, so they need none).
  const [selectedUid, setSelectedUid] = useState(null);
  // MATERIALS INTO AN ORB (Merlin, Dec 28 2026 late): the
  // Materials group is minimized into its orb by default here
  // too — same law as the realm panel. Clicking the orb expands
  // the materials the user has; clicking it again minimizes
  // the list back into the orb.
  const [materialsOpen, setMaterialsOpen] = useState(MATERIALS_DEFAULT_EXPANDED);
  // Trophies + souls: the server statuses for the head/chain
  // rows, the soul tally, and the heal that puts Merlin's own
  // earned head (and chain) into his pack on sign-in.
  const trophies = usePackTrophies(signedIn);

  useEffect(() => {
    let alive = true;
    (async () => {
      const headers = await authHeaders();
      if (!headers) {
        if (alive) { setSignedIn(false); setBalancesLoading(false); }
        return;
      }
      if (alive) setSignedIn(true);
      try {
        const [goldRes, refRes, walletRes] = await Promise.all([
          fetch('/api/economy/balance', { headers, cache: 'no-store' }),
          fetch('/api/economy/refinery/state', { headers, cache: 'no-store' }),
          fetch('/api/wallet', { headers, cache: 'no-store' }),
        ]);
        const goldData = await goldRes.json().catch(() => null);
        const refData = await refRes.json().catch(() => null);
        const walletData = await walletRes.json().catch(() => null);
        if (!alive) return;
        const cur = walletData && walletData.currencies ? walletData.currencies : {};
        const reasons = walletData && walletData.currency_reasons ? walletData.currency_reasons : {};
        setBalanceReasons({
          ...reasons,
          cad: walletData && walletData.credit && walletData.credit.ready
            ? null
            : (walletData && walletData.credit && walletData.credit.reason)
              || 'Wallet credit is being set up — CAD will show once it is ready.',
          usd: walletData && walletData.wallet ? null : 'Earnings could not be read just now.',
        });
        setBalances({
          gold: typeof cur.gold === 'number' ? cur.gold
            : goldData && typeof goldData.gold === 'number' ? goldData.gold : null,
          aether: typeof cur.aether === 'number' ? cur.aether
            : refData && typeof refData.aetherBalance === 'number' ? refData.aetherBalance : null,
          bars: typeof cur.bars === 'number' ? cur.bars
            : refData && refData.saved && refData.saved.gameState
              ? Math.max(0, Math.floor(Number(refData.saved.gameState.bars) || 0))
              : null,
          souls: typeof cur.souls === 'number' ? cur.souls : null,
          usdCents: walletData && walletData.wallet
            && typeof walletData.wallet.available_cents === 'number'
            ? walletData.wallet.available_cents : null,
          cadCents: walletData && walletData.credit && walletData.credit.ready
            && typeof walletData.credit.balance_cents === 'number'
            ? walletData.credit.balance_cents : null,
        });
      } catch {
        // balances stay null and render as — with the reason
        // (never a fake number, never a bare dash)
        if (alive) setBalanceReasons({
          usd: 'Balances could not be read just now — refresh to try again.',
          cad: 'Balances could not be read just now — refresh to try again.',
          gold: 'Balances could not be read just now — refresh to try again.',
          aether: 'Balances could not be read just now — refresh to try again.',
          souls: 'Balances could not be read just now — refresh to try again.',
          bars: 'Balances could not be read just now — refresh to try again.',
        });
      } finally {
        if (alive) setBalancesLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const style = backpackStyleById(record.style) || BACKPACK_STYLES[0];
  const fossils = useMemo(() => fossilItemsFromRecord(record), [record]);
  const sacs = sacCount(record);
  const equipped = equippedWeaponEntry(record);
  const secondary = activeSecondaryEntry(record);
  const saber = lightsaberEntry(record);
  const saberEquipped = saber && equipped && equipped.uid === saber.uid;
  const REALM_LABELS = {
    hub: 'the hub', 'earth-2': 'Earth 2', 'star-wars': 'Star Wars',
    'middle-earth': 'Middle-earth', 'hollow-earth': 'the Monsterverse',
    mars: 'Mars', planet: 'a planet realm',
  };
  const equippedRealmLabel = record.activeWeaponRealm
    ? (REALM_LABELS[record.activeWeaponRealm] || record.activeWeaponRealm)
    : null;
  // Dinosaurs are NOT grouped here: they render in the realm
  // panel (the companion panel — BackpackHud puts them first).
  // Duplicating them into this section would show each dino
  // twice on the profile's own page.
  const groups = useMemo(
    () => BACKPACK_KIND_GROUPS
      .filter((g) => g.kind !== 'dino')
      .map((g) => ({ ...g, items: itemsOfKind(record, g.kind) })),
    [record]
  );
  const totalItems = groups.reduce((n, g) => n + g.items.reduce((m, e) => m + e.qty, 0), 0);

  const fmt = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : '—');

  return (
    <section
      aria-label="Backpack"
      className="rounded-2xl border-2 p-4 sm:p-5"
      style={{
        borderColor: style.trim,
        backgroundImage: `${HOLO_SHEEN}, linear-gradient(160deg, rgba(10,10,18,0.78) 0%, rgba(10,10,18,0.90) 55%), url(${packPanelPath(style.id)}), url(/textures/wallet/backpack-panel-backdrop.jpg)`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        boxShadow: `0 0 24px ${style.trim}33, 0 0 40px rgba(143,216,255,0.10) inset`,
      }}
    >
      <PackArtStyle />
      <PackFrameEdge />
      <div className="flex flex-wrap items-start justify-between gap-3 mb-1">
        <h2 className="text-sm font-bold tracking-[0.3em] uppercase text-neutral-100 flex items-center gap-2">
          <PackImg src={PACK_ICON.backpack} size={30} round /> Backpack
        </h2>
        <span
          className="text-[11px] font-bold tracking-widest uppercase rounded-full px-2.5 py-1 border max-w-full break-words text-center"
          style={{ color: style.accent, borderColor: `${style.trim}88` }}
        >
          {style.name}
        </span>
      </div>
      <p className="text-xs text-neutral-400 mb-4">
        Your pack follows you into every realm. Forged weapons live here; your currency
        rides in the header. {signedIn === null
          ? 'Checking your sign-in…'
          : signedIn
            ? 'Saved to your account — it meets you on any device you sign in on.'
            : 'You are signed out, so this pack lives on this device only.'}
      </p>

      {/* Equipped weapon — the one the realms fight with, set from
          any realm's backpack panel; the realm note names where
          the last equip happened. */}
      <div
        className="pack-glow-pulse rounded-xl border border-amber-200/40 px-3 py-2 mb-4"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(10,10,18,0.62), rgba(10,10,18,0.80)), url(${equipped ? PACK_CARD_EQUIPPED : PACK_HEADER_BANNER})`,
          backgroundSize: 'cover', backgroundPosition: 'center',
        }}
      >
        <p className="text-sm flex items-center gap-3">
          {equipped && <WeaponThumb entry={equipped} size={42} selected />}
          {equipped ? (
            <span className="min-w-0 flex-1 break-words">Equipped: <strong className="text-amber-200">{equipped.name}</strong>
              {equippedRealmLabel ? <span className="text-neutral-300"> — last equipped in {equippedRealmLabel}</span> : null}</span>
          ) : (
            <span className="min-w-0 flex-1 break-words">No weapon equipped — open the backpack button in any realm to equip one.</span>
          )}
        </p>
      </div>

      {/* Lightsaber slot (Merlin, 2026-10-24): a link to the
          Kyber Smith's crystal forge until the first saber is
          created, then the saber itself lives here, with the
          same global Equip/Unequip as the realm panels — the orb
          is the control (lit = equipped, tap to change it). */}
      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-cyan-300/25 px-3 py-2 text-sm mb-4"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(6,12,20,0.72), rgba(6,12,20,0.86)), url(${PACK_CARD_SABER})`,
          backgroundSize: 'cover', backgroundPosition: 'center',
        }}
      >
        <span className="font-bold flex items-center gap-2">
          <PackImg src={PACK_ICON.saberHilt} size={26} /> Lightsaber
        </span>
        {!saber ? (
          <>
            <LockedSlot size={42} />
            <Link href="/saber-forge" className="text-cyan-100 underline font-bold">
              Forge your first saber →
            </Link>
          </>
        ) : (
          <>
            <OrbButton
              selected={saberEquipped}
              tone="cyan"
              label={saberEquipped ? `Unequip ${saber.name}` : `Equip ${saber.name}`}
              onSelect={() => updateBackpack((rec) => setActiveWeapon(rec, saberEquipped ? null : saber.uid))}
            />
            <WeaponThumb entry={saber} size={38} selected={!!saberEquipped} />
            <span className="font-semibold text-neutral-100 min-w-0 break-words">{saber.name}</span>
            {typeof saber.meta.damage === 'number' && (
              <span className="text-xs text-neutral-400">dmg {saber.meta.damage}</span>
            )}
            {saberEquipped && (
              <span className="text-amber-200 font-bold text-xs shrink-0">Equipped</span>
            )}
          </>
        )}
        {!saber && (
          <span className="text-xs text-neutral-400">build your own at the lightsaber forge</span>
        )}
        {saber && (
          <Link href="/saber-forge" className="text-xs text-cyan-100 underline font-bold">
            Re-forge or build another →
          </Link>
        )}
      </div>

      {/* Portal Gun (Merlin, 2026-11-13): earned at 10 portals, fired
          from the pack — the same card rides in the realm panels. */}
      <PortalGunCard />

      {/* Currency header — the SAME tiles /wallet renders, same
          ledgers, so profile and wallet can never disagree
          (Merlin, Dec 15, 2026). */}
      <div className="mb-4">
        <CurrencyTiles compact loading={balancesLoading} reasons={signedIn === false ? {
          usd: 'Sign in to see your balances.', cad: 'Sign in to see your balances.',
          gold: 'Sign in to see your balances.', aether: 'Sign in to see your balances.',
          souls: 'Sign in to see your balances.', bars: 'Sign in to see your balances.',
        } : balanceReasons} balances={{
          usdCents: balances.usdCents,
          cadCents: balances.cadCents,
          gold: balances.gold,
          aether: balances.aether,
          souls: trophies.souls ?? balances.souls,
          bars: balances.bars,
          e2Gold: record.tallies.gold,
          e2Aether: record.tallies.aether,
        }} />
        <p className="text-[11px] text-neutral-500 mt-2">
          Full wallet, payout destinations and history live in your{' '}
          <Link href="/wallet" className="text-amber-200 underline">Wallet</Link>.
        </p>
      </div>

      {/* Style picker — the pack's frame. One orb per style (the
          orb is the selection: lit = the pack's style). Colourway
          rows, 44px+. */}
      <div className="mb-5">
        <div id="backpack-style-label" className="text-[11px] tracking-[0.25em] uppercase text-neutral-400 mb-2">
          Pack style
        </div>
        <div role="radiogroup" aria-labelledby="backpack-style-label" className="flex flex-col gap-2">
          {BACKPACK_STYLES.map((s) => {
            const active = s.id === record.style;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`Pack style ${s.name}`}
                onClick={() => updateBackpack((rec) => setBackpackStyle(rec, s.id))}
                className="min-h-[44px] rounded-xl border-2 px-3 py-2 flex items-center gap-3 text-left transition-transform"
                style={{
                  borderColor: active ? s.trim : 'rgba(255,255,255,0.14)',
                  background: s.shell,
                  transform: 'scale(1)',
                }}
              >
                <OrbVisual selected={active} />
                <PackImg src={PACK_PANEL_BY_STYLE[s.id]} size={44} style={{ borderRadius: 10 }} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-xs font-bold" style={{ color: s.accent }}>{s.name}</span>
                  <span className="block text-[10px] text-neutral-400">{s.blurb}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contents, grouped. */}
      {totalItems === 0 ? (
        <p className="text-sm text-neutral-300">
          <EmptySlot size={52} label={(
            <span>Your pack is empty — for now. Hunt Earth 2, trade with its strange residents,
            or <Link href="/world-engine/weapons" className="text-amber-200 underline">forge your first weapon</Link>.</span>
          )} />
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((g) => (g.items.length ? (
            <div key={g.kind}>
              <PackDivider />
              {g.kind === 'material' ? (
                <div className="mb-2 mt-2 text-neutral-100">
                  <MaterialsOrb
                    items={g.items}
                    expanded={materialsOpen}
                    onToggle={() => setMaterialsOpen((v) => toggleMaterialsExpanded(v))}
                  />
                </div>
              ) : (
                <h3 className="text-[11px] tracking-[0.25em] uppercase text-neutral-300 mb-2 mt-2 flex items-center gap-2">
                  <KindIcon kind={g.kind} /> {g.label}
                </h3>
              )}
              {(g.kind !== 'material' || materialsOpen) && (
              <ul className="flex flex-col gap-1.5">
                {g.items.map((e) => {
                  // ORBS (Merlin, 2026-11-15): selection is an orb.
                  // Weapons: the orb equips (lit = equipped, tap to
                  // change it — selection IS the use). Head, chain
                  // and Other: the orb selects the row and opens its
                  // detail (their uses live where they work — the
                  // head petrifies in the lair, the chain throws anywhere
                  // in Olympus — so the pack shows, never fires).
                  // Materials / collectibles / consumables keep
                  // today's display: their use is at a merchant or
                  // an upgrade bench, and the trade is the use.
                  const isWeapon = e.kind === 'weapon';
                  // CHAIN EQUIP (Merlin Dec 27 2026): the chain
                  // equips as the held weapon here too — same
                  // radio orb as weapons, not select-only.
                  const isChain = e.kind === 'flaming-chain';
                  const isSecondary = isChain || e.kind === 'medusa-head';
                  const isEquipped = isWeapon && equipped && equipped.uid === e.uid;
                  const isSecondaryEquipped = isSecondary && secondary && secondary.uid === e.uid;
                  const selectable = e.kind === 'other' || (e.kind === 'collectible' && e.meta && e.meta.keepsake === true);
                  const selected = (selectable && selectedUid === e.uid) || isSecondaryEquipped;
                  return (
                    <li
                      key={e.uid}
                      className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg bg-white/[0.04] border border-white/10 px-3 py-2 text-sm"
                      style={{ backgroundImage: HOLO_SHEEN }}
                    >
                      {(isWeapon || isSecondary || selectable) && (
                        <OrbButton
                          selected={isWeapon ? !!isEquipped : isSecondary ? !!isSecondaryEquipped : selected}
                          label={isWeapon
                            ? (isEquipped ? `Unequip ${e.name}` : `Equip ${e.name}`)
                            : isSecondary
                              ? (isSecondaryEquipped ? `Unequip secondary ${e.name}` : `Equip secondary ${e.name}`)
                              : `Select ${e.name}`}
                          onSelect={() => {
                            if (isWeapon) updateBackpack((rec) => setActiveWeapon(rec, isEquipped ? null : e.uid));
                            else if (isSecondary) updateBackpack((rec) => setActiveSecondary(rec, isSecondaryEquipped ? null : e.uid));
                            else setSelectedUid(selected ? null : e.uid);
                          }}
                        />
                      )}
                      {isWeapon
                        ? <WeaponThumb entry={e} size={42} selected={!!isEquipped} />
                        : <ItemIcon entry={e} size={36} />}
                      <div className="min-w-0 break-words" style={{ flex: '1 1 140px' }}>
                        <span className="font-semibold text-neutral-100">{e.name}</span>
                        {e.qty > 1 && <span className="text-neutral-400 text-xs"> × {e.qty}</span>}
                        {e.kind === 'memory-orb' && memoryOrbByline(e) && (
                          <span className="block text-xs text-neutral-400 mt-0.5">{memoryOrbByline(e)}</span>
                        )}
                        {e.kind === 'weapon' && e.meta && (
                          <span className="text-xs text-neutral-400">
                            {' '}{e.meta.weaponClass || 'blade'}
                            {typeof e.meta.damage === 'number' ? ` · dmg ${e.meta.damage}` : ''}
                            {e.meta.rarity ? ` · ${e.meta.rarity}` : ''}
                          </span>
                        )}
                        {e.meta && e.meta.fossil && (
                          <span className="text-xs text-neutral-400">
                            {' '}{e.meta.fossil.speciesName || e.meta.fossil.species} · {e.meta.fossil.condition} · {e.meta.fossil.goldValue}g
                          </span>
                        )}
                        {selected && (
                          <span className="block text-xs text-neutral-400 mt-0.5">{trophyDetailFor(e, trophies)}</span>
                        )}
                        {selected && e.meta && e.meta.art && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={e.meta.art} alt="The Camelot knighting scroll: Defender of Camelot and all its subsidiaries" className="block w-full max-w-[520px] h-auto mt-2 rounded-[10px] border border-amber-200/60" />
                        )}
                      </div>
                      {isWeapon && isEquipped && (
                        <span className="text-amber-200 font-bold text-xs shrink-0">Equipped</span>
                      )}
                      {isSecondaryEquipped && (
                        <span className="text-amber-200 font-bold text-xs shrink-0 break-words max-w-full">Secondary equipped</span>
                      )}
                      {isChain && (
                        <span className="text-xs text-neutral-400 min-w-0 break-words" style={{ flex: '1 1 160px' }}>{isSecondaryEquipped ? 'Secondary active — CHAIN orb in combat' : 'Tap the circle to equip as secondary'}</span>
                      )}
                      {e.kind === 'weapon' && e.meta && e.meta.reticle && (
                        <span
                          className="rounded-full border border-cyan-300/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-cyan-100 max-w-full break-words"
                          title="Reticle — every weapon ships with one"
                        >
                          {RETICLE_GLYPH[e.meta.reticle.style] || '◎'} {e.meta.reticle.style}
                        </span>
                      )}
                      {e.kind === 'weapon' && e.meta && e.meta.aiGenerated && e.meta.forgedBy && (
                        <span
                          className="rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-100 max-w-full break-words"
                          title="AI-created by a patron smith at the Weapons Forge"
                        >
                          ✨ Forged by {({ hammond: 'John Hammond', dracula: 'Dracula', dwarf: 'the Dwarven Smith', kyber: 'the Kyber Smith' })[e.meta.forgedBy] || 'a patron smith'}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              )}
            </div>
          ) : null))}
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 text-xs text-neutral-500">
        <span className="flex items-center gap-1.5"><CurrencyIcon name="fossil" /> Fossils held: {fossils.length}</span>
        <span className="flex items-center gap-1.5"><CurrencyIcon name="bloodSac" /> Blood sacs: {sacs}</span>
        <Link href="/world-engine/weapons" className="text-amber-200 underline">Visit the Weapons Forge</Link>
      </div>
      <div className="mt-4"><PackFrameEdge flip /></div>
    </section>
  );
}
