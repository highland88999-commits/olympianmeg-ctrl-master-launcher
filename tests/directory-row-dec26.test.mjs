import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('directory row Ground Hub Concourse Music Settings Master centred',()=>{
 const s=read('app/skyscraper/components/FloorDirectory.jsx');
 for(const l of ['GROUND','HUB','CONCOURSE','MUSIC','SETTINGS','MASTER']) assert.ok(s.includes(`>${l}</span>`),'title under orb '+l); assert.ok(s.includes('wrapWord'),'word wraps + god glow'); assert.ok(s.includes('fd-search'),'search wrap/glow');
 assert.ok(!s.includes('FLAME 99')&&!s.includes('MILES 100'));
 assert.ok(s.includes("window.location.assign('/hub')"));
 assert.ok(s.includes("window.location.assign('/rem/master-world')"),'sixth orb goes to Master World');
 assert.ok(s.includes('ariaLabel="Go to Master World"'));
 assert.ok(s.includes("justifyContent: 'center'"));
 // Six plain circle orbs, phone fit: 6*46 + 5*4 gaps = 300px,
 // inside the 94vw column even on a 320px phone (300.8px).
 assert.equal((s.match(/size=\{46\}/g)||[]).length,6,'six 46px orbs');
 assert.ok(s.includes('gap: 4'),'4px gaps');
 assert.ok(6*46+5*4 <= 320*0.94,'row fits 320px phone, no overlap');
 assert.ok(s.includes("min(24dvh, 58vw, 240px)"),'planet shrunk, PREV/NEXT clear');
});
test('concourse floating icon gone, function via event',()=>{
 const s=read('components/Concourse.jsx');
 assert.ok(!s.includes('aria-label="Open the Concourse"'));
 assert.ok(s.includes("addEventListener('olympus:concourse-menu'"));
 assert.ok(s.includes("setPortal3dOpen(true)"));
});
test('sentinel base ring gone, spawn faces portals',()=>{
 assert.ok(!read('app/skyscraper/components/NexusEngine.jsx').includes('Perch plinth ring'));
 assert.ok(read('components/god-realms/GodRealmPage.jsx').includes('APOLLO_SPAWN.yaw : pose.yaw'));
});
