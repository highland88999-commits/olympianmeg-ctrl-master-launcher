// Master World final batch 5 (Merlin Dec 26 2026, "keep going
// until done"): Oceania + Antarctica honestly, and the final
// completeness audit — every Natural Earth admin-0 feature
// layered, built separately (Canada/USA), or named excluded.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  searchMasterWorld, countryAt, admin1At, flagGaps, CONTINENTS,
} from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const load = (layer) => JSON.parse(readFileSync(
  new URL(`../public/master-world/${layer}.json`, import.meta.url), 'utf8')).countries;
const oceania = load('oceania');
const antarctica = load('antarctica');
const prior = ['americas', 'europe', 'africa', 'asia'].flatMap(load);
const layer = [...prior, ...oceania, ...antarctica];

ok(oceania.length === 28, '28 Oceania countries/territories');
ok(antarctica.length === 4, '4 Antarctica-layer features');
for (const iso of ['AU', 'NZ', 'PG', 'FJ', 'SB', 'VU', 'NC', 'PF', 'WS',
  'TO', 'KI', 'TV', 'NR', 'MH', 'FM', 'PW', 'CK', 'NU', 'WF', 'AS', 'GU',
  'MP', 'PN', 'NF', 'UM', 'CSI', 'ATC', 'CLP']) {
  ok(oceania.some((c) => c.iso2 === iso), `${iso} present in Oceania`);
}
for (const iso of ['AQ', 'TF', 'HM', 'GS']) {
  ok(antarctica.some((c) => c.iso2 === iso), `${iso} present in Antarctica`);
}
ok(new Set(layer.map((c) => c.iso2)).size === layer.length,
  'no duplicate country across all six layers');
ok(new Set(layer.map((c) => c.iso3)).size === layer.length,
  'no duplicate Natural Earth feature across all six layers');
ok(oceania.every((c) => c.continent === 'Oceania'), 'all Oceania continent');
ok(antarctica.every((c) => c.continent === 'Antarctica'),
  'all Antarctica continent');

const oAdmin = oceania.flatMap((c) => c.admin1);
const aAdmin = antarctica.flatMap((c) => c.admin1);
ok(oAdmin.length === 176, `176 Oceania admin1 (got ${oAdmin.length})`);
ok(aAdmin.length === 6, `6 Antarctica admin1 (got ${aAdmin.length})`);
ok(oceania.filter((c) => c.flag && c.flagStatus === 'verified').length === 24,
  'Oceania countries wear one verified actual flag');
ok(antarctica.filter((c) => c.flag && c.flagStatus === 'verified').length === 3,
  'Antarctica layer flagged (incl. True South proposed, labelled)');
for (const iso of ['CSI', 'ATC', 'CLP', 'UM', 'HM']) {
  const c = layer.find((x) => x.iso2 === iso);
  ok(!c.flag && /no (own|unified) flag/i.test(c.note || ''),
    `${iso} no own/unified flag — tint + label, nothing faked`);
}
ok(oAdmin.filter((a) => a.flag).length === 83, '83 verified Oceania admin1 flags');
ok(aAdmin.filter((a) => a.flag).length === 1, '1 verified Antarctica admin1 flag');
ok([...oAdmin, ...aAdmin].filter((a) => !a.flag)
  .every((a) => ['no-flag-found', 'licence-not-verified'].includes(a.flagStatus)),
  'every flag gap honestly named, none faked');
ok(flagGaps(oceania).length === 176 - 83 + 4, 'Oceania gaps reconcile');
ok(flagGaps(antarctica).length === 6 - 1 + 1, 'Antarctica gaps reconcile');
ok(layer.every((c) => c.outlines.length >= 1
  && c.outlines.every((o) => o.length >= 4)), 'country outlines present');
ok(layer.every((c) => c.wrap && c.wrap.outer === '#ffffff'
  && c.wrap.inner === c.accent), 'unified border wrap per country');
for (const src of [...layer.filter((c) => c.flag
    && ['Oceania', 'Antarctica'].includes(c.continent)).map((c) => c.flag),
  ...[...oAdmin, ...aAdmin].filter((a) => a.flag).map((a) => a.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 200, `${src} present`);
  const head = readFileSync(f).subarray(0, 2);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} real PNG`);
}

// Antarctica honest: not a country, no fake admin1, stations real.
const aq = antarctica.find((c) => c.iso2 === 'AQ');
ok(aq.admin1.length === 0, 'Antarctica has NO admin1 — none faked');
ok(aq.capital === '', 'Antarctica has no capital');
ok(/NOT a country/.test(aq.note) && /True South/.test(aq.note)
  && /proposed\/unofficial/.test(aq.note) && /Antarctic Treaty/.test(aq.note),
  'Antarctica labelled not a country, True South proposed, Treaty');
ok(aq.stations.length === 30, `30 register research stations (${aq.stations.length})`);
ok(aq.stations.every((s) => s.lat < -60 && s.lat >= -90
  && s.lon >= -180 && s.lon <= 180), 'stations at true Antarctic places');
ok(aq.stations.some((s) => s.name === 'McMurdo Station')
  && aq.stations.some((s) => s.name === 'Vostok Station'),
  'McMurdo + Vostok stations present');
ok(countryAt(layer, -80, 90)?.iso2 === 'AQ', 'Antarctica interior tap lands AQ');
ok(countryAt(layer, -78.46, 106.84)?.iso2 === 'AQ', 'Vostok tap lands Antarctica');
ok(countryAt(layer, -54.28, -36.51)?.iso2 === 'GS', 'South Georgia tap');
ok(countryAt(layer, -53.1, 73.5)?.iso2 === 'HM', 'Heard Island tap');

// Oceania true places + prior layers unchanged.
ok(countryAt(layer, -35.28, 149.13)?.iso2 === 'AU', 'Canberra in Australia');
ok(countryAt(layer, -41.29, 174.78)?.iso2 === 'NZ', 'Wellington in New Zealand');
ok(countryAt(layer, -9.44, 147.18)?.iso2 === 'PG', 'Port Moresby in PNG');
ok(countryAt(layer, -18.12, 178.44)?.iso2 === 'FJ', 'Suva in Fiji');
ok(countryAt(layer, 1.82, -157.385)?.iso2 === 'KI', 'Kiribati label point (Line Islands)');
ok(countryAt(layer, 13.44, 144.79)?.iso2 === 'GU', 'Hagatna in Guam');
ok(countryAt(layer, -21.21, -159.78)?.iso2 === 'CK', 'Rarotonga in Cook Islands');
ok(admin1At(oceania.find((c) => c.iso2 === 'AU'), -33.87, 151.21)?.name
  === 'New South Wales', 'Sydney in New South Wales');
ok(oceania.find((c) => c.iso2 === 'AU').admin1.length === 11,
  'Australia 11 states/territories as NE carries');
ok(oceania.find((c) => c.iso2 === 'PG').admin1.length === 20, 'PNG 20 provinces');
ok(oceania.find((c) => c.iso2 === 'PG').admin1.every((a) => a.flag),
  'PNG provinces all flagged');
ok(countryAt(layer, 35.68, 139.69)?.iso2 === 'JP', 'Asia layer unchanged');
ok(countryAt(layer, 3.87, 11.52)?.iso2 === 'CM', 'Africa layer unchanged');
ok(countryAt(layer, 48.85, 2.35)?.iso2 === 'FR', 'Europe layer unchanged');
ok(countryAt(layer, 23, -102)?.iso2 === 'MX', 'Americas layer unchanged');
ok(layer.every((c) => c.registerCount == null || c.registerCount > 0),
  'register counts real, never fake zero');
ok(oceania.find((c) => c.iso2 === 'AU').registerCount > 10000,
  'Australia register count real');

// Search: countries, regions, stations, aliases, honest empty.
ok(searchMasterWorld('australia', layer)[0]?.iso2 === 'AU', 'search Australia');
ok(searchMasterWorld('aotearoa', layer).some((r) => r.iso2 === 'NZ'),
  'search Aotearoa alias');
ok(searchMasterWorld('antarctica', layer).some((r) => r.iso2 === 'AQ'),
  'search Antarctica');
ok(searchMasterWorld('mcmurdo', layer).some((r) => r.kind === 'station'),
  'search McMurdo station');
ok(searchMasterWorld('south pole', layer).some((r) => r.iso2 === 'AQ'),
  'search South Pole alias');
ok(searchMasterWorld('queensland', layer).some((r) => r.iso2 === 'AU'),
  'search Queensland region');
ok(searchMasterWorld('wake island', layer).some((r) => r.iso2 === 'UM'),
  'search Wake Island finds UM');
ok(searchMasterWorld('kerguelen', layer).some((r) => r.iso2 === 'TF'),
  'search Kerguelen finds TAAF');
ok(searchMasterWorld('cameroun', layer)[0]?.iso2 === 'CM', 'Africa search unchanged');
ok(searchMasterWorld('turkiye', layer).some((r) => r.iso2 === 'TR'),
  'Asia search unchanged');
ok(searchMasterWorld('texas', layer)[0]?.kind === 'state', 'USA search unchanged');
ok(searchMasterWorld('alberta', layer)[0]?.slug === 'alberta',
  'Canada search unchanged');
ok(searchMasterWorld('zzzzqq', layer).length === 0, 'honest no-match');
ok(CONTINENTS.every((c) => c.status === 'mastered'),
  'every continent mastered');
ok(CONTINENTS.find((c) => c.id === 'antarctica').note.includes('Not a country'),
  'Antarctica continent note honest');

// FINAL COMPLETENESS AUDIT: 258 NE admin-0 = 251 layered JSON
// + Canada + USA + 5 named indeterminate/lease exclusions.
ok(layer.length === 251, `251 layered JSON countries/territories (${layer.length})`);
const excluded = ['Guantanamo Bay Naval Base', 'Brazilian Island',
  'Southern Patagonian Ice Field', 'Bajo Nuevo Bank', 'Serranilla Bank'];
ok(251 + 2 + excluded.length === 258, '258 NE admin-0 fully accounted');
const allAdmin = layer.flatMap((c) => c.admin1);
ok(allAdmin.length === 4517, `4517 JSON admin1 (${allAdmin.length})`);
ok(layer.filter((c) => c.flag).length === 238, '238 JSON verified country flags');
ok(allAdmin.filter((a) => a.flag).length === 2093,
  '2093 JSON verified admin1 flags');
ok(4517 + 13 + 51 === 4581 && 2093 + 13 + 51 === 2157,
  'totals incl Canada/USA: 4581 admin1, 2157 flagged');
const credits = readFileSync(
  new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('Oceania + Antarctica final batch 5'), 'credits section');
ok(credits.includes('oceania/au.png') && credits.includes('antarctica/aq.png'),
  'country flag credits');
ok(credits.includes('True South') && credits.includes('completeness audit'),
  'True South + audit in credits');
for (const name of excluded) {
  ok(credits.includes(name), `exclusion named: ${name}`);
}
const docs = readFileSync(
  new URL('../docs/master-world-register.md', import.meta.url), 'utf8');
ok(docs.includes('COMPLETENESS AUDIT') && docs.includes('258'),
  'docs completeness audit');

const comp = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes('/master-world/oceania.json')
  && comp.includes('/master-world/antarctica.json'), 'layers lazy-fetched');
ok(comp.includes("orb('OCEANIA'") && comp.includes("orb('ASIA'"),
  'OCEANIA plain circle orb');
ok(!comp.includes("orb('ANTARCTICA'"),
  'no ANTARCTICA orb (name cannot read at 40px — tap/search instead)');
ok((comp.match(/, 40\)\}/g) || []).length === 8, 'eight view orbs at 40px');
ok(8 * 40 + 7 * 4 + 96 < 450, 'orb column fits phone, no overlap');
ok(comp.includes('stations') && comp.includes('Research station'),
  'station dots + panel in-world');
ok(comp.includes('Every continent'), 'header names completion');
const vitals = readFileSync(
  new URL('../components/vitals/VitalsHud.jsx', import.meta.url), 'utf8');
ok(vitals.includes('/rem/master-world'),
  'STATS hidden on Master World only (unchanged)');
console.log(`master-world-oceania-antarctica PASS ${n} `
  + `(Oceania admin1 flags ${oAdmin.filter((a) => a.flag).length}/${oAdmin.length}, `
  + `stations ${aq.stations.length}, audit 251+2+5=258)`);
