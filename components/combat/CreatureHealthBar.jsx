// components/combat/CreatureHealthBar.jsx — one HUD bar for every
// creature (Merlin Dec 21 2026): shield segment (cyan) over health
// (green->amber->red), species/tier label, INVULNERABLE for the
// Sentinel-dragon exception. Pure presentational; pools come from
// lib/combat/creature-vitals.js.
import { creatureBarFractions } from '@/lib/combat/creature-vitals';

export default function CreatureHealthBar({ creature, label, width = 180 }) {
  if (!creature) return null;
  const { hpFrac, shieldFrac } = creatureBarFractions(creature);
  const hpColor = hpFrac > 0.5 ? '#3dff8a' : hpFrac > 0.25 ? '#ffb84d' : '#ff5544';
  return (
    <div style={{ width, fontFamily: 'system-ui, sans-serif', pointerEvents: 'none' }}>
      {(label || creature.species) && (
        <div style={{ fontSize: 10, letterSpacing: 1, color: '#e8f4ff', textShadow: '0 1px 3px #000', marginBottom: 2 }}>
          {label || String(creature.species).toUpperCase()}
          {creature.invulnerable ? ' · INVULNERABLE' : ''}
        </div>
      )}
      {creature.maxShield > 0 && (
        <div style={{ height: 4, background: 'rgba(255,255,255,0.15)', borderRadius: 2, marginBottom: 2, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${shieldFrac * 100}%`, background: '#4dc9ff', transition: 'width 0.15s' }} />
        </div>
      )}
      <div style={{ height: 7, background: 'rgba(255,255,255,0.15)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${hpFrac * 100}%`, background: hpColor, transition: 'width 0.15s' }} />
      </div>
      <div style={{ fontSize: 9, color: '#cfe6ff', textShadow: '0 1px 3px #000', marginTop: 1 }}>
        {Math.ceil(creature.hp)}/{creature.maxHp}
        {creature.maxShield > 0 ? ` · ⛨ ${Math.ceil(creature.shield)}/${creature.maxShield}` : ''}
      </div>
    </div>
  );
}
