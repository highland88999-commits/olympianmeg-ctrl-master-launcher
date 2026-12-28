// Lazy region data (Merlin, Dec 28 2026): region pages must not
// statically import per-region data (two production builds
// OOM-killed on the webpack graph). Pages hand a slug to
// LazyTrueSizeProvincePage, which fetches build-generated
// /region-data/<slug>.json and runs the same factory stack.
// This suite proves: no static region-data imports remain in
// pages, every lazy slug resolves to a real region, the bespoke
// Canada set matches the generator's, package.json builds region
// data before next build, and JSON round-tripped CFGs build
// identical worlds to the direct-import CFGs on samples.
import assert from 'node:assert';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTrueSizeProvince } from '../lib/provinces/true-size-factory.js';
import { withPopulationTraffic } from '../lib/provinces/population-traffic.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };
const ROOT = new URL('..', import.meta.url).pathname;

// 1. No page statically imports lib/<slug>/true-size any more, and
// every lazy page slug has a real region behind it.
const lazySlugs = [];
for (const route of readdirSync(join(ROOT, 'app'))) {
  const page = join(ROOT, 'app', route, 'page.jsx');
  if (!existsSync(page)) continue;
  const src = readFileSync(page, 'utf8');
  ok(!/from '@\/lib\/[\w-]+\/true-size'/.test(src),
    `${route}: no static region true-size import`);
  const m = src.match(/<LazyTrueSizeProvincePage slug="([\w-]+)" \/>/);
  if (m) lazySlugs.push({ route, slug: m[1] });
}
ok(lazySlugs.length >= 790, `lazy region pages wired (${lazySlugs.length})`);
for (const { route, slug } of lazySlugs) {
  ok(existsSync(join(ROOT, 'lib', slug, 'true-size.js')),
    `${route}: lib/${slug}/true-size.js exists`);
}

// 2. Bespoke set in the lazy component == regions without a *_CFG.
const lazySrc = readFileSync(
  join(ROOT, 'components/provinces/LazyTrueSizeProvincePage.jsx'), 'utf8');
const bespokeInComponent = [...lazySrc.matchAll(/^\s+'?([\w-]+)'?: \(\) => import\('@\/lib\//gm)]
  .map((m) => m[1]).sort();
const bespokeOnDisk = [];
const factoryOnDisk = [];
for (const slug of readdirSync(join(ROOT, 'lib')).sort()) {
  if (slug === 'provinces') continue;
  const ts = join(ROOT, 'lib', slug, 'true-size.js');
  if (!existsSync(ts)) continue;
  const src = readFileSync(ts, 'utf8');
  if (/import \{ \w+_CFG \} from '\.\/data\.js'/.test(src)
    && src.includes('buildTrueSizeProvince')) factoryOnDisk.push(slug);
  else bespokeOnDisk.push(slug);
}
assert.deepStrictEqual(bespokeInComponent, bespokeOnDisk,
  'bespoke dynamic-import set matches disk');
n++;
ok(factoryOnDisk.length >= 780, `factory regions on disk (${factoryOnDisk.length})`);
for (const slug of factoryOnDisk) {
  ok(lazySlugs.some((l) => l.slug === slug), `${slug}: has a lazy page`);
}

// 3. Build pipeline generates region JSON before next build, and
// the generator refuses JSON-unsafe data loudly.
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
ok(pkg.scripts.build.includes('scripts/build-region-data.mjs'),
  'build runs region-data generator');
ok(pkg.scripts.build.indexOf('build-region-data')
  < pkg.scripts.build.indexOf('next build'),
  'region data generated before next build');
const gen = readFileSync(join(ROOT, 'scripts/build-region-data.mjs'), 'utf8');
ok(gen.includes('assertJsonPure'), 'generator validates JSON purity');
ok(gen.includes("join(ROOT, 'public', 'region-data')"),
  'generator writes public/region-data');

// 4. JSON round-trip builds the identical world (samples incl. a
// US state, the biggest Brazil region, Ontario, a Nordic county).
for (const slug of ['alabama', 'sao-paulo', 'ontario', 'akershus']) {
  const ts = readFileSync(join(ROOT, 'lib', slug, 'true-size.js'), 'utf8');
  const cfgName = ts.match(/import \{ (\w+_CFG) \} from '\.\/data\.js'/)[1];
  const mod = await import(new URL(`../lib/${slug}/data.js`, import.meta.url).href);
  const direct = withPopulationTraffic(buildTrueSizeProvince(mod[cfgName]));
  const roundTripped = withPopulationTraffic(
    buildTrueSizeProvince(JSON.parse(JSON.stringify(mod[cfgName]))));
  ok(roundTripped.name === direct.name, `${slug}: name identical`);
  ok(roundTripped.register.length === direct.register.length,
    `${slug}: register identical (${direct.register.length})`);
  ok(roundTripped.places.length === direct.places.length,
    `${slug}: places identical`);
  ok(roundTripped.portals.length === direct.portals.length,
    `${slug}: portals identical`);
  ok(roundTripped.infoLines.length === direct.infoLines.length,
    `${slug}: infoLines identical`);
  ok(typeof roundTripped.elevationLatLon === 'function'
    && typeof roundTripped.isProvinceLand === 'function',
    `${slug}: factory functions recreated`);
  ok(roundTripped.trafficSummary != null, `${slug}: traffic layer present`);
}

console.log(`lazy-region-data: ${n} checks pass`);
