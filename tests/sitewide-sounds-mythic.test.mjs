// tests/sitewide-sounds-mythic.test.mjs — SITE-WIDE SOUNDS, MYTHIC WORLDS
// (Dec 4, 2026): Middle-earth, Sun Base, Hell, Valhalla — real recordings
// through the shared sound engine, every event wired. Pure logic only —
// the browser engine (AudioContext) is not exercised here; the headless
// probe proves the wiring (sounds load + play, falloff loud-near /
// quiet-far / silent).
// Run: node tests/sitewide-sounds-mythic.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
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
  MIDDLEEARTH_SOUND_PROFILES,
  MIDDLEEARTH_SOUND_CREDIT,
  MIDDLEEARTH_AMBIENT_ID,
  MIDDLEEARTH_FOOTSTEP_IDS,
  MIDDLEEARTH_STEP_STRIDE,
  stepProfileId as middleearthStepProfileId,
} from '../lib/middleearth/sounds.js';
import {
  SUNBASE_SOUND_PROFILES,
  SUNBASE_SOUND_CREDIT,
  SUNBASE_AMBIENT_ID,
  SUNBASE_FOOTSTEP_IDS,
  SUNBASE_STEP_STRIDE,
  stepProfileId as sunbaseStepProfileId,
} from '../lib/sunbase/sounds.js';
import {
  HELL_SOUND_PROFILES,
  HELL_SOUND_CREDIT,
  HELL_AMBIENT_ID,
  HELL_FOOTSTEP_IDS,
  HELL_STEP_STRIDE,
  stepProfileId as hellStepProfileId,
} from '../lib/hell/sounds.js';
import {
  VALHALLA_SOUND_PROFILES,
  VALHALLA_SOUND_CREDIT,
  VALHALLA_AMBIENT_ID,
  VALHALLA_FOOTSTEP_IDS,
  VALHALLA_STEP_STRIDE,
  stepProfileId as valhallaStepProfileId,
} from '../lib/valhalla/sounds.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const MANIFEST = join(TEST_DIR, '..', '..', 'sounds-src', 'MANIFEST-mythic.md');

const WORLDS = [
  {
    name: 'middle-earth', dir: 'middle-earth', profiles: MIDDLEEARTH_SOUND_PROFILES,
    credit: MIDDLEEARTH_SOUND_CREDIT, ambientId: MIDDLEEARTH_AMBIENT_ID,
    footstepIds: MIDDLEEARTH_FOOTSTEP_IDS, stride: MIDDLEEARTH_STEP_STRIDE,
    stepProfileId: middleearthStepProfileId, count: 11,
  },
  {
    name: 'sun-base', dir: 'sun-base', profiles: SUNBASE_SOUND_PROFILES,
    credit: SUNBASE_SOUND_CREDIT, ambientId: SUNBASE_AMBIENT_ID,
    footstepIds: SUNBASE_FOOTSTEP_IDS, stride: SUNBASE_STEP_STRIDE,
    stepProfileId: sunbaseStepProfileId, count: 9,
  },
  {
    name: 'hell', dir: 'hell', profiles: HELL_SOUND_PROFILES,
    credit: HELL_SOUND_CREDIT, ambientId: HELL_AMBIENT_ID,
    footstepIds: HELL_FOOTSTEP_IDS, stride: HELL_STEP_STRIDE,
    stepProfileId: hellStepProfileId, count: 11,
  },
  {
    name: 'valhalla', dir: 'valhalla', profiles: VALHALLA_SOUND_PROFILES,
    credit: VALHALLA_SOUND_CREDIT, ambientId: VALHALLA_AMBIENT_ID,
    footstepIds: VALHALLA_FOOTSTEP_IDS, stride: VALHALLA_STEP_STRIDE,
    stepProfileId: valhallaStepProfileId, count: 9,
  },
];

const ALL_PROFILES = WORLDS.flatMap((w) => w.profiles);

// --- profiles ---------------------------------------------------------------

test('every mythic profile id is unique across all four worlds', () => {
  const ids = ALL_PROFILES.map((p) => p.id);
  assert.equal(ids.length, 40, '11 + 9 + 11 + 9 profiles');
  assert.equal(new Set(ids).size, ids.length, 'no id repeats across worlds');
});

for (const w of WORLDS) {
  test(`every ${w.name} profile normalizes cleanly as a recording with a sample`, () => {
    assert.equal(w.profiles.length, w.count, `${w.name} has ${w.count} profiles`);
    for (const raw of w.profiles) {
      const { profile, errors } = normalizeProfile(raw);
      assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
      assert.ok(profile, `${raw.id} normalizes`);
      assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
      assert.ok(profile.sample && profile.sample.startsWith(`/sounds/${w.dir}/`), `${raw.id} sample under /sounds/${w.dir}/`);
      assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
      assert.ok(profile.duration > 0, `${raw.id} has a duration`);
      assert.equal(profile.pattern.type, 'single', `${raw.id} is a single pattern`);
      assert.equal(profile.seed, false, `${raw.id} is not a seed profile`);
    }
  });

  test(`every ${w.name} sample file exists on disk and is non-trivial`, () => {
    const dir = join(TEST_DIR, '..', 'public', 'sounds', w.dir);
    for (const raw of w.profiles) {
      const file = raw.sample.split('/').pop();
      const full = join(dir, file);
      assert.ok(existsSync(full), `missing sample file: ${w.dir}/${file}`);
      assert.ok(statSync(full).size > 1000, `${w.dir}/${file} is suspiciously small`);
    }
  });

  test(`${w.name} registry resolves every profile id, unknown resolves null`, () => {
    const registry = createRegistry([...SEED_PROFILES, ...w.profiles]);
    for (const raw of w.profiles) {
      const found = registry.resolve(raw.id);
      assert.ok(found, `${raw.id} resolves`);
      assert.equal(found.sample, raw.sample);
    }
    assert.equal(registry.resolve(`${w.name}-nope`), null, 'unknown sound never invents audio');
  });

  test(`${w.name} credit line names the source and the licence`, () => {
    assert.ok(w.credit.includes('vinish.dev'), 'credit names vinish.dev');
    assert.ok(w.credit.includes('CC BY 4.0'), 'credit names CC BY 4.0');
  });

  test(`${w.name} step helper rotates 1..4 forever and wraps negatives`, () => {
    assert.deepEqual(
      [0, 1, 2, 3, 4, 5, 6, 7].map((n) => w.stepProfileId(n)),
      [1, 2, 3, 4, 1, 2, 3, 4].map((i) => w.footstepIds[i - 1]),
    );
    assert.equal(w.stepProfileId(-1), w.footstepIds[3]);
    assert.equal(w.footstepIds.length, 4);
  });

  test(`${w.name} step stride is a sane walking stride`, () => {
    assert.ok(w.stride > 1 && w.stride < 4, 'stride in metres');
  });
}

test('profile durations match the sourced files (MANIFEST-mythic.md)', () => {
  const byId = Object.fromEntries(ALL_PROFILES.map((p) => [p.id, p]));
  // Middle-earth
  assert.equal(byId['middleearth-sword-swing'].duration, 0.6);
  assert.equal(byId['middleearth-kill'].duration, 4.16);
  assert.equal(byId['middleearth-dragon-roar'].duration, 5.22);
  assert.equal(byId['middleearth-portal'].duration, 1.8);
  assert.equal(byId['middleearth-mission-complete'].duration, 1.1);
  assert.equal(byId['middleearth-forest'].duration, 16);
  // Sun Base
  assert.equal(byId['sunbase-airlock'].duration, 4.13);
  assert.equal(byId['sunbase-place-thud'].duration, 2.07);
  assert.equal(byId['sunbase-pickup'].duration, 1.61);
  assert.equal(byId['sunbase-hum'].duration, 10);
  // Hell
  assert.equal(byId['hell-forge'].duration, 1.73);
  assert.equal(byId['hell-ferry'].duration, 2.46);
  assert.equal(byId['hell-soul-rest'].duration, 3.85);
  assert.equal(byId['hell-dread'].duration, 4.01);
  assert.equal(byId['hell-portal'].duration, 1.47);
  assert.equal(byId['hell-lava'].duration, 10);
  // Valhalla
  assert.equal(byId['valhalla-sword-clash'].duration, 1.68);
  assert.equal(byId['valhalla-feast'].duration, 1.22);
  assert.equal(byId['valhalla-portal'].duration, 1.47);
  assert.equal(byId['valhalla-hearth'].duration, 12);
  // Every footstep is a sub-second single step.
  for (const w of WORLDS) {
    for (const id of w.footstepIds) {
      assert.ok(byId[id].duration > 0.2 && byId[id].duration < 0.6, `${id} is one step`);
    }
  }
});

test('MANIFEST-mythic.md lists every staged sample file', () => {
  assert.ok(existsSync(MANIFEST), `manifest missing at ${MANIFEST}`);
  const text = readFileSync(MANIFEST, 'utf8');
  assert.ok(text.includes('CC BY 4.0'), 'manifest names the licence');
  assert.ok(text.includes('vinish.dev'), 'manifest names the source');
  for (const raw of ALL_PROFILES) {
    const file = raw.sample.split('/').pop();
    assert.ok(text.includes(file), `manifest never lists ${file}`);
  }
});

// --- distance model (shared math, mythic ranges) ----------------------------

test('a dragon roar carries across the pod, footsteps only nearby', () => {
  const byId = Object.fromEntries(ALL_PROFILES.map((p) => [p.id, p]));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['middleearth-dragon-roar'].volume), 108);
  assert.equal(earshotFor(byId['hell-forge'].volume), 96);
  assert.equal(earshotFor(byId['middleearth-step-1'].volume), 42);
  assert.equal(earshotFor(byId['sunbase-hum'].volume), 36);
  // Audible mid-realm, silent past earshot.
  assert.ok(gainForDistance(60, REFERENCE_DISTANCE, 108) > 0, 'roar heard at 60 m');
  assert.equal(gainForDistance(120, REFERENCE_DISTANCE, 108), 0, 'roar silent past 108 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 42) > 0, 'footstep heard at 20 m');
  assert.equal(gainForDistance(50, REFERENCE_DISTANCE, 42), 0, 'footstep silent past 42 m');
  // Full volume inside the reference distance, inverse falloff beyond.
  assert.equal(gainForDistance(5, REFERENCE_DISTANCE, 108), 1, 'full volume inside 8 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 108) > gainForDistance(60, REFERENCE_DISTANCE, 108), 'near is louder than far');
});

// --- engine loop API (node guard rails; real looping is probe-proven) --------

for (const w of WORLDS) {
  test(`${w.name} startLoop / stopLoop guard rails in node (no AudioContext)`, () => {
    const engine = createSoundEngine({ profiles: [...SEED_PROFILES, ...w.profiles] });
    assert.equal(typeof engine.startLoop, 'function', 'startLoop exists on the engine');
    assert.equal(typeof engine.stopLoop, 'function', 'stopLoop exists on the engine');
    assert.equal(engine.startLoop(`${w.name}-nope`), null, 'unknown id never loops');
    assert.equal(engine.startLoop('canis-lupus'), null, 'a synthesized profile never loops');
    assert.equal(engine.startLoop(w.ambientId), null, 'locked (no gesture / no AudioContext) returns null in node');
    assert.equal(engine.stopLoop(w.ambientId), false, 'nothing running, nothing to stop');
  });
}
