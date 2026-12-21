import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { HUB_ROUTE, TOWER_ROUTE, LANDING_MODE, landingRoute, hubRouteForHearth, towerReturnRoute, searchDirectory, roomsOnFloor } from '../lib/skyscraper/tower-directory.js';
const read=(p)=>readFileSync(new URL('../'+p, import.meta.url),'utf8');
test('hub independent at /hub, directory entry',()=>{
  assert.equal(HUB_ROUTE,'/hub');
  assert.equal(searchDirectory('olympus hub')[0].route,'/hub');
  assert.equal(roomsOnFloor(99)[0].route,'/hub');
  assert.ok(existsSync(new URL('../app/hub/page.jsx',import.meta.url)));
  assert.ok(read('app/hub/page.jsx').includes('NexusHubPage'));
});
test('twin flame portals hearth-aware, return same hearth',()=>{
  assert.equal(hubRouteForHearth('ground'),'/hub?from=ground');
  assert.equal(hubRouteForHearth('crown'),'/hub?from=crown');
  assert.equal(towerReturnRoute('ground'),'/skyscraper');
  assert.equal(towerReturnRoute('crown'),'/skyscraper?floor=99');
  assert.ok(read('app/skyscraper/components/TowerHall.jsx').includes('hearth="crown"'));
  assert.ok(read('app/skyscraper/components/EternalFlame.jsx').includes('hubRouteForHearth(hearth)'));
  assert.ok(read('app/page.jsx').includes('TOWER'));
  assert.ok(read('app/skyscraper/page.jsx').includes("get('floor')"));
});
test('landing flipped to tower, rollback switch one word',()=>{
  assert.equal(LANDING_MODE,'tower');
  assert.equal(landingRoute(),'/skyscraper');
  assert.equal(TOWER_ROUTE,'/skyscraper');
  const page=read('app/page.jsx');
  assert.ok(page.includes('LandingPage'));
  assert.ok(page.includes("LANDING_MODE === 'tower'"));
  assert.ok(page.includes("import('./skyscraper/page')"));
  assert.ok(page.includes('<NexusHubPage />')); // rollback path kept
});
