// tests/enyo-sounds.test.mjs — ENYO SOUND ROUND (Dec 3, 2026):
// real recordings through the shared sound engine, distance-based
// rendering, every event wired. Pure logic only — the browser engine
// (AudioContext) is not exercised here; the headless probe proves the
// wiring (sounds load + play, falloff loud-near / quiet-far / silent).
// Run: node tests/enyo-sounds.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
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
  ENYO_SOUND_PROFILES,
  ENYO_SOUND_CREDIT,
  ENYO_AMBIENT_ID,
  ENYO_FOOTSTEP_IDS,
  ENYO_STEP_STRIDE,
  shotProfileId,
  reloadProfileId,
  stepProfileId,
} from '../lib/enyo/sounds.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const SOUNDS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sounds', 'enyo');

// --- profiles ---------------------------------------------------------------

test('every Enyo profile normalizes cleanly as a recording with a sample', () => {
  assert.equal(ENYO_SOUND_PROFILES.length, 17, '17 profiles: 3 shots, 3 reloads, switch, empty, hit, kill, 4 steps, land, wind, ui-tap');
  for (const raw of ENYO_SOUND_PROFILES) {
    const { profile, errors } = normalizeProfile(raw);
    assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
    assert.ok(profile, `${raw.id} normalizes`);
    assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
    assert.ok(profile.sample && profile.sample.startsWith('/sounds/enyo/'), `${raw.id} sample under /sounds/enyo/`);
    assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
    assert.ok(profile.duration > 0, `${raw.id} has a duration`);
  }
});

test('profile durations match the sourced files (MANIFEST.md)', () => {
  const byId = Object.fromEntries(ENYO_SOUND_PROFILES.map((p) => [p.id, p]));
  assert.equal(byId['enyo-rifle-shot'].duration, 2.47);
  assert.equal(byId['enyo-smg-shot'].duration, 0.18);
  assert.equal(byId['enyo-marksman-shot'].duration, 3.68);
  assert.equal(byId['enyo-reload-rifle'].duration, 2.2);
  assert.equal(byId['enyo-reload-smg'].duration, 1.47);
  assert.equal(byId['enyo-reload-marksman'].duration, 1.23);
  assert.equal(byId['enyo-hitmarker'].duration, 0.04);
  assert.equal(byId['enyo-kill-confirm'].duration, 1.1);
  assert.equal(byId['enyo-wind'].duration, 12);
});

test('every sample file exists on disk and is non-trivial', () => {
  for (const raw of ENYO_SOUND_PROFILES) {
    const file = raw.sample.split('/').pop();
    const full = join(SOUNDS_DIR, file);
    assert.ok(existsSync(full), `missing sample file: ${file}`);
    assert.ok(statSync(full).size > 1000, `${file} is suspiciously small`);
  }
});

test('registry resolves every Enyo profile id', () => {
  const registry = createRegistry([...SEED_PROFILES, ...ENYO_SOUND_PROFILES]);
  for (const raw of ENYO_SOUND_PROFILES) {
    const found = registry.resolve(raw.id);
    assert.ok(found, `${raw.id} resolves`);
    assert.equal(found.sample, raw.sample);
  }
  assert.equal(registry.resolve('enyo-nope'), null, 'unknown Enyo sound never invents audio');
});

test('credit line names the source and the licence', () => {
  assert.ok(ENYO_SOUND_CREDIT.includes('vinish.dev'), 'credit names vinish.dev');
  assert.ok(ENYO_SOUND_CREDIT.includes('CC BY 4.0'), 'credit names CC BY 4.0');
});

// --- helpers ------------------------------------------------------------------

test('shotProfileId / reloadProfileId map all three weapons, default rifle', () => {
  assert.equal(shotProfileId('rifle'), 'enyo-rifle-shot');
  assert.equal(shotProfileId('smg'), 'enyo-smg-shot');
  assert.equal(shotProfileId('marksman'), 'enyo-marksman-shot');
  assert.equal(shotProfileId('bogus'), 'enyo-rifle-shot');
  assert.equal(reloadProfileId('rifle'), 'enyo-reload-rifle');
  assert.equal(reloadProfileId('smg'), 'enyo-reload-smg');
  assert.equal(reloadProfileId('marksman'), 'enyo-reload-marksman');
  assert.equal(reloadProfileId('bogus'), 'enyo-reload-rifle');
});

test('stepProfileId rotates 1..4 forever and wraps negatives', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7].map((n) => stepProfileId(n)),
    ['enyo-step-1', 'enyo-step-2', 'enyo-step-3', 'enyo-step-4',
      'enyo-step-1', 'enyo-step-2', 'enyo-step-3', 'enyo-step-4']
  );
  assert.equal(stepProfileId(-1), 'enyo-step-4');
  assert.equal(ENYO_FOOTSTEP_IDS.length, 4);
});

test('step stride is a sane walking stride', () => {
  assert.ok(ENYO_STEP_STRIDE > 1 && ENYO_STEP_STRIDE < 4, 'stride in metres');
});

// --- distance model (shared math, Enyo ranges) --------------------------------

test('gunfire carries across the arena, footsteps only nearby', () => {
  const byId = Object.fromEntries(ENYO_SOUND_PROFILES.map((p) => [p.id, p]));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['enyo-rifle-shot'].volume), 108);
  assert.equal(earshotFor(byId['enyo-marksman-shot'].volume), 120);
  assert.equal(earshotFor(byId['enyo-smg-shot'].volume), 90);
  assert.equal(earshotFor(byId['enyo-step-1'].volume), 42);
  assert.equal(earshotFor(byId['enyo-reload-rifle'].volume), 60);
  // Audible mid-arena, silent past earshot.
  assert.ok(gainForDistance(60, REFERENCE_DISTANCE, 108) > 0, 'rifle heard at 60 m');
  assert.equal(gainForDistance(120, REFERENCE_DISTANCE, 108), 0, 'rifle silent past 108 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 42) > 0, 'footstep heard at 20 m');
  assert.equal(gainForDistance(50, REFERENCE_DISTANCE, 42), 0, 'footstep silent past 42 m');
  assert.ok(gainForDistance(100, REFERENCE_DISTANCE, 120) > 0, 'marksman heard at 100 m');
  // Full volume inside the reference distance, inverse falloff beyond.
  assert.equal(gainForDistance(5, REFERENCE_DISTANCE, 108), 1, 'full volume inside 8 m');
  assert.ok(approx(gainForDistance(16, REFERENCE_DISTANCE, 108), 0.5), 'half volume at 16 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 108) > gainForDistance(60, REFERENCE_DISTANCE, 108), 'near is louder than far');
});

test('pan follows the source direction from the listener yaw', () => {
  const ahead = { x: 0, z: -10, yaw: 0 }; // facing north (-Z)
  const sourceAhead = { x: 0, z: -20 };
  const sourceRight = { x: 10, z: -10 };
  const sourceLeft = { x: -10, z: -10 };
  assert.ok(approx(panForListener(ahead, sourceAhead).pan, 0), 'ahead pans centre');
  assert.ok(panForListener(ahead, sourceRight).pan > 0.5, 'right pans right');
  assert.ok(panForListener(ahead, sourceLeft).pan < -0.5, 'left pans left');
  assert.equal(panForListener(ahead, sourceRight).distance, 10);
});

// --- engine loop API (node guard rails; real looping is probe-proven) --------

test('startLoop / stopLoop guard rails in node (no AudioContext)', () => {
  const engine = createSoundEngine({ profiles: [...SEED_PROFILES, ...ENYO_SOUND_PROFILES] });
  assert.equal(typeof engine.startLoop, 'function', 'startLoop exists on the engine');
  assert.equal(typeof engine.stopLoop, 'function', 'stopLoop exists on the engine');
  assert.equal(engine.startLoop('enyo-nope'), null, 'unknown id never loops');
  assert.equal(engine.startLoop('canis-lupus'), null, 'a synthesized profile never loops');
  assert.equal(engine.startLoop(ENYO_AMBIENT_ID), null, 'locked (no gesture / no AudioContext) returns null in node');
  assert.equal(engine.stopLoop(ENYO_AMBIENT_ID), false, 'nothing running, nothing to stop');
});
