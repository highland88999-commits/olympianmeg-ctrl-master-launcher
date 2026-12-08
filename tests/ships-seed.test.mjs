// tests/ships-seed.test.mjs — Placeus (seed ship) spec + ships dock
// (ships foundation, Merlin Dec 7, 2026). Run: node --test
// tests/ships-seed.test.mjs (from the repo root). Node only, no
// browser: the seed spec (parts, sections, dimensions), the dock
// layout math (positions, rotations, scales), and the Placeus
// catalogue entry.

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SEED_LENGTH_M, SEED_BEAM_M, SEED_DECK_HEIGHT_M, SEED_DECK_COUNT,
  SEED_PARTS, SEED_SECTIONS, seedPartById, seedPortholes, seedJets,
  seedSectionById,
} from '../lib/ships/seed.js';
import {
  DOCK_OUTWARD, DOCK_LATERAL_SPACING, DOCK_SHIPS,
  lateralVector, lateralRotationY, dockLayout,
} from '../lib/ships/dock.js';
import { shipById } from '../lib/ships/catalog.js';

// ── Seed spec ────────────────────────────────────────────────────

test('seed: dimensions — 120 m long, 24 m beam, 4 m decks, three decks', () => {
  assert.equal(SEED_LENGTH_M, 120);
  assert.equal(SEED_BEAM_M, 24);
  assert.equal(SEED_DECK_HEIGHT_M, 4);
  assert.equal(SEED_DECK_COUNT, 3);
  // The HULL spans exactly the hull length: nose tip -60, rear +60.
  // (The jet glow is the exhaust plume — it extends past the rear,
  // like the Odyssey's blue flame, and is not part of the hull length.)
  const hull = SEED_PARTS.filter((p) => p.id !== 'jet-glow');
  const xs = [];
  for (const p of hull) {
    const [x] = p.position;
    if (p.geometry === 'cone') xs.push(x - p.size.length / 2, x + p.size.length / 2);
    if (p.geometry === 'cylinder') xs.push(x - (p.size.length || 0) / 2, x + (p.size.length || 0) / 2);
    if (p.geometry === 'sphere') xs.push(x - p.size.radius, x + p.size.radius);
  }
  assert.equal(Math.min(...xs), -60, 'nose tip');
  assert.equal(Math.max(...xs), 60, 'rear');
  assert.equal(Math.max(...xs) - Math.min(...xs), SEED_LENGTH_M);
  assert.equal(seedPartById('jet-glow').position[0] + 4, 68, 'exhaust plume past the rear');
});

test('seed: every exterior part from the plan is in the spec', () => {
  const ids = SEED_PARTS.map((p) => p.id);
  for (const need of ['nose-cone', 'cockpit-canopy', 'mid-hull', 'rear-hull',
    'gold-disc-top', 'gold-disc-bottom', 'sensor-array', 'antenna', 'jet-glow']) {
    assert.ok(ids.includes(need), need);
  }
  // The gold disc (the pepperoni) is one disc, top AND bottom.
  assert.equal(seedPartById('gold-disc-top').material, 'gold');
  assert.equal(seedPartById('gold-disc-bottom').material, 'gold');
  // The cockpit canopy is dark glass set into the pointed nose.
  assert.equal(seedPartById('cockpit-canopy').material, 'glass');
  assert.equal(seedPartById('nose-cone').material, 'hull-dark');
  // Every part maps to a walkable interior section, and every
  // section exists in the interior list.
  for (const part of SEED_PARTS) {
    assert.ok(SEED_SECTIONS.some((s) => s.id === part.section), part.id);
  }
  // The five sections are the cockpit, the three decks, the engine room.
  assert.deepEqual(SEED_SECTIONS.map((s) => s.id),
    ['cockpit', 'farm-botany', 'food-court', 'med-bay', 'engine-room']);
  assert.equal(seedSectionById('farm-botany').label, 'Farm & Botany');
  assert.equal(seedSectionById('med-bay').label, 'Med Bay');
  assert.equal(seedPartById('nope'), null);
  assert.equal(seedSectionById('nope'), null);
});

test('seed: ten round portholes, five a side, all glass, all the same size', () => {
  const holes = seedPortholes();
  assert.equal(holes.length, 10);
  for (const h of holes) {
    assert.equal(h.material, 'glass');
    assert.equal(h.size.radius, 1);
    assert.equal(h.geometry, 'sphere');
  }
  const port = holes.filter((h) => h.id.startsWith('porthole-port-'));
  const starboard = holes.filter((h) => h.id.startsWith('porthole-starboard-'));
  assert.equal(port.length, 5);
  assert.equal(starboard.length, 5);
  // Evenly spaced along the hull, same x on both sides.
  assert.deepEqual(port.map((h) => h.position[0]), [-24, -12, 0, 12, 24]);
  assert.deepEqual(starboard.map((h) => h.position[0]), [-24, -12, 0, 12, 24]);
});

test('seed: three rear jets with a warm glow, thrust not magnetism', () => {
  const jets = seedJets();
  assert.equal(jets.length, 3);
  for (const j of jets) assert.equal(j.material, 'jet');
  assert.equal(seedPartById('jet-glow').material, 'exhaust-warm');
});

// ── Dock layout ──────────────────────────────────────────────────

test('dock: four ships, outward 60, lateral 90 apart, scales from the environment', () => {
  assert.equal(DOCK_SHIPS.length, 4);
  assert.deepEqual(DOCK_SHIPS.map((s) => s.shipId), ['astraeus', 'ixion-small', 'placeus', 'ixion-long']);
  assert.equal(DOCK_OUTWARD, 60);
  assert.equal(DOCK_LATERAL_SPACING, 90);
  // Render scales: Astraeus biggest (68 units = Venus's diameter),
  // Placeus second (54), Ixion small unscaled (44 across), Ixion
  // long at the foundation's intended 0.4 (48 across).
  assert.equal(DOCK_SHIPS.find((s) => s.shipId === 'astraeus').scale, 0.2);
  assert.equal(DOCK_SHIPS.find((s) => s.shipId === 'placeus').scale, 0.45);
  assert.equal(DOCK_SHIPS.find((s) => s.shipId === 'ixion-small').scale, 1);
  assert.equal(DOCK_SHIPS.find((s) => s.shipId === 'ixion-long').scale, 0.4);
});

test('dock: layout is a straight row off the platform, long ships aligned lateral', () => {
  // Simple case: platform straight out from Venus on +Z.
  const layout = dockLayout({ x: 0, y: 0, z: 104 }, { x: 0, y: 0, z: 0 });
  assert.equal(layout.length, 4);
  assert.deepEqual(layout.map((e) => e.shipId), ['astraeus', 'ixion-small', 'placeus', 'ixion-long']);
  // All four 60 out, spread 90 apart laterally.
  assert.deepEqual(layout[0].position, { x: -90, y: 0, z: 164 });
  assert.deepEqual(layout[1].position, { x: 0, y: 0, z: 164 });
  assert.deepEqual(layout[2].position, { x: 90, y: 0, z: 164 });
  assert.deepEqual(layout[3].position, { x: 180, y: 0, z: 164 });
  // Lateral direction is +X here, so the long-axis ships need no turn.
  assert.equal(layout[0].rotationY, 0);
  assert.equal(layout[2].rotationY, 0);
  assert.equal(layout[1].rotationY, 0, 'the Ixion is a disc — orientation does not matter');
  assert.equal(layout[3].rotationY, 0, 'the Ixion long is a disc too');
  assert.deepEqual(lateralVector({ x: 0, y: 0, z: 1 }), { x: 1, y: 0, z: 0 });
  assert.equal(lateralRotationY({ x: 1, y: 0, z: 0 }), 0);
  assert.deepEqual(dockLayout(null, { x: 0, y: 0, z: 0 }), []);
  assert.deepEqual(dockLayout({ x: 0, y: 0, z: 104 }, null), []);
});

test('dock: at the real Venus, the ships clear the planet and the platform', () => {
  // Venus centre (-390, 20, 300), radius 34; platform = centre + dir * 104.
  const venus = { x: -390, y: 20, z: 300 };
  const len = Math.hypot(-390, 20, 300);
  const dir = { x: -390 / len, y: 20 / len, z: 300 / len };
  const platform = {
    x: venus.x + dir.x * 104,
    y: venus.y + dir.y * 104,
    z: venus.z + dir.z * 104,
  };
  const layout = dockLayout(platform, venus);
  assert.equal(layout.length, 4);
  // Render half-sizes: Astraeus 34 (68 long), Ixion 22 (44 across), Placeus 27 (54 long),
  // Ixion long 30 (pod radius 74 x 0.4).
  const half = { astraeus: 34, 'ixion-small': 22, placeus: 27, 'ixion-long': 30 };
  for (const entry of layout) {
    const dVenus = Math.hypot(
      entry.position.x - venus.x, entry.position.y - venus.y, entry.position.z - venus.z);
    assert.ok(dVenus > 34 + half[entry.shipId], `${entry.shipId} clears Venus`);
    const dPlatform = Math.hypot(
      entry.position.x - platform.x, entry.position.y - platform.y, entry.position.z - platform.z);
    assert.ok(dPlatform > 26 + half[entry.shipId], `${entry.shipId} clears the platform`);
  }
  // Neighbours 90 apart laterally — wider than either ship.
  const a = layout[0].position, b = layout[1].position, c = layout[2].position;
  assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) >= 90);
  assert.ok(Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) >= 90);
});

// ── Catalogue entry ──────────────────────────────────────────────

test('seed: Placeus is in the catalogue as the in-system seed ship from the Venus port', () => {
  const placeus = shipById('placeus');
  assert.ok(placeus, 'Placeus is catalogued');
  assert.equal(placeus.kind, 'seed');
  assert.equal(placeus.range, 'in-system');
  assert.equal(placeus.launchPoint, 'venus-port');
  assert.equal(placeus.lengthM, SEED_LENGTH_M);
  assert.deepEqual(placeus.sections,
    ['cockpit', 'farm-botany', 'food-court', 'med-bay', 'engine-room']);
});
