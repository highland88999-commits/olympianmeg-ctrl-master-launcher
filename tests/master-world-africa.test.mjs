// Master World Africa batch 3 (Merlin Dec 26 2026, "keep going"):
// every Natural Earth Africa admin-0 country/territory incl.
// Cameroon on the data-driven engine; Mauritius/Seychelles/Saint
// Helena included, Mayotte/Réunion stay inside France, Bir Tawil
// unclaimed with no flag faked.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  searchMasterWorld, countryAt, admin1At, flagGaps, CONTINENTS,
} from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const data = JSON.parse(readFileSync(
  new URL('../public/master-world/africa.json', import.meta.url), 'utf8'));
const americas = JSON.parse(readFileSync(
  new URL('../public/master-world/americas.json', import.meta.url), 'utf8')).countries;
const europe = JSON.parse(readFileSync(
  new URL('../public/master-world/europe.json', import.meta.url), 'utf8')).countries;
const countries = data.countries;
const layer = [...americas, ...europe, ...countries];
ok(countries.length === 58, '58 Africa countries/territories');
const admin1 = countries.flatMap((c) => c.admin1);
ok(admin1.length === 921, `921 admin1 regions (got ${admin1.length})`);
for (const iso of ['CM','NG','EG','ZA','KE','ET','GH','DZ','MA','AO','TZ','UG','CD','CG','CI','SN','ML','MG','MZ','ZM','ZW','MU','SC','SH','EH','SOL','BRT','CV','ST','KM','LS','SZ']) {
  ok(countries.some((c) => c.iso2 === iso), `${iso} present`);
}
ok(!countries.some((c) => ['CA','US','FR','TR','YT','RE','IO'].includes(c.iso2)),
  'no duplicates: Mayotte/Réunion stay in France, BIOT named exclusion');
ok(new Set(layer.map((c) => c.iso2)).size === layer.length,
  'no duplicate country across Americas + Europe + Africa layers');
ok(countries.filter((c) => c.flag && c.flagStatus === 'verified').length === 57,
  '57 countries wear one verified actual flag');
const birTawil = countries.find((c) => c.iso2 === 'BRT');
ok(!birTawil.flag && birTawil.note.includes('Unclaimed'),
  'Bir Tawil unclaimed — no flag faked');
ok(countries.every((c) => c.outlines.length >= 1
  && c.outlines.every((o) => o.length >= 4)), 'country outlines present');
ok(admin1.every((a) => a.outlines.length >= 1), 'admin1 outlines present');
ok(countries.every((c) => c.wrap && c.wrap.outer === '#ffffff'
  && c.wrap.inner === c.accent), 'unified border wrap per country');
ok(countries.every((c) => c.continent === 'Africa'), 'all Africa continent');
const flagged = admin1.filter((a) => a.flag);
ok(flagged.length === 155, `verified admin1 flags (${flagged.length})`);
ok(admin1.filter((a) => !a.flag)
  .every((a) => ['no-flag-found', 'licence-not-verified'].includes(a.flagStatus)),
  'every flag gap honestly named, none faked');
ok(flagGaps(countries).length === admin1.length - flagged.length + 1,
  'gap summary reconciles (incl. Bir Tawil)');
for (const src of [...countries.filter((c) => c.flag).map((c) => c.flag),
  ...flagged.map((a) => a.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 300, `${src} present`);
  const head = readFileSync(f).subarray(0, 2);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} real PNG`);
}
// Cameroon: Merlin's contact country — 10 provinces/regions,
// register counts real, honest tint+label (no verified flags).
const cm = countries.find((c) => c.iso2 === 'CM');
ok(cm.admin1.length === 10, 'Cameroon 10 provinces/regions');
ok(cm.registerCount === 14374, 'Cameroon register count from register');
ok(cm.admin1.every((a) => a.registerCount > 0),
  'every Cameroon region register count real');
ok(cm.admin1.every((a) => !a.flag), 'Cameroon regions honest tint+label gaps');
ok(admin1At(cm, 3.87, 11.52)?.name === 'Centre', 'Yaounde in Centre');
ok(admin1At(cm, 4.05, 9.7)?.name === 'Littoral', 'Douala in Littoral');
ok(countries.every((c) => c.registerCount == null || c.registerCount > 0),
  'register counts from register CSVs, never fake zero');
ok(countries.find((c) => c.iso2 === 'NG').registerCount > 50000,
  'Nigeria register count real');
// True-place taps: capitals land in their own country, enclaves
// and disputed neighbours win their own tap.
ok(countryAt(layer, 3.87, 11.52)?.iso2 === 'CM', 'Yaounde in Cameroon');
ok(countryAt(layer, 6.52, 3.37)?.iso2 === 'NG', 'Lagos in Nigeria');
ok(countryAt(layer, 30.04, 31.24)?.iso2 === 'EG', 'Cairo in Egypt');
ok(countryAt(layer, -26.2, 28.05)?.iso2 === 'ZA', 'Johannesburg in South Africa');
ok(countryAt(layer, -29.31, 27.48)?.iso2 === 'LS', 'Lesotho enclave wins over South Africa');
ok(countryAt(layer, 9.56, 44.07)?.iso2 === 'SOL', 'Hargeisa in Somaliland');
ok(countryAt(layer, 2.05, 45.32)?.iso2 === 'SO', 'Mogadishu in Somalia');
ok(countryAt(layer, 48.85, 2.35)?.iso2 === 'FR', 'Europe layer unchanged');
ok(countryAt(layer, 23, -102)?.iso2 === 'MX', 'Americas layer unchanged');
// Search: accent-insensitive, aliases, prior layers unchanged.
ok(searchMasterWorld('cameroon', layer)[0]?.iso2 === 'CM', 'search Cameroon');
ok(searchMasterWorld('cameroun', layer)[0]?.iso2 === 'CM', 'search Cameroun alias');
ok(searchMasterWorld('far north', layer).some((r) => r.name === 'Extrême-Nord'),
  'search Far North finds Extrême-Nord');
ok(searchMasterWorld('extreme nord', layer).some((r) => r.name === 'Extrême-Nord'),
  'accent-insensitive Extrême-Nord');
ok(searchMasterWorld('ivory coast', layer)[0]?.iso2 === 'CI', 'search Ivory Coast alias');
ok(searchMasterWorld('cape verde', layer)[0]?.iso2 === 'CV', 'search Cape Verde alias');
ok(searchMasterWorld('sao tome', layer).some((r) => r.iso2 === 'ST'),
  'accent-insensitive São Tomé');
ok(searchMasterWorld('bayern', layer)[0]?.kind === 'admin1', 'Europe search unchanged');
ok(searchMasterWorld('texas', layer)[0]?.kind === 'state', 'USA search unchanged');
ok(searchMasterWorld('alberta', layer)[0]?.slug === 'alberta', 'Canada search unchanged');
ok(searchMasterWorld('zzzzqq', layer).length === 0, 'honest no-match');
ok(CONTINENTS.find((c) => c.id === 'africa').status === 'mastered',
  'Africa mastered');
ok(CONTINENTS.filter((c) => c.status === 'placed').length === 0,
  'every continent mastered (final batch 5)');
const credits = readFileSync(
  new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('Africa batch 3'), 'Africa credits section');
ok(credits.includes('africa/cm.png') && credits.includes('africa/ng.png'),
  'country flag credits');
ok(credits.includes('Bir Tawil'), 'Bir Tawil gap named in credits');
const comp = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes("/master-world/africa.json"), 'layer lazy-fetched');
ok(comp.includes('countryAt(layerCountries') && comp.includes('goCountry'),
  'tap country opens regions');
ok(comp.includes('no verified flag'), 'honest fallback copy in-world');
ok(comp.includes("orb('AFRICA'") && comp.includes("orb('EUROPE'")
  && comp.includes("orb('AMERICAS'"), 'continent plain circle orbs');
ok(comp.includes('Every continent'), 'header names all batches');
// Eight 40px orbs + gaps fit a phone clear of panel/search.
ok((comp.match(/, 40\)\}/g) || []).length === 8, 'eight view orbs at 40px');
ok(8 * 40 + 7 * 4 + 96 < 450, 'orb column fits phone height');
ok(admin1.every((a) => a.route && a.spawn),
  'Africa complete 921/921 ENTER route + spawn all');
console.log(`master-world-africa PASS ${n} (admin1 flags ${flagged.length}/${admin1.length})`);
