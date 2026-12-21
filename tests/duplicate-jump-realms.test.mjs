// Duplicate JUMP sweep (Merlin Dec 21 2026): Excalibur and
// Hamunaptra mount ControlsCore onJump AND AttackOrbCombat's
// combat JUMP — two JUMP orbs. ControlsCore owns the single
// JUMP; the combat mount suppresses its own via showJump={false}
// (same law as the Omega Tower fix in be0d610c).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

for (const realm of ['excalibur', 'hamunaptra']) {
  test(`${realm}: one JUMP orb — ControlsCore owns it, combat suppresses its own`, () => {
    const page = read(`app/${realm}/page.jsx`);
    assert.match(page, /<ControlsCore[\s\S]*?onJump=/, 'ControlsCore JUMP present');
    const mounts = page.match(/<AttackOrbCombat[^>]*\/>/g) || [];
    assert.equal(mounts.length, 1, 'one combat mount');
    assert.ok(mounts[0].includes('showJump={false}'), 'combat JUMP suppressed');
  });
}

test('AttackOrbCombat still defaults showJump true for realms without ControlsCore JUMP', () => {
  const combat = read('components/combat/AttackOrbCombat.jsx');
  assert.match(combat, /showJump = true/);
});
