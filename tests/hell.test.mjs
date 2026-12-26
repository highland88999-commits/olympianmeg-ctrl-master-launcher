// tests/hell.test.mjs — HELL base shell: layout math +
// static audits of the page and the 3D scene.
// Run: node tests/hell.test.mjs   (from the repo root)
// NOTE: registries are merged by the coordinator after the build, so
// this file deliberately does NOT assert registry membership.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  WORLD_RADIUS,
  SPAWN,
  DESCENT_PORTAL,
  RIVER,
  GATES,
  PIT,
  REGIONS,
  PORTALS,
  PORTAL_TRIGGER_RADIUS,
  TORCH_COLORS,
  TORCH_LIGHT,
  TORCH_LIGHT_BUDGET,
  forward,
  makeTorches,
  right,
  stepBlockedByRiver,
  stepPosition,
  regionAt,
  nearestPortal,
  makeWorld,
} from '../lib/hell/world.js';

const pageSrc = readFileSync('app/hell/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/hell/world3d.js', 'utf8');

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// --- layout constants ------------------------------------------------------

test('world radius and spawn are sane', () => {
  assert.equal(WORLD_RADIUS, 380);
  assert.deepEqual({ x: SPAWN.x, z: SPAWN.z }, { x: 0, z: 160 });
  assert.equal(SPAWN.yaw, 0, 'spawn faces north (-Z) at yaw 0');
});

test('the Descent is a real portal object, Christian hell (not just a spawn)', () => {
  assert.equal(DESCENT_PORTAL.id, 'descent-portal');
  assert.equal(DESCENT_PORTAL.key, 'descent');
  assert.equal(DESCENT_PORTAL.name, 'The Descent');
  assert.equal(DESCENT_PORTAL.mythos, 'christian', 'this nether-realm is Christian hell');
  assert.deepEqual({ x: DESCENT_PORTAL.x, z: DESCENT_PORTAL.z }, { x: 0, z: 146 });
  assert.equal(DESCENT_PORTAL.radius, 4);
  // The player spawns 14m south of the portal, facing north through it.
  assert.equal(SPAWN.z - DESCENT_PORTAL.z, 14);
  assert.equal(SPAWN.x, DESCENT_PORTAL.x);
  assert.equal(SPAWN.yaw, 0);
  // The portal stands in the Descent region and clear of the first
  // torch station and the arch portals (it is not one of the arches).
  assert.equal(regionAt(DESCENT_PORTAL.x, DESCENT_PORTAL.z), 'The Descent');
  assert.ok(dist(DESCENT_PORTAL.x, DESCENT_PORTAL.z, 4, 140) > 5);
  assert.ok(!PORTALS.some((p) => p.key === DESCENT_PORTAL.key));
});

test('the mythos menu, portal gun, and higher-realms portal are NOT built', () => {
  // Next round only (plan file, "THE PORTAL SYSTEM"). The Descent
  // portal is the anchor they will attach to — nothing about them
  // exists in the base build.
  assert.ok(!/MythosChooser|PortalGun|HigherRealms/.test(pageSrc + sceneSrc));
  assert.ok(!pageSrc.includes('/mythos') && !sceneSrc.includes('/mythos'));
});

test('the Gates stand at the bridge, the landmark on the far bank', () => {
  assert.deepEqual({ x: GATES.x, z: GATES.z }, { x: 0, z: 70 });
  assert.deepEqual({ x: PIT.x, z: PIT.z }, { x: 0, z: -130 });
  assert.ok(GATES.z > RIVER.zMax, 'Gates are on the near (south) bank');
  assert.ok(PIT.z < RIVER.zMin, 'Landmark is on the far (north) bank');
});

test('6 portal arches, unique keys/routes/labels, all live routes', () => {
  assert.equal(PORTALS.length, 6); // Styx arch deleted Dec 26 with its realm
  const keys = new Set(PORTALS.map((p) => p.key));
  const routes = new Set(PORTALS.map((p) => p.route));
  assert.equal(keys.size, 6);
  assert.equal(routes.size, 6);
  for (const p of PORTALS) {
    assert.ok(p.label.length > 0, `${p.key} has a plain-words label`);
    assert.ok(p.route.startsWith('/'), `${p.key} route starts with /`);
    // The route's page must exist in the repo.
    const dir = `app${p.route}`;
    assert.ok(existsSync(dir), `${p.route} resolves to ${dir}`);
  }
  // Every world arches back to Hades, the first realm, and only to
  // routes that already exist — never to a sibling nether-realm.
  assert.ok(PORTALS.some((p) => p.route === '/nether-realm'), 'an arch leads home to Hades');
  // The Rider's arch (Merlin, Dec 5 ~19:44): /hell leads to the
  // Rider's world — east end of the arc.
  const rider = PORTALS.find((p) => p.key === 'ghost-rider');
  assert.ok(rider, 'an arch leads to the Rider');
  assert.equal(rider.route, '/ghost-rider');
  assert.equal(rider.label, 'The Rider');
  assert.ok(!PORTALS.some((p) => ['/hell', '/naraka', '/diyu', '/helheim', '/duat', '/yomi'].includes(p.route)),
    'no arch to a sibling nether-realm');
});

test('portal arc rings the plaza on the far bank', () => {
  for (const p of PORTALS) {
    assert.ok(p.z < RIVER.zMin, `${p.key} is on the far bank`);
    assert.ok(dist(p.x, p.z, 0, 0) < WORLD_RADIUS, `${p.key} is inside the world`);
    // The five plaza arches sit ~55m from the landmark; the
    // Skyscraper Hub arch stands alone on the pit's far side.
    if (p.key !== 'skyscraper') {
      assert.ok(approx(dist(p.x, p.z, PIT.x, PIT.z), 55, 0.5),
        `${p.key} sits ~55m from the landmark`);
    }
  }
  for (let i = 0; i < PORTALS.length; i += 1) {
    for (let j = i + 1; j < PORTALS.length; j += 1) {
      assert.ok(dist(PORTALS[i].x, PORTALS[i].z, PORTALS[j].x, PORTALS[j].z) > 10,
        `${PORTALS[i].key} and ${PORTALS[j].key} are not on top of each other`);
    }
  }
});

test('Skyscraper Hub arch stands north of The Pit, clear and walkable', () => {
  // Merlin, Dec 22, 2026: a portal on the OTHER side of the pit.
  const hub = PORTALS.find((p) => p.key === 'skyscraper');
  assert.ok(hub, 'the Skyscraper Hub arch exists');
  assert.equal(hub.label, 'Skyscraper Hub');
  assert.equal(hub.route, '/skyscraper');
  assert.deepEqual({ x: hub.x, z: hub.z }, { x: 0, z: -168 });
  // Due north of the pit (the plaza arc is all south of it), clear
  // of the pit's 18m crater disc + 14m spike ring in the scene.
  assert.ok(hub.z < PIT.z, 'north of The Pit');
  assert.ok(dist(hub.x, hub.z, PIT.x, PIT.z) > 18 + PORTAL_TRIGGER_RADIUS,
    'standing in the arch never means standing in the pit');
  // The plaza arc hugs the pit (its east end, the Rider, sits just
  // past the pit's centre line); the hub arch alone stands well
  // clear on the far side.
  assert.ok(PORTALS.filter((p) => p.key !== 'skyscraper').every((p) => p.z > hub.z + 30),
    'no other arch stands on the far side');
  // On the Frozen Deep's southern ground (centre 0,-230 r80 reaches
  // z=-150) — walkable: the river is the only movement bar, and the
  // generic trigger finds it like every other arch.
  assert.equal(regionAt(hub.x, hub.z), 'The Frozen Deep');
  assert.equal(stepPosition(hub.x, hub.z + 10, 0, -10).blocked, false);
  assert.equal(nearestPortal(hub.x, hub.z)?.key, 'skyscraper');
  // No doorway graphic for this key: the scene's generic arch
  // rendering shows the plain glow disc, label readable.
  assert.ok(sceneSrc.includes('useArchTextures(PORTALS.map((p) => p.key))'));
  assert.ok(sceneSrc.includes('{p.label}'), 'arch label renders generically');
});

test('three regions, in the right corners', () => {
  assert.equal(REGIONS.length, 3);
  const byKey = Object.fromEntries(REGIONS.map((r) => [r.key, r]));
  assert.deepEqual([byKey['burning-plain'].x, byKey['burning-plain'].z], [-160, -70]);
  assert.deepEqual([byKey['lake-of-fire'].x, byKey['lake-of-fire'].z], [160, -70]);
  assert.deepEqual([byKey['frozen-deep'].x, byKey['frozen-deep'].z], [0, -230]);
  for (const r of REGIONS) assert.ok(r.line.length > 10, `${r.key} has a plain-English line`);
});

// --- movement math ---------------------------------------------------------

test('forward(0) is north, right(0) is east (three.js camera convention)', () => {
  const f = forward(0);
  assert.ok(approx(f.x, 0) && approx(f.z, -1));
  const r = right(0);
  assert.ok(approx(r.x, 1) && approx(r.z, 0));
  // A quarter turn left faces west.
  const f2 = forward(Math.PI / 2);
  assert.ok(approx(f2.x, -1) && approx(f2.z, 0));
});

test('the bridge is the only river crossing', () => {
  // Straight north up the middle crosses on the bridge.
  assert.equal(stepBlockedByRiver(0, 150, 0, -150), false);
  // Straight north 50m east of the bridge is blocked.
  assert.equal(stepBlockedByRiver(50, 150, 50, -150), true);
  assert.equal(stepBlockedByRiver(-50, 150, -50, -150), true);
  // Stepping into the water off the bridge is blocked.
  assert.equal(stepBlockedByRiver(50, 30, 50, 0), true);
  // Stepping onto the bridge itself is fine.
  assert.equal(stepBlockedByRiver(0, 30, 0, 0), false);
  // Walking along the south bank never touches the river.
  assert.equal(stepBlockedByRiver(0, 150, 100, 150), false);
});

test('stepPosition enforces the river, not the world edge (endless)', () => {
  const over = stepPosition(50, 30, 0, -60);
  assert.equal(over.blocked, true);
  assert.deepEqual({ x: over.x, z: over.z }, { x: 50, z: 30 });
  const free = stepPosition(0, 150, 0, -10);
  assert.equal(free.blocked, false);
  assert.ok(approx(free.z, 140));
  // ENDLESS (Merlin, Nov 18, 2026): a step past the old 380 m rim
  // lands where it lands — no clamp, no wall, no turn-back.
  const past = stepPosition(370, 100, 30, 0);
  assert.equal(past.blocked, false);
  assert.ok(approx(past.x, 400));
  assert.ok(approx(past.z, 100));
  const far = stepPosition(5000, 100, 100, 0);
  assert.equal(far.blocked, false);
  assert.ok(approx(far.x, 5100));
});

test('regionAt names every place in plain English', () => {
  assert.equal(regionAt(0, 150), 'The Descent');
  assert.equal(regionAt(0, 70), 'The Gates');
  assert.equal(regionAt(0, 0), 'The Phlegethon');
  assert.equal(regionAt(0, -130), 'The Pit');
  assert.equal(regionAt(-160, -70), 'The Burning Plain');
  assert.equal(regionAt(160, -70), 'The Lake of Fire');
  assert.equal(regionAt(0, -230), 'The Frozen Deep');
  assert.equal(regionAt(200, 200), 'Hell');
});

test('nearestPortal finds the arch you are standing in', () => {
  const first = PORTALS[0];
  assert.equal(nearestPortal(first.x, first.z)?.key, first.key);
  assert.equal(nearestPortal(0, 150), null);
  assert.equal(nearestPortal(0, -70, 1), null, '5m out, a 1m trigger finds nothing');
});

// --- set dressing ----------------------------------------------------------

test('makeWorld is deterministic per seed', () => {
  const a = makeWorld(1338);
  const b = makeWorld(1338);
  assert.deepEqual(a, b);
  const c = makeWorld(99);
  assert.notDeepEqual(a.lavaPools, c.lavaPools);
});

test('makeWorld dressing stays out of the river, plaza, and spawn', () => {
  const w = makeWorld(1338);
  assert.equal(w.lavaPools.length, 5);
  assert.equal(w.plainStones.length, 10);
  assert.equal(w.lakeFlames.length, 6);
  assert.equal(w.frozenSpikes.length, 5);
  assert.equal(w.shades.length, 18);
  for (const p of w.lavaPools) {
    assert.ok(Math.abs(p.z) > 30, 'lava pool clear of the river');
    assert.ok(dist(p.x, p.z, PIT.x, PIT.z) > 75, 'lava pool clear of the plaza');
    assert.ok(dist(p.x, p.z, SPAWN.x, SPAWN.z) > 40, 'lava pool clear of the spawn');
  }
  for (const s of w.plainStones) assert.ok(dist(s.x, s.z, -160, -70) < 70);
  for (const p of w.frozenSpikes) assert.ok(dist(p.x, p.z, 0, -230) < 80);
  // The east region's flames ring their own region (160,-70) at
  // radius ~34 — a centre/radius swap would scatter them to the
  // world edge (the Kur/Nav/Orun bug).
  for (const p of w.lakeFlames) assert.ok(approx(dist(p.x, p.z, 160, -70), 34, 0.5), 'lake flame rings the Lake of Fire');
});

// --- fire: real light, Earth 2 torch style ----------------------------------

test('makeTorches lights the route: 52 flames, 8 real lights', () => {
  // 52: every portal arch is flanked by 2 torches (Styx pair gone Dec 26) — the Rider's
  // arch (the sixth, Dec 5 ~19:44) and the Skyscraper Hub arch
  // (the seventh, Dec 22, 2026) each bring 2 more, both yellow,
  // both unlit, so the 8-light budget is unchanged.
  const torches = makeTorches();
  assert.equal(torches.length, 52);
  assert.equal(torches.filter((t) => t.hue === 'ember').length, 18);
  assert.equal(torches.filter((t) => t.hue === 'yellow').length, 34); // Styx arch pair gone Dec 26
  assert.equal(torches.filter((t) => t.lit).length, TORCH_LIGHT_BUDGET);
  assert.equal(TORCH_LIGHT_BUDGET, 8, '8 torch lights + 4 region lights = 12 total');
});

test('torch-post light mapping matches Earth 2 (intensity 10, distance 14)', () => {
  assert.equal(TORCH_LIGHT.intensity, 10);
  assert.equal(TORCH_LIGHT.distance, 14);
  assert.equal(TORCH_COLORS.yellow.light, 0xff9a3c);
  assert.notEqual(TORCH_COLORS.ember.light, TORCH_COLORS.yellow.light);
});

test('the Descent path is lined ember, both sides, spawn to Gates', () => {
  const path = makeTorches().filter((t) => t.place === 'descent');
  assert.equal(path.length, 10);
  assert.ok(path.every((t) => t.hue === 'ember'));
  assert.deepEqual([...new Set(path.map((t) => t.z))].sort((a, b) => a - b), [80, 95, 110, 125, 140]);
  assert.deepEqual([...new Set(path.map((t) => Math.abs(t.x)))], [4]);
});

test('every portal arch is flanked by two yellow torches', () => {
  const torches = makeTorches();
  for (const p of PORTALS) {
    const flanks = torches.filter((t) => t.place === 'arch' && Math.abs(t.x - p.x) < 6 && Math.abs(t.z - p.z) < 6);
    assert.equal(flanks.length, 2, `${p.key} has 2 flanks`);
    assert.ok(flanks.every((t) => t.hue === 'yellow'));
    // Flanks sit just outside the 4.5m travel trigger — the flame
    // never trips the vortex.
    for (const f of flanks) assert.ok(dist(f.x, f.z, p.x, p.z) > PORTAL_TRIGGER_RADIUS);
  }
});

test('torches stay in the world and out of the water', () => {
  for (const t of makeTorches()) {
    assert.ok(dist(t.x, t.z, 0, 0) < WORLD_RADIUS, `torch ${t.id} inside the world`);
    assert.ok(!(t.z > RIVER.zMin && t.z < RIVER.zMax), `torch ${t.id} not in the river`);
  }
  assert.equal(makeTorches().filter((t) => t.place === 'north').length, 6);
  assert.equal(makeTorches().filter((t) => t.place === 'east').length, 4);
  assert.ok(makeTorches().filter((t) => t.place === 'east').every((t) => t.hue === 'ember'));
  assert.equal(makeTorches().filter((t) => t.place === 'landmark').length, 4);
});

test('rings are centred on their own region (no centre/radius swap)', () => {
  // The Kur/Nav/Orun bug: a ring built around the wrong centre
  // scatters its pieces to the world edge. Every torch ring here is
  // asserted against the region it belongs to.
  const torches = makeTorches();
  for (const t of torches.filter((x) => x.place === 'north')) {
    assert.ok(approx(dist(t.x, t.z, 0, -230), 60, 0.5), 'north torch rings the Frozen Deep');
  }
  for (const t of torches.filter((x) => x.place === 'east')) {
    assert.ok(approx(dist(t.x, t.z, 160, -70), 55, 0.5), 'east torch rims the Lake of Fire');
  }
  for (const t of torches.filter((x) => x.place === 'landmark')) {
    assert.ok(approx(dist(t.x, t.z, PIT.x, PIT.z), 24, 0.5), 'landmark torch rings The Pit');
  }
});

test('lit torches are the route-markers, not decoration', () => {
  const lit = makeTorches().filter((t) => t.lit);
  const places = new Set(lit.map((t) => t.place));
  assert.ok(places.has('descent') && places.has('gates') && places.has('river'));
  assert.ok(places.has('landmark-approach') && places.has('arch') && places.has('north'));
});

test('scene carries the Earth 2 fire: torches, flicker, both hues', () => {
  assert.ok(sceneSrc.includes('Torches'), 'Torches component in the scene');
  assert.ok(sceneSrc.includes('0.88 + 0.12'), 'Earth 2 flicker wave');
  assert.ok(sceneSrc.includes('TORCH_LIGHT'), 'torch-post light mapping');
  assert.ok(sceneSrc.includes('TORCH_COLORS'), 'two hues');
  // Runtime point lights: 4 region lights + the 8 lit torches = 12.
  // The file holds 5 <pointLight> tags (4 region + 1 inside the torch map).
  const tags = (sceneSrc.match(/<pointLight/g) || []).length;
  assert.equal(tags, 5);
  assert.equal(makeTorches().filter((t) => t.lit).length + 4, 12);
});

// --- static audits: the page -----------------------------------------------

test('page is a client route with the house 3D stack', () => {
  assert.ok(pageSrc.includes("'use client'"));
  assert.ok(pageSrc.includes('from \'@react-three/fiber\''));
  assert.ok(pageSrc.includes('useSceneContextGuard'));
  assert.ok(pageSrc.includes('useVortexTravel'));
  assert.ok(pageSrc.includes('HellScene'));
  assert.ok(pageSrc.includes('<Canvas'));
});

test('page has no auth gate and no router.push (arches use vortex travel)', () => {
  assert.ok(!pageSrc.includes('supabase'), 'no Supabase gate — a public world');
  assert.ok(!pageSrc.includes('router.push'), 'arches navigate via travel(), not router.push');
  assert.ok(pageSrc.includes('travel(portal.route, portal.label)'));
  assert.ok(pageSrc.includes('vortexOverlay'));
});

test('page is mobile-first with a plain-English HUD', () => {
  assert.ok(pageSrc.includes('maxTouchPoints'), 'touch UI detection');
  assert.ok(pageSrc.includes('prefers-reduced-motion'), 'reduced motion respected');
  // Dec 22, 2026 HUD de-overlap: no loose title block, no duplicate
  // info restore orb — realm info rides ControlsCore's INFO overlay,
  // hell orbs ride its REALM panel, one centred region pill remains.
  assert.ok(!pageSrc.includes('<h1'), 'loose title block is gone');
  assert.ok(pageSrc.includes('infoTitle="HELL"'), 'info overlay title is HELL');
  assert.ok(!pageSrc.includes('Show realm information'), 'duplicate info orb is gone');
  assert.ok(!pageSrc.includes('useRealmInfoFade'), 'legacy fade HUD is gone');
  assert.ok(pageSrc.includes("maxWidth: 'min(320px, calc(100vw - 172px))'"),
    'region/notice pills clear the side columns');
  assert.ok(pageSrc.includes('top: 148'), 'region pill sits below the top orbs');
  assert.ok(pageSrc.includes('Fire the Chain — permanent, 300 m reach'),
    'FIRE label: permanent, 300 m, no charges wording');
  assert.ok(pageSrc.includes('You are in:'));
  assert.ok(pageSrc.includes('Leave Hell'));
  assert.ok(pageSrc.includes('WASD or arrows to walk'));
  assert.ok(pageSrc.includes('Left stick to walk'));
  assert.ok(pageSrc.includes('window.__hell'), 'headless probe hook');
});

test('arch travel fires once per entry (no ride-restart loop)', () => {
  // Standing inside an arch re-fired travel() every 1.5s; each call
  // re-picked the tube skins and restarted the ride, so it never
  // finished (headless probe, 2026-11-12). The rig must guard with a
  // flag that re-arms only when the player steps back out.
  assert.ok(sceneSrc.includes('travelingRef'), 'CameraRig carries a traveling guard');
  assert.ok(sceneSrc.includes('travelingRef.current = false'), 'guard re-arms on exit');
  assert.ok(sceneSrc.includes('!travelingRef.current'), 'travel fires only when not already traveling');
});

test('page exports only the default route component', () => {
  const named = pageSrc.match(/^export (?!default)\w+/gm) || [];
  assert.equal(named.length, 0, `route module must not export extras: ${named}`);
});

// --- static audits: the scene ----------------------------------------------

test('scene builds the whole world shell, procedurally', () => {
  for (const piece of ['Ground', 'River', 'Bridge', 'Gates', 'Landmark',
    'WestRegion', 'EastRegion', 'NorthRegion', 'PortalArches', 'DescentPortal', 'Torches', 'Embers']) {
    assert.ok(sceneSrc.includes(piece), `scene contains ${piece}`);
  }
  assert.ok(sceneSrc.includes('DayNightRig'), 'day/night rig owns the sky + fog now (shared law, 2026-11-14)');
  assert.ok(sceneSrc.includes('makeWorld'), 'set dressing is seeded + deterministic');
  assert.ok(sceneSrc.includes('{p.label}'), 'arches carry their plain-words label');
  assert.ok(sceneSrc.includes('CameraRig'), 'first-person camera rig');
  assert.ok(sceneSrc.includes('The Phlegethon'), 'the river carries its plain-words label');
  assert.ok(!sceneSrc.includes('fetch(') && !sceneSrc.includes('http'), 'no external assets');
});

test('the Descent portal is a named ring in the scene graph, distinct from the arches', () => {
  assert.ok(sceneSrc.includes('DescentPortal'), 'DescentPortal component');
  assert.ok(sceneSrc.includes('name="descent-portal"'), 'scene-graph id for the next round to find');
  assert.ok(sceneSrc.includes('torusGeometry'), 'a full standing ring, not another pillar arch');
  assert.ok(!sceneSrc.includes('DescentMarker'), 'the old marker is gone');
});

test('portal trigger radius is a short walk, not a teleport', () => {
  assert.ok(PORTAL_TRIGGER_RADIUS >= 3 && PORTAL_TRIGGER_RADIUS <= 6);
});

// --- static audits: the registries -----------------------------------------
// Merged by the coordinator (Nov 12, 2026): hell is homed under HELL in
// both registries (dual-registry rule) with display strings in en.json.

test('god-menus.js homes hell under HELL', () => {
  const src = readFileSync('lib/god-menus.js', 'utf8');
  assert.ok(src.includes("god: 'HELL'"));
  assert.ok(src.includes("'hell'"));
  const home = src.split("god: 'HELL'")[1].split('},')[0];
  assert.ok(home.includes("category: 'Nether-Realms'"), 'HELL menu category is Nether-Realms');
});

test('satellites.ts registers hell under HELL (dual-registry rule)', () => {
  const src = readFileSync('lib/i18n/satellites.ts', 'utf8');
  assert.ok(src.includes('key: "hell", route: "/hell", pos: "HELL"'));
});

test('en.json carries the hell display strings', () => {
  const en = JSON.parse(readFileSync('lib/i18n/locales/en.json', 'utf8'));
  assert.equal(en['sat.hell.title'], 'Hell');
  assert.ok(en['sat.hell.subtitle'].length > 0);
  assert.equal(en['sat.hell.subtitle'], "Abandon all hope");
});
