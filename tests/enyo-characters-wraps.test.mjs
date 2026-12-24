// tests/enyo-characters-wraps.test.mjs
// Merlin, Dec 23 2026: "Replace the characters in enyo with our
// characters. Wrap the world and maps" + "Enyo AI target each
// other too". Pins: the five AI slots are roster characters with
// their own names, free-for-all gives every fighter its own team
// key so botThink targets other bots (not just the player), team
// battle keeps allies friendly, every wrap file exists in public/,
// wraps mirror in every edge, and no bare flat mesh material is
// left in the arena builders.
// Run: node --test tests/enyo-characters-wraps.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { ENYO_WRAPS } from '../lib/enyo/wraps.js';
import { ENYO_FIGHTER_IDS, enyoFighter, enyoTeamKey } from '../lib/enyo/characters.js';
import { isCharacterId } from '../lib/characters/roster.js';
import { createBot, botThink, mulberry32 } from '../lib/enyo-bots.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const page = read('../app/enyo/page.jsx');
const cgi = read('../lib/enyo/cgi.js');
const wraps = read('../lib/enyo/wraps.js');

test('the five AI slots are roster characters with real names', () => {
  assert.equal(ENYO_FIGHTER_IDS.length, 5);
  assert.equal(new Set(ENYO_FIGHTER_IDS).size, 5, 'fighters must be distinct');
  for (let id = 0; id < 5; id++) {
    const f = enyoFighter(id);
    assert.ok(isCharacterId(f.characterId), `${f.characterId} not on the roster`);
    assert.ok(f.name.length > 2 && f.name !== f.characterId, 'name is the character name');
  }
});

test('page embodies the roster characters, soldier is fallback only', () => {
  assert.match(page, /createEmbodimentScene\(\{ maxLiveGlb: 5 \}\)/);
  assert.match(page, /embodimentScene\.attach\(/);
  assert.match(page, /enyo-native-fallback/);
  assert.match(page, /native\.visible = !handle\.isReady\(\)/);
  assert.match(page, /b\.name = fighter\.name/);
});

test('free-for-all: AI targets each other, not just the player', () => {
  // Every FFA fighter carries a private team key.
  const keys = [0, 1, 2, 3, 4].map((id) => enyoTeamKey('ffa', id, 'red'));
  assert.equal(new Set(keys).size, 5);
  // Bot 0 with another bot closer than the player engages the bot.
  const bot = createBot(0, enyoTeamKey('ffa', 0, 'red'), { x: 0, z: 0 });
  const combatants = [
    { id: 'player', team: 'you', pos: { x: 0, z: 30 }, dead: false },
    { id: 1, team: enyoTeamKey('ffa', 1, 'blue'), pos: { x: 0, z: 12 }, dead: false },
  ];
  const rng = mulberry32(7);
  let fire = null;
  for (let i = 0; i < 400 && !fire; i++) {
    const intents = botThink(bot, combatants, 0.05, rng, { obstacles: [] });
    fire = intents.find((it) => it.type === 'fire' || it.type === 'melee') || null;
  }
  assert.ok(fire, 'bot never fired');
  assert.equal(fire.targetId, 1, 'nearest FFA target is the other AI');
});

test('team battle: allies stay friendly, enemies are targeted', () => {
  assert.equal(enyoTeamKey('tdm', 0, 'blue'), 'blue');
  assert.equal(enyoTeamKey('tdm', 4, 'red'), 'red');
  const bot = createBot(0, 'blue', { x: 0, z: 0 });
  const combatants = [
    { id: 1, team: 'blue', pos: { x: 0, z: 6 }, dead: false },
    { id: 2, team: 'red', pos: { x: 0, z: 14 }, dead: false },
  ];
  const rng = mulberry32(11);
  let fire = null;
  for (let i = 0; i < 400 && !fire; i++) {
    const intents = botThink(bot, combatants, 0.05, rng, { obstacles: [] });
    fire = intents.find((it) => it.type === 'fire' || it.type === 'melee') || null;
  }
  assert.ok(fire, 'bot never fired');
  assert.equal(fire.targetId, 2, 'ally ignored, enemy engaged');
});

test('every Enyo wrap file exists in public/', () => {
  const entries = Object.entries(ENYO_WRAPS);
  assert.ok(entries.length >= 20, `register too small: ${entries.length}`);
  for (const [name, file] of entries) {
    assert.ok(file.startsWith('/textures/'), `${name} not a catalog wrap: ${file}`);
    assert.ok(
      existsSync(new URL(`../public${file}`, import.meta.url)),
      `${name} wrap missing on disk: ${file}`,
    );
  }
});

test('wraps mirror in every edge; no plain repeat left', () => {
  assert.match(wraps, /tex\.wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(wraps, /tex\.wrapT = THREE\.MirroredRepeatWrapping/);
  for (const [name, src] of [['page', page], ['cgi', cgi]]) {
    assert.ok(
      !/THREE\.RepeatWrapping/.test(src.replace(/MirroredRepeatWrapping/g, '')),
      `${name} still has a non-mirrored repeat wrap`,
    );
  }
});

test('no bare flat mesh materials in the arena builders', () => {
  // Every MeshStandardMaterial must carry a map (catalog wrap or the
  // procedural skin/omega art). Sprite/line/basic FX excluded.
  for (const [name, src] of [['page', page], ['cgi', cgi]]) {
    const blocks = src.match(/new THREE\.MeshStandardMaterial\(\{[^}]*\}\)/g) || [];
    for (const block of blocks) {
      assert.match(block, /map:/, `${name} bare material: ${block.slice(0, 90)}`);
    }
  }
  // And the wrap-material helper is what the builders use.
  assert.match(cgi, /enyoWrapMaterial\(ENYO_WRAPS\.bronze/);
  assert.match(cgi, /loadEnyoWrap\(wrapFile/);
  assert.match(page, /enyoWrapMaterial\(ENYO_WRAPS\.trim/);
});
