'use client';
// components/ar/AROrb.jsx — the AR toggle, Pokemon-Go style, Olympus art:
// a plain circle orb, gold omega ring with the letters AR built into
// the graphic itself. Top-right. Glows gold when AR is on, calm when
// off. Painted version arrives via the graphics bundle
// (public/textures/ar/ar-toggle-orb.png); this SVG is the procedural
// twin so the look is right before the art returns.
import Link from 'next/link';

export function AROrbArt({ on = false, size = 56 }) {
  const gold = on ? '#ffd97a' : '#c9a227';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true"
      style={{ display: 'block', filter: on ? 'drop-shadow(0 0 10px rgba(255,217,122,0.95))' : 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }}>
      <defs>
        <radialGradient id="arOrbBg" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={on ? '#4a3a8f' : '#2c2358'} />
          <stop offset="100%" stopColor="#120a2e" />
        </radialGradient>
        <linearGradient id="arOrbGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe9a8" />
          <stop offset="55%" stopColor={gold} />
          <stop offset="100%" stopColor="#8a6a00" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill="url(#arOrbBg)" stroke="url(#arOrbGold)" strokeWidth={on ? 4 : 3} />
      {/* omega ring */}
      <path d="M50 16 a26 26 0 1 1 -14 46 l-7 9 h13 l4 -7 a18 18 0 1 0 8 0 l4 7 h13 l-7 -9 a26 26 0 0 1 -14 -46 z"
        fill="none" stroke="url(#arOrbGold)" strokeWidth="4.5" strokeLinejoin="round" />
      {/* AR letters built into the art */}
      <text x="50" y="60" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif"
        fontWeight="800" fontSize="25" letterSpacing="1.5" fill="url(#arOrbGold)">AR</text>
      <circle cx="50" cy="50" r="47" fill="none" stroke={on ? 'rgba(255,217,122,0.55)' : 'transparent'} strokeWidth="1.5" />
    </svg>
  );
}

// Fixed top-right toggle. With href it opens that realm's AR mode;
// with onClick it toggles AR in place (UniversalAR camera on/off).
export default function AROrb({ href = null, on = false, onClick = null, top = 10, right = 12 }) {
  const inner = (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <AROrbArt on={on} />
      <span style={{
        fontSize: 9, letterSpacing: 2, fontWeight: 800,
        color: on ? '#ffd97a' : '#e8e2ff', textShadow: '0 1px 4px #000',
      }}>AR</span>
    </span>
  );
  const style = {
    position: 'fixed', top, right, zIndex: 60, textDecoration: 'none',
    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
    WebkitUserSelect: 'none', userSelect: 'none', touchAction: 'manipulation',
  };
  if (href) return <Link href={href} aria-label="Open AR mode" style={style}>{inner}</Link>;
  return (
    <button type="button" aria-label={on ? 'Turn AR off' : 'Turn AR on'} aria-pressed={on}
      onClick={onClick} style={style}>{inner}</button>
  );
}
