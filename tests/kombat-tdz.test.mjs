// Kombat TDZ regression (Merlin Dec 24 2026, live crash on
// olympusverse.com/kombat: "Cannot access 'l' before
// initialization", stack through a forEach in the page chunk).
//
// Root cause: components/controls/NGonPad.jsx label-flip effect
// read estW inside the anchor==='middle' branch of
// pad.controls.forEach, while `const estW` was declared BELOW that
// branch — a temporal-dead-zone throw on every pad with a
// middle-anchored label (Kombat's pads always have one; minified
// estW = 'l').
//
// A scope-aware AST sweep of app/components/lib/store/hooks
// (3,401 files, kombat-tdz-round/tdz_sweep.js) found three more
// of the same class; all four orders are pinned here so none can
// silently return:
//   - app/babel/cgi.js: const THREE = THREE_ || THREE (self-TDZ)
//   - app/training-ground/page.jsx: scene.add before const scene
//   - components/earth2/DinosaurBay.jsx: track() before const track
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// strip line comments so prose naming the old bug cannot trip pins
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8')
  .split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

test('NGonPad: estW declared before the middle-anchor branch reads it', () => {
  const src = read('../components/controls/NGonPad.jsx');
  const decl = src.indexOf('const estW');
  const middle = src.indexOf("pos.anchor === 'middle'");
  const forEach = src.indexOf('pad.controls.forEach');
  assert.ok(forEach > 0 && decl > forEach, 'estW declared inside the flip effect');
  assert.ok(middle > decl, 'middle branch after estW declaration');
  // every estW read sits below the declaration
  for (const m of src.matchAll(/estW/g)) {
    assert.ok(m.index >= decl, `estW read at ${m.index} before decl ${decl}`);
  }
});

test('Babel CGI: no self-referential THREE fallback', () => {
  const src = read('../app/babel/cgi.js');
  assert.ok(!src.includes('const THREE = THREE_ || THREE'), 'self-TDZ fallback gone');
  assert.ok(src.includes('export function buildBabelCgi(THREE_ = THREE'),
    'default param falls back to the import');
});

test('Training Ground: scene exists before the drone swarm joins it', () => {
  const src = read('../app/training-ground/page.jsx');
  const scene = src.indexOf('const scene = new THREE.Scene()');
  const swarm = src.indexOf('const droneSwarm = createCharacterDroneSwarm()');
  const add = src.indexOf('scene.add(droneSwarm.group)');
  assert.ok(scene > 0 && swarm > scene, 'swarm created after scene');
  assert.ok(add > swarm, 'swarm added after creation');
});

test('DinosaurBay: track/disposables declared before first track() call', () => {
  const src = read('../components/earth2/DinosaurBay.jsx');
  const decl = src.indexOf('const track =');
  const firstCall = src.indexOf('track(water)');
  assert.ok(decl > 0 && firstCall > decl, 'track declared before track(water)');
  assert.equal(src.match(/const track =/g).length, 1, 'one track declaration');
  assert.equal(src.match(/const disposables =/g).length, 1, 'one disposables declaration');
});
