// tests/billboard-face-cache.test.mjs
// Shared canvas-face texture cache (Merlin, Nov 26, 2026 — hub crash
// return path; Dec 9, 2026 — the boards are back on with the
// Christmas Coca-Cola banner on all 96 boards, and the enumeration
// below uses an inline copy of the pre-removal manifest): the 83 per-panel 1264x2733 canvas faces collapse to
// ONE texture per distinct paint, through a module-level refcounted
// cache (lib/billboard-face-cache.js, same pattern as the existing
// border-texture cache in components/GodTower.jsx).
// Run: node tests/billboard-face-cache.test.mjs (from the repo root).
// No browser, no network — asserts on the pure key + cache, on the
// real-module face enumeration, and on the wired source (same grep
// style as the hub suites).
//
// Rules under test:
// - Enumeration: executing the real modules over all 96 faces gives
//   96 canvas faces, 0 stake faces, and exactly 4 distinct
//   paints — the cache size. (Board number, god name, and the
//   tracking URL itself are never painted, so they are not in the
//   key; the only split inside one paint is the starfield seed,
//   key.length, which divides the house paint into ad-1..ad-9 and
//   ad-10..ad-96.) The 44-cap is gone (raised to 96 Dec 9, 2026):
//   the manifest overrides all 96 boards, so no base panel — and
//   no stake face — remains.
// - Measured memory: 96 canvases = 1326.5 MB CPU + 1768.7 MB GPU
//   (with mipmaps) = 3095.2 MB worst case; 4 shared textures =
//   55.3 MB CPU + 73.7 MB GPU = 129.0 MB total.
// - Key design: two slots share a key iff they paint identically —
//   name case, tracking-URL value, and board number do not split;
//   kind, tagline, accent, tracking-URL presence, key length, and
//   image URL do.
// - Sharing: two acquires of one key call the factory once and
//   return the same texture instance; different keys do not share.
// - Lifecycle: a shared texture is NOT disposed while another panel
//   uses it; it is disposed exactly once when the last holder
//   releases. A null factory result (iOS canvas exhaustion) is not
//   cached — the next acquire retries.
// - The blank flag is false: boards back on, banner showing (Dec 9).
// - The round-1 deferral latch still gates video src assignment
//   (releasePanelVideoLoad, held until textures + first frame +
//   intro rotation ended).
// - GodTower wires the cache: the face effect acquires/releases
//   through it and never disposes a texture itself.
import { readFileSync } from 'node:fs';
import { BILLBOARDS_BLANK } from '../lib/billboards-blank.js';
import {
  billboardFaceCacheKey,
  createFaceTextureCache,
} from '../lib/billboard-face-cache.js';
import { panelsForTower } from '../lib/tower-panels.js';
import { manifestToOverrides, applyOverridesToTowerPanels } from '../lib/billboards/overrides.js';
import { STAKE_SLOT } from '../lib/partners.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}

const godTower = readFileSync(new URL('../components/GodTower.jsx', import.meta.url), 'utf8');
const homeScene = readFileSync(new URL('../components/HomeScene.jsx', import.meta.url), 'utf8');
// Dec 9, 2026: the live manifest carries the Christmas Coca-Cola
// banner on all 96 boards; this section still uses an inline copy
// of the pre-removal manifest (Mad Hatter on board 1, Muse on
// board 11, Olympus house elsewhere) — the verification below is
// about the mechanism, not the live manifest contents. The live
// manifest is asserted in tests/billboard-blank-stopgap.test.mjs.
const manifest = (() => {
  const boards = {};
  for (let n = 1; n <= 96; n++) {
    const company = n === 1 ? 'Mad Hatter Industries' : n === 11 ? 'Muse' : 'Olympus';
    const link = n === 1 ? 'https://madhatterindustries.ca?sca_ref=12674019.iG5iz7XgM3'
      : n === 11 ? 'https://olympusverse.com/muse-referral'
      : 'https://olympusverse.com/request-billboard';
    const creativeType = n === 11 ? 'image' : 'video';
    const creativeUrl = n === 1 ? '/billboards/mhi-moto-division.mp4'
      : n === 11 ? '/billboards/muse-referral.webp'
      : '/billboards/house-ad-space.mp4';
    const house = n !== 1 && n !== 11;
    boards[String(n)] = { intervalSeconds: 15, entries: [{ company, link, creativeType, creativeUrl, house }] };
  }
  return { version: 1, billboards: boards };
})();

// --- 1. enumeration against the real modules (GodTower + HomeScene shape) ---
// Symmetry round (Dec 8, 2026): one big screen per side, so the ring
// has 96 faces (24 towers × 4 sides), not 288 (3 levels × 96). The
// face canvas is now 1264×2733 (the tall screen), not 1264×700.
// Dec 9, 2026 (solar-suite-interface-register): the old 44-cap is
// gone — lib/billboards/overrides.js now resolves boards 1–96, so
// the manifest overrides all 96 boards (towers 0–23) and no base
// panel — and no stake face — remains.
const FACE_BYTES = 1264 * 2733 * 4;
{
  const overrides = manifestToOverrides(manifest);
  const keyCounts = new Map();
  let total = 0, stakeFaces = 0, canvasFaces = 0;
  const perTowerCanvas = [];
  for (let ti = 0; ti < 24; ti++) {
    const panels = applyOverridesToTowerPanels(panelsForTower(ti), ti, overrides);
    let tc = 0;
    for (let pi = 0; pi < 4; pi++) {
      total++;
      const raw = panels[pi];
      // useRotatingEntry, index 0: the effective slot a panel paints.
      const entries = Array.isArray(raw.entries) ? raw.entries : null;
      const eff = entries && entries.length > 0
        ? {
            ...raw,
            name: entries[0].company,
            trackingUrl: entries[0].link,
            creativeType: entries[0].creativeType,
            creativeUrl: entries[0].creativeUrl,
            creatives: entries[0].creativeType === 'image' ? [{ imageUrl: entries[0].creativeUrl }] : [],
          }
        : raw;
      if (eff.key === STAKE_SLOT.key) { stakeFaces++; continue; }
      canvasFaces++; tc++;
      const key = billboardFaceCacheKey(eff);
      keyCounts.set(key, (keyCounts.get(key) || 0) + 1);
    }
    perTowerCanvas.push(tc);
  }
  t('enumeration covers all 96 faces', total === 96);
  t('enumeration finds 0 stake faces (every board takes its manifest entry)', stakeFaces === 0);
  t('enumeration finds 96 canvas faces', canvasFaces === 96);
  t('all 24 towers paint 4 canvases each',
    perTowerCanvas.every((c) => c === 4));
  t('distinct paints = 4: the cache size', keyCounts.size === 4);
  t('paint counts are exactly 1/1/8/86',
    JSON.stringify([...keyCounts.values()].sort((a, b) => a - b)) === JSON.stringify([1, 1, 8, 86]));
  // The only split inside one paint is the starfield seed (key
  // length): grouping keys by every field but the last must leave
  // exactly one pair — the house paint, ad-1..ad-9 vs ad-10..ad-96.
  const groups = new Map();
  for (const key of keyCounts.keys()) {
    const parts = JSON.parse(key);
    const stem = JSON.stringify(parts.slice(0, -1));
    groups.set(stem, (groups.get(stem) || 0) + 1);
  }
  t('exactly one paint splits on key length alone (house paint)',
    [...groups.values()].filter((n) => n === 2).length === 1
    && [...groups.values()].every((n) => n === 1 || n === 2));
  // Measured memory, before vs after (bytes, exact integers).
  // GPU total uses (FACE_BYTES * 4 * n) / 3, not n * (FACE_BYTES *
  // 4 / 3): the per-face mipmap total is fractional, so the
  // per-face product is float-inexact — the integer form is exact.
  const gpuTotal = (n) => (FACE_BYTES * 4 * n) / 3;
  const beforeTotal = canvasFaces * FACE_BYTES + gpuTotal(canvasFaces);
  const afterTotal = keyCounts.size * FACE_BYTES + gpuTotal(keyCounts.size);
  t('BEFORE: 96 canvases = 1326532608 B CPU + 1768710144 B GPU = 3095242752 B total',
    canvasFaces * FACE_BYTES === 1326532608
    && gpuTotal(canvasFaces) === 1768710144
    && beforeTotal === 3095242752);
  t('AFTER: 4 textures = 55272192 B CPU + 73696256 B GPU = 128968448 B total',
    keyCounts.size * FACE_BYTES === 55272192
    && gpuTotal(keyCounts.size) === 73696256
    && afterTotal === 128968448);
  t('cache saves 2966274304 B worst case (3095.2 MB -> 129.0 MB)',
    beforeTotal - afterTotal === 2966274304);
}

// --- 2. key design: shares iff the paint is identical ---
{
  const base = { key: 'ad-1', kind: 'override', name: 'Olympus', tagline: '', accent: '#ffd700', trackingUrl: 'https://olympusverse.com/request-billboard' };
  const k = (s) => billboardFaceCacheKey(s);
  t('key is null for a missing slot', billboardFaceCacheKey(null) === null);
  t('same paint, different board number (ad-1 vs ad-2) shares', k(base) === k({ ...base, key: 'ad-2' }));
  t('name case does not split (Olympus vs OLYMPUS)', k(base) === k({ ...base, name: 'OLYMPUS' }));
  t('tracking-URL value does not split (CTA only cares it exists)',
    k(base) === k({ ...base, trackingUrl: 'https://example.com/other' }));
  t('kind splits', k(base) !== k({ ...base, kind: 'partner' }));
  t('tagline splits', k(base) !== k({ ...base, tagline: '15% of online sale' }));
  t('accent splits', k(base) !== k({ ...base, accent: '#c2255c' }));
  t('tracking-URL presence splits', k(base) !== k({ ...base, trackingUrl: null }));
  t('key length splits (starfield seed: ad-1 vs ad-10)', k(base) !== k({ ...base, key: 'ad-10' }));
  t('image URL splits, and image vs paint do not share',
    k({ ...base, creatives: [{ imageUrl: '/billboards/muse-referral.webp' }] })
    !== k({ ...base, creatives: [{ imageUrl: '/billboards/other.webp' }] })
    && k({ ...base, creatives: [{ imageUrl: '/billboards/muse-referral.webp' }] }) !== k(base));
  t('same image URL shares',
    k({ ...base, creatives: [{ imageUrl: '/billboards/muse-referral.webp' }] })
    === k({ ...base, key: 'ad-99', creatives: [{ imageUrl: '/billboards/muse-referral.webp' }] }));
}

// --- 3. sharing: one factory call per distinct paint, same instance ---
function fakeTexture() {
  const tex = { disposed: false, disposeCount: 0, dispose() { this.disposed = true; this.disposeCount++; } };
  return tex;
}
{
  const cache = createFaceTextureCache();
  let factoryCalls = 0;
  const make = () => { factoryCalls++; return fakeTexture(); };
  const keyA = JSON.stringify(['paint', 'override', 'OLYMPUS', '', '#ffd700', 1, 4]);
  const keyB = JSON.stringify(['paint', 'override', 'MAD HATTER INDUSTRIES', '', '#ffd700', 1, 4]);
  const a1 = cache.acquire(keyA, make);
  const a2 = cache.acquire(keyA, make);
  t('two faces with the same paint share one texture instance', a1 !== null && a1 === a2);
  t('factory called once for two acquires of the same paint', factoryCalls === 1);
  t('refcount is 2 after two acquires', cache.refs(keyA) === 2);
  const b = cache.acquire(keyB, make);
  t('faces with different paints do not share', b !== null && b !== a1);
  t('factory called once per distinct paint', factoryCalls === 2);
  t('cache holds 2 textures', cache.size() === 2);
}

// --- 4. lifecycle: no dispose while another panel uses it ---
{
  const cache = createFaceTextureCache();
  const key = JSON.stringify(['paint', 'override', 'OLYMPUS', '', '#ffd700', 1, 4]);
  const tex = cache.acquire(key, fakeTexture);
  cache.acquire(key, fakeTexture);
  t('first release does not dispose while a panel still uses it',
    cache.release(key) === false && tex.disposed === false && cache.size() === 1);
  t('re-acquire after a release returns the same live texture',
    cache.acquire(key, fakeTexture) === tex && tex.disposed === false);
  cache.release(key);
  t('second release still does not dispose (one holder left)',
    tex.disposed === false);
  t('last release disposes exactly once',
    cache.release(key) === true && tex.disposed === true && tex.disposeCount === 1 && cache.size() === 0);
  t('releasing an unknown key is a no-op false', cache.release(key) === false);
  t('releasing a never-held key is a no-op false', cache.release('nope') === false);
}

// --- 5. iOS canvas exhaustion: a null texture is not cached ---
{
  const cache = createFaceTextureCache();
  let calls = 0;
  const key = JSON.stringify(['paint', 'override', 'OLYMPUS', '', '#ffd700', 1, 4]);
  t('null factory result returns null', cache.acquire(key, () => { calls++; return null; }) === null);
  t('null result is not cached: next acquire retries the factory',
    cache.acquire(key, () => { calls++; return null; }) === null && calls === 2 && cache.size() === 0);
  t('a later success after exhaustion caches normally',
    cache.acquire(key, fakeTexture) !== null && cache.size() === 1);
  t('bad key / bad factory return null without throwing',
    cache.acquire(null, fakeTexture) === null && cache.acquire(key, null) === null);
}

// --- 6. the blank flag is false: boards back on, banner showing (Dec 9) ---
t('BILLBOARDS_BLANK is false', BILLBOARDS_BLANK === false);

// --- 7. round-1 deferral latch still gates video src assignment ---
t('releasePanelVideoLoad still exported', /export function releasePanelVideoLoad\(\)/.test(godTower));
t('hold latch still starts held', /let panelVideoLoadHeld = true;/.test(godTower));
t('still exactly one video.src assignment in GodTower',
  (godTower.match(/\.video\.src = /g) || []).length === 1);
t('queue runner still waits on the release before its first load',
  /await awaitPanelVideoLoadRelease\(\);/.test(godTower));
t('HomeScene still releases only on textures + first frame + rotation ended',
  /if \(textures && hubFirstFrame && appState !== 'hub_intro'\) \{\s*releasePanelVideoLoad\(\);/.test(homeScene));

// --- 8. GodTower wires the cache (no per-panel dispose anymore) ---
t('GodTower imports the face cache helpers',
  /import \{\s*billboardFaceCacheKey,\s*createFaceTextureCache,\s*\} from '@\/lib\/billboard-face-cache'/.test(godTower));
t('module-level faceTextureCache exists beside the border cache',
  /const faceTextureCache = createFaceTextureCache\(\);/.test(godTower));
{
  const eff = godTower.slice(godTower.indexOf('function usePanelFaceTexture'));
  const hookEnd = eff.indexOf('\n}\n');
  const hook = eff.slice(0, hookEnd);
  t('face effect acquires through the cache', hook.includes('faceTextureCache.acquire(cacheKey,'));
  t('face effect releases through the cache on cleanup', hook.includes('faceTextureCache.release(heldKey)'));
  t('face effect keys on the paint, not the board', hook.includes('billboardFaceCacheKey(slot)'));
  t('no per-panel owned.dispose() left in the face effect', !/owned\.dispose\(\)/.test(hook) && !/let owned/.test(hook));
  t('image fallback still paints the placeholder when the 2D context is null',
    /if \(!ctx\) \{\s*\/\/ iOS canvas exhaustion/.test(hook));
  t('stake still short-circuits to the shared stake texture',
    hook.includes("if (slot.key === STAKE_SLOT.key)"));
}

console.log(`billboard-face-cache: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
