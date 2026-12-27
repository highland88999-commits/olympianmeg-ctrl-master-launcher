// Master World Americas batch 1 + data-driven country engine
// (Merlin Dec 26 2026, "keep going until done").
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  searchMasterWorld, countryAt, admin1At, flagGaps, CONTINENTS,
} from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const data = JSON.parse(readFileSync(
  new URL('../public/master-world/americas.json', import.meta.url), 'utf8'));
const countries = data.countries;
ok(countries.length === 49, '49 Americas countries/territories beyond Canada/USA');
const admin1 = countries.flatMap((c) => c.admin1);
ok(admin1.length === 608, '608 admin1 regions');
for (const iso of ['MX','GT','CR','PA','CU','DO','JM','BS','BR','AR','CL','CO','PE','VE','GL','FK','PR']) {
  ok(countries.some((c) => c.iso2 === iso), `${iso} present`);
}
ok(!countries.some((c) => c.iso2 === 'CA' || c.iso2 === 'US'),
  'Canada/USA keep their built layers, not duplicated');
ok(countries.every((c) => c.flag && c.flagStatus === 'verified'),
  'every country wears one verified actual flag');
ok(countries.every((c) => c.outlines.length >= 1
  && c.outlines.every((o) => o.length >= 4)), 'country outlines present');
ok(admin1.every((a) => a.outlines.length >= 1), 'admin1 outlines present');
ok(countries.every((c) => c.wrap && c.wrap.outer === '#ffffff'
  && c.wrap.inner === c.accent), 'unified border wrap per country');
const flagged = admin1.filter((a) => a.flag);
ok(flagged.length >= 234, `verified admin1 flags (${flagged.length})`);
ok(admin1.filter((a) => !a.flag)
  .every((a) => ['no-flag-found', 'licence-not-verified'].includes(a.flagStatus)),
  'every flag gap honestly named, none faked');
ok(flagGaps(countries).length === admin1.length - flagged.length,
  'gap summary reconciles');
for (const src of [...countries.map((c) => c.flag), ...flagged.map((a) => a.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 300, `${src} present`);
  const head = readFileSync(f).subarray(0, 2);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} real PNG`);
}
ok(countries.every((c) => c.registerCount == null || c.registerCount >= 0),
  'register counts from register CSVs');
ok(countries.find((c) => c.iso2 === 'MX').registerCount > 300000,
  'Mexico register count real');
ok(countryAt(countries, 23, -102)?.iso2 === 'MX', 'Mexico hit');
ok(countryAt(countries, -10, -52)?.iso2 === 'BR', 'Brazil hit');
ok(countryAt(countries, 21.5, -78)?.iso2 === 'CU', 'Cuba hit');
ok(countryAt(countries, 53.55, -113.49) === null, 'Edmonton not in Americas layer');
const mx = countries.find((c) => c.iso2 === 'MX');
ok(admin1At(mx, 20.6, -103.3)?.name === 'Jalisco', 'Jalisco hit');
ok(searchMasterWorld('mexico', countries)[0]?.iso2 === 'MX', 'search Mexico');
ok(searchMasterWorld('jalisco', countries)[0]?.kind === 'admin1', 'search Jalisco');
ok(searchMasterWorld('sao paulo', countries)[0]?.name === 'São Paulo',
  'accent-insensitive search');
ok(searchMasterWorld('curacao', countries)[0]?.name === 'Curaçao',
  'accent-insensitive country');
ok(searchMasterWorld('texas', countries)[0]?.kind === 'state',
  'USA search unchanged');
ok(searchMasterWorld('alberta', countries)[0]?.slug === 'alberta',
  'Canada search unchanged');
ok(searchMasterWorld('zzzzqq', countries).length === 0, 'honest no-match');
ok(CONTINENTS.find((c) => c.id === 'south-america').status === 'mastered',
  'South America mastered');
ok(CONTINENTS.filter((c) => c.status === 'placed').length === 4,
  'Africa/Asia/Oceania/Antarctica honestly awaiting (Europe batch 2 built)');
const credits = readFileSync(
  new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('Americas batch 1'), 'Americas credits section');
ok(credits.includes('mx.png') && credits.includes('br.png'),
  'country flag credits');
const comp = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes("/master-world/americas.json"), 'layer lazy-fetched');
ok(comp.includes('countryAt(layerCountries') && comp.includes('goCountry'),
  'tap country opens regions');
ok(comp.includes('no verified flag'), 'honest fallback copy in-world');
ok(comp.includes("orb('AMERICAS'"), 'Americas plain circle orb');
console.log(`master-world-americas PASS ${n} (admin1 flags ${flagged.length}/${admin1.length})`);
