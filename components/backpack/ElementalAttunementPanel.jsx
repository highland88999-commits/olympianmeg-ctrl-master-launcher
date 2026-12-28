'use client';

// components/backpack/ElementalAttunementPanel.jsx — the backpack
// face of elemental attunement (Merlin approved, Dec 22 2026):
// orbs earned in the Monsterverse unlock elements forever, one
// primary equips now, a secondary unlocks later, and the aura
// travels into every world. This panel is the equip UI — it
// rides in BackpackHud so it is reachable from every realm the
// pack lives in. Law + numbers: lib/combat/
// elemental-attunement.js; persistence: its store sibling.

import { useState } from 'react';
import {
  ATTUNEMENT_MULTIPLIERS, attunementSummary,
} from '@/lib/combat/elemental-attunement';
import {
  currentWizardElemental, equipPrimaryElement, equipSecondaryElement,
  useElementalAttunement,
} from '@/lib/combat/elemental-attunement-store';

const REASON_TEXT = {
  locked: 'Not earned yet — collect that element\'s orb in Hollow Earth.',
  'secondary-locked': 'Secondary slot is still locked.',
  'same-as-primary': 'That is your primary — pick a different secondary.',
  'unknown-element': 'Unknown element.',
};

export default function ElementalAttunementPanel() {
  const state = useElementalAttunement();
  const summary = attunementSummary(state);
  const [slotMode, setSlotMode] = useState('primary');
  const [message, setMessage] = useState(null);
  const progress = summary.secondaryProgress;
  const aura = summary.aura;
  const wizard = currentWizardElemental();

  const tapElement = (row) => {
    if (!row.unlocked) {
      setMessage(`${row.label} is locked — earn a ${row.label.toLowerCase()} orb in Hollow Earth to attune it forever.`);
      return;
    }
    const verdict = slotMode === 'primary'
      ? equipPrimaryElement(row.slot === 'primary' ? null : row.element)
      : equipSecondaryElement(row.slot === 'secondary' ? null : row.element);
    setMessage(verdict.ok
      ? (row.slot === slotMode
        ? `${row.label} unequipped.`
        : `${row.label} equipped as your ${slotMode}.`)
      : (REASON_TEXT[verdict.reason] || 'That equip was refused.'));
  };

  const slotChip = (mode, label, disabled) => (
    <button
      key={mode}
      type="button"
      aria-pressed={slotMode === mode}
      disabled={disabled}
      onClick={() => { setSlotMode(mode); setMessage(null); }}
      style={{
        minHeight: 36, maxWidth: '100%', overflowWrap: 'anywhere', padding: '6px 12px', borderRadius: 999,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontWeight: 700, fontSize: 12,
        border: '1px solid rgba(255,217,138,0.65)',
        background: slotMode === mode ? '#d8b25c' : 'rgba(0,0,0,0.5)',
        color: slotMode === mode ? '#1a1426' : '#ffd98a',
        opacity: disabled ? 0.45 : 1,
      }}
    >{label}</button>
  );

  return (
    <div
      data-testid="elemental-attunement-panel"
      style={{
        fontSize: 13, marginTop: 10, padding: '0.65rem 0.75rem', borderRadius: 14,
        background: 'linear-gradient(135deg, rgba(10,10,18,0.62), rgba(10,10,18,0.78))',
        border: `1px solid ${aura ? aura.color : 'rgba(255,217,138,0.45)'}`,
        boxShadow: aura ? `0 0 18px ${aura.color}55 inset` : 'none',
      }}
    >
      <div style={{ fontWeight: 800, letterSpacing: 1, overflowWrap: 'anywhere' }}>
        ✦ ELEMENTAL ATTUNEMENT
      </div>
      <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
        {aura
          ? <><span style={{ color: aura.color, fontWeight: 800 }}>{aura.label}</span>
            {' '}· aura travels with you · matching element hits harder, opposing weaker</>
          : summary.unlocked.length
            ? 'Elements unlocked — tap one to equip it as your primary.'
            : 'No attunement yet — earn an elemental orb in Hollow Earth and that element is yours forever.'}
      </div>
      {wizard && (
        <div style={{ fontSize: 12, marginTop: 4, lineHeight: 1.45 }}>
          <span aria-hidden="true">🧙 </span>
          <span style={{ color: wizard.color, fontWeight: 800 }}>
            {wizard.name}: {wizard.label} innate
          </span>
          {' '}· {wizard.power} — your wizard element leads the aura and
          your hits; earned orbs below still equip underneath it.
          <br />
          Any weapon you attack with casts {wizard.primaryDef.label} elemental
          damage; a staff shoots severe {wizard.primaryDef.label} orbs.
          {wizard.effectLabel ? <> {wizard.effectLabel}</> : null}
          {wizard.secondaryEffectLabel ? <> Undertow: {wizard.secondaryEffectLabel}</> : null}
        </div>
      )}
      <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2 }}>
        {summary.totalEarned} orb{summary.totalEarned === 1 ? '' : 's'} earned lifetime
        {' · '}
        {progress.unlocked
          ? 'secondary slot unlocked'
          : `secondary unlocks at ${progress.needed} earned (${progress.earned}/${progress.needed})`}
        {' · '}spending orbs never un-attunes you
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        {slotChip('primary', summary.primary ? `Primary: ${summary.rows.find((r) => r.element === summary.primary).label}` : 'Primary', false)}
        {slotChip('secondary', progress.unlocked
          ? (summary.secondary ? `Secondary: ${summary.rows.find((r) => r.element === summary.secondary).label}` : 'Secondary')
          : `Secondary 🔒 ${progress.earned}/${progress.needed}`, !progress.unlocked)}
      </div>
      <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
        Tap an element to equip it in the chosen slot; tap it again to unequip.
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        {summary.rows.map((row) => {
          const isPrimary = row.slot === 'primary';
          const isSecondary = row.slot === 'secondary';
          return (
            <span
              key={row.element}
              style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', width: 58, maxWidth: '100%' }}
            >
              <button
                type="button"
                aria-label={row.unlocked
                  ? `${isPrimary || isSecondary ? 'Unequip' : `Equip as ${slotMode}`} ${row.label} (${row.earned} earned lifetime)`
                  : `${row.label} locked — earn a ${row.label} orb in Hollow Earth`}
                aria-pressed={isPrimary || isSecondary}
                onClick={() => tapElement(row)}
                style={{
                  width: 44, height: 44, minWidth: 44, minHeight: 44, borderRadius: '50%',
                  padding: 0, cursor: 'pointer', fontSize: 19,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: isPrimary
                    ? `3px solid ${row.color}`
                    : isSecondary
                      ? `3px dashed ${row.color}`
                      : `2px solid ${row.unlocked ? row.color : 'rgba(255,255,255,0.25)'}`,
                  background: isPrimary || isSecondary
                    ? `${row.color}44`
                    : 'rgba(0,0,0,0.5)',
                  color: '#fff',
                  opacity: row.unlocked ? 1 : 0.45,
                  filter: row.unlocked ? 'none' : 'grayscale(1)',
                }}
              >{row.unlocked ? row.icon : '🔒'}</button>
              <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.5, color: row.unlocked ? row.color : '#9fb6c9', textAlign: 'center', lineHeight: 1.25, maxWidth: '100%', overflowWrap: 'anywhere' }}>
                {row.label}
                {isPrimary ? ' ★' : isSecondary ? ' ☆' : ''}
              </span>
              <span style={{ fontSize: 9, opacity: 0.7, textAlign: 'center', lineHeight: 1.25, maxWidth: '100%', overflowWrap: 'anywhere' }}>
                {row.unlocked ? `${row.earned} earned` : 'locked'}
              </span>
            </span>
          );
        })}
      </div>

      <div style={{ fontSize: 11, opacity: 0.8, marginTop: 6, lineHeight: 1.45 }}>
        Primary vs matching element ×{ATTUNEMENT_MULTIPLIERS.primaryMatching},
        vs opposing ×{ATTUNEMENT_MULTIPLIERS.primaryOpposing};
        secondary at half strength (×{ATTUNEMENT_MULTIPLIERS.secondaryMatching} / ×{ATTUNEMENT_MULTIPLIERS.secondaryOpposing}).
        Opposites: Fire↔Frost · Lightning↔Shadow · Acid↔Sand · Poison has none.
      </div>
      {message && (
        <div role="status" style={{ fontSize: 12, marginTop: 6, color: '#ffd98a' }}>
          {message}
        </div>
      )}
    </div>
  );
}
