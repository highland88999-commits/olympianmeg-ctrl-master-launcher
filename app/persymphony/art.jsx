'use client';

// app/persymphony/art.jsx — Music Arena surface pieces over the
// verified catalog art in ./art.js: a backdrop band for page
// headers and the instrument disc for a show card. Decorative
// only (aria-hidden art, real text stays in the children).

import { ARENA_ART, instrumentIconFor } from './art';

export function ArenaBand({ art, children, className = '' }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-amber-400/25 ${className}`}
      style={{
        backgroundImage: `linear-gradient(rgba(5,3,1,0.55), rgba(7,13,29,0.88)), url(${art})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="relative p-4 sm:p-5">{children}</div>
    </div>
  );
}

export function InstrumentDisc({ performanceType, size = 40 }) {
  const icon = instrumentIconFor(performanceType);
  if (!icon) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={icon.src}
      alt=""
      title={icon.label}
      aria-hidden="true"
      className="shrink-0 rounded-full object-cover border border-amber-400/40"
      style={{ width: size, height: size }}
    />
  );
}

export function LyreMark({ size = 40 }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ARENA_ART.lyre}
      alt=""
      aria-hidden="true"
      className="shrink-0 rounded-full object-cover border border-amber-400/40"
      style={{ width: size, height: size }}
    />
  );
}
