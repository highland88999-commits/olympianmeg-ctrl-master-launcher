// tests/sitewide-sounds-hollow-earth.test.mjs — HOLLOW EARTH SOUND ROUND (Dec 4, 2026):
// real recordings through the shared sound engine, per-monster synth roars
// from behavior.js ROAR_TONES, distance-based rendering, every event wired.
// Pure logic only — the browser engine (AudioContext) is not exercised here;
// the headless probe proves the wiring (sounds load + play, falloff
// loud-near / quiet-far / silent).
// Run: node --test tests/sitewide-sounds-hollow-earth.test.mjs   (from the repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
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
import { ROAR_TONES, GHORRUM_LAUGH_TONE } from '../app/hollow-earth/behavior.js';
import {
  HOLLOW_EARTH_SOUND_PROFILES,
  HOLLOW_EARTH_SOUND_CREDIT,
  HOLLOW_EARTH_AMBIENT_ID,
  HOLLOW_EARTH_SPEEDER_LOOP_ID,
  HOLLOW_EARTH_FOOTSTEP_IDS,
  HOLLOW_EARTH_STEP_STRIDE,
  synthRoarProfile,
  roarProfileId,
  stepProfileId,
} from '../lib/hollow-earth/sounds.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const SOUNDS_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sounds', 'hollow-earth');
const MANIFEST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'sounds-src', 'MANIFEST-hollow-earth.md');

// --- profiles ---------------------------------------------------------------

test('every Hollow Earth recording profile normalizes cleanly with a sample', () => {
  assert.equal(HOLLOW_EARTH_SOUND_PROFILES.length, 12, '12 profiles: 2 roars, portal, summon, loop, 4 steps, chime, pickup, ambient');
  for (const raw of HOLLOW_EARTH_SOUND_PROFILES) {
    const { profile, errors } = normalizeProfile(raw);
    assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
    assert.ok(profile, `${raw.id} normalizes`);
    assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
    assert.ok(profile.sample && profile.sample.startsWith('/sounds/hollow-earth/'), `${raw.id} sample under /sounds/hollow-earth/`);
    assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
    assert.ok(profile.duration > 0, `${raw.id} has a duration`);
  }
});

test('profile ids are unique', () => {
  const ids = HOLLOW_EARTH_SOUND_PROFILES.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate profile ids');
});

test('profile durations match the sourced files (MANIFEST-hollow-earth.md)', () => {
  const byId = Object.fromEntries(HOLLOW_EARTH_SOUND_PROFILES.map((p) => [p.id, p]));
  assert.equal(byId['hollow-earth-roar-generic'].duration, 3.57);
  assert.equal(byId['hollow-earth-roar-dragon'].duration, 5.22);
  assert.equal(byId['hollow-earth-portal-whoosh'].duration, 1.47);
  assert.equal(byId['hollow-earth-speeder-summon'].duration, 3.57);
  assert.equal(byId['hollow-earth-speeder-loop'].duration, 3);
  assert.equal(byId['hollow-earth-step-1'].duration, 0.41);
  assert.equal(byId['hollow-earth-step-2'].duration, 0.4);
  assert.equal(byId['hollow-earth-step-3'].duration, 0.37);
  assert.equal(byId['hollow-earth-step-4'].duration, 0.38);
  assert.equal(byId['hollow-earth-sanctuary-chime'].duration, 0.88);
  assert.equal(byId['hollow-earth-orb-pickup'].duration, 1.65);
  assert.equal(byId['hollow-earth-ambient-cave'].duration, 16);
});

test('every sample file exists on disk and is non-trivial', () => {
  for (const raw of HOLLOW_EARTH_SOUND_PROFILES) {
    const file = raw.sample.split('/').pop();
    const full = join(SOUNDS_DIR, file);
    assert.ok(existsSync(full), `missing sample file: ${file}`);
    assert.ok(statSync(full).size > 1000, `${file} is suspiciously small`);
  }
});

test('MANIFEST-hollow-earth.md lists every sample file', () => {
  assert.ok(existsSync(MANIFEST), `manifest missing at ${MANIFEST}`);
  const text = readFileSync(MANIFEST, 'utf8');
  assert.ok(text.includes('CC BY 4.0'), 'manifest names the licence');
  assert.ok(text.includes('vinish.dev'), 'manifest names the source');
  for (const raw of HOLLOW_EARTH_SOUND_PROFILES) {
    const file = raw.sample.split('/').pop();
    assert.ok(text.includes(file), `manifest never lists ${file}`);
  }
});

test('registry resolves every Hollow Earth profile id', () => {
  const registry = createRegistry([...SEED_PROFILES, ...HOLLOW_EARTH_SOUND_PROFILES]);
  for (const raw of HOLLOW_EARTH_SOUND_PROFILES) {
    const found = registry.resolve(raw.id);
    assert.ok(found, `${raw.id} resolves`);
    assert.equal(found.sample, raw.sample);
  }
  assert.equal(registry.resolve('hollow-earth-nope'), null, 'unknown Hollow Earth sound never invents audio');
});

test('credit line names the source and the licence', () => {
  assert.ok(HOLLOW_EARTH_SOUND_CREDIT.includes('vinish.dev'), 'credit names vinish.dev');
  assert.ok(HOLLOW_EARTH_SOUND_CREDIT.includes('CC BY 4.0'), 'credit names CC BY 4.0');
});

// --- synth roars (from behavior.js ROAR_TONES) ------------------------------

test('every ROAR_TONES entry builds a valid synthesized roar profile', () => {
  const keys = Object.keys(ROAR_TONES);
  assert.ok(keys.length > 40, `ROAR_TONES has ${keys.length} entries — the roar set is real`);
  const seen = new Set();
  for (const key of keys) {
    const tone = ROAR_TONES[key];
    const raw = synthRoarProfile(`hollow-earth-roar-${key}`, key, tone);
    const { profile, errors } = normalizeProfile(raw);
    assert.deepEqual(errors, [], `${key}: ${errors.join('; ')}`);
    assert.ok(profile, `${key} normalizes`);
    assert.equal(profile.source, 'synthesized', `${key} is synthesized`);
    assert.equal(profile.sample, null, `${key} carries no sample`);
    assert.equal(profile.duration, tone.seconds, `${key} duration matches its tone`);
    assert.equal(profile.math.frequency, tone.baseHz, `${key} frequency matches its tone`);
    assert.equal(profile.math.waveform, tone.waveform, `${key} waveform matches its tone`);
    assert.ok(profile.volume > 0 && profile.volume <= 1, `${key} volume in range`);
    assert.ok(!seen.has(raw.id), `duplicate roar id ${raw.id}`);
    seen.add(raw.id);
  }
});

test("Ghorrum's laugh builds a valid synthesized profile", () => {
  const raw = synthRoarProfile('hollow-earth-ghorrum-laugh', 'ghorrum-laugh', GHORRUM_LAUGH_TONE);
  const { profile, errors } = normalizeProfile(raw);
  assert.deepEqual(errors, []);
  assert.equal(profile.source, 'synthesized');
  assert.equal(profile.duration, GHORRUM_LAUGH_TONE.seconds);
  assert.equal(profile.math.frequency, GHORRUM_LAUGH_TONE.baseHz);
});

test('all synth roar profiles resolve in the registry alongside the recordings', () => {
  const roarProfiles = [
    ...Object.entries(ROAR_TONES).map(([key, tone]) => synthRoarProfile(`hollow-earth-roar-${key}`, key, tone)),
    synthRoarProfile('hollow-earth-ghorrum-laugh', 'ghorrum-laugh', GHORRUM_LAUGH_TONE),
  ];
  const registry = createRegistry([...SEED_PROFILES, ...HOLLOW_EARTH_SOUND_PROFILES, ...roarProfiles]);
  for (const raw of roarProfiles) {
    assert.ok(registry.resolve(raw.id), `${raw.id} resolves`);
  }
  // No id collision between synth roars and recordings.
  const allIds = [...HOLLOW_EARTH_SOUND_PROFILES, ...roarProfiles].map((p) => p.id);
  assert.equal(new Set(allIds).size, allIds.length, 'recording + synth roar ids are all unique');
});

// --- helpers ------------------------------------------------------------------

test('roarProfileId maps dragons, known monsters, and the generic fallback', () => {
  const keys = Object.keys(ROAR_TONES);
  assert.equal(roarProfileId('sky-dragon', keys), 'hollow-earth-roar-dragon');
  assert.equal(roarProfileId('cinder-dragon', keys), 'hollow-earth-roar-dragon');
  assert.equal(roarProfileId('muse-dragon', keys), 'hollow-earth-roar-dragon');
  assert.equal(roarProfileId('korus', keys), 'hollow-earth-roar-korus');
  assert.equal(roarProfileId('slot-02', keys), 'hollow-earth-roar-slot-02');
  assert.equal(roarProfileId('bogus-monster', keys), 'hollow-earth-roar-generic');
  assert.equal(roarProfileId(null, keys), 'hollow-earth-roar-generic');
  assert.equal(roarProfileId(undefined, keys), 'hollow-earth-roar-generic');
  assert.equal(roarProfileId('korus', []), 'hollow-earth-roar-generic', 'no known keys, no synth roar');
});

test('stepProfileId rotates 1..4 forever and wraps negatives', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7].map((n) => stepProfileId(n)),
    ['hollow-earth-step-1', 'hollow-earth-step-2', 'hollow-earth-step-3', 'hollow-earth-step-4',
      'hollow-earth-step-1', 'hollow-earth-step-2', 'hollow-earth-step-3', 'hollow-earth-step-4']
  );
  assert.equal(stepProfileId(-1), 'hollow-earth-step-4');
  assert.equal(HOLLOW_EARTH_FOOTSTEP_IDS.length, 4);
});

test('step stride is a sane walking stride', () => {
  assert.ok(HOLLOW_EARTH_STEP_STRIDE > 1 && HOLLOW_EARTH_STEP_STRIDE < 4, 'stride in metres');
});

test('ambient + speeder loop ids point at real loopable recordings', () => {
  const byId = Object.fromEntries(HOLLOW_EARTH_SOUND_PROFILES.map((p) => [p.id, p]));
  assert.equal(byId[HOLLOW_EARTH_AMBIENT_ID].source, 'recording');
  assert.equal(byId[HOLLOW_EARTH_SPEEDER_LOOP_ID].source, 'recording');
  assert.ok(byId[HOLLOW_EARTH_AMBIENT_ID].duration >= 10, 'ambient bed is long enough to loop');
});

// --- distance model (shared math, Hollow Earth ranges) ------------------------

test('roars carry across the wilds, footsteps only nearby', () => {
  const byId = Object.fromEntries(HOLLOW_EARTH_SOUND_PROFILES.map((p) => [p.id, p]));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['hollow-earth-roar-generic'].volume), 108);
  assert.equal(earshotFor(byId['hollow-earth-roar-dragon'].volume), 108);
  assert.equal(earshotFor(byId['hollow-earth-step-1'].volume), 42);
  assert.equal(earshotFor(byId['hollow-earth-ambient-cave'].volume), 30);
  assert.equal(earshotFor(byId['hollow-earth-portal-whoosh'].volume), 72);
  // Audible mid-field, silent past earshot.
  assert.ok(gainForDistance(60, REFERENCE_DISTANCE, 108) > 0, 'roar heard at 60 m');
  assert.equal(gainForDistance(120, REFERENCE_DISTANCE, 108), 0, 'roar silent past 108 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 42) > 0, 'footstep heard at 20 m');
  assert.equal(gainForDistance(50, REFERENCE_DISTANCE, 42), 0, 'footstep silent past 42 m');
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
  const engine = createSoundEngine({ profiles: [...SEED_PROFILES, ...HOLLOW_EARTH_SOUND_PROFILES] });
  assert.equal(typeof engine.startLoop, 'function', 'startLoop exists on the engine');
  assert.equal(typeof engine.stopLoop, 'function', 'stopLoop exists on the engine');
  assert.equal(engine.startLoop('hollow-earth-nope'), null, 'unknown id never loops');
  assert.equal(engine.startLoop('canis-lupus'), null, 'a synthesized profile never loops');
  assert.equal(engine.startLoop(HOLLOW_EARTH_AMBIENT_ID), null, 'locked (no gesture / no AudioContext) returns null in node');
  assert.equal(engine.startLoop(HOLLOW_EARTH_SPEEDER_LOOP_ID), null, 'speeder loop also locked in node');
  assert.equal(engine.stopLoop(HOLLOW_EARTH_AMBIENT_ID), false, 'nothing running, nothing to stop');
});
