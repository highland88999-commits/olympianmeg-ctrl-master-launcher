// tests/sitewide-sounds.test.mjs — SITE-WIDE SOUNDS ROUND (Dec 4, 2026):
// Mars 2, Jupiter 2, Moon — real recordings through the shared sound
// engine, every event wired. Pure logic only — the browser engine
// (AudioContext) is not exercised here; the headless probe proves the
// wiring (sounds load + play, falloff loud-near / quiet-far / silent).
// Run: node tests/sitewide-sounds.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeProfile, createRegistry } from '../lib/sound/profiles.js';
import {
  gainForDistance,
  earshotFor,
  panForListener,
  REFERENCE_DISTANCE,
} from '../lib/sound/math.js';
import { SEED_PROFILES } from '../lib/sound/seed-profiles.js';
import { createSoundEngine } from '../lib/sound/engine.js';
import {
  MARS2_SOUND_PROFILES,
  MARS2_SOUND_CREDIT,
  MARS2_AMBIENT_ID,
  MARS2_STORM_ID,
  MARS2_FOOTSTEP_IDS,
  MARS2_STEP_STRIDE,
  stepProfileId as mars2StepProfileId,
} from '../lib/mars2/sounds.js';
import {
  JUPITER2_SOUND_PROFILES,
  JUPITER2_SOUND_CREDIT,
  JUPITER2_AMBIENT_ID,
  JUPITER2_FOOTSTEP_IDS,
  JUPITER2_STEP_STRIDE,
  stepProfileId as jupiter2StepProfileId,
} from '../lib/jupiter2/sounds.js';
import {
  MOON_SOUND_PROFILES,
  MOON_SOUND_CREDIT,
  MOON_AMBIENT_ID,
  MOON_FOOTSTEP_IDS,
  MOON_STEP_STRIDE,
  stepProfileId as moonStepProfileId,
} from '../lib/moon/sounds.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const MANIFEST = join(HERE, '..', '..', 'sounds-src', 'MANIFEST-mars2-jupiter2-moon.md');

const WORLDS = [
  {
    name: 'Mars 2', dir: 'mars-2', profiles: MARS2_SOUND_PROFILES,
    credit: MARS2_SOUND_CREDIT, ambient: MARS2_AMBIENT_ID, storm: MARS2_STORM_ID,
    steps: MARS2_FOOTSTEP_IDS, stride: MARS2_STEP_STRIDE, stepFn: mars2StepProfileId,
    count: 14,
  },
  {
    name: 'Jupiter 2', dir: 'jupiter-2', profiles: JUPITER2_SOUND_PROFILES,
    credit: JUPITER2_SOUND_CREDIT, ambient: JUPITER2_AMBIENT_ID, storm: null,
    steps: JUPITER2_FOOTSTEP_IDS, stride: JUPITER2_STEP_STRIDE, stepFn: jupiter2StepProfileId,
    count: 15,
  },
  {
    name: 'Moon', dir: 'moon', profiles: MOON_SOUND_PROFILES,
    credit: MOON_SOUND_CREDIT, ambient: MOON_AMBIENT_ID, storm: null,
    steps: MOON_FOOTSTEP_IDS, stride: MOON_STEP_STRIDE, stepFn: moonStepProfileId,
    count: 8,
  },
];

const ALL_PROFILES = WORLDS.flatMap((w) => w.profiles);

// --- profile shape ----------------------------------------------------------

test('profile counts are the staged sets (Mars 2: 14, Jupiter 2: 15, Moon: 8)', () => {
  for (const w of WORLDS) {
    assert.equal(w.profiles.length, w.count, `${w.name}: ${w.count} profiles`);
  }
  assert.equal(ALL_PROFILES.length, 37, '37 profiles across the three worlds');
  const ids = ALL_PROFILES.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate profile id across worlds');
  const seedIds = new Set(SEED_PROFILES.map((p) => p.id));
  for (const id of ids) assert.ok(!seedIds.has(id), `${id} does not collide with a seed profile`);
});

test('every profile normalizes cleanly as a recording with a sample', () => {
  for (const w of WORLDS) {
    for (const raw of w.profiles) {
      const { profile, errors } = normalizeProfile(raw);
      assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
      assert.ok(profile, `${raw.id} normalizes`);
      assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
      assert.ok(profile.sample && profile.sample.startsWith(`/sounds/${w.dir}/`), `${raw.id} sample under /sounds/${w.dir}/`);
      assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
      assert.ok(profile.duration > 0, `${raw.id} has a duration`);
    }
  }
});

test('profile durations match the sourced files (MANIFEST-mars2-jupiter2-moon.md)', () => {
  const byId = Object.fromEntries(ALL_PROFILES.map((p) => [p.id, p]));
  assert.equal(byId['mars2-wind'].duration, 12);
  assert.equal(byId['mars2-sandstorm'].duration, 12);
  assert.equal(byId['mars2-space-enter'].duration, 3.78);
  assert.equal(byId['jupiter2-storm'].duration, 24);
  assert.equal(byId['jupiter2-thunder'].duration, 7.43);
  assert.equal(byId['jupiter2-thunder-far'].duration, 8.53);
  assert.equal(byId['jupiter2-monster'].duration, 3.57);
  assert.equal(byId['jupiter2-bat'].duration, 2.39);
  assert.equal(byId['jupiter2-blaster'].duration, 1.27);
  assert.equal(byId['jupiter2-collect'].duration, 0.49);
  assert.equal(byId['moon-suit'].duration, 16);
  assert.equal(byId['moon-land'].duration, 0.43);
});

// --- files on disk ----------------------------------------------------------

test('every sample exists on disk, non-empty, under its world folder', () => {
  for (const w of WORLDS) {
    const dir = join(HERE, '..', 'public', 'sounds', w.dir);
    assert.ok(existsSync(dir), `${w.name} sounds dir exists`);
    for (const p of w.profiles) {
      const file = join(HERE, '..', 'public', p.sample.replace(/^\//, ''));
      assert.ok(existsSync(file), `${p.id} sample on disk: ${p.sample}`);
      assert.ok(statSync(file).size > 0, `${p.id} sample non-empty`);
      assert.ok(statSync(file).size < 300 * 1024, `${p.id} sample under 300 KB`);
    }
  }
});

test('MANIFEST-mars2-jupiter2-moon.md lists every sample file', () => {
  assert.ok(existsSync(MANIFEST), `manifest missing at ${MANIFEST}`);
  const text = readFileSync(MANIFEST, 'utf8');
  for (const p of ALL_PROFILES) {
    assert.ok(text.includes(basename(p.sample)), `${p.id} sample listed in the manifest`);
  }
  for (const w of WORLDS) {
    assert.ok(text.includes('CC BY 4.0'), `${w.name} licence recorded`);
  }
});

// --- credits ----------------------------------------------------------------

test('every world credits vinish.dev CC BY 4.0', () => {
  for (const w of WORLDS) {
    assert.ok(w.credit.includes('vinish.dev'), `${w.name} credit names vinish.dev`);
    assert.ok(w.credit.includes('CC BY 4.0'), `${w.name} credit names CC BY 4.0`);
  }
});

// --- registry + helpers -----------------------------------------------------

test('ambient + storm ids resolve in the registry', () => {
  const registry = createRegistry([...SEED_PROFILES, ...ALL_PROFILES]);
  for (const w of WORLDS) {
    const ambient = registry.resolve(w.ambient);
    assert.ok(ambient, `${w.name} ambient ${w.ambient} resolves`);
    assert.equal(ambient.sample, `/sounds/${w.dir}/${w.ambient}.mp3`);
    if (w.storm) {
      const storm = registry.resolve(w.storm);
      assert.ok(storm, `${w.name} storm ${w.storm} resolves`);
    }
  }
  // Every footstep id resolves too.
  for (const w of WORLDS) {
    for (const id of w.steps) assert.ok(registry.resolve(id), `${id} resolves`);
  }
});

test('stepProfileId rotates 1..4 forever, stride is 2.3 m everywhere', () => {
  for (const w of WORLDS) {
    assert.equal(w.steps.length, 4, `${w.name}: 4 footstep slices`);
    assert.equal(w.stride, 2.3, `${w.name}: stride 2.3 m`);
    for (let n = 0; n < 8; n++) {
      assert.equal(w.stepFn(n), w.steps[n % 4], `${w.name} step ${n} -> ${w.steps[n % 4]}`);
    }
    assert.equal(w.stepFn(-1), w.steps[3], `${w.name} step -1 wraps to the last slice`);
  }
});

// --- engine gates -----------------------------------------------------------

test('nothing plays before a gesture: playSound is locked, loops refuse to start', () => {
  const engine = createSoundEngine({ profiles: [...SEED_PROFILES, ...ALL_PROFILES] });
  assert.equal(engine.unlocked, false, 'engine starts locked');
  for (const w of WORLDS) {
    const res = engine.playSound(w.ambient);
    assert.deepEqual(res, { played: false, reason: 'locked' }, `${w.ambient} locked before a gesture`);
    assert.equal(engine.startLoop(w.ambient), null, `${w.ambient} loop refuses before a gesture`);
  }
  assert.deepEqual(engine.playSound('no-such-sound'), { played: false, reason: 'unknown' }, 'unknown id reports unknown');
});

// --- distance model ---------------------------------------------------------

test('thunder is loud near, quiet far, silent past earshot; pan follows the side', () => {
  const byId = Object.fromEntries(ALL_PROFILES.map((p) => [p.id, p]));
  const thunder = byId['jupiter2-thunder'];
  const earshot = earshotFor(thunder.volume);
  assert.equal(earshot, 96, 'thunder (0.8) carries 96 m');
  assert.equal(gainForDistance(5, REFERENCE_DISTANCE, earshot), 1, 'full volume inside 8 m');
  const far = gainForDistance(40, REFERENCE_DISTANCE, earshot);
  assert.ok(far > 0 && far < 1, 'quieter at 40 m');
  assert.equal(gainForDistance(200, REFERENCE_DISTANCE, earshot), 0, 'silent past earshot');
  // Facing -z (yaw 0): +x is the listener's right.
  const listener = { x: 0, y: 0, z: 0, yaw: 0 };
  assert.ok(panForListener(listener, { x: 10, y: 0, z: 0 }).pan > 0, 'source on the right pans right');
  assert.ok(panForListener(listener, { x: -10, y: 0, z: 0 }).pan < 0, 'source on the left pans left');
  assert.equal(panForListener(listener, { x: 0, y: 0, z: 0 }).pan, 0, 'source at the listener is centred');
});
