// tests/colosseum-3d-world.test.mjs
// Merlin, Dec 23 2026: "Turn this into a 3d world. Replace the
// characters that spawn with characters from our character list.
// Wrap the world and make it epic" (the Colosseum).
// Pins: every spawn is a character-list fighter (available model,
// no duplicates in the pit, player/champion excluded), the
// champion keeps the chosen rival, every wrap file exists and
// mirrors in every edge, zero bare flat-colour materials in the
// pit scene, fullscreen on entering the pit.
// Run: node --test tests/colosseum-3d-world.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { COLOSSEUM_WRAPS } from '../lib/colosseum/wraps.js';
import { spawnableCharacters, SpawnDeck } from '../lib/colosseum/spawn-roster.js';
import { ColosseumGame } from '../lib/colosseum/game.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const pit = read('../components/colosseum/Pit.jsx');
const page = read('../app/colosseum/page.jsx');
const wraps = read('../lib/colosseum/wraps.js');

test('spawn pool is the character list, models available', () => {
  const pool = spawnableCharacters();
  assert.ok(pool.length >= 20, `pool too small: ${pool.length}`);
  for (const e of pool) {
    assert.ok(e.available && e.glbUrl, `${e.id} spawns without a model`);
    assert.ok(e.name, `${e.id} has no name`);
  }
});

test('deck never repeats a fighter standing in the pit', () => {
  const deck = new SpawnDeck(42);
  const active = [];
  for (let i = 0; i < 12; i += 1) {
    const next = deck.next(active, ['q033-hulk']);
    assert.ok(next, 'deck ran dry');
    assert.ok(!active.includes(next.id), `duplicate in pit: ${next.id}`);
    assert.notEqual(next.id, 'q033-hulk', 'excluded champion drawn');
    active.push(next.id);
  }
});

test('every arena spawn is a character-list fighter', () => {
  const game = new ColosseumGame('arena', { seed: 7, championId: 'q033-hulk' });
  const poolIds = new Set(spawnableCharacters().map((e) => e.id));
  for (let i = 0; i < 10; i += 1) game.spawnEnemy();
  const ids = game.enemies.map((e) => e.characterId);
  for (const e of game.enemies) {
    assert.ok(poolIds.has(e.characterId), `spawn not from character list: ${e.characterId}`);
    assert.ok(e.characterName, 'spawn has no character name');
  }
  assert.equal(new Set(ids).size, ids.length, 'duplicate fighters in the pit');
  const snap = game.snapshot();
  assert.ok(snap.enemies.every((e) => e.characterId && e.characterName),
    'snapshot must carry character identity to the scene');
});

test('champion spawns as the chosen rival', () => {
  const game = new ColosseumGame('boss', { seed: 7, championId: 'q033-hulk' });
  const champ = game.enemies.find((e) => e.type === 'champion');
  assert.equal(champ.characterId, 'q033-hulk');
  assert.equal(champ.characterName, 'Hulk');
});

test('every Colosseum wrap file exists in public/', () => {
  const entries = Object.entries(COLOSSEUM_WRAPS);
  assert.ok(entries.length >= 20, `register too small: ${entries.length}`);
  for (const [name, file] of entries) {
    assert.ok(file.startsWith('/textures/'), `${name} not a catalog wrap: ${file}`);
    assert.ok(
      existsSync(new URL(`../public${file}`, import.meta.url)),
      `${name} wrap missing on disk: ${file}`,
    );
  }
});

test('wraps mirror in every edge', () => {
  assert.match(wraps, /tex\.wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(wraps, /tex\.wrapT = THREE\.MirroredRepeatWrapping/);
  assert.ok(!/THREE\.RepeatWrapping/.test(wraps.replace(/MirroredRepeatWrapping/g, '')),
    'non-mirrored repeat wrap present');
});

test('zero bare flat-colour materials in the pit scene', () => {
  // The only JSX material allowed is the invisible hit-target;
  // every visible surface takes a wrapped material from the register.
  const jsxMats = pit.match(/<mesh(?:Standard|Basic|Phong|Lambert)Material[^>]*>/g) || [];
  for (const m of jsxMats) {
    assert.match(m, /opacity=\{0\}/, `bare JSX material: ${m}`);
  }
  for (const key of ['sky', 'sand', 'marble', 'crowd', 'banner', 'fire', 'gold']) {
    assert.ok(pit.includes(`mats.${key}`), `pit never wears the ${key} wrap`);
  }
  for (const tier of ['sandstone', 'ashlar', 'carved']) assert.ok(pit.includes(`mat: '${tier}'`), `tier never wears ${tier}`);
  assert.match(pit, /CharacterGlb/, 'roster models must stand in the pit');
  assert.match(pit, /e\.characterId/, 'scene must use each spawn character');
});

test('fullscreen on entering the pit, player is travelling character', () => {
  assert.match(page, /requestFullscreen/);
  assert.match(page, /resolveSurfaceCharacterId\('colosseum'\)/);
  assert.match(page, /playerCharacterId=/);
});
