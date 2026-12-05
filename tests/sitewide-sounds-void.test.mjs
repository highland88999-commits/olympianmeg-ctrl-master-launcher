// tests/sitewide-sounds-void.test.mjs — SITE-WIDE SOUNDS, VOID BATCH
// (Dec 4, 2026): Erebus, Star Wars, Shadow Realm — real recordings
// through the shared sound engine, every event wired. Pure logic only
// — the browser engine (AudioContext) is not exercised here; the
// headless probe proves the wiring (sounds load + play, falloff
// loud-near / quiet-far / silent).
// Run: node tests/sitewide-sounds-void.test.mjs   (from the repo root)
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
import {
  EREBUS_SOUND_PROFILES,
  EREBUS_SOUND_CREDIT,
  EREBUS_AMBIENT_ID,
} from '../lib/erebus/sounds.js';
import {
  STARWARS_SOUND_PROFILES,
  STARWARS_SOUND_CREDIT,
  STARWARS_AMBIENT_ID,
} from '../lib/starwars/sounds.js';
import {
  SHADOWREALM_SOUND_PROFILES,
  SHADOWREALM_SOUND_CREDIT,
  SHADOWREALM_AMBIENT_ID,
} from '../lib/shadowrealm/sounds.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const TESTS_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_DIR = join(TESTS_DIR, '..');
const MANIFEST = readFileSync(join(REPO_DIR, '..', 'sounds-src', 'MANIFEST-void.md'), 'utf8');

const WORLDS = [
  {
    name: 'Erebus', slug: 'erebus', profiles: EREBUS_SOUND_PROFILES,
    credit: EREBUS_SOUND_CREDIT, ambientId: EREBUS_AMBIENT_ID,
    count: 6, blurb: '6 profiles: void, portal, bar-pickup, boost, bump, ui-tap',
  },
  {
    name: 'Star Wars', slug: 'star-wars', profiles: STARWARS_SOUND_PROFILES,
    credit: STARWARS_SOUND_CREDIT, ambientId: STARWARS_AMBIENT_ID,
    count: 6, blurb: '6 profiles: ambient, jump, mount, checkpoint, mission-complete, ui-tap',
  },
  {
    name: 'Shadow Realm', slug: 'shadow-realm', profiles: SHADOWREALM_SOUND_PROFILES,
    credit: SHADOWREALM_SOUND_CREDIT, ambientId: SHADOWREALM_AMBIENT_ID,
    count: 6, blurb: '6 profiles: ambient, boost, lap, derez, finish, ui-tap',
  },
];

// --- profiles ---------------------------------------------------------------

for (const w of WORLDS) {
  test(`every ${w.name} profile normalizes cleanly as a recording with a sample`, () => {
    assert.equal(w.profiles.length, w.count, w.blurb);
    const ids = new Set();
    for (const raw of w.profiles) {
      assert.ok(!ids.has(raw.id), `${raw.id} is duplicated`);
      ids.add(raw.id);
      const { profile, errors } = normalizeProfile(raw);
      assert.deepEqual(errors, [], `${raw.id}: ${errors.join('; ')}`);
      assert.ok(profile, `${raw.id} normalizes`);
      assert.equal(profile.source, 'recording', `${raw.id} is a recording`);
      assert.ok(profile.sample && profile.sample.startsWith(`/sounds/${w.slug}/`), `${raw.id} sample under /sounds/${w.slug}/`);
      assert.ok(profile.volume > 0 && profile.volume <= 1, `${raw.id} volume in range`);
      assert.ok(profile.duration > 0, `${raw.id} has a duration`);
      assert.equal(profile.pattern.type, 'single', `${raw.id} is a single`);
      assert.equal(profile.seed, false, `${raw.id} is a real recording, not seed data`);
    }
  });

  test(`every ${w.name} sample file exists on disk and is non-trivial`, () => {
    const dir = join(REPO_DIR, 'public', 'sounds', w.slug);
    for (const raw of w.profiles) {
      const file = raw.sample.split('/').pop();
      const full = join(dir, file);
      assert.ok(existsSync(full), `missing sample file: ${file}`);
      assert.ok(statSync(full).size > 1000, `${file} is suspiciously small`);
    }
  });

  test(`${w.name} registry resolves every profile id`, () => {
    const registry = createRegistry([...SEED_PROFILES, ...w.profiles]);
    for (const raw of w.profiles) {
      const found = registry.resolve(raw.id);
      assert.ok(found, `${raw.id} resolves`);
      assert.equal(found.sample, raw.sample);
    }
    assert.equal(registry.resolve(`${w.slug}-nope`), null, `unknown ${w.name} sound never invents audio`);
  });

  test(`${w.name} credit line names the source and the licence`, () => {
    assert.ok(w.credit.includes('vinish.dev'), 'credit names vinish.dev');
    assert.ok(w.credit.includes('CC BY 4.0'), 'credit names CC BY 4.0');
  });

  test(`${w.name} ambient id is one of its profiles`, () => {
    assert.ok(w.profiles.some((p) => p.id === w.ambientId), `${w.ambientId} is a profile`);
  });
}

test('profile ids are unique across all three worlds', () => {
  const all = [
    ...EREBUS_SOUND_PROFILES,
    ...STARWARS_SOUND_PROFILES,
    ...SHADOWREALM_SOUND_PROFILES,
  ];
  assert.equal(all.length, 18, '18 profiles total');
  assert.equal(new Set(all.map((p) => p.id)).size, 18, 'no id shared between worlds');
});

test('profile durations match the sourced files (MANIFEST-void.md)', () => {
  const byId = Object.fromEntries([
    ...EREBUS_SOUND_PROFILES,
    ...STARWARS_SOUND_PROFILES,
    ...SHADOWREALM_SOUND_PROFILES,
  ].map((p) => [p.id, p]));
  assert.equal(byId['erebus-void'].duration, 16);
  assert.equal(byId['erebus-portal'].duration, 3.78);
  assert.equal(byId['erebus-bar-pickup'].duration, 1.08);
  assert.equal(byId['erebus-boost'].duration, 2.24);
  assert.equal(byId['erebus-bump'].duration, 0.82);
  assert.equal(byId['erebus-ui-tap'].duration, 0.08);
  assert.equal(byId['starwars-ambient'].duration, 12);
  assert.equal(byId['starwars-jump'].duration, 3.78);
  assert.equal(byId['starwars-mount'].duration, 3.57);
  assert.equal(byId['starwars-checkpoint'].duration, 1.1);
  assert.equal(byId['starwars-mission-complete'].duration, 1.13);
  assert.equal(byId['starwars-ui-tap'].duration, 0.08);
  assert.equal(byId['shadow-ambient'].duration, 8);
  assert.equal(byId['shadow-boost'].duration, 2.24);
  assert.equal(byId['shadow-lap'].duration, 1.1);
  assert.equal(byId['shadow-derez'].duration, 2.11);
  assert.equal(byId['shadow-finish'].duration, 1.13);
  assert.equal(byId['shadow-ui-tap'].duration, 0.08);
});

test('MANIFEST-void.md lists every staged sample file', () => {
  for (const w of WORLDS) {
    for (const raw of w.profiles) {
      const file = raw.sample.split('/').pop();
      assert.ok(MANIFEST.includes(file), `MANIFEST lists ${file}`);
      assert.ok(MANIFEST.includes(raw.id), `MANIFEST lists profile ${raw.id}`);
    }
  }
  assert.ok(MANIFEST.includes('CC BY 4.0'), 'MANIFEST records the licence');
  assert.ok(MANIFEST.includes('cockpit_ambience_loop'), 'MANIFEST records the phantom cockpit file and its replacement');
});

// --- distance model (shared math, void ranges) ------------------------------

test('portal jump carries across the void, UI tap only nearby', () => {
  const byId = Object.fromEntries([
    ...EREBUS_SOUND_PROFILES,
    ...STARWARS_SOUND_PROFILES,
    ...SHADOWREALM_SOUND_PROFILES,
  ].map((p) => [p.id, p]));
  // Earshot = 120 x volume (min 8 m).
  assert.equal(earshotFor(byId['erebus-portal'].volume), 96);
  assert.equal(earshotFor(byId['starwars-jump'].volume), 96);
  assert.equal(earshotFor(byId['shadow-derez'].volume), 96);
  assert.equal(earshotFor(byId['erebus-ui-tap'].volume), 60);
  assert.equal(earshotFor(byId['shadow-ambient'].volume), 36);
  // Audible mid-void, silent past earshot.
  assert.ok(gainForDistance(60, REFERENCE_DISTANCE, 96) > 0, 'portal heard at 60 m');
  assert.equal(gainForDistance(120, REFERENCE_DISTANCE, 96), 0, 'portal silent past 96 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 60) > 0, 'ui-tap heard at 20 m');
  assert.equal(gainForDistance(70, REFERENCE_DISTANCE, 60), 0, 'ui-tap silent past 60 m');
  // Full volume inside the reference distance, inverse falloff beyond.
  assert.equal(gainForDistance(5, REFERENCE_DISTANCE, 96), 1, 'full volume inside 8 m');
  assert.ok(approx(gainForDistance(16, REFERENCE_DISTANCE, 96), 0.5), 'half volume at 16 m');
  assert.ok(gainForDistance(20, REFERENCE_DISTANCE, 96) > gainForDistance(60, REFERENCE_DISTANCE, 96), 'near is louder than far');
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

for (const w of WORLDS) {
  test(`${w.name} startLoop / stopLoop guard rails in node (no AudioContext)`, () => {
    const engine = createSoundEngine({ profiles: [...SEED_PROFILES, ...w.profiles] });
    assert.equal(typeof engine.startLoop, 'function', 'startLoop exists on the engine');
    assert.equal(typeof engine.stopLoop, 'function', 'stopLoop exists on the engine');
    assert.equal(engine.startLoop(`${w.slug}-nope`), null, 'unknown id never loops');
    assert.equal(engine.startLoop('canis-lupus'), null, 'a synthesized profile never loops');
    assert.equal(engine.startLoop(w.ambientId), null, 'locked (no gesture / no AudioContext) returns null in node');
    assert.equal(engine.stopLoop(w.ambientId), false, 'nothing running, nothing to stop');
  });
}
