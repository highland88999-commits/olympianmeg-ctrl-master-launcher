// Lazy region points regression (Dec 28 2026): /olancho crashed
// "object is not iterable" after lazy load. Root cause: template
// region CFGs carry BC's { lat, lon } object points in
// utilities.corridors / utilities.modelledPipes (981 of 1,067
// factory regions), researched USA/Mexico CFGs carry [lat, lon]
// arrays. The generic factory passed points through verbatim
// (BC's bespoke adapter maps them to pairs; the factory did
// not), and TrueSizeTerrainScene destructures [lat, lon].
// This suite proves: the normalizer handles both shapes, the
// Olancho CFG (JSON round-tripped, as the lazy page receives
// it) builds extraLayers whose every line/mover point is a
// [lat, lon] pair, mutated object/mixed shapes in every
// pass-through field also normalize, and the scene + generator
// guards stay wired.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildTrueSizeProvince, normalizeLatLonPoints,
} from '../lib/provinces/true-size-factory.js';
import { withPopulationTraffic } from '../lib/provinces/population-traffic.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const ROOT = new URL('..', import.meta.url).pathname;

// 1. Normalizer: both shapes, mixed, junk dropped, non-array safe.
assert.deepStrictEqual(
  normalizeLatLonPoints([[14.66, -86.22], [14.85, -85.89]]),
  [[14.66, -86.22], [14.85, -85.89]]);
n++;
assert.deepStrictEqual(
  normalizeLatLonPoints([{ lat: 14.66, lon: -86.22 }, { lat: 14.85, lon: -85.89 }]),
  [[14.66, -86.22], [14.85, -85.89]]);
n++;
assert.deepStrictEqual(
  normalizeLatLonPoints([[1, 2], { lat: 3, lon: 4 }, null, {}, [NaN, 5], 'x']),
  [[1, 2], [3, 4]]);
n++;
assert.deepStrictEqual(normalizeLatLonPoints(undefined), []);
assert.deepStrictEqual(normalizeLatLonPoints({ lat: 1, lon: 2 }), []);
n += 2;

// 2. Every extraLayers line/mover point is a finite [lat, lon] pair.
function assertPairPoints(built, label) {
  let lines = 0; let movers = 0;
  for (const layer of built.extraLayers) {
    for (const ln of layer.lines || []) {
      lines++;
      for (const p of ln.points) {
        ok(Array.isArray(p) && p.length === 2
          && Number.isFinite(p[0]) && Number.isFinite(p[1]),
        `${label}: ${layer.id}/${ln.wrap} line point is [lat, lon] pair`);
      }
    }
    for (const mv of layer.movers || []) {
      movers++;
      for (const p of mv.points) {
        ok(Array.isArray(p) && p.length === 2
          && Number.isFinite(p[0]) && Number.isFinite(p[1]),
        `${label}: ${layer.id} mover point is [lat, lon] pair`);
      }
    }
  }
  ok(lines > 0 && movers > 0, `${label}: lines (${lines}) + movers (${movers}) present`);
  return built;
}

async function builtFromJson(slug, cfgName) {
  const mod = await import(new URL(`../lib/${slug}/data.js`, import.meta.url).href);
  const cfg = JSON.parse(JSON.stringify(mod[cfgName]));
  return { cfg, built: withPopulationTraffic(buildTrueSizeProvince(cfg)) };
}

// Olancho: the reported crash. Its utilities points are objects.
const olancho = await builtFromJson('olancho', 'OLANCHO_CFG');
ok(olancho.cfg.utilities.corridors[0].points[0].lat !== undefined,
  'olancho CFG really carries { lat, lon } corridor points (regression shape)');
assertPairPoints(olancho.built, 'olancho');
const olanchoUtilities = olancho.built.extraLayers.find((l) => l.id === 'utilities');
ok(olanchoUtilities.lines.some((l) => l.wrap === 'transmission-line'),
  'olancho transmission-line present after normalization');
ok(olanchoUtilities.lines.some((l) => l.wrap === 'pipe-line'),
  'olancho pipe-line present after normalization');

// Shape sweep samples: array-shape region + more object-shape regions.
for (const [slug, cfgName] of [
  ['alabama', 'ALABAMA_CFG'], // [lat, lon] array points
  ['akershus', 'AKERSHUS_CFG'], // { lat, lon } object points
  ['colon', 'COLON_CFG'], // { lat, lon } object points
]) {
  const { built } = await builtFromJson(slug, cfgName);
  assertPairPoints(built, slug);
}

// 3. Mutated shapes: every pass-through field in object + mixed
// form must still build pair points (no region can crash this way).
{
  const mod = await import(new URL('../lib/olancho/data.js', import.meta.url).href);
  const cfg = JSON.parse(JSON.stringify(mod.OLANCHO_CFG));
  const toObjects = (arr) => (arr || []).map((item) => ({
    ...item,
    points: (item.points || []).map((p) => (Array.isArray(p) ? { lat: p[0], lon: p[1] } : p)),
  }));
  cfg.crossings.ferryRoutes = toObjects(cfg.crossings.ferryRoutes);
  cfg.life.boatRoutes = toObjects(cfg.life.boatRoutes);
  cfg.utilities.corridors = cfg.utilities.corridors.map((c) => ({
    ...c,
    points: c.points.map((p, i) => (i % 2 ? [p.lat, p.lon] : p)), // mixed
  }));
  const built = withPopulationTraffic(buildTrueSizeProvince(cfg));
  assertPairPoints(built, 'olancho-mutated-object/mixed');
}

// 4. Scene guard + generator normalization stay wired.
const scene = readFileSync(
  join(ROOT, 'components/provinces/TrueSizeTerrainScene.jsx'), 'utf8');
ok(scene.includes('function latLonPair'), 'scene reads either point shape');
ok(!/points\.map\(\(\[/.test(scene),
  'scene never destructures raw points as [lat, lon]');
const gen = readFileSync(join(ROOT, 'scripts/build-region-data.mjs'), 'utf8');
ok(gen.includes('normalizeRegionPoints'),
  'generator canonicalizes points in emitted JSON');
ok(gen.includes('normalizeLatLonPoints'),
  'generator shares the factory normalizer');

console.log(`lazy-region-points: ${n} checks pass`);
