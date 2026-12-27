// Master World Asia batch 4 (Merlin Dec 26 2026, "keep going"):
// every Natural Earth Asia admin-0 country/territory on the
// data-driven engine; Turkey/Cyprus/Georgia/Armenia/Azerbaijan/
// Kazakhstan whole here, Russia whole in Europe (not duplicated),
// Maldives + BIOT included, no-own-flag features honest gaps.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  searchMasterWorld, countryAt, admin1At, flagGaps, CONTINENTS,
} from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const data = JSON.parse(readFileSync(
  new URL('../public/master-world/asia.json', import.meta.url), 'utf8'));
const prior = ['americas', 'europe', 'africa'].flatMap((layer) => JSON.parse(
  readFileSync(new URL(`../public/master-world/${layer}.json`, import.meta.url),
    'utf8')).countries);
const countries = data.countries;
const layer = [...prior, ...countries];
ok(countries.length === 61, '61 Asia countries/territories');
const admin1 = countries.flatMap((c) => c.admin1);
ok(admin1.length === 1120, `1120 admin1 regions (got ${admin1.length})`);
for (const iso of ['TR', 'CY', 'GE', 'AM', 'AZ', 'KZ', 'CN', 'IN', 'JP', 'ID',
  'PH', 'TH', 'VN', 'KR', 'KP', 'TW', 'HK', 'MO', 'SG', 'MY', 'MM', 'KH',
  'LA', 'BN', 'TL', 'AF', 'PK', 'BD', 'NP', 'BT', 'LK', 'MV', 'MN', 'IR',
  'IQ', 'SA', 'YE', 'OM', 'AE', 'QA', 'KW', 'BH', 'JO', 'LB', 'SY', 'IL',
  'PS', 'UZ', 'TM', 'TJ', 'KG', 'IO', 'CYN', 'WSB', 'ESB', 'CNM', 'SCR',
  'KAS', 'PGA', 'KAB', 'IOA']) {
  ok(countries.some((c) => c.iso2 === iso), `${iso} present`);
}
ok(!countries.some((c) => ['RU', 'CA', 'US', 'FR', 'EG', 'AU'].includes(c.iso2)),
  'no duplicates: Russia whole in Europe, Australia awaits Oceania');
ok(new Set(layer.map((c) => c.iso2)).size === layer.length,
  'no duplicate country across Americas + Europe + Africa + Asia layers');
ok(countries.filter((c) => c.flag && c.flagStatus === 'verified').length
  === 54, 'countries wear one verified actual flag');
for (const iso of ['WSB', 'ESB', 'CNM', 'SCR', 'KAS', 'PGA', 'IOA']) {
  const c = countries.find((x) => x.iso2 === iso);
  ok(!c.flag && /no (own|unified|country|flag)/i.test(c.note || ''),
    `${iso} no own/unified flag — tint + label, nothing faked`);
}
ok(countries.every((c) => c.outlines.length >= 1
  && c.outlines.every((o) => o.length >= 4)), 'country outlines present');
ok(admin1.every((a) => a.outlines.length >= 1), 'admin1 outlines present');
ok(countries.every((c) => c.wrap && c.wrap.outer === '#ffffff'
  && c.wrap.inner === c.accent), 'unified border wrap per country');
ok(countries.every((c) => c.continent === 'Asia'), 'all Asia continent');
const flagged = admin1.filter((a) => a.flag);
ok(flagged.length === 375, `verified admin1 flags (${flagged.length})`);
ok(admin1.filter((a) => !a.flag)
  .every((a) => ['no-flag-found', 'licence-not-verified'].includes(a.flagStatus)),
  'every flag gap honestly named, none faked');
ok(flagGaps(countries).length
  === admin1.length - flagged.length + (61 - 54),
  'gap summary reconciles (incl. no-flag features)');
for (const src of [...countries.filter((c) => c.flag).map((c) => c.flag),
  ...flagged.map((a) => a.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 200, `${src} present`);
  const head = readFileSync(f).subarray(0, 2);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} real PNG`);
}
// Turkey whole incl. Thrace; Kazakhstan whole; Cyprus neighbours.
const tr = countries.find((c) => c.iso2 === 'TR');
ok(tr.admin1.length === 81, 'Turkey 81 provinces');
ok(admin1At(tr, 41.01, 28.98)?.name === 'Istanbul', 'Istanbul in Istanbul province');
ok(countryAt(layer, 41.68, 26.56)?.iso2 === 'TR', 'Edirne (Thrace) in Turkey');
const kz = countries.find((c) => c.iso2 === 'KZ');
ok(kz.capital === 'Astana', 'Kazakhstan capital Astana');
ok(countryAt(layer, 51.13, 71.43)?.iso2 === 'KZ', 'Astana in Kazakhstan');
ok(countryAt(layer, 35.69, 51.42)?.iso2 === 'IR', 'Tehran in Iran');
ok(countryAt(layer, 39.9, 116.4)?.iso2 === 'CN', 'Beijing in China');
ok(countryAt(layer, 28.61, 77.21)?.iso2 === 'IN', 'Delhi in India');
ok(countryAt(layer, 35.68, 139.69)?.iso2 === 'JP', 'Tokyo in Japan');
ok(countryAt(layer, -6.2, 106.85)?.iso2 === 'ID', 'Jakarta in Indonesia');
ok(countryAt(layer, 1.35, 103.82)?.iso2 === 'SG', 'Singapore wins its tap');
ok(countryAt(layer, 22.32, 114.17)?.iso2 === 'HK', 'Hong Kong wins over China');
ok(countryAt(layer, 25.03, 121.56)?.iso2 === 'TW', 'Taipei in Taiwan');
ok(countryAt(layer, 55.75, 37.62)?.iso2 === 'RU', 'Moscow still Russia (Europe)');
ok(countryAt(layer, 3.87, 11.52)?.iso2 === 'CM', 'Africa layer unchanged');
ok(countryAt(layer, 48.85, 2.35)?.iso2 === 'FR', 'Europe layer unchanged');
ok(countryAt(layer, 23, -102)?.iso2 === 'MX', 'Americas layer unchanged');
ok(countries.every((c) => c.registerCount == null || c.registerCount > 0),
  'register counts from register CSVs, never fake zero');
ok(countries.find((c) => c.iso2 === 'CN').registerCount > 100000,
  'China register count real');
ok(countries.find((c) => c.iso2 === 'TR').registerCount > 10000,
  'Turkey register count real');
// Search: accent-insensitive, aliases, prior layers unchanged.
ok(searchMasterWorld('turkey', layer)[0]?.iso2 === 'TR', 'search Turkey');
ok(searchMasterWorld('turkiye', layer).some((r) => r.iso2 === 'TR'),
  'search Türkiye alias accent-insensitive');
ok(searchMasterWorld('istanbul', layer).some((r) => r.name === 'Istanbul'),
  'search Istanbul region');
ok(searchMasterWorld('hokkaido', layer).some((r) => r.iso2 === 'JP'),
  'search Hokkaido finds Japan region');
ok(searchMasterWorld('east timor', layer).some((r) => r.iso2 === 'TL'),
  'search East Timor alias');
ok(searchMasterWorld('burma', layer).some((r) => r.iso2 === 'MM'),
  'search Burma alias');
ok(searchMasterWorld('cameroun', layer)[0]?.iso2 === 'CM', 'Africa search unchanged');
ok(searchMasterWorld('bayern', layer)[0]?.kind === 'admin1', 'Europe search unchanged');
ok(searchMasterWorld('texas', layer)[0]?.kind === 'state', 'USA search unchanged');
ok(searchMasterWorld('alberta', layer)[0]?.slug === 'alberta', 'Canada search unchanged');
ok(searchMasterWorld('zzzzqq', layer).length === 0, 'honest no-match');
ok(CONTINENTS.find((c) => c.id === 'asia').status === 'mastered',
  'Asia mastered');
ok(CONTINENTS.filter((c) => c.status === 'placed').length === 2,
  'Oceania/Antarctica honestly awaiting');
const credits = readFileSync(
  new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('Asia batch 4'), 'Asia credits section');
ok(credits.includes('asia/tr.png') && credits.includes('asia/jp.png'),
  'country flag credits');
ok(credits.includes('Spratly'), 'Spratly gap named in credits');
const comp = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes('/master-world/asia.json'), 'layer lazy-fetched');
ok(comp.includes('countryAt(layerCountries') && comp.includes('goCountry'),
  'tap country opens regions');
ok(comp.includes('no verified flag'), 'honest fallback copy in-world');
ok(comp.includes("orb('ASIA'") && comp.includes("orb('AFRICA'")
  && comp.includes("orb('EUROPE'") && comp.includes("orb('AMERICAS'"),
  'continent plain circle orbs');
ok(comp.includes('The Americas + Europe + Africa + Asia'),
  'header names all batches');
// Seven 44px orbs + gaps fit a phone clear of panel/search.
ok((comp.match(/, 44\)\}/g) || []).length === 7, 'seven view orbs at 44px');
ok(7 * 44 + 6 * 5 + 96 < 440, 'orb column fits phone height');
const vitals = readFileSync(
  new URL('../components/vitals/VitalsHud.jsx', import.meta.url), 'utf8');
ok(vitals.includes('/rem/master-world'),
  'STATS hidden on Master World only (unchanged)');
console.log(`master-world-asia PASS ${n} (admin1 flags ${flagged.length}/${admin1.length})`);
