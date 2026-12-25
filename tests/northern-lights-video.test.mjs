/*
 * NORTHERN LIGHTS video tests (Merlin Dec 25 2026: "Place the
 * northern lights with a video of the northern lights - create
 * one, make it 5 minutes long?").
 * Run: node --test tests/northern-lights-video.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { NORTHERN_LIGHTS_VIDEO } from '../lib/northern-lights/video.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const world = read('components/northern-lights/NorthernLightsWorld.jsx');

test('the film is five minutes and the file ships in public/', () => {
  assert.equal(NORTHERN_LIGHTS_VIDEO.durationS, 300);
  const file = path.join(ROOT, 'public', NORTHERN_LIGHTS_VIDEO.src);
  assert.ok(existsSync(file), NORTHERN_LIGHTS_VIDEO.src);
  // A real five-minute film, not a stub: megabytes, not kilobytes.
  assert.ok(statSync(file).size > 2_000_000, 'film file is substantial');
});

test('world plays the film as the aurora sky, looped and muted', () => {
  assert.match(world, /NORTHERN_LIGHTS_VIDEO/);
  assert.match(world, /VideoTexture/);
  assert.match(world, /video\.loop = true/);
  assert.match(world, /video\.muted = true/);
  assert.match(world, /playsInline/);
});

test('ribbons are the fallback until the film is actually playing', () => {
  assert.match(world, /addEventListener\('playing'/);
  assert.match(world, /ribbon\.mesh\.visible = false/);
  assert.match(world, /addEventListener\('error'/);
});

test('film sky travels with the walker and is disposed cleanly', () => {
  assert.match(world, /auroraFilm\.position\.set\(focus\.x/);
  assert.match(world, /video\.pause\(\)/);
  assert.match(world, /video\.removeAttribute\('src'\)/);
});
