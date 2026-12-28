// tests/gallery-trace-excludes.test.mjs
// Regression guard for the Dec 28 2026 deploy failure
// (dpl_47DdqvPoY9gZp5YJAamUT7BYHKZh): the gallery download route
// reads artwork from join(process.cwd(), 'public', rel), so output
// file tracing swept all of public/ into that one Vercel Function
// — 5.1 GB uncompressed, over the 5 GB limit. next.config.js now
// excludes every public/ directory the route never serves from
// that route's trace; Dec 28 later the same failure hit
// api/museum/graphics (dpl_7FL2ApgeAZgoCXzZE99RqE5c68dF), so the
// excludes now cover every api function under the '/api/**' key
// (see tests/api-trace-excludes.test.mjs for the picomatch
// simulation over all api routes). This test fails if a new
// public/ directory
// appears without being added to the exclude list (or deliberately
// kept, like textures/ and images/, which the route does serve).
// Run: node tests/gallery-trace-excludes.test.mjs (from repo root).

import { createRequire } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = require(join(ROOT, 'next.config.js'));

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

const excludes = config.experimental?.outputFileTracingExcludes || {};
const patterns = excludes['/api/**'] || [];
t('api-wide trace excludes exist (/api/** key)', patterns.length > 0);

// Directories the route legitimately serves register paths from:
// lib/textures/catalog graphics (/textures/**) and lib/museum
// photos (/images/museum/**). These must stay traced.
const KEPT = new Set(['textures', 'images']);
for (const kept of KEPT) {
  t(`public/${kept} stays traced (route serves it)`,
    !patterns.some((p) => p.includes(`public/${kept}/`) || p.includes(`public/${kept}`)));
}

// The heavy trees that blew the limit, incl. build-generated
// public/region-data (scripts/build-region-data.mjs).
for (const heavy of ['videos', 'models', 'media', 'region-data']) {
  t(`public/${heavy} excluded from gallery trace`,
    patterns.some((p) => p === `./public/${heavy}/**/*`));
}

// Every other public/ directory present in the repo must be
// excluded, or it rides into the function trace again.
const publicDir = join(ROOT, 'public');
if (existsSync(publicDir)) {
  for (const entry of readdirSync(publicDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || KEPT.has(entry.name)) continue;
    t(`public/${entry.name} excluded from gallery trace`,
      patterns.some((p) => p === `./public/${entry.name}/**/*`));
  }
}

console.log(`gallery-trace-excludes: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
