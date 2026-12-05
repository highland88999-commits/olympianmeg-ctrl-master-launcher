// tests/sitewide-sounds-earth-2.test.mjs — EARTH 2 SOUND ROUND
// (site-wide sounds, Dec 4, 2026): real recordings through the shared
// sound engine, distance-based rendering, every event wired. Pure logic
// only — the browser engine (AudioContext) is not exercised here; the
// headless probe proves the wiring (sounds load + play, falloff
// loud-near / quiet-far / silent).
// Run: node --test tests/sitewide-sounds-earth-2.test.mjs   (from the repo root)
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
import {
  EARTH2_SOUND_PROFILES,
  EARTH2_SOUND_CREDIT,
  EARTH2_AMBIENT_ID,
  EARTH2_FOOTSTEP_IDS,
  EARTH2_STEP_STRIDE,
  stepProfileId,
} from '../lib/earth2/sounds.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const HERE = dirname(fileURLToPath(import.meta.url));
const SOUNDS_DIR = join(HERE, '..', 'public', 'sounds', 'earth-2');
const MANIFEST = join(HERE, '..', '..', 'sounds-src', 'MANIFEST-earth-2.md');
const PAGE = join(HERE, '..', 'app', 'earth-2', 'page.jsx');
const WORLD = join(HERE, '..', 'components', 'earth2', 'Earth2World.jsx');

// --- profiles ---------------------------------------------------------------

test('every Earth 2 profile id is unique', () => {
  const ids = EARTH2_SOUND_PROFILES.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate ids: ${ids.join(', ')}`);
  assert.equal(ids.length, 11, '11 profiles: roar, 4 steps, shard, 2 grapple, ocean, parcel, ui-tap');
});

test('every Earth 2 profile normalizes cleanly as a recording with a sample', () => {
  for (const raw of EARTH2_SOUND_PROFILES) {
    const { profile, errors } = normalizeProfile(raw);
    assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
    assert.ok(profile, `${raw.id} normalizes`);
    assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
    assert.ok(profile.sample && profile.sample.startsWith('/sounds/earth-2/'), `${raw.id} sample under /sounds/earth-2/`);
    assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
    assert.ok(profile.duration > 0, `${raw.id} has a duration`);
    assert.equal(profile.seed, false, `${raw.id} is not a seed profile`);
    assert.equal(profile.pattern.type, 'single', `${raw.id} plays once per event`);
  }
});

test('profile durations match the sourced files (MANIFEST-earth-2.md)', () => {
  const byId = Object.fromEntries(EARTH2_SOUND_PROFILES.map((p) => [p.id, p]));
  assert.equal(byId['earth2-dino-roar'].duration, 4.5);
  assert.equal(byId['earth2-step-1'].duration, 0.3);
  assert.equal(byId['earth2-step-2'].duration, 0.3);
  assert.equal(byId['earth2-step-3'].duration, 0.29);
  assert.equal(byId['earth2-step-4'].duration, 0.27);
  assert.equal(byId['earth2-shard'].duration, 1.08);
  assert.equal(byId['earth2-grapple-throw'].duration, 0.41);
  assert.equal(byId['earth2-grapple-attach'].duration, 1.6);
  assert.equal(byId['earth2-ocean'].duration, 18);
  assert.equal(byId['earth2-parcel'].duration, 0.66);
  assert.equal(byId['earth2-ui-tap'].duration, 0.08);
});

test('every sample file exists on disk and is non-trivial', () => {
  for (const raw of EARTH2_SOUND_PROFILES) {
    const file = raw.sample.split('/').pop();
    const full = join(SOUNDS_DIR, file);
    assert.ok(existsSync(full), `missing sample file: ${file}`);
    assert.ok(statSync(full).size > 1000, `${file} is suspiciously small`);
  }
});

test('registry resolves every Earth 2 profile id', () => {
  const registry = createRegistry([...SEED_PROFILES, ...EARTH2_SOUND_PROFILES]);
  for (const raw of EARTH2_SOUND_PROFILES) {
    const found = registry.resolve(raw.id);
    assert.ok(found, `${raw.id} resolves`);
    assert.equal(found.sample, raw.sample);
  }
  assert.equal(registry.resolve('earth2-nope'), null, 'unknown Earth 2 sound never invents audio');
  assert.ok(registry.resolve(EARTH2_AMBIENT_ID), 'ambient bed id resolves');
});

test('credit line names the source and the licence', () => {
  assert.ok(EARTH2_SOUND_CREDIT.includes('vinish.dev'), 'credit names vinish.dev');
  assert.ok(EARTH2_SOUND_CREDIT.includes('CC BY 4.0'), 'credit names CC BY 4.0');
});

test('MANIFEST-earth-2.md lists every sample file', () => {
  assert.ok(existsSync(MANIFEST), `manifest missing at ${MANIFEST}`);
  const text = readFileSync(MANIFEST, 'utf8');
  for (const raw of EARTH2_SOUND_PROFILES) {
    const file = raw.sample.split('/').pop();
    assert.ok(text.includes(file), `manifest does not list ${file}`);
  }
  assert.ok(text.includes('CC BY 4.0'), 'manifest names the licence');
});

// --- helpers ------------------------------------------------------------------

test('stepProfileId rotates 1..4 forever and wraps negatives', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5, 6, 7].map((n) => stepProfileId(n)),
    ['earth2-step-1', 'earth2-step-2', 'earth2-step-3', 'earth2-step-4',
      'earth2-step-1', 'earth2-step-2', 'earth2-step-3', 'earth2-step-4']
  );
  assert.equal(stepProfileId(-1), 'earth2-step-4');
  assert.equal(EARTH2_FOOTSTEP_IDS.length, 4);
});

test('step stride is a sane walking stride', () => {
  assert.ok(EARTH2_STEP_STRIDE > 1 && EARTH2_STEP_STRIDE < 4, 'stride in metres');
});

// --- distance model (shared math, Earth 2 ranges) ------------------------------

test('a dino roar carries across the plain, footsteps only nearby', () => {
  const byId = Object.fromEntries(EARTH2_SOUND_PROFILES.map((p) => [p.id, p]));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['earth2-dino-roar'].volume), 108);
  assert.equal(earshotFor(byId['earth2-step-1'].volume), 42);
  assert.equal(earshotFor(byId['earth2-shard'].volume), 72);
  assert.equal(earshotFor(byId['earth2-grapple-attach'].volume), 84);
  assert.equal(earshotFor(byId['earth2-ocean'].volume), 30);
  // Audible mid-range, silent past earshot.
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
  assert.equal(panForListener(ahead, sourceAhead).pan, 0, 'ahead is centred');
  assert.ok(panForListener(ahead, sourceRight).pan > 0, 'right pans right');
  assert.ok(panForListener(ahead, sourceLeft).pan < 0, 'left pans left');
});

// --- wiring (static: the page listens, the world dispatches) --------------------

test('the page creates the engine, listens for all five world events, and exposes the debug handle', () => {
  const text = readFileSync(PAGE, 'utf8');
  assert.ok(text.includes('createSoundEngine({ profiles: [...SEED_PROFILES, ...EARTH2_SOUND_PROFILES] })'), 'engine created with Earth 2 profiles');
  assert.ok(text.includes('window.__earth2Sound = { engine: sound, log: soundLogRef.current }'), 'debug handle exposed');
  for (const ev of ['olympus:earth2:roar', 'olympus:earth2:step', 'olympus:earth2:shard', 'olympus:earth2:grapple-throw', 'olympus:earth2:grapple-attach']) {
    assert.ok(text.includes(`window.addEventListener('${ev}'`), `page listens for ${ev}`);
  }
  assert.ok(text.includes("sound.startLoop(EARTH2_AMBIENT_ID)"), 'ocean bed starts on entry');
  assert.ok(text.includes('sound.setMuted(!isFxEnabled())'), 'engine starts muted per the launcher FX setting');
  assert.ok(text.includes("sfxUi('earth2-parcel')"), 'parcel buy plays the parcel chime');
  assert.ok(text.includes("sfxUi('earth2-shard')"), 'sac collect plays the pickup chime');
  assert.ok(text.includes('{EARTH2_SOUND_CREDIT}'), 'credit rendered in the menu');
});

test('the world dispatches all five events at their event points', () => {
  const text = readFileSync(WORLD, 'utf8');
  for (const ev of ['olympus:earth2:roar', 'olympus:earth2:step', 'olympus:earth2:shard', 'olympus:earth2:grapple-throw', 'olympus:earth2:grapple-attach']) {
    assert.ok(text.includes(`new CustomEvent('${ev}'`), `world dispatches ${ev}`);
  }
  assert.equal((text.match(/new CustomEvent\('olympus:earth2:roar'/g) || []).length, 2, 'roar fires at both chase starts (stalk + egg-theft provocation)');
  assert.ok(text.includes('stepAcc >= EARTH2_STEP_STRIDE'), 'footsteps fire once per stride');
});
