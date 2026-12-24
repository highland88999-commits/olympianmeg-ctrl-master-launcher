// tests/nova-laser-salvage.test.mjs — NOVA laser + planet salvage law
// (Merlin, Dec 23 2026): FIRE orb shoots lasers, one hit blows a planet
// up, the wreck leaves a pile of Mars-2 materials, every part wrapped.
// Run: node tests/nova-laser-salvage.test.mjs (from the repo root).
import { readFileSync, existsSync } from 'fs';
import {
  PLANETS,
  planetsIn,
  planetByKey,
  salvageForPlanet,
  salvageTotal,
  raySphereHit,
  laserTarget,
  laserEndPoint,
  headingOf,
  dist3,
  wormholesIn,
  SECTOR_SPAWN,
  GIFT_POS,
  LASER_RANGE,
} from '../lib/nova-flight.js';
import { NOVA_WRAPS } from '../lib/nova-wraps.js';

let pass = 0;
let fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.error('FAIL', name); }
}

// --- planets stand in every sector, clear of spawn/portal/gift ---
for (const sector of ['shallows', 'gift-drift', 'spiral-reach']) {
  ok(planetsIn(sector).length === 3, `${sector} has 3 planets`);
}
ok(PLANETS.length === 9, 'nine planets total');
for (const p of PLANETS) {
  ok(existsSync(new URL(`../public${p.wrap}`, import.meta.url)), `${p.key} wrap exists ${p.wrap}`);
  if (p.ringWrap) ok(existsSync(new URL(`../public${p.ringWrap}`, import.meta.url)), `${p.key} ring wrap exists`);
  ok(dist3(p.pos, SECTOR_SPAWN[p.sector]) > p.radius + 25, `${p.key} clear of spawn`);
  for (const w of wormholesIn(p.sector)) {
    ok(dist3(p.pos, w.pos) > p.radius + w.radius + 8, `${p.key} clear of wormhole ${w.id}`);
  }
}
ok(dist3(planetByKey('mars-echo').pos, GIFT_POS) > 40, 'mars-echo clear of THE GIFT');

// --- salvage amount: volume-scaled, Mars-2 split, exact totals ---
const table = [[6, 27], [7, 43], [8, 64], [9, 91], [10, 125], [11, 166], [12, 216]];
for (const [r, total] of table) {
  const yields = salvageForPlanet({ radius: r });
  ok(salvageTotal(yields) === total, `r${r} planet yields ${total} units`);
  ok(
    yields.map((y) => y.id).join(',') === 'iron-ore,silicon,titanium-ore,water-ice',
    `r${r} yields the four Mars-2 materials`
  );
  const iron = yields.find((y) => y.id === 'iron-ore').qty;
  ok(iron >= total * 0.35 && iron <= total * 0.45, `r${r} iron share ~40%`);
}
ok(salvageForPlanet(null).length === 0, 'no planet, no salvage');

// --- ray / laser targeting ---
const origin = { x: 0, y: 0, z: 30 };
const vesta = planetByKey('vesta-prime');
const toVesta = { x: vesta.pos.x - origin.x, y: vesta.pos.y - origin.y, z: vesta.pos.z - origin.z };
ok(raySphereHit(origin, toVesta, vesta.pos, vesta.radius, LASER_RANGE) > 0, 'ray hits vesta dead-on');
ok(raySphereHit(origin, { x: 0, y: 1, z: 0 }, vesta.pos, vesta.radius, LASER_RANGE) === null, 'ray straight up misses');
ok(raySphereHit(origin, toVesta, vesta.pos, vesta.radius, 10) === null, 'out of range misses');

const hit = laserTarget(origin, toVesta, 'shallows', null);
ok(hit && hit.planet.key === 'vesta-prime', 'laserTarget picks vesta');
const dead = laserTarget(origin, toVesta, 'shallows', new Set(['mercury-drift', 'venus-veil']));
ok(!dead || dead.planet.key !== 'vesta-prime', 'blown planet cannot be hit again');
const skyward = laserTarget(origin, headingOf(0, 1.1), 'shallows', null);
ok(skyward === null, 'firing at empty sky hits nothing');
// Aim assist: a shot a few degrees off the centre still lands.
const offBy = { x: toVesta.x + 6, y: toVesta.y, z: toVesta.z };
const assist = laserTarget(origin, offBy, 'shallows', null);
ok(assist && assist.planet.key === 'vesta-prime', 'aim assist lands a near shot');
const end = laserEndPoint(origin, { x: 0, y: 0, z: -1 }, null);
ok(end.z === origin.z - LASER_RANGE, 'miss beam runs to full range');

// --- every wrap file exists ---
for (const [key, path] of Object.entries(NOVA_WRAPS)) {
  ok(existsSync(new URL(`../public${path}`, import.meta.url)), `wrap ${key} exists ${path}`);
}

// --- source pins: fire orb, crash fix, backpack credit, wrapped mats ---
const page = readFileSync(new URL('../app/nova/page.jsx', import.meta.url), 'utf8');
ok(page.includes('aria-label="Fire laser"'), 'FIRE orb on the page');
ok(page.includes('snapCamRef={snapCamRef}'), 'snapCamRef passed (flight crash fixed)');
ok(page.includes("materialItemFor(y.id, y.qty, 'nova-planet-salvage')"), 'salvage credits backpack as Mars-2 materials');
ok(page.includes('updateBackpack'), 'salvage uses the real backpack store');
ok(page.includes('PLANET_RESPAWN_MS'), 'planets reform after respawn window');

const hook = readFileSync(new URL('../components/nova/useNovaWrap.js', import.meta.url), 'utf8');
ok(hook.includes('MirroredRepeatWrapping'), 'wraps mirrored in every edge');

function bareMaterials(rel) {
  const src = readFileSync(new URL(rel, import.meta.url), 'utf8');
  const tags = src.match(/<mesh(?:Standard|Basic|Physical)Material[\s\S]*?\/>|<pointsMaterial[\s\S]*?\/>|<spriteMaterial[\s\S]*?\/>/g) || [];
  return tags.filter((t) => !t.includes('map='));
}
for (const rel of [
  '../components/nova/DeepSpace.jsx',
  '../components/nova/TronBikes.jsx',
  '../components/nova/TronRider.jsx',
  '../app/nova/page.jsx',
]) {
  const bare = bareMaterials(rel);
  ok(bare.length === 0, `${rel} zero bare materials${bare.length ? ': ' + bare[0].slice(0, 80) : ''}`);
}

console.log(`nova-laser-salvage: PASS ${pass} FAIL ${fail}`);
if (fail) process.exit(1);
