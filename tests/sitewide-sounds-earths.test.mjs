// tests/sitewide-sounds-earths.test.mjs — SITE-WIDE SOUNDS, EARTHS
// (Dec 4, 2026): real recordings through the shared sound engine for
// Earth 3, Earth 4 and Earth walk (Earth 1's sounds live on
// /earth-walk — Earth 1 has no route of its own). Pure logic only —
// the browser engine (AudioContext) is not exercised here; the
// headless probe proves the wiring (sounds load + play, falloff
// loud-near / quiet-far / silent).
// Run: node tests/sitewide-sounds-earths.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeProfile, createRegistry } from '../lib/sound/profiles.js';
import {
  gainForDistance,
  earshotFor,
  REFERENCE_DISTANCE,
} from '../lib/sound/math.js';
import { SEED_PROFILES } from '../lib/sound/seed-profiles.js';
import { createSoundEngine } from '../lib/sound/engine.js';
import {
  EARTH3_SOUND_PROFILES,
  EARTH3_SOUND_CREDIT,
  EARTH3_AMBIENT_ID,
  EARTH3_FOOTSTEP_IDS,
  EARTH3_STEP_STRIDE,
  stepProfileId as earth3StepProfileId,
} from '../lib/earth3/sounds.js';
import {
  EARTH4_SOUND_PROFILES,
  EARTH4_SOUND_CREDIT,
  EARTH4_AMBIENT_ID,
  EARTH4_FOOTSTEP_IDS,
  EARTH4_STEP_STRIDE,
  stepProfileId as earth4StepProfileId,
} from '../lib/earth4/sounds.js';
import {
  EARTHWALK_SOUND_PROFILES,
  EARTHWALK_SOUND_CREDIT,
  EARTHWALK_AMBIENT_ID,
  EARTHWALK_FOOTSTEP_IDS,
  EARTHWALK_STEP_STRIDE,
  stepProfileId as earthwalkStepProfileId,
} from '../lib/earthwalk/sounds.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(TESTS_DIR, '..');
const MANIFEST = readFileSync(join(REPO_ROOT, '..', 'sounds-src', 'MANIFEST-earths.md'), 'utf8');

const WORLDS = [
  { slug: 'earth-3', profiles: EARTH3_SOUND_PROFILES, ambientId: EARTH3_AMBIENT_ID, count: 9 },
  { slug: 'earth-4', profiles: EARTH4_SOUND_PROFILES, ambientId: EARTH4_AMBIENT_ID, count: 9 },
  { slug: 'earth-walk', profiles: EARTHWALK_SOUND_PROFILES, ambientId: EARTHWALK_AMBIENT_ID, count: 8 },
];

// --- profiles ---------------------------------------------------------------

test('every Earth profile normalizes cleanly as a recording with a sample', () => {
  for (const { slug, profiles, count } of WORLDS) {
    assert.equal(profiles.length, count, `${slug}: ${count} profiles`);
    for (const raw of profiles) {
      const { profile, errors } = normalizeProfile(raw);
      assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
      assert.ok(profile, `${raw.id} normalizes`);
      assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
      assert.ok(profile.sample && profile.sample.startsWith(`/sounds/${slug}/`), `${raw.id} sample under /sounds/${slug}/`);
      assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
      assert.ok(profile.duration > 0, `${raw.id} has a duration`);
    }
  }
});

test('profile ids are unique across all three worlds', () => {
  const ids = WORLDS.flatMap(({ profiles }) => profiles.map((p) => p.id));
  assert.equal(ids.length, 26, '26 profiles total');
  assert.equal(new Set(ids).size, ids.length, 'no id is shared between worlds');
});

test('profile durations match the sourced files (MANIFEST-earths.md)', () => {
  const byId = Object.fromEntries(WORLDS.flatMap(({ profiles }) => profiles.map((p) => [p.id, p])));
  for (const w of ['earth3', 'earth4', 'earthwalk']) {
    assert.equal(byId[`${w}-step-1`].duration, 0.41);
    assert.equal(byId[`${w}-step-2`].duration, 0.41);
    assert.equal(byId[`${w}-step-3`].duration, 0.41);
    assert.equal(byId[`${w}-step-4`].duration, 0.41);
    assert.equal(byId[`${w}-land`].duration, 0.43);
    assert.equal(byId[`${w}-ui-tap`].duration, 0.08);
  }
  assert.equal(byId['earth3-wind'].duration, 12);
  assert.equal(byId['earth4-wind'].duration, 12);
  assert.equal(byId['earthwalk-wind'].duration, 12);
  assert.equal(byId['earth3-tour-chime'].duration, 1.19);
  assert.equal(byId['earth3-claim-chime'].duration, 1.1);
  assert.equal(byId['earth4-species-chime'].duration, 1.19);
  assert.equal(byId['earth4-teleport'].duration, 0.41);
  assert.equal(byId['earthwalk-moon'].duration, 1.47);
});

test('every sample file exists on disk and is non-trivial', () => {
  for (const { slug, profiles } of WORLDS) {
    const dir = join(REPO_ROOT, 'public', 'sounds', slug);
    for (const raw of profiles) {
      const file = raw.sample.split('/').pop();
      const full = join(dir, file);
      assert.ok(existsSync(full), `missing sample file: ${slug}/${file}`);
      assert.ok(statSync(full).size > 1000, `${slug}/${file} is suspiciously small`);
    }
  }
});

test('registry resolves every Earth profile id', () => {
  const registry = createRegistry([
    ...SEED_PROFILES,
    ...EARTH3_SOUND_PROFILES,
    ...EARTH4_SOUND_PROFILES,
    ...EARTHWALK_SOUND_PROFILES,
  ]);
  for (const { profiles } of WORLDS) {
    for (const raw of profiles) {
      const found = registry.resolve(raw.id);
      assert.ok(found, `${raw.id} resolves`);
      assert.equal(found.sample, raw.sample);
    }
  }
  assert.equal(registry.resolve('earth3-nope'), null, 'unknown Earth sound never invents audio');
});

test('credit lines name the source and the licence', () => {
  for (const credit of [EARTH3_SOUND_CREDIT, EARTH4_SOUND_CREDIT, EARTHWALK_SOUND_CREDIT]) {
    assert.ok(credit.includes('vinish.dev'), 'credit names vinish.dev');
    assert.ok(credit.includes('CC BY 4.0'), 'credit names CC BY 4.0');
  }
});

test('MANIFEST-earths.md lists every staged sample file', () => {
  for (const { slug, profiles } of WORLDS) {
    for (const raw of profiles) {
      const file = raw.sample.split('/').pop();
      assert.ok(MANIFEST.includes(file), `MANIFEST lists ${slug}/${file}`);
    }
    assert.ok(MANIFEST.includes(`public/sounds/${slug}/`), `MANIFEST has a ${slug} section`);
  }
  assert.ok(MANIFEST.includes('CC BY 4.0'), 'MANIFEST names the licence');
});

// --- helpers ------------------------------------------------------------------

test('stepProfileId rotates 1..4 forever and wraps negatives, in every world', () => {
  const cases = [
    { fn: earth3StepProfileId, prefix: 'earth3', ids: EARTH3_FOOTSTEP_IDS },
    { fn: earth4StepProfileId, prefix: 'earth4', ids: EARTH4_FOOTSTEP_IDS },
    { fn: earthwalkStepProfileId, prefix: 'earthwalk', ids: EARTHWALK_FOOTSTEP_IDS },
  ];
  for (const { fn, prefix, ids } of cases) {
    assert.deepEqual(
      [0, 1, 2, 3, 4, 5, 6, 7].map((n) => fn(n)),
      [`${prefix}-step-1`, `${prefix}-step-2`, `${prefix}-step-3`, `${prefix}-step-4`,
        `${prefix}-step-1`, `${prefix}-step-2`, `${prefix}-step-3`, `${prefix}-step-4`]
    );
    assert.equal(fn(-1), `${prefix}-step-4`);
    assert.equal(ids.length, 4);
  }
});

test('step strides are sane walking strides', () => {
  for (const stride of [EARTH3_STEP_STRIDE, EARTH4_STEP_STRIDE, EARTHWALK_STEP_STRIDE]) {
    assert.ok(stride > 1 && stride < 4, 'stride in metres');
  }
});

// --- distance model (shared math, Earth ranges) ------------------------------

test('footsteps only nearby, the land thud carries a little farther', () => {
  const byId = Object.fromEntries(WORLDS.flatMap(({ profiles }) => profiles.map((p) => [p.id, p])));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['earth3-step-1'].volume), 42);
  assert.equal(earshotFor(byId['earth4-step-1'].volume), 42);
  assert.equal(earshotFor(byId['earthwalk-step-1'].volume), 42);
  assert.equal(earshotFor(byId['earth3-land'].volume), 72);
  assert.equal(earshotFor(byId['earth3-wind'].volume), 30);
  // Audible nearby, silent past earshot.
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 42) > 0, 'footstep heard at 20 m');
  assert.equal(gainForDistance(50, REFERENCE_DISTANCE, 42), 0, 'footstep silent past 42 m');
  assert.ok(gainForDistance(60, REFERENCE_DISTANCE, 72) > 0, 'land thud heard at 60 m');
  assert.equal(gainForDistance(80, REFERENCE_DISTANCE, 72), 0, 'land thud silent past 72 m');
  // Full volume inside the reference distance, inverse falloff beyond.
  assert.equal(gainForDistance(5, REFERENCE_DISTANCE, 42), 1, 'full volume inside 8 m');
  assert.ok(approx(gainForDistance(16, REFERENCE_DISTANCE, 42), 0.5), 'half volume at 16 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 42) > gainForDistance(40, REFERENCE_DISTANCE, 42), 'near is louder than far');
});

// --- engine loop API (node guard rails; real looping is probe-proven) --------

test('startLoop / stopLoop guard rails in node (no AudioContext)', () => {
  const engine = createSoundEngine({
    profiles: [
      ...SEED_PROFILES,
      ...EARTH3_SOUND_PROFILES,
      ...EARTH4_SOUND_PROFILES,
      ...EARTHWALK_SOUND_PROFILES,
    ],
  });
  assert.equal(typeof engine.startLoop, 'function', 'startLoop exists on the engine');
  assert.equal(typeof engine.stopLoop, 'function', 'stopLoop exists on the engine');
  assert.equal(engine.startLoop('earth3-nope'), null, 'unknown id never loops');
  assert.equal(engine.startLoop('canis-lupus'), null, 'a synthesized profile never loops');
  for (const ambientId of [EARTH3_AMBIENT_ID, EARTH4_AMBIENT_ID, EARTHWALK_AMBIENT_ID]) {
    assert.equal(engine.startLoop(ambientId), null, `${ambientId}: locked (no gesture / no AudioContext) returns null in node`);
    assert.equal(engine.stopLoop(ambientId), false, `${ambientId}: nothing running, nothing to stop`);
  }
});
