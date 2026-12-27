// World register foundation + USA layer 1 (Merlin Dec 26 2026).
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { USA, USA_STATES, USA_OUTLINES, stateAt, usaAt, searchMasterWorld } from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(USA_STATES.length === 51, '50 states + DC');
ok(new Set(USA_STATES.map((s) => s.flag)).size === 51, '51 distinct actual state flags');
ok(USA.flag === '/flags/united-states.png', 'one USA flag at world level');
for (const src of [USA.flag, ...USA_STATES.map((s) => s.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 1500, `${src} present`);
  const head = readFileSync(f).subarray(0, 4);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} real PNG`);
}
ok(USA.registerTotal === 193766, 'GeoNames US populated register total');
ok(USA_STATES.every((s) => s.registerCount > 0 && s.outlines.length >= 1), 'every state places + outline');
ok(stateAt(31, -99)?.name === 'Texas', 'Texas hit');
ok(stateAt(64, -152)?.name === 'Alaska', 'Alaska hit');
ok(stateAt(21.3, -157.8)?.name === 'Hawaii', 'Hawaii hit');
ok(usaAt(39, -98) && !usaAt(53.55, -113.49), 'USA hit, Edmonton not USA');
ok(USA_OUTLINES.length >= 2, 'USA outlines mainland + Alaska');
ok(searchMasterWorld('texas')[0]?.kind === 'state', 'search Texas state');
ok(searchMasterWorld('united states')[0]?.slug === 'united-states', 'search USA country');
const doc = readFileSync(new URL('../docs/master-world-register.md', import.meta.url), 'utf8');
ok(doc.includes('5,235,463') && doc.includes('CC BY 4.0') && doc.includes('public domain'), 'register counts + licences documented');
ok(doc.includes('Honest gaps'), 'honest gaps named');
const credits = readFileSync(new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('CC BY-SA 4.0') && credits.includes('Copyrighted free use'), 'Maine/Mississippi licences credited');
const comp = readFileSync(new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes("goView('usa')") && comp.includes('USA_STATES'), 'USA view wired');
console.log(`master-world-register-usa PASS ${n}`);
