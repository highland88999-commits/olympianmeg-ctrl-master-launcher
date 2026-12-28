// tests/api-trace-excludes.test.mjs
// Regression guard for the Dec 28 2026 deploy failures
// (dpl_47DdqvPoY9gZp5YJAamUT7BYHKZh gallery download, then
// dpl_7FL2ApgeAZgoCXzZE99RqE5c68dF api/museum/graphics): any api
// route touching join(process.cwd(), 'public', rel) makes output
// file tracing sweep all of public/ (~4.6 GB) into that function
// — 5.1 GB uncompressed, over Vercel's 5 GB function limit.
// next.config.js excludes every public/ directory api code never
// reads from disk, under the '/api/**' key so ALL api functions
// are covered, not just the one that failed last.
//
// This test replays Next 14's own matching (collect-build-traces):
// keys are matched against the normalized route with picomatch
// { dot: true, contains: true }, and exclude globs are resolved
// with path.join(dir, exclude) then matched the same way against
// path.join(pageDir, tracedFile). It enumerates every real
// app/api/**/route.* file, so a route the key misses fails here.
// Run: node tests/api-trace-excludes.test.mjs (from repo root).

import { createRequire } from 'node:module';
import { readdirSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const config = require(join(ROOT, 'next.config.js'));
const picomatch = require('next/dist/compiled/picomatch');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

const excludes = config.experimental?.outputFileTracingExcludes || {};
const keys = Object.keys(excludes);
t("single api-wide exclude key '/api/**'", keys.length === 1 && keys[0] === '/api/**');
const patterns = excludes['/api/**'] || [];
t('exclude patterns present', patterns.length > 0);

// --- Every real api route is matched by the key (Next's matcher) ---
function apiRoutes(dir, prefix = '') {
  const routes = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      // Route groups (name) do not appear in the normalized route.
      const seg = /^\(.*\)$/.test(entry.name) ? prefix : `${prefix}/${entry.name}`;
      routes.push(...apiRoutes(join(dir, entry.name), seg));
    } else if (/^route\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      routes.push(prefix || '/api');
    }
  }
  return routes;
}
const apiDir = join(ROOT, 'app', 'api');
const routes = existsSync(apiDir) ? apiRoutes(apiDir, '/api') : [];
t('api routes enumerated', routes.length > 100);
const keyMatchers = keys.map((k) => picomatch(k, { dot: true, contains: true }));
for (const route of routes) {
  t(`exclude key covers ${route}`, keyMatchers.some((m) => m(route)));
}
// The two routes that actually blew the limit, named explicitly.
for (const route of ['/api/gallery/download/[token]', '/api/museum/graphics']) {
  t(`exclude key covers ${route} (failed deploy)`,
    keyMatchers.some((m) => m(route)));
}
// Page functions keep their traces: the key must not swallow them.
for (const page of ['/hub', '/', '/museum']) {
  t(`exclude key leaves page ${page} untouched`,
    !keyMatchers.some((m) => m(page)));
}

// --- Exclude globs strip heavy public/ files, keep audited reads ---
// Replay collect-build-traces: resolvedGlobs = patterns joined to
// the project dir; a traced file is deleted when picomatch
// { dot, contains } matches path.join(pageDir, file).
const pageDir = join(ROOT, '.next', 'server', 'app', 'api', 'museum', 'graphics');
const isExcluded = picomatch(
  patterns.map((p) => join(ROOT, p)),
  { dot: true, contains: true },
);
function excludedFromTrace(publicRel) {
  const traced = relative(pageDir, join(ROOT, publicRel));
  return isExcluded(join(pageDir, traced));
}

// Heavy trees that blew the limit, incl. build-generated
// public/region-data (scripts/build-region-data.mjs) and
// public/master-world JSON.
for (const heavy of [
  'public/videos/intro.mp4',
  'public/models/ship.glb',
  'public/media/clip.mp4',
  'public/region-data/ca.json',
  'public/master-world/us.json',
  'public/data/catalog.json',
  'public/sanctuary.mp4',
  'public/what-you-can-do-on-olympus.pdf',
]) {
  t(`${heavy} excluded from api traces`, excludedFromTrace(heavy));
}

// Audited api disk reads stay traced: texture catalog graphics
// (gallery download + museum/graphics existsSync), museum photos,
// and catalog jpgs at the public root.
for (const kept of [
  'public/textures/stone.jpg',
  'public/images/museum/photo.jpg',
  'public/IMG_0035.jpeg',
  'public/muse_provision_manifest.txt',
]) {
  t(`${kept} stays traced (api code reads it)`, !excludedFromTrace(kept));
}

// Every public/ directory present in the repo is either kept
// (textures, images) or excluded — a new directory fails here
// until it is added to next.config.js.
const KEPT = new Set(['textures', 'images']);
const publicDir = join(ROOT, 'public');
if (existsSync(publicDir)) {
  for (const entry of readdirSync(publicDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || KEPT.has(entry.name)) continue;
    t(`public/${entry.name} excluded from api traces`,
      patterns.some((p) => p === `./public/${entry.name}/**/*`));
  }
}

console.log(`api-trace-excludes: ${passed} passed, ${failed} failed (${routes.length} api routes)`);
process.exit(failed ? 1 : 0);
