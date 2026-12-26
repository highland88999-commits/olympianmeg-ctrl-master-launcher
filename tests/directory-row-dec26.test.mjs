import test from 'node:test'; import assert from 'node:assert';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('directory row Ground Hub Concourse Music Settings centred',()=>{
 const s=read('app/skyscraper/components/FloorDirectory.jsx');
 for(const l of ['GROUND','HUB','CONCOURSE','MUSIC','SETTINGS']) assert.ok(s.includes(`<OrbLabel>${l}</OrbLabel>`),l);
 assert.ok(!s.includes('FLAME 99')&&!s.includes('MILES 100'));
 assert.ok(s.includes("window.location.assign('/hub')"));
 assert.ok(s.includes("justifyContent: 'center'"));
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
