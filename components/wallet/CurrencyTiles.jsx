'use client';

// components/wallet/CurrencyTiles.jsx
// The one balance-tile grid /wallet and /profile both render
// (Merlin, Dec 15, 2026): every currency, same tiles, same numbers,
// so the pages can never disagree. Icon discs are the delivered
// wallet graphics (Dec 15, 2026) at /textures/wallet/icon-*.webp;
// the glyph shows through only if an image fails to load.

import { useState } from 'react';
import { currencyTiles } from '@/lib/wallet/currencies';

function TileIcon({ tile }) {
  const [broken, setBroken] = useState(false);
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative', flexShrink: 0, width: 46, height: 46,
        borderRadius: '50%', display: 'grid', placeItems: 'center',
        fontSize: '1.35rem', color: tile.tone,
        background: `radial-gradient(circle at 35% 30%, ${tile.tone}33, rgba(10,14,28,0.9) 70%)`,
        border: `1px solid ${tile.tone}66`,
        boxShadow: `0 0 14px ${tile.tone}33, inset 0 0 10px ${tile.tone}22`,
        overflow: 'hidden',
      }}
    >
      {tile.glyph}
      {!broken && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tile.icon} alt="" width={46} height={46}
          onError={() => setBroken(true)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
    </span>
  );
}

export default function CurrencyTiles({ balances, reasons, loading = false, compact = false }) {
  const tiles = currencyTiles(balances, reasons);
  return (
    <div
      role="list" aria-label="All currency balances"
      style={{
        display: 'grid', gap: '0.6rem',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))',
      }}
    >
      {tiles.map((tile) => (
        <div
          key={tile.id} role="listitem"
          style={{
            display: 'flex', gap: '0.7rem', alignItems: 'center', minWidth: 0,
            border: `1px solid ${tile.tone}44`, borderRadius: 14,
            padding: compact ? '0.6rem 0.7rem' : '0.8rem 0.9rem',
            background:
              `linear-gradient(160deg, ${tile.tone}14, transparent 55%), ` +
              'linear-gradient(180deg, rgba(143,216,255,0.05), rgba(13,18,38,0.92))',
            boxShadow: `inset 0 0 18px ${tile.tone}11`,
          }}
        >
          <TileIcon tile={tile} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.68rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#8b91a8', overflowWrap: 'anywhere', lineHeight: 1.3 }}>
              {tile.label} · {tile.unit}
            </div>
            <div
              style={{
                fontSize: compact ? '1.15rem' : '1.35rem', fontWeight: 800,
                color: tile.tone, fontVariantNumeric: 'tabular-nums',
                overflowWrap: 'anywhere', lineHeight: 1.2,
              }}
            >
              {loading ? '…' : tile.value ?? '—'}
            </div>
            {tile.value == null && !loading && tile.reason ? (
              <div style={{ fontSize: '0.72rem', color: '#fcd9a8', lineHeight: 1.35 }}>{tile.reason}</div>
            ) : !compact ? (
              <div style={{ fontSize: '0.72rem', color: '#8b91a8', lineHeight: 1.35 }}>{tile.note}</div>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
