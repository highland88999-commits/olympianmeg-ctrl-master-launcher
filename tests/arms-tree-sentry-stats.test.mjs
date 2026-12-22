import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('single arms: capsule fallback hidden when model ready, model strikes/presses',()=>{
 const e=read('app/skyscraper/components/NexusEngine.jsx');
 assert.match(e,/rightArmRef\.current\.visible = !modelReady/);
 assert.match(e,/isLeg \? 'kick' : 'punch'/);
 assert.match(e,/update\('punch'.*actionT: phaseT/);
 assert.match(e,/boxGeometry args=\{\[0\.42, 0\.54, 0\.18\]\}/);
});
test('sentry spread away spawn/entrance, tree wrap repeat, overlaps',()=>{
 const p=read('app/skyscraper/page.jsx');
 for(const pos of ['[30, -478.3, 96]','[-36, -478.3, 82]','[38, -478.3, 54]']) assert.ok(p.includes(pos),pos);
 assert.match(read('lib/seasonal/tree.js'),/tree-foliage', \[8, 3\]/);
 assert.match(read('app/skyscraper/components/TowerDirectory.jsx'),/safe-area-inset-top.*118px/);
 const e=read('app/skyscraper/components/NexusEngine.jsx');
 assert.equal((e.match(/distanceFactor=\{14\}/g)||[]).length>=3,true);
});
test('stats panel ring/powerups/weapon both states',()=>{
 const h=read('components/vitals/VitalsHud.jsx');
 assert.match(h,/Ring of Power/); assert.match(h,/ACTIVE/); assert.match(h,/activePowerups/);
 assert.match(h,/weapon\.name/);
});
test('Hermes floor ads Betty/Muse both sides portal click, Luke back',()=>{
 const a=read('app/skyscraper/components/AdPanel.jsx');
 assert.match(a,/olympus:ad-portal/); assert.match(a,/backTex \|\| tex/);
 assert.match(read('app/skyscraper/components/TowerHall.jsx'),/frontAd=\{BETTY_SLOT\} backAd=\{MUSE_SLOT\}/);
 assert.match(read('app/skyscraper/page.jsx'),/olympus:ad-portal/);
 // Facing law (Dec 22, measured): Luke natives +X like the whole
 // roster — the old yaw-0 exception walked him backwards with the
 // backpack on his chest. Model yaw comes from facing-law now.
 assert.match(read('app/skyscraper/components/NexusEngine.jsx'),/modelYawOffset\(walkerCharacterId\)/);
 assert.doesNotMatch(read('app/skyscraper/components/NexusEngine.jsx'),/q014-luke-skywalker' \? 0/);
});
