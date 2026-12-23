import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
import { TARGETS } from '../app/pearl/targets.js';
const root = path.join(process.cwd());
test('all 8 planets + moon present with wraps on disk', () => {
  for (const id of ['mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune']) {
    const t = TARGETS.find((x) => x.id === id); assert.ok(t, id); assert.ok(t.wrap, id);
    assert.ok(fs.existsSync(path.join(root, 'public', t.wrap)), t.wrap);
  }
});
test('observatory wrapped, solar ring, starfield solar wrap, orbs, strips, no fullscreen button', () => {
  const page = fs.readFileSync(path.join(root, 'app/pearl/page.jsx'), 'utf8');
  for (const needle of ['MirroredRepeatWrapping','g-yellow-sun','PLANET_WRAPS','saturn-rings','rounded-full','left-[68px]','requestFullscreen'])
    assert.ok(page.includes(needle), needle);
  assert.ok(!page.includes('Full Screen'));
  assert.ok(!page.includes('BTN'));
});
test('telescope dead-space starfield + zoom focus + wrapped reticle/orbs/targeting', () => {
  const scope = fs.readFileSync(path.join(root, 'app/pearl/telescope.js'), 'utf8');
  for (const n of ['Dead space is starfield','IN FOCUS','blur(','createPattern']) assert.ok(scope.includes(n), n);
  const page = fs.readFileSync(path.join(root, 'app/pearl/page.jsx'), 'utf8');
  for (const n of ['ORB_STYLE','targetGroup','Crosshair','Sight line']) assert.ok(page.includes(n), n);
});
