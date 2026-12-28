'use client';

// LazyTrueSizeProvincePage — Master World region entry with lazy
// region data (Merlin, Dec 28 2026: real lazy-load fix after two
// production builds OOM-killed on ~800 region pages statically
// importing per-region data into the webpack graph).
//
// Factory regions: fetch /region-data/<slug>.json (generated at
// build time by scripts/build-region-data.mjs from the exact same
// lib/<slug>/data.js CFG the old static import used), then run the
// identical buildTrueSizeProvince + withPopulationTraffic stack in
// the browser. Same data, same factory, same page — only the
// delivery changed, so the build graph stays flat as countries land.
//
// The 10 bespoke Canada province/territory adapters carry geography
// functions JSON cannot hold, so they dynamic-import as async
// chunks (10 small modules, not 800).

import { useCallback, useEffect, useState } from 'react';
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { buildTrueSizeProvince } from '@/lib/provinces/true-size-factory';
import { withPopulationTraffic } from '@/lib/provinces/population-traffic';

const BESPOKE = {
  alberta: () => import('@/lib/alberta/true-size').then((m) => m.AB_TRUE_SIZE),
  'british-columbia': () => import('@/lib/british-columbia/true-size').then((m) => m.BC_TRUE_SIZE),
  manitoba: () => import('@/lib/manitoba/true-size').then((m) => m.MB_TRUE_SIZE),
  'newfoundland-labrador': () => import('@/lib/newfoundland-labrador/true-size').then((m) => m.NEWFOUNDLAND_LABRADOR_TRUE_SIZE),
  'northwest-territories': () => import('@/lib/northwest-territories/true-size').then((m) => m.NORTHWEST_TERRITORIES_TRUE_SIZE),
  'nova-scotia': () => import('@/lib/nova-scotia/true-size').then((m) => m.NOVA_SCOTIA_TRUE_SIZE),
  nunavut: () => import('@/lib/nunavut/true-size').then((m) => m.NUNAVUT_TRUE_SIZE),
  'prince-edward-island': () => import('@/lib/prince-edward-island/true-size').then((m) => m.PRINCE_EDWARD_ISLAND_TRUE_SIZE),
  saskatchewan: () => import('@/lib/saskatchewan/true-size').then((m) => m.SK_TRUE_SIZE),
  yukon: () => import('@/lib/yukon/true-size').then((m) => m.YUKON_TRUE_SIZE),
};

function titleFromSlug(slug) {
  return slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export default function LazyTrueSizeProvincePage({ slug }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    (async () => {
      try {
        let built;
        if (BESPOKE[slug]) {
          built = await BESPOKE[slug]();
        } else {
          const res = await fetch(`/region-data/${slug}.json`);
          if (!res.ok) throw new Error(`region data ${res.status}`);
          const cfg = await res.json();
          if (!cfg || !cfg.name) throw new Error('region data empty');
          built = withPopulationTraffic(buildTrueSizeProvince(cfg));
        }
        if (!cancelled) setData(built);
      } catch (err) {
        if (!cancelled) setError(err && err.message ? err.message : 'load failed');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  if (data) return <TrueSizeProvincePage data={data} />;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: '#05070d', color: '#f5d67b',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 18, textAlign: 'center', padding: 24,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 1 }}>
        {titleFromSlug(slug)}
      </div>
      {error ? (
        <>
          <div style={{ color: '#e8e2d0', fontSize: 15, maxWidth: 340 }}>
            This world could not load its region data ({error}). Check your
            connection and try again.
          </div>
          <button
            type="button"
            onClick={retry}
            aria-label="Retry loading this world"
            style={{
              width: 72, height: 72, borderRadius: '50%', border: '2px solid #f5d67b',
              background: 'transparent', color: '#f5d67b', fontSize: 13,
              fontWeight: 700, cursor: 'pointer',
            }}
          >
            RETRY
          </button>
        </>
      ) : (
        <div style={{ color: '#e8e2d0', fontSize: 15 }}>
          Loading the true-size world…
        </div>
      )}
    </div>
  );
}
