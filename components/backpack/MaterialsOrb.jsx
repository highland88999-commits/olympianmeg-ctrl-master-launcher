'use client';

// components/backpack/MaterialsOrb.jsx
// THE MATERIALS ORB (Merlin, Dec 28 2026 late): the Materials
// group in the backpack is minimized into this orb by default.
// Clicking the orb expands the materials the user has;
// clicking it again minimizes the list back into the orb.
//
// One header for both backpack surfaces (realm HUD panel +
// profile section), so the orb looks and behaves the same
// everywhere the pack lives. The orb itself is the pack's one
// selection control (OrbButton): dim hollow ring minimized,
// lit expanded. The row is flow layout — icon, label and count
// on the left, the orb on the right — nothing overlaps, and
// the count stays readable while minimized so the user still
// knows what they hold without opening the list.

import OrbButton from '@/components/backpack/OrbButton';
import { KindIcon } from '@/components/backpack/PackArt';
import { materialsSummary } from '@/lib/backpack/materials-orb';

export default function MaterialsOrb({ items = [], expanded = false, onToggle }) {
  const { kinds, total } = materialsSummary(items);
  const label = expanded
    ? `Minimize materials (${total} held)`
    : `Expand materials (${total} held)`;
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
        fontWeight: 700, fontSize: 13, minWidth: 0,
      }}
    >
      <KindIcon kind="material" />
      <span style={{ minWidth: 0, flex: '1 1 120px', overflowWrap: 'anywhere' }}>
        Materials
        <span style={{ opacity: 0.65, fontWeight: 600 }}>
          {' '}· {total} held{kinds > 1 ? ` · ${kinds} kinds` : ''}
          {' '}· {expanded ? 'tap the orb to minimize' : 'tap the orb to expand'}
        </span>
      </span>
      <OrbButton
        selected={expanded}
        expanded={expanded}
        label={label}
        onSelect={onToggle}
      />
    </div>
  );
}
