// tests/hub-crash-gate.test.mjs
// Hub crash diagnosis (Dec 22, 2026 — Merlin: /hub crashing live).
// Two stacked causes, both pinned here:
//   1. Concourse onHub was pathname === '/' only, but the Dec 20
//      landing flip moved the hub to /hub — portal videos mounted
//      and decoded while HomeScene assembled (graphics overload).
//   2. ARES middleware matcher caught every public texture/video,
//      so one hub load burned the 120/min per-IP rate budget,
//      textures answered 429, useTexture threw, and the scene died
//      into its error boundary.
// Run: node --test tests/hub-crash-gate.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');

describe('hub crash gate', () => {
  it('middleware matcher excludes static files, keeps pages/APIs', () => {
    const mw = read('middleware.ts');
    assert.ok(mw.includes('jpg|jpeg|png|webp'), 'image extensions excluded');
    assert.ok(mw.includes('mp4|webm'), 'video extensions excluded');
    assert.ok(mw.includes('glb|gltf'), 'model extensions excluded');
    assert.ok(mw.includes("'/((?!_next/static"), 'matcher still guards the app');
    assert.ok(!mw.includes("api/honeypot).*)'"), 'old asset-catching matcher gone');
  });

  it('rate limiting itself is untouched', () => {
    const mw = read('middleware.ts');
    assert.ok(mw.includes('createRateLimiter'), 'limiter still built');
    assert.ok(mw.includes('status: 429'), '429 denial still exists for pages/APIs');
  });

  it('Concourse recognises /hub as the hub', () => {
    const concourse = read('components/Concourse.jsx');
    assert.ok(concourse.includes('const onHub = isHubPathname(pathname);'));
    assert.ok(!concourse.includes("const onHub = pathname === '/';"));
  });

  it('hub controls untouched by the fix', () => {
    const page = read('app/page.jsx');
    assert.ok(page.includes('handlePointerDown'), 'hub pointer controls still wired');
    assert.ok(page.includes('<HomeScene'), 'hub scene still mounted by the page');
  });
});
