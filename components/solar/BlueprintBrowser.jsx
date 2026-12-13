'use client';
// components/solar/BlueprintBrowser.jsx
// THE BLUEPRINT BROWSER (Solar Suite Round 2; plan §7 access +
// §7B sets). Building blueprints, landscape blueprints, built
// interiors + kit, and city slices — filtered to the element the
// user is building on, so a timber hut is never offered on a
// volcanic world and nothing is offered where there is no ground
// (Gas Giant / Ringed get dressings only). Every card carries its
// proofing result (places / sits / reads / works / survives) and
// the placement size slider (§6B): place, then slide to size.

import { useMemo, useState } from 'react';
import { texturePath } from '@/lib/textures/catalog';
import {
  blueprintsForElement, proofBlueprint, sizeRangeFor,
  NO_GROUND_ELEMENTS,
} from '@/lib/solar/blueprints';
import { archetypeById } from '@/lib/solar/planets';

const KIND_TABS = [
  ['building', 'Buildings'],
  ['landscape', 'Landscape'],
  ['interior', 'Interiors'],
  ['city', 'City slices'],
];

const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '6px 12px',
  fontSize: 13, cursor: 'pointer',
});

function BlueprintCard({ blueprint, onPlace }) {
  const range = sizeRangeFor(blueprint);
  const [scale, setScale] = useState(1);
  const [showProof, setShowProof] = useState(false);
  const proof = useMemo(() => proofBlueprint(blueprint), [blueprint]);
  const swatch = blueprint.wrapId ? texturePath(blueprint.wrapId) : null;
  return (
    <div style={{
      border: '1px solid rgba(103,232,249,0.3)', borderRadius: 14,
      background: 'rgba(10,18,36,0.85)', padding: 12,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {swatch && (
          <span aria-hidden="true" style={{
            width: 40, height: 40, borderRadius: 10, flex: '0 0 auto',
            backgroundImage: `url(${swatch})`, backgroundSize: 'cover',
            border: '1px solid rgba(103,232,249,0.35)',
          }} />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{blueprint.name}</div>
          <div style={{ fontSize: 12, opacity: 0.85 }}>
            {blueprint.kind === 'building'
              ? `${blueprint.build.pieces.length} pieces · ${blueprint.ground} ground`
              : blueprint.kind === 'landscape'
                ? `${blueprint.baseSizeM} m base · sits on ${blueprint.sitsOn}${blueprint.buildableTop ? ' · buildable top' : ''}`
                : `${blueprint.baseSizeM} m starting layout`}
          </div>
        </div>
        <button
          type="button"
          style={{ ...chipStyle(showProof), fontSize: 11, padding: '4px 9px' }}
          aria-expanded={showProof}
          onClick={() => setShowProof((v) => !v)}
        >
          {proof.ok ? '✓ proofed' : 'proof failed'}
        </button>
      </div>
      <div style={{ fontSize: 13, opacity: 0.92 }}>{blueprint.blurb}</div>
      {showProof && (
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, opacity: 0.92 }}>
          {proof.checks.map((c) => (
            <li key={c.id}>{c.ok ? '✓' : '✗'} <strong>{c.id}</strong> — {c.detail}</li>
          ))}
        </ul>
      )}
      <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
        Size {scale.toFixed(2)}×
        <input
          type="range"
          min={range.min}
          max={range.max}
          step={0.05}
          value={scale}
          aria-label={`Size for ${blueprint.name}`}
          onChange={(e) => setScale(Number(e.target.value))}
          style={{ flex: 1 }}
        />
      </label>
      <div>
        <button
          type="button"
          style={chipStyle(true)}
          disabled={!proof.ok}
          onClick={() => { if (onPlace) onPlace(blueprint.id, scale); }}
        >
          Place on this planet
        </button>
      </div>
    </div>
  );
}

export default function BlueprintBrowser({ element, onPlace }) {
  const [kind, setKind] = useState('building');
  const arch = archetypeById(element);
  const noGround = arch && NO_GROUND_ELEMENTS.includes(arch.id);
  const list = useMemo(
    () => blueprintsForElement(element, kind),
    [element, kind],
  );
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Blueprint kinds">
        {KIND_TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            style={chipStyle(kind === id)}
            onClick={() => setKind(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {noGround && kind !== 'landscape' && (
        <div style={{ fontSize: 13, opacity: 0.92 }}>
          {arch.name} has no solid ground to build on — landscape dressings only for now.
        </div>
      )}
      {list.length === 0 && !(noGround && kind !== 'landscape') && (
        <div style={{ fontSize: 13, opacity: 0.92 }}>
          Nothing of this kind fits {arch ? arch.name : 'this'} ground.
        </div>
      )}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
        gap: 10,
      }}>
        {list.map((bp) => (
          <BlueprintCard key={bp.id} blueprint={bp} onPlace={onPlace} />
        ))}
      </div>
    </div>
  );
}
