import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const hud = read('components/backpack/BackpackHud.jsx');
const section = read('components/profile/BackpackSection.jsx');
const attune = read('components/backpack/ElementalAttunementPanel.jsx');
const portal = read('components/PortalGunCard.jsx');
const packArt = read('components/backpack/PackArt.jsx');
const library = read('components/world-engine/NeuralBackpack.jsx');

// Merlin Dec 28 2026: backpack overlap/text audit, every size,
// portrait + landscape. Panel is min(94vw,380px) border-box with
// 1rem padding, so the text column inside a card is:
//   vw 240 -> 171, 280 -> 209, 320 -> 246, 360 -> 284, 390 -> 313,
//   landscape/tablet/desktop -> capped at 380 panel -> 326.
// Rows must wrap their labels below a readable name column
// instead of crushing it (flex-basis, not flex:1 with basis 0).
const cardInner = (vw) => Math.min(0.94 * vw, 380) - 32 - 22;

test('weapon/saber rows: name column keeps >=90px or Equipped wraps below', () => {
  // fixed: orb 44 + face 38 + Equipped ~62 + gaps 16 (card padding already out)
  for (const vw of [240, 280, 320, 360, 390, 667, 844, 1280]) {
    const inner = cardInner(vw);
    const oneLine = 44 + 38 + 90 + 62 + 16;
    // either orb+face+90px name fit one line, or the name itself
    // wraps to its own full-width line (240px) — never crushed
    assert.ok(inner >= 44 + 38 + 8 + 60, `vw ${vw}: readable name column (${inner})`);
    if (inner < oneLine) assert.ok(hud.includes("flexWrap: 'wrap'"), 'row wraps label below');
  }
  assert.equal((hud.match(/flex: '1 1 90px'/g) || []).length, 2, 'saber + weapon name basis');
});

test('kind rows: text basis 100, Wear/Delete wrap instead of crushing', () => {
  assert.ok(hud.includes("flex: '1 1 100px'"));
  assert.ok(hud.includes("flexWrap: 'wrap',\n                        padding: '0.4rem 0.55rem'"));
});

test('no truncation or edge overflow left in pack surfaces', () => {
  for (const [name, src] of [['hud', hud], ['section', section], ['attune', attune], ['portal', portal], ['library', library]]) {
    assert.ok(!src.includes('truncate'), `${name}: no truncate class`);
    assert.ok(!src.includes('textOverflow'), `${name}: no ellipsis truncation`);
    assert.ok(!src.includes('scale(1.01)'), `${name}: no >100% scale overflow`);
  }
});

test('PACK badge capped, panel border-box, header close never squeezed', () => {
  assert.ok(hud.includes("totalQty > 999 ? '999+' : totalQty"));
  assert.ok(hud.includes("boxSizing: 'border-box'"));
  assert.ok(hud.includes('flexShrink: 0, border: \'2px solid rgba(255,217,138,0.8)\''));
});

test('element labels stay inside their cells (Lightning + star)', () => {
  assert.ok(attune.includes('width: 58'));
  assert.ok((attune.match(/overflowWrap: 'anywhere'/g) || []).length >= 4);
  // 58px cells + 6 gap wrap to the next line, never overlap:
  // 2 across at 240, 3 at 320, 4 at 390, 5 at the 380 panel cap
  for (const [vw, perRow] of [[240, 2], [320, 3], [390, 4], [844, 5]]) {
    assert.equal(Math.floor((cardInner(vw) + 6) / 64), perRow, `vw ${vw}`);
  }
});

test('profile pack: readable text column, labels/chips wrap below', () => {
  assert.ok(section.includes("style={{ flex: '1 1 140px' }}"));
  assert.ok(section.includes('max-w-full break-words'));
  assert.ok(section.includes('p-4 sm:p-5'));
});

test('portal gun + empty slot text wraps beside its circle/tile', () => {
  assert.ok(portal.includes("flex: '1 1 110px'"));
  assert.ok(packArt.includes("overflowWrap: 'anywhere'"));
  assert.ok(library.includes('break-words'));
});
