import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('SNAP wears infinity wrap, never plain bolt disc',()=>{
  const s=read('components/combat/ThanosSnap.jsx');
  assert.match(s,/SNAP_WRAP_ART = '\/images\/shadow-realm\/ui\/tron-snap\.webp'/);
  assert.equal((s.match(/art=\{SNAP_WRAP_ART\}/g)||[]).length,2);
  assert.doesNotMatch(s,/fn="bolt"/);
  assert.match(read('components/world/OrbButton.jsx'),/snap: \{ label: 'SNAP', art: '\/images\/shadow-realm\/ui\/tron-snap\.webp' \}/);
  const art=fs.readFileSync(new URL('../public/images/shadow-realm/ui/tron-snap.webp',import.meta.url));
  assert.ok(art.length>5000 && art.subarray(0,4).toString()==='RIFF');
});
test('SNAP never overlays menus',()=>{
  const s=read('components/combat/ThanosSnap.jsx');
  assert.match(s,/useSnapMenuOpen/); assert.match(s,/\[role="dialog"\]/);
  assert.match(s,/if \(menuOpen\) return null/);
  assert.match(s,/!snapState\.isThanos \|\| menuOpen/);
  assert.doesNotMatch(s,/zIndex: 8000/);
});
test('SNAP persists across realms with Thanos',()=>{
  const c=read('components/world/ControlsCore.jsx');
  assert.match(c,/resolveSurfaceCharacterId\(config\.world\)/);
  assert.match(c,/addEventListener\('storage', reread\)/);
  assert.doesNotMatch(c,/if \(d\.world && d\.world !== config\.world\) return;\n      setPickId/);
  const sh=read('components/world/UniversalRealmShell.jsx');
  assert.match(sh,/addEventListener\('storage', reread\)/);
  assert.match(sh,/coreWatch/);
});
