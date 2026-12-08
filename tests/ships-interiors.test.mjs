// tests/ships-interiors.test.mjs — ship interiors + consoles round
// (Merlin Dec 8, 2026): the exterior part->surface mapping, the
// interior room model, and the console button sets. The renderers
// dress each mesh with its wrap-plan surface; the four real-glass
// surfaces map to null and never get a texture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textureById } from '../lib/textures/catalog.js';
import {
  SHIP_WRAP_PLAN,
  shipWrapTextureId,
  shipExteriorSurfaces,
  shipInteriorSurfaces as wrapInteriorSurfaces,
  astraeusSurfaceForPart,
  placeusSurfaceForPart,
  ixionSurfaceForMesh,
} from '../lib/ships/wraps.js';
import {
  SHIP_INTERIOR_PRELOAD_M,
  SHIP_INTERIOR_CACHE_S,
  SHIP_INTERIORS,
  IXION_LONG_SHARES_INTERIOR,
  CONSOLE_BUTTON_SETS,
  CONSOLE_BUTTON_LABELS,
  shipInterior,
  shipInteriorRooms,
  shipInteriorRoom,
  shipInteriorDeckRooms,
  shipInteriorConsoles,
  shipInteriorSurfaces,
  missingInteriorGraphics,
} from '../lib/ships/interiors.js';

test('Astraeus mapping is direct, except the bow dome (real glass)', () => {
  assert.equal(astraeusSurfaceForPart('bow-dome'), null);
  assert.equal(astraeusSurfaceForPart('forward-hull'), 'astraeus-forward-hull');
  assert.equal(astraeusSurfaceForPart('habitat-ring'), 'astraeus-habitat-ring');
  assert.equal(astraeusSurfaceForPart('reactor-core'), 'astraeus-reactor-core');
  assert.equal(astraeusSurfaceForPart('exhaust'), 'astraeus-exhaust');
  assert.equal(astraeusSurfaceForPart('escort-2'), 'astraeus-escort-2');
  assert.equal(astraeusSurfaceForPart(null), null);
});

test('Placeus mapping: shared hull, glass canopy + portholes stay clear', () => {
  assert.equal(placeusSurfaceForPart('nose-cone'), 'placeus-nose');
  assert.equal(placeusSurfaceForPart('mid-hull'), 'placeus-hull');
  assert.equal(placeusSurfaceForPart('rear-hull'), 'placeus-hull');
  assert.equal(placeusSurfaceForPart('gold-disc-top'), 'placeus-gold-disc-top');
  assert.equal(placeusSurfaceForPart('jet-2'), 'placeus-jet-2');
  assert.equal(placeusSurfaceForPart('jet-glow'), 'placeus-jet-glow');
  assert.equal(placeusSurfaceForPart('cockpit-canopy'), null);
  assert.equal(placeusSurfaceForPart('porthole-port-1'), null);
  assert.equal(placeusSurfaceForPart('porthole-starboard-5'), null);
  assert.equal(placeusSurfaceForPart('sensor-array'), 'placeus-sensor');
  assert.equal(placeusSurfaceForPart('antenna'), 'placeus-antenna');
  assert.equal(placeusSurfaceForPart('unknown-part'), null);
});

test('Ixion mapping is by mesh kind; the cockpit dome is real glass', () => {
  assert.equal(ixionSurfaceForMesh('cockpit-dome'), null);
  assert.equal(ixionSurfaceForMesh('hall', 0), 'ixion-hall-1');
  assert.equal(ixionSurfaceForMesh('hall', 3), 'ixion-hall-4');
  assert.equal(ixionSurfaceForMesh('pod', 1), 'ixion-pod-2');
  assert.equal(ixionSurfaceForMesh('track'), 'ixion-track');
  assert.equal(ixionSurfaceForMesh('hull'), 'ixion-hull');
  assert.equal(ixionSurfaceForMesh('belly'), 'ixion-belly');
  assert.equal(ixionSurfaceForMesh('hollow-wall'), 'ixion-hollow-wall');
  assert.equal(ixionSurfaceForMesh('ring-deck'), 'ixion-ring-deck');
  assert.equal(ixionSurfaceForMesh('nope'), null);
});

test('exterior + interior surfaces cover the whole wrap plan per ship', () => {
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    const ext = shipExteriorSurfaces(ship);
    const interior = wrapInteriorSurfaces(ship);
    assert.equal(ext.length + interior.length, SHIP_WRAP_PLAN[ship].length, `${ship} split covers the plan`);
    assert.equal(new Set([...ext, ...interior]).size, SHIP_WRAP_PLAN[ship].length, `${ship} no surface in both sets`);
  }
  assert.equal(shipExteriorSurfaces('astraeus').length, 11);
  assert.equal(shipExteriorSurfaces('ixion').length, 13);
  assert.equal(shipExteriorSurfaces('placeus').length, 10);
});

test('every exterior surface resolves to a delivered catalog entry', () => {
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    for (const surface of shipExteriorSurfaces(ship)) {
      const catalogId = shipWrapTextureId(ship, surface);
      assert.ok(catalogId, `${ship}:${surface} has a catalog id`);
      const entry = textureById(catalogId);
      assert.ok(entry, `${ship}:${surface} -> ${catalogId} exists`);
      assert.equal(entry.status, 'current', `${catalogId} is current`);
    }
  }
});

test('interior loading rules match the Blade Runner pattern', () => {
  assert.equal(SHIP_INTERIOR_PRELOAD_M, 30);
  assert.equal(SHIP_INTERIOR_CACHE_S, 30);
});

test('Astraeus rooms follow the brief: dome, bridge, spine, hub, ring, engineering, reactor', () => {
  const ids = shipInteriorRooms('astraeus').map((r) => r.id);
  assert.deepEqual(ids, ['dome', 'bridge', 'spine', 'hub', 'ring', 'engineering', 'reactor']);
  assert.equal(shipInteriorRoom('astraeus', 'dome').floor, 'astraeus-dome-floor');
  assert.equal(shipInteriorRoom('astraeus', 'bridge').console.variant, 'bridge');
  assert.equal(shipInteriorRoom('astraeus', 'reactor').wall, 'astraeus-reactor-wall');
});

test('Ixion rooms follow the brief: cockpit, 4 halls, ring deck, pods, drive room', () => {
  const ids = shipInteriorRooms('ixion').map((r) => r.id);
  assert.deepEqual(ids, ['cockpit', 'hall-east', 'hall-west', 'hall-north', 'hall-south', 'ring-east', 'ring-west', 'ring-north', 'pod-room', 'drive-room']);
  assert.equal(shipInteriorRoom('ixion', 'cockpit').console.variant, 'cockpit-ixion');
  assert.equal(shipInteriorRoom('ixion', 'pod-room').console.variant, 'pod');
  assert.equal(shipInteriorRoom('ixion', 'drive-room').y0, -4);
});

test('Placeus rooms follow the brief: farm top, food middle, med bottom, cockpit, pods, engine', () => {
  const ids = shipInteriorRooms('placeus').map((r) => r.id);
  assert.deepEqual(ids, ['farm', 'food-court', 'med-bay', 'cockpit', 'pod-room', 'engine-room']);
  assert.equal(shipInteriorRoom('placeus', 'farm').deck, 'top');
  assert.equal(shipInteriorRoom('placeus', 'food-court').deck, 'middle');
  assert.equal(shipInteriorRoom('placeus', 'med-bay').deck, 'bottom');
  assert.equal(shipInteriorRoom('placeus', 'med-bay').console.variant, 'medbay');
  assert.equal(shipInteriorRoom('placeus', 'cockpit').console.variant, 'cockpit-placeus');
  assert.equal(shipInteriorRoom('placeus', 'pod-room').console.variant, 'pod');
  assert.deepEqual(shipInteriorDeckRooms('placeus', 'middle').map((r) => r.id), ['food-court', 'cockpit', 'pod-room']);
});

test('Placeus pod deck is provisional, not decided (open decision 9)', () => {
  const podRoom = shipInteriorRoom('placeus', 'pod-room');
  assert.ok(podRoom.note && podRoom.note.includes('PROVISIONAL'), 'pod room is flagged provisional');
  assert.ok(podRoom.note.includes('open decision 9'), 'pod room names open decision 9');
});

test('Ixion long shares the small interior — no separate long interior', () => {
  assert.equal(IXION_LONG_SHARES_INTERIOR, true);
  assert.equal(shipInterior('ixion-long'), SHIP_INTERIORS.ixion);
  assert.equal(shipInterior('nope'), null);
});

test('every interior surface is in the wrap plan with a delivered graphic', () => {
  assert.deepEqual(missingInteriorGraphics(textureById), []);
  for (const ship of ['astraeus', 'ixion', 'placeus']) {
    for (const surface of shipInteriorSurfaces(ship)) {
      assert.ok(shipWrapTextureId(ship, surface), `${ship}:${surface} is a plan row`);
    }
  }
});

test('consoles sit in rooms, with a button set + labels for every button', () => {
  const consoles = [
    ...shipInteriorConsoles('astraeus'),
    ...shipInteriorConsoles('ixion'),
    ...shipInteriorConsoles('placeus'),
  ];
  assert.equal(consoles.length, 6, 'bridge + ixion cockpit + placeus cockpit + medbay + 2 pod consoles');
  const variants = consoles.map((c) => c.variant).sort();
  assert.deepEqual(variants, ['bridge', 'cockpit-ixion', 'cockpit-placeus', 'medbay', 'pod', 'pod']);
  for (const variant of Object.keys(CONSOLE_BUTTON_SETS)) {
    const buttons = CONSOLE_BUTTON_SETS[variant];
    assert.ok(buttons.length > 0, `${variant} has buttons`);
    for (const id of buttons) {
      assert.ok(CONSOLE_BUTTON_LABELS[id], `${variant} button ${id} has a label`);
    }
  }
  // The Med Bay console is the doorway set (open decisions 5-7 stay open).
  assert.deepEqual(CONSOLE_BUTTON_SETS.medbay, ['shop', 'doctor', 'ask', 'therapy', 'emergency']);
  // Pod consoles run housing only.
  assert.deepEqual(CONSOLE_BUTTON_SETS.pod, ['pod']);
});
