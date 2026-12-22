'use client';
// VehicleSpawnPanel — spawn any ecosystem street vehicle
// (Merlin Dec 21 2026). Scrollable orb grid, circle orbs only,
// sits above the controls, never overlaps the columns.
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import { ECOSYSTEM_VEHICLES } from '@/lib/world/ecosystem-vehicles';

export default function VehicleSpawnPanel({ accent, artFor, onPick }) {
  return (
    <div role="listbox" aria-label="Spawn vehicle — every ecosystem vehicle" style={{
      position: 'absolute', left: 16,
      bottom: 'calc(env(safe-area-inset-bottom,0px) + 440px)', zIndex: 7,
      display: 'flex', gap: 10, flexWrap: 'wrap',
      maxWidth: 'calc(100vw - 32px)', maxHeight: '38dvh', overflowY: 'auto',
      padding: 10, borderRadius: 18, background: 'rgba(8,12,18,0.82)',
      border: `1px solid ${accent}`,
    }}>
      {ECOSYSTEM_VEHICLES.map((v) => (
        <OrbButton key={v.id} accent={accent} art={artFor ? artFor(v) : undefined}
          ariaLabel={`Spawn ${v.name}`}
          onClick={() => onPick(v.id)}>
          <OrbLabel>{v.label}</OrbLabel>
        </OrbButton>
      ))}
    </div>
  );
}
