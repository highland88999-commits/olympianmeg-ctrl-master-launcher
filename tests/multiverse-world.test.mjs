import assert from 'node:assert';
import {
  generateMultiverseWorld, heightAt, isLand, worldSharePath, parseWorldParams,
  addToGallery, mintMultiverseSeed, stepAgents, applyAttack, healthFraction, healthColor,
} from '../lib/world-engine/multiverse.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Determinism: same seed, identical world; different seed, different world.
const a = generateMultiverseWorld('Amber-Lagoon-742');
const b = generateMultiverseWorld('Amber-Lagoon-742');
assert.deepStrictEqual(a, b); n++;
const c = generateMultiverseWorld('Obsidian-Peak-101');
ok(JSON.stringify(a.landmasses) !== JSON.stringify(c.landmasses), 'different seed differs');

// Populated: land, settlements, roads, buildings, life.
for (const seed of ['Amber-Lagoon-742', 'Jade-Grove-100', 'X', 'a very long seed with spaces', 'Fungal-123']) {
  const w = generateMultiverseWorld(seed);
  ok(w.counts.landmasses >= 3, 'landmasses');
  ok(w.counts.settlements >= 1, 'settlements');
  ok(w.counts.buildings >= 5, 'buildings ' + seed);
  ok(w.counts.friendlies >= 3, 'friendlies');
  ok(w.counts.foes >= 3, 'foes');
  ok(w.counts.animals >= 8, 'animals');
  ok(w.counts.flora >= 50, 'flora');
  if (w.counts.settlements > 1) ok(w.counts.roads >= 1, 'roads link settlements');
  for (const bd of w.buildings) ok(isLand(w, bd.x, bd.z), 'building on land');
  for (const ch of w.characters) { ok(isLand(w, ch.x, ch.z), 'character on land'); ok(ch.health > 0 && ch.health <= ch.maxHealth, 'health sane'); }
  for (const an of w.animals) ok(isLand(w, an.x, an.z), 'animal on land');
  // Buildings never overlap.
  for (let i = 0; i < w.buildings.length; i++) for (let j = i + 1; j < w.buildings.length; j++) {
    ok(Math.hypot(w.buildings[i].x - w.buildings[j].x, w.buildings[i].z - w.buildings[j].z) >= 9, 'no building overlap');
  }
  ok(isLand(w, w.spawn.x, w.spawn.z), 'spawn on land');
  ok(Number.isFinite(heightAt(w, 0, 0)), 'height finite');
}

// Distribution: seed rides the URL both ways.
ok(worldSharePath('Amber Lagoon 742') === '/hitchhikers-guide?mode=world&seed=Amber-Lagoon-742', 'share path');
const parsed = parseWorldParams('?mode=world&seed=Jade-Grove-100');
ok(parsed.mode === 'world' && parsed.seed === 'Jade-Grove-100', 'parse share link');
ok(parseWorldParams('').mode === 'singularity', 'default singularity');
ok(/^[A-Z][a-z]+-[A-Z][a-z]+-\d{3}$/.test(mintMultiverseSeed(() => 0.5)), 'mint shape');

// Gallery dedupes, newest first.
let g = addToGallery([], 'A-1'); g = addToGallery(g, 'B-2'); g = addToGallery(g, 'A-1');
ok(g.length === 2 && g[0].seed === 'A-1', 'gallery dedupe');

// Living step: agents move, foes pursue + bite, friendlies never bitten for.
const w = generateMultiverseWorld('Amber-Lagoon-742');
const foe = w.characters.find((x) => x.faction === 'foe');
let state = {};
let rngState = 42; const rng = () => { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; };
const near = { x: foe.x + 10, z: foe.z };
for (let i = 0; i < 30; i++) state = stepAgents(w, state, near, 0.1, rng).state;
ok(Math.hypot(state[foe.id].x - foe.x, state[foe.id].z - foe.z) > 1, 'foe pursues player');
const bite = stepAgents(w, { [foe.id]: { x: foe.x, z: foe.z, tx: foe.x, tz: foe.z, health: foe.health, cool: 0 } }, { x: foe.x + 1, z: foe.z }, 0.1, rng);
ok(bite.playerDamage > 0, 'foe in reach damages player');
const biteCool = stepAgents(w, bite.state, { x: foe.x + 1, z: foe.z }, 0.1, rng);
ok(biteCool.playerDamage === 0, 'bite has cooldown');

// Attack hurts foes only, can down them; health bar math.
const friend = w.characters.find((x) => x.faction === 'friendly');
const atkState = {
  [foe.id]: { x: 0, z: 0, health: 30 },
  [friend.id]: { x: 0, z: 0, health: friend.health },
};
const atk = applyAttack(w, atkState, { x: 1, z: 0 });
ok(atk.hit.length === 1 && atk.hit[0].down, 'attack downs foe');
ok(atk.state[friend.id].health === friend.health, 'friendly unharmed');
ok(healthFraction({ health: 50, maxHealth: 100 }) === 0.5, 'health fraction');
ok(healthColor({ health: 90, maxHealth: 100 }) !== healthColor({ health: 10, maxHealth: 100 }), 'health colour shifts');

console.log(`multiverse-world: ${n} checks passed`);
