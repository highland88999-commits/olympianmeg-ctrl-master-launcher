// lib/wallet/currencies.js
// Every currency a user holds, in one list (Merlin, Dec 15, 2026):
// the wallet showed $0.00 because it only ever read USD earnings +
// CAD credit and never gold/aether/souls/bars. This module is the
// ONE definition of the currency tiles both /wallet and /profile
// render, so the two pages can never disagree about what exists.
//
// Display only. Wallet lock law: account money stays locked to the
// account and moves only when the user moves/uses/accumulates it —
// nothing here moves anything. Aether is shown as in-game currency
// with NO dollar conversion (never public money pre-flip). Gold's
// in-game rate (100 gold = $1 of in-game value) is labelled in-game.

export const CURRENCY_TILES = [
  {
    id: 'usd', label: 'Earnings', unit: 'USD', glyph: '🏦',
    icon: '/textures/wallet/icon-earnings-vault.webp', tone: '#34d399',
    note: 'Program earnings, accumulating until the vaults open',
    money: true,
  },
  {
    id: 'cad', label: 'Wallet credit', unit: 'CAD', glyph: '💳',
    icon: '/textures/wallet/icon-wallet-credit.webp', tone: '#38bdf8',
    note: 'Stored value for services — not cashable',
    money: true,
  },
  {
    id: 'gold', label: 'Gold', unit: 'gold', glyph: '🪙',
    icon: '/textures/wallet/icon-gold-coin.webp', tone: '#fbbf24',
    note: 'In-game gold · 100 gold = $1 in-game value',
  },
  {
    id: 'aether', label: 'Aether', unit: 'aether', glyph: '◆',
    icon: '/textures/wallet/icon-aether-shard.webp', tone: '#22d3ee',
    note: 'Ledger aether — separate from Earth 2 field aether below; the two are not bridged yet',
  },
  {
    id: 'souls', label: 'Souls', unit: 'souls', glyph: '👻',
    icon: '/textures/wallet/icon-soul-wisp.webp', tone: '#c084fc',
    note: 'Banked in the underworld ledger',
  },
  {
    id: 'bars', label: 'Gold bars', unit: 'bars', glyph: '🧱',
    icon: '/textures/wallet/icon-gold-bar.webp', tone: '#fde68a',
    note: 'Refinery gold bars',
  },
  {
    id: 'e2', label: 'Earth 2 tallies', unit: 'E2', glyph: '🧛',
    icon: '/textures/wallet/icon-e2-tally.webp', tone: '#a78bfa',
    note: 'Earth 2 field tallies (incl. field aether), not ledger balances — not bridged to ledger aether yet',
  },
];

/** $x.xx from cents; null/unknown stays null (never a fake zero). */
export function fmtCents(cents) {
  if (typeof cents !== 'number' || !Number.isFinite(cents)) return null;
  const c = Math.round(cents);
  const sign = c < 0 ? '-' : '';
  const a = Math.abs(c);
  return `$${sign}${Math.floor(a / 100)}.${String(a % 100).padStart(2, '0')}`;
}

/** Integer count with separators; null/unknown stays null. */
export function fmtCount(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return Math.floor(n).toLocaleString('en-US');
}

/**
 * Build the tile view-models from raw balances. Every field may be
 * null (source not set up / not read yet) — the tile then shows —
 * instead of a fake 0. Zero shows only when the ledger says zero.
 * balances: { usdCents, cadCents, gold, aether, souls, bars,
 *             e2Gold, e2Aether }
 */
export function currencyTiles(balances = {}, reasons = {}) {
  const b = balances || {};
  const values = {
    usd: fmtCents(b.usdCents),
    cad: fmtCents(b.cadCents),
    gold: fmtCount(b.gold),
    aether: fmtCount(b.aether),
    souls: fmtCount(b.souls),
    bars: fmtCount(b.bars),
    e2: (typeof b.e2Gold === 'number' || typeof b.e2Aether === 'number')
      ? `${fmtCount(b.e2Gold) ?? '—'} gold · ${fmtCount(b.e2Aether) ?? '—'} aether`
      : null,
  };
  return CURRENCY_TILES.map((t) => ({
    ...t,
    value: values[t.id] ?? null,
    // Why this tile is a dash, in plain words (null when read).
    reason: values[t.id] == null ? (reasons && reasons[t.id]) || null : null,
  }));
}
