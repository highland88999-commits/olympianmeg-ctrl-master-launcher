// Shared golden orb navigation for every News route (landing/archive/studio/
// welcome) so the four pages read as one program. Plain circle orbs, label
// beneath, wrap art face with golden fallback.
import Link from 'next/link';
import { trifoldWrap } from '@/lib/trifold/wraps';

export function TrifoldOrb({ href, label, sub, onClick, wrapId, active, disabled }) {
  const wrap = wrapId ? trifoldWrap(wrapId) : null;
  const face = {
    width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center',
    backgroundColor: '#0d0a04',
    backgroundImage: `linear-gradient(180deg, rgba(10,8,3,0.18), rgba(10,8,3,0.55)), url(${wrap ? wrap.path : ''}), radial-gradient(circle at 35% 30%, #f6e27a, #b8860b 65%, #6b4e00)`,
    backgroundSize: 'cover', backgroundPosition: 'center',
    color: '#fff3c4', fontWeight: 900, fontSize: '0.66rem', textAlign: 'center', padding: 4,
    border: active ? '3px solid #fff3c4' : '2px solid #f6e27a',
    boxShadow: active ? '0 0 0 3px rgba(212,175,55,0.45), 0 4px 18px rgba(212,175,55,0.4)' : '0 4px 18px rgba(212,175,55,0.3)',
    textShadow: '0 1px 3px #000', opacity: disabled ? 0.55 : 1,
  };
  const inner = (<><span style={face}>{label}</span><span style={{ fontSize: '0.72rem', color: '#e8d9a0' }}>{sub || label}</span></>);
  const style = { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, textDecoration: 'none', background: 'none', border: 'none', cursor: disabled ? 'wait' : 'pointer', padding: 0 };
  if (href) return <Link href={href} style={style} aria-label={sub || label} aria-current={active ? 'page' : undefined}>{inner}</Link>;
  return <button type="button" onClick={onClick} disabled={disabled} style={style} aria-label={sub || label} aria-pressed={active || undefined}>{inner}</button>;
}

// current: 'home' | 'archive' | 'studio' | 'welcome'
export default function TrifoldNav({ current }) {
  return (
    <nav aria-label="News pages" style={{ display: 'flex', gap: '1.1rem', flexWrap: 'wrap', justifyContent: 'center', margin: '0 0 1.8rem' }}>
      <TrifoldOrb href="/trifold" label="HOME" sub="This week" wrapId="home-orb" active={current === 'home'} />
      <TrifoldOrb href="/trifold/archive" label="ARCHIVE" sub="Past issues" wrapId="archive-orb" active={current === 'archive'} />
      <TrifoldOrb href="/trifold/studio" label="STUDIO" sub="Editor studio" wrapId="studio-orb" active={current === 'studio'} />
    </nav>
  );
}
