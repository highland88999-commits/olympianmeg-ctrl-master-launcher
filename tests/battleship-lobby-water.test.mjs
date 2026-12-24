// tests/battleship-lobby-water.test.mjs
// Merlin, Dec 24 2026: "Make this more water themed please" (screenshot
// of the dark marble / gold / crimson Battleship lobby). Pins: every
// lobby wrap is a catalog ocean graphic on disk; backdrop, card,
// buttons, code input and the letters themselves wear water wraps;
// the old marble/gold/crimson/fuchsia surfaces are gone; game logic
// handlers are untouched.
// Run: node --test tests/battleship-lobby-water.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { BATTLESHIP_LOBBY_WRAPS } from '../lib/battleship/lobby-wraps.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const lobby = read('../components/battleship/Lobby.tsx');
const host = read('../components/battleship/OasisLinkedHost.jsx');
const wraps = read('../lib/battleship/lobby-wraps.js');

test('every lobby wrap is a catalog ocean graphic on disk', () => {
  const entries = Object.entries(BATTLESHIP_LOBBY_WRAPS);
  assert.ok(entries.length >= 8, `register too small: ${entries.length}`);
  for (const [name, file] of entries) {
    assert.ok(file.startsWith('/textures/'), `${name} not a catalog wrap: ${file}`);
    assert.match(file, /ocean|sea|wave|foam|spray|depths|harbour/, `${name} not water: ${file}`);
    assert.ok(
      existsSync(new URL(`../public${file}`, import.meta.url)),
      `${name} wrap missing on disk: ${file}`,
    );
  }
});

test('letters are filled with the graphic itself', () => {
  assert.match(wraps, /WebkitBackgroundClip: 'text'/);
  assert.match(lobby, /lobbyWrapText\(W\.foam/);
  assert.match(host, /lobbyWrapText\(W\.foam/);
});

test('lobby backdrop, card, buttons and input wear water wraps', () => {
  // Backdrop: rogue wave + gale sea, drifting.
  assert.match(lobby, /url\(\$\{W\.rogueWave\}\)/);
  assert.match(lobby, /url\(\$\{W\.galeSea\}\)/);
  assert.match(lobby, /battleship-water-drift/);
  assert.match(lobby, /prefers-reduced-motion/);
  // Card: underwater depths + foam texture.
  assert.match(lobby, /lobbyWrapBg\(W\.depths/);
  // Each mode button its own sea.
  for (const sea of ['calmSea', 'galeSea', 'buildingSea', 'peakSea']) {
    assert.match(lobby, new RegExp(`wrap=\\{W\\.${sea}\\}`), `${sea} button wrap`);
  }
  // Code input + foam placeholder letters.
  assert.match(lobby, /battleship-code-input::placeholder/);
  // Share-code host + enter buttons wrapped too.
  assert.match(host, /lobbyWrapBg\(W\.ocean/);
  assert.match(host, /lobbyWrapBg\(W\.rogueWave/);
});

test('old marble / gold / crimson / fuchsia lobby surfaces are gone', () => {
  for (const [name, src] of [['lobby', lobby], ['host', host]]) {
    assert.ok(!/fuchsia/.test(src), `${name} still fuchsia`);
    assert.ok(!/ARES\.panelTile/.test(src), `${name} still ARES marble panel`);
    assert.ok(!/bg-zinc-950/.test(src), `${name} still flat zinc card`);
    assert.ok(!/tone="crimson"|tone="gold"/.test(src), `${name} still gold/crimson tones`);
    assert.ok(!/battleship-bg\.webp/.test(src), `${name} still old backdrop art`);
  }
});

test('game logic handlers untouched', () => {
  for (const fn of ['handleStartPvE', 'handleCreatePvP', 'handleJoinPvP', 'handleInviteFriends']) {
    assert.match(lobby, new RegExp(`onClick=\\{${fn}\\}`), `${fn} still wired`);
  }
  assert.match(lobby, /olympus_battleship_rooms/);
  assert.match(host, /onClick=\{handleHost\}/);
  assert.match(host, /onClick=\{enterBattle\}/);
  assert.match(host, /ShareRoomCode/);
});
