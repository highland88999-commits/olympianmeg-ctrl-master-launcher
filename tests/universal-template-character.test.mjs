// Universal template sweep, slice A (Merlin Dec 21 2026): the
// Skyscraper is the perfect template for every character 3D realm —
// the CHARACTER orb lives in the shared ControlsCore (same roster
// everywhere, surface = the world), old page-level pickers/JUMP
// orbs are deleted, and exempt hosts (hub / Mars 2 / board / AR /
// vehicle-only / Enyo ADS / god orbit) opt out with
// hideCharacterPicker. Source guards pin the React half (node
// cannot import JSX); geometry is computed from the pinned
// positions + the pure layout constants.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOYSTICK_HOME, JOYSTICK_SIZE, ORB_SIZE } from '../lib/world/controls-core.js';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const core = read('../components/world/ControlsCore.jsx');
const tower = read('../app/skyscraper/page.jsx');

// ── core: CHARACTER orb present, template position, same roster ────

test('ControlsCore mounts the shared CharacterPicker, orb variant, surface = world', () => {
  assert.match(core, /import CharacterPicker from '@\/components\/characters\/CharacterPicker';/);
  assert.match(core, /<CharacterPicker[\s\S]*?surface=\{config\.world\}/);
  assert.match(core, /<CharacterPicker[\s\S]*?variant="orb"/);
  assert.match(core, /<CharacterPicker[\s\S]*?accent=\{config\.accent\}/);
  // Exactly one picker mount in the core — never a second roster.
  assert.equal((core.match(/<CharacterPicker/g) || []).length, 1);
});

test('CHARACTER orb sits in the left column at the Skyscraper spot (left 14, top 254)', () => {
  assert.match(core, /style=\{\{ left: 14, top: 254 \+ topOffsetPx, zIndex: 9, pointerEvents: 'auto' \}\}/);
});

test('hideCharacterPicker opts exempt hosts out; default is shown', () => {
  assert.match(core, /hideCharacterPicker = false/);
  assert.match(core, /\{!hideCharacterPicker && \(\s*<CharacterPicker/);
});

test('picks report via onCharacterPick prop AND olympus:character-pick {world, characterId}', () => {
  assert.match(core, /onCharacterPick = undefined/);
  assert.match(core, /onPick=\{handleCharacterPick\}/);
  assert.match(core, /new CustomEvent\('olympus:character-pick', \{\s*detail: \{ world: config\.world, characterId \}/);
  assert.match(core, /if \(typeof onCharacterPick === 'function'\) onCharacterPick\(characterId\);/);
});

// ── geometry: no overlaps at 390x844 and 390x660 ───────────────────
// CHARACTER rect is conservative: 56 orb + 4 gap + ~13 label = 73
// tall; 160 wide covers a long roster name under the orb (the orb
// itself is 56). Stats rect is conservative too (HP pill + ORBS
// orb, 48 tall, 200 wide).
const rects = (W, H) => ({
  character: { x: 14, y: 254, w: 160, h: 73 },
  joystick: { x: JOYSTICK_HOME.left, y: H - JOYSTICK_HOME.bottom - JOYSTICK_SIZE, w: JOYSTICK_SIZE, h: JOYSTICK_SIZE },
  info: { x: W - 14 - ORB_SIZE, y: 14, w: ORB_SIZE, h: ORB_SIZE },
  realm: { x: W - 14 - ORB_SIZE, y: 80, w: ORB_SIZE, h: ORB_SIZE },
  stats: { x: 14, y: 14, w: 200, h: 48 },
});
const overlaps = (a, b) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const [W, H] of [[390, 844], [390, 660]]) {
  test(`CHARACTER orb overlaps nothing at ${W}x${H} (joystick/INFO/REALM/stats)`, () => {
    const r = rects(W, H);
    for (const name of ['joystick', 'info', 'realm', 'stats']) {
      assert.equal(overlaps(r.character, r[name]), false,
        `character ${JSON.stringify(r.character)} vs ${name} ${JSON.stringify(r[name])}`);
    }
  });
}

// ── skyscraper: duplicates deleted, core wired, HUD kept ───────────

test('skyscraper has no page-level picker (import or mount)', () => {
  assert.equal(tower.includes('CharacterPicker'), false);
  assert.equal(tower.includes('surface="skyscraper"'), false);
});

test('skyscraper has no page-level JUMP orb; the core owns the one JUMP', () => {
  assert.equal(tower.includes('<OrbLabel>JUMP</OrbLabel>'), false);
  assert.match(core, /slots\.includes\('jump'\)/);
  // Wired into ControlsCore via jumpRef, still hidden while driving
  // (the page orb it replaces was), combat cluster JUMP suppressed.
  assert.match(tower, /onJump=\{animState !== 'DRIVING' \? \(\) => \{ jumpRef\.current = true; \} : undefined\}/);
  assert.equal((tower.match(/onJump=\{/g) || []).length, 1);
  assert.ok(tower.includes('showJump={false}'), 'combat JUMP stays suppressed');
});

test('skyscraper wires onCharacterPick=setWalkerPick into ControlsCore', () => {
  assert.match(tower, /<ControlsCore[\s\S]*?world="skyscraper"[\s\S]*?onCharacterPick=\{setWalkerPick\}/);
  assert.ok(tower.includes('walkerCharacterId={walkerPick}'), 'engine still embodies the pick');
});

test('skyscraper keeps MESSAGE, DIRECTORY and backpack', () => {
  assert.ok(tower.includes('<OrbLabel>MESSAGE</OrbLabel>'));
  assert.ok(tower.includes('<TowerDirectory'));
  assert.ok(tower.includes('<BackpackHud realm="skyscraper"'));
});
