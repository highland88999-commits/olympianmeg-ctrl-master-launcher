// tests/god-planet-realms-apollo.test.mjs — APOLLO god-planet realm, Round 1
// (Merlin, Dec 10, 2026 — green-lit "Green light it").
//
// The realm's portals are the Apollo god menu's programs — nothing
// invented. These tests pin that: the portal list IS the live menu,
// every title matches en.json, every route matches the registry and
// has a real page, and the ring layout + the Blade Runner doorway
// crossing behave (a walk from the plaza through a doorway enters;
// a walk that misses the frame does not).
// Run: node tests/god-planet-realms-apollo.test.mjs (repo root).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  APOLLO_GOD,
  APOLLO_PORTAL_RING_RADIUS,
  APOLLO_REALM_ROUTE,
  APOLLO_SPAWN,
  apolloMenu,
  apolloPortalLayout,
  apolloPortals,
} from '../lib/god-realms/apollo.js';
import { portalCrossing, PORTAL_WIDTH } from '../lib/blade-runner/interiors.js';

const en = JSON.parse(readFileSync('lib/i18n/locales/en.json', 'utf8'));
const registrySrc = readFileSync('lib/i18n/satellites.ts', 'utf8');
const godMenusSrc = readFileSync('lib/god-menus.js', 'utf8');

test('Apollo realm route + god', () => {
  assert.equal(APOLLO_GOD, 'APOLLO');
  assert.equal(APOLLO_REALM_ROUTE, '/apollo-realm');
  assert.equal(APOLLO_SPAWN.x, 0);
  assert.equal(APOLLO_SPAWN.z, 0);
  assert.equal(APOLLO_SPAWN.yaw, 0);
});

test('portal list is exactly the live Apollo god menu, in menu order', () => {
  const menu = apolloMenu();
  assert.equal(menu.god, 'APOLLO');
  assert.equal(menu.category, 'Music & Arts');
  const portals = apolloPortals();
  assert.equal(portals.length, 15);
  assert.deepEqual(
    portals.map((p) => p.key),
    menu.satellites
  );
  // No duplicates, no empties.
  assert.equal(new Set(portals.map((p) => p.key)).size, 15);
  for (const p of portals) {
    assert.ok(p.title && p.title.length > 0, `${p.key} has a title`);
    assert.ok(p.route && p.route.startsWith('/'), `${p.key} has a route`);
  }
});

test('every portal title matches the Concourse display name (en.json)', () => {
  for (const p of apolloPortals()) {
    const expected = en[`sat.${p.key}.title`];
    if (expected) {
      assert.equal(p.title, expected, `${p.key} title`);
    } else {
      // The only key allowed to fall back to its raw key is `music`
      // — it has no display name in en.json yet, and the Concourse
      // shows the raw key too.
      assert.equal(p.key, 'music', `only music may lack a title, not ${p.key}`);
      assert.equal(p.title, 'music');
    }
  }
});

test('every portal route matches the registry and has a real page', () => {
  for (const p of apolloPortals()) {
    assert.equal(p.route, `/${p.key}`);
    assert.ok(
      registrySrc.includes(`key: "${p.key}", route: "${p.route}"`),
      `${p.key} is in the registry at ${p.route}`
    );
    assert.ok(
      registrySrc.includes(`pos: "APOLLO"`),
      'registry has APOLLO entries'
    );
    assert.ok(
      existsSync(`app/${p.key}/page.jsx`),
      `${p.key} has a page at app/${p.key}/page.jsx`
    );
  }
});

test('Apollo menu carries music (the 15th program)', () => {
  assert.ok(godMenusSrc.includes("'music'"), 'god-menus lists music under APOLLO');
  assert.ok(
    apolloPortals().some((p) => p.key === 'music' && p.route === '/music'),
    'music has a portal'
  );
});

test('ring layout: 15 doorways on the ring, all facing the plaza centre', () => {
  const layout = apolloPortalLayout();
  assert.equal(layout.length, 15);
  assert.equal(APOLLO_PORTAL_RING_RADIUS, 30);
  const seen = new Set();
  for (const portal of layout) {
    // On the ring.
    assert.ok(Math.abs(Math.hypot(portal.x, portal.z) - 30) < 1e-9, `${portal.key} on ring`);
    // No two doorways share a spot.
    const spot = `${portal.x.toFixed(6)},${portal.z.toFixed(6)}`;
    assert.ok(!seen.has(spot), `${portal.key} spot is unique`);
    seen.add(spot);
    // The normal points at the plaza centre (the approach side).
    const radial = { x: portal.x / 30, z: portal.z / 30 };
    assert.ok(Math.abs(portal.normal.x + radial.x) < 1e-9, `${portal.key} normal x`);
    assert.ok(Math.abs(portal.normal.z + radial.z) < 1e-9, `${portal.key} normal z`);
    // The frame's local +Z (after ry) points at the centre too, so
    // the doorway and its label face the walker.
    const facing = { x: Math.sin(portal.ry), z: Math.cos(portal.ry) };
    assert.ok(Math.abs(facing.x + radial.x) < 1e-9, `${portal.key} facing x`);
    assert.ok(Math.abs(facing.z + radial.z) < 1e-9, `${portal.key} facing z`);
  }
  // Portal 0 sits straight ahead of spawn, at -Z.
  assert.ok(Math.abs(layout[0].x) < 1e-9, 'portal 0 dead ahead (x=0)');
  assert.ok(layout[0].z < 0, 'portal 0 at -Z');
});

test('walking from the plaza through a doorway enters it (portalCrossing)', () => {
  const layout = apolloPortalLayout();
  const first = layout[0]; // at (0, -30), normal (0, +1) toward the plaza
  // A step from just inside the ring to just outside, through the frame.
  const entered = portalCrossing({ x: 0, z: -29 }, { x: 0, z: -31 }, first);
  assert.equal(entered, 'enter');
  // A step that crosses the ring line OUTSIDE the frame does not enter.
  const missed = portalCrossing(
    { x: PORTAL_WIDTH, z: -29 },
    { x: PORTAL_WIDTH, z: -31 },
    first
  );
  assert.equal(missed, null);
  // Walking the other way (back into the plaza) does not "enter".
  const backwards = portalCrossing({ x: 0, z: -31 }, { x: 0, z: -29 }, first);
  assert.equal(backwards, null);
  // Every doorway in the ring enters on a straight outward step.
  for (const portal of layout) {
    const inward = { x: portal.x + portal.normal.x, z: portal.z + portal.normal.z };
    const outward = { x: portal.x - portal.normal.x, z: portal.z - portal.normal.z };
    assert.equal(portalCrossing(inward, outward, portal), 'enter', `${portal.key} enters`);
  }
});

test('the realm page wires the Blade Runner controls + exit (source pins)', () => {
  const page = readFileSync('app/apollo-realm/page.jsx', 'utf8');
  // Controls, reused — not a new scheme.
  assert.ok(page.includes('lookPitchStep'), 'held look pitch (stays where left)');
  assert.ok(page.includes('LOOK_RAD_PER_PX'), 'Blade Runner look rate');
  assert.ok(page.includes('isOrbTouch'), 'orb touches never turn the look');
  assert.ok(page.includes('stepPosition'), 'Blade Runner walker step');
  assert.ok(page.includes('WALK_SPEED') && page.includes('RUN_SPEED'), 'walk + Shift-run');
  assert.ok(page.includes('EYE_HEIGHT'), 'Blade Runner eye height');
  assert.ok(page.includes('portalCrossing'), 'Blade Runner doorway crossing');
  assert.ok(page.includes('PORTAL_WIDTH') && page.includes('PORTAL_HEIGHT'), '3x4 m doorway');
  // Exit orb back to the hub, and the 7-second info fade.
  assert.ok(page.includes('href="/"'), 'exit orb returns to the hub');
  assert.ok(page.includes('Leave Apollo realm'), 'exit orb labelled');
  assert.ok(page.includes('setTimeout(() => setInfoHidden(true), 7000)'), '7-second rule');
  assert.ok(page.includes('god-realm-return'), 'return-to-realm remembered');
  // Only this realm loads here — no other god's realm.
  assert.ok(!page.includes('god-realms/ares') && !page.includes('god-realms/dionysus'), 'Apollo only');
  assert.ok(page.includes('apolloPortalLayout'), 'portals from the Apollo layout');
  // Import-existence (Dec 10: APOLLO_GOLD was first imported from the
  // wrong module — apollo.js instead of apollo-landscape.js — and the
  // build only warned. esbuild/tsc/AST audit do not catch a bad named
  // import in .jsx, so pin the import's home here).
  const landscape = readFileSync('lib/god-realms/apollo-landscape.js', 'utf8');
  assert.ok(landscape.includes('export const APOLLO_GOLD'), 'APOLLO_GOLD lives in apollo-landscape');
  assert.ok(page.includes("APOLLO_GOLD,\n  APOLLO_GROUND_REPEAT,"), 'page imports APOLLO_GOLD from the landscape module');
  assert.ok(!page.includes("APOLLO_GOLD,\n  APOLLO_REALM_ROUTE,"), 'page does NOT import APOLLO_GOLD from apollo.js');
  // Suspense discipline (Dec 10 probe finding): drei Text suspends
  // while its font loads — each label carries its OWN boundary, so a
  // pending font hides only that label, never the whole world. The
  // scene itself must NOT sit inside one Suspense fallback.
  assert.ok(page.includes('<Suspense fallback={null}>\n        <Text'), 'each portal label has its own Suspense boundary');
  assert.ok(!page.includes('<Suspense fallback={null}>\n              <ApolloRealmScene'), 'scene is not wrapped in one Suspense fallback');
});

test('hub entry: Apollo planet is clickable, the other 23 are untouched (source pins)', () => {
  const rings = readFileSync('components/GodOrbitRings.jsx', 'utf8');
  assert.ok(rings.includes("band.god === 'APOLLO'"), 'click attaches to Apollo only');
  assert.ok(rings.includes('onGodSelect'), 'parent supplies the select handler');
  const home = readFileSync('components/HomeScene.jsx', 'utf8');
  assert.ok(home.includes('onGodRealmSelect'), 'HomeScene carries the realm select');
  assert.ok(home.includes("appState === 'hub_freeroam'"), 'gated to freeroam like the planet dives');
  const hub = readFileSync('app/page.jsx', 'utf8');
  assert.ok(hub.includes('handleGodRealmSelect'), 'hub maps Apollo to its realm');
  assert.ok(hub.includes("'/apollo-realm'"), 'hub routes to /apollo-realm');
  const menu = readFileSync('components/SatelliteMenu.jsx', 'utf8');
  assert.ok(menu.includes('Enter the Apollo realm'), 'menu entry on the Apollo tab');
  assert.ok(menu.includes("onLaunch('/apollo-realm'"), 'menu entry rides the launch path');
});
