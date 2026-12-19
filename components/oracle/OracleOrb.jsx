// Plain circle orb with label beneath — Oracle actions, no rectangles.
'use client';
import Link from 'next/link';
import { oracleWrapAccent } from '@/lib/oracle/wraps';

export default function OracleOrb({ label, glyph, wrap = 'submit-orb', href = null, onClick = null, disabled = false, type = 'button', size = 64 }) {
  const accent = oracleWrapAccent(wrap);
  const face = {
    width: size, height: size, borderRadius: '50%', flex: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: `radial-gradient(circle at 35% 30%, ${accent}55, #0b1026 72%)`,
    border: `2px solid ${accent}`, color: '#fff', fontSize: 22, fontWeight: 800,
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.45 : 1,
    textDecoration: 'none', boxShadow: `0 0 18px ${accent}44`,
  };
  const inner = disabled || !href
    ? <button type={type} style={face} onClick={onClick} disabled={disabled} aria-label={label}>{glyph}</button>
    : <Link href={href} style={face} aria-label={label}>{glyph}</Link>;
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: size + 24 }}>
      {inner}
      <span style={{ fontSize: 11, color: '#c6cfe9', textAlign: 'center', lineHeight: 1.25 }}>{label}</span>
    </span>
  );
}
