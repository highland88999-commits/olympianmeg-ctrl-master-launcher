// tests/solar-suite-round2.test.mjs
// SOLAR SUITE Round 2 (Merlin "Continue" Dec 12, 2026): planets
// wear catalog wraps, texture picker data, building + landscape
// blueprints per element, placement size slider + validator
// re-check, proofing gate, render wiring, route mounting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  ARCHETYPE_WRAPS, defaultWrapFor, offerableWraps, pickerWraps,
  isOfferableWrapId, planetWrap, wrapAnimationFor,
  distinctGraphicsUsed, graphicsAllowance, CUSTOM_GRAPHICS_HOOK,
  FREE_GRAPHICS_PER_SYSTEM,
} from '../lib/solar/wraps.js';
import {
  BUILDING_BLUEPRINTS, LANDSCAPE_BLUEPRINTS, INTERIOR_BLUEPRINTS,
  CITY_BLUEPRINTS, ALL_BLUEPRINTS, blueprintById, blueprintsForElement,
  proofBlueprint, proofAllBlueprints, validateBlueprintPlacement,
  placeBlueprint, resizePlacement, removePlacement, applyPlanetWrap,
  applyPlacementWrap, clampScale, sizeRangeFor, HEAT_PROOF_FINISHES,
  GROUND_ELEMENTS, NO_GROUND_ELEMENTS, terrainHeightAtFor,
} from '../lib/solar/blueprints.js';
import { PLANET_ARCHETYPES } from '../lib/solar/planets.js';
import { createSystem, planetFromPick } from '../lib/solar/systems.js';
import { textureById } from '../lib/textures/catalog.js';
import { INTERIOR_REGISTRY, RUIN_TYPES } from '../lib/blade-runner/interiors.js';

const OUT = { x: 2000, y: 0, z: 0 };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('every archetype wears a current catalog wrap (reuse first)', () => {
  for (const arch of PLANET_ARCHETYPES) {
    const def = defaultWrapFor(arch.id);
    assert.ok(def, arch.id);
    const entry = textureById(def.wrapId);
    assert.ok(entry, `${arch.id} wrap ${def.wrapId} in catalog`);
    assert.equal(entry.status, 'current', arch.id);
    assert.ok(entry.file, arch.id);
    if (def.emissiveWrapId) assert.equal(textureById(def.emissiveWrapId).status, 'current');
  }
  assert.equal(ARCHETYPE_WRAPS.volcanic.emissiveWrapId, 'ghost-rider-lava-floors');
  assert.equal(defaultWrapFor('gas').wrapId, 'jupiter1-planet-bands');
  assert.equal(defaultWrapFor('nope'), null);
});

test('picker offers current wraps only — no god/Vault/alternate/unassigned', () => {
  const offered = offerableWraps();
  assert.ok(offered.length > 500);
  for (const t of offered) {
    assert.equal(t.status, 'current', t.id);
    assert.ok(t.file, t.id);
    assert.ok(!t.id.startsWith('god-planet-'), t.id);
    assert.ok(!t.id.startsWith('memory-vault'), t.id);
  }
  assert.equal(isOfferableWrapId('god-planet-ares'), false);
  assert.equal(isOfferableWrapId('kit-pool-water'), false); // unassigned
  assert.equal(isOfferableWrapId('ocean-water'), true);
  // element suggestions lead the table
  assert.equal(pickerWraps({ element: 'volcanic' })[0].id, 'ghost-rider-lava-walls');
  assert.equal(pickerWraps({ element: 'ocean' })[0].id, 'ocean-water');
  assert.ok(pickerWraps({ search: 'lava' }).every((t) => t.id.includes('lava') || t.name.toLowerCase().includes('lava')));
  // custom graphics hook live since Round 7 (upload + guard)
  assert.equal(CUSTOM_GRAPHICS_HOOK.available, true);
});

test('wrap light animates: ocean drift law, lava flicker', () => {
  assert.deepEqual(wrapAnimationFor('ocean-water'), { driftX: 0.008, driftY: 0.005, flicker: 0 });
  assert.ok(wrapAnimationFor('ghost-rider-lava-walls').flicker > 0);
  assert.ok(wrapAnimationFor('rock-stone').driftX > 0);
});

test('planetWrap: pick wins, default otherwise, junk falls back', () => {
  const picked = planetWrap({ archetypeId: 'desert', wrapId: 'ocean-water' });
  assert.equal(picked.wrapId, 'ocean-water');
  assert.equal(picked.isDefault, false);
  const def = planetWrap({ archetypeId: 'desert', wrapId: 'god-planet-ares' });
  assert.equal(def.wrapId, 'rock-sandstone');
  assert.equal(def.isDefault, true);
  assert.equal(planetWrap({ archetypeId: 'volcanic' }).emissiveWrapId, 'ghost-rider-lava-floors');
});

test('blueprint sets: per-element buildings + landscape, none on gas/ringed ground', () => {
  for (const element of GROUND_ELEMENTS) {
    assert.ok(blueprintsForElement(element, 'building').length >= 2, element);
    assert.ok(blueprintsForElement(element, 'landscape').length >= 4, element);
  }
  for (const element of NO_GROUND_ELEMENTS) {
    assert.equal(blueprintsForElement(element, 'building').length, 0, element);
    assert.equal(blueprintsForElement(element, 'interior').length, 0, element);
    assert.ok(blueprintsForElement(element, 'landscape').length >= 1, element);
  }
  // ocean island + stilt gaps closed
  assert.ok(blueprintById('ocean-island-medium'));
  const stilt = blueprintById('ocean-stilt-house');
  assert.ok(stilt.build.pieces.some((p) => p.pieceId === 'foundation-piling'));
  assert.ok(stilt.build.pieces.some((p) => p.pieceId === 'dock-jetty'));
  // volcanic heat-proof set only
  for (const bp of blueprintsForElement('volcanic', 'building')) {
    for (const piece of bp.build.pieces) {
      assert.ok(HEAT_PROOF_FINISHES.includes(piece.finish), `${bp.id} ${piece.pieceId} ${piece.finish}`);
    }
  }
  // ids unique
  assert.equal(new Set(ALL_BLUEPRINTS.map((b) => b.id)).size, ALL_BLUEPRINTS.length);
  assert.equal(ALL_BLUEPRINTS.length,
    BUILDING_BLUEPRINTS.length + LANDSCAPE_BLUEPRINTS.length
    + INTERIOR_BLUEPRINTS.length + CITY_BLUEPRINTS.length);
});

test('interior blueprints name built registry interiors; kit surfaces current', () => {
  for (const bp of INTERIOR_BLUEPRINTS) {
    if (bp.interiorId.startsWith('ruin-')) {
      assert.ok(RUIN_TYPES.includes(bp.interiorId.slice(5)), bp.interiorId);
    } else {
      const entry = INTERIOR_REGISTRY[bp.interiorId];
      assert.ok(entry, bp.interiorId);
      assert.equal(entry.status, 'built', bp.interiorId);
    }
    for (const id of bp.surfaces) assert.ok(isOfferableWrapId(id), id);
  }
});

test('proofing gate: every blueprint places, sits, reads, works, survives', () => {
  const gate = proofAllBlueprints();
  assert.equal(gate.ok, true, JSON.stringify(gate.failed));
  assert.equal(gate.passed, gate.total);
  for (const bp of ALL_BLUEPRINTS) {
    const proof = proofBlueprint(bp);
    assert.deepEqual(proof.checks.map((c) => c.id),
      ['places', 'sits', 'reads', 'works', 'survives'], bp.id);
  }
});

test('size slider ranges per type; resize re-checks the validator', () => {
  assert.equal(clampScale('building', 9), 2);
  assert.equal(clampScale('building', 0.1), 0.5);
  assert.equal(clampScale('rock', 9), 4);
  assert.equal(clampScale('rock', 0.01), 0.25);
  assert.equal(sizeRangeFor(blueprintById('rocky-rock')).max, 4);
  assert.equal(sizeRangeFor(blueprintById('terran-meadow-cottage')).max, 2);
  // out-of-range size refused in plain words
  const bad = validateBlueprintPlacement(blueprintById('terran-meadow-cottage'), 'terran', 3);
  assert.equal(bad.ok, false);
  assert.match(bad.reasons.join(' '), /Size must slide/);
  // wrong element refused; gas giant ground building refused
  assert.equal(validateBlueprintPlacement(blueprintById('volcanic-forge'), 'ocean', 1).ok, false);
  const gas = validateBlueprintPlacement(blueprintById('terran-meadow-cottage'), 'gas-giant', 1);
  assert.match(gas.reasons.join(' '), /no solid ground|has none/);
  // every building validates at both slider ends on its element
  for (const bp of BUILDING_BLUEPRINTS) {
    for (const scale of [0.5, 1, 2]) {
      const v = validateBlueprintPlacement(bp, bp.elements[0], scale);
      assert.equal(v.ok, true, `${bp.id} @${scale}: ${v.reasons.join('; ')}`);
    }
  }
});

test('terrain ground truth: island rises through the waterline, gas has none', () => {
  const island = terrainHeightAtFor('ocean', 'island');
  assert.ok(island(14, 14.3) > 2.2);
  assert.equal(island(0, 0), 0);
  assert.equal(terrainHeightAtFor('ocean', 'water')(14, 14.3), 0);
  assert.equal(terrainHeightAtFor('gas-giant'), null);
  assert.equal(terrainHeightAtFor('ringed'), null);
});

test('alter flow: place, resize, dress, remove — original untouched', () => {
  const { system } = createSystem({
    position: OUT, starType: 'yellow', baseInterior: 'mars-outpost', ringCount: 3,
    planets: [{ archetypeId: 'ocean' }, { archetypeId: 'volcanic' }],
  });
  const placed = placeBlueprint(system, 'planet-1', 'ocean-island-medium', 1.5, 1000);
  assert.ok(placed.system);
  assert.equal(placed.placement.scale, 1.5);
  assert.equal(system.planets[0].placements.length, 0); // immutable
  const resized = resizePlacement(placed.system, 'planet-1', placed.placement.id, 2);
  assert.equal(resized.system.planets[0].placements[0].scale, 2);
  assert.equal(resizePlacement(placed.system, 'planet-1', placed.placement.id, 9).error,
    'placement-refused');
  const dressed = applyPlacementWrap(resized.system, 'planet-1', placed.placement.id, 'rock-stone');
  assert.equal(dressed.system.planets[0].placements[0].wrapId, 'rock-stone');
  const wrapped = applyPlanetWrap(dressed.system, 'planet-2', 'fire-flames');
  assert.equal(wrapped.system.planets[1].wrapId, 'fire-flames');
  assert.equal(applyPlanetWrap(system, 'planet-1', 'god-planet-ares').error, 'unknown-wrap');
  const removed = removePlacement(wrapped.system, 'planet-1', placed.placement.id);
  assert.equal(removed.system.planets[0].placements.length, 0);
  // volcanic timber blueprint never places (element filter)
  assert.equal(placeBlueprint(system, 'planet-2', 'terran-meadow-cottage', 1).error,
    'placement-refused');
  assert.ok(placeBlueprint(system, 'planet-2', 'volcanic-forge', 1).system);
});

test('birth picks carry wrap + starting blueprint; junk dropped', () => {
  const p = planetFromPick({
    archetypeId: 'ocean', wrapId: 'wallace-pool-water',
    blueprintId: 'ocean-stilt-house', blueprintScale: 1.25,
  }, 0);
  assert.equal(p.wrapId, 'wallace-pool-water');
  assert.equal(p.placements.length, 1);
  assert.equal(p.placements[0].blueprintId, 'ocean-stilt-house');
  assert.equal(p.placements[0].scale, 1.25);
  const junk = planetFromPick({
    archetypeId: 'gas-giant', wrapId: 'god-planet-ares', blueprintId: 'terran-meadow-cottage',
  }, 1);
  assert.equal(junk.wrapId, null);
  assert.equal(junk.placements.length, 0);
});

test('distinct graphics: base wrap free, picks count once, allowance records', () => {
  const { system } = createSystem({
    position: OUT, starType: 'yellow', baseInterior: 'mars-outpost',
    planets: [{ archetypeId: 'terran' }, { archetypeId: 'ocean', wrapId: 'rock-stone' }],
  });
  assert.deepEqual(distinctGraphicsUsed(system), ['rock-stone']);
  const allowance = graphicsAllowance(system);
  assert.equal(allowance.used, 1);
  assert.equal(allowance.freeAllowance, FREE_GRAPHICS_PER_SYSTEM);
  assert.equal(allowance.priceDueCents, 0);
  const many = {
    planets: Array.from({ length: 25 }, (_, i) => ({
      archetypeId: 'rocky', wrapId: pickerWraps({}).filter((t) => t.id !== 'rock-stone')[i].id, placements: [],
    })),
  };
  const over = graphicsAllowance(many);
  assert.equal(over.used, 25);
  assert.equal(over.extra, 5);
  assert.equal(over.priceDueCents, 25);
});

test('render wiring: mirrored wraps, animated light, placements, atmosphere', () => {
  const src = read('lib/solar/render.js');
  assert.match(src, /MirroredRepeatWrapping/);
  assert.match(src, /wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(src, /wrapT = THREE\.MirroredRepeatWrapping/);
  assert.match(src, /planetWrap\(p\)/);
  assert.match(src, /emissiveMap/);
  assert.match(src, /placementMesh/);
  assert.match(src, /p\.placements/);
  assert.match(src, /atmosphere/);
  assert.match(src, /AmbientLight/); // nothing fully dark
  assert.match(src, /RING_RADII/); // ring bands 1–5 stay
});

test('route mounts the scene; picker + browser + builder wired', () => {
  assert.ok(existsSync(new URL('../app/solar-suite/page.jsx', import.meta.url)));
  const page = read('components/solar/SolarSystemPage.jsx');
  assert.match(page, /SystemView/);
  assert.match(page, /loadSystems/);
  const suite = read('components/solar/SolarSuite.jsx');
  assert.match(suite, /PlanetBuilder/);
  assert.match(suite, /TexturePicker/);
  assert.match(suite, /blueprintsForElement/);
  assert.match(suite, /\/solar-suite/);
  assert.match(suite, /export function SystemView/);
  const picker = read('components/solar/TexturePicker.jsx');
  assert.match(picker, /CUSTOM_GRAPHICS_HOOK/);
  assert.match(picker, /Select for the/);
  assert.match(picker, /role="listbox"/);
  const browser = read('components/solar/BlueprintBrowser.jsx');
  assert.match(browser, /proofBlueprint/);
  assert.match(browser, /type="range"/);
  // fullscreen stays top-right in the system view
  assert.match(suite, /aria-label="Fullscreen"[\s\S]{0,400}right: 16/);
});

test('Round 6 wraps landed: 10 registered current, placeholders replaced', () => {
  // Graphics Muse solar-suite-r6.zip via Merlin, Dec 13 2026 —
  // verified 10/10 (md5 + 1170x1170) against the filled map.
  const landed = [
    'solar-terran-continents', 'solar-jungle-canopy', 'solar-beach-sand',
    'solar-reef-coral', 'solar-dune-sea', 'solar-glacier-ice',
    'solar-caldera-basalt', 'solar-meadow-grass', 'solar-mist-hollow',
    'solar-canyon-rock',
  ];
  for (const id of landed) {
    const entry = textureById(id);
    assert.ok(entry, id);
    assert.equal(entry.status, 'current', id);
    assert.equal(entry.file, `/textures/solar-suite/${id}.jpg`, id);
    assert.equal(entry.width, 1170, id);
    assert.equal(entry.height, 1170, id);
    assert.ok(existsSync(new URL(`../public${entry.file}`, import.meta.url)), id);
    assert.equal(isOfferableWrapId(id), true, id);
  }
  // archetype defaults wear the real graphics now
  assert.equal(ARCHETYPE_WRAPS.terran.wrapId, 'solar-terran-continents');
  assert.equal(ARCHETYPE_WRAPS.terran.placeholder, false);
  assert.equal(ARCHETYPE_WRAPS.jungle.wrapId, 'solar-jungle-canopy');
  assert.equal(ARCHETYPE_WRAPS.jungle.placeholder, false);
  // landscape surfaces swapped off their stand-ins
  const wears = (bpId, wrapId) => {
    const bp = blueprintById(bpId);
    assert.equal(bp.wrapId, wrapId, bpId);
    assert.equal(bp.placeholder, false, bpId);
  };
  wears('terran-meadow', 'solar-meadow-grass');
  wears('terran-hill', 'solar-meadow-grass');
  wears('ocean-island-small', 'solar-beach-sand');
  wears('ocean-atoll', 'solar-beach-sand');
  wears('ocean-reef', 'solar-reef-coral');
  wears('desert-dune-sea', 'solar-dune-sea');
  wears('desert-mesa', 'solar-dune-sea');
  wears('desert-canyon', 'solar-canyon-rock');
  wears('ice-glacier', 'solar-glacier-ice');
  wears('ice-iceberg', 'solar-glacier-ice');
  wears('jungle-mist-hollow', 'solar-mist-hollow');
  wears('volcanic-caldera', 'solar-caldera-basalt');
  // picker suggestions lead with the landed wraps
  assert.equal(pickerWraps({ element: 'terran' })[0].id, 'solar-terran-continents');
  assert.equal(pickerWraps({ element: 'jungle' })[0].id, 'solar-jungle-canopy');
  // light animates: caldera embers flicker, terran clouds drift
  assert.ok(wrapAnimationFor('solar-caldera-basalt').flicker > 0);
  assert.ok(wrapAnimationFor('solar-terran-continents').driftX > 0);
});
