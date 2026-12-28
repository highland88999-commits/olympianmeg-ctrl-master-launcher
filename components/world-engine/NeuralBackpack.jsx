// World Engine — NeuralBackpack: the user's saved generations.
//
// Reads the scoped `world_engine_assets` table (the original pointed at an
// `inventory` table and silently fell back to fake mock items; the mocks are
// gone — an empty library now says so honestly). "Load into engine" applies
// the saved parameters back into the shared store.
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useEngineStore } from '@/lib/world-engine/useEngineStore';
import AddToSolarSystemButton from '@/components/world-engine/AddToSolarSystemButton';
import { loadSystems } from '@/lib/solar/systems';
import { placementForCreation } from '@/lib/solar/world-placements';
import { orbFace, wrapBackground } from '@/lib/world-engine/wraps';

const CATEGORY_LABELS = {
  world: 'World',
  weather: 'Weather',
  character: 'Character',
  vehicle: 'Vehicle',
  object: 'Object',
  weapon: 'Weapon',
  asset_link: 'Asset link',
};

export default function NeuralBackpack() {
  const [isOpen, setIsOpen] = useState(false);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const applyParams = useEngineStore((s) => s.applySynthesizedParams);
  const setActiveModule = useEngineStore((s) => s.setActiveModule);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key.toLowerCase() === 'i' || e.key === 'Tab') {
        if (e.key === 'Tab') e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen && !loaded) fetchAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('world_engine_assets')
        .select('id, name, category, asset_url, generation_params, created_at')
        .order('created_at', { ascending: false })
        .limit(60);
      if (!error && data) setAssets(data);
    } catch (err) {
      console.error('Backpack sync failed:', err);
    } finally {
      setLoaded(true);
      setLoading(false);
    }
  };

  const injectToWorld = (asset) => {
    if (asset.generation_params) applyParams(asset.category, asset.generation_params);
    setActiveModule(asset.category);
    setIsOpen(false);
  };

  return (
    <>
      <span className="pointer-events-auto relative z-40 flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? 'Close library' : 'My library'}
          aria-expanded={isOpen}
          style={{
            width: 56, height: 56, borderRadius: '50%', cursor: 'pointer',
            border: '2px solid rgba(167,139,250,0.8)', color: '#fff', fontSize: 20,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            ...orbFace('library-orb'),
          }}
        >
          <span aria-hidden="true">{isOpen ? '✕' : '▤'}</span>
        </button>
        <span style={{
          fontSize: 11, fontWeight: 700, color: '#e8f2ff',
          background: 'rgba(3,6,10,0.85)', borderRadius: 999, padding: '2px 8px',
          whiteSpace: 'nowrap',
        }}>
          {isOpen ? 'Close' : 'Library'}
        </span>
      </span>

      <div
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-sm transition-[opacity,visibility] duration-300 ${
          isOpen ? 'visible opacity-100 pointer-events-auto' : 'invisible opacity-0 pointer-events-none'
        }`}
      >
        <div
          style={wrapBackground('library-plate')}
          className={`relative flex h-[80dvh] w-[min(94vw,64rem)] flex-col border border-gray-700 p-4 sm:p-6 shadow-2xl transition-transform duration-300 ${
            isOpen ? 'scale-100' : 'scale-95'
          }`}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-4">
            <h2 className="font-mono text-2xl text-[#00ffcc] tracking-widest min-w-0 break-words">SAVED GENERATIONS</h2>
            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-[#00ffcc] text-2xl shrink-0" aria-label="Close">
              &times;
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-2">
            {loading ? (
              <div className="flex h-full items-center justify-center font-mono text-[#00ffcc] animate-pulse">
                SYNCING...
              </div>
            ) : assets.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <p className="font-mono text-sm text-gray-400 tracking-widest">Your library is empty.</p>
                <p className="text-xs text-gray-400 max-w-sm">
                  Generate something in any builder and it will be saved here automatically.
                  Then place it on a planet in your solar system.
                </p>
                <a href="/world-engine/architect" className="flex flex-col items-center gap-1" aria-label="Generate a world">
                  <span aria-hidden="true" style={{
                    width: 56, height: 56, borderRadius: '50%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', fontSize: 20,
                    border: '2px solid rgba(255,154,60,0.8)', color: '#fff',
                    ...orbFace('generate-orb'),
                  }}>✦</span>
                  <span className="text-[11px] font-bold text-white">Generate</span>
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {assets.map((item) => (
                  <div
                    key={item.id}
                    className="group flex flex-col justify-between border border-gray-800 bg-black p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#00ffcc] relative"
                  >
                    <div className="flex flex-col flex-1">
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <h3 className="font-mono text-sm font-bold text-white group-hover:text-[#00ffcc] transition-colors min-w-0 break-words">
                          {item.name}
                        </h3>
                        <span className="text-[10px] uppercase border border-gray-700 px-1.5 py-0.5 text-gray-400 shrink-0 max-w-full break-words">
                          {CATEGORY_LABELS[item.category] || item.category}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-gray-500 mb-4">
                        {new Date(item.created_at).toLocaleDateString()} · {item.asset_url === 'procedural_generation' ? 'AI generated' : 'Linked asset'}
                      </p>
                    </div>
                    {(() => {
                      const placed = placementForCreation(loadSystems().systems, String(item.id));
                      return placed ? (
                        <p className="font-mono text-[11px] text-[#7ee787] mb-3">
                          ☀ Placed on a planet in your solar system
                        </p>
                      ) : null;
                    })()}
                    <div className="mt-auto flex items-start gap-4">
                      <span className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => injectToWorld(item)}
                          aria-label="Load into engine"
                          style={{
                            width: 52, height: 52, borderRadius: '50%', cursor: 'pointer',
                            border: '2px solid rgba(0,255,204,0.7)', color: '#fff', fontSize: 18,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            ...orbFace('walk-orb'),
                          }}
                        >
                          <span aria-hidden="true">▶</span>
                        </button>
                        <span className="text-[11px] font-bold text-white">Load</span>
                      </span>
                      <AddToSolarSystemButton
                        item={{
                          id: String(item.id),
                          kind: item.category,
                          name: item.name || 'My creation',
                          seed: item.generation_params && item.generation_params.seed,
                          source: 'world-engine:library',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
