// Master World Canada-first layer (Merlin Dec 26 18:40): one
// actual flag graphic per country, province/territory flags on
// opening Canada, provinces injected at their true places with
// ENTER to the existing worlds, STATS hidden in Master World
// only, genuine search, tunnel arc barrier removed (no-barrier
// law), six Floor Directory orb wraps good + distinct.
import assert from 'node:assert';
import { readFileSync, existsSync, statSync } from 'node:fs';
import {
  CANADA, CANADA_OUTLINE, CANADA_PROVINCES, canadaAt,
  searchMasterWorld, provinceAt,
} from '../lib/master-world/world.js';
import { isWallHitName } from '../lib/skyscraper/movement.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Actual flag files: Canada + all 13, real PNGs, credited.
ok(CANADA.flag === '/flags/canada.png', 'Canada flag graphic');
for (const src of [CANADA.flag, ...CANADA_PROVINCES.map((p) => p.flag)]) {
  const f = new URL('../public' + src, import.meta.url);
  ok(existsSync(f) && statSync(f).size > 2000, `${src} actual flag file present`);
  const head = readFileSync(f).subarray(0, 4);
  ok(head[0] === 0x89 && head[1] === 0x50, `${src} is a real PNG`);
}
const credits = read('public/flags/README.md');
ok(/Wikimedia Commons/.test(credits) && (credits.match(/Public domain/g) || []).length >= 14,
  'every flag sourced + public-domain licence noted');
ok(new Set(CANADA_PROVINCES.map((p) => p.flag)).size === 13,
  '13 distinct province/territory flags, none shared/faked');

// Provinces injected into their places: existing worlds, ENTER.
for (const p of CANADA_PROVINCES) {
  ok(existsSync(new URL(`../app/${p.slug}/page.jsx`, import.meta.url)),
    `${p.name} existing world route ${p.route}`);
}
ok(canadaAt(53.55, -113.49) && canadaAt(60.72, -135.05), 'Canada hit at Edmonton/Whitehorse');
ok(!canadaAt(40.7, -74) && !canadaAt(-25, 134), 'not Canada at NYC/Sydney');
ok(CANADA_OUTLINE.length > 30, 'Canada outline for country flag clip');
ok(provinceAt(53.55, -113.49).flag === '/flags/alberta.png',
  'tapped province wears its own flag');

// Genuine search: real places only, honest no-match.
ok(searchMasterWorld('').length === 0, 'empty query, no fake results');
ok(searchMasterWorld('zzzzqq').length === 0, 'honest no-match');
ok(searchMasterWorld('alberta')[0].slug === 'alberta', 'province by name');
ok(searchMasterWorld('AlB')[0].slug === 'alberta', 'case-insensitive prefix');
ok(searchMasterWorld('quebec')[0].slug === 'quebec', 'Quebec found');
ok(searchMasterWorld('montréal')[0].slug === 'quebec', 'spawn city, accent-insensitive');
ok(searchMasterWorld('canada')[0].kind === 'country', 'Canada the country first');
ok(searchMasterWorld('africa')[0].kind === 'continent', 'continent found');
const ab = searchMasterWorld('alberta')[0];
ok(ab.route === '/alberta' && ab.flag === '/flags/alberta.png'
  && Math.abs(ab.lat - 54.5) < 0.1 && ab.spanLon >= 30,
  'result centres/highlights + ENTER route + flag');
ok(searchMasterWorld('new').every((r) => /new/i.test(r.name + ' ' + r.detail)),
  'only real New* places returned (incl. spawn New Orleans, batch 6)');

// Component wiring: flags, click-Canada, search bar, no overlap.
const comp = read('components/master-world/MasterWorld.jsx');
ok(comp.includes('paintFlag(CANADA_OUTLINE, CANADA.flag'),
  'world view: one actual flag on Canada');
ok(comp.includes('paintFlag(p.outline, p.flag'),
  'Canada view: province flags in their places');
ok(comp.includes("canadaAt(lat, lon)") && comp.includes("goView('canada')"),
  'clicking Canada opens province flags');
ok(comp.includes('searchMasterWorld(query, layerCountries)') && comp.includes('pickResult'),
  'search bar genuinely wired');
ok(comp.includes('Nothing by that name on the Master World'),
  'honest no-match copy');
ok(comp.includes("width: 'min(400px, calc(100vw - 32px))'"),
  'search bar phone-fit, clear of orbs/panel');
ok(comp.includes('selected.route') && comp.includes('>ENTER</a>'),
  'ENTER into existing province world');
ok(!/coming soon/i.test(comp), 'no coming-soon copy');

// STATS hidden in Master World ONLY.
const hud = read('components/vitals/VitalsHud.jsx');
ok(hud.includes("'/rem/master-world',"), 'STATS hidden on Master World route');
ok(!hud.includes("'/rem',") && !hud.includes("'/rem/'"),
  'rest of /rem untouched — not global');
ok(hud.includes('pathname === p || pathname.startsWith(`${p}/`)'),
  'exact-route prefix law, other realms keep STATS');

// Tunnel arc barrier gone (no-barrier law), visuals kept.
const ext = read('app/skyscraper/components/Exterior.jsx');
ok(ext.includes('name="IGNORE_TunnelArc"'), 'tunnel arc visual, never a wall');
ok((ext.match(/IGNORE_TunnelRail/g) || []).length === 2, 'guide rails never walls');
ok(ext.includes('torusGeometry args={[13, 0.35, 10, 48]}'), 'arc visual kept');
ok(read('app/skyscraper/components/SignText.jsx').includes('name="IGNORE_SignPlate"'),
  'sign plates never walls (INSIDE LANE sign stopped Neo)');
const eng = read('app/skyscraper/components/NexusEngine.jsx');
ok(eng.includes("if (objName.startsWith('DRIVE_Tunnel')) return false;"),
  'tunnel shell never a wall, both ways');
ok(!isWallHitName('IGNORE_TunnelArc') && !isWallHitName('IGNORE_SignPlate')
  && !isWallHitName('DRIVE_Tunnel'), 'wall law passes arc/sign/shell');

// Six directory orbs: good distinct wraps in plain circles.
const dir = read('app/skyscraper/components/FloorDirectory.jsx');
for (const face of ['fn="home"', 'fn="back-to-hub"',
  'art="/concourse-icons/portals.webp"', 'art="/concourse-icons/radio.webp"',
  'art="/concourse-icons/settings.webp"', 'art="/flags/canada.png"']) {
  ok(dir.includes(face), `directory orb wrap ${face}`);
}
ok(!dir.includes('fn="orbit" accent="#ff453a"'), 'MASTER no longer shares HUB face');
for (const l of ['GROUND', 'HUB', 'CONCOURSE', 'MUSIC', 'SETTINGS', 'MASTER']) {
  ok(dir.includes(`<OrbLabel>${l}</OrbLabel>`), `${l} label readable`);
}
ok((dir.match(/size=\{46\}/g) || []).length === 6, 'six plain 46px circle orbs');
for (const f of ['public/concourse-icons/portals.webp',
  'public/concourse-icons/radio.webp', 'public/concourse-icons/settings.webp',
  'public/images/shadow-realm/ui/tron-home.webp',
  'public/images/shadow-realm/ui/tron-back-to-hub.webp']) {
  ok(existsSync(new URL('../' + f, import.meta.url)), `${f} wrap art exists`);
}

console.log(`master-world-flags-dec26 PASS ${n}`);
