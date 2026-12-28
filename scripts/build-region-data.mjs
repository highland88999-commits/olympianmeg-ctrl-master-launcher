// scripts/build-region-data.mjs — Master World lazy region data
// (Merlin, Dec 28 2026: real lazy-load fix after two production
// builds OOM-killed — ~800 true-size region pages statically
// imported per-region data, ~297 MB of lib modules in the webpack
// graph, heap filled past 12 GB on a 28 GB build machine).
//
// This prebuild step runs BEFORE `next build` (see package.json
// "build"). It converts every factory-built region's researched
// CFG (lib/<slug>/data.js, the same object lib/<slug>/true-size.js
// feeds buildTrueSizeProvince) into public/region-data/<slug>.json.
// Region pages no longer import region data at all: the shared
// LazyTrueSizeProvincePage fetches the JSON at runtime and runs the
// same factory + population-traffic stack in the browser, so the
// webpack graph stays flat no matter how many countries land.
//
// The 10 bespoke Canada province/territory adapters (no *_CFG —
// hand-built true-size.js with geography functions) are NOT
// converted; LazyTrueSizeProvincePage dynamic-imports those 10
// modules as async chunks. They are named in the manifest.
//
// Honest failure: if any CFG holds a function, undefined, NaN,
// Infinity, BigInt, Date, Map or Set (anything JSON would silently
// drop or corrupt), this script fails the build loudly naming the
// region and path instead of shipping altered data.

import {
  existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { normalizeLatLonPoints } from '../lib/provinces/true-size-factory.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LIB = join(ROOT, 'lib');
const OUT = join(ROOT, 'public', 'region-data');
const BATCH = 40;

function regionSlugs() {
  const factory = [];
  const bespoke = [];
  for (const slug of readdirSync(LIB).sort()) {
    if (slug === 'provinces') continue;
    const ts = join(LIB, slug, 'true-size.js');
    if (!existsSync(ts)) continue;
    const src = readFileSync(ts, 'utf8');
    const m = src.match(/import \{ (\w+_CFG) \} from '\.\/data\.js'/);
    if (m && src.includes('buildTrueSizeProvince')) factory.push({ slug, cfgName: m[1] });
    else bespoke.push(slug);
  }
  return { factory, bespoke };
}

function assertJsonPure(value, path, slug, seen) {
  const t = typeof value;
  if (value === null || t === 'string' || t === 'boolean') return;
  if (t === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${slug}: non-finite number at ${path}`);
    return;
  }
  if (t !== 'object') throw new Error(`${slug}: ${t} at ${path} would be lost in JSON`);
  if (value instanceof Date || value instanceof Map || value instanceof Set) {
    throw new Error(`${slug}: ${value.constructor.name} at ${path} would be corrupted in JSON`);
  }
  if (seen.has(value)) return; // shared reference: JSON duplicates it, data preserved
  seen.add(value);
  if (Array.isArray(value)) {
    value.forEach((v, i) => assertJsonPure(v, `${path}[${i}]`, slug, seen));
  } else {
    for (const [k, v] of Object.entries(value)) assertJsonPure(v, `${path}.${k}`, slug, seen);
  }
}

// Canonicalize line/mover points to [lat, lon] pairs in the
// emitted JSON. Template-region CFGs carry BC's { lat, lon }
// object points in utilities corridors/pipes (981 of 1,067
// regions); the scene destructures pairs and threw "object is
// not iterable" (/olancho, Dec 28 2026). The factory also
// normalizes at runtime, so old JSON stays safe either way.
function normalizeRegionPoints(cfg) {
  const fix = (arr) => {
    for (const item of arr || []) {
      if (item && Array.isArray(item.points)) {
        item.points = normalizeLatLonPoints(item.points);
      }
    }
  };
  fix(cfg.utilities && cfg.utilities.corridors);
  fix(cfg.utilities && cfg.utilities.modelledPipes);
  fix(cfg.crossings && cfg.crossings.ferryRoutes);
  fix(cfg.life && cfg.life.boatRoutes);
  return cfg;
}

async function worker(slugs) {
  const { factory } = regionSlugs();
  const bySlug = new Map(factory.map((r) => [r.slug, r.cfgName]));
  for (const slug of slugs) {
    const cfgName = bySlug.get(slug);
    if (!cfgName) throw new Error(`${slug}: not a factory region`);
    const mod = await import(pathToFileURL(join(LIB, slug, 'data.js')).href);
    const cfg = mod[cfgName];
    if (!cfg || typeof cfg !== 'object') throw new Error(`${slug}: ${cfgName} missing`);
    assertJsonPure(cfg, cfgName, slug, new Set());
    const json = JSON.stringify(normalizeRegionPoints(cfg));
    writeFileSync(join(OUT, `${slug}.json`), json);
    console.log(JSON.stringify({
      slug,
      bytes: json.length,
      name: cfg.name || null,
      cfgSlug: cfg.slug || null,
      register: Array.isArray(cfg.register) ? cfg.register.length : null,
    }));
  }
}

async function main() {
  if (process.argv[2] === '--worker') {
    await worker(process.argv.slice(3));
    return;
  }
  const { factory, bespoke } = regionSlugs();
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const regions = [];
  for (let i = 0; i < factory.length; i += BATCH) {
    const chunk = factory.slice(i, i + BATCH).map((r) => r.slug);
    const out = execFileSync(
      process.execPath,
      [fileURLToPath(import.meta.url), '--worker', ...chunk],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
    for (const line of out.trim().split('\n')) {
      if (line.trim()) regions.push(JSON.parse(line));
    }
    console.log(`region-data: ${regions.length}/${factory.length}`);
  }
  const manifest = {
    generatedBy: 'scripts/build-region-data.mjs',
    note: 'Factory region CFGs as JSON, fetched lazily by LazyTrueSizeProvincePage. Bespoke Canada adapters dynamic-import instead.',
    factoryCount: regions.length,
    bespoke,
    totalBytes: regions.reduce((a, r) => a + r.bytes, 0),
    regions,
  };
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
  console.log(
    `region-data done: ${regions.length} factory regions, `
    + `${(manifest.totalBytes / 1048576).toFixed(1)} MB JSON, `
    + `${bespoke.length} bespoke (${bespoke.join(', ')})`,
  );
}

main().catch((err) => {
  console.error('build-region-data FAILED:', err.message);
  process.exit(1);
});
