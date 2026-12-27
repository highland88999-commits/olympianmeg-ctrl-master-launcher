// Master World (Merlin Dec 25 2026): all continents placed,
// Canada's 13 built province/territory worlds fitted where they
// geographically go in one shared frame — perfect fit proof.
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import {
  CONTINENTS, CANADA, CANADA_PROVINCES, SHARED_BORDERS,
  MASTER_ORIGIN, project, provinceAt, continentAt,
  CANADA_WRAP, CANADA_BORDER_WRAP, MASTER_WORLD_MODES,
  DEFAULT_MASTER_WORLD_MODE, modeAllowsRoam, modeAllowsPick,
} from '../lib/master-world/world.js';
import { latLonToMetres } from '../lib/provinces/true-size.js';

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; };

// All seven continents on the master world.
ok(CONTINENTS.length === 7, 'seven continents');
for (const name of ['North America', 'South America', 'Africa', 'Europe', 'Asia', 'Oceania', 'Antarctica']) {
  ok(CONTINENTS.some((c) => c.name === name), `${name} placed`);
}
ok(CONTINENTS.find((c) => c.id === 'north-america').status === 'mastered', 'North America mastered');
ok(CONTINENTS.filter((c) => c.status === 'placed').length === 2, 'others honestly placed, not faked built (Europe+Africa+Asia built)');

// All 13 provinces/territories fitted, each with its built world.
ok(CANADA_PROVINCES.length === 13, '13 provinces and territories');
for (const p of CANADA_PROVINCES) {
  ok(existsSync(new URL(`../app/${p.slug}/page.jsx`, import.meta.url)), `${p.slug} world exists`);
  ok(existsSync(new URL(`../lib/${p.slug}/true-size.js`, import.meta.url)), `${p.slug} true-size exists`);
  ok(p.registerCount > 0, `${p.name} register carried`);
  // Fitted inside Canada's true bounds — nothing placed outside.
  ok(p.bounds.latMin >= CANADA.bounds.latMin - 0.01
    && p.bounds.latMax <= CANADA.bounds.latMax + 0.01
    && p.bounds.lonMin >= CANADA.bounds.lonMin - 0.01
    && p.bounds.lonMax <= CANADA.bounds.lonMax + 0.01, `${p.name} inside Canada bounds`);
}
ok(CANADA.registerTotal === 3443, `register total 3443 got ${CANADA.registerTotal}`);

// Perfect fit: shared borders are the same coordinate both sides.
for (const b of SHARED_BORDERS) {
  const a = CANADA_PROVINCES.find((p) => p.slug === b.a);
  const c = CANADA_PROVINCES.find((p) => p.slug === b.b);
  const idx = b.line === 'lon' ? 1 : 0;
  ok(a.outline.some((o) => o[idx] === b.at), `${b.a} touches ${b.line} ${b.at}`);
  ok(c.outline.some((o) => o[idx] === b.at), `${b.b} touches ${b.line} ${b.at}`);
}
// West-to-east order is geographic: BC < AB < SK < MB < ON < QC < Atlantic.
const centreLon = (slug) => {
  const p = CANADA_PROVINCES.find((x) => x.slug === slug);
  return (p.bounds.lonMin + p.bounds.lonMax) / 2;
};
const order = ['british-columbia', 'alberta', 'saskatchewan', 'manitoba', 'ontario', 'quebec', 'new-brunswick'];
for (let i = 1; i < order.length; i++) {
  ok(centreLon(order[i]) > centreLon(order[i - 1]), `${order[i]} east of ${order[i - 1]}`);
}
// Territories sit north of the provinces, on/over the 60th.
for (const slug of ['yukon', 'northwest-territories', 'nunavut']) {
  const p = CANADA_PROVINCES.find((x) => x.slug === slug);
  ok(p.bounds.latMax > 65, `${p.name} reaches the Arctic`);
}

// One shared frame: master projection IS the province law.
const edmonton = project(53.5461, -113.4938);
const direct = latLonToMetres(53.5461, -113.4938, MASTER_ORIGIN);
ok(edmonton.x === direct.x && edmonton.z === direct.z, 'same lat/lon law as province worlds');
ok(project(49, -123).x < project(49, -95).x, 'west is west in the frame');
ok(project(60, -110).z < project(49, -110).z, 'north is north in the frame');

// True positions land in the right fitted province.
ok(provinceAt(53.55, -113.49)?.slug === 'alberta', 'Edmonton in Alberta');
ok(provinceAt(49.28, -123.12)?.slug === 'british-columbia', 'Vancouver in B.C.');
ok(provinceAt(43.65, -79.38)?.slug === 'ontario', 'Toronto in Ontario');
ok(provinceAt(45.5, -73.57)?.slug === 'quebec', 'Montreal in Quebec');
ok(provinceAt(60.72, -135.05)?.slug === 'yukon', 'Whitehorse in Yukon');
ok(provinceAt(44.65, -63.57)?.slug === 'nova-scotia', 'Halifax in Nova Scotia');
ok(continentAt(53.55, -113.49)?.id === 'north-america', 'Edmonton on North America');
ok(continentAt(-25, 134)?.id === 'oceania', 'Australia on Oceania');

// Page wiring: nested under /rem (no new realm floor while Merlin
// sorts), plain circle orbs, honest placed-continent copy.
const page = readFileSync(new URL('../app/rem/master-world/page.jsx', import.meta.url), 'utf8');
ok(page.includes('MasterWorld'), 'page renders master world');
const comp = readFileSync(new URL('../components/master-world/MasterWorld.jsx', import.meta.url), 'utf8');
ok(comp.includes("borderRadius: '50%'"), 'plain circle orbs');
ok(comp.includes('layering in'), 'honest continent status copy');
ok(comp.includes('selected.route'), 'tap province enters its world');
ok(!/coming soon/i.test(comp), 'no coming-soon copy');


// Canada-first (Dec 26): actual flag graphics + unified border,
// Free Roam default / Navigation toggle, other countries not built.
ok(CANADA_WRAP.red === '#d80621' && CANADA_WRAP.white === '#ffffff', 'Canada red/white wrap');
ok(/actual flag/.test(CANADA_WRAP.label) && /one flag per country/.test(CANADA_WRAP.label),
  'actual flag graphic, one per country (Dec 26 18:40)');
ok(CANADA_BORDER_WRAP.outer === '#ffffff' && CANADA_BORDER_WRAP.inner === CANADA_WRAP.red,
  'unified white-and-red border wrap');
ok(DEFAULT_MASTER_WORLD_MODE === 'free-roam', 'Free Roam is the default');
ok(MASTER_WORLD_MODES.map((m) => m.label).join('/') === 'FREE ROAM/NAVIGATION', 'toggle labels');
ok(modeAllowsRoam('free-roam') && !modeAllowsPick('free-roam'), 'Free Roam roams, picks nothing');
ok(modeAllowsPick('navigation') && !modeAllowsRoam('navigation'), 'Navigation picks, framing locked');
ok(comp.includes('MASTER_WORLD_MODES.map'), 'plain orb toggle rendered');
ok(comp.includes("right: 12, bottom: 96"), 'toggle column clear of left orbs/panel');
ok(comp.includes('CANADA_WRAP') && comp.includes('CANADA_BORDER_WRAP'), 'wrap + border painted');
ok(comp.includes('paintFlag') && comp.includes('CANADA_OUTLINE'),
  'actual flag painted clipped in shape, country then provinces');
ok(!comp.includes('flag-inspired') && !comp.includes('mapleMotif'),
  'inspired motif retired, real flags only');
ok(!comp.includes('radial-gradient'), 'plain orbs: no gradient/glow');
ok(comp.includes('The Americas'), 'Americas header');
ok(comp.includes('awaiting R.E.M. build'), 'other continents awaiting label');
ok(comp.includes('Other continents are registered'), 'honest registered-rest copy');
ok(comp.includes('pinchRef'), 'Free Roam pinch zoom wired');
ok(comp.includes('modeAllowsPick(travelMode)'), 'pick gated to Navigation');

console.log(`master-world PASS ${n}`);
