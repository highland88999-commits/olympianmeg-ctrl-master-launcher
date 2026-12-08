// tests/jupiter1-world.test.mjs
// JUPITER 1 — world + UI + registry tests (Part B).
// The chooser retarget, the ARES / ARGUS registrations, the
// scene's WebGL context guard, and the page's wiring to the
// Part A lib. Run from the repo root:
//   node --test tests/jupiter1-world.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PLANET_CHOOSERS } from '../lib/planets/planet-choosers.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

describe('jupiter-1 chooser retarget', () => {
  it('jupiter-1 targets the /jupiter-1 route, not the hub planet', () => {
    const jupiter1 = PLANET_CHOOSERS.jupiter.options.find((o) => o.id === 'jupiter-1');
    assert.ok(jupiter1, 'jupiter-1 option exists');
    assert.deepEqual(jupiter1.target, { kind: 'route', route: '/jupiter-1' });
    assert.match(jupiter1.description, /no solid ground/);
  });

  it('jupiter-2 is untouched', () => {
    const jupiter2 = PLANET_CHOOSERS.jupiter.options.find((o) => o.id === 'jupiter-2');
    assert.ok(jupiter2, 'jupiter-2 option exists');
    assert.deepEqual(jupiter2.target, { kind: 'route', route: '/jupiter-2' });
  });
});

describe('jupiter-1 registries', () => {
  it('the ARES god-menu satellites list contains jupiter-1 next to jupiter-2', () => {
    const text = read('lib/god-menus.js');
    assert.match(text, /'jupiter-1', 'jupiter-2'/);
  });

  it('satellites.ts carries the jupiter-1 ARES / OBSERVATORY / ARGUS row', () => {
    const text = read('lib/i18n/satellites.ts');
    assert.ok(
      text.includes('{ key: "jupiter-1", route: "/jupiter-1", pos: "ARES", section: "OBSERVATORY", constellation: "ARGUS" }'),
      'jupiter-1 row present',
    );
  });

  it('the jupiter-2 and mars-2 rows are still there', () => {
    const text = read('lib/i18n/satellites.ts');
    assert.ok(text.includes('{ key: "jupiter-2", route: "/jupiter-2", pos: "ARES", section: "OBSERVATORY", constellation: "ARGUS" }'));
    assert.ok(text.includes('{ key: "mars-2", route: "/mars-2", pos: "ARES", section: "OBSERVATORY", constellation: "ARGUS" }'));
  });
});

describe('jupiter-1 scene', () => {
  it('exists and carries the WebGL context guard from day one', () => {
    const rel = 'components/jupiter1/Jupiter1Scene.jsx';
    assert.ok(existsSync(join(root, rel)), 'scene file exists');
    const text = read(rel);
    assert.match(text, /probeWebGL/);
    assert.match(text, /webglcontextlost/);
    assert.match(text, /3D IS UNAVAILABLE ON THIS DEVICE/);
    // No solid ground, no barriers: the giant sphere sits below, open sky above.
    assert.match(text, /no solid surface|No[\s\S]{0,40}barriers/);
    assert.match(text, /Great Red Spot|JupiterSphere/);
  });
});

describe('jupiter-1 page', () => {
  it('exists and imports the Jupiter 1 build-mode lib and mines client', () => {
    const rel = 'app/jupiter-1/page.jsx';
    assert.ok(existsSync(join(root, rel)), 'page file exists');
    const text = read(rel);
    assert.match(text, /from '@\/lib\/jupiter1\/build-mode'/);
    assert.match(text, /fetchMyHeliumClaims/);
    assert.match(text, /saveMyHeliumClaims/);
    assert.match(text, /from '@\/lib\/jupiter1\/mines-client'/);
    assert.match(text, /canLeaveHub/);
    // No extra exported consts — the route module exports only the page default.
    assert.equal((text.match(/^export const /gm) || []).length, 0, 'no extra exported consts');
    assert.match(text, /export default function Jupiter1Page/);
  });

  it('the build panel exists and is helium-specific', () => {
    const rel = 'components/jupiter1/Jupiter1BuildPanel.jsx';
    assert.ok(existsSync(join(root, rel)), 'build panel file exists');
    const text = read(rel);
    assert.match(text, /from '@\/lib\/jupiter1\/build-mode'/);
    assert.match(text, /Helium/);
    // No rich-vein or boost machinery in this round — only the header
    // comment naming what is NOT here. Trade IS in scope since the
    // glow/collect/swap round (Dec 8, 2026).
    assert.doesNotMatch(text, /richVeinFor/);
    assert.doesNotMatch(text, /onBoost/);
    assert.match(text, /onTrade/);
  });
});
