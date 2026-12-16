import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('ui-state whitelists world_state sanitized',()=>{
 const s=read('app/api/ui-state/route.js');
 assert.match(s,/sanitizePlayerState/); assert.match(s,/world_state/);
});
test('layout mounts WorldPersistence overlay',()=>{
 assert.match(read('app/layout.jsx'),/<WorldPersistence \/>/);
});
test('major worlds register persistence adapters',()=>{
 for(const p of ['app/earth-2/page.jsx','components/mars2/Mars2Scene.jsx','app/hollow-earth/page.jsx','components/hermes/MallExperience.jsx','components/jupiter1/Jupiter1Scene.jsx','components/jupiter2/Jupiter2Scene.jsx','components/god-realms/GodRealmPage.jsx','app/krampus/page.jsx']) assert.match(read(p),/useWorldPersistence/,p);
});
test('generic afterlife worlds register adapters',()=>{
 for(const r of ['aaru','annwn','diyu','duat','elysium','ghost-rider','heaven','helheim','hell','kur','maya-sky','mictlan','naraka','nav','nether-realm','orun','svarga','takamagahara','tiangong','tir-na-nog','tlalocan','valhalla','vyraj','xibalba','yomi']) assert.match(read(`app/${r}/page.jsx`),/useWorldPersistence/,r);
});
test('presence SQL is idempotent-shaped',()=>{
 const s=read('supabase/world-persistence-zombies.sql');
 assert.match(s,/create table if not exists public\.presence/i);
 assert.doesNotMatch(s,/drop table|truncate/i);
});
