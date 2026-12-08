// tests/jupiter1-r3f-crash.test.mjs — the Jupiter 1 R3F crash fix (Merlin, Dec 8, 2026).
// Merlin's phone hit a live crash on /jupiter-1: "R3F: Hooks can only be
// used within the Canvas component!". Cause: the graphics round wired the
// wraps with drei's useTexture (an R3F hook, only valid INSIDE <Canvas>)
// via useJupiter1WrapTextures(), called at the top of Jupiter1Scene —
// OUTSIDE the Canvas (the Canvas starts further down that file). The fix:
// the loader now uses a plain THREE.TextureLoader + a module-level cache,
// with no R3F hooks anywhere in the module, so it is safe to call outside
// the Canvas. The wraps stay wired, the helium tank glass stays clear,
// the resource-swap graphic stays registered-but-unwired.
// Node cannot import .jsx, so the loader is asserted by source (the
// same pattern the wraps test uses for the scene/panel wiring).
// Run: node --test tests/jupiter1-r3f-crash.test.mjs (from the repo root)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const loaderSrc = readFileSync(join(ROOT, 'components/jupiter1/jupiter1Textures.jsx'), 'utf8');
const sceneSrc = readFileSync(join(ROOT, 'components/jupiter1/Jupiter1Scene.jsx'), 'utf8');

test('the wrap loader imports no R3F hooks (the crash cause)', () => {
  assert.ok(!loaderSrc.includes("from '@react-three/drei'"), 'no drei import');
  assert.ok(!loaderSrc.includes("from '@react-three/fiber'"), 'no fiber import');
  assert.ok(!loaderSrc.includes('useTexture('), 'no useTexture call');
  assert.ok(!loaderSrc.includes('useFrame('), 'no useFrame call');
  assert.ok(!loaderSrc.includes('useThree('), 'no useThree call');
  assert.ok(!loaderSrc.includes('useLoader('), 'no useLoader call');
});

test('the wrap loader uses a plain THREE.TextureLoader + module cache', () => {
  assert.ok(loaderSrc.includes('new THREE.TextureLoader()'), 'plain TextureLoader');
  assert.ok(loaderSrc.includes('loadAsync'), 'async load');
  assert.ok(loaderSrc.includes('textureCache'), 'module-level texture cache');
  assert.ok(loaderSrc.includes('MirroredRepeatWrapping'), 'mirrored in every edge');
  assert.ok(loaderSrc.includes('SRGBColorSpace'), 'sRGB');
});

test('the loader still exposes the same API the scene calls', () => {
  assert.ok(loaderSrc.includes('export function useJupiter1WrapTextures()'), 'hook exported');
  assert.ok(loaderSrc.includes('export function jupiter1CatalogIds()'), 'catalog ids exported');
  assert.ok(loaderSrc.includes('export function wrapTextureForJupiter1('), 'resolver exported');
  // A catalog miss still resolves to null — the scene falls back to its
  // plain procedural colour, never a blank mesh.
  assert.ok(loaderSrc.includes('return (textures && textures[id]) || null;'), 'null on miss');
});

test('the scene still loads the wraps once, outside the Canvas, safely', () => {
  // The call stays where it was (top of the scene component, before the
  // Canvas JSX) — it is safe there now because the hook uses no R3F.
  const callAt = sceneSrc.indexOf('useJupiter1WrapTextures()');
  const canvasAt = sceneSrc.indexOf('<Canvas');
  assert.ok(callAt > 0, 'scene calls useJupiter1WrapTextures');
  assert.ok(canvasAt > callAt, 'the call sits before the Canvas JSX');
});
