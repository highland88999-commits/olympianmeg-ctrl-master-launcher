// lib/creatures/drops.js — UNIVERSAL CREATURE DROPS (Merlin, Dec 16
// 2026): creatures are not informational. A creature killed anywhere
// drops the element associated with its planet; walking over the
// drop collects it; it stacks in the one backpack (same material id
// everywhere, so stacks merge across realms). Pure + node-safe; the
// backpack record is the persistence (no wallet currency is minted
// by a drop — wallet lock law untouched).
import { materialItemFor } from '../economy/materials.js';
import { addItem } from '../backpack/backpack.js';

/** The element each life-bearing planet/realm drops. */
export const PLANET_ELEMENTS = Object.freeze({
  mars: 'fire', 'mars-2': 'fire', 'mars-moon': 'fire',
  earth: 'earth', 'earth-2': 'earth', 'earth-4': 'earth', 'earth-walk': 'earth',
  jupiter: 'air', 'jupiter-1': 'air', 'jupiter-2': 'air',
  venus: 'fire', mercury: 'mercury', saturn: 'earth',
  uranus: 'water', neptune: 'water', pluto: 'water',
  'middle-earth': 'earth', hamunaptra: 'fire', 'planet-surface': 'aether',
  'seed-planet': 'aether', aethelgard: 'aether',
  // Remaining realms (Dec 16 horse/drops sweep): Earth cities drop
  // earth, seed planets drop their own element, off-world hunts and
  // god realms drop aether.
  'blade-runner': 'earth', 'new-york-city': 'earth', 'mega-city': 'earth',
  tempest: 'air', vesta: 'earth',
  alien: 'aether', predator: 'aether', 'alien-predator': 'aether',
  'god-realm': 'aether',
});

export const ELEMENT_MATERIAL_ID = Object.freeze({
  earth: 'element-earth', air: 'element-air', fire: 'element-fire',
  water: 'element-water', mercury: 'element-mercury', aether: 'element-aether',
});

export function elementForPlanet(planet) {
  return PLANET_ELEMENTS[String(planet || '').toLowerCase()] || 'aether';
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || 'olympus');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Deterministic drop for a kill: seeded by planet+creature so every
 *  planet with life has a stable seed table (qty 1–3, boss ×5). */
export function dropForKill({ planet, creatureId = '', seed = '', boss = false } = {}) {
  const element = elementForPlanet(planet);
  const roll = hashSeed(`${seed}|${planet}|${creatureId}`) % 3;
  return {
    element,
    materialId: ELEMENT_MATERIAL_ID[element],
    qty: (1 + roll) * (boss ? 5 : 1),
    planet: String(planet || 'unknown'),
  };
}

/** Walk-over collect test (XZ distance within radius). */
export function dropCollected(dropPos, playerPos, radius = 1.6) {
  if (!dropPos || !playerPos) return false;
  const dx = dropPos.x - playerPos.x;
  const dz = dropPos.z - playerPos.z;
  return dx * dx + dz * dz <= radius * radius;
}

/** Stack a collected drop into a backpack record. meta.source is the
 *  SAME string for every realm so stacks merge instead of splitting
 *  per planet (itemsStack compares meta). */
export function stackDrop(record, drop) {
  if (!drop) return record;
  const item = materialItemFor(drop.materialId, drop.qty, 'creature-drop');
  return item ? addItem(record, item) : record;
}

/** Total stacked qty of an element in a backpack record. */
export function stackedQty(record, materialId) {
  const items = record && Array.isArray(record.items) ? record.items : [];
  return items.filter((i) => i.id === materialId).reduce((n, i) => n + (i.qty || 0), 0);
}
