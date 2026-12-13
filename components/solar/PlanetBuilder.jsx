'use client';
// components/solar/PlanetBuilder.jsx
// BUILDING ON YOUR PLANETS (Solar Suite Round 2; plan §7/§7B).
// The alter flow for a born system: pick a planet, dress its
// surface (or a placed blueprint) with the texture picker, place
// building / landscape / interior / city blueprints that fit its
// element, slide each placement's size (validator re-checks), and
// remove your own placements. Changes save device-local with the
// system (server storage is Round 3). The distinct-graphics
// allowance is counted and shown; the 5-cent extra is recorded,
// charged when payments turn on (Round 8).

import { useMemo, useState } from 'react';
import TexturePicker from './TexturePicker';
import BlueprintBrowser from './BlueprintBrowser';
import { archetypeById } from '@/lib/solar/planets';
import {
  blueprintById, planetElement, applyPlanetWrap, placeBlueprint,
  resizePlacement, removePlacement, applyPlacementWrap, sizeRangeFor,
} from '@/lib/solar/blueprints';
import { planetWrap, graphicsAllowance } from '@/lib/solar/wraps';
import { applyCustomGraphic, removeCustomGraphic } from '@/lib/solar/custom-graphics';

const chipStyle = (active) => ({
  border: `1px solid ${active ? '#67e8f9' : 'rgba(103,232,249,0.3)'}`,
  background: active ? 'rgba(8,145,178,0.35)' : 'rgba(10,18,36,0.7)',
  color: '#e8f2ff', borderRadius: 999, padding: '6px 12px',
  fontSize: 13, cursor: 'pointer',
});

export default function PlanetBuilder({ system, onSystemChange }) {
  const [planetId, setPlanetId] = useState(
    system.planets[0] ? system.planets[0].id : null,
  );
  const [dressTarget, setDressTarget] = useState('surface'); // 'surface' | placementId
  const [notice, setNotice] = useState('');

  const planet = system.planets.find((p) => p.id === planetId) || system.planets[0] || null;
  const allowance = useMemo(() => graphicsAllowance(system), [system]);
  if (!planet) {
    return <div style={{ fontSize: 14 }}>This system has no planets to build on.</div>;
  }
  const arch = archetypeById(planet.archetypeId || planet.kind);
  const element = planetElement(planet);
  const placements = planet.placements || [];
  const dressPlacement = dressTarget !== 'surface'
    ? placements.find((p) => p.id === dressTarget) || null
    : null;
  const dressBlueprint = dressPlacement ? blueprintById(dressPlacement.blueprintId) : null;

  function commit(result, okNotice) {
    if (result.error) {
      setNotice((result.reasons || ['That change was refused.']).join(' '));
      return;
    }
    setNotice(okNotice);
    if (onSystemChange) onSystemChange(result.system);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontWeight: 800 }}>Build on:</span>
        {system.planets.map((p) => {
          const a = archetypeById(p.archetypeId || p.kind);
          return (
            <button
              key={p.id}
              type="button"
              style={chipStyle(planet.id === p.id)}
              aria-pressed={planet.id === p.id}
              onClick={() => { setPlanetId(p.id); setDressTarget('surface'); }}
            >
              <span aria-hidden="true" style={{ color: a ? a.color : '#fff' }}>●</span>{' '}
              {a ? a.name : p.kind} · ring {(p.ring || 0) + 1}
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: 13, opacity: 0.92 }}>
        {arch ? arch.blurb : ''} Graphics used: {allowance.used} of {allowance.freeAllowance} free
        {allowance.extra > 0
          ? ` · ${allowance.extra} extra recorded at 5¢ each (${allowance.priceDueCents}¢ when payments turn on)`
          : ''}.
      </div>

      {notice && (
        <div role="status" style={{
          border: '1px solid rgba(103,232,249,0.35)', borderRadius: 12,
          background: 'rgba(10,18,36,0.85)', padding: 10, fontSize: 13,
        }}>{notice}</div>
      )}

      <section aria-label="Dress a component" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <strong>Dress:</strong>
          <button
            type="button"
            style={chipStyle(dressTarget === 'surface')}
            aria-pressed={dressTarget === 'surface'}
            onClick={() => setDressTarget('surface')}
          >
            Planet surface
          </button>
          {placements.map((pl) => {
            const bp = blueprintById(pl.blueprintId);
            return (
              <button
                key={pl.id}
                type="button"
                style={chipStyle(dressTarget === pl.id)}
                aria-pressed={dressTarget === pl.id}
                onClick={() => setDressTarget(pl.id)}
              >
                {bp ? bp.name : pl.blueprintId}
              </button>
            );
          })}
        </div>
        <TexturePicker
          element={element}
          component={dressPlacement
            ? (dressBlueprint && dressBlueprint.kind === 'landscape' ? 'landscape-ground' : 'building-wall')
            : 'planet-surface'}
          componentLabel={dressPlacement
            ? `${dressBlueprint ? dressBlueprint.name : 'placement'} ${dressBlueprint && dressBlueprint.kind === 'landscape' ? 'ground' : 'wall'}`
            : `${arch ? arch.name : ''} planet surface`}
          currentWrapId={dressPlacement
            ? (dressPlacement.wrapId || (dressBlueprint && dressBlueprint.wrapId) || null)
            : planetWrap(planet).wrapId}
          onSelect={(wrapId) => {
            if (dressPlacement) {
              commit(
                applyPlacementWrap(system, planet.id, dressPlacement.id, wrapId),
                'Wrap applied — see it live in the system view.',
              );
            } else {
              commit(
                applyPlanetWrap(system, planet.id, wrapId),
                'Planet surface dressed — see it live in the system view.',
              );
            }
          }}
          customGraphic={{
            // Round 7: your own graphic dresses a from-scratch
            // planet surface (the decided scope, plan §6).
            enabled: !dressPlacement && planet.source === 'scratch',
            reason: dressPlacement
              ? 'Your own graphic dresses a from-scratch planet surface. Placed blueprints wear catalog wraps for now.'
              : 'Your own graphic dresses a planet you built from scratch. This one is pre-built, so it wears catalog wraps — build one from scratch to wear your own picture.',
            currentGraphicId: planet.customGraphicId || null,
            onApply: (graphic) => commit(
              applyCustomGraphic(system, planet.id, graphic.id),
              'Your own graphic is on the planet — see it live in the system view.',
            ),
            onRemove: () => commit(
              removeCustomGraphic(system, planet.id),
              'Your graphic is off — the wrap underneath shows again.',
            ),
          }}
        />
      </section>

      <section aria-label="Place a blueprint" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <strong>Place a blueprint on the {arch ? arch.name : ''} planet</strong>
        <BlueprintBrowser
          element={element}
          onPlace={(blueprintId, scale) => {
            const bp = blueprintById(blueprintId);
            commit(
              placeBlueprint(system, planet.id, blueprintId, scale),
              `${bp ? bp.name : 'Blueprint'} placed at ${Number(scale).toFixed(2)}× — slide its size below any time.`,
            );
          }}
        />
      </section>

      {placements.length > 0 && (
        <section aria-label="Placed on this planet" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>Placed on this planet</strong>
          {placements.map((pl) => {
            const bp = blueprintById(pl.blueprintId);
            const range = bp ? sizeRangeFor(bp) : { min: 0.5, max: 2 };
            return (
              <div key={pl.id} style={{
                display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, flexWrap: 'wrap',
              }}>
                <span style={{ minWidth: 150 }}>{bp ? bp.name : pl.blueprintId}</span>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 180 }}>
                  Size {Number(pl.scale).toFixed(2)}×
                  <input
                    type="range"
                    min={range.min}
                    max={range.max}
                    step={0.05}
                    value={pl.scale}
                    aria-label={`Size for ${bp ? bp.name : pl.blueprintId}`}
                    onChange={(e) => commit(
                      resizePlacement(system, planet.id, pl.id, Number(e.target.value)),
                      'Resized — support re-checked.',
                    )}
                    style={{ flex: 1 }}
                  />
                </label>
                <button
                  type="button"
                  style={chipStyle(false)}
                  aria-label={`Remove ${bp ? bp.name : pl.blueprintId}`}
                  onClick={() => {
                    if (dressTarget === pl.id) setDressTarget('surface');
                    commit(removePlacement(system, planet.id, pl.id), 'Placement removed.');
                  }}
                >
                  Remove
                </button>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
