// Character-select = Skyscraper logic everywhere (Merlin, Dec 22
// 2026): every world character-select screen is the shared
// CharacterPicker roster (components/characters/CharacterPicker.jsx,
// travelling pick chain lib/characters/embodiment.js), the picked
// character embodies in the scene via the travelling adapter, and
// the world's native hero/figure stands only with no pick. The
// old per-world casts (Hollow Earth 6 hero orbs, Middle-earth
// fellowship buttons, Hawkins Eleven/Eddie/Hopper buttons) are
// deleted, never kept beside the picker.
//
// Exceptions audited and deliberately NOT converted:
//   * Kombat fighter select — a match mechanic (opponent, loadout,
//     versus), not a world embodiment pick.
//   * Raptor Rush "Choose your raptor" — race mechanic; only
//     raptor runners may enter, a roster human would break it.
//   * components/glb/CharacterSelect.jsx — profile/Oasis avatar
//     archetype + tint customisation; already carries a roster
//     shelf writing the 'oasis' surface override.
//   * EarthExtensionPicker — Earth's 29 extension characters are
//     not in the shared roster; deleting it would delete them.
//     It already sits beside CharacterPicker, mutually exclusive.
//   * Profile MyCharacters — writes profile_character_id, the
//     source of the travelling chain itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const hollow = read('../app/hollow-earth/page.jsx');
const middle = read('../app/middle-earth/page.jsx');
const hawkinsPage = read('../app/hawkins/page.jsx');
const hawkinsEngine = read('../app/hawkins/engine.js');

test('hollow-earth menu: shared picker, hero-orb cast deleted, native fallback', () => {
  assert.match(hollow, /import CharacterPicker from '@\/components\/characters\/CharacterPicker';/);
  assert.match(hollow, /<CharacterPicker surface="hollow-earth" embedded/);
  assert.equal(hollow.includes('HERO_ORDER'), false);
  assert.equal(hollow.includes('heroOrbFn'), false);
  assert.equal(hollow.includes('Choose your hunter'), false);
  assert.equal(hollow.includes('pickHero'), false);
  // Native Monster Hunter is the fallback figure/stats only.
  assert.match(hollow, /const heroKey = DEFAULT_HERO;/);
  assert.match(hollow, /createTravellingEmbodiment\(\{\s*parent: scene, surface: 'hollow-earth'/);
  assert.match(hollow, /heroFig\.visible = !traveller\.update\(/);
});

test('hollow-earth menu: title/stats in flow, wrapping — no overlap rows', () => {
  // Nothing on the menu is absolutely positioned over the title
  // or stats; title, stats, blurb and trait all wrap in flow and
  // the embedded picker expands in flow (pushes, never paints).
  assert.match(hollow, /overflowWrap: 'anywhere'/);
  assert.equal(hollow.includes("whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{hero.blurb}"), false);
});

test('middle-earth map: shared picker, fellowship cast deleted, native fallback', () => {
  assert.match(middle, /import CharacterPicker from '@\/components\/characters\/CharacterPicker';/);
  assert.match(middle, /<CharacterPicker surface="middle-earth" embedded/);
  assert.equal(middle.includes('PLAYABLE_ORDER'), false);
  assert.equal(middle.includes('Choose your hero'), false);
  assert.equal(middle.includes('DATA.setHero'), false);
  assert.equal(middle.includes('heroBtn'), false);
  // Native Ranger is the fallback figure/stats only.
  assert.match(middle, /const hero = PLAYABLE\[DEFAULT_HERO\] \|\| PLAYABLE\.ranger;/);
  assert.match(middle, /createTravellingEmbodiment\(\{/);
  assert.match(middle, /surface: 'middle-earth',/);
  assert.match(middle, /if \(showing\) playerFig\.group\.visible = false;/);
});

test('hawkins menu: shared picker, Hawkins cast buttons deleted', () => {
  assert.match(hawkinsPage, /import CharacterPicker from '@\/components\/characters\/CharacterPicker';/);
  assert.match(hawkinsPage, /<CharacterPicker surface="hawkins" embedded/);
  assert.equal(hawkinsPage.includes('HAWKINS_PLAYER_CHARACTERS'), false);
  assert.equal(hawkinsPage.includes('charbtn'), false);
  assert.equal(hawkinsPage.includes('CHARACTER_BLURBS'), false);
  assert.match(hawkinsPage, /setTravellingCharacter/);
});

test('hawkins engine: roster GLB embodies over native Eleven at ~13 units', () => {
  assert.match(hawkinsEngine, /import \{ createTravellingEmbodiment \} from '\.\.\/\.\.\/lib\/characters\/travelling-embodiment\.js';/);
  assert.match(hawkinsEngine, /createTravellingEmbodiment\(\{\s*parent: E\.scene, surface: 'hawkins',\s*procSize: \{ x: 4, y: 12\.2, z: 4 \},/);
  // Native Eleven remains the fallback body.
  assert.match(hawkinsEngine, /playerCharacter: 'eleven'/);
  assert.match(hawkinsEngine, /E\.setPlayerCharacter\(E\.playerCharacter\);/);
  // Gait/pose + 1st/3rd visibility driven every frame in movePlayer.
  assert.match(hawkinsEngine, /E\.updateTraveller\(dt, !!\(mx \|\| mz\), !!\(E\.bike && E\.bike\.mounted\)\);/);
  assert.match(hawkinsEngine, /pose: riding \? 'seated' : moving \? 'run' : 'idle'/);
  assert.match(hawkinsEngine, /hidden: E\.perspective !== 'third'/);
  assert.match(hawkinsEngine, /E\.playerAvatar\.visible = E\.perspective === 'third' && !showing;/);
  // Live pick + clean dispose.
  assert.match(hawkinsEngine, /engine\.setTravellingCharacter = function/);
  assert.match(hawkinsEngine, /if \(E\.traveller\) \{ E\.traveller\.dispose\(\); E\.traveller = null; \}/);
  // The old cast is no longer prefetched/offered by the engine.
  assert.equal(hawkinsEngine.includes('HAWKINS_PLAYER_CHARACTERS'), false);
});
