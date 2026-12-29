// tests/ice-hunt-no-dom-in-canvas.test.mjs — Dec 28 2026 crash:
// /ice-dragon died on load with "R3F: Span is not part of the
// THREE namespace" because NativeHunter (rendered inside the R3F
// Canvas via IceHuntWorld) contained a hidden DOM <span> data pin.
// IceHuntWorld is shared by /ice-dragon and /ice-monster, so both
// realms crashed. Law: no DOM elements anywhere in IceHuntWorld;
// the backpack wrap faces the pack panel as a texture instead.
// Run: node tests/ice-hunt-no-dom-in-canvas.test.mjs (repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
// Strip comments so prose mentioning a tag never trips the pin.
const code = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

const HTML_TAG = /<\s*(span|div|p|button|a|img|input|label|h[1-6]|ul|li|section|article|header|footer|main|nav|form|select|option|textarea|table|strong|em|small|br|hr|video|audio|svg)\b/;

test('IceHuntWorld (inside Canvas) contains no DOM elements', () => {
  const src = code(read('components/ice-hunt/IceHuntWorld.jsx'));
  assert.equal(HTML_TAG.test(src), false,
    'DOM element inside R3F tree crashes the realm (Span namespace)');
  assert.equal(src.includes('data-wrap'), false);
});

test('backpack panel actually wears the wrap texture', () => {
  const src = read('components/ice-hunt/IceHuntWorld.jsx');
  assert.match(src, /const packWrap = useMemo\(\(\) => \(wrapUrl \? wrapTex\(wrapUrl, 1\) : null\), \[wrapUrl\]\)/);
  assert.match(src, /map=\{packWrap\} emissiveMap=\{packWrap\}/);
  assert.match(src, /<NativeHunter groupRef=\{nativeRef\} limbRefs=\{limbRefs\} wrapUrl=\{WRAPS\[kind\]\.hero\} \/>/);
});

test('both ice realms mount IceHuntWorld inside Canvas, DOM pins outside', () => {
  for (const page of ['app/ice-dragon/page.jsx', 'app/ice-monster/page.jsx']) {
    const src = read(page);
    const canvasOpen = src.indexOf('<Canvas');
    const canvasClose = src.indexOf('</Canvas>');
    const world = src.indexOf('<IceHuntWorld');
    assert.ok(canvasOpen >= 0 && world > canvasOpen && world < canvasClose,
      `${page}: IceHuntWorld inside Canvas`);
    const pin = src.indexOf('data-picked-character');
    if (pin >= 0) {
      assert.ok(pin > canvasClose, `${page}: hidden DOM pin stays outside Canvas`);
    }
  }
});
