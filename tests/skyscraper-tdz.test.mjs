// Landing TDZ regression (Merlin Dec 20 2026 night, live crash
// "Cannot access 'e4' before initialization" on olympusverse.com/).
//
// app/skyscraper/page.jsx read walkerPick in the combat-visual
// effect's dependency array (evaluated during render) while its
// useState declaration sat BELOW that effect — a temporal dead
// zone throw on every render, crashing the Omega Tower landing.
// jumpRef was likewise closed over by onJump before declaration.
// All three declarations now sit above the combat block; this
// test pins that order so the crash cannot silently return.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');

test('walkerPick/joyRef/jumpRef declared before combat reads them', () => {
  const decl = (name) => src.indexOf(`const ${name}`) >= 0
    ? src.indexOf(`const ${name}`)
    : src.indexOf(`const [${name},`);
  const combat = src.indexOf('const combat = useCombatMode(');
  const depArray = src.indexOf('[combat.combatOn, combat.entry, walkerPick]');
  assert.ok(combat > 0 && depArray > combat, 'combat block + dep array present');
  for (const name of ['walkerPick', 'joyRef', 'jumpRef']) {
    assert.ok(decl(name) > 0, `${name} declared`);
    assert.ok(decl(name) < combat, `${name} declared before useCombatMode`);
  }
});
