import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ARGON_CITIES, ARGON_WORLD_SCALE, SHIP_CLASSES, SHIP_GUN,
  NPC_TRAFFIC, ROUTE_HIT_LAW, ARGON_LOBBY_CHANNEL,
  routeDistanceM, voyageSeconds, raidWavesForVoyage,
  cargoSoulPay, applyArgonCargoPay, applyRouteHit,
  applyFallToSouls, soulDebtLine,
} from '../lib/argon/world.js';
import { ARGO_CITIES } from '../lib/argo/world.js';

test('fresh wider world: every city placed, spread for long trips', () => {
  assert.equal(ARGON_CITIES.length, ARGO_CITIES.length);
  assert.ok(ARGON_WORLD_SCALE >= 3);
  for (const c of ARGON_CITIES) {
    assert.ok(fs.existsSync(`public${c.wrap}`), c.wrap);
  }
  // Neighbouring cities are now a real crossing apart.
  assert.ok(routeDistanceM('new-york', 'paris') > 1000);
});

test('trips are significantly longer than the old 26 second runs', () => {
  const typical = voyageSeconds('new-york', 'paris', 'transport');
  assert.ok(typical >= 75, `typical crossing ${typical}s`);
  const longest = voyageSeconds('hawkins', 'moscow', 'transport');
  assert.ok(longest >= 180, `longest crossing ${longest}s`);
  // Every city pair takes at least three quarters of a minute.
  for (const a of ARGON_CITIES) {
    for (const b of ARGON_CITIES) {
      if (a.key !== b.key) assert.ok(voyageSeconds(a.key, b.key) >= 45);
    }
  }
});

test('long crossings meet more than one pirate raid wave', () => {
  assert.deepEqual(raidWavesForVoyage(0, 200), []);
  assert.equal(raidWavesForVoyage(2, 80).length, 1);
  assert.equal(raidWavesForVoyage(2, 130).length, 2);
  assert.equal(raidWavesForVoyage(2, 220).length, 3);
  for (const f of raidWavesForVoyage(2, 220)) assert.ok(f > 0 && f < 1);
});

test('transport ships are the big ones, gunships the smaller ones', () => {
  assert.ok(SHIP_CLASSES.transport.scale >= 2.5);
  assert.ok(SHIP_CLASSES.transport.scale > SHIP_CLASSES.gunship.scale * 2);
  assert.ok(SHIP_CLASSES.transport.hull > SHIP_CLASSES.gunship.hull);
  assert.equal(SHIP_CLASSES.transport.cargo, true);
  assert.equal(SHIP_CLASSES.gunship.gun, true);
  assert.equal(SHIP_CLASSES.transport.gun, false);
});

test('smaller ships carry a vehicle gun with unlimited ammunition', () => {
  assert.equal(SHIP_GUN.ammo, 'unlimited');
  assert.ok(SHIP_GUN.damage > 0);
  assert.ok(SHIP_GUN.rangeM > 300);
  const page = fs.readFileSync('app/argo/page.jsx', 'utf8');
  assert.ok(page.includes('ammo unlimited'));
  assert.ok(page.includes('vehicle gun'));
  // No ammunition counter anywhere in the gun path.
  assert.ok(!/ammo\s*[-=]/.test(page), 'no ammo decrement');
});

test('open PvP lobby: one shared channel, route hits slow and knock off line', () => {
  assert.equal(ARGON_LOBBY_CHANNEL, 'argon-open-world');
  const page = fs.readFileSync('app/argo/page.jsx', 'utf8');
  for (const pin of ['ARGON_LOBBY_CHANNEL', "broadcast('ship'", "broadcast('shot'", "broadcast('hit'", 'peers']) {
    assert.ok(page.includes(pin), pin);
  }
  const hit = applyRouteHit({ hull: 320 });
  assert.equal(hit.hull, 320 - ROUTE_HIT_LAW.hullDamage);
  assert.ok(hit.speedFactor < 1, 'hit slows the ship');
  assert.ok(hit.driftM > 0, 'hit knocks the ship off its route');
  assert.equal(applyRouteHit({ hull: 10 }).sunk, true);
  // NPC haulers keep lanes alive to mess with when lobby is quiet.
  assert.ok(NPC_TRAFFIC.length >= 5);
});

test('soul law carries over: fall loses 10, debt negative and friendly', () => {
  assert.equal(applyFallToSouls(0).after, -10);
  assert.match(soulDebtLine(-99), /Davy Jones/);
  const pay = applyArgonCargoPay(-10, 'new-york', 'moscow', 1);
  assert.ok(pay.paid >= 5);
  assert.ok(cargoSoulPay('hawkins', 'moscow') > cargoSoulPay('new-york', 'paris'));
  assert.equal(applyArgonCargoPay(0, 'new-york', 'paris', 2).paid,
    cargoSoulPay('new-york', 'paris') * 2);
});

test('page is Argon, a 3D world with circle orbs and no tiling', () => {
  const page = fs.readFileSync('app/argo/page.jsx', 'utf8');
  assert.ok(page.includes('ARGON'));
  assert.ok(!/google|\btiles\b|StreetEarth|StylizedGlobe/i.test(page));
  for (const pin of ['SHIP', 'CITY', 'SAIL', 'FIRE', 'FIGHT', 'GRAPPLE', 'INFO']) {
    assert.ok(page.includes(`'${pin}'`) || page.includes(pin), pin);
  }
  assert.ok(page.includes("borderRadius: '50%'"), 'plain circle orbs');
});
