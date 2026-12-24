// Tornado 3D speed-bike world pins (Merlin Dec 23 2026).
import { readFileSync, existsSync } from 'node:fs';
import {
  WORLD_R, CAPTURE_R, PULL_R, TORNADO_WRAPS, mulberry32, createTornadoes,
  stepTornado, createBike, stepBike, windOnBike, pickRandomWorld,
  randomWorldRoutes, NON_WORLD,
} from '../lib/tornado/game.js';
import { REALM_ROUTES } from '../lib/skyscraper/realm-routes.js';

let pass = 0; let fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log('FAIL', name); } };

const rng = mulberry32(42);
const tornadoes = createTornadoes(rng);
ok('five tornadoes', tornadoes.length === 5);
ok('spawn inside plains, clear of rider start', tornadoes.every((t) => Math.hypot(t.x, t.z) < WORLD_R && Math.hypot(t.x, t.z - 60) > 60));
for (let i = 0; i < 3600; i++) for (const t of tornadoes) stepTornado(t, 1 / 30, i / 30);
ok('tornadoes roam but stay on the plains', tornadoes.every((t) => Math.hypot(t.x, t.z) < WORLD_R + 40));

const bike = createBike();
for (let i = 0; i < 600; i++) stepBike(bike, { throttle: 1, steer: 0, boost: false }, 1 / 60);
ok('bike reaches speed', bike.speed > 30);
const boosted = createBike();
for (let i = 0; i < 900; i++) stepBike(boosted, { throttle: 1, steer: 0, boost: true }, 1 / 60);
ok('boost beats top speed', boosted.speed > bike.speed);
const turning = createBike(); turning.speed = 25;
const h0 = turning.heading;
for (let i = 0; i < 60; i++) stepBike(turning, { throttle: 0, steer: 1, boost: false }, 1 / 60);
ok('steering turns and leans', turning.heading > h0 && turning.lean > 0.2);

const calm = createBike();
ok('no capture far away', windOnBike(calm, [{ x: 300, z: 300 }], 1 / 60).captured === null);
const caught = createBike();
ok('capture inside funnel', windOnBike(caught, [{ x: caught.x + CAPTURE_R - 2, z: caught.z }], 1 / 60).captured !== null);
const dragged = createBike();
const before = Math.hypot(dragged.x, dragged.z);
windOnBike(dragged, [{ x: dragged.x + PULL_R - 6, z: dragged.z }], 0.5);
ok('wind drags bike toward funnel', dragged.x > 0.1 && Math.hypot(dragged.x, dragged.z) !== before);

const pool = randomWorldRoutes();
ok('random pool is real realms', pool.every((r) => REALM_ROUTES.includes(r)));
ok('random pool excludes tornado + non-worlds', !pool.includes('tornado') && pool.every((r) => !NON_WORLD.has(r)));
ok('random pool is large', pool.length > 200);
const seen = new Set();
const r2 = mulberry32(7);
for (let i = 0; i < 400; i++) seen.add(pickRandomWorld(r2).key);
ok('random picks vary and never land on tornado', seen.size > 100 && !seen.has('tornado'));
ok('destination has a title', pickRandomWorld(mulberry32(1)).title.length > 2);

for (const [name, file] of Object.entries(TORNADO_WRAPS)) {
  ok(`wrap ${name} exists`, existsSync(new URL(`../public${file}`, import.meta.url)));
}
const page = readFileSync(new URL('../app/tornado/page.jsx', import.meta.url), 'utf8');
ok('3D scene, speed bike GLB', page.includes('THREE.WebGLRenderer') && page.includes('/models/earth2/speed-bike.glb'));
ok('transportation system wired', page.includes('PortalSuckOverlay') && page.includes('PortalEnterOverlay') && page.includes('pickRandomWorld'));
ok('wraps mirrored every edge', page.includes('MirroredRepeatWrapping'));
ok('no bare flat standard materials', !/MeshStandardMaterial\(\{\s*(color|roughness)/.test(page));
ok('fullscreen on ride, circle orbs', page.includes('requestFullscreen') && page.includes('OrbButton'));
ok('old 2D simulator gone', !page.includes('STORM SIMULATOR') && !page.includes("from \"./engine\""));

console.log(`tornado tests: PASS ${pass} FAIL ${fail}`);
if (fail) process.exit(1);
