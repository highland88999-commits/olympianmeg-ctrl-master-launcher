// World Builder — Graphics options (Merlin, Dec 20 2026).
// Biome / time / quality orbs + catalog wrap pickers for terrain, sky,
// water, vegetation, rock and building. Search + thumbnails come from
// /api/world-engine/textures (the 4,040-entry catalog stays server-side).
// Manual graphics are free, like the sliders — nothing is charged until
// AI generation, and the chosen look saves with the world.
'use client';

import { useEffect, useState } from 'react';
import OrbButton, { OrbLabel } from '@/components/world/OrbButton';
import {
  GRAPHICS_BIOMES, GRAPHICS_TIMES, GRAPHICS_QUALITIES, WRAP_SLOTS,
  BIOME_GRAPHICS, clampGraphics,
} from '@/lib/world-engine/graphics';

const SLOT_LABEL = {
  terrain: 'GROUND', sky: 'SKY', water: 'WATER',
  vegetation: 'TREES', rock: 'ROCK', building: 'BUILD',
};

export default function GraphicsPanel({ params, setParams, accent = '#00f0ff' }) {
  const g = clampGraphics(params || {});
  const [slot, setSlot] = useState('terrain');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let live = true;
    setState('loading');
    const t = setTimeout(() => {
      fetch(`/api/world-engine/textures?slot=${slot}&q=${encodeURIComponent(query)}&limit=48`)
        .then((r) => r.json())
        .then((data) => {
          if (!live) return;
          setResults(Array.isArray(data.results) ? data.results : []);
          setTotal(typeof data.total === 'number' ? data.total : null);
          setState('ready');
        })
        .catch(() => { if (live) setState('failed'); });
    }, query ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [slot, query]);

  const pickBiome = (biome) => {
    const b = BIOME_GRAPHICS[biome];
    setParams({ biome, terrainType: b.terrainType, wraps: { ...b.wraps } });
  };
  const pickWrap = (file) => setParams({ wraps: { ...g.wraps, [slot]: file } });

  const orbRow = (label, values, current, onPick, labelOf) => (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] text-gray-500 uppercase tracking-widest">{label}</span>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <OrbButton key={v} accent={accent} active={current === v} size={56}
            ariaLabel={`${label}: ${v}`} onClick={() => onPick(v)}>
            <OrbLabel>{labelOf ? labelOf(v) : v.toUpperCase()}</OrbLabel>
          </OrbButton>
        ))}
      </div>
    </div>
  );

  return (
    <div className="pt-4 border-t border-gray-800 flex flex-col gap-4">
      <span className="text-[10px] text-gray-500 uppercase tracking-widest">
        Graphics — free, saves with your world
      </span>
      {orbRow('Biome', GRAPHICS_BIOMES, g.biome, pickBiome)}
      {orbRow('Time of day', GRAPHICS_TIMES, g.timeOfDay, (v) => setParams({ timeOfDay: v }))}
      {orbRow('Quality', GRAPHICS_QUALITIES, g.quality, (v) => setParams({ quality: v }),
        (v) => v.slice(0, 4).toUpperCase())}

      <div className="flex flex-col gap-2">
        <span className="text-[10px] text-gray-500 uppercase tracking-widest">
          Wraps{total ? ` — ${total.toLocaleString()} in the catalog` : ''}
        </span>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Wrap slot">
          {WRAP_SLOTS.map((s) => (
            <OrbButton key={s} accent={accent} active={slot === s} size={56} art={g.wraps[s]}
              ariaLabel={`${s} wrap`} onClick={() => setSlot(s)}>
              <OrbLabel>{SLOT_LABEL[s]}</OrbLabel>
            </OrbButton>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          placeholder={`Search ${slot} wraps…`}
          aria-label={`Search ${slot} wraps`}
          className="w-full bg-gray-950 border border-gray-800 p-3 text-sm text-gray-300 outline-none"
          style={{ caretColor: accent }}
        />
        {state === 'loading' ? (
          <p className="text-[11px] text-gray-500">Loading wraps…</p>
        ) : state === 'failed' ? (
          <p className="text-[11px] text-gray-400">Wrap search could not load — your current wraps still work. Check your connection and tap a slot again.</p>
        ) : results.length === 0 ? (
          <p className="text-[11px] text-gray-500">No wraps match “{query}” — try a shorter word.</p>
        ) : (
          <div className="grid grid-cols-6 gap-2">
            {results.map((r) => (
              <button
                key={r.id + r.file}
                type="button"
                title={r.name}
                aria-label={`Use ${r.name} as ${slot} wrap`}
                aria-pressed={g.wraps[slot] === r.file}
                onClick={() => pickWrap(r.file)}
                className="relative aspect-square rounded-full overflow-hidden shrink-0"
                style={{
                  border: g.wraps[slot] === r.file ? `3px solid ${accent}` : '2px solid #374151',
                  padding: 0, background: '#111827', cursor: 'pointer',
                }}
              >
                <img src={r.file} alt="" loading="lazy" draggable={false}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </button>
            ))}
          </div>
        )}
        <p className="text-[11px] text-gray-500">
          Every wrap mirrors at every edge, so it tiles with no seams. The preview and the walkable world wear the same look.
        </p>
      </div>
    </div>
  );
}
