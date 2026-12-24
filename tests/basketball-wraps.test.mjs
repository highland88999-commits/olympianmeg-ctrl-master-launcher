// Basketball wraps + character + gameplay pins (Merlin, Dec 23 2026):
// "Wrap this world and perfect gameplay" + "Basketball 3d world
// characters from character list wraps epic".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('every basketball wrap file exists in public/', async () => {
  const { BASKETBALL_WRAPS } = await import('../lib/basketball/wraps.js').catch(() => ({ BASKETBALL_WRAPS: null }));
  // wraps.js imports three; in node it may still load. Fall back to
  // parsing the register if the import is unavailable.
  let files;
  if (BASKETBALL_WRAPS) {
    files = Object.values(BASKETBALL_WRAPS);
  } else {
    files = [...read('lib/basketball/wraps.js').matchAll(/'(\/textures\/[^']+)'/g)].map((m) => m[1]);
  }
  assert.ok(files.length >= 18, `wrap register has ${files.length} entries`);
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', f)), `missing wrap file ${f}`);
  }
});

test('wraps are mirrored in every edge', () => {
  const src = read('lib/basketball/wraps.js');
  assert.match(src, /wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(src, /wrapT = THREE\.MirroredRepeatWrapping/);
});

test('court scene has no bare flat-colour standard materials', () => {
  for (const rel of ['components/basketball/Court.jsx', 'components/basketball/GameCanvas.jsx']) {
    const src = read(rel);
    const materials = [...src.matchAll(/<mesh(Standard|Basic)Material\b([^>]*?)\/>/gs)];
    assert.ok(materials.length > 10, `${rel} materials found`);
    for (const m of materials) {
      const attrs = m[2];
      const wrapped = /wrapProps|map=|emissiveMap=|\{\.\.\.skin\}|\{\.\.\.wrapProps/.test(attrs);
      assert.ok(wrapped, `${rel} bare material: ${m[0].slice(0, 120)}`);
    }
  }
});

test('shooter is the travelling character-list character with native fallback', () => {
  const canvas = read('components/basketball/GameCanvas.jsx');
  assert.match(canvas, /createTravellingEmbodiment/);
  assert.match(canvas, /surface: 'basketball'/);
  assert.match(canvas, /group\.current\.visible = !showing/);
  const page = read('app/basketball/page.jsx');
  assert.match(page, /CharacterPicker/);
  assert.match(page, /surface="basketball"/);
  assert.match(page, /variant="orb"/);
  assert.match(page, /olympus:character-pick/);
});

test('gameplay: shot quality, ideal power, fullscreen, auto-pause, keyboard', () => {
  const game = read('lib/basketball/game.js');
  assert.match(game, /idealPower01/);
  assert.match(game, /shotQuality/);
  const page = read('app/basketball/page.jsx');
  assert.match(page, /requestFullscreen/);
  assert.match(page, /visibilitychange/);
  assert.match(page, /ArrowLeft/);
  assert.match(page, /idealPower01/);
});
