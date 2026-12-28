// 451 buildings is the TOTAL across the 3 Blade Runner cities
// (Merlin asked Dec 28 2026: total or per city?). Zombies pour
// only from the one Umbrella building per city, 9 in wave 1 per
// triggered building.
import assert from 'node:assert';
import { CITIES, makeCityBuildings } from '../lib/blade-runner/world.js';

const counts = Object.fromEntries(CITIES.map((c) => [c.key, makeCityBuildings(c).length]));
assert.deepEqual(counts, { 'teal-city': 150, 'gold-city': 148, 'orange-city': 153 });
assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 451);
console.log('blade-runner-building-count: 451 total (150+148+153) OK');
