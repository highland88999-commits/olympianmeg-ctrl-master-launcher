import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import path from 'node:path';
test('every Argo ship wrapped realistic, mirrored; UI clear of columns', () => {
  const v = fs.readFileSync('components/argo/VehicleArchetypes.jsx','utf8');
  for (const k of ['skiff','cruiser','hauler','titan','dart','wisp','comet','glass','pod'])
    assert.ok(v.includes(k+':'), k);
  assert.ok(v.includes('MirroredRepeatWrapping'));
  for (const m of v.matchAll(/'(\/textures\/[^']+)'/g))
    assert.ok(fs.existsSync(path.join('public', m[1])), m[1]);
  const page = fs.readFileSync('app/argo/page.jsx','utf8');
  assert.ok(page.includes('left-[68px] right-[68px]'));
  assert.ok(page.includes('flex flex-wrap items-center gap-2'));
});
