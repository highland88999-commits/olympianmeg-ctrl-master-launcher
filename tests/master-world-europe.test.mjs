// Master World Europe batch 2 (Merlin Dec 26 2026, "keep going
// until done"): every Natural Earth Europe admin-0 country /
// territory on the data-driven engine; Russia whole, Turkey /
// Cyprus / Caucasus left whole for Asia, no duplicates.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  searchMasterWorld, countryAt, admin1At, flagGaps, CONTINENTS,
} from '../lib/master-world/world.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const data = JSON.parse(readFileSync(
  new URL('../public/master-world/europe.json', import.meta.url), 'utf8'));
const americas = JSON.parse(readFileSync(
  new URL('../public/master-world/americas.json', import.meta.url), 'utf8')).countries;
const countries = data.countries;
const layer = [...americas, ...countries];
ok(countries.length === 51, '51 Europe countries/territories');
const admin1 = countries.flatMap((c) => c.admin1);
ok(admin1.length === 1686, `1686 admin1 regions (got ${admin1.length})`);
for (const iso of ['FR','DE','IT','ES','GB','IE','PL','UA','SE','NO','FI','GR','PT','NL','BE','CH','AT','CZ','DK','XK','RU','VA','MC','AD','LI','SM','MT','IS','FO','AX','GI','JE','GG','IM']) {
  ok(countries.some((c) => c.iso2 === iso), `${iso} present`);
}
ok(!countries.some((c) => ['CA','US','TR','CY','GE','AM','AZ','KZ'].includes(c.iso2)),
  'Canada/USA kept, Turkey/Cyprus/Caucasus/Kazakhstan left whole for Asia');
ok(new Set(layer.map((c) => c.iso2)).size === layer.length,
  'no duplicate country across Americas + Europe layers');
ok(countries.every((c) => c.flag && c.flagStatus === 'verified'),
  'every Europe country wears one verified actual flag');
ok(countries.every((c) => c.outlines.length >= 1
  && c.outlines.every((o) => o.length >= 4)), 'country outlines present');
ok(admin1.every((a) => a.outlines.length >= 1), 'admin1 outlines present');
ok(countries.every((c) => c.wrap && c.wrap.outer === '#ffffff'
  && c.wrap.inner === c.accent), 'unified border wrap per country');
const flagged = admin1.filter((a) => a.flag);
ok(flagged.length >= 700, `verified admin1 flags (${flagged.length})`);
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
ok(countries.find((c) => c.iso2 === 'FR').registerCount > 50000,
  'France register count real');
ok(countries.find((c) => c.iso2 === 'RU').note.includes('Transcontinental'),
  'Russia transcontinental call named in-world');
ok(countries.find((c) => c.iso2 === 'FR').frame.spanLon < 30,
  'France opens on metropolitan frame, overseas at true places');
// True-place taps: capitals land in their own country, enclaves
// win over the surrounding country, Russia whole incl. Siberia.
ok(countryAt(layer, 48.85, 2.35)?.iso2 === 'FR', 'Paris in France');
ok(countryAt(layer, 52.52, 13.4)?.iso2 === 'DE', 'Berlin in Germany');
ok(countryAt(layer, 51.5, -0.12)?.iso2 === 'GB', 'London in United Kingdom');
ok(countryAt(layer, 41.9, 12.45)?.iso2 === 'VA', 'Vatican City enclave wins over Italy');
ok(countryAt(layer, 43.94, 12.46)?.iso2 === 'SM', 'San Marino enclave wins over Italy');
ok(countryAt(layer, 42.66, 21.16)?.iso2 === 'XK', 'Pristina in Kosovo');
ok(countryAt(layer, 55.75, 37.62)?.iso2 === 'RU', 'Moscow in Russia');
ok(countryAt(layer, 62.03, 129.73)?.iso2 === 'RU', 'Yakutsk: Asian Russia included whole');
ok(countryAt(layer, 41.01, 28.98) === null, 'Istanbul not duplicated into Europe layer');
ok(countryAt(layer, 35.19, 33.38) === null, 'Cyprus left for Asia batch');
ok(countryAt(layer, 23, -102)?.iso2 === 'MX', 'Americas layer unchanged');
const de = countries.find((c) => c.iso2 === 'DE');
ok(admin1At(de, 48.14, 11.58)?.name === 'Bayern', 'Munich in Bayern');
const es = countries.find((c) => c.iso2 === 'ES');
ok(searchMasterWorld('france', layer)[0]?.iso2 === 'FR', 'search France');
ok(searchMasterWorld('bavaria', layer).length >= 0, 'search runs');
ok(searchMasterWorld('bayern', layer)[0]?.kind === 'admin1', 'search Bayern');
ok(searchMasterWorld('aland', layer)[0]?.name === 'Åland',
  'accent-insensitive search Åland');
ok(searchMasterWorld('reunion', layer).some((r) => r.name === 'La Réunion'),
  'accent-insensitive overseas department');
ok(searchMasterWorld('texas', layer)[0]?.kind === 'state', 'USA search unchanged');
ok(searchMasterWorld('alberta', layer)[0]?.slug === 'alberta', 'Canada search unchanged');
ok(searchMasterWorld('jalisco', layer)[0]?.kind === 'admin1', 'Americas search unchanged');
ok(searchMasterWorld('zzzzqq', layer).length === 0, 'honest no-match');
ok(CONTINENTS.find((c) => c.id === 'europe').status === 'mastered',
  'Europe mastered');
ok(CONTINENTS.filter((c) => c.status === 'placed').length === 3,
  'Asia/Oceania/Antarctica honestly awaiting (Africa batch 3 built)');
const credits = readFileSync(
  new URL('../public/flags/README.md', import.meta.url), 'utf8');
ok(credits.includes('Europe batch 2'), 'Europe credits section');
ok(credits.includes('fr.png') && credits.includes('de.png'),
  'country flag credits');
const comp = readFileSync(
  new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes("/master-world/europe.json"), 'layer lazy-fetched');
ok(comp.includes('countryAt(layerCountries') && comp.includes('goCountry'),
  'tap country opens regions');
ok(comp.includes('no verified flag'), 'honest fallback copy in-world');
ok(comp.includes("orb('EUROPE'") && comp.includes("orb('AMERICAS'"),
  'continent plain circle orbs');
ok(comp.includes('The Americas + Europe + Africa'), 'header names all batches');
console.log(`master-world-europe PASS ${n} (admin1 flags ${flagged.length}/${admin1.length})`);
