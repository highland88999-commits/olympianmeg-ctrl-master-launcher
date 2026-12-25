import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ARGO_CITIES, ARGO_CAUSEWAYS, ARGO_CREATURES, PIRATE_CREWS, FIGHT_LAW,
  FALL_SOUL_COST, pirateCrewForVoyage, raidOnVoyage,
  applyFallToSouls, applyCargoPayToSouls, soulDebtLine,
} from '../lib/argo/world.js';
import { CHARACTERS } from '../lib/characters/roster.js';

test('every built city placed on the one landmass, wraps on disk', () => {
  const keys = ARGO_CITIES.map((c) => c.key);
  for (const k of ['new-york', 'paris', 'london', 'moscow', 'babel', 'mega-city', 'truman', 'hawkins', 'atlantis'])
    assert.ok(keys.includes(k), k);
  for (const c of ARGO_CITIES) {
    assert.ok(fs.existsSync(path.join('public', c.wrap)), c.wrap);
    assert.ok(Math.hypot(c.x, c.z) < 980, `${c.key} on the landmass`);
  }
  for (const [a, b] of ARGO_CAUSEWAYS) {
    assert.ok(keys.includes(a) && keys.includes(b), `${a}-${b}`);
  }
});

test('creatures roam the lands between cities', () => {
  assert.ok(ARGO_CREATURES.length >= 5);
  assert.ok(ARGO_CREATURES.reduce((n, c) => n + c.count, 0) >= 40);
});

test('pirate crews are roster characters with ships', () => {
  const roster = new Set(CHARACTERS.map((c) => c.id));
  for (const crew of PIRATE_CREWS) {
    assert.ok(crew.ship.length > 3);
    for (const id of [crew.captain, ...crew.crew]) {
      assert.ok(roster.has(id), id);
      assert.ok(fs.existsSync(path.join('public', 'characters', `${id}.png`)), id);
    }
  }
  assert.equal(pirateCrewForVoyage(0), PIRATE_CREWS[0]);
  assert.equal(raidOnVoyage(0, 0), false);
  assert.equal(raidOnVoyage(3, 0.5), true);
});

test('fall loses 10 souls and debt goes negative, friendly', () => {
  assert.equal(FALL_SOUL_COST, 10);
  assert.deepEqual(applyFallToSouls(25), {
    before: 25, after: 15, lost: 10, owedToOlympus: 0, wentIntoDebt: false,
  });
  const broke = applyFallToSouls(0);
  assert.equal(broke.after, -10);
  assert.equal(broke.owedToOlympus, 10);
  assert.equal(broke.wentIntoDebt, true);
  assert.equal(applyFallToSouls(4).after, -6);
  assert.match(soulDebtLine(-10), /owe Olympus 10 souls/);
  assert.match(soulDebtLine(-99), /Davy Jones/);
  assert.match(soulDebtLine(3), /3 souls in your pack/);
  // Debt can always be sailed off.
  let b = -10;
  b = applyCargoPayToSouls(b).after;
  b = applyCargoPayToSouls(b).after;
  assert.equal(b, 0);
});

test('grappling to their deck risks more and pays double', () => {
  assert.ok(FIGHT_LAW.theirDeck.fallChancePerHit > FIGHT_LAW.ownDeck.fallChancePerHit);
  assert.equal(FIGHT_LAW.theirDeck.payMultiplier, 2);
});

test('page is a 3D world, no map tiling', () => {
  const page = fs.readFileSync('app/argo/page.jsx', 'utf8');
  assert.ok(!/google|\btiles\b|StreetEarth|StylizedGlobe/i.test(page), 'tiling gone');
  for (const pin of ['ARGON_CITIES', 'ARGO_CREATURES', 'pirateCrewForVoyage', 'GRAPPLE', 'FIGHT', 'SAIL'])
    assert.ok(page.includes(pin), pin);
  const api = fs.readFileSync('app/api/argo/souls/route.js', 'utf8');
  assert.ok(api.includes('argo_soul_debt_add'));
  assert.ok(fs.existsSync('supabase/argo-soul-debt.sql'));
});
