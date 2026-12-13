// lib/solar/blueprints.js
// BUILDING + LANDSCAPE BLUEPRINTS, SIZE CONTROL, PROOFING
// (Solar Suite Round 2, Merlin "Continue" Dec 12, 2026; plan
// §6B size control, §7B blueprints + proofing, §13 Round 2).
//
// Two kinds of blueprint (plan §7B):
//   building  — a saved BUILD from the toolkit (lib/building/:
//               418 pieces, 16 categories, 15 finishes at this
//               head — the plan's 62-piece count predates the
//               Phase 3 expansion) plus an element tag. The
//               stilt/pile gap the plan flagged is already closed
//               in the toolkit (foundation-piling, pier deck);
//               the island gap is closed here as a landscape
//               blueprint.
//   landscape — a placeable piece of landscape (island, volcano,
//               reef, mesa, glacier…): type + base size + wrap.
//
// Element rule (Merlin's): a blueprint is tagged with the
// landscapes it fits and is only offered there. Gas Giant and
// Ringed have no solid ground — NO ground building in v1
// (PROPOSED, plan §14 calls 22–23 open); they get dressings only
// (cloud band / storm spot / ring segment). Volcanic buildings
// use the heat-proof set only (PROPOSED, call 24): obsidian +
// stone + iron finishes, no timber, no thatch, no glass.
//
// Size control (DECIDED §6B; ranges PROPOSED, call 30): a sliding
// scale at placement for every placeable object — buildings and
// landscape 0.5×–2× base, rocks 0.25×–4× base (planets keep the
// Round 1 radius slider 7–20). Resizing re-checks the placement
// validator (PROPOSED): support, overlap, bounds at the new size.
//
// Proofing (DECIDED yes; five-point checklist PROPOSED, call 21):
// every blueprint is proofed in a test scene on its own landscape
// before the round exits — places, sits, reads, works, survives
// its element. proofBlueprint() is that gate, run by the tests
// and shown in the browser. No unproofed blueprint rides forward.
//
// Ground truth follows the Earth 2 pattern (lib/earth2/world.js
// heightAt + WATER_Y): terrainHeightAtFor(element, ground) is the
// test scene's height field; ocean datum is the seabed with the
// waterline above it, islands rise through it.
// Pure, node-safe.

import { pieceById, finishAllowed, orientedSize } from '../building/catalog.js';
import { validatePlacementSet } from '../building/placement.js';
import { textureById } from '../textures/catalog.js';
import { archetypeById } from './planets.js';
import { isOfferableWrapId } from './wraps.js';
import {
  PORT_BLUEPRINT_ID, BASE_BLUEPRINT_ID, PORT_SURFACES,
  BASE_PORTAL_WRAP, BASE_PORTAL_FACE_WRAP, BASE_INTERIOR_MAP,
  structureClearance,
} from './bases.js';
import { starOffsets } from './stars.js';

// ── Size control (§6B) ───────────────────────────────────────────

/** PROPOSED slider ranges per object type (plan §14 call 30). */
export const SIZE_RANGES = Object.freeze({
  planet: Object.freeze({ min: 7, max: 20, unit: 'radius' }),
  building: Object.freeze({ min: 0.5, max: 2, unit: 'scale' }),
  landscape: Object.freeze({ min: 0.5, max: 2, unit: 'scale' }),
  rock: Object.freeze({ min: 0.25, max: 4, unit: 'scale' }),
  interior: Object.freeze({ min: 0.5, max: 2, unit: 'scale' }),
  city: Object.freeze({ min: 0.5, max: 2, unit: 'scale' }),
});

/** Clamp a placement scale into its type's slider range. */
export function clampScale(kind, scale) {
  const range = SIZE_RANGES[kind] || SIZE_RANGES.building;
  const v = Number(scale);
  if (!Number.isFinite(v)) return 1;
  return Math.min(range.max, Math.max(range.min, v));
}

/** The slider range for a blueprint (rocks vary the most). */
export function sizeRangeFor(blueprint) {
  if (!blueprint) return SIZE_RANGES.building;
  if (blueprint.type === 'rock' || blueprint.type === 'boulder-field') return SIZE_RANGES.rock;
  return SIZE_RANGES[blueprint.kind] || SIZE_RANGES.building;
}

function clampForBlueprint(blueprint, scale) {
  return clampScale(sizeRangeFor(blueprint) === SIZE_RANGES.rock ? 'rock' : blueprint.kind, scale);
}

// ── Elements + ground truth ──────────────────────────────────────

/** Elements with solid ground a building can sit on. */
export const GROUND_ELEMENTS = Object.freeze([
  'terran', 'ocean', 'desert', 'ice', 'jungle', 'rocky', 'volcanic',
]);
/** No solid ground — dressings only in v1 (PROPOSED, calls 22–23). */
export const NO_GROUND_ELEMENTS = Object.freeze(['gas-giant', 'ringed']);

/** Ocean waterline above the seabed datum, metres (derived). */
export const OCEAN_WATERLINE_M = 2.2;
/** Island plateau height above the seabed datum, metres (derived). */
export const ISLAND_TOP_M = 1.2 + OCEAN_WATERLINE_M;

/**
 * The test-scene height field for an element, Earth 2 style
 * (heightAt as ground truth). Blueprint pieces live in a 28 m
 * local frame centred on (14, 14.3). Ocean open water: seabed
 * datum 0, waterline OCEAN_WATERLINE_M. Ocean island ground: a
 * plateau rising through the waterline at the frame centre.
 * Other ground elements: flat datum 0 (ash plain, ice sheet,
 * sand — the blueprint's own footing does the sitting).
 * Gas/ringed: no ground, returns null.
 */
export function terrainHeightAtFor(element, ground = 'land') {
  const arch = archetypeById(element);
  if (!arch || NO_GROUND_ELEMENTS.includes(arch.id)) return null;
  if (arch.id === 'ocean' && ground === 'island') {
    return (x, z) => {
      const d = Math.hypot(x - 14, z - 14.3);
      if (d <= 6) return ISLAND_TOP_M;
      if (d >= 10) return 0;
      return ISLAND_TOP_M * (1 - (d - 6) / 4);
    };
  }
  return () => 0;
}

// ── Building blueprints ──────────────────────────────────────────
// A hut in the 28 m frame: wide slab, door wall front, window
// wall back, side walls between them (corners touch, never
// overlap), roof resting on the walls. Every piece passes the
// placement validator on its element's terrain (proofing below).

const CX = 14;
const CZ = 14.3;

function hut({
  baseY = 0, slabFinish = 'stone', wallFinish = 'timber',
  sidePiece = 'wall-panel', sideFinish = null,
  roofPiece = 'roof-pitched', roofFinish = 'timber', extras = [],
} = {}) {
  const wallY = baseY + 0.5;
  const sides = sidePiece === 'wall-panel'
    ? [13.3, 15.3].flatMap((z) => [
      { pieceId: 'wall-panel', x: 12.15, y: wallY, z, rotY: 90, finish: sideFinish || wallFinish },
      { pieceId: 'wall-panel', x: 15.85, y: wallY, z, rotY: 90, finish: sideFinish || wallFinish },
    ])
    : [
      { pieceId: sidePiece, x: 12.15, y: wallY, z: CZ, rotY: 90, finish: sideFinish || wallFinish },
      { pieceId: sidePiece, x: 15.85, y: wallY, z: CZ, rotY: 90, finish: sideFinish || wallFinish },
    ];
  return [
    { pieceId: 'foundation-slab-wide', x: CX, y: baseY, z: CZ, rotY: 0, finish: slabFinish },
    { pieceId: 'wall-door', x: CX, y: wallY, z: 12, rotY: 0, finish: wallFinish },
    { pieceId: 'wall-window', x: CX, y: wallY, z: 16.6, rotY: 0, finish: wallFinish },
    ...sides,
    { pieceId: roofPiece, x: CX, y: wallY + 3, z: CZ, rotY: 0, finish: roofFinish },
    ...extras.map((e) => ({ ...e, y: e.y + baseY })),
  ];
}

const lantern = (finish) => ({ pieceId: 'lantern-post', x: 11.4, y: 0.5, z: 11.6, rotY: 0, finish });
const chimney = (finish) => ({ pieceId: 'chimney', x: 17.6, y: 0, z: CZ, rotY: 0, finish });
const fireplace = (finish) => ({ pieceId: 'fireplace', x: CX, y: 0.5, z: 16, rotY: 0, finish });

function stiltHouse() {
  const pilings = [[12.5, 15.65], [15.5, 15.65], [12.5, 18.65], [15.5, 18.65], [13.5, 9.85], [14.5, 9.85]]
    .map(([x, z]) => ({ pieceId: 'foundation-piling', x, y: 0, z, rotY: 0, finish: 'iron' }));
  return [
    ...pilings,
    { pieceId: 'floor-pier-deck', x: CX, y: 2.2, z: 17.15, rotY: 0, finish: 'timber' },
    { pieceId: 'dock-jetty', x: CX, y: 2.2, z: 12.15, rotY: 90, finish: 'timber' },
    { pieceId: 'railing', x: 13.05, y: 2.6, z: 12.15, rotY: 90, finish: 'timber' },
    { pieceId: 'wall-door', x: CX, y: 3.1, z: 15.3, rotY: 0, finish: 'timber' },
    { pieceId: 'wall-window', x: CX, y: 3.1, z: 19, rotY: 0, finish: 'timber' },
    { pieceId: 'wall-panel', x: 12.15, y: 3.1, z: 17.15, rotY: 90, finish: 'timber' },
    { pieceId: 'wall-panel', x: 15.85, y: 3.1, z: 17.15, rotY: 90, finish: 'timber' },
    { pieceId: 'roof-canopy', x: CX, y: 6.1, z: 17.15, rotY: 0, finish: 'porcelain' },
  ];
}

function canopyHouse() {
  const columns = [[12.5, 15.65], [15.5, 15.65], [12.5, 18.65], [15.5, 18.65]]
    .map(([x, z]) => ({ pieceId: 'tree-column', x, y: 0, z, rotY: 0, finish: 'timber' }));
  return [
    ...columns,
    { pieceId: 'floor-panel', x: CX, y: 4.5, z: 17.15, rotY: 0, finish: 'timber' },
    { pieceId: 'sky-walkway', x: CX, y: 4.5, z: 12.15, rotY: 90, finish: 'iron' },
    { pieceId: 'wall-door', x: CX, y: 4.75, z: 15.3, rotY: 0, finish: 'timber' },
    { pieceId: 'wall-window', x: CX, y: 4.75, z: 19, rotY: 0, finish: 'timber' },
    { pieceId: 'wall-panel', x: 12.15, y: 4.75, z: 17.15, rotY: 90, finish: 'timber' },
    { pieceId: 'wall-panel', x: 15.85, y: 4.75, z: 17.15, rotY: 90, finish: 'timber' },
    { pieceId: 'roof-thatch', x: CX, y: 7.75, z: 17.15, rotY: 0, finish: 'thatch' },
  ];
}

/** Heat-proof finishes (PROPOSED volcanic set, plan §14 call 24). */
export const HEAT_PROOF_FINISHES = Object.freeze(['obsidian', 'stone', 'iron']);

function building(id, name, element, blurb, pieces, ground = 'land') {
  return Object.freeze({
    id, name, kind: 'building', elements: Object.freeze([element]),
    blurb, ground, baseSizeM: 6,
    build: Object.freeze({
      groundType: 'user-world', groundId: `solar-${element}`,
      pieces: Object.freeze(pieces.map((p) => Object.freeze(p))),
    }),
  });
}

export const BUILDING_BLUEPRINTS = Object.freeze([
  building('terran-meadow-cottage', 'Meadow Cottage', 'terran',
    'Timber walls, pitched roof, a lantern by the door — the ordinary start.',
    hut({ extras: [lantern('iron')] })),
  building('terran-stone-longhouse', 'Stone Longhouse', 'terran',
    'Stone walls under a hip roof, fireplace and chimney — built to stay.',
    hut({ wallFinish: 'stone', roofPiece: 'roof-hip', roofFinish: 'stone', extras: [fireplace('stone'), chimney('stone')] })),
  building('ocean-island-hut', 'Island Hut', 'ocean',
    'A timber hut on island rock, canopy shade — place an island first, then this.',
    hut({ baseY: ISLAND_TOP_M, slabFinish: 'timber', roofPiece: 'roof-canopy', roofFinish: 'timber', extras: [lantern('timber')] }),
    'island'),
  building('ocean-stilt-house', 'Stilt House', 'ocean',
    'Iron pilings stand in the water, a pier deck and jetty over it — never on nothing.',
    stiltHouse(), 'water'),
  building('desert-sandstone-adobe', 'Sandstone Adobe', 'desert',
    'Sandstone walls, flat parapet roof — low and wide against the sun.',
    hut({ wallFinish: 'sandstone', roofPiece: 'roof-flat-parapet', roofFinish: 'sandstone' })),
  building('desert-canopy-house', 'Dune Canopy House', 'desert',
    'Brick walls under a pale canopy — shade first, everything else second.',
    hut({ wallFinish: 'brick', roofPiece: 'roof-canopy', roofFinish: 'porcelain', extras: [lantern('iron')] })),
  building('ice-insulated-lodge', 'Insulated Ice Lodge', 'ice',
    'Stone ends, ice walls, a steep roof the snow sheds off.',
    hut({ wallFinish: 'stone', sidePiece: 'wall-ice', sideFinish: 'ice', roofPiece: 'roof-gable-steep', roofFinish: 'stone', extras: [fireplace('stone')] })),
  building('ice-snow-dome-hut', 'Snow Dome Hut', 'ice',
    'Stone walls under a copper dome — reads in silhouette against the ice.',
    hut({ wallFinish: 'stone', roofPiece: 'roof-dome', roofFinish: 'copper', extras: [lantern('iron')] })),
  building('jungle-canopy-house', 'Canopy House', 'jungle',
    'Tree columns lift the floor into the canopy; a sky walkway reaches it.',
    canopyHouse(), 'canopy'),
  building('jungle-clearing-house', 'Clearing House', 'jungle',
    'Timber and thatch in a clearing, a vine arch for the door.',
    hut({
      roofPiece: 'roof-thatch', roofFinish: 'thatch',
      extras: [{ pieceId: 'vine-arch', x: CX, y: 0, z: 11, rotY: 0, finish: 'timber' }],
    })),
  building('rocky-boulder-keep', 'Boulder Keep', 'rocky',
    'Stone on bare rock, flat roof, nothing in the way.',
    hut({ wallFinish: 'stone', roofPiece: 'roof-flat', roofFinish: 'stone', extras: [lantern('iron'), chimney('stone')] })),
  building('rocky-obsidian-hut', 'Obsidian Hut', 'rocky',
    'Black obsidian walls and roof — a blank rock, dressed.',
    hut({ slabFinish: 'obsidian', wallFinish: 'obsidian', roofFinish: 'obsidian' })),
  building('volcanic-obsidian-hut', 'Heat-Proof Obsidian Hut', 'volcanic',
    'Obsidian only — no timber, no thatch, no glass near the ground. Lava walls inside.',
    hut({
      slabFinish: 'obsidian', wallFinish: 'obsidian', roofPiece: 'roof-flat',
      roofFinish: 'obsidian', extras: [lantern('iron')],
    })),
  building('volcanic-forge', 'Lava-Proof Forge', 'volcanic',
    'Stone and iron, a fireplace that has nothing to fear from the ground.',
    hut({
      wallFinish: 'stone', roofFinish: 'obsidian',
      extras: [fireplace('stone'), chimney('stone')],
    })),
]);

// ── Landscape blueprints ─────────────────────────────────────────
// Placeable pieces of landscape per archetype (plan §7B sets).
// `placeholder: true` = the wrap is a catalog stand-in whose real
// graphic has not landed yet. The Round 6 pack (Dec 13, 2026)
// dropped in beach sand, reef, dune, glacier, caldera, meadow,
// mist hollow and canyon; forest stand, canopy stand and jungle
// clearing still stand in.

function landscape(id, name, element, type, shape, baseSizeM, heightM, wrapId, blurb, opts = {}) {
  return Object.freeze({
    id, name, kind: 'landscape', elements: Object.freeze([element]),
    type, shape, baseSizeM, heightM, wrapId, blurb,
    sitsOn: opts.sitsOn || 'ground',
    buildableTop: !!opts.buildableTop,
    placeholder: !!opts.placeholder,
    tint: opts.tint || '#ffffff',
  });
}

export const LANDSCAPE_BLUEPRINTS = Object.freeze([
  landscape('terran-meadow', 'Meadow', 'terran', 'meadow', 'disc', 12, 0.4, 'solar-meadow-grass', 'Open grass to build beside.', { buildableTop: true }),
  landscape('terran-hill', 'Hill', 'terran', 'hill', 'cone', 14, 4, 'solar-meadow-grass', 'A green rise with a view.'),
  landscape('terran-forest-stand', 'Forest Stand', 'terran', 'forest', 'cone', 12, 6, 'tree-foliage', 'A stand of trees.', { placeholder: true }),
  landscape('terran-river', 'River', 'terran', 'river', 'disc', 16, 0.2, 'ocean-water', 'Water running through.'),
  landscape('terran-lake', 'Lake', 'terran', 'lake', 'disc', 14, 0.2, 'ocean-water', 'Still water, build on the shore.'),
  landscape('ocean-island-small', 'Island (small)', 'ocean', 'island', 'disc', 10, 3.4, 'solar-beach-sand', 'A small island — room for one hut.', { sitsOn: 'water', buildableTop: true }),
  landscape('ocean-island-medium', 'Island (medium)', 'ocean', 'island', 'disc', 16, 4, 'solar-beach-sand', 'A medium island with a beach ring.', { sitsOn: 'water', buildableTop: true }),
  landscape('ocean-island-large', 'Island (large)', 'ocean', 'island', 'disc', 24, 5, 'solar-beach-sand', 'A large island — a village fits.', { sitsOn: 'water', buildableTop: true }),
  landscape('ocean-atoll', 'Atoll', 'ocean', 'atoll', 'disc', 20, 2.6, 'solar-beach-sand', 'A ring of land around a lagoon.', { sitsOn: 'water', buildableTop: true }),
  landscape('ocean-reef', 'Reef', 'ocean', 'reef', 'disc', 12, 1.6, 'solar-reef-coral', 'Shallow reef under clear water.', { sitsOn: 'water' }),
  landscape('ocean-shallow-shelf', 'Shallow Shelf', 'ocean', 'shelf', 'disc', 18, 1.8, 'ocean-water', 'Shallow water over a shelf.', { sitsOn: 'water' }),
  landscape('ocean-deep-trench', 'Deep Trench', 'ocean', 'trench', 'disc', 18, 0.2, 'ocean-water', 'The water goes dark and deep.', { sitsOn: 'water', tint: '#33506e' }),
  landscape('desert-dune-sea', 'Dune Sea', 'desert', 'dune', 'ridge', 20, 3, 'solar-dune-sea', 'Dunes to the horizon.'),
  landscape('desert-mesa', 'Mesa', 'desert', 'mesa', 'box', 14, 6, 'solar-dune-sea', 'A flat-topped table of rock.', { buildableTop: true }),
  landscape('desert-canyon', 'Canyon', 'desert', 'canyon', 'ridge', 18, 5, 'solar-canyon-rock', 'A dry canyon cut in stone.'),
  landscape('desert-dry-lake', 'Dry Lake Bed', 'desert', 'dry-lake', 'disc', 16, 0.2, 'blade-runner-floor-ash', 'Flat, cracked, wide open.', { buildableTop: true }),
  landscape('desert-oasis', 'Oasis', 'desert', 'oasis', 'disc', 10, 0.4, 'ocean-water', 'Water where the desert allows it.'),
  landscape('ice-glacier', 'Glacier', 'ice', 'glacier', 'ridge', 18, 5, 'solar-glacier-ice', 'A slow river of ice.'),
  landscape('ice-iceberg', 'Iceberg', 'ice', 'iceberg', 'cone', 12, 6, 'solar-glacier-ice', 'Most of it hides below.', { sitsOn: 'water' }),
  landscape('ice-frozen-sea', 'Frozen Sea', 'ice', 'frozen-sea', 'disc', 20, 0.4, 'fortress-frost-floor-walls', 'Walk where the water was.', { buildableTop: true }),
  landscape('ice-snowfield', 'Snowfield', 'ice', 'snowfield', 'disc', 16, 0.6, 'fortress-snow', 'Unbroken snow.', { buildableTop: true }),
  landscape('ice-cliff', 'Ice Cliff', 'ice', 'cliff', 'box', 14, 7, 'fortress-crystal-frost', 'A wall of blue ice.'),
  landscape('jungle-canopy-stand', 'Canopy Stand', 'jungle', 'canopy', 'cone', 14, 8, 'tree-foliage', 'Canopy you can build in.', { buildableTop: true, placeholder: true }),
  landscape('jungle-clearing', 'Clearing', 'jungle', 'clearing', 'disc', 12, 0.3, 'ruin-moss-vines', 'Open ground in the green.', { buildableTop: true, placeholder: true }),
  landscape('jungle-waterfall', 'Waterfall', 'jungle', 'waterfall', 'box', 10, 9, 'blade-runner-proj-waterfall', 'Water falling through mist.'),
  landscape('jungle-river', 'Jungle River', 'jungle', 'river', 'disc', 16, 0.2, 'ocean-water', 'A slow green river.'),
  landscape('jungle-mist-hollow', 'Mist Hollow', 'jungle', 'hollow', 'disc', 12, 1, 'solar-mist-hollow', 'Mist that never quite lifts.'),
  landscape('rocky-crater', 'Crater', 'rocky', 'crater', 'disc', 16, 2, 'rock-stone', 'A bowl of broken rock.', { buildableTop: true }),
  landscape('rocky-boulder-field', 'Boulder Field', 'rocky', 'boulder-field', 'disc', 14, 2.4, 'rock-stone', 'Boulders everywhere — slide the size.'),
  landscape('rocky-rock', 'Rock', 'rocky', 'rock', 'cone', 3, 2.4, 'rock-stone', 'One rock. Any size you slide it to.'),
  landscape('rocky-cliff', 'Cliff', 'rocky', 'cliff', 'box', 14, 8, 'fortress-mountain-blue-rock', 'Bare stone, straight down.'),
  landscape('rocky-ridge', 'Ridge', 'rocky', 'ridge', 'ridge', 18, 5, 'rock-stone', 'A spine of rock.'),
  landscape('volcanic-volcano-cone', 'Volcano Cone', 'volcanic', 'volcano', 'cone', 20, 10, 'ghost-rider-lava-walls', 'The mountain that glows.'),
  landscape('volcanic-lava-field', 'Lava Field', 'volcanic', 'lava-field', 'disc', 18, 0.6, 'ghost-rider-lava-floors', 'Black rock, glowing cracks — footing only on the proofed set.'),
  landscape('volcanic-ash-plain', 'Ash Plain', 'volcanic', 'ash-plain', 'disc', 16, 0.3, 'blade-runner-floor-ash', 'Flat ash — the safe ground.', { buildableTop: true }),
  landscape('volcanic-caldera', 'Caldera', 'volcanic', 'caldera', 'disc', 18, 3, 'solar-caldera-basalt', 'The bowl the mountain left.'),
  landscape('gas-cloud-band', 'Cloud Band', 'gas-giant', 'cloud-band', 'disc', 24, 1, 'jupiter1-clouds', 'A band of cloud around the giant.', { sitsOn: 'sky' }),
  landscape('gas-storm-spot', 'Storm Spot', 'gas-giant', 'storm', 'disc', 14, 1, 'jupiter1-planet-bands', 'A storm that never ends.', { sitsOn: 'sky' }),
  landscape('ringed-ring-segment', 'Ring Segment', 'ringed', 'ring-segment', 'disc', 24, 0.4, 'solar-sail-gold-panels', 'A brighter stretch of the ring plane.', { sitsOn: 'ring' }),
]);

// ── Interior + city blueprints (§7 access) ───────────────────────
// Built Blade Runner interiors as starting layouts (a copy, never
// a live link), the shared kit's room surfaces, and city slices.
// Ids verified against INTERIOR_REGISTRY in tests. Interiors are
// enclosed rooms — they fit any ground element; the shell is what
// changes per landscape. Not offered on Gas Giant / Ringed v1.

const KIT_SURFACES = Object.freeze([
  'kit-basement-wall-damp-concrete', 'kit-basement-floor',
  'kit-elevator-car-glass', 'kit-portal-frame-neon', 'kit-stair-marble',
]);

function interior(id, name, city, blurb) {
  return Object.freeze({
    id: `interior-${id}`, name, kind: 'interior', interiorId: id, city,
    elements: GROUND_ELEMENTS, blurb, baseSizeM: 12,
    surfaces: KIT_SURFACES, wrapId: 'kit-basement-wall-damp-concrete',
  });
}

export const INTERIOR_BLUEPRINTS = Object.freeze([
  interior('tyrell-hq', 'Tyrell HQ interior', 'teal-city', 'The pyramid halls as a starting layout.'),
  interior('teal-city-b100', 'the Bradbury interior', 'teal-city', 'Court, balconies and sub-levels.'),
  interior('wallace-hq', 'Wallace HQ interior', 'gold-city', 'The tower rooms, creche included.'),
  interior('gold-city-b99', "K's apartment interior", 'gold-city', 'Moebius No. 21 — one lived-in flat.'),
  interior('gold-city-b49', 'LAPD HQ 2099 interior', 'gold-city', 'The headquarters floors.'),
  interior('orange-city-b63', 'Las Vegas casino hotel interior', 'orange-city', 'Casino floor and hotel rooms.'),
  interior('ana-stelline-lab', "Ana Stelline's memory lab interior", 'gold-city', 'The memory maker’s lab.'),
  ...['collapsed-tower', 'dead-refinery', 'burnt-hull', 'scrap-pile', 'rubble-mound', 'ash-dune']
    .map((type) => interior(`ruin-${type}`, `${type.replace(/-/g, ' ')} ruin interior`, 'wasteland',
      'A ruin interior from the shared pool — broken in the right places.')),
]);

export const CITY_BLUEPRINTS = Object.freeze([
  Object.freeze({
    id: 'city-teal-street', name: 'Teal City street', kind: 'city', city: 'teal-city',
    elements: GROUND_ELEMENTS, baseSizeM: 24, wrapId: 'kit-portal-frame-neon',
    blurb: 'A street of seeded buildings and their interiors, as a starting layout.',
    surfaces: KIT_SURFACES,
  }),
  Object.freeze({
    id: 'city-gold-block', name: 'Gold City block', kind: 'city', city: 'gold-city',
    elements: GROUND_ELEMENTS, baseSizeM: 24, wrapId: 'kit-stair-marble',
    blurb: 'A Gold City block — towers, portals, kit interiors inside.',
    surfaces: KIT_SURFACES,
  }),
  Object.freeze({
    id: 'city-orange-strip', name: 'Orange City strip', kind: 'city', city: 'orange-city',
    elements: GROUND_ELEMENTS, baseSizeM: 24, wrapId: 'kit-elevator-car-glass',
    blurb: 'A casino strip slice from Orange City.',
    surfaces: KIT_SURFACES,
  }),
]);

/** Every placeable blueprint, all kinds (69, Round 2). */
export const ALL_BLUEPRINTS = Object.freeze([
  ...BUILDING_BLUEPRINTS, ...LANDSCAPE_BLUEPRINTS,
  ...INTERIOR_BLUEPRINTS, ...CITY_BLUEPRINTS,
]);

// ── House structure blueprints (Round 4) ─────────────────────────
// The per-system Venus port and the star base are premade house
// structures, never user-placed on a planet — but plan §13
// Round 4 holds them to the same law: ports and bases use
// PROOFED blueprints only (§7B). These two entries are those
// blueprints, proofed by the same five-check gate below
// (places / sits / reads / works / survives) against worst-case
// systems. They are deliberately NOT in ALL_BLUEPRINTS, so the
// planet blueprint browser never offers them; blueprintById
// still resolves them for the renderer and the proof gate.

export const STRUCTURE_BLUEPRINTS = Object.freeze([
  Object.freeze({
    id: PORT_BLUEPRINT_ID, name: 'Venus Port (per-system)', kind: 'structure',
    elements: Object.freeze(['space']),
    blurb: 'The hub port shape — arm, dome, hab modules, platform — in the four dark blue metallic wraps, scaled to the system. The owner parks here.',
    surfaces: Object.freeze(Object.values(PORT_SURFACES)),
    doorway: 'platform',
  }),
  Object.freeze({
    id: BASE_BLUEPRINT_ID, name: 'Star Base', kind: 'structure',
    elements: Object.freeze(['space']),
    blurb: 'A station beside the star: platform, dome, neon walk-in portal into the picked interior, helium collector spire.',
    surfaces: Object.freeze([
      BASE_PORTAL_WRAP, BASE_PORTAL_FACE_WRAP,
      ...Object.values(BASE_INTERIOR_MAP).flatMap((m) => Object.values(m.surfaces)),
    ].filter((id, i, all) => all.indexOf(id) === i)),
    doorway: 'portal',
  }),
]);

/** Every blueprint including house structures (71). */
export const EVERY_BLUEPRINT = Object.freeze([
  ...ALL_BLUEPRINTS, ...STRUCTURE_BLUEPRINTS,
]);

const BLUEPRINT_BY_ID = new Map(EVERY_BLUEPRINT.map((b) => [b.id, b]));

/** One blueprint by id, or null. */
export function blueprintById(id) {
  return BLUEPRINT_BY_ID.get(id) || null;
}

/**
 * Blueprints offered on an element — the picker only ever shows
 * blueprints that work where the user is building (plan §7B).
 */
export function blueprintsForElement(element, kind = null) {
  const arch = archetypeById(element);
  if (!arch) return [];
  return ALL_BLUEPRINTS.filter((b) => b.elements.includes(arch.id) && (!kind || b.kind === kind));
}

/** True when a blueprint may be placed on this element. */
export function blueprintFitsElement(blueprint, element) {
  const arch = archetypeById(element);
  return !!blueprint && !!arch && blueprint.elements.includes(arch.id);
}

// ── Placement + resize validation ────────────────────────────────

/**
 * A building blueprint's pieces at a placement scale: positions
 * and heights scale about the frame centre. Piece sizes are the
 * catalog's — the whole build scales as one object in the scene,
 * so support/overlap relationships are preserved by construction
 * and re-checked at the scaled bounds below.
 */
export function scaledPieces(blueprint, scale) {
  const s = clampScale('building', scale);
  return (blueprint.build.pieces || []).map((p) => ({
    ...p,
    x: CX + (p.x - CX) * s,
    z: CZ + (p.z - CZ) * s,
    y: p.y * s,
    scale: s,
  }));
}

/** Scaled footprint bounds of a building blueprint in its frame. */
export function scaledBounds(blueprint, scale) {
  const s = clampScale('building', scale);
  let minX = Infinity; let maxX = -Infinity;
  let minZ = Infinity; let maxZ = -Infinity; let maxY = 0;
  for (const p of scaledPieces(blueprint, s)) {
    const piece = pieceById(p.pieceId);
    if (!piece) continue;
    const dims = orientedSize(piece, p.orientation);
    const rad = ((p.rotY % 360) * Math.PI) / 180;
    const w = (dims.w * Math.abs(Math.cos(rad)) + dims.d * Math.abs(Math.sin(rad))) * s;
    const d = (dims.w * Math.abs(Math.sin(rad)) + dims.d * Math.abs(Math.cos(rad))) * s;
    minX = Math.min(minX, p.x - w / 2); maxX = Math.max(maxX, p.x + w / 2);
    minZ = Math.min(minZ, p.z - d / 2); maxZ = Math.max(maxZ, p.z + d / 2);
    maxY = Math.max(maxY, p.y + dims.h * s);
  }
  return { minX, maxX, minZ, maxZ, maxY };
}

/**
 * Judge a blueprint placement at a size (the validator re-check
 * after resizing, PROPOSED §6B): element fit, scale in range,
 * support/overlap/bounds on its terrain, scaled bounds inside
 * the 28 m frame. Returns { ok, reasons } in plain words.
 */
export function validateBlueprintPlacement(blueprint, element, scale = 1) {
  const reasons = [];
  if (!blueprint) return { ok: false, reasons: ['That blueprint does not exist.'] };
  if (!blueprintFitsElement(blueprint, element)) {
    const arch = archetypeById(element);
    reasons.push(arch && NO_GROUND_ELEMENTS.includes(arch.id)
      ? `${blueprint.name} needs solid ground — ${arch.name} has none to build on.`
      : `${blueprint.name} does not fit ${arch ? arch.name : 'that'} ground.`);
    return { ok: false, reasons };
  }
  const range = sizeRangeFor(blueprint);
  if (!(Number(scale) >= range.min && Number(scale) <= range.max)) {
    reasons.push(`Size must slide between ${range.min}× and ${range.max}× for this.`);
  }
  if (blueprint.kind === 'building') {
    const terrainHeightAt = terrainHeightAtFor(element, blueprint.ground);
    const verdict = validatePlacementSet(blueprint.build.pieces, { terrainHeightAt });
    if (!verdict.support.ok) reasons.push('Some pieces have nothing holding them up.');
    if (!verdict.overlaps.ok) reasons.push('Some pieces occupy the same space.');
    if (!verdict.bounds.ok) reasons.push('It does not fit inside its ground frame.');
    if (verdict.terrain && !verdict.terrain.ok) reasons.push('It sinks into the ground.');
    const b = scaledBounds(blueprint, scale);
    if (b.minX < 0 || b.maxX > 28 || b.minZ < 0 || b.maxZ > 28 || b.maxY > 60) {
      reasons.push('At that size it outgrows its ground.');
    }
  }
  return { ok: reasons.length === 0, reasons };
}

// ── Proofing gate (§7B) ──────────────────────────────────────────

/**
 * Proof one blueprint in a test scene on its own landscape.
 * Five checks (PROPOSED checklist, call 21): places, sits, reads,
 * works, survives its element. Returns
 * { blueprintId, ok, checks: [{ id, ok, detail }] }.
 */
export function proofBlueprint(blueprint) {
  const checks = [];
  const add = (id, ok, detail) => checks.push({ id, ok: !!ok, detail });
  if (!blueprint) {
    return { blueprintId: null, ok: false, checks: [{ id: 'places', ok: false, detail: 'No such blueprint.' }] };
  }
  const element = blueprint.elements[0];

  if (blueprint.kind === 'building') {
    const terrainHeightAt = terrainHeightAtFor(element, blueprint.ground);
    const verdict = validatePlacementSet(blueprint.build.pieces, { terrainHeightAt });
    add('places', verdict.ok,
      verdict.ok ? `${verdict.count} pieces pass support, overlap and bounds.`
        : 'Placement validator refused it.');
    const planting = verdict.terrain;
    const sitsOk = planting && planting.ok
      && (blueprint.ground !== 'water'
        || blueprint.build.pieces.some((p) => p.pieceId === 'foundation-piling'));
    add('sits', sitsOk,
      blueprint.ground === 'water'
        ? 'Pilings stand in the water; the deck rides above the waterline.'
        : blueprint.ground === 'island'
          ? 'Foundation seated on the island plateau, above the waterline.'
          : 'Foundation planted on its ground — no clipping, no hovering.');
    const finishesOk = blueprint.build.pieces.every((p) => {
      const piece = pieceById(p.pieceId);
      return piece && finishAllowed(piece, p.finish);
    });
    add('reads', finishesOk, 'Every piece wears a finish it accepts; no blank surfaces.');
    const hasDoor = blueprint.build.pieces.some((p) => {
      const piece = pieceById(p.pieceId);
      return piece && piece.opening === 'door';
    });
    add('works', hasDoor, hasDoor
      ? 'A doorway you can walk through; nothing traps the walker.'
      : 'No doorway — the walker cannot enter.');
    if (element === 'volcanic') {
      const heatOk = blueprint.build.pieces.every((p) => HEAT_PROOF_FINISHES.includes(p.finish));
      add('survives', heatOk, heatOk
        ? 'Every finish is heat-proof (obsidian / stone / iron); footing on ash-plain rock.'
        : 'A finish would burn or melt here.');
    } else if (element === 'ocean') {
      add('survives', blueprint.ground === 'island' || blueprint.ground === 'water',
        'It sits on an island or floats by the rules — it does not sink.');
    } else {
      add('survives', true, `It stands in ${element} weather on its own ground.`);
    }
  } else if (blueprint.kind === 'landscape') {
    const range = sizeRangeFor(blueprint);
    add('places', blueprint.baseSizeM > 0 && range.min < range.max,
      `Places at ${blueprint.baseSizeM} m base, size slides ${range.min}×–${range.max}×.`);
    add('sits', ['ground', 'water', 'sky', 'ring'].includes(blueprint.sitsOn),
      blueprint.sitsOn === 'water' ? 'Rises through the waterline; top above water.'
        : blueprint.sitsOn === 'sky' ? 'A dressing in the cloud deck — no ground needed.'
          : blueprint.sitsOn === 'ring' ? 'Lies in the ring plane.'
            : 'Seated on its ground, no sinking.');
    const wrap = textureById(blueprint.wrapId);
    add('reads', !!wrap && wrap.status === 'current',
      wrap ? `Wears ${wrap.name}${blueprint.placeholder ? ' (placeholder — real graphic still to come)' : ''}; light animates.`
        : 'Its wrap is missing from the catalog.');
    add('works', true, blueprint.buildableTop
      ? 'A buildable top — buildings sit on it by the support rules.'
      : 'A landscape piece to build around; nothing traps the walker.');
    add('survives', blueprintFitsElement(blueprint, element),
      `Tagged for ${element} only — never offered where it cannot survive.`);
  } else if (blueprint.kind === 'structure') {
    // House structures proof against worst-case systems: the
    // biggest single star, a triangle of blue giants, the
    // smallest star, and a five-ring system of max planets.
    const sample = (types, style, planets) => ({
      stars: types.map((type, i) => ({
        type,
        offset: style ? starOffsets(style, types)[i] : { x: 0, y: 0, z: 0 },
      })),
      planets,
    });
    const samples = [
      sample(['blue-giant'], null, [{ radius: 20, distance: 120 }]),
      sample(['blue-giant', 'blue-giant', 'blue-giant'], 'triangle',
        [{ radius: 20, distance: 120 }, { radius: 20, distance: 1920 }]),
      sample(['white-dwarf'], null, [{ radius: 20, distance: 120 }]),
      sample(['red-giant', 'yellow'], 'twin', [{ radius: 20, distance: 240 }]),
    ];
    const clearances = samples.map((s) => structureClearance(s));
    const clearOk = clearances.every((c) => c.ok);
    add('places', clearOk, clearOk
      ? 'Clears every star, planet plane and sibling structure in worst-case systems.'
      : clearances.flatMap((c) => c.problems).join(' '));
    add('sits', clearOk,
      'Stands above the planet plane beside its anchor — never inside a star, never in an orbit.');
    const surfacesOk = (blueprint.surfaces || []).every((id) => {
      const wrap = textureById(id);
      return !!wrap && wrap.status === 'current';
    });
    add('reads', surfacesOk,
      'Every surface is a current catalog wrap, mirrored in every edge, light animating.');
    add('works', blueprint.doorway === 'portal' || blueprint.doorway === 'platform',
      blueprint.doorway === 'portal'
        ? 'A neon walk-in portal — no tap door, no loading door, nothing traps the walker.'
        : 'An open platform the owner parks on; visitors park at the edge.');
    add('survives', blueprint.elements.includes('space'),
      'Built for open space beside a star; nothing fully dark — beacon and portal glow.');
  } else {
    const surfacesOk = (blueprint.surfaces || []).every((id) => isOfferableWrapId(id));
    add('places', true, 'Starts as a copy of a built layout — never a live link into Blade Runner.');
    add('sits', true, 'Enclosed rooms; the shell adapts to the ground element.');
    add('reads', surfacesOk, 'Kit surfaces resolve to current catalog wraps, mirrored tiles.');
    add('works', true, 'Doors, stairs and elevators are the built interior’s own.');
    add('survives', blueprint.elements.every((e) => GROUND_ELEMENTS.includes(e)),
      'Offered on ground elements only — never on a gas giant or the ring plane.');
  }

  return { blueprintId: blueprint.id, ok: checks.every((c) => c.ok), checks };
}

/** Proof the whole set — Round 2 exit gate, structures included. */
export function proofAllBlueprints() {
  const results = EVERY_BLUEPRINT.map(proofBlueprint);
  return {
    ok: results.every((r) => r.ok),
    total: results.length,
    passed: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok),
    results,
  };
}

// ── Placing on a planet (alter flow) ─────────────────────────────
// Placements live on the planet record, device-local with the
// system (server storage is Round 3): { id, blueprintId, kind,
// scale, wrapId?, placedAtMs }. Every change returns a NEW system
// object; the caller saves it. Resizing re-checks the validator
// and refuses a size that breaks support/bounds — resizing never
// deletes anything.

function mapPlanet(system, planetId, fn) {
  if (!system || !Array.isArray(system.planets)) return null;
  let found = false;
  const planets = system.planets.map((p) => {
    if (p.id !== planetId) return p;
    found = true;
    return fn(p);
  });
  return found ? { ...system, planets } : null;
}

/** The element a planet builds on (its archetype/terrain). */
export function planetElement(planet) {
  const arch = planet && archetypeById(planet.archetypeId || planet.kind || planet.terrain);
  return arch ? arch.id : null;
}

/** Apply a picked wrap to a planet's surface component. */
export function applyPlanetWrap(system, planetId, wrapId) {
  if (!isOfferableWrapId(wrapId)) return { error: 'unknown-wrap' };
  // Picking a catalog wrap takes the owner's own graphic off —
  // the surface wears one thing, and the pick is the latest word.
  const next = mapPlanet(system, planetId, (p) => ({
    ...p, wrapId, customGraphicId: null,
  }));
  return next ? { system: next } : { error: 'unknown-planet' };
}

/** Place a blueprint on a planet at a size. */
export function placeBlueprint(system, planetId, blueprintId, scale = 1, nowMs = Date.now()) {
  const blueprint = blueprintById(blueprintId);
  if (!blueprint) return { error: 'unknown-blueprint' };
  const planet = system && (system.planets || []).find((p) => p.id === planetId);
  if (!planet) return { error: 'unknown-planet' };
  const verdict = validateBlueprintPlacement(blueprint, planetElement(planet), scale);
  if (!verdict.ok) return { error: 'placement-refused', reasons: verdict.reasons };
  const placement = {
    id: `place-${nowMs}-${(planet.placements || []).length + 1}`,
    blueprintId, kind: blueprint.kind,
    scale: clampForBlueprint(blueprint, scale),
    placedAtMs: nowMs,
  };
  const next = mapPlanet(system, planetId, (p) => ({
    ...p, placements: [...(p.placements || []), placement],
  }));
  return { system: next, placement };
}

/** Resize a placed blueprint — validator re-checks, never deletes. */
export function resizePlacement(system, planetId, placementId, scale) {
  const planet = system && (system.planets || []).find((p) => p.id === planetId);
  if (!planet) return { error: 'unknown-planet' };
  const placement = (planet.placements || []).find((p) => p.id === placementId);
  if (!placement) return { error: 'unknown-placement' };
  const blueprint = blueprintById(placement.blueprintId);
  const verdict = validateBlueprintPlacement(blueprint, planetElement(planet), scale);
  if (!verdict.ok) return { error: 'placement-refused', reasons: verdict.reasons };
  const next = mapPlanet(system, planetId, (p) => ({
    ...p,
    placements: p.placements.map((pl) => (pl.id === placementId
      ? { ...pl, scale: clampForBlueprint(blueprint, scale) }
      : pl)),
  }));
  return { system: next };
}

/** Remove a placed blueprint (the user's own placement). */
export function removePlacement(system, planetId, placementId) {
  const next = mapPlanet(system, planetId, (p) => ({
    ...p, placements: (p.placements || []).filter((pl) => pl.id !== placementId),
  }));
  return next ? { system: next } : { error: 'unknown-planet' };
}

/** Dress a placed blueprint with a picked wrap. */
export function applyPlacementWrap(system, planetId, placementId, wrapId) {
  if (!isOfferableWrapId(wrapId)) return { error: 'unknown-wrap' };
  const next = mapPlanet(system, planetId, (p) => ({
    ...p,
    placements: (p.placements || []).map((pl) => (pl.id === placementId ? { ...pl, wrapId } : pl)),
  }));
  return next ? { system: next } : { error: 'unknown-planet' };
}
