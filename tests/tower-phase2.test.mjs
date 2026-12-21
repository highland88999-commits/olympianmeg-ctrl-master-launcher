import assert from 'node:assert';
import fs from 'node:fs';
import { hallTheme, hallPortals, hallMinimap, ONE_HALL_LAW } from '../lib/skyscraper/tower-halls.js';
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// god gateways 20-43 themed wraps exist
for(let f=20;f<=43;f++){const t=hallTheme(f);ok(t.kind==='god',`god ${f}`);
 for(const k of ['sky','ground','centre','border'])ok(fs.existsSync('public'+t[k]),`${f} ${k} ${t[k]}`);}
// major worlds 44-65 wraps exist, centre portal first
for(let f=44;f<=65;f++){const t=hallTheme(f);ok(t.kind==='world',`world ${f}`);
 ok(fs.existsSync('public'+t.sky),`${f} wrap`);ok(hallPortals(f).length>=1,`portals ${f}`);}
// suites 1-19 wraps exist (legacy 1-3 scenes keep, halls ready)
for(let f=1;f<=19;f++){const t=hallTheme(f);ok(fs.existsSync('public'+t.sky),`suite ${f} ${t.sky}`);}
// domain doors additional + deduped + capped
const ares=hallPortals(23);ok(ares.some(r=>r.route==='/sports-complex'),'ares domain');
ok(new Set(ares.map(r=>r.route)).size===ares.length,'dedup');
ok(hallPortals(11).length<=12,'cap');
// minimap matches portals, inside hall bounds
const mm=hallMinimap(23);ok(mm.length===ares.length,'minimap count');
ok(mm.every(p=>Math.abs(p.x)<=30&&Math.abs(p.z)<=30),'minimap bounds');
// crown/miles/growth honest
ok(hallTheme(99).kind==='flame'&&hallTheme(100).kind==='miles','crown');
ok(hallTheme(70).kind==='world'&&hallTheme(70).guideLine.includes('centre portal'),'assigned floor actual portal');
ok(ONE_HALL_LAW.includes('only current'),'one hall law');
console.log(`tower-phase2 ${n} pass`);
