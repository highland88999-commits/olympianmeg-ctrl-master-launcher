// lib/blade-runner/interiors.js — Blade Runner building interiors (Merlin, Dec 7, 2026).
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only seeded data + interior math. Deterministic per
// seed, so node tests can assert the fit gate without a browser or WebGL.
//
// PLAN (~/workspace/blade-runner-interiors/PLAN.md):
//   §1 portals replace doors everywhere (3x4 m neon frame, 0.28 m proud
//      of the sign face, walk straight through, 0.3 s fade, preload
//      within 30 m, unmount 30 s after exit, street hidden while inside).
//   §2 sealed pocket (Merlin, Dec 7 ~19:49, GREEN-LIT — replaces "fit
//      like a glove" from Phase 2 on): the interior does NOT have to fit
//      inside the shell. The seal gate (sealCheck) replaces the fit gate
//      for Phase 2 buildings: every mesh inside the pocket (29 up + 29
//      down, y -116..116) with 0.5 m margin on the pocket walls, no
//      street-facing glass, the exit gap the only opening. Phase 1
//      buildings keep the fit gate (fitCheck).
//   §3 grand spaces first; stairs AND glass-walled elevators in every
//      multi-floor interior.
//   §4 Phase 1 = Tyrell HQ + the Bradbury (Teal City).
//      Phase 2 = Wallace HQ + K's apartment (Gold City).
//      Phase 3 = LAPD HQ 2099 + Las Vegas casino hotel (Gold/Orange).
//      Phase 4 = all 96 ruins (wasteland, between the cities) +
//      the 11 named buildings designated Dec 9, 2026 (built Dec 12:
//      10 seeded shells via namedLayout + the Wallace creche room
//      inside Wallace HQ; NAMED_PHASE4 is the design table).
//   §11 named buildings are map POIs in the phase they land.
//   §15 exit portal returns the walker to the exact street spot entered
//      from, FACING OUT at the street.
//   §17 loading: interiors load on entry only, one at a time; the
//      exterior stays cached (hidden, not unloaded) while inside;
//      an interior unloads 30 s after exit.
//   §18 wraps + projections (CORRECTED Dec 7 ~02:13 — Addendum 1
//      §§1–2 were backwards; Merlin wins): the one-wrap-per-building
//      rule and the stretch rule are EXTERIORS, not interiors.
//      Interiors are served as MIRRORED PATTERN TILES — one tile per
//      interior part (wall, floor, ceiling, stair, elevator, portal,
//      basement, special), each repeating every INTERIOR_TILE_M (4 m),
//      mirrored in every edge. The named-building wall prompts stand
//      as the pack wrote them (Tyrell keeps its four wall prompts).
//      Windows are actual glass, never a texture; projections are one
//      image at a time, cycling, the same image on every projector.
//
// COORDINATOR INTERPRETATIONS (recorded, Merlin can correct):
//   (a) Sub-terrain: the below-ground volume mirrors the above-ground
//       height (depth ~= h, same footprint) as an ENVELOPE. The built,
//       walkable sub-terrain is one 4 m level (the "standard sub-terrain
//       floor"); deeper volume is unexcavated structure, not rooms —
//       building 30+ walkable sub-floors per building is not a sane read.
//       The 1-in-10 sub-leveled basement is one extra 4 m level below
//       the standard sub-terrain floor. The fit gate asserts built meshes
//       against the envelope.
//   (b) Megastructures are not seeded buildings, so the 1-in-10 basement
//       rule (defined over seeded-building index) does not apply to
//       Tyrell HQ. The Bradbury IS seeded (teal-city-b100, index 100,
//       100 % 10 === 0) so it gets the sub-leveled basement.
//   (c) The Bradbury's lifts stay OPEN-CAGE (doc-faithful, PLAN §5 names
//       them) even though §3 says elevators have glass walls — the
//       doc-specific feature wins; the glass-wall rule governs the
//       generic elevator car (Tyrell). Flagged for Merlin.
//   (d) The Bradbury tower above the court roof (y 15..143) is unbuilt
//       tower mass in Phase 1: the court is 50 ft by the doc, and the
//       walkable interior is the court + balcony rooms + sub-levels.
//       No fake floors are built to fill the height.
//   (e) The elevator ride is a DWELL trigger (stand in the car 1.5 s,
//       it rides to the next stop) — no tap, no button — so no Q8
//       interactable is decided here. The Voigt-Kampff test is NOT built.
//   (f) §18 (CORRECTED): interiors follow the prompt pack — the
//       named-building wall prompts stand as written (Tyrell:
//       hall-wall, chamber-wall, corridor-wall, bedchamber-wall;
//       Bradbury: court-wall, sebastian-wall). The basement walls
//       are kit-drawn (kit-basement-wall-damp-concrete). Windows are
//       real glass (kind 'glass', no prompt): the Tyrell hall window
//       and the Bradbury skylight. Their prompt-pack graphics
//       (tyrell-window-gold-light, bradbury-ceiling-skylight) are
//       superseded by the glass rule and stay out of the missing
//       list. The south hall liner is split in four around the
//       window opening — the wrap goes around the glass, never over
//       it. Interior tiles repeat every INTERIOR_TILE_M (4 m) — a
//       coordinator choice, the plan names no tile size; Merlin can
//       correct it. The scene scales each mesh's box UVs by its size
//       so the tile repeats instead of stretching to fit.

import { cityByKey, makeCityBuildings, makeRuins, nearestCity } from './world.js';
import { facePoint } from './wraps.js';
import {
  UMBRELLA_DESK,
  UMBRELLA_TOP_FLOOR_Y,
  cityForUmbrellaInterior,
  umbrellaSiteForCity,
} from './zombies.js';
import { VAULT_CABINET_X, VAULT_CABINET_Z } from './memory-vault.js';

// --- constants (PLAN §1, §2, §6, §7) --------------------------------------
export const INTERIOR_WALL_INSET = 0.5; // m of structure on every side
export const INTERIOR_FLOOR_STRUCTURE = 1; // m of floor/ceiling structure per level
export const INTERIOR_FLOOR_HEIGHT = 4; // m, standard floor height
export const INTERIOR_FIT_MARGIN = 0.5; // m, fit-gate margin on every side
export const PORTAL_WIDTH = 3; // m
export const PORTAL_HEIGHT = 4; // m
export const PORTAL_OFFSET = 0.28; // m proud of the face
export const PORTAL_PRELOAD_M = 30; // preload when the walker is within this
export const PORTAL_UNMOUNT_S = 30; // unmount this long after exit
export const PORTAL_FADE_S = 0.3; // s, street <-> interior fade
export const INTERIOR_MAX_POINT_LIGHTS = 6; // §6/§7 light budget
export const INTERIOR_LIGHT_REACH_M = 25; // zone-gating: lights nearer than this stay on
export const ELEVATOR_DWELL_S = 1.5; // stand in the car this long and it rides
export const ELEVATOR_RIDE_S = 2.0; // s per stop-to-stop ride

// Sealed pocket (PLAN §2, Phase 2): 29 floors up + 29 down at 4 m.
export const POCKET_FLOORS_UP = 29;
export const POCKET_FLOORS_DOWN = 29;
export const POCKET_Y_MIN = -116; // 29 down x 4 m
export const POCKET_Y_MAX = 116; // 29 up x 4 m

// Face outward normals in the building local frame (facePoint convention:
// face 0 = -z, 1 = +z, 2 = -x, 3 = +x).
export const FACE_NORMAL = {
  0: { x: 0, z: -1 },
  1: { x: 0, z: 1 },
  2: { x: -1, z: 0 },
  3: { x: 1, z: 0 },
};

// A yaw whose forward (-sin yaw, -cos yaw) equals the given (x, z) direction.
export function yawForDirection(dx, dz) {
  // + 0 normalizes -0 (atan2(-0, 1)) to 0 — strictEqual tells them apart.
  return Math.atan2(-dx, -dz) + 0;
}

// --- Phase 4 ruins: per-type standing form (phase0-ruins-design.md) --------
// One parametric layout branches on ruin.type. Pocket 29 up + 29 down
// for every ruin; the standing form governs rooms, breaks, ceiling and
// portal placement — not the pocket depth. Box ruins wear
// boxGeometry(w, h, w*0.7); cone ruins wear coneGeometry(w/2, h, 10).
// Pocket footprint: box (w-1) x (w*0.7-1); cone the inscribed square
// w/√2 - 1 per side. Every box sizes from the EXACT shell dimensions.
export const RUIN_PORTAL_NEON = '#ffb347'; // ruin-amber (Phase 0 choice — Merlin can correct)
export const RUIN_TYPES = ['collapsed-tower', 'dead-refinery', 'burnt-hull', 'scrap-pile', 'rubble-mound', 'ash-dune'];
export const RUIN_TYPE_LABEL = {
  'collapsed-tower': 'Collapsed tower ruin',
  'dead-refinery': 'Dead refinery ruin',
  'burnt-hull': 'Burnt hull ruin',
  'scrap-pile': 'Scrap pile ruin',
  'rubble-mound': 'Rubble mound ruin',
  'ash-dune': 'Ash dune ruin',
};
// Per-type standing form (design §3 + §5): grand height, grand-space
// name, graphics (ceiling null = open sky; stair null = kit landings),
// the declared break (tower break runs to h/2 — computed per ruin),
// and the interior light colour (refineries glow orange, §14).
export const RUIN_TYPE_META = {
  'collapsed-tower': {
    grand: 12, grandName: 'Collapsed hall', shape: 'box',
    wall: 'ruin-wall-collapsed', floor: 'ruin-floor-rubble', ceiling: 'ruin-ceiling-leaning-slab',
    stair: 'ruin-stair-collapsed', special: 'ruin-rebar-exposed', light: '#ffb347',
    breakY1: 'half-h', breakWidth: 3,
  },
  'dead-refinery': {
    grand: 8, grandName: 'Dead machine hall', shape: 'box',
    wall: 'ruin-wall-broken-concrete', floor: 'ruin-metal-rusted', ceiling: null,
    stair: null, special: 'ruin-vent-bent', light: '#ff8c1a',
    breakY1: 8, breakWidth: 4,
  },
  'burnt-hull': {
    grand: 6, grandName: 'Charred hold', shape: 'box',
    wall: 'ruin-wall-broken-concrete', floor: 'ruin-concrete-water-stained', ceiling: 'ruin-ceiling-leaning-slab',
    stair: null, special: 'ruin-vent-bent', light: '#ffb347',
    breakY1: 6, breakWidth: 3,
  },
  'scrap-pile': {
    grand: 4, grandName: 'Scrap den', shape: 'box',
    wall: 'ruin-wall-broken-concrete', floor: 'ruin-metal-rusted', ceiling: null,
    stair: null, special: 'ruin-rebar-exposed', light: '#ffb347',
    breakY1: 4, breakWidth: 3,
  },
  'rubble-mound': {
    grand: 4, grandName: 'Rubble chamber', shape: 'cone',
    wall: 'ruin-wall-broken-concrete', floor: 'ruin-floor-rubble', ceiling: null,
    stair: null, special: 'ruin-posters-torn', light: '#ffb347',
    breakY1: 3, breakWidth: 3,
  },
  'ash-dune': {
    grand: 3, grandName: 'Ash drift hall', shape: 'cone',
    wall: 'ruin-wall-broken-concrete', floor: 'ruin-floor-ash', ceiling: null,
    stair: null, special: 'ruin-moss-vines', light: '#ffb347',
    breakY1: 3, breakWidth: 3,
  },
};

// The seeded ruin list, cached: portal crossings call portalFor for
// every registry id every frame, and each call resolves its ruin —
// without the cache that would re-run the 96-ruin generator 102x/frame.
let _ruinsCache = null;
export function allRuins() {
  if (!_ruinsCache) _ruinsCache = makeRuins();
  return _ruinsCache;
}

export function ruinById(id) {
  return allRuins().find((r) => r.id === id) || null;
}

// The portal face: the box face (cone: the base side) whose outward
// normal points closest toward the NEAREST city centre — findable
// from the city side (design §4). Local frame: inverse of the shell rot.
export function ruinFaceFor(ruin) {
  const near = nearestCity(ruin.x, ruin.z);
  const dx = near.city.cx - ruin.x;
  const dz = near.city.cz - ruin.z;
  const cos = Math.cos(ruin.rot);
  const sin = Math.sin(ruin.rot);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  let best = 0;
  let bestDot = -Infinity;
  for (const [face, n] of Object.entries(FACE_NORMAL)) {
    const dot = lx * n.x + lz * n.z;
    if (dot > bestDot) {
      bestDot = dot;
      best = Number(face);
    }
  }
  return best;
}

// --- shells (measured, never hand-measured) --------------------------------
// Tyrell HQ: the NEAR pyramid — the east one (cx + 70), the first met
// walking west from the spawn plaza. Tiers from app/blade-runner/world3d.js
// TyrellPyramids: widths [86,70,54,40,28,18], heights [26,24,22,20,18,16].
export const TYRELL_PYRAMID = {
  id: 'tyrell-hq',
  x: -580, // teal cx (-650) + 70
  z: 380, // teal cz (420) - 40
  tiers: [86, 70, 54, 40, 28, 18],
  tierHeights: [26, 24, 22, 20, 18, 16],
  rot: 0,
  face: 3, // +x face, toward the approaching walker from the plaza
  // Portal along-face offset (m from the face centre, +z): the centre
  // portal (z 380) sits inside neighbouring seeded building
  // teal-city-b111 — the probe proved the walker is pinned at b111's
  // east face and can never cross the plane. z 400 is the clear stretch
  // between b111 (ends z 391.1) and b112 (starts z 407.7).
  portalAlong: 20,
};

// Wallace HQ: the Gold City centre slab (lib/blade-runner/world.js
// WALLACE_TOWER_BOX — 58x140x58 m, roof cap 66x4x66). A megastructure,
// not a seeded building, so it has no seeded id — 'wallace-hq' is a
// plan slug, like 'tyrell-hq'. Face 3 (+x, toward the Gold entry at
// (955, 420)).
export const WALLACE_TOWER = {
  id: 'wallace-hq',
  x: 650, // gold cx
  z: 420, // gold cz
  w: 58,
  d: 58,
  h: 140,
  rot: 0,
  face: 3,
};

// Ana Stelline's lab / THE MEMORY VAULT (Merlin, Dec 8, 2026): the
// memory-maker's lab, a named Phase 4 interiors building. NO seeded
// building — the filled map carries it as TBD-stelline-lab, so like
// 'wallace-hq' it is a plan slug, never a seeded id (do NOT guess
// one). The Vault door stands FREESTANDING on the Gold City plaza:
// measured open ground (node, deterministic generator) at (650, 470)
// — 21 m south of the Wallace tower's south face (z 449), 13 m clear
// of the nearest seeded building (gold-city-b75 north face z 483.8),
// and clear of Wallace's own +x portal. The door faces +z (south,
// toward the city streets). w/d/h are the POCKET room (24x16x6 m),
// not a shell face — the door itself is the portal frame, so
// portalFor has its own branch below instead of facePoint.
export const ANA_STELLINE_LAB = {
  id: 'ana-stelline-lab',
  x: 650, // gold cx
  z: 470, // plaza, south of the tower
  w: 24, // pocket room width
  d: 16, // pocket room depth
  h: 6, // single-level lab room
  rot: 0,
  face: 1, // +z, facing south
};

export function tyrellTierY0(i) {
  let y = 0;
  for (let k = 0; k < i; k++) y += TYRELL_PYRAMID.tierHeights[k];
  return y;
}

export function tyrellTotalHeight() {
  return TYRELL_PYRAMID.tierHeights.reduce((a, b) => a + b, 0);
}

// --- Phase 4 named buildings (Dec 12, 2026) -------------------------------
// The 11 named interiors designated Dec 9 (scope notes accepted; 89
// graphics registered Dec 9, WRAP_PLAN rows below). Ten are seeded
// shells; the Wallace creche is a room inside Wallace HQ (built in
// wallaceLayout, no shell of its own). One parametric layout
// (namedLayout) branches on this table — the ruin pattern — reusing
// buildCore (stairs + glass lift, 59 stops, 29 up + 29 down), the
// sealed pocket, generic floors and the liner/exit-gap machinery.
// Grand space first (PLAN §3): each building's named grand space at
// ground, 2-4 consecutive 4 m floors tall, smaller named rooms off it
// through open archways. Look-only first (§16): the reserved
// interactable spots from the scope-notes table are named in
// `reserved` and kept clear; no interaction logic is built. Olwen's
// shared bed is NOT in this table and NOT built (Q7 open, Merlin's
// call alone). Ana Stelline's lab at gold-city-b10 is the lab per the
// scope notes; the Memory Vault stays in its own pocket
// (ana-stelline-lab) — the reconciliation is Merlin's open call, so
// no Vault furniture is built into gold-city-b10.
// Feature slots (namedLayout resolves them against the shell):
//   a1/a2/b1/b2  floor props in the two side rooms (cross -/+)
//   g1..g4       floor props at the grand-space corners
//   pa+/pa-/pb+/pb-  wall panels in the side rooms (cross-end liners)
//   pg+/pg-      wall panels on the grand cross-end liners
//   win          outlook panel + a real see-through glass pane in
//                front of it (the liner behind stays solid — the
//                seal gate forbids street-facing glass, §2)
//   hang         hanging prop under the grand ceiling (lamps)
//   stage        low platform in side room A (step-up height)
//   gantry       elevated walkway slab in side room A, legs clear
// Feature tuple: [id, surface, promptId, slot, crossLen, height, sideDepth]
export const NAMED_PHASE4 = {
  'teal-city-b47': {
    name: "Deckard's Ennis apartment", city: 'teal-city', neon: '#ff2e88',
    grand: 'The stone-cave living room', grandH: 8,
    sideA: 'The balcony', sideB: 'The memory wall',
    tint: '#4a3a2c', light: '#ffb347',
    wall: 'kit-tiles-wall-ennis-block.jpg', wallSurface: 'ennis-block-wall',
    floor: 'ennis-floor-dark-stone.jpg', floorSurface: 'floor-dark-stone',
    ceiling: 'ennis-ceiling-block.jpg', ceilingSurface: 'ceiling-block',
    features: [
      ['piano', 'piano', 'ennis-piano.jpg', 'g1', 2.4, 1.1, 1.4],
      ['photographs-wall', 'photographs-wall', 'ennis-photographs-wall.jpg', 'pb+', 3.4, 2.6, 0.12],
      ['balcony-street', 'balcony-street', 'ennis-balcony-street.jpg', 'win', 3.6, 3.0, 0.12],
      ['gadgets-shelf', 'gadgets-shelf', 'ennis-gadgets-shelf.jpg', 'b1', 2.6, 1.8, 0.7],
      ['vintage-furniture', 'vintage-furniture', 'ennis-vintage-furniture.jpg', 'g3', 2.6, 1.0, 1.2],
      ['window-rain', 'window-rain', 'ennis-window-rain.jpg', 'pg-', 3.0, 2.8, 0.12],
    ],
    reserved: [
      ['piano-corner', 'Piano corner (reserved)', 'g1'],
      ['memory-wall', 'Photographs / memory wall (reserved)', 'b2'],
    ],
  },
  'teal-city-b89': {
    name: 'LAPD HQ 1982', city: 'teal-city', neon: '#ff3b30',
    grand: 'The waiting hall', grandH: 16,
    sideA: "Bryant's office", sideB: 'The ticket windows',
    tint: '#5a5148', light: '#ffd9a0',
    wall: 'lapd1982-hall-wall-marble.jpg', wallSurface: 'hall-wall-marble',
    floor: 'lapd1982-hall-floor-marble.jpg', floorSurface: 'hall-floor-marble',
    ceiling: 'lapd1982-hall-ceiling-tile.jpg', ceilingSurface: 'hall-ceiling-tile',
    features: [
      ['chandelier', 'chandelier', 'lapd1982-chandelier.jpg', 'hang', 2.2, 1.4, 2.2],
      ['bryant-office', 'bryant-office', 'lapd1982-bryant-office.jpg', 'pa+', 3.6, 3.0, 0.12],
      ['bryant-desk', 'bryant-office', 'lapd1982-bryant-office.jpg', 'a1', 2.6, 1.1, 1.2],
      ['desk-row-1', 'desk-row', 'lapd1982-desk-row.jpg', 'g1', 3.2, 1.1, 1.2],
      ['desk-row-2', 'desk-row', 'lapd1982-desk-row.jpg', 'g3', 3.2, 1.1, 1.2],
      ['arch-window-1', 'arch-window', 'lapd1982-arch-window.jpg', 'win', 3.0, 4.5, 0.12],
      ['arch-window-2', 'arch-window', 'lapd1982-arch-window.jpg', 'pg-', 3.0, 4.5, 0.12],
      ['benches', 'benches', 'lapd1982-benches.jpg', 'g2', 3.4, 0.8, 1.0],
      ['grille', 'grille', 'lapd1982-grille.jpg', 'pb-', 3.4, 2.6, 0.12],
    ],
    reserved: [
      ['bryant-desk-spot', "Bryant's office partition (reserved)", 'a2'],
      ['detective-desk-row', 'Detective-desk row (reserved)', 'g4'],
    ],
  },
  'gold-city-b87': {
    name: 'LAPD HQ 2049', city: 'gold-city', neon: '#ff8c1a',
    grand: "Joshi's office", grandH: 12,
    sideA: 'The morgue', sideB: 'The baseline-test room',
    tint: '#6a6f72', light: '#e8f2ff',
    wall: 'lapd2049-joshi-office-wall.jpg', wallSurface: 'joshi-office-wall',
    floor: 'lapd2049-joshi-office-floor.jpg', floorSurface: 'joshi-office-floor',
    ceiling: 'lapd2049-ceiling-fluorescent.jpg', ceilingSurface: 'ceiling-fluorescent',
    features: [
      ['morgue-wall', 'morgue-wall', 'lapd2049-morgue-wall.jpg', 'pa+', 3.4, 3.0, 0.12],
      ['morgue-table', 'morgue-table', 'lapd2049-morgue-table.jpg', 'a1', 2.6, 1.0, 1.1],
      ['dna-bank', 'dna-bank', 'lapd2049-dna-bank.jpg', 'g1', 2.2, 1.9, 1.0],
      ['baseline-room', 'baseline-room', 'lapd2049-baseline-room.jpg', 'pb+', 3.4, 3.0, 0.12],
      ['baseline-chair', 'baseline-room', 'lapd2049-baseline-room.jpg', 'b1', 1.2, 1.1, 1.2],
      ['corridor-fluorescent', 'corridor-fluorescent', 'lapd2049-corridor-fluorescent.jpg', 'pg-', 3.2, 3.0, 0.12],
      ['office-desks-1', 'office-desks', 'lapd2049-office-desks.jpg', 'g2', 3.0, 1.1, 1.2],
      ['office-desks-2', 'office-desks', 'lapd2049-office-desks.jpg', 'g3', 3.0, 1.1, 1.2],
    ],
    reserved: [
      ['baseline-room-spot', 'Baseline-test room (reserved whole)', 'b2'],
      ['dna-bank-bay', 'DNA bank machine bay (reserved)', 'g4'],
    ],
  },
  'gold-city-b118': {
    name: 'The Orphanage', city: 'gold-city', neon: '#ff8c1a',
    grand: 'The workhall', grandH: 12,
    sideA: 'The dormitory', sideB: 'The furnace room',
    tint: '#4c4238', light: '#c8d4de',
    wall: 'orphanage-workhall-wall.jpg', wallSurface: 'workhall-wall',
    floor: 'orphanage-workhall-floor.jpg', floorSurface: 'workhall-floor',
    ceiling: 'orphanage-ceiling-industrial.jpg', ceilingSurface: 'ceiling-industrial',
    features: [
      ['sorting-table-1', 'sorting-tables', 'orphanage-sorting-tables.jpg', 'g1', 3.6, 1.0, 1.3],
      ['sorting-table-2', 'sorting-tables', 'orphanage-sorting-tables.jpg', 'g3', 3.6, 1.0, 1.3],
      ['ewaste-mountain', 'ewaste-mountain', 'orphanage-ewaste-mountain.jpg', 'g2', 3.4, 2.4, 2.2],
      ['gantry', 'gantry', 'orphanage-gantry.jpg', 'gantry', 6.0, 0.3, 2.0],
      ['furnace-room', 'furnace-room', 'orphanage-furnace-room.jpg', 'pb+', 3.6, 3.2, 0.12],
      ['furnace', 'furnace-room', 'orphanage-furnace-room.jpg', 'b1', 2.4, 2.2, 1.6],
      ['wooden-horse', 'wooden-horse', 'orphanage-wooden-horse.jpg', 'b2', 0.9, 0.8, 0.5],
      ['dormitory-cots', 'dormitory', 'orphanage-dormitory.jpg', 'a1', 3.4, 0.8, 1.6],
      ['dormitory-wall', 'dormitory', 'orphanage-dormitory.jpg', 'pa-', 3.6, 3.0, 0.12],
      ['window-grime', 'window-grime', 'orphanage-window-grime.jpg', 'win', 3.0, 3.4, 0.12],
    ],
    reserved: [
      ['wooden-horse-spot', 'Furnace room wooden-horse spot (reserved)', 'b2'],
      ['sorting-row', 'Sorting-table row (reserved)', 'g4'],
    ],
  },
  'gold-city-b7': {
    name: "Sapper's protein farm", city: 'gold-city', neon: '#fff3c4',
    grand: 'The farmhouse living room', grandH: 8,
    sideA: 'The kitchen', sideB: 'The protein tents',
    tint: '#5c4a36', light: '#ffb347',
    wall: 'sapper-farmhouse-wall.jpg', wallSurface: 'farmhouse-wall',
    floor: 'sapper-farmhouse-floor.jpg', floorSurface: 'farmhouse-floor',
    ceiling: 'sapper-ceiling-low.jpg', ceilingSurface: 'ceiling-low',
    features: [
      ['stove', 'stove', 'sapper-stove.jpg', 'a1', 1.6, 1.2, 1.0],
      ['piano', 'piano', 'sapper-piano.jpg', 'g1', 2.4, 1.2, 1.3],
      ['sofa-1', 'sofa', 'sapper-sofa.jpg', 'g2', 2.6, 1.0, 1.1],
      ['sofa-2', 'sofa', 'sapper-sofa.jpg', 'g3', 2.6, 1.0, 1.1],
      ['greenhouse', 'greenhouse', 'sapper-greenhouse.jpg', 'pb+', 3.2, 2.8, 0.12],
      ['protein-tent', 'greenhouse', 'sapper-greenhouse.jpg', 'b1', 2.6, 1.6, 1.6],
      ['garlic-flowers', 'garlic-flowers', 'sapper-garlic-flowers.jpg', 'win', 2.8, 1.6, 0.12],
    ],
    reserved: [
      ['stove-corner', 'Stove / kitchen corner (reserved)', 'a2'],
      ['piano-spot', 'Piano spot (reserved)', 'g4'],
    ],
  },
  'gold-city-b10': {
    name: "Ana Stelline's memory lab", city: 'gold-city', neon: '#ff8c1a',
    grand: 'The sealed lab', grandH: 12,
    sideA: 'The memory-construction room', sideB: 'The sterile corridor',
    tint: '#7a8288', light: '#d8ecf4',
    wall: 'stelline-lab-wall.jpg', wallSurface: 'lab-wall',
    floor: 'stelline-lab-floor.jpg', floorSurface: 'lab-floor',
    ceiling: 'stelline-lab-ceiling.jpg', ceilingSurface: 'lab-ceiling',
    features: [
      ['memory-machine', 'memory-machine', 'stelline-memory-machine.jpg', 'a1', 2.6, 2.2, 1.4],
      ['memory-orbs', 'memory-orbs', 'stelline-memory-orbs.jpg', 'g1', 2.2, 1.4, 0.9],
      ['ocean-window', 'ocean-window', 'stelline-ocean-window.jpg', 'win', 4.2, 4.0, 0.12],
      ['workbench', 'workbench', 'stelline-workbench.jpg', 'g2', 3.0, 1.1, 1.1],
      ['corridor-sterile', 'corridor-sterile', 'stelline-corridor-sterile.jpg', 'pb+', 3.4, 3.0, 0.12],
      ['lab-glass-partition', 'lab-wall', 'stelline-lab-wall.jpg', 'pg+', 3.2, 2.8, 0.12],
    ],
    reserved: [
      ['memory-machine-spot', 'Memory-construction machine (reserved)', 'a2'],
      ['workbench-spot', 'Workbench (reserved)', 'g4'],
    ],
  },
  'gold-city-b63': {
    name: "Bebeto's apartment", city: 'gold-city', neon: '#ff8c1a',
    grand: 'The living room', grandH: 8,
    sideA: 'The kitchen', sideB: 'The safe-house room',
    tint: '#6a5a48', light: '#ffd9a0',
    wall: 'bebeto-wall-caribbean.jpg', wallSurface: 'wall-caribbean',
    floor: 'bebeto-floor.jpg', floorSurface: 'floor',
    ceiling: 'bebeto-ceiling-dental.jpg', ceilingSurface: 'ceiling-dental',
    features: [
      ['lamp-scarpa', 'lamp-scarpa', 'bebeto-lamp-scarpa.jpg', 'hang', 1.4, 1.2, 1.4],
      ['window-glass', 'window-glass', 'bebeto-window-glass.jpg', 'win', 3.2, 2.8, 0.12],
      ['trinkets-wall', 'trinkets-wall', 'bebeto-trinkets-wall.jpg', 'pg-', 3.4, 2.6, 0.12],
      ['trinkets-shelf', 'trinkets-wall', 'bebeto-trinkets-wall.jpg', 'g1', 2.6, 1.8, 0.7],
      ['safehouse', 'safehouse', 'bebeto-safehouse.jpg', 'pb+', 3.4, 2.8, 0.12],
      ['safehouse-bed', 'safehouse', 'bebeto-safehouse.jpg', 'b1', 2.2, 0.7, 1.3],
      ['kitchen-counter', 'kitchen', 'bebeto-kitchen.jpg', 'a1', 3.0, 1.1, 0.9],
      ['kitchen-wall', 'kitchen', 'bebeto-kitchen.jpg', 'pa-', 3.2, 2.8, 0.12],
    ],
    reserved: [
      ['safehouse-spot', 'Safe-house room (reserved whole)', 'b2'],
      ['trinkets-wall-spot', 'Trinkets wall (reserved)', 'g3'],
    ],
  },
  'gold-city-b36': {
    name: "Olwen's communal home", city: 'gold-city', neon: '#fff3c4',
    grand: 'The communal living room', grandH: 8,
    sideA: 'The shared kitchen', sideB: 'The personal shelves',
    tint: '#5e4c3a', light: '#ffb347',
    wall: 'olwen-wall.jpg', wallSurface: 'wall',
    floor: 'olwen-floor.jpg', floorSurface: 'floor',
    ceiling: 'olwen-ceiling.jpg', ceilingSurface: 'ceiling',
    features: [
      ['shared-kitchen', 'kitchen', 'olwen-kitchen.jpg', 'a1', 3.2, 1.1, 0.9],
      ['kitchen-wall', 'kitchen', 'olwen-kitchen.jpg', 'pa+', 3.4, 2.8, 0.12],
      ['window', 'window', 'olwen-window.jpg', 'win', 2.8, 2.6, 0.12],
      ['personal-shelves', 'personal-shelves', 'olwen-personal-shelves.jpg', 'pb+', 3.6, 2.8, 0.12],
      ['shelf-row', 'personal-shelves', 'olwen-personal-shelves.jpg', 'b1', 3.0, 1.9, 0.6],
      ['entrance-hall', 'entrance', 'olwen-entrance.jpg', 'pg-', 3.2, 2.8, 0.12],
      ['coat-hooks', 'entrance', 'olwen-entrance.jpg', 'g1', 2.6, 1.9, 0.5],
    ],
    reserved: [
      ['shared-kitchen-spot', 'Shared kitchen (reserved)', 'a2'],
      ['personal-shelves-spot', 'Personal shelves wall (reserved)', 'b2'],
    ],
  },
  'teal-city-b85': {
    name: "Taffey Lewis's Snake Pit", city: 'teal-city', neon: '#ff2e88',
    grand: 'The club main floor', grandH: 12,
    sideA: 'The stage', sideB: "Zhora's dressing room",
    tint: '#3e3230', light: '#ff5a8a',
    wall: 'snakepit-club-wall.jpg', wallSurface: 'club-wall',
    floor: 'snakepit-club-floor.jpg', floorSurface: 'club-floor',
    ceiling: 'snakepit-ceiling.jpg', ceilingSurface: 'ceiling',
    features: [
      ['stage', 'stage', 'snakepit-stage.jpg', 'stage', 7.0, 0.25, 3.4],
      ['stage-backdrop', 'stage', 'snakepit-stage.jpg', 'pa+', 4.4, 4.2, 0.12],
      ['dressing-room', 'dressing-room', 'snakepit-dressing-room.jpg', 'pb+', 3.4, 2.8, 0.12],
      ['dressing-mirror', 'dressing-room', 'snakepit-dressing-room.jpg', 'b1', 1.8, 1.9, 0.6],
      ['arcade-row', 'arcade', 'snakepit-arcade.jpg', 'g1', 3.6, 1.9, 0.9],
      ['shop-windows', 'shop-windows', 'snakepit-shop-windows.jpg', 'win', 3.8, 3.0, 0.12],
      ['bar', 'bar', 'snakepit-bar.jpg', 'g2', 3.8, 1.2, 1.0],
      ['booths', 'booths', 'snakepit-booths.jpg', 'g3', 3.4, 1.1, 1.4],
    ],
    reserved: [
      ['stage-spot', 'Stage (reserved whole)', 'a2'],
      ['arcade-spot', 'Arcade row (reserved)', 'g4'],
    ],
  },
  'teal-city-b87': {
    name: 'Yukon Hotel room', city: 'teal-city', neon: '#ffe14d',
    grand: "Leon's hotel room", grandH: 8,
    sideA: 'The bathroom', sideB: 'The Esper corner',
    tint: '#4e463c', light: '#ffe9a8',
    wall: 'yukon-room-wall.jpg', wallSurface: 'room-wall',
    floor: 'yukon-room-floor.jpg', floorSurface: 'room-floor',
    ceiling: 'yukon-ceiling.jpg', ceilingSurface: 'ceiling',
    features: [
      ['bathtub', 'bathtub', 'yukon-bathtub.jpg', 'a1', 2.4, 0.8, 1.2],
      ['photographs', 'photographs', 'yukon-photographs.jpg', 'pg-', 3.2, 2.4, 0.12],
      ['photograph-stack', 'photographs', 'yukon-photographs.jpg', 'g1', 1.2, 0.9, 0.9],
      ['esper-machine', 'esper', 'yukon-esper.jpg', 'b1', 1.8, 1.5, 1.0],
      ['bed', 'bed', 'yukon-bed.jpg', 'g2', 2.4, 0.7, 1.5],
      ['window', 'window', 'yukon-window.jpg', 'win', 3.0, 2.8, 0.12],
    ],
    reserved: [
      ['esper-spot', 'Esper machine spot (reserved)', 'b2'],
      ['bathtub-spot', 'Bathtub / snake scale (reserved)', 'a2'],
    ],
  },
};
export const NAMED_PHASE4_IDS = Object.keys(NAMED_PHASE4);

// --- registry (PLAN §6, §11) ----------------------------------------------
// Phases 1–2. A building lands here when its Phase 0 is done and its
// construction is built. status: 'phase0' | 'built'.
export const INTERIOR_REGISTRY = {
  'tyrell-hq': {
    id: 'tyrell-hq',
    name: 'Tyrell HQ',
    city: 'teal-city',
    kind: 'megastructure',
    phase: 1,
    status: 'built',
    poi: true,
    shellId: 'tyrell-hq',
  },
  'teal-city-b100': {
    id: 'teal-city-b100',
    name: 'the Bradbury',
    city: 'teal-city',
    kind: 'named',
    phase: 1,
    status: 'built',
    poi: true,
    shellId: 'teal-city-b100',
  },
  'wallace-hq': {
    id: 'wallace-hq',
    name: 'Wallace HQ',
    city: 'gold-city',
    kind: 'megastructure',
    phase: 2,
    status: 'built',
    poi: true,
    shellId: 'wallace-hq',
  },
  'gold-city-b99': {
    id: 'gold-city-b99',
    name: "K's apartment (Moebius No. 21)",
    city: 'gold-city',
    kind: 'named',
    phase: 2,
    status: 'built',
    poi: true,
    shellId: 'gold-city-b99',
  },
  'gold-city-b49': {
    id: 'gold-city-b49',
    name: 'LAPD HQ 2099',
    city: 'gold-city',
    kind: 'named',
    phase: 3,
    status: 'built',
    poi: true,
    shellId: 'gold-city-b49',
  },
  'orange-city-b63': {
    id: 'orange-city-b63',
    name: 'Las Vegas casino hotel',
    city: 'orange-city',
    kind: 'named',
    phase: 3,
    status: 'built',
    poi: true,
    shellId: 'orange-city-b63',
  },
  'ana-stelline-lab': {
    id: 'ana-stelline-lab',
    name: "Ana Stelline's memory lab",
    city: 'gold-city',
    kind: 'named',
    phase: 4,
    status: 'built',
    poi: true,
    shellId: 'ana-stelline-lab',
  },
};

// Phase 4 named buildings (Dec 12, 2026): the 10 designated seeded
// shells from NAMED_PHASE4 — built, POIs (§11). The 11th, the Wallace
// creche, is a room inside Wallace HQ (no registry shell of its own).
for (const id of NAMED_PHASE4_IDS) {
  INTERIOR_REGISTRY[id] = {
    id,
    name: NAMED_PHASE4[id].name,
    city: NAMED_PHASE4[id].city,
    kind: 'named',
    phase: 4,
    status: 'built',
    poi: true,
    shellId: id,
  };
}

// Phase 4 (Dec 8, 2026): all 96 ruins — kind 'ruin', phase 4, built,
// poi FALSE (ruins are not POIs, PLAN §13/§11). Each ruin rides its
// nearest city's key, so the scene mounts its portal + beacon with
// that city's render cell (ruinsByCell keys by the same nearest city).
for (const ruin of allRuins()) {
  const near = nearestCity(ruin.x, ruin.z);
  INTERIOR_REGISTRY[ruin.id] = {
    id: ruin.id,
    name: RUIN_TYPE_LABEL[ruin.type],
    city: near.city.key,
    kind: 'ruin',
    phase: 4,
    status: 'built',
    poi: false,
    shellId: ruin.id,
  };
}

// Umbrella Corp (zombies trigger round): one enterable interior per
// city, id = the zombies site id. Lobby -> express lift / stairs ->
// top floor (y 84) executive desk with the big red button. POI true.
for (const cityKey of ['teal-city', 'gold-city', 'orange-city']) {
  INTERIOR_REGISTRY[`umbrella-${cityKey}`] = {
    id: `umbrella-${cityKey}`,
    name: 'Umbrella Corp',
    city: cityKey,
    kind: 'umbrella',
    phase: 5,
    status: 'built',
    poi: true,
    shellId: `umbrella-${cityKey}`,
  };
}

export function interiorIds() {
  return Object.keys(INTERIOR_REGISTRY);
}

export function interiorEntry(id) {
  return INTERIOR_REGISTRY[id] || null;
}

export function interiorPoiEntries() {
  return interiorIds()
    .filter((id) => INTERIOR_REGISTRY[id].poi)
    .map((id) => ({
      id,
      name: INTERIOR_REGISTRY[id].name,
      city: INTERIOR_REGISTRY[id].city,
    }));
}

// --- shell measurement (PLAN §2) -------------------------------------------
// Returns the shell plus the derived interior volume. Pure, node-safe.
export function measureInteriorShell(buildingId) {
  if (buildingId === 'ana-stelline-lab') {
    return {
      buildingId,
      kind: 'pocket',
      x: ANA_STELLINE_LAB.x,
      z: ANA_STELLINE_LAB.z,
      w: ANA_STELLINE_LAB.w,
      d: ANA_STELLINE_LAB.d,
      h: ANA_STELLINE_LAB.h,
      rot: ANA_STELLINE_LAB.rot,
      face: ANA_STELLINE_LAB.face,
      portalAlong: 0,
      iw: ANA_STELLINE_LAB.w - 2 * INTERIOR_WALL_INSET, // 23
      id: ANA_STELLINE_LAB.d - 2 * INTERIOR_WALL_INSET, // 15
      grandCap: 6, // the lab room height (design height, not the shell)
      subDepth: ANA_STELLINE_LAB.h, // below-ground envelope mirrors the height
      pocket: { yMin: POCKET_Y_MIN, yMax: POCKET_Y_MAX },
      hasBasement: false,
      subLevels: 1, // single walkable level (no stairs/lift — one floor)
    };
  }
  if (buildingId === 'wallace-hq') {
    return {
      buildingId,
      kind: 'slab',
      x: WALLACE_TOWER.x,
      z: WALLACE_TOWER.z,
      w: WALLACE_TOWER.w,
      d: WALLACE_TOWER.d,
      h: WALLACE_TOWER.h,
      rot: WALLACE_TOWER.rot,
      face: WALLACE_TOWER.face,
      portalAlong: 0,
      iw: WALLACE_TOWER.w - 2 * INTERIOR_WALL_INSET, // 57
      id: WALLACE_TOWER.d - 2 * INTERIOR_WALL_INSET, // 57
      grandCap: 15.6, // the chamber ceiling (design height, not the shell)
      subDepth: WALLACE_TOWER.h, // below-ground envelope mirrors the height
      pocket: { yMin: POCKET_Y_MIN, yMax: POCKET_Y_MAX },
      hasBasement: false, // megastructure: 1-in-10 rule is over seeded index
      subLevels: POCKET_FLOORS_DOWN, // 29 built sub-levels (seal era)
    };
  }
  if (buildingId === 'tyrell-hq') {
    const tiers = TYRELL_PYRAMID.tiers.map((w, i) => {
      const y0 = tyrellTierY0(i);
      const y1 = y0 + TYRELL_PYRAMID.tierHeights[i];
      return {
        tier: i,
        w,
        d: w,
        y0,
        y1,
        // Interior box: 0.5 m walls, 1 m floor/ceiling structure.
        iw: w - 2 * INTERIOR_WALL_INSET,
        id: w - 2 * INTERIOR_WALL_INSET,
        iy0: i === 0 ? 0 : y0 + INTERIOR_FLOOR_STRUCTURE,
        iy1: y1 - INTERIOR_FLOOR_STRUCTURE,
      };
    });
    const totalH = tyrellTotalHeight();
    return {
      buildingId,
      kind: 'tiers',
      x: TYRELL_PYRAMID.x,
      z: TYRELL_PYRAMID.z,
      rot: TYRELL_PYRAMID.rot,
      face: TYRELL_PYRAMID.face,
      portalAlong: TYRELL_PYRAMID.portalAlong || 0,
      h: totalH,
      tiers,
      // Base-tier interior footprint (the hall).
      w: tiers[0].iw,
      d: tiers[0].id,
      // Grand-space cap (§2): hall height = base tier minus 2 m structure.
      grandCap: TYRELL_PYRAMID.tierHeights[0] - 2 * INTERIOR_FLOOR_STRUCTURE,
      subDepth: totalH, // below-ground envelope mirrors the height
      hasBasement: false, // megastructure: 1-in-10 rule is over seeded index
      subLevels: 1, // one built walkable sub-level (vault), see note (a)
    };
  }

  // Umbrella Corp: shell = the zombies site (28x28x90). Local +z is
  // the portal face (toward the city centre): rot turns local +z onto
  // the site's portal direction, face 1 (+z local).
  const umbrellaCity = cityForUmbrellaInterior(buildingId);
  if (umbrellaCity) {
    const site = umbrellaSiteForCity(umbrellaCity);
    return {
      buildingId,
      kind: 'umbrella',
      city: umbrellaCity,
      x: site.x,
      z: site.z,
      w: site.w,
      d: site.d,
      h: site.h,
      rot: Math.atan2(site.portal.dirX, site.portal.dirZ),
      face: 1,
      portalAlong: 0,
      iw: site.w - 2 * INTERIOR_WALL_INSET,
      id: site.d - 2 * INTERIOR_WALL_INSET,
      grandCap: 8,
      subDepth: site.h,
      hasBasement: false,
      subLevels: 1,
      topFloorY: UMBRELLA_TOP_FLOOR_Y,
    };
  }

  // Ruin (Phase 4): resolve from makeRuins, not makeCityBuildings.
  // Box ruins wear boxGeometry(w, h, w*0.7); cone ruins wear
  // coneGeometry(w/2, h, 10) — the pocket is the inscribed square
  // w/√2 - 1 per side. The portal face points at the nearest city.
  if (buildingId.startsWith('ruin-')) {
    const ruin = ruinById(buildingId);
    if (!ruin) return null;
    const near = nearestCity(ruin.x, ruin.z);
    const isCone = ruin.type === 'rubble-mound' || ruin.type === 'ash-dune';
    const w = ruin.w;
    const d = isCone ? ruin.w : ruin.w * 0.7;
    const iw = isCone ? ruin.w / Math.SQRT2 - 1 : w - 1;
    const id = isCone ? ruin.w / Math.SQRT2 - 1 : d - 1;
    const meta = RUIN_TYPE_META[ruin.type];
    return {
      buildingId,
      kind: 'ruin',
      shape: isCone ? 'cone' : 'box',
      type: ruin.type,
      city: near.city.key,
      x: ruin.x,
      z: ruin.z,
      w, d,
      h: ruin.h,
      rot: ruin.rot,
      face: ruinFaceFor(ruin),
      portalAlong: 0,
      iw, id,
      grandCap: meta.grand,
      subDepth: ruin.h, // below-ground envelope mirrors the height
      pocket: { yMin: POCKET_Y_MIN, yMax: POCKET_Y_MAX },
      hasBasement: true, // the flooded below-ground pocket
      subLevels: POCKET_FLOORS_DOWN, // 29 built sub-levels (seal era)
      tilt: ruin.tilt,
      // Core half-extent, scaled to the pocket (note (x)).
      coreHalf: 4 * Math.min(1, (iw / 2 - 1.5) / 4, (id / 2 - 1.5) / 4),
    };
  }

  // Seeded building: resolve the record from the deterministic generator.
  // Phase 1 searched Teal City only; Phase 2 buildings live in Gold City,
  // so every city is searched (the id prefix names the city).
  let b = null;
  let idx = -1;
  let cityKey = null;
  for (const key of ['teal-city', 'gold-city', 'orange-city']) {
    const buildings = makeCityBuildings(cityByKey(key));
    const found = buildings.find((rec) => rec.id === buildingId);
    if (found) {
      b = found;
      idx = buildings.indexOf(found);
      cityKey = key;
      break;
    }
  }
  if (!b) return null;
  // Phase 2 (seal era): the pocket is 29 up + 29 down whatever the shell
  // height; the old fit gate cannot pass by design (b99's shell is 38 m,
  // its pocket 232 m). Phase 1 buildings keep the old shape.
  const phase2 = INTERIOR_REGISTRY[buildingId] && (INTERIOR_REGISTRY[buildingId].phase === 2 || INTERIOR_REGISTRY[buildingId].phase === 3 || INTERIOR_REGISTRY[buildingId].phase === 4);
  return {
    buildingId,
    kind: 'box',
    city: cityKey,
    x: b.x,
    z: b.z,
    w: b.w,
    d: b.d,
    h: b.h,
    rot: b.rot,
    face: b.signFace,
    portalAlong: 0,
    // Interior volume: 0.5 m walls on every side.
    iw: b.w - 2 * INTERIOR_WALL_INSET,
    id: b.d - 2 * INTERIOR_WALL_INSET,
    grandCap: b.h - 2 * INTERIOR_FLOOR_STRUCTURE,
    subDepth: b.h, // below-ground envelope mirrors the height
    ...(phase2 ? { pocket: { yMin: POCKET_Y_MIN, yMax: POCKET_Y_MAX } } : {}),
    hasBasement: idx % 10 === 0, // deterministic 1-in-10 (§2)
    seedIndex: idx,
    subLevels: phase2 ? POCKET_FLOORS_DOWN : 1 + (idx % 10 === 0 ? 1 : 0),
  };
}

// Interior shell boxes in the building LOCAL frame (origin = shell centre
// at ground, y up). These are the SHELL boxes (not the inset interior
// volume): every built mesh must fit inside one of these boxes with
// INTERIOR_FIT_MARGIN on every side (the fit gate, §2). A wall liner's
// outer face lands exactly on the margin line, by construction.
// Box: { minX, maxX, minY, maxY, minZ, maxZ, zone }.
export function interiorShellBoxes(buildingId) {
  const shell = measureInteriorShell(buildingId);
  if (!shell) return [];
  if (shell.kind === 'tiers') {
    const boxes = shell.tiers.map((t) => ({
      zone: `tier-${t.tier}`,
      minX: -t.w / 2, maxX: t.w / 2,
      minY: t.y0, maxY: t.y1,
      minZ: -t.d / 2, maxZ: t.d / 2,
    }));
    // Below-ground envelope: same footprint as the base tier, depth = h.
    boxes.push({
      zone: 'sub-terrain',
      minX: -shell.tiers[0].w / 2, maxX: shell.tiers[0].w / 2,
      minY: -shell.subDepth, maxY: 0,
      minZ: -shell.tiers[0].d / 2, maxZ: shell.tiers[0].d / 2,
    });
    return boxes;
  }
  const boxes = [{
    zone: 'above-ground',
    minX: -shell.w / 2, maxX: shell.w / 2,
    minY: 0, maxY: shell.h,
    minZ: -shell.d / 2, maxZ: shell.d / 2,
  }];
  boxes.push({
    zone: 'sub-terrain',
    minX: -shell.w / 2, maxX: shell.w / 2,
    minY: -shell.subDepth, maxY: 0,
    minZ: -shell.d / 2, maxZ: shell.d / 2,
  });
  return boxes;
}

// --- portal math (PLAN §1, §15) --------------------------------------------
// Entry portal: on the shell's sign face (Tyrell: face 3 of the near
// pyramid), 0.28 m proud, centred. Returns world position + yaws:
// entryYaw faces INTO the building; exitYaw faces OUT at the street.
export function portalFor(buildingId) {
  const shell = measureInteriorShell(buildingId);
  if (!shell) return null;
  const entry = INTERIOR_REGISTRY[buildingId];
  if (buildingId === 'ana-stelline-lab') {
    // Freestanding Vault door: the portal frame stands on the plaza
    // 0.28 m proud of the door's south face (the door has no shell
    // face to sit on — facePoint would put it 8 m off on the room's
    // south wall). Entry yaw faces north, into the pocket; exit yaw
    // faces south, out at the plaza.
    const n = FACE_NORMAL[shell.face];
    return {
      buildingId,
      name: entry.name,
      city: entry.city,
      face: shell.face,
      width: PORTAL_WIDTH,
      height: PORTAL_HEIGHT,
      offset: PORTAL_OFFSET,
      x: shell.x,
      z: shell.z + 0.5 + PORTAL_OFFSET, // door depth/2 + 0.28
      ry: 0,
      normal: n,
      entryYaw: yawForDirection(-n.x, -n.z),
      exitYaw: yawForDirection(n.x, n.z),
    };
  }
  if (shell.kind === 'umbrella') {
    // Portal on the site's own threshold, normal = portal direction
    // (not axis-aligned — the building faces the city centre).
    const site = umbrellaSiteForCity(shell.city);
    const dir = { x: site.portal.dirX, z: site.portal.dirZ };
    return {
      buildingId,
      name: entry.name,
      city: entry.city,
      face: shell.face,
      width: PORTAL_WIDTH,
      height: PORTAL_HEIGHT,
      offset: PORTAL_OFFSET,
      // Threshold stands 0.78 m proud of the face — outside the
      // walker's 0.4 m body-radius stop, so walking at the door
      // always crosses the plane (never pinned short of it).
      x: site.portal.x + dir.x * (PORTAL_OFFSET + 0.5),
      z: site.portal.z + dir.z * (PORTAL_OFFSET + 0.5),
      ry: shell.rot,
      normal: dir,
      entryYaw: yawForDirection(-dir.x, -dir.z),
      exitYaw: yawForDirection(dir.x, dir.z),
    };
  }
  const rec = shell.kind === 'tiers'
    ? { x: shell.x, z: shell.z, w: TYRELL_PYRAMID.tiers[0], d: TYRELL_PYRAMID.tiers[0], rot: shell.rot }
    : { x: shell.x, z: shell.z, w: shell.w, d: shell.d, rot: shell.rot };
  const p = facePoint(rec, shell.face, PORTAL_OFFSET, shell.portalAlong || 0);
  const n = FACE_NORMAL[shell.face];
  const entryYaw = yawForDirection(-n.x, -n.z); // walk INTO the building
  const exitYaw = yawForDirection(n.x, n.z); // face OUT at the street
  return {
    buildingId,
    name: entry.name,
    city: entry.city,
    face: shell.face,
    width: PORTAL_WIDTH,
    height: PORTAL_HEIGHT,
    offset: PORTAL_OFFSET,
    x: p.x,
    z: p.z,
    ry: p.ry,
    normal: n,
    entryYaw,
    exitYaw,
  };
}

// --- roof portals (Dec 7, 2026 — roofs round) -------------------------------
// ADDITIVE to the ground portals (PLAN §1): a second, standing 3x4 m
// neon frame on the ROOF of each walkable building, same component and
// language, same 0.3 s fade, same rules. Walk through it -> the same
// interior; exit returns the walker to the ROOF spot, facing outward
// (PLAN §15, extended to roof entry). The frame stands 2 m inside the
// roof edge on the building's sign face, at the ground portal's
// along-face offset, so the approach reads the same from the air.
// The crossing is the ground portal's 2D plane test PLUS a y-window
// (roofY - 1 .. roofY + 4): a street walker can never trip a roof
// portal — its x/z sits inside the building footprint, behind the
// wall collision, and a falling walker passes the window in one frame
// at most. Returns null for a building with no roof portal.
export const ROOF_PORTAL_INSET_M = 2; // frame stands this far inside the roof edge
export const ROOF_PORTAL_Y_BELOW_M = 1;
export const ROOF_PORTAL_Y_ABOVE_M = 4;

export function roofPortalFor(buildingId) {
  const shell = measureInteriorShell(buildingId);
  if (!shell) return null;
  const entry = INTERIOR_REGISTRY[buildingId];
  if (!entry) return null;
  // Ana Stelline's lab has no roof — the Vault door stands on the plaza.
  if (buildingId === 'ana-stelline-lab') return null;
  // Umbrella: no roof portal — the way in is the street door, up the
  // lift to the top floor. A roof entry would skip the escape.
  if (shell.kind === 'umbrella') return null;
  // Cone ruins have no roof portal (the apex is a point — design §4).
  if (shell.kind === 'ruin' && shell.shape === 'cone') return null;
  const face = shell.face;
  const n = FACE_NORMAL[face];
  const half = shell.kind === 'tiers'
    ? TYRELL_PYRAMID.tiers[0] / 2
    : (face === 0 || face === 1 ? shell.d / 2 : shell.w / 2);
  const along = shell.portalAlong || 0;
  // Position: centre + normal * (half - inset) + along-face offset.
  const px = shell.x + n.x * (half - ROOF_PORTAL_INSET_M) + (Math.abs(n.x) > 0 ? 0 : along);
  const pz = shell.z + n.z * (half - ROOF_PORTAL_INSET_M) + (Math.abs(n.z) > 0 ? 0 : along);
  const y = shell.kind === 'tiers' ? TYRELL_PYRAMID.tierHeights[0] : shell.h;
  const baseRy = { 0: Math.PI, 1: 0, 2: -Math.PI / 2, 3: Math.PI / 2 }[face];
  return {
    buildingId,
    name: entry.name,
    city: entry.city,
    face,
    width: PORTAL_WIDTH,
    height: PORTAL_HEIGHT,
    offset: PORTAL_OFFSET,
    x: px,
    z: pz,
    y,
    ry: baseRy + shell.rot,
    normal: n,
    entryYaw: yawForDirection(-n.x, -n.z), // walk INTO the building
    exitYaw: yawForDirection(n.x, n.z), // face OUT at the sky/street
    roof: true,
  };
}

// Roof crossing: the walker's feet must be at the roof (within the
// y-window) as well as crossing the portal plane. Pure.
export function roofPortalCrossing(prev, next, y, portal) {
  if (!portal) return null;
  if (y < portal.y - ROOF_PORTAL_Y_BELOW_M || y > portal.y + ROOF_PORTAL_Y_ABOVE_M) return null;
  return portalCrossing(prev, next, portal);
}

// --- beacons (Dec 7, 2026 — roofs round) ------------------------------------
// A visible marker above each walkable building so it can be spotted
// from the air while flying the spinner: a tall glowing light beam in
// the building's city colour, the world's existing searchlight
// language. One beam per building, at its centre, rising from its
// roof (Tyrell summit 126 m, Bradbury roof 143 m). Visual only —
// never a barrier, never blocking movement or the portal.
export function buildingBeacons() {
  const bradbury = measureInteriorShell('teal-city-b100');
  const k99 = measureInteriorShell('gold-city-b99');
  const lapd = measureInteriorShell('gold-city-b49');
  const vegas = measureInteriorShell('orange-city-b63');
  const list = [
    {
      buildingId: 'tyrell-hq',
      name: 'Tyrell HQ',
      x: TYRELL_PYRAMID.x,
      z: TYRELL_PYRAMID.z,
      baseY: tyrellTotalHeight(),
      color: '#d4af37', // gold, Tyrell's colour
    },
    {
      buildingId: 'teal-city-b100',
      name: 'the Bradbury',
      x: bradbury ? bradbury.x : -582.13,
      z: bradbury ? bradbury.z : 452.43,
      baseY: bradbury ? bradbury.h : 143,
      color: '#00e5ff', // teal, the Bradbury's city colour
    },
    {
      buildingId: 'wallace-hq',
      name: 'Wallace HQ',
      x: WALLACE_TOWER.x,
      z: WALLACE_TOWER.z,
      baseY: WALLACE_TOWER.h,
      color: '#ff8c1a', // gold-city neon (the tower's own)
    },
    {
      buildingId: 'gold-city-b99',
      name: "K's apartment",
      x: k99 ? k99.x : 722.37,
      z: k99 ? k99.z : 423.47,
      baseY: k99 ? k99.h : 38,
      color: '#ff8c1a', // the building's seeded neon
    },
    {
      buildingId: 'gold-city-b49',
      name: 'LAPD HQ 2099',
      x: lapd ? lapd.x : 579.40,
      z: lapd ? lapd.z : 386.43,
      baseY: lapd ? lapd.h : 143,
      color: '#ff8c1a', // the building's seeded neon
    },
    {
      buildingId: 'orange-city-b63',
      name: 'Las Vegas casino hotel',
      x: vegas ? vegas.x : -31.60,
      z: vegas ? vegas.z : -642.15,
      baseY: vegas ? vegas.h : 51,
      color: '#ffe9a8', // the building's seeded neon
    },
    {
      buildingId: 'ana-stelline-lab',
      name: "Ana Stelline's memory lab",
      x: ANA_STELLINE_LAB.x,
      z: ANA_STELLINE_LAB.z,
      baseY: ANA_STELLINE_LAB.h, // the Vault door is 6 m tall — the beam rises from it
      color: '#ff8c1a', // gold-city neon
    },
  ];
  // Phase 4 named (Dec 12, 2026): one beacon over each designated
  // shell, in the building's seeded neon, rising from its roof.
  for (const id of NAMED_PHASE4_IDS) {
    const s = measureInteriorShell(id);
    if (!s) continue;
    list.push({
      buildingId: id,
      name: NAMED_PHASE4[id].name,
      x: s.x,
      z: s.z,
      baseY: s.h,
      color: NAMED_PHASE4[id].neon,
    });
  }
  // Phase 4 (Dec 8, 2026): one ruin-amber beacon over every ruin, at
  // the ruin's own height — findable at night in the wasteland (§14).
  for (const ruin of allRuins()) {
    list.push({
      buildingId: ruin.id,
      name: RUIN_TYPE_LABEL[ruin.type],
      x: ruin.x,
      z: ruin.z,
      baseY: ruin.h,
      color: RUIN_PORTAL_NEON,
    });
  }
  return list;
}

// Entry landing: the raw step that crosses the portal plane lands just
// OUTSIDE the wall — outside the interior floor, where there is no
// ground and the walker falls (probe: Bradbury entry read local
// z -12.56, y -3.55, falling). Pull the entry point just inside the
// wall (1.5 m in from the face), so the walker lands on the floor.
// The along-face coordinate stays as computed.
export function entryLocalPoint(buildingId, local) {
  const shell = measureInteriorShell(buildingId);
  if (!shell) return local;
  if (buildingId === 'ana-stelline-lab') {
    // Entry on +z: land 1.5 m inside the entry wall (the room's
    // half-depth, not the door's — the door has no shell depth).
    return { x: local.x, z: shell.id / 2 - 1.5 };
  }
  const face = shell.face;
  // Ruins measure the pocket, not the shell: a cone's shell half is
  // its base radius, but the walkable pocket is the inscribed square.
  // On small ruins the 1.5 m landing would fall inside the core, so
  // the landing is pulled out to just clear of it (note (x)).
  const half = shell.kind === 'tiers'
    ? shell.tiers[0].w / 2
    : shell.kind === 'ruin'
      ? (face === 0 || face === 1 ? shell.id / 2 : shell.iw / 2)
      : (face === 0 || face === 1 ? shell.d / 2 : shell.w / 2);
  const inside = shell.kind === 'ruin'
    ? Math.max(half - 1.5, (shell.coreHalf ?? 0) + 0.6)
    : half - 1.5;
  if (face === 0) return { x: local.x, z: -inside };
  if (face === 1) return { x: local.x, z: inside };
  if (face === 2) return { x: -inside, z: local.z };
  return { x: inside, z: local.z };
}

// Exit portal: on the interior wall OPPOSITE the entry, same frame,
// signed with the street name. Position is in the building LOCAL frame.
export function exitPortalFor(buildingId) {
  const shell = measureInteriorShell(buildingId);
  if (!shell) return null;
  const entry = INTERIOR_REGISTRY[buildingId];
  // axis: the wall the exit sits on ('x' = the +/-x wall, 'z' = the
  // +/-z wall). exitPortalCrossing reads it — the old localX !== 0 test
  // assumed a centred exit, and K's exit is off-centre (localX -7).
  // gapHeight: how tall the hole in the liner is (the portal frame is
  // 4 m; K's flat is only 3.6 m tall, so its gap stops at the ceiling).
  if (buildingId === 'tyrell-hq') {
    // Entry on +x; exit on the -x wall of the hall, centred, at ground.
    // The exit sits on the wall liner plane (shell half - 0.6).
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: -(TYRELL_PYRAMID.tiers[0] / 2 - 0.6), localZ: 0, localY: 0,
      axis: 'x',
      gapHeight: PORTAL_HEIGHT,
      ry: Math.PI / 2, // frame faces +x (into the hall)
      streetName: 'TEAL CITY — LOS ANGELES',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (buildingId === 'wallace-hq') {
    // Entry on +x; exit on the -x wall of the chamber, centred, at
    // ground — the way out runs through the archive (the archway at
    // z -3..3 lines up with the exit gap, so the walker sees the
    // cabinet rows on the way out). Signed for the street outside.
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: -(WALLACE_TOWER.w / 2 - 0.6), localZ: 0, localY: 0,
      axis: 'x',
      gapHeight: PORTAL_HEIGHT,
      ry: Math.PI / 2, // frame faces +x (into the chamber)
      streetName: 'GOLD CITY — TYRELL REACH',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (buildingId === 'gold-city-b99') {
    // Entry on +z; exit on the -z wall of the bathroom, OFF-CENTRE at
    // localX -7 — the centre of the north wall is behind the core (no
    // opening at ground), while the bathroom's north wall is reachable
    // straight from the bathroom archway. Walk out facing +z (exit yaw
    // PI) onto the exact street spot entered from.
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: -7, localZ: -(shell.d / 2 - 0.6), localY: 0,
      axis: 'z',
      gapHeight: 3.6, // the flat is 3.6 m tall; the gap stops at its ceiling
      ry: 0, // frame faces +z (into the flat)
      streetName: 'GOLD CITY — TYRELL REACH',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (buildingId === 'gold-city-b49') {
    // Entry on -z; exit on the +z wall, THROUGH the cabinet wall — a
    // 3 m gap in the filing cabinets at localX 0. Walk out facing +z
    // (exit yaw 0) onto the exact street spot entered from.
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: 0, localZ: shell.d / 2 - 0.6, localY: 0,
      axis: 'z',
      gapHeight: PORTAL_HEIGHT,
      ry: Math.PI, // frame faces -z (into the bullpen)
      streetName: 'GOLD CITY — TYRELL REACH',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (buildingId === 'orange-city-b63') {
    // Entry on +x; exit on the +z wall of the south tripwired
    // corridor, OFF-CENTRE at localX -8 — the centre of the south
    // wall sits behind the stage sightline, while the corridor's west
    // end is reachable straight from the corridor archway. Walk out
    // facing +x (exit yaw -PI/2) onto the exact street spot entered
    // from.
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: -8, localZ: shell.d / 2 - 0.6, localY: 0,
      axis: 'z',
      gapHeight: PORTAL_HEIGHT,
      ry: Math.PI, // frame faces -z (into the corridor)
      streetName: 'ORANGE CITY — LAS VEGAS DUST',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (buildingId === 'ana-stelline-lab') {
    // Entry on +z (through the Vault door); exit on the -z wall,
    // centred, at ground — the way out runs past the cabinets, facing
    // south at the plaza (PLAN §15: out onto the street, facing out).
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: 0, localZ: -(shell.id / 2 - 0.6), localY: 0,
      axis: 'z',
      gapHeight: PORTAL_HEIGHT,
      ry: 0, // frame faces +z (into the lab)
      streetName: 'GOLD CITY — TYRELL REACH',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (shell.kind === 'umbrella') {
    // Exit through the SAME street door entered (+z local wall): the
    // escape after pressing the button runs back out the front door,
    // onto the exact street spot entered from, facing out.
    const streetName = (cityByKey(entry.city) || { fullName: entry.city }).fullName.toUpperCase();
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: 0, localZ: shell.d / 2 - 0.6, localY: 0,
      axis: 'z',
      gapHeight: PORTAL_HEIGHT,
      ry: Math.PI, // frame faces -z (into the lobby)
      streetName,
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  if (shell.kind === 'ruin') {
    // Entry on `face`; exit on the OPPOSITE wall, centred, at ground —
    // the walker returns to the exact entry spot, FACING OUT (§15).
    // The exit sits on the liner plane (pocket half - 0.1), like the
    // Phase 2/3 exits (shell half - 0.6 = pocket half - 0.1).
    const hw = shell.iw / 2;
    const hd = shell.id / 2;
    const face = shell.face;
    const streetName = (cityByKey(shell.city) || { fullName: shell.city }).fullName.toUpperCase();
    const base = {
      buildingId, name: entry.name, city: entry.city, localY: 0,
      gapHeight: PORTAL_HEIGHT, streetName,
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
    if (face === 0) return { ...base, localX: 0, localZ: hd - 0.1, axis: 'z', ry: Math.PI };
    if (face === 1) return { ...base, localX: 0, localZ: -(hd - 0.1), axis: 'z', ry: 0 };
    if (face === 2) return { ...base, localX: hw - 0.1, localZ: 0, axis: 'x', ry: -Math.PI / 2 };
    return { ...base, localX: -(hw - 0.1), localZ: 0, axis: 'x', ry: Math.PI / 2 };
  }
  if (NAMED_PHASE4[buildingId]) {
    // Entry on the shell's signFace; exit on the OPPOSITE wall,
    // centred, at ground — the walker returns to the exact entry
    // spot, FACING OUT (§15). Liner plane = shell half - 0.6.
    const streetName = (cityByKey(entry.city) || { fullName: entry.city }).fullName.toUpperCase();
    const base = {
      buildingId, name: entry.name, city: entry.city, localY: 0,
      gapHeight: PORTAL_HEIGHT, streetName,
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
    if (shell.face === 0) return { ...base, localX: 0, localZ: shell.d / 2 - 0.6, axis: 'z', ry: Math.PI };
    if (shell.face === 1) return { ...base, localX: 0, localZ: -(shell.d / 2 - 0.6), axis: 'z', ry: 0 };
    if (shell.face === 2) return { ...base, localX: shell.w / 2 - 0.6, localZ: 0, axis: 'x', ry: -Math.PI / 2 };
    return { ...base, localX: -(shell.w / 2 - 0.6), localZ: 0, axis: 'x', ry: Math.PI / 2 };
  }
  // Bradbury: entry on -z (signFace 0); exit on the +z wall of the court.
  return {
    buildingId, name: entry.name, city: entry.city,
    localX: 0, localZ: shell.d / 2 - 0.6, localY: 0,
    axis: 'z',
    gapHeight: PORTAL_HEIGHT,
    ry: Math.PI, // frame faces -z (into the court)
    streetName: 'TEAL CITY — LOS ANGELES',
    width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
  };
}

// Crossing test: did the walker step through the portal plane this frame?
// prev/next are {x, z} world positions; the portal is a 3 m wide segment
// on its face line. Returns 'enter' | 'exit' | null. Pure.
export function portalCrossing(prev, next, portal) {
  const n = portal.normal;
  // Signed distance from the portal plane (positive = outside).
  const dPrev = (prev.x - portal.x) * n.x + (prev.z - portal.z) * n.z;
  const dNext = (next.x - portal.x) * n.x + (next.z - portal.z) * n.z;
  if (dPrev <= 0 || dNext >= 0) return null; // no outside->inside crossing
  // Along-face coordinate at the crossing, must fall inside the frame.
  const t = dPrev / (dPrev - dNext);
  const cx = prev.x + (next.x - prev.x) * t;
  const cz = prev.z + (next.z - prev.z) * t;
  // The along axis is perpendicular to the normal: (-n.z, n.x). (The
  // old code picked the axis by `Math.abs(n.x) > 0`, which is only
  // right for axis-aligned normals — a diagonal normal, or an
  // axis-aligned normal carrying a floating-point speck from trig
  // (Apollo realm portal 0: n.x = -6e-17), picked the wrong axis and
  // let a step beside the frame "enter". The dot product below
  // reduces to the old measure for axis-aligned normals, so the
  // Blade Runner interiors behave exactly as before.)
  const along = (cx - portal.x) * -n.z + (cz - portal.z) * n.x;
  if (Math.abs(along) > PORTAL_WIDTH / 2) return null;
  return 'enter';
}

export function exitPortalCrossing(prevLocal, nextLocal, exitPortal, shellHalf) {
  // Local-frame crossing of the exit wall plane, walking OUT of the room.
  // prev/next are {x, z} in the building local frame; shellHalf is the
  // half-depth/width to the exit wall along the exit axis.
  const axis = exitPortal.axis || (exitPortal.localX !== 0 ? 'x' : 'z');
  const wall = axis === 'x' ? exitPortal.localX : exitPortal.localZ;
  const outward = Math.sign(wall) || 1;
  const dPrev = (prevLocal[axis] - wall) * outward;
  const dNext = (nextLocal[axis] - wall) * outward;
  if (dPrev >= 0 || dNext <= 0) return null; // no inside->outside crossing
  const t = dPrev / (dPrev - dNext);
  const other = axis === 'x' ? 'z' : 'x';
  const at = prevLocal[other] + (nextLocal[other] - prevLocal[other]) * t;
  const centre = axis === 'x' ? exitPortal.localZ : exitPortal.localX;
  if (Math.abs(at - centre) > PORTAL_WIDTH / 2) return null;
  return 'exit';
}

// World -> building-local frame (inverse of the shell rot).
export function worldToLocal(x, z, shell) {
  const dx = x - shell.x;
  const dz = z - shell.z;
  const cos = Math.cos(shell.rot);
  const sin = Math.sin(shell.rot);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

export function localToWorld(lx, lz, shell) {
  const cos = Math.cos(shell.rot);
  const sin = Math.sin(shell.rot);
  return {
    x: shell.x + lx * cos + lz * sin,
    z: shell.z - lx * sin + lz * cos,
  };
}

// --- stair flights ----------------------------------------------------------
// A switchback stack in a shaft: each flight rises RISE_PER_FLIGHT over a
// straight run along the shaft's long axis, alternating direction. A flight
// is { x0, x1, z0, z1, y0, y1, axis } — the ground height on it lerps
// along its run axis. Landings are the shared end points (no separate
// meshes): consecutive flights meet at the shaft ends.
export const STAIR_RISE_PER_FLIGHT = 4;
export const STAIR_RUN_PER_FLIGHT = 7;

export function stairFlights(shaft, yFrom, yTo, startDir = 1) {
  const longZ = (shaft.z1 - shaft.z0) >= (shaft.x1 - shaft.x0);
  const rise = yTo - yFrom;
  const n = Math.max(1, Math.ceil(Math.abs(rise) / STAIR_RISE_PER_FLIGHT));
  const flights = [];
  for (let i = 0; i < n; i++) {
    const y0 = yFrom + (rise * i) / n;
    const y1 = yFrom + (rise * (i + 1)) / n;
    const dir = i % 2 === 0 ? startDir : -startDir;
    if (longZ) {
      const zA = dir > 0 ? shaft.z0 : shaft.z1;
      const zB = dir > 0 ? shaft.z1 : shaft.z0;
      flights.push({ x0: shaft.x0, x1: shaft.x1, z0: zA, z1: zB, y0, y1, axis: 'z' });
    } else {
      const xA = dir > 0 ? shaft.x0 : shaft.x1;
      const xB = dir > 0 ? shaft.x1 : shaft.x0;
      flights.push({ x0: xA, x1: xB, z0: shaft.z0, z1: shaft.z1, y0, y1, axis: 'x' });
    }
  }
  return flights;
}

// One straight flight: { x0,x1,z0,z1,y0,y1,axis }.
export function straightFlight(x0, x1, z0, z1, y0, y1, axis) {
  return { x0, x1, z0, z1, y0, y1, axis };
}

// --- mesh helpers -----------------------------------------------------------
// A mesh is { id, kind, box, tint, surface, promptId, catalogId }.
// kind: floor | wall | ceiling | column | stair | prop | glass | portal.
// box is in the building LOCAL frame. tint is the plain-material colour
// used while its graphic is pending; surface names the wrap slot
// (graphics-plan.md). No placeholder wraps: a pending surface wears its
// tint, nothing else.
export function mesh(id, kind, b, tint, surface, promptId = null) {
  return { id, kind, box: b, tint, surface, promptId, catalogId: null };
}

export function box(cx, cy, cz, sx, sy, sz) {
  return {
    minX: cx - sx / 2, maxX: cx + sx / 2,
    minY: cy - sy / 2, maxY: cy + sy / 2,
    minZ: cz - sz / 2, maxZ: cz + sz / 2,
  };
}

export function boxOf(minX, maxX, minY, maxY, minZ, maxZ) {
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

// A wall liner sits 0.6 m inside the shell face (0.5 m structure + 0.1 m
// reveal), 0.2 m thick — so its outer face lands exactly on the fit-gate
// margin (shell half - 0.5) and its inner face is the room wall.
export function linerX(half, cy, sy, len) {
  return box(half - 0.6, cy, 0, 0.2, sy, len);
}

// PLAN §18 (CORRECTED Dec 7 ~02:13): interiors are served as MIRRORED
// PATTERN TILES — one tile per interior part (wall, floor, ceiling,
// stair, elevator, portal, basement, special), each repeating. The
// one-wrap-per-building rule and the stretch rule are EXTERIORS, not
// interiors. The named-building wall prompts stand as the pack wrote
// them (Tyrell keeps its four wall prompts). A tile repeats every
// INTERIOR_TILE_M metres, mirrored at every edge (the standing wrap
//       it. The scene scales each mesh's box UVs by its size so the tile
//       repeats instead of stretching to fit.
//
// COORDINATOR INTERPRETATIONS, PHASE 2 (recorded, Merlin can correct):
//   (g) Liner splits: the tall liners are split by GRAPHIC ZONE (upper /
//       lower / archive band), not one mesh per face — the design's
//       graphics table (each surface wears its graphic) wins over the
//       design's "one mesh per face" shorthand, which cannot wear two
//       graphics. The seal gate samples the liners, so the splits are
//       proven solid except at the exit gap.
//   (h) Archway gaps are FULL-HEIGHT (the Phase 1 pattern: Tyrell's
//       chamber and corridor archways have no lintel). The archive
//       dividing wall and Luv's office partition carry full-height gaps.
//   (i) Light-slot lists run to +/-116, not the design's +/-112: the
//       design's lists stop one floor short of the 29-up count (26 up
//       floors end at 116, 28 down end at -116). Wallace keeps 22 slots,
//       K's is 20, not the design's 19 (4 room + 2 core + 14 generic).
//       Generic lights sit at floor + 2 m (mid-room); the design's
//       numbers name the floor the slot belongs to.
//   (j) K's Joi projector moves 3 m south (z 2 -> 5): the design's spot
//       hangs over the CORE shaft (z 1..3 is the core hole — no floor
//       below it). At z 5 it hangs over the living-area floor, and the
//       reserved 2 m circle sits on the floor below it (z 4..6).
//   (k) K's bed (z 6.9) and counter (z -7.6..-6.8) move 0.2 m off the
//       wall (bed z 6.69, counter z -7.4..-6.6): the design's numbers
//       sit against the SHELL face, but the liner's inner face is 0.2 m
//       proud of it — the design's spots would sink into the liner.
//   (l) The pool basin is a shallow tray, not a pit: the chamber floor
//       runs under it (stone tray 0.05 m proud), the water surface sits
//       at y 0.9, and 1.0 m rim walls keep the walker out. A real pit
//       would open straight into Luv's office below.
//   (m) The desk platform's stone base is not built: the platform
//       (top y 0.9) hides the floor beneath it entirely.
//   (n) The archive ceiling wears the chamber ceiling (bare concrete):
//       the design names no archive ceiling graphic; the y-12 slab
//       underside is bare concrete, and the archive floor is stone.
//   (o) The stair-iron kit row (kit-stair-iron-worn) is registered in
//       SHARED_KIT_PLAN per the K's map row, and K's core landing
//       bands wear it. Flight ramps themselves are scene-rendered in a
//       mesh wears it.
//
// COORDINATOR INTERPRETATIONS, PHASE 3 (recorded, Merlin can correct):
//   (p) First generic up floor: LAPD 16 (bullpen ceiling at 12),
//       Vegas 12 (lobby ceiling at 8) — a plate at the grand
//       ceiling's level would sit inside it (the Wallace
//       chamber-ceiling pattern: chamber 15.6, first plate 16).
//   (q) The LAPD exit runs THROUGH the cabinet wall: the south
//       liner's ground band and the cabinet columns are both split
//       around the 3 m gap (17 columns minus the 3 at the gap =
//       42 cabinets); the platforms stand clear of it.
//   (r) Vegas's exit is off-centre in the south corridor (localX
//       -8), the K's bathroom-exit pattern — the centre of the
//       south wall sits behind the stage sightline, while the
//       corridor's west end is reachable straight from the
//       corridor archway.
//   (s) The Vegas stage is built DARK (Q10 open): structure +
//       graphic only, no performers. The LAPD cabinet wall is
//       look-only (Q11 open): no drawer opens.
//   (t) LAPD platforms are parked static (y 2 and y 6) — the
//       riding motion is a later round.
//   (u) Seeded dimensions are NOT round numbers (Vegas iw
//       25.8765…, id 20.5004…): boxes sized from rounded literals
//       overshoot the pocket by ~0.005 m and fail the seal gate.
//       Size every Vegas box from the shell variables (H, D),
//       never from a rounded literal.
//
// COORDINATOR INTERPRETATIONS, PHASE 4 (recorded, Merlin can correct):
//   (v) Registry + WRAP_PLAN for 96 ruins are generated at module
//       load from the seeded generator (allRuins()), not 96 literals
//       — the ruins are parametric by design, and the generator is
//       deterministic per seed. Same for the beacons.
//   (w) Each ruin rides its NEAREST city's key in the registry, so
//       the scene's generic registry loop mounts its portal + beacon
//       exactly when its wasteland cell is active (ruinsByCell keys
//       by the same nearest city). No scene gating change.
//   (x) The core scales to the pocket (core half 4 m where it fits,
//       shrinking to pocket-half-minus-1.5 on the smallest ruins —
//       smallest pocket 6.07 m across, smallest core ~3 m square).
//       The 1.5 (not 1.0) is load-bearing: the liner's expanded box
//       reaches 0.5 m off its plane and the core wall's 0.55 m, so a
//       1 m band is impassable — the ring breaks and the walker can
//       enter a band but never travel along it past the core. 1.5
//       leaves a >=0.35 m walkable corridor around the core.
//       The shell carries coreHalf so entryLocalPoint can land the
//       walker clear of the core on small ruins too.
//   (y) The break slides along the +x wall when the exit shares
//       that wall; on the smallest pockets the two holes still
//       overlap and the exit gap sits inside the break — the walker
//       leaves through the break, and the seal gate still passes.
//   (z) Side rooms sit on the axis PERPENDICULAR to the entry axis,
//       so the entry band stays clear; partitions carry a full-height
//       3 m archway (the Phase 1 pattern — no lintel).
export const INTERIOR_TILE_M = 4;

// --- Tyrell HQ layout -------------------------------------------------------
// Local frame: origin at pyramid centre, ground y=0, +x east (entry face),
// +z south (window wall, faces the plaza/city). Hall = base tier, 85x85,
// y 0..24. Tier rooms: one 4 m room at each tier base (tiers 2..5).
// Summit bedchamber in tier 6 (17x17, y 111..124). Vault: one sub-level.
// Vertical core: 10x10 at the centre (x -5..5, z -5..5), y -4..111 —
// stair switchbacks in the west half, glass lift in the east half.
// The core is the ONLY way between levels; its walls carry one opening
// per stop, on the face where the flights meet that floor.
export function tyrellLayout() {
  const shell = measureInteriorShell('tyrell-hq');
  const W = shell.tiers[0].iw; // 85
  const H = W / 2; // 42.5
  const SH = TYRELL_PYRAMID.tiers[0] / 2; // 43, shell half
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];

  const addCollision = (b) => collisionBoxes.push({ ...b });

  // HALL — the grand space (PLAN §3, §5). Floor = 4 bands around the core.
  rooms.push({ id: 'hall', name: 'Office hall', y0: 0, y1: 24, grand: true });
  const hallFloorBands = [
    boxOf(-H, H, -0.2, 0, -H, -5), boxOf(-H, H, -0.2, 0, 5, H),
    boxOf(-H, -5, -0.2, 0, -5, 5), boxOf(5, H, -0.2, 0, -5, 5),
  ];
  hallFloorBands.forEach((b, i) => {
    meshes.push(mesh(`hall-floor-${i}`, 'floor', b, '#241f19', 'hall-floor', 'tyrell-hall-floor-black-marble.jpg'));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: 0 });
  });
  // Hall ceiling (y 24) = 4 bands around the core (the core passes through).
  const hallCeilBands = [
    boxOf(-H, H, 24, 24.2, -H, -5), boxOf(-H, H, 24, 24.2, 5, H),
    boxOf(-H, -5, 24, 24.2, -5, 5), boxOf(5, H, 24, 24.2, -5, 5),
  ];
  hallCeilBands.forEach((b, i) => {
    meshes.push(mesh(`hall-ceiling-${i}`, 'ceiling', b, '#2a241d', 'hall-ceiling', 'tyrell-hall-ceiling.jpg'));
  });
  // Wall liners (the pyramid boxes are FrontSide — invisible from inside).
  // The south liner is split in four around the window opening
  // (x -30..30, y 3..21) — the wrap goes around the glass, never over
  // it (§18 windows rule). The west liner (exit wall) is split around
  // the exit portal (3 m at localZ 0).
  meshes.push(mesh('hall-wall-north', 'wall', box(0, 12, -(SH - 0.6), W, 24, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-west-n', 'wall', box(-(SH - 0.6), 12, -22, 0.2, 24, 41), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-west-s', 'wall', box(-(SH - 0.6), 12, 22, 0.2, 24, 41), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-east', 'wall', box(SH - 0.6, 12, 0, 0.2, 24, W), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-south-w', 'wall', box(-36.25, 12, SH - 0.6, 12.5, 24, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-south-e', 'wall', box(36.25, 12, SH - 0.6, 12.5, 24, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-south-b', 'wall', box(0, 1.5, SH - 0.6, 60, 3, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  meshes.push(mesh('hall-wall-south-t', 'wall', box(0, 22.5, SH - 0.6, 60, 3, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
  // The liners are the shell boundary — solid, so the walker cannot clip
  // through the pyramid.
  addCollision(box(0, 12, -(SH - 0.6), W, 24, 0.2));
  addCollision(box(SH - 0.6, 12, 0, 0.2, 24, W));
  addCollision(box(-(SH - 0.6), 12, -22, 0.2, 24, 41));
  addCollision(box(-(SH - 0.6), 12, 22, 0.2, 24, 41));
  addCollision(box(-36.25, 12, SH - 0.6, 12.5, 24, 0.2));
  addCollision(box(36.25, 12, SH - 0.6, 12.5, 24, 0.2));
  addCollision(box(0, 1.5, SH - 0.6, 60, 3, 0.2));
  addCollision(box(0, 22.5, SH - 0.6, 60, 3, 0.2));
  // The great window (PLAN §18, corrected): ACTUAL GLASS — a real
  // see-through pane in the opening, never a texture, never painted
  // on. The warm light comes from the hall-window-spill light slot,
  // not a glow plane. Blinds are geometry (plain tint, no wrap). The
  // glass is solid — a real pane stops the walker.
  meshes.push(mesh('hall-window', 'glass', box(0, 12, SH - 0.8, 60, 18, 0.1), '#9fc8d8', 'glass', null));
  addCollision(box(0, 12, SH - 0.8, 60, 18, 0.1));
  for (const wx of [-30, -18, -6, 6, 18, 30]) {
    meshes.push(mesh(`hall-window-slat-${wx}`, 'prop', box(wx, 12, SH - 0.9, 0.3, 18, 0.05), '#2a1e0c', 'prop-blind', null));
  }
  // 20 ft columns: two rows flanking the entry->desk axis.
  for (const zc of [-14, 14]) {
    for (let i = 0; i < 7; i++) {
      const xc = -36 + i * 12;
      meshes.push(mesh(`hall-column-${zc}-${i}`, 'column', box(xc, 3, zc, 1.2, 6, 1.2), '#3a2f22', 'column', 'tyrell-column-wrap.jpg'));
      addCollision(box(xc, 3, zc, 1.6, 6, 1.6));
    }
  }
  // Black marble desk before the window wall + the owl.
  meshes.push(mesh('hall-desk', 'prop', box(0, 0.55, 28, 8, 1.1, 3), '#241f19', 'hall-floor', 'tyrell-hall-floor-black-marble.jpg'));
  addCollision(box(0, 0.55, 28, 8, 1.1, 3));
  meshes.push(mesh('hall-owl', 'prop', box(2, 1.35, 28, 0.4, 0.5, 0.4), '#3a2f1d', 'prop-owl', null));
  // The hall is black marble (pending graphic, dark plain tint) — the
  // gold has to burn brighter to read on it (scene default is 60).
  lights.push(
    { id: 'hall-gold-1', x: -20, y: 12, z: 0, color: '#d9a441', zone: 'hall', intensity: 200 },
    { id: 'hall-gold-2', x: 20, y: 12, z: 0, color: '#d9a441', zone: 'hall', intensity: 200 },
    { id: 'hall-window-spill', x: 0, y: 10, z: 30, color: '#ffb347', zone: 'hall', intensity: 200 },
  );

  // VOIGT-KAMPFF AUDIENCE CHAMBER — north strip off the hall, archway in.
  rooms.push({ id: 'vk-chamber', name: 'Voigt-Kampff audience chamber', y0: 0, y1: 4 });
  meshes.push(mesh('vk-floor', 'floor', box(0, -0.1, -37.25, 28, 0.2, 10.5), '#241f19', 'chamber-floor', 'tyrell-chamber-floor.jpg'));
  meshes.push(mesh('vk-ceiling', 'ceiling', box(0, 4, -37.25, 28, 0.2, 10.5), '#2a241d', 'chamber-wall', 'tyrell-chamber-wall.jpg'));
  // South wall with a 3 m archway gap at x=0: two segments.
  for (const [cx, sx] of [[-8.75, 12.5], [8.75, 12.5]]) {
    meshes.push(mesh(`vk-wall-south-${cx}`, 'wall', box(cx, 2, -32, sx, 4, 0.3), '#2e2822', 'chamber-wall', 'tyrell-chamber-wall.jpg'));
    addCollision(box(cx, 2, -32, sx, 4, 0.3));
  }
  // East/west partition walls.
  for (const [cx] of [[-14], [14]]) {
    meshes.push(mesh(`vk-wall-${cx}`, 'wall', box(cx, 2, -37.25, 0.3, 4, 10.5), '#2e2822', 'chamber-wall', 'tyrell-chamber-wall.jpg'));
    addCollision(box(cx, 2, -37.25, 0.3, 4, 10.5));
  }
  meshes.push(mesh('vk-machine', 'prop', box(-4, 0.7, -38, 2, 1.4, 1), '#241f18', 'prop-machine', null));
  addCollision(box(-4, 0.7, -38, 2, 1.4, 1));
  meshes.push(mesh('vk-chair-1', 'prop', box(-4, 0.45, -35.5, 0.9, 0.9, 0.9), '#241f18', 'prop-chair', null));
  meshes.push(mesh('vk-chair-2', 'prop', box(4, 0.45, -35.5, 0.9, 0.9, 0.9), '#241f18', 'prop-chair', null));
  lights.push({ id: 'vk-chamber-light', x: 0, y: 3, z: -37, color: '#d9a441', zone: 'vk-chamber' });
  groundSurfaces.push({ minX: -14, maxX: 14, minZ: -42.5, maxZ: -32, y: 0 });

  // CORRIDOR — west strip along the -x wall, two archways off the hall.
  rooms.push({ id: 'corridor', name: 'Black marble corridor', y0: 0, y1: 4 });
  meshes.push(mesh('corridor-floor', 'floor', box(-40.5, -0.1, 0, 4, 0.2, 60), '#241f19', 'corridor-floor', 'tyrell-hall-floor-black-marble.jpg'));
  meshes.push(mesh('corridor-ceiling', 'ceiling', box(-40.5, 4, 0, 4, 0.2, 60), '#2a241d', 'corridor-wall', 'tyrell-corridor-wall.jpg'));
  // East wall with 3 m archway gaps at z -30..-27 and -15..-12.
  for (const [z0, z1] of [[-38.5, -30], [-27, -15], [-12, 30]]) {
    const cz = (z0 + z1) / 2;
    const sz = z1 - z0;
    meshes.push(mesh(`corridor-wall-${z0}`, 'wall', box(-38.5, 2, cz, 0.3, 4, sz), '#2e2822', 'corridor-wall', 'tyrell-corridor-wall.jpg'));
    addCollision(box(-38.5, 2, cz, 0.3, 4, sz));
  }
  lights.push({ id: 'corridor-light', x: -40.5, y: 3, z: 0, color: '#ffb347', zone: 'corridor' });
  groundSurfaces.push({ minX: -42.5, maxX: -38.5, minZ: -30, maxZ: 30, y: 0 });

  // CORE — 10x10 at the centre, y -4..111. Stair west half (x -5..-0.5),
  // glass lift east half (x 0.5..5, shaft z -2..2). Walls with one
  // opening per stop, on the face where the flights meet that floor:
  // north wall at y 0 (hall) and 93 (tier 5); south wall at y -4 (vault),
  // 27 (tier 2), 51 (tier 3), 73 (tier 4). Summit 111 needs none.
  const coreWall = (id, b, tint) => {
    meshes.push(mesh(id, 'wall', b, tint, 'corridor-wall', 'tyrell-corridor-wall.jpg'));
    addCollision(b);
  };
  // West wall: solid, full height.
  coreWall('core-wall-west', box(-5, 53.5, 0, 0.3, 115, 10), '#2e2822');
  // North wall (z=-5): strip x -0.5..5 full height + bands between openings.
  // Stair openings (x -5..-0.5): hall y 0..3, tier 5 y 93..96.
  coreWall('core-wall-north-e', box(2.25, 53.5, -5, 5.5, 115, 0.3), '#2e2822');
  for (const [y0, y1] of [[-4, 0], [3, 93], [96, 111]]) {
    coreWall(`core-wall-north-w-${y0}`, box(-2.75, (y0 + y1) / 2, -5, 4.5, y1 - y0, 0.3), '#2e2822');
  }
  // South wall (z=+5): strip x -0.5..5 full height + bands between openings.
  // Stair openings (x -5..-0.5): vault y -4..-1, tier 2 y 27..30,
  // tier 3 y 51..54, tier 4 y 73..76. (Summit 111 needs none — the wall ends.)
  coreWall('core-wall-south-e', box(2.25, 53.5, 5, 5.5, 115, 0.3), '#2e2822');
  for (const [y0, y1] of [[-1, 27], [30, 51], [54, 73], [76, 111]]) {
    coreWall(`core-wall-south-w-${y0}`, box(-2.75, (y0 + y1) / 2, 5, 4.5, y1 - y0, 0.3), '#2e2822');
  }
  // East wall (x=+5): lift door openings z -1.5..1.5 at y -4, 0, 27, 51, 73, 93.
  // Strips z -5..-1.5 and 1.5..5 full height + bands between openings.
  coreWall('core-wall-east-n', box(5, 53.5, -3.25, 0.3, 115, 3.5), '#2e2822');
  coreWall('core-wall-east-s', box(5, 53.5, 3.25, 0.3, 115, 3.5), '#2e2822');
  for (const [y0, y1] of [[-1, 0], [3, 27], [30, 51], [54, 73], [76, 93], [96, 111]]) {
    coreWall(`core-wall-east-m-${y0}`, box(5, (y0 + y1) / 2, 0, 0.3, y1 - y0, 3), '#2e2822');
  }
  // Glass lift tube: west glass (x=0.5, z -2..2) + north/south glass
  // (z=±2, x 0.5..5), full height. The car rides inside it.
  for (const [id, b] of [
    ['lift-tube-west', box(0.5, 53.5, 0, 0.1, 115, 4)],
    ['lift-tube-north', box(2.75, 53.5, -2, 4.5, 115, 0.1)],
    ['lift-tube-south', box(2.75, 53.5, 2, 4.5, 115, 0.1)],
  ]) {
    meshes.push(mesh(id, 'glass', b, '#9fc8d8', 'elevator', 'kit-elevator-car-glass.jpg'));
    addCollision(b);
  }
  // Core landings: L-shaped slab at each stop (east of the stair slot,
  // around the lift shaft): strip x -0.5..0.5 full z + strips
  // x 0.5..5, z -5..-2 and 2..5. The stair slot (x -5..-0.5) stays open.
  const stops = [-4, 0, 27, 51, 73, 93, 111];
  for (const s of stops) {
    const bands = [
      boxOf(-0.5, 0.5, s - 0.2, s, -5, 5),
      boxOf(0.5, 5, s - 0.2, s, -5, -2),
      boxOf(0.5, 5, s - 0.2, s, 2, 5),
    ];
    bands.forEach((b, i) => {
      meshes.push(mesh(`core-landing-${s}-${i}`, 'floor', b, '#241f19', 'hall-floor', 'tyrell-hall-floor-black-marble.jpg'));
      groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: s });
    });
  }
  // Stairs: switchbacks in the west half (x -5..-0.5, z -4.5..4.5).
  // Flight ends must land on the wall openings: hall north (0), tier 2
  // south (27), tier 3 south (51), tier 4 south (73), tier 5 north (93).
  // Each segment starts where the previous ended; startDir follows it.
  const shaft = { x0: -5, x1: -0.5, z0: -4.5, z1: 4.5 };
  flights.push(straightFlight(-5, -0.5, -4.5, 4.5, 0, -4, 'z')); // hall -> vault
  flights.push(...stairFlights(shaft, 0, 27, 1)); // -4.5 -> +4.5 (7 flights)
  flights.push(...stairFlights(shaft, 27, 51, -1)); // +4.5 -> +4.5 (6)
  flights.push(...stairFlights(shaft, 51, 73, -1)); // +4.5 -> +4.5 (6)
  flights.push(...stairFlights(shaft, 73, 93, -1)); // +4.5 -> -4.5 (5)
  flights.push(...stairFlights(shaft, 93, 111, 1)); // -4.5 -> +4.5 (5)
  const lift = {
    id: 'tyrell-lift',
    shaft: { minX: 0.5, maxX: 5, minZ: -2, maxZ: 2 },
    stops,
    car: { w: 3, d: 3, h: 2.6 },
    glass: true,
    doorFace: 'east', // boards through the core east wall
  };

  // TIER ROOMS (2..5) — one 4 m room at each tier base; floors and
  // ceilings are 4 bands around the core hole.
  const tierFloors = [27, 51, 73, 93];
  tierFloors.forEach((fy, ti) => {
    const tier = shell.tiers[ti + 1];
    const hw = tier.iw / 2;
    const sh = tier.w / 2;
    rooms.push({ id: `tier-${ti + 2}-room`, name: `Tier ${ti + 2} landing room`, y0: fy, y1: fy + 4 });
    const floorBands = [
      boxOf(-hw, hw, fy - 0.2, fy, -hw, -5), boxOf(-hw, hw, fy - 0.2, fy, 5, hw),
      boxOf(-hw, -5, fy - 0.2, fy, -5, 5), boxOf(5, hw, fy - 0.2, fy, -5, 5),
    ];
    floorBands.forEach((b, i) => {
      meshes.push(mesh(`tier-${ti + 2}-floor-${i}`, 'floor', b, '#241f19', 'hall-floor', 'tyrell-hall-floor-black-marble.jpg'));
      groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: fy });
    });
    const ceilBands = [
      boxOf(-hw, hw, fy + 4, fy + 4.2, -hw, -5), boxOf(-hw, hw, fy + 4, fy + 4.2, 5, hw),
      boxOf(-hw, -5, fy + 4, fy + 4.2, -5, 5), boxOf(5, hw, fy + 4, fy + 4.2, -5, 5),
    ];
    ceilBands.forEach((b, i) => {
      meshes.push(mesh(`tier-${ti + 2}-ceiling-${i}`, 'ceiling', b, '#2a241d', 'hall-ceiling', 'tyrell-hall-ceiling.jpg'));
    });
    meshes.push(mesh(`tier-${ti + 2}-wall-n`, 'wall', box(0, fy + 2, -(sh - 0.6), tier.iw, 4, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
    meshes.push(mesh(`tier-${ti + 2}-wall-s`, 'wall', box(0, fy + 2, sh - 0.6, tier.iw, 4, 0.2), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
    meshes.push(mesh(`tier-${ti + 2}-wall-w`, 'wall', box(-(sh - 0.6), fy + 2, 0, 0.2, 4, tier.id), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
    meshes.push(mesh(`tier-${ti + 2}-wall-e`, 'wall', box(sh - 0.6, fy + 2, 0, 0.2, 4, tier.id), '#2e2822', 'hall-wall', 'tyrell-hall-wall-black-marble.jpg'));
    // Tier-room walls are solid (the only way out is the core opening).
    addCollision(box(0, fy + 2, -(sh - 0.6), tier.iw, 4, 0.2));
    addCollision(box(0, fy + 2, sh - 0.6, tier.iw, 4, 0.2));
    addCollision(box(-(sh - 0.6), fy + 2, 0, 0.2, 4, tier.id));
    addCollision(box(sh - 0.6, fy + 2, 0, 0.2, 4, tier.id));
  });

  // SUMMIT BEDCHAMBER — tier 6 (17x17, y 111..124).
  const sHw = shell.tiers[5].iw / 2; // 8.5
  const sSh = shell.tiers[5].w / 2; // 9
  rooms.push({ id: 'summit', name: 'Summit bedchamber', y0: 111, y1: 124, grand: true });
  const summitFloorBands = [
    boxOf(-sHw, sHw, 110.8, 111, -sHw, -5), boxOf(-sHw, sHw, 110.8, 111, 5, sHw),
    boxOf(-sHw, -5, 110.8, 111, -5, 5), boxOf(5, sHw, 110.8, 111, -5, 5),
  ];
  summitFloorBands.forEach((b, i) => {
    meshes.push(mesh(`summit-floor-${i}`, 'floor', b, '#241f19', 'bedchamber-floor', 'tyrell-bedchamber-floor.jpg'));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: 111 });
  });
  meshes.push(mesh('summit-ceiling', 'ceiling', box(0, 124, 0, 17, 0.2, 17), '#2a241d', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  meshes.push(mesh('summit-wall-n', 'wall', box(0, 117.5, -(sSh - 0.6), 17, 13, 0.2), '#2e2822', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  meshes.push(mesh('summit-wall-s', 'wall', box(0, 117.5, sSh - 0.6, 17, 13, 0.2), '#2e2822', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  meshes.push(mesh('summit-wall-w', 'wall', box(-(sSh - 0.6), 117.5, 0, 0.2, 13, 17), '#2e2822', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  meshes.push(mesh('summit-wall-e', 'wall', box(sSh - 0.6, 117.5, 0, 0.2, 13, 17), '#2e2822', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  addCollision(box(0, 117.5, -(sSh - 0.6), 17, 13, 0.2));
  addCollision(box(0, 117.5, sSh - 0.6, 17, 13, 0.2));
  addCollision(box(-(sSh - 0.6), 117.5, 0, 0.2, 13, 17));
  addCollision(box(sSh - 0.6, 117.5, 0, 0.2, 13, 17));
  meshes.push(mesh('summit-bed', 'prop', box(-3, 111.4, -3, 3, 0.8, 5), '#241a12', 'prop-bed', null));
  addCollision(box(-3, 111.4, -3, 3, 0.8, 5));
  meshes.push(mesh('summit-drape-1', 'prop', box(-3, 114, -6, 3, 6, 0.2), '#1a1210', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  meshes.push(mesh('summit-drape-2', 'prop', box(-3, 114, 0, 3, 6, 0.2), '#1a1210', 'bedchamber-wall', 'tyrell-bedchamber-wall.jpg'));
  for (let i = 0; i < 5; i++) {
    meshes.push(mesh(`summit-candle-${i}`, 'prop', box(4 + i * 0.8, 111.3, 5, 0.15, 0.6, 0.15), '#d9a441', 'prop-candle', null));
  }
  lights.push({ id: 'summit-light', x: 0, y: 116, z: 0, color: '#d9a441', zone: 'summit' });
  // Core climb: the switchbacks run y 0..111 through the shaft and no
  // hall light reaches the middle tiers. Two shaft lights cover every
  // stop (tier 2 from the lower one, tiers 3–5 from one or the other).
  // shaft: true — the core is ONE open vertical space, so its lights
  // serve the whole climb (see the below-feet rule below).
  lights.push(
    { id: 'core-light-1', x: 0, y: 30, z: 0, color: '#d9a441', zone: 'core', shaft: true },
    { id: 'core-light-2', x: 0, y: 75, z: 0, color: '#d9a441', zone: 'core', shaft: true },
  );

  // VAULT — one sub-level (y -4..0), archive shelves.
  rooms.push({ id: 'vault', name: 'Sub-level vault', y0: -4, y1: 0 });
  meshes.push(mesh('vault-floor', 'floor', box(0, -4.1, 0, W, 0.2, W), '#241f19', 'basement-floor', 'kit-basement-floor.jpg'));
  // (Vault ceiling IS the hall floor, already built above.)
  meshes.push(mesh('vault-wall-n', 'wall', box(0, -2, -(SH - 0.6), W, 4, 0.2), '#2e2822', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg'));
  meshes.push(mesh('vault-wall-s', 'wall', box(0, -2, SH - 0.6, W, 4, 0.2), '#2e2822', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg'));
  meshes.push(mesh('vault-wall-w', 'wall', box(-(SH - 0.6), -2, 0, 0.2, 4, W), '#2e2822', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg'));
  meshes.push(mesh('vault-wall-e', 'wall', box(SH - 0.6, -2, 0, 0.2, 4, W), '#2e2822', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg'));
  addCollision(box(0, -2, -(SH - 0.6), W, 4, 0.2));
  addCollision(box(0, -2, SH - 0.6, W, 4, 0.2));
  addCollision(box(-(SH - 0.6), -2, 0, 0.2, 4, W));
  addCollision(box(SH - 0.6, -2, 0, 0.2, 4, W));
  for (let i = 0; i < 6; i++) {
    const sx = -30 + i * 12;
    meshes.push(mesh(`vault-shelf-${i}`, 'prop', box(sx, -2, -20, 8, 3.5, 1), '#241f18', 'prop-shelf', null));
    addCollision(box(sx, -2, -20, 8, 3.5, 1));
  }
  lights.push({ id: 'vault-light', x: 0, y: -1.5, z: 0, color: '#ffb347', zone: 'vault' });
  groundSurfaces.push({ minX: -H, maxX: H, minZ: -H, maxZ: H, y: -4 });

  return {
    buildingId: 'tyrell-hq',
    shell,
    rooms,
    meshes,
    flights,
    lifts: [lift],
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('tyrell-hq'),
  };
}

// --- The Bradbury layout ----------------------------------------------------
// Shell: teal-city-b100, w 20.43, d 25.33, h 143, signFace 0 (-z face).
// Local frame: x ±9.72, z ±12.16. Court = the grand space: full footprint
// at ground, 15 m to the glass skylight. Balconies at y 4/8/12 ring the
// central void (x -6..6, z -8..8). Sebastian's rooms off balcony level 2
// (+z side). Two open-cage lifts in the ±x bands at (±7, -8), serving
// y -8..12 (doc-faithful — see the module header, note (c)). Main marble
// stair + bridge in the court; side flights in the ±x bands. Sub-level
// (y -4..0) + sub-leveled basement (y -8..-4): index 100 % 10 === 0.
// Tower above the skylight (y 15..143) is unbuilt mass in Phase 1 (note (d)).
// Floor slabs are tiled bands with holes where stairs/lifts pass through:
// the court floor has the down-stair hole + both lift-shaft holes; the
// sub-floor has the second down-flight hole + both shaft holes; the
// basement floor is solid (the shafts bottom out on it).
export function bradburyLayout() {
  const shell = measureInteriorShell('teal-city-b100');
  const HW = shell.iw / 2; // 9.715
  const HD = shell.id / 2; // 12.164
  const SHW = shell.w / 2; // 10.217
  const SHD = shell.d / 2; // 12.664
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };

  // COURT — the grand space (PLAN §3, §5). Floor = tiled bands with holes:
  // down-stair (x 7..9, z 4..10) + lift shafts (x 6..8 / -8..-6, z -9..-7).
  rooms.push({ id: 'court', name: 'The court', y0: 0, y1: 15, grand: true });
  const courtFloorRects = [
    boxOf(-HW, HW, -0.2, 0, -HD, -9),
    boxOf(-HW, -8, -0.2, 0, -9, -7), boxOf(-6, 6, -0.2, 0, -9, -7), boxOf(8, HW, -0.2, 0, -9, -7),
    boxOf(-HW, HW, -0.2, 0, -7, 4),
    boxOf(-HW, 7, -0.2, 0, 4, 10), boxOf(9, HW, -0.2, 0, 4, 10),
    boxOf(-HW, HW, -0.2, 0, 10, HD),
  ];
  courtFloorRects.forEach((b, i) => {
    addFloor(`court-floor-${i}`, b, '#8a6a4a', 'court-floor', 'bradbury-court-floor-tile.jpg');
  });
  // Glass skylight ceiling at y 15 (PLAN §18, corrected): ACTUAL
  // GLASS — a real see-through pane, never a texture, never painted
  // on. Iron frame bars stay as geometry. The pale light comes from
  // the court-skylight-light slot, not an emissive slab.
  meshes.push(mesh('court-skylight', 'glass', box(0, 15, 0, shell.iw, 0.15, shell.id), '#b8d4de', 'glass', null));
  for (const fx of [-6, -3, 0, 3, 6]) {
    meshes.push(mesh(`skylight-bar-${fx}`, 'prop', box(fx, 14.9, 0, 0.25, 0.3, shell.id), '#1a1a1a', 'ironwork', 'bradbury-ironwork.jpg'));
  }
  // Court wall liners, y 0..15.
  meshes.push(mesh('court-wall-north', 'wall', box(0, 7.5, -(SHD - 0.6), shell.iw, 15, 0.2), '#8a7a5a', 'court-wall', 'bradbury-court-wall-glazed-brick.jpg'));
  meshes.push(mesh('court-wall-south-w', 'wall', box(-(HW + 1.5) / 2, 7.5, SHD - 0.6, HW - 1.5, 15, 0.2), '#8a7a5a', 'court-wall', 'bradbury-court-wall-glazed-brick.jpg'));
  meshes.push(mesh('court-wall-south-e', 'wall', box((HW + 1.5) / 2, 7.5, SHD - 0.6, HW - 1.5, 15, 0.2), '#8a7a5a', 'court-wall', 'bradbury-court-wall-glazed-brick.jpg'));
  meshes.push(mesh('court-wall-west', 'wall', box(-(SHW - 0.6), 7.5, 0, 0.2, 15, shell.id), '#8a7a5a', 'court-wall', 'bradbury-court-wall-glazed-brick.jpg'));
  meshes.push(mesh('court-wall-east', 'wall', box(SHW - 0.6, 7.5, 0, 0.2, 15, shell.id), '#8a7a5a', 'court-wall', 'bradbury-court-wall-glazed-brick.jpg'));
  // The liners are the shell boundary — solid, so the walker cannot clip
  // through the building. The south liner (exit wall) is split around the
  // exit portal (3 m at localX 0); the walker leaves through that gap.
  addCollision(box(0, 7.5, -(SHD - 0.6), shell.iw, 15, 0.2));
  addCollision(box(-(HW + 1.5) / 2, 7.5, SHD - 0.6, HW - 1.5, 15, 0.2));
  addCollision(box((HW + 1.5) / 2, 7.5, SHD - 0.6, HW - 1.5, 15, 0.2));
  addCollision(box(-(SHW - 0.6), 7.5, 0, 0.2, 15, shell.id));
  addCollision(box(SHW - 0.6, 7.5, 0, 0.2, 15, shell.id));
  lights.push(
    { id: 'court-skylight-light', x: 0, y: 12, z: 0, color: '#cfe8ff', zone: 'court' },
    { id: 'court-sconce-light', x: 0, y: 6, z: 10, color: '#ffb347', zone: 'court' },
  );

  // BALCONIES — ring bands around the void (x -6..6, z -8..8) at y 4/8/12.
  // The ±x bands are split around the lift-shaft holes (x 6..8 / -8..-6,
  // z -9..-7); the +z/-z bands are whole. Rails along the void edges.
  for (const ly of [4, 8, 12]) {
    // At levels 8 and 12 the side flights ARRIVE — the band slab must
    // have a hole at each flight's plan (x 7.2..9.2 / -9.2..-7.2, z 0..8)
    // or the walker can climb the flight but never descend it: the slab
    // would always be the highest ground over the flight. Level 4 keeps
    // whole strips — the flights START there, their bottoms on the slab.
    const sideHole = ly > 4;
    const bands = [
      boxOf(6, HW, ly - 0.2, ly, -HD, -9),
      ...(sideHole ? [
        boxOf(6, HW, ly - 0.2, ly, -7, 0),
        boxOf(6, 7.2, ly - 0.2, ly, 0, 8),
        boxOf(9.2, HW, ly - 0.2, ly, 0, 8),
        boxOf(6, HW, ly - 0.2, ly, 8, HD),
      ] : [boxOf(6, HW, ly - 0.2, ly, -7, HD)]),
      boxOf(8, HW, ly - 0.2, ly, -9, -7),
      boxOf(-HW, -6, ly - 0.2, ly, -HD, -9),
      ...(sideHole ? [
        boxOf(-HW, -6, ly - 0.2, ly, -7, 0),
        boxOf(-HW, -9.2, ly - 0.2, ly, 0, 8),
        boxOf(-7.2, -6, ly - 0.2, ly, 0, 8),
        boxOf(-HW, -6, ly - 0.2, ly, 8, HD),
      ] : [boxOf(-HW, -6, ly - 0.2, ly, -7, HD)]),
      boxOf(-HW, -8, ly - 0.2, ly, -9, -7),
      boxOf(-6, 6, ly - 0.2, ly, 8, HD), // +z
      boxOf(-6, 6, ly - 0.2, ly, -HD, -8), // -z
    ];
    bands.forEach((b, i) => {
      addFloor(`balcony-${ly}-${i}`, b, '#6a5138', 'balcony', 'bradbury-balcony-iron.jpg');
    });
    const southRails = ly === 4
      ? [[`balcony-rail-${ly}-s-w`, box(-4, ly + 0.5, 8, 4, 1, 0.1)],
         [`balcony-rail-${ly}-s-e`, box(4, ly + 0.5, 8, 4, 1, 0.1)]]
      : [[`balcony-rail-${ly}-s`, box(0, ly + 0.5, 8, 12, 1, 0.1)]];
    for (const [id, b] of [
      [`balcony-rail-${ly}-e`, box(6, ly + 0.5, 0, 0.1, 1, 16)],
      [`balcony-rail-${ly}-w`, box(-6, ly + 0.5, 0, 0.1, 1, 16)],
      ...southRails,
      [`balcony-rail-${ly}-n`, box(0, ly + 0.5, -8, 12, 1, 0.1)],
    ]) {
      meshes.push(mesh(id, 'prop', b, '#1a1a1a', 'balcony', 'bradbury-balcony-iron.jpg'));
      addCollision(b);
    }
  }

  // ROOMS OFF THE BALCONIES (+z side, behind the walkway at z 8..9.5).
  // Level 1 (y 4..8): one resident room. Level 2 (y 8..12): Sebastian's
  // two rooms. Dividing wall at z=9.5 with a 3 m archway gap at x=0.
  const roomWall = (id, b, promptId, surface) => {
    meshes.push(mesh(id, 'wall', b, '#8a7a5a', surface, promptId));
    addCollision(b);
  };
  for (const [ly, name, promptWall, promptFloor] of [
    [4, 'resident-room', 'bradbury-oak.jpg', 'bradbury-court-floor-tile.jpg'],
    [8, 'sebastian-rooms', 'bradbury-sebastian-wall.jpg', 'bradbury-sebastian-floor.jpg'],
  ]) {
    rooms.push({ id: name, name: ly === 8 ? "Sebastian's rooms" : 'Resident room', y0: ly, y1: ly + 4 });
    meshes.push(mesh(`${name}-floor`, 'floor', box(0, ly - 0.1, 10.83, 12, 0.2, 2.66), '#8a6a4a', 'sebastian-floor', promptFloor));
    groundSurfaces.push({ minX: -6, maxX: 6, minZ: 9.5, maxZ: HD, y: ly });
    meshes.push(mesh(`${name}-ceiling`, 'ceiling', box(0, ly + 4, 10.83, 12, 0.2, 2.66), '#6a5138', 'sebastian-wall', promptWall));
    for (const [cx, sx] of [[-3.75, 4.5], [3.75, 4.5]]) {
      roomWall(`${name}-wall-${cx}`, box(cx, ly + 2, 9.5, sx, 4, 0.2), promptWall, 'sebastian-wall');
    }
    for (const [cx] of [[-6], [6]]) {
      roomWall(`${name}-side-${cx}`, box(cx, ly + 2, 10.83, 0.2, 4, 2.66), promptWall, 'sebastian-wall');
    }
  }
  // Sebastian's partition (x=0, y 8..12): one segment, z 10.8..12.064.
  // The entry vestibule (z 9.5..10.8) stays open — the old two-segment
  // partition put its blunt south end exactly in the entry archway's
  // centre (x=0, z=9.5), so a walker entering dead-centre walked straight
  // into it. The rooms connect around the partition's north end.
  roomWall('sebastian-partition', boxOf(-0.1, 0.1, 8, 12, 10.8, 12.064), 'bradbury-sebastian-wall.jpg', 'sebastian-wall');
  // Clutter props in Sebastian's rooms (toys, automata, sheeting).
  for (const [px, pz] of [[-3, 11], [3, 10.5], [-4.5, 10]]) {
    meshes.push(mesh(`sebastian-clutter-${px}-${pz}`, 'prop', box(px, 8.4, pz, 1.2, 0.8, 1), '#5a4a38', 'sebastian-floor', 'bradbury-sebastian-floor.jpg'));
    addCollision(box(px, 8.4, pz, 1.2, 0.8, 1));
  }
  lights.push(
    { id: 'sebastian-light', x: 0, y: 10, z: 10, color: '#ffb347', zone: 'sebastian-rooms' },
    { id: 'resident-light', x: 0, y: 6, z: 10, color: '#ffb347', zone: 'resident-room' },
  );

  // MAIN MARBLE STAIR — centre of the court, rising southward through
  // the void, + bridge on to the +z walkway. Flight: x -2..2, z -2 -> 6,
  // y 0 -> 4 (27 deg). Bridge: x -2..2, z 6..9.5, y 4 — the stair's top
  // meets the bridge's north end, no plan overlap (the old layout had
  // the bridge deck directly over the stair's upper half, so the walker
  // could never step off the bridge onto the stair).
  flights.push(straightFlight(-2, 2, -2, 6, 0, 4, 'z'));
  meshes.push(mesh('stair-bridge', 'floor', box(0, 3.9, 7.75, 4, 0.2, 3.5), '#8a7a5a', 'stair', 'bradbury-stair-marble.jpg'));
  groundSurfaces.push({ minX: -2, maxX: 2, minZ: 6, maxZ: 9.5, y: 4 });
  // Rails guard only the void crossing (z 6..8) — past z=8 the bridge deck
  // IS the walkway, and rails there would block walking along it.
  for (const [id, b] of [
    ['stair-bridge-rail-e', box(2, 4.5, 7, 0.1, 1, 2)],
    ['stair-bridge-rail-w', box(-2, 4.5, 7, 0.1, 1, 2)],
  ]) {
    meshes.push(mesh(id, 'prop', b, '#1a1a1a', 'balcony', 'bradbury-balcony-iron.jpg'));
    addCollision(b);
  }
  // SIDE FLIGHTS — ±x bands, z +8 -> 0, rising one level each.
  for (const [sx0, sx1] of [[7.2, 9.2], [-9.2, -7.2]]) {
    flights.push(straightFlight(sx0, sx1, 8, 0, 4, 8, 'z'));
    flights.push(straightFlight(sx0, sx1, 8, 0, 8, 12, 'z'));
  }

  // OPEN-CAGE LIFTS — two, at (±7, -8), shafts y -8..14.6, stops
  // [-8, -4, 0, 4, 8, 12]. Cage = 4 corner posts + north/east/west
  // lattice panels + roof frame (open lattice, doc-faithful). Boards
  // through the south face (z=-9) from the band strip south of the shaft;
  // a cage gate at each stop blocks the shaft when the car is elsewhere
  // (scene-managed door, same pattern as the Tyrell lift doors).
  const lifts = [];
  for (const cx of [-7, 7]) {
    const shaft = { minX: cx - 1, maxX: cx + 1, minZ: -9, maxZ: -7 };
    for (const [px, pz] of [[cx - 1, -9], [cx + 1, -9], [cx - 1, -7], [cx + 1, -7]]) {
      meshes.push(mesh(`lift-post-${cx}-${px}-${pz}`, 'prop', box(px, 3.3, pz, 0.15, 22.6, 0.15), '#1a1a1a', 'lift-cage', 'bradbury-lift-cage.jpg'));
      addCollision(box(px, 3.3, pz, 0.2, 22.6, 0.2));
    }
    // Cage panels: north (z=-7), east, west — full height; south open.
    for (const [id, b] of [
      [`lift-panel-n-${cx}`, box(cx, 3.3, -7, 2, 22.6, 0.1)],
      [`lift-panel-e-${cx}`, box(cx + 1, 3.3, -8, 0.1, 22.6, 2)],
      [`lift-panel-w-${cx}`, box(cx - 1, 3.3, -8, 0.1, 22.6, 2)],
    ]) {
      meshes.push(mesh(id, 'prop', b, '#1a1a1a', 'lift-cage', 'bradbury-lift-cage.jpg'));
      addCollision(b);
    }
    meshes.push(mesh(`lift-roof-${cx}`, 'prop', box(cx, 14.7, -8, 2.2, 0.2, 2.2), '#1a1a1a', 'lift-cage', 'bradbury-lift-cage.jpg'));
    lifts.push({
      id: `bradbury-lift-${cx}`,
      shaft,
      stops: [-8, -4, 0, 4, 8, 12],
      car: { w: 2, d: 2, h: 2.4 },
      glass: false, // open cage, not glass (doc-faithful — note (c))
      doorFace: 'south', // boards through the z=-9 face
    });
  }

  // SUB-LEVEL (y -4..0) + SUB-LEVELED BASEMENT (y -8..-4).
  // Sub-floor = tiled bands with holes: second down-flight
  // (x 7..9, z -2..4) + lift shafts (x 6..8 / -8..-6, z -9..-7).
  // The sub-floor slab IS the basement ceiling (one slab, two faces).
  // The court floor slab IS the sub-level ceiling (same sharing).
  rooms.push({ id: 'sub-level', name: 'Service level', y0: -4, y1: 0 });
  rooms.push({ id: 'basement', name: 'Sub-leveled basement', y0: -8, y1: -4 });
  const subFloorRects = [
    boxOf(-HW, HW, -4.2, -4, -HD, -9),
    boxOf(-HW, -8, -4.2, -4, -9, -7), boxOf(-6, 6, -4.2, -4, -9, -7), boxOf(8, HW, -4.2, -4, -9, -7),
    boxOf(-HW, HW, -4.2, -4, -7, -2),
    boxOf(-HW, 7, -4.2, -4, -2, 4), boxOf(9, HW, -4.2, -4, -2, 4),
    boxOf(-HW, HW, -4.2, -4, 4, HD),
  ];
  subFloorRects.forEach((b, i) => {
    addFloor(`sub-floor-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
  });
  meshes.push(mesh('basement-floor', 'floor', box(0, -8.1, 0, shell.iw, 0.2, shell.id), '#3a332a', 'basement-floor', 'kit-basement-floor.jpg'));
  groundSurfaces.push({ minX: -HW, maxX: HW, minZ: -HD, maxZ: HD, y: -8 });
  for (const [id, b] of [
    ['sub-wall-n', box(0, -2, -(SHD - 0.6), shell.iw, 4, 0.2)],
    ['sub-wall-s', box(0, -2, SHD - 0.6, shell.iw, 4, 0.2)],
    ['sub-wall-w', box(-(SHW - 0.6), -2, 0, 0.2, 4, shell.id)],
    ['sub-wall-e', box(SHW - 0.6, -2, 0, 0.2, 4, shell.id)],
    ['basement-wall-n', box(0, -6, -(SHD - 0.6), shell.iw, 4, 0.2)],
    ['basement-wall-s', box(0, -6, SHD - 0.6, shell.iw, 4, 0.2)],
    ['basement-wall-w', box(-(SHW - 0.6), -6, 0, 0.2, 4, shell.id)],
    ['basement-wall-e', box(SHW - 0.6, -6, 0, 0.2, 4, shell.id)],
  ]) {
    meshes.push(mesh(id, 'wall', b, '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg'));
    addCollision(b);
  }
  for (let i = 0; i < 4; i++) {
    meshes.push(mesh(`sub-crate-${i}`, 'prop', box(-6 + i * 4, -3.5, -9, 1.5, 1, 1.5), '#4a3d2c', 'prop-crate', null));
    addCollision(box(-6 + i * 4, -3.5, -9, 1.5, 1, 1.5));
    meshes.push(mesh(`basement-crate-${i}`, 'prop', box(-6 + i * 4, -7.5, 9, 1.5, 1, 1.5), '#4a3d2c', 'prop-crate', null));
    addCollision(box(-6 + i * 4, -7.5, 9, 1.5, 1, 1.5));
  }
  lights.push(
    { id: 'sub-level-light', x: 0, y: -2, z: 0, color: '#ffb347', zone: 'sub-level' },
    { id: 'basement-light', x: 0, y: -6, z: 0, color: '#ffb347', zone: 'basement' },
  );
  // Down-stairs: court floor -> sub-level -> basement, along the +x wall.
  flights.push(straightFlight(7, 9, 10, 4, 0, -4, 'z'));
  flights.push(straightFlight(7, 9, 4, -2, -4, -8, 'z'));
  // Stairwell rails: the holes in the court floor and the sub-floor are
  // guarded on three sides (iron rails, 1 m tall) so a walker crossing
  // the floor cannot fall in; the south side stays open as the entry.
  for (const [id, b] of [
    ['stairwell-rail-ground-n', box(8, 0.5, 4, 2, 1, 0.1)],
    ['stairwell-rail-ground-e', box(9, 0.5, 7, 0.1, 1, 6)],
    ['stairwell-rail-ground-w', box(7, 0.5, 7, 0.1, 1, 6)],
    ['stairwell-rail-sub-n', box(8, -3.5, -2, 2, 1, 0.1)],
    ['stairwell-rail-sub-e', box(9, -3.5, 1, 0.1, 1, 6)],
    ['stairwell-rail-sub-w', box(7, -3.5, 1, 0.1, 1, 6)],
  ]) {
    meshes.push(mesh(id, 'prop', b, '#1a1a1a', 'balcony', 'bradbury-balcony-iron.jpg'));
    addCollision(b);
  }

  return {
    buildingId: 'teal-city-b100',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('teal-city-b100'),
  };
}


// --- shared vertical core (Phase 2) -------------------------------------------
// A core is the only way between levels: stair switchbacks in the west
// half, a glass lift in the east half, landings at every stop, and core
// walls with one opening per stop on the face where the flights meet
// that floor (alternating north/south by stop parity — the flight that
// arrives at a stop ends at one shaft end, and the opening is on that
// end's wall). Wallace (10x10) and K's (6x6) share this builder so the
// opening logic cannot drift between them.
// o: { stops, core {x0,x1,z0,z1}, stairShaft {x0,x1,z0,z1},
//      liftShaft {minX,maxX,minZ,maxZ}, car {w,d,h}, liftId,
//      wallSurface, wallPromptId, wallTint,
//      landingSurface, landingPromptId, landingTint }
// ctx: { meshes, collisionBoxes, groundSurfaces, flights, lifts,
//        addCoreWall(id, box), addFloor(id, box, tint, surface, promptId) }
function buildCore(o, ctx) {
  const stops = o.stops;
  const y0 = stops[0];
  const y1 = stops[stops.length - 1];
  const midY = (y0 + y1) / 2;
  const c = o.core;
  const s = o.stairShaft;
  const l = o.liftShaft;
  // Stair flights: one per inter-stop segment, alternating direction.
  ctx.flights.push(...stairFlights(s, y0, y1, 1));
  // Landings at every stop: centre strip + the two strips beside the
  // lift shaft. The stair slot stays open.
  for (const stop of stops) {
    const bands = [
      boxOf(s.x1, l.minX, stop - 0.2, stop, c.z0, c.z1),
      boxOf(l.minX, c.x1, stop - 0.2, stop, c.z0, l.minZ),
      boxOf(l.minX, c.x1, stop - 0.2, stop, l.maxZ, c.z1),
    ];
    bands.forEach((b, i) => {
      ctx.addFloor(`core-landing-${stop}-${i}`, b, o.landingTint, o.landingSurface, o.landingPromptId);
    });
  }
  // A wall strip along y with rectangular openings: emit a mesh for
  // each gap between consecutive openings (openings clipped to [y0, y1]).
  const strip = (prefix, boxFn, openings) => {
    const clipped = openings
      .map((oo) => ({ y0: Math.max(oo.y0, y0), y1: Math.min(oo.y1, y1) }))
      .filter((oo) => oo.y1 > oo.y0 + FIT_EPS)
      .sort((a, b) => a.y0 - b.y0);
    let cur = y0;
    let n = 0;
    for (const oo of clipped) {
      if (oo.y0 > cur + FIT_EPS) ctx.addCoreWall(`${prefix}-${n++}`, boxFn(cur, oo.y0));
      cur = Math.max(cur, oo.y1);
    }
    if (y1 > cur + FIT_EPS) ctx.addCoreWall(`${prefix}-${n++}`, boxFn(cur, y1));
  };
  // Openings per stop: the flight arriving at stop j ends at the south
  // shaft end when j is odd, the north end when j is even (flight 0
  // departs the north end at the bottom stop). Lift doors open at
  // every stop on the east wall. Each opening starts 0.15 m BELOW its
  // floor: the flight ends 0.5 m short of the wall, and a walker
  // crossing that gap falls ~0.09 m below floor level — without the
  // extension the wall segment below the opening would catch their
  // feet and push them back into the shaft, so no upper level could
  // ever be exited on foot. The 0.15 m sits inside the 0.2 m floor
  // slab, so it is invisible from either side.
  const northOpenings = [];
  const southOpenings = [];
  const liftOpenings = [];
  stops.forEach((stop, j) => {
    liftOpenings.push({ y0: stop - 0.15, y1: stop + 3 });
    if (j % 2 === 0) northOpenings.push({ y0: stop - 0.15, y1: stop + 3 });
    else southOpenings.push({ y0: stop - 0.15, y1: stop + 3 });
  });
  // West wall: solid, full height.
  ctx.addCoreWall('core-wall-west', box(c.x0, midY, (c.z0 + c.z1) / 2, 0.3, y1 - y0, c.z1 - c.z0));
  // North wall (z = c.z0): east strip solid; west strip segmented.
  ctx.addCoreWall('core-wall-north-e', box((s.x1 + c.x1) / 2, midY, c.z0, c.x1 - s.x1, y1 - y0, 0.3));
  strip('core-wall-north-w', (a, b) => box((c.x0 + s.x1) / 2, (a + b) / 2, c.z0, s.x1 - c.x0, b - a, 0.3), northOpenings);
  // South wall (z = c.z1): east strip solid; west strip segmented.
  ctx.addCoreWall('core-wall-south-e', box((s.x1 + c.x1) / 2, midY, c.z1, c.x1 - s.x1, y1 - y0, 0.3));
  strip('core-wall-south-w', (a, b) => box((c.x0 + s.x1) / 2, (a + b) / 2, c.z1, s.x1 - c.x0, b - a, 0.3), southOpenings);
  // East wall (x = c.x1): north/south strips solid; middle segmented.
  ctx.addCoreWall('core-wall-east-n', box(c.x1, midY, (c.z0 + l.minZ) / 2, 0.3, y1 - y0, l.minZ - c.z0));
  ctx.addCoreWall('core-wall-east-s', box(c.x1, midY, (l.maxZ + c.z1) / 2, 0.3, y1 - y0, c.z1 - l.maxZ));
  strip('core-wall-east-m', (a, b) => box(c.x1, (a + b) / 2, (l.minZ + l.maxZ) / 2, 0.3, b - a, l.maxZ - l.minZ), liftOpenings);
  // Glass lift tube: west glass + north/south glass, full height. The
  // east side is the core east wall (door openings). Explicit collision
  // — glass is not auto-added by the dispatcher.
  for (const [id, b] of [
    ['lift-tube-west', box(l.minX, midY, (l.minZ + l.maxZ) / 2, 0.1, y1 - y0, l.maxZ - l.minZ)],
    ['lift-tube-north', box((l.minX + l.maxX) / 2, midY, l.minZ, l.maxX - l.minX, y1 - y0, 0.1)],
    ['lift-tube-south', box((l.minX + l.maxX) / 2, midY, l.maxZ, l.maxX - l.minX, y1 - y0, 0.1)],
  ]) {
    ctx.meshes.push(mesh(id, 'glass', b, '#9fc8d8', 'elevator', 'kit-elevator-car-glass.jpg'));
    ctx.collisionBoxes.push({ ...b });
  }
  ctx.lifts.push({
    id: o.liftId,
    shaft: { minX: l.minX, maxX: l.maxX, minZ: l.minZ, maxZ: l.maxZ },
    stops,
    car: o.car,
    glass: true,
    doorFace: 'east', // boards through the core east wall
  });
}

// --- Wallace HQ layout --------------------------------------------------------
// Shell: the Gold City centre slab, 58x140x58 m at (650, 420), rot 0,
// face 3 (+x). Interior 57x57, 29 up + 29 down (the sealed pocket,
// y -116..116). Chamber (grand space 1) at ground, y 0..15.6; archive
// (grand space 2) in the west strip, y 0..11.6; Luv's office under the
// pool, y -4..0; core 10x10 at the centre, 59 stops. Generic floors are
// open plates; the tower above y 116 is unbuilt mass, and the top floor
// is open to the dark above it (no ceiling — the pocket caps at 116).
// Entry on the +x face; exit on the -x wall, through the archive.
export function wallaceLayout() {
  const shell = measureInteriorShell('wallace-hq');
  const H = shell.iw / 2; // 28.5
  const SH = shell.w / 2; // 29
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, '#6a5138', 'chamber-wall', 'wallace-chamber-wall-wood.jpg');

  // CHAMBER — the grand space (PLAN §3, §5). Floor = nightingale boards
  // across the chamber footprint (x -18..28.5), 4 bands around the core.
  rooms.push({ id: 'chamber', name: 'The private chamber', y0: 0, y1: 15.6, grand: true });
  const chamberFloorBands = [
    boxOf(-18, 28.5, -0.2, 0, -H, -5), boxOf(-18, 28.5, -0.2, 0, 5, H),
    boxOf(-18, -5, -0.2, 0, -5, 5), boxOf(5, 28.5, -0.2, 0, -5, 5),
  ];
  chamberFloorBands.forEach((b, i) => {
    addFloor(`chamber-floor-${i}`, b, '#6a5138', 'nightingale-floor', 'wallace-nightingale-floor.jpg');
  });
  // Stone around the pool basin: a shallow tray (0.05 m proud) the
  // water sits in — the chamber floor runs under it (note (l)).
  addFloor('pool-tray', box(0, 0.025, 17, 40, 0.05, 18), '#8a7a5a', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
  // Pool water surface (not walkable — no ground surface; the rim
  // walls keep the walker out).
  meshes.push(mesh('pool-water', 'floor', box(0, 0.9, 17, 40, 0.1, 18), '#1a2a33', 'pool', 'wallace-pool-water.jpg'));
  // Basin rim walls, 1.0 m tall. The north rim is split where the
  // feature flight enters the pool (x -3..3).
  for (const [id, b] of [
    ['pool-rim-n-w', box(-11.5, 0.5, 7.925, 17, 1.0, 0.15)],
    ['pool-rim-n-e', box(11.5, 0.5, 7.925, 17, 1.0, 0.15)],
    ['pool-rim-s', box(0, 0.5, 26.075, 40.3, 1.0, 0.15)],
    ['pool-rim-w', box(-20.075, 0.5, 17, 0.15, 1.0, 18.3)],
    ['pool-rim-e', box(20.075, 0.5, 17, 0.15, 1.0, 18.3)],
  ]) {
    addProp(id, b, '#8a7a5a', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
  }
  // Chamber ceiling (y 15.6) = 4 bands around the core (the y-16 floor
  // slab sits directly above it).
  const chamberCeilBands = [
    boxOf(-18, 28.5, 15.6, 15.8, -H, -5), boxOf(-18, 28.5, 15.6, 15.8, 5, H),
    boxOf(-18, -5, 15.6, 15.8, -5, 5), boxOf(5, 28.5, 15.6, 15.8, -5, 5),
  ];
  chamberCeilBands.forEach((b, i) => {
    meshes.push(mesh(`chamber-ceiling-${i}`, 'ceiling', b, '#3a332a', 'chamber-ceiling', 'wallace-chamber-ceiling.jpg'));
  });
  // Desk platform (north) + the enormous black desk + the short ramp
  // up to it from the chamber floor (the ramp ends at the platform's
  // south edge — it never overlaps the platform box, or the platform's
  // collision would block the climb).
  addFloor('desk-platform', box(0, 0.45, -17, 16, 0.9, 14), '#8a7a5a', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
  addCollision(box(0, 0.45, -17, 16, 0.9, 14)); // the platform is solid from the floor
  addProp('chamber-desk', box(0, 1.45, -17, 6, 1.1, 2.5), '#14100c', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
  flights.push(straightFlight(-3, 3, -6, -10, 0, 0.9, 'z'));
  // Stairs through water: the feature flight from the chamber floor at
  // the pool's north edge, rising southward through the water surface
  // to a platform over the pool. Rails on the platform's pool sides
  // (south + east + west; the north edge is the arrival).
  flights.push(straightFlight(-3, 3, 8, 16, 0, 4, 'z'));
  addFloor('pool-platform', box(0, 3.9, 17, 12, 0.2, 6), '#8a7a5a', 'stair', 'kit-stair-marble.jpg');
  for (const [id, b] of [
    ['pool-platform-rail-s', box(0, 4.5, 20, 12, 1, 0.1)],
    ['pool-platform-rail-e', box(6, 4.5, 17, 0.1, 1, 6)],
    ['pool-platform-rail-w', box(-6, 4.5, 17, 0.1, 1, 6)],
  ]) {
    addProp(id, b, '#1a1a1a', 'stair', 'kit-stair-marble.jpg');
  }
  // Reception (east side, part of the chamber, no partition): the
  // receptionist's desk + the tall panel above it (the wall that
  // covers his whole face), flush with the east liner.
  addProp('reception-desk', box(26.5, 0.55, -4, 2, 1.1, 3), '#241f19', 'reception-wall', 'wallace-reception-wall.jpg');
  addWall('reception-panel', box(28.2, 2, -4, 0.2, 4, 3), '#6a5138', 'reception-wall', 'wallace-reception-wall.jpg');
  // Lamp sun: a ring of 36 lamp props in two concentric rings above
  // the pool (the doc's 286 is a film number; the ring is what the
  // walker sees). No collision — they hang at y 12, overhead.
  for (let ring = 0; ring < 2; ring++) {
    const r = ring === 0 ? 6 : 11;
    const n = ring === 0 ? 12 : 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const lx = Math.cos(a) * r;
      const lz = 17 + Math.sin(a) * r;
      meshes.push(mesh(`lamp-sun-${ring}-${i}`, 'prop', box(lx, 12, lz, 0.3, 0.3, 0.3), '#d9a441', 'prop-lamp', null));
    }
  }
  lights.push(
    { id: 'chamber-lamp-sun', x: 0, y: 12, z: 17, color: '#d9a441', zone: 'chamber', intensity: 200 },
    { id: 'chamber-gold-1', x: -20, y: 12, z: 0, color: '#d9a441', zone: 'chamber', intensity: 200 },
    { id: 'chamber-gold-2', x: 20, y: 12, z: 0, color: '#d9a441', zone: 'chamber', intensity: 200 },
    { id: 'reception-light', x: 24, y: 3, z: 0, color: '#ffb347', zone: 'chamber' },
  );

  // ARCHIVE — the second grand space, west strip (x -28.5..-18),
  // entered by a 6 m open archway (z -3..3) in the dividing wall.
  // The dividing wall runs to the chamber ceiling (y 15.6) so no void
  // shows over it; the archive ceiling is the y-12 slab underside.
  rooms.push({ id: 'archive', name: 'The archive', y0: 0, y1: 11.6, grand: true });
  addFloor('archive-floor', boxOf(-H, -18, -0.2, 0, -H, H), '#8a7a5a', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
  meshes.push(mesh('archive-ceiling', 'ceiling', boxOf(-H, -18, 11.6, 11.8, -H, H), '#3a332a', 'chamber-ceiling', 'wallace-chamber-ceiling.jpg'));
  addWall('archive-wall-n', box(-18, 7.8, -15.75, 0.2, 15.6, 25.5), '#6a5138', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  addWall('archive-wall-s', box(-18, 7.8, 15.75, 0.2, 15.6, 25.5), '#6a5138', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  // Row upon row of paper files: 4 rows of 17 cabinets each.
  for (const rx of [-27, -24.5, -22, -19.5]) {
    for (let i = 0; i < 17; i++) {
      const cz = -24 + (i + 0.5) * (48 / 17);
      addProp(`archive-cabinet-${rx}-${i}`, box(rx, 1.8, cz, 0.8, 3.6, 1.2), '#4a3d2c', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
    }
  }
  // The one cabinet that opens: its drawer, pulled 0.3 m out of the
  // cabinet at (-22, 0). Reserved clear in front of it (PLAN §16).
  addProp('archive-drawer-ajar', box(-21.75, 1.8, 0, 0.9, 0.5, 1.0), '#4a3d2c', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  lights.push({ id: 'archive-light', x: -23, y: 6, z: 0, color: '#ffb347', zone: 'archive' });

  // LUV'S OFFICE — under the pond (y -4..0), south half under the pool.
  // Partitions at z = 8 (archway gap x -3..3) and x = +/-20; the south
  // side stays open to the sub-level plate. The chamber floor above is
  // its ceiling (one slab, two faces).
  rooms.push({ id: 'luv-office', name: "Luv's office", y0: -4, y1: 0 });
  addWall('luv-wall-n-w', box(-11.5, -2, 8, 17, 4, 0.2), '#3a332a', 'luv-office-wall', 'wallace-luv-office-wall.jpg');
  addWall('luv-wall-n-e', box(11.5, -2, 8, 17, 4, 0.2), '#3a332a', 'luv-office-wall', 'wallace-luv-office-wall.jpg');
  addWall('luv-wall-w', box(-20, -2, 17, 0.2, 4, 18), '#3a332a', 'luv-office-wall', 'wallace-luv-office-wall.jpg');
  addWall('luv-wall-e', box(20, -2, 17, 0.2, 4, 18), '#3a332a', 'luv-office-wall', 'wallace-luv-office-wall.jpg');
  addProp('luv-desk', box(0, -3.45, 17, 6, 1.1, 2.5), '#14100c', 'luv-office-wall', 'wallace-luv-office-wall.jpg');
  addProp('luv-chair', box(4, -3.7, 17, 0.9, 0.6, 0.9), '#2a2f38', 'prop-chair', null);
  lights.push({ id: 'luv-water-light', x: 0, y: -1, z: 17, color: '#d9a441', zone: 'luv-office', intensity: 200 });


  // THE CRECHE (Phase 4 named, Dec 12, 2026) — a room inside Wallace
  // HQ, off the chamber's north-east side (designated
  // wallace-hq-creche, no shell of its own; the south-east side is
  // blocked by the pool rim, so the creche sits north). Cold and
  // clinical: white panels, the birthing table centre (reserved spot,
  // §16), the inspection lamp overhead, observation glass in the
  // partition, instruments along the wall. Look-only first; the
  // entry/exit portals stay Wallace's own.
  rooms.push({ id: 'creche', name: 'The Wallace creche', y0: 0, y1: 4 });
  addFloor('creche-floor', boxOf(21, 28.4, 0, 0.05, -28.4, -10), '#c8ccd0', 'floor', 'wallace-creche-floor.jpg');
  meshes.push(mesh('creche-ceiling', 'ceiling', boxOf(21, 28.4, 4, 4.2, -28.4, -10), '#c8ccd0', 'ceiling', 'wallace-creche-ceiling.jpg'));
  // West partition (x = 21) with a 3 m archway (z -19..-16) and the
  // observation-glass section (z -26..-21): graphic panel + real
  // see-through glass in front of it, bare of any wrap (§18).
  addWall('creche-wall-west-s', box(21, 2, -13, 0.2, 4, 6), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg');
  addWall('creche-wall-west-mid', box(21, 2, -20, 0.2, 4, 2), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg');
  addWall('creche-wall-west-n', box(21, 2, -27.2, 0.2, 4, 2.4), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg');
  addProp('creche-observation-panel', box(21, 2, -23.5, 0.12, 3.2, 5), '#c8ccd0', 'glass', 'wallace-creche-glass.jpg', false);
  const crecheGlass = box(20.82, 2, -23.5, 0.06, 3.2, 5);
  meshes.push(mesh('creche-observation-glass', 'glass', crecheGlass, '#9fc8d8', 'window-pane', null));
  addCollision(crecheGlass);
  // South partition (z = -10); east + north sides wear creche wall
  // panels inside the chamber liners.
  addWall('creche-wall-south', box(24.7, 2, -10, 7.4, 4, 0.2), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg');
  addProp('creche-panel-east', box(28.28, 2, -19.2, 0.12, 4, 18.4), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg', false);
  addProp('creche-panel-north', box(24.7, 2, -28.28, 7.4, 4, 0.12), '#c8ccd0', 'wall', 'wallace-creche-wall.jpg', false);
  // Birthing table centre (the reserved spot), inspection lamp above
  // it, instruments along the east wall.
  addProp('creche-birthing-table', box(24.7, 0.55, -19.2, 1.4, 1.0, 2.6), '#aab2b8', 'birthing-table', 'wallace-creche-birthing-table.jpg');
  addProp('creche-lamp', box(24.7, 3.4, -19.2, 1.2, 0.5, 1.2), '#e8f2ff', 'lamp', 'wallace-creche-lamp.jpg', false);
  addProp('creche-instruments-1', box(27.7, 0.6, -13, 0.8, 1.1, 2.2), '#aab2b8', 'instruments', 'wallace-creche-instruments.jpg');
  addProp('creche-instruments-2', box(27.7, 0.6, -25.4, 0.8, 1.1, 2.2), '#aab2b8', 'instruments', 'wallace-creche-instruments.jpg');
  lights.push({ id: 'creche-light', x: 24.7, y: 3.2, z: -19.2, color: '#e8f2ff', zone: 'creche', intensity: 140 });

  // OUTER LINERS, split by graphic zone (note (g)): lower (basement),
  // upper (chamber wood); the west liner's ground band wears the
  // archive graphic and is split around the exit gap (z -1.5..1.5,
  // y 0..4). The liners are the shell boundary — solid.
  const liner = (id, b, tint, surface, promptId) => addWall(id, b, tint, surface, promptId);
  liner('liner-north-low', box(0, -58, -(SH - 0.6), 57, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-north-up', box(0, 58, -(SH - 0.6), 57, 116, 0.2), '#6a5138', 'chamber-wall', 'wallace-chamber-wall-wood.jpg');
  liner('liner-south-low', box(0, -58, SH - 0.6, 57, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-south-up', box(0, 58, SH - 0.6, 57, 116, 0.2), '#6a5138', 'chamber-wall', 'wallace-chamber-wall-wood.jpg');
  liner('liner-east-low', box(SH - 0.6, -58, 0, 0.2, 116, 57), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-east-up', box(SH - 0.6, 58, 0, 0.2, 116, 57), '#6a5138', 'chamber-wall', 'wallace-chamber-wall-wood.jpg');
  liner('liner-west-low', box(-(SH - 0.6), -58, 0, 0.2, 116, 57), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-west-arch-n', box(-(SH - 0.6), 5.8, -15, 0.2, 11.6, 27), '#6a5138', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  liner('liner-west-arch-s', box(-(SH - 0.6), 5.8, 15, 0.2, 11.6, 27), '#6a5138', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  liner('liner-west-arch-t', box(-(SH - 0.6), 7.8, 0, 0.2, 7.6, 3), '#6a5138', 'archive-wall', 'wallace-archive-cabinet-wall.jpg');
  liner('liner-west-up', box(-(SH - 0.6), 63.8, 0, 0.2, 104.4, 57), '#6a5138', 'chamber-wall', 'wallace-chamber-wall-wood.jpg');

  // CORE — 10x10 at the centre, 59 stops (-116..116 step 4).
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -5, x1: 5, z0: -5, z1: 5 },
    stairShaft: { x0: -5, x1: -0.5, z0: -4.5, z1: 4.5 },
    liftShaft: { minX: 0.5, maxX: 5, minZ: -2, maxZ: 2 },
    car: { w: 2.4, d: 2.6, h: 2.6 },
    liftId: 'wallace-lift',
    wallSurface: 'chamber-wall',
    wallPromptId: 'wallace-chamber-wall-wood.jpg',
    wallTint: '#6a5138',
    landingSurface: 'chamber-floor',
    landingPromptId: 'wallace-chamber-floor-stone.jpg',
    landingTint: '#8a7a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });
  lights.push(
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
  );

  // GENERIC FLOORS — open plates around the core hole. Up (y 16..116)
  // wear the chamber floor stone; down (y -116..-4, sub-level 1
  // included) wear the kit basement floor. The slab above is each
  // floor's ceiling.
  const genericBands = (y) => [
    boxOf(-H, H, y - 0.2, y, -H, -5), boxOf(-H, H, y - 0.2, y, 5, H),
    boxOf(-H, -5, y - 0.2, y, -5, 5), boxOf(5, H, y - 0.2, y, -5, 5),
  ];
  for (let y = 16; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, '#8a7a5a', 'chamber-floor', 'wallace-chamber-floor-stone.jpg');
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }
  // Generic light slots: every 4th floor (note (i) — the design's
  // lists stop at 112; the 29-up count ends at 116). Lights sit at
  // floor + 2 m (mid-room); the listed number names the floor.
  for (const y of [20, 36, 52, 68, 84, 100, 116]) {
    lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }
  for (const y of [-20, -36, -52, -68, -84, -100, -116]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }

  return {
    buildingId: 'wallace-hq',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('wallace-hq'),
  };
}


// --- K's apartment layout -------------------------------------------------------
// Shell: gold-city-b99, 24.19x16.28 m at (722.37, 423.47), h 38,
// signFace 1 (+z), rot -0.0408. Interior 23.19x15.28, 29 up + 29 down
// (the sealed pocket, y -116..116) — 232 m of flat inside a 38 m
// block. The flat itself (y 0..3.6) is the intimate pole: no grand
// space, prefab kitchen + bathroom + combined living/sleeping area.
// Core 6x6 at the centre, 59 stops. Generic floors are open plates
// (other flats, empty). Entry on the +z face; exit on the -z wall of
// the bathroom, off-centre at localX -7. The roof portal enters the
// same interior at ground level, like Tyrell's.
export function kLayout() {
  const shell = measureInteriorShell('gold-city-b99');
  const HW = shell.iw / 2; // 11.596
  const HD = shell.id / 2; // 7.638
  const SHW = shell.w / 2; // 12.095
  const SHD = shell.d / 2; // 8.138
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');

  // THE FLAT (y 0..3.6) — the intimate pole, no grand space.
  rooms.push({ id: 'flat', name: "K's flat (Moebius No. 21)", y0: 0, y1: 3.6 });
  // Floor: the north band splits into bathroom tile (west), prefab
  // (middle) and prefab (kitchen, east); the south band is the
  // living/sleeping area; west/east bands flank the core.
  addFloor('flat-floor-bath', boxOf(-HW, -3, -0.2, 0, -HD, -3), '#7a7a7a', 'bathroom-tile', 'k-bathroom-tile.jpg');
  addFloor('flat-floor-north-mid', boxOf(-3, 3, -0.2, 0, -HD, -3), '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
  addFloor('flat-floor-kitchen', boxOf(3, HW, -0.2, 0, -HD, -3), '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
  addFloor('flat-floor-living', boxOf(-HW, HW, -0.2, 0, 3, HD), '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
  addFloor('flat-floor-west', boxOf(-HW, -3, -0.2, 0, -3, 3), '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
  addFloor('flat-floor-east', boxOf(3, HW, -0.2, 0, -3, 3), '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
  // Ceiling bands (y 3.6..3.8, below the level-1 floor slab): the
  // living-area ceiling wears the Joi projector graphic; the rest
  // wears the flat ceiling.
  meshes.push(mesh('flat-ceiling-living', 'ceiling', boxOf(-HW, HW, 3.6, 3.8, 3, HD), '#7a7a7a', 'ceiling-joi-projector', 'k-ceiling-joi-projector.jpg'));
  meshes.push(mesh('flat-ceiling-bath', 'ceiling', boxOf(-HW, -3, 3.6, 3.8, -HD, -3), '#7a7a7a', 'flat-ceiling', 'k-flat-ceiling.jpg'));
  meshes.push(mesh('flat-ceiling-north-mid', 'ceiling', boxOf(-3, 3, 3.6, 3.8, -HD, -3), '#7a7a7a', 'flat-ceiling', 'k-flat-ceiling.jpg'));
  meshes.push(mesh('flat-ceiling-kitchen', 'ceiling', boxOf(3, HW, 3.6, 3.8, -HD, -3), '#7a7a7a', 'flat-ceiling', 'k-flat-ceiling.jpg'));
  meshes.push(mesh('flat-ceiling-west', 'ceiling', boxOf(-HW, -3, 3.6, 3.8, -3, 3), '#7a7a7a', 'flat-ceiling', 'k-flat-ceiling.jpg'));
  meshes.push(mesh('flat-ceiling-east', 'ceiling', boxOf(3, HW, 3.6, 3.8, -3, 3), '#7a7a7a', 'flat-ceiling', 'k-flat-ceiling.jpg'));
  // Dividing wall at z = -3 (full-height archways, Phase 1 pattern):
  // bathroom archway x -9..-6, kitchen archway x 6..9.
  addWall('flat-wall-bath-w', box(-10.2975, 1.8, -3, 2.595, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  addWall('flat-wall-bath-e', box(-4.5, 1.8, -3, 3, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  addWall('flat-wall-kitchen-w', box(4.5, 1.8, -3, 3, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  addWall('flat-wall-kitchen-e', box(10.2975, 1.8, -3, 2.595, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  // Living/sleeping area: the fold-out bed against the south wall
  // (flush with the liner — note (k)) + the folded table on the east
  // wall + loose tiles where the bathroom tiles fell.
  addProp('flat-bed', box(-4, 0.25, 6.69, 2, 0.5, 1.5), '#3a3a3a', 'prop-bed', null);
  addProp('flat-bed-pillow', box(-4, 0.55, 7.19, 1.6, 0.15, 0.4), '#5a5a5a', 'prop-bed', null, false);
  addProp('flat-table', box(11.3, 1.0, 4, 0.15, 2.0, 1.5), '#5a5a5a', 'prop-table', null);
  for (const [id, b] of [
    ['flat-tile-loose-1', box(-6, 0.03, 0.5, 0.4, 0.06, 0.4)],
    ['flat-tile-loose-2', box(-5.2, 0.03, -0.3, 0.35, 0.06, 0.35)],
    ['flat-tile-loose-3', box(1, 0.03, 1, 0.4, 0.06, 0.4)],
  ]) {
    addProp(id, b, '#7a7a7a', 'flat-tile-falling', 'k-flat-tile-falling.jpg', false);
  }
  // Joi projector: the housing in the living-area ceiling (note (j) —
  // the design's z 2 hangs over the core shaft; z 5 hangs over the
  // living-area floor). The magenta light slot glows under it.
  addProp('joi-projector', box(0, 3.5, 5, 0.6, 0.2, 0.6), '#1a1a1a', 'prop-projector', null, false);
  // Kitchen: the counter along the north wall (note (k) — 0.2 m off
  // the liner), chipped mugs, and the worn copy of Pale Fire.
  addProp('kitchen-counter', box(8, 0.55, -7.0, 5, 1.1, 0.8), '#5a5a5a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  addProp('kitchen-mug-1', box(6.5, 1.15, -7.0, 0.15, 0.1, 0.15), '#8a7a5a', 'prop-mug', null, false);
  addProp('kitchen-mug-2', box(9.5, 1.15, -7.0, 0.15, 0.1, 0.15), '#8a7a5a', 'prop-mug', null, false);
  addProp('pale-fire', box(8, 1.13, -7.0, 0.3, 0.06, 0.22), '#7a2a2a', 'prop-book', null, false);
  // Bathroom: tub + sink + a patch of tiles missing (bare plaster on
  // the west liner).
  addProp('bathroom-tub', box(-9.75, 0.35, -6.25, 2.5, 0.7, 1.5), '#7a7a7a', 'bathroom-tile', 'k-bathroom-tile.jpg');
  addProp('bathroom-sink', box(-4, 0.5, -7.0, 0.8, 1.0, 0.6), '#7a7a7a', 'bathroom-tile', 'k-bathroom-tile.jpg');
  addProp('bathroom-bare-patch', box(-11.35, 1.8, -5, 0.1, 1.5, 2), '#b8a894', 'flat-wall', null, false);
  lights.push(
    { id: 'flat-living-lamp', x: 0, y: 2.5, z: 5, color: '#ffb347', zone: 'flat' },
    { id: 'flat-kitchen-light', x: 7, y: 2.5, z: -5, color: '#ffb347', zone: 'flat' },
    { id: 'flat-bathroom-light', x: -7, y: 2.5, z: -5, color: '#ffb347', zone: 'flat' },
    { id: 'flat-joi-light', x: 0, y: 3, z: 5, color: '#C2389B', zone: 'flat' },
  );

  // OUTER LINERS, split by graphic zone (note (g)): lower (basement),
  // ground (the flat — prefab, with the bathroom's falling tile, the
  // kitchen's Ennis wall and the bed-area wall), upper (prefab). The
  // north liner's bathroom segment is split around the exit gap
  // (x -8.5..-5.5, y 0..3.6).
  const liner = (id, b, tint, surface, promptId) => addWall(id, b, tint, surface, promptId);
  liner('liner-north-low', box(0, -58, -(SHD - 0.6), shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-north-bath-w', box(-10.0475, 1.8, -(SHD - 0.6), 3.095, 3.6, 0.2), '#8a8a8a', 'flat-tile-falling', 'k-flat-tile-falling.jpg');
  liner('liner-north-bath-e', box(-4.25, 1.8, -(SHD - 0.6), 2.5, 3.6, 0.2), '#8a8a8a', 'flat-tile-falling', 'k-flat-tile-falling.jpg');
  liner('liner-north-mid', box(0, 1.8, -(SHD - 0.6), 6, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-north-kitchen', box(7.2975, 1.8, -(SHD - 0.6), 8.595, 3.6, 0.2), '#8a8a8a', 'kitchen-wall-ennis', 'k-kitchen-wall-ennis.jpg');
  liner('liner-north-up', box(0, 59.8, -(SHD - 0.6), shell.iw, 112.4, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-south-low', box(0, -58, SHD - 0.6, shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-south-bed', box(-4, 1.8, SHD - 0.6, 2, 3.6, 0.2), '#8a8a8a', 'bed-area', 'k-bed-area.jpg');
  liner('liner-south-w', box(-8.2975, 1.8, SHD - 0.6, 6.595, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-south-e', box(4.2975, 1.8, SHD - 0.6, 14.595, 3.6, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-south-up', box(0, 59.8, SHD - 0.6, shell.iw, 112.4, 0.2), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-west-low', box(-(SHW - 0.6), -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-west-bath', box(-(SHW - 0.6), 1.8, (-HD - 3) / 2, 0.2, 3.6, HD - 3), '#8a8a8a', 'flat-tile-falling', 'k-flat-tile-falling.jpg');
  liner('liner-west-living', box(-(SHW - 0.6), 1.8, (HD - 3) / 2, 0.2, 3.6, HD + 3), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-west-up', box(-(SHW - 0.6), 59.8, 0, 0.2, 112.4, shell.id), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-east-low', box(SHW - 0.6, -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-east-ground', box(SHW - 0.6, 1.8, 0, 0.2, 3.6, shell.id), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');
  liner('liner-east-up', box(SHW - 0.6, 59.8, 0, 0.2, 112.4, shell.id), '#8a8a8a', 'flat-wall', 'k-flat-wall-prefab.jpg');

  // CORE — 6x6 at the centre, 59 stops (-116..116 step 4). The flat is
  // small, so the core is small too.
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -3, x1: 3, z0: -3, z1: 3 },
    stairShaft: { x0: -3, x1: -0.5, z0: -2.5, z1: 2.5 },
    liftShaft: { minX: 0.5, maxX: 3, minZ: -1.5, maxZ: 1.5 },
    car: { w: 2, d: 2, h: 2.4 },
    liftId: 'k-lift',
    wallSurface: 'flat-wall',
    wallPromptId: 'k-flat-wall-prefab.jpg',
    wallTint: '#8a8a8a',
    landingSurface: 'stair-iron',
    landingPromptId: 'kit-stair-iron-worn.jpg',
    landingTint: '#5a5a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });
  lights.push(
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
  );

  // GENERIC FLOORS — open plates around the core hole (the block's
  // other flats, empty). Up (y 4..116) wear the flat prefab floor;
  // down (y -116..-4) wear the kit basement floor.
  const genericBands = (y) => [
    boxOf(-HW, HW, y - 0.2, y, -HD, -3), boxOf(-HW, HW, y - 0.2, y, 3, HD),
    boxOf(-HW, -3, y - 0.2, y, -3, 3), boxOf(3, HW, y - 0.2, y, -3, 3),
  ];
  for (let y = 4; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, '#8a8a8a', 'flat-floor', 'k-flat-floor-prefab.jpg');
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }
  // Generic light slots: every 4th floor (note (i)). Up from the 2nd
  // floor (8, 24, ...), down from the 4th (-16, -32, ...).
  for (const y of [8, 24, 40, 56, 72, 88, 104]) {
    lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }
  for (const y of [-16, -32, -48, -64, -80, -96, -112]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }

  return {
    buildingId: 'gold-city-b99',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('gold-city-b99'),
  };
}

// --- LAPD HQ 2099 layout -------------------------------------------------------
// Shell: gold-city-b49, 22.46x23.09 m at (579.40, 386.43), h 143,
// signFace 0 (-z), rot -0.0566. Interior 21.46x22.09, 29 up + 29 down
// (the sealed pocket, y -116..116) — 232 m of bullpen inside a 143 m
// block. The bullpen itself (y 0..12) is the grand space: the 9 m wall
// of filing cabinets on the south wall, motorised platforms riding it,
// desks and gadgetry, yellow grate-light, fans. Intake/medical west
// strip + empathy test room east strip, both y 0..4. Core 8x8 at the
// centre, 59 stops. Generic floors are open plates. Entry on the -z
// face; exit through the gap in the cabinet wall, south wall, centred.
export function lapdLayout() {
  const shell = measureInteriorShell('gold-city-b49');
  const H = shell.iw / 2; // 10.73
  const D = shell.id / 2; // 11.04
  const SH = shell.w / 2; // 11.23
  const SD = shell.d / 2; // 11.54
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');

  // THE BULLPEN — the grand space (PLAN §3, §5). Floor = bullpen floor
  // around the core; the south band (in front of the cabinet wall)
  // wears the cabinet floor.
  rooms.push({ id: 'bullpen', name: 'The bullpen', y0: 0, y1: 12, grand: true });
  addFloor('bullpen-floor-north', boxOf(-6, 6, -0.2, 0, -D, -4), '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
  addFloor('bullpen-floor-south', boxOf(-6, 6, -0.2, 0, 4, D), '#8a7a5a', 'cabinet-floor', 'lapd2099-cabinet-floor.jpg');
  addFloor('bullpen-floor-west', boxOf(-6, -4, -0.2, 0, -4, 4), '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
  addFloor('bullpen-floor-east', boxOf(4, 6, -0.2, 0, -4, 4), '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
  // Ceiling (y 12) = 4 bands around the core, grate.
  const bullpenCeilBands = [
    boxOf(-6, 6, 12, 12.2, -D, -4), boxOf(-6, 6, 12, 12.2, 4, D),
    boxOf(-6, -4, 12, 12.2, -4, 4), boxOf(4, 6, 12, 12.2, -4, 4),
  ];
  bullpenCeilBands.forEach((b, i) => {
    meshes.push(mesh(`bullpen-ceiling-${i}`, 'ceiling', b, '#3a332a', 'ceiling-grate', 'lapd2099-ceiling-grate.jpg'));
  });
  // Desks: 6, flanking the centre walk path — 2 in the north band,
  // 4 in the south band — each with a desk gadget on top.
  for (const [dx, dz] of [[-5, -7.5], [5, -7.5], [-5, 7], [-3.2, 7], [3.2, 7], [5, 7]]) {
    addProp(`bullpen-desk-${dx}-${dz}`, box(dx, 0.55, dz, 1.8, 1.1, 1.2), '#241f19', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
    addProp(`bullpen-gadget-${dx}-${dz}`, box(dx, 1.25, dz, 0.5, 0.3, 0.5), '#3a3a3a', 'desk-gadget', 'lapd2099-desk-gadget.jpg', false);
  }
  // Comms wall: the telephone-exchange panel on the north liner's east
  // segment, 0.2 m proud of the liner's inner face (the Wallace
  // reception-panel pattern).
  addWall('comms-panel', box(7, 2, -(SD - 0.8), 6, 4, 0.2), '#6a5138', 'comms-wall', 'lapd2099-comms-wall.jpg');
  // Fans: 4 discs hanging at y 11.5 under the grate ceiling.
  for (const [fx, fz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    addProp(`bullpen-fan-${fx}-${fz}`, box(fx, 11.5, fz, 2, 0.1, 2), '#1a1a1a', 'prop-fan', null, false);
  }
  lights.push(
    { id: 'bullpen-grate-1', x: -6, y: 11, z: 0, color: '#ffd24a', zone: 'bullpen', intensity: 200 },
    { id: 'bullpen-grate-2', x: 6, y: 11, z: 0, color: '#ffd24a', zone: 'bullpen', intensity: 200 },
    { id: 'bullpen-gold', x: 0, y: 6, z: 0, color: '#ffb347', zone: 'bullpen' },
  );

  // THE CABINET WALL — 3 rows x 3 m of cabinets across the south wall,
  // 17 columns minus the 3 at the exit gap: 42 cabinets, one family.
  // (Q11 open — look-only, no drawer opens.)
  for (let c = 0; c < 17; c++) {
    const cx = -9.6 + c * 1.2;
    if (Math.abs(cx) < 1.5) continue; // the exit gap
    for (let r = 0; r < 3; r++) {
      addProp(`cabinet-${c}-${r}`, box(cx, 1.5 + r * 3, 10.44, 1.2, 3, 0.8), '#4a3d2c', 'cabinet-wall', 'lapd2099-cabinet-wall.jpg');
    }
  }
  // Motorised platforms: two, riding the cabinet wall on rails at
  // x -5 and +5, parked at y 2 and y 6. Built STATIC, look-only —
  // the riding motion is a later round (PLAN §16).
  for (const [px, py] of [[-5, 2], [5, 6]]) {
    addProp(`platform-${px}`, box(px, py, 9.5, 2.5, 0.3, 0.8), '#5a5a5a', 'platform', 'lapd2099-platform.jpg');
    addProp(`platform-rail-w-${px}`, box(px - 1.2, 4.57, 9.9, 0.1, 9.14, 0.1), '#1a1a1a', 'platform', 'lapd2099-platform.jpg', false);
    addProp(`platform-rail-e-${px}`, box(px + 1.2, 4.57, 9.9, 0.1, 9.14, 0.1), '#1a1a1a', 'platform', 'lapd2099-platform.jpg', false);
  }

  // INTAKE / MEDICAL AREA — west strip (x -H..-6, y 0..4). Partition
  // at x = -6 with a 3 m archway (z -1.5..1.5), running to the bullpen
  // ceiling (y 12) so no void shows over it (the Wallace archive
  // pattern).
  rooms.push({ id: 'intake', name: 'Intake / medical area', y0: 0, y1: 4 });
  addFloor('intake-floor', boxOf(-H, -6, -0.2, 0, -D, D), '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
  meshes.push(mesh('intake-ceiling', 'ceiling', boxOf(-H, -6, 4, 4.2, -D, D), '#3a332a', 'ceiling-grate', 'lapd2099-ceiling-grate.jpg'));
  addWall('intake-partition-n', box(-6, 6, -6.27, 0.2, 12, 9.54), '#6a5138', 'intake-wall', 'lapd2099-intake-wall.jpg');
  addWall('intake-partition-s', box(-6, 6, 6.27, 0.2, 12, 9.54), '#6a5138', 'intake-wall', 'lapd2099-intake-wall.jpg');
  // A medical bed + the wax-substance medical bay.
  addProp('intake-bed', box(-8.5, 0.3, -6, 2, 0.6, 1), '#7a7a7a', 'intake-wall', 'lapd2099-intake-wall.jpg');
  addProp('intake-wax-bay', box(-8.5, 0.4, 6, 2, 0.8, 1.5), '#b8a894', 'intake-wall', 'lapd2099-intake-wall.jpg');
  lights.push({ id: 'intake-light', x: -8.5, y: 2.5, z: 0, color: '#ffb347', zone: 'intake' });

  // EMPATHY / VOIGT-KAMPFF TEST ROOM — east strip (x 6..H, y 0..4).
  // Partition at x = 6 with a 3 m archway, running to y 12.
  rooms.push({ id: 'testroom', name: 'Empathy test room', y0: 0, y1: 4 });
  addFloor('testroom-floor', boxOf(6, H, -0.2, 0, -D, D), '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
  meshes.push(mesh('testroom-ceiling', 'ceiling', boxOf(6, H, 4, 4.2, -D, D), '#3a332a', 'ceiling-grate', 'lapd2099-ceiling-grate.jpg'));
  addWall('testroom-partition-n', box(6, 6, -6.27, 0.2, 12, 9.54), '#6a5138', 'testroom-wall', 'lapd2099-testroom-wall.jpg');
  addWall('testroom-partition-s', box(6, 6, 6.27, 0.2, 12, 9.54), '#6a5138', 'testroom-wall', 'lapd2099-testroom-wall.jpg');
  // The test machine + two chairs — the test itself is a later round.
  addProp('test-machine', box(8.5, 0.7, -6, 2, 1.4, 1), '#241f18', 'testroom-wall', 'lapd2099-testroom-wall.jpg');
  addProp('test-chair-1', box(7.5, 0.45, -4.5, 0.9, 0.9, 0.9), '#241f18', 'prop-chair', null);
  addProp('test-chair-2', box(9.5, 0.45, -4.5, 0.9, 0.9, 0.9), '#241f18', 'prop-chair', null);
  lights.push({ id: 'testroom-light', x: 8.5, y: 2.5, z: 0, color: '#ffb347', zone: 'testroom' });

  // OUTER LINERS, split by graphic zone (note (g)): lower (basement),
  // ground (the rooms), upper (corridor). The south liner's ground band
  // wears the cabinet wall and is split around the exit gap
  // (x -1.5..1.5, y 0..4).
  const liner = (id, b, tint, surface, promptId) => addWall(id, b, tint, surface, promptId);
  liner('liner-north-low', box(0, -58, -(SD - 0.6), shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-north-ground', box(0, 6, -(SD - 0.6), shell.iw, 12, 0.2), '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');
  liner('liner-north-up', box(0, 64, -(SD - 0.6), shell.iw, 104, 0.2), '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');
  liner('liner-south-low', box(0, -58, SD - 0.6, shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-south-cab-w', box(-6.11, 6, SD - 0.6, 9.23, 12, 0.2), '#4a3d2c', 'cabinet-wall', 'lapd2099-cabinet-wall.jpg');
  liner('liner-south-cab-e', box(6.11, 6, SD - 0.6, 9.23, 12, 0.2), '#4a3d2c', 'cabinet-wall', 'lapd2099-cabinet-wall.jpg');
  liner('liner-south-cab-t', box(0, 8, SD - 0.6, 3, 8, 0.2), '#4a3d2c', 'cabinet-wall', 'lapd2099-cabinet-wall.jpg');
  liner('liner-south-up', box(0, 64, SD - 0.6, shell.iw, 104, 0.2), '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');
  liner('liner-east-low', box(SH - 0.6, -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-east-ground', box(SH - 0.6, 6, 0, 0.2, 12, shell.id), '#6a5138', 'testroom-wall', 'lapd2099-testroom-wall.jpg');
  liner('liner-east-up', box(SH - 0.6, 64, 0, 0.2, 104, shell.id), '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');
  liner('liner-west-low', box(-(SH - 0.6), -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-west-ground', box(-(SH - 0.6), 6, 0, 0.2, 12, shell.id), '#6a5138', 'intake-wall', 'lapd2099-intake-wall.jpg');
  liner('liner-west-up', box(-(SH - 0.6), 64, 0, 0.2, 104, shell.id), '#6a5138', 'corridor-wall', 'lapd2099-corridor-wall.jpg');

  // CORE — 8x8 at the centre, 59 stops (-116..116 step 4).
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -4, x1: 4, z0: -4, z1: 4 },
    stairShaft: { x0: -4, x1: -0.5, z0: -3.5, z1: 3.5 },
    liftShaft: { minX: 0.5, maxX: 4, minZ: -1.5, maxZ: 1.5 },
    car: { w: 2.4, d: 2.6, h: 2.6 },
    liftId: 'lapd-lift',
    wallSurface: 'corridor-wall',
    wallPromptId: 'lapd2099-corridor-wall.jpg',
    wallTint: '#6a5138',
    landingSurface: 'bullpen-floor',
    landingPromptId: 'lapd2099-bullpen-floor.jpg',
    landingTint: '#8a7a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });
  lights.push(
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
  );

  // GENERIC FLOORS — open plates around the core hole. Up (y 16..116)
  // wear the bullpen floor; down (y -116..-4) wear the kit basement
  // floor. The first up floor is 16, not 12: the bullpen ceiling sits
  // at y 12, and a plate at 12 would sit inside it (the Wallace
  // chamber-ceiling pattern — chamber 15.6, first plate 16).
  const genericBands = (y) => [
    boxOf(-H, H, y - 0.2, y, -D, -4), boxOf(-H, H, y - 0.2, y, 4, D),
    boxOf(-H, -4, y - 0.2, y, -4, 4), boxOf(4, H, y - 0.2, y, -4, 4),
  ];
  for (let y = 16; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, '#8a7a5a', 'bullpen-floor', 'lapd2099-bullpen-floor.jpg');
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }
  // Generic light slots: every 4th floor (note (i) — lights sit at
  // floor + 2 m; the listed number names the floor).
  for (const y of [20, 36, 52, 68, 84, 100, 116]) {
    lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }
  for (const y of [-20, -36, -52, -68, -84, -100, -116]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }

  return {
    buildingId: 'gold-city-b49',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('gold-city-b49'),
  };
}


// --- Las Vegas casino hotel layout -------------------------------------------
// Shell: orange-city-b63, 26.88x21.50 m at (-31.60, -642.15), h 51,
// signFace 3 (+x), rot -0.0508. Interior 25.88x20.50, 29 up + 29 down
// (the sealed pocket, y -116..116) — 232 m of casino inside a 51 m
// ruin. The lobby + showroom (y 0..8) is the grand space: classical +
// Art Deco under suffocating amber-orange light, the dark hologram
// stage at the west end. Deckard's lived-in rooms in the north-west
// corner + the dark tripwired corridors along the south strip, both
// y 0..4. Core 8x8 at the centre, 59 stops. Generic floors are open
// plates. Entry on the +x face; exit off-centre in the south corridor.
export function vegasLayout() {
  const shell = measureInteriorShell('orange-city-b63');
  const H = shell.iw / 2; // 12.94
  const D = shell.id / 2; // 10.25
  const SH = shell.w / 2; // 13.44
  const SD = shell.d / 2; // 10.75
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');

  // THE LOBBY + SHOWROOM — the grand space (PLAN §3, §5). One volume,
  // y 0..8; the lobby is the east half, the showroom the west half.
  rooms.push({ id: 'lobby', name: 'The lobby', y0: 0, y1: 8, grand: true });
  rooms.push({ id: 'showroom', name: 'The showroom', y0: 0, y1: 8, grand: true });
  // Floors: lobby floor everywhere except Deckard's rooms (deckard
  // floor); the corridor wears the lobby floor, dusted over.
  addFloor('showroom-floor-nw', boxOf(-H, -6, -0.2, 0, -5, -4), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('showroom-floor-north', boxOf(-6, 0, -0.2, 0, -D, -4), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('lobby-floor-north', boxOf(0, H, -0.2, 0, -D, -4), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('showroom-floor-south', boxOf(-H, 0, -0.2, 0, 4, 5), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('lobby-floor-south', boxOf(0, H, -0.2, 0, 4, 5), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('showroom-floor-west', boxOf(-H, -4, -0.2, 0, -4, 4), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('lobby-floor-east', boxOf(4, H, -0.2, 0, -4, 4), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('corridor-floor', boxOf(-H, H, -0.2, 0, 5, D), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addFloor('deckard-floor', boxOf(-H, -6, -0.2, 0, -D, -5), '#7a6a4a', 'deckard-room-floor', 'vegas-deckard-room-floor.jpg');
  // Ceilings (y 8): east half casino ceiling, west half showroom ceiling.
  const ceil = (id, b, surface, promptId) => {
    meshes.push(mesh(id, 'ceiling', b, '#3a332a', surface, promptId));
  };
  ceil('ceiling-north-w', boxOf(-H, 0, 8, 8.2, -D, -4), 'showroom-ceiling', 'vegas-showroom-ceiling.jpg');
  ceil('ceiling-north-e', boxOf(0, H, 8, 8.2, -D, -4), 'casino-ceiling', 'vegas-casino-ceiling.jpg');
  ceil('ceiling-south-w', boxOf(-H, 0, 8, 8.2, 4, D), 'showroom-ceiling', 'vegas-showroom-ceiling.jpg');
  ceil('ceiling-south-e', boxOf(0, H, 8, 8.2, 4, D), 'casino-ceiling', 'vegas-casino-ceiling.jpg');
  ceil('ceiling-west', boxOf(-H, -4, 8, 8.2, -4, 4), 'showroom-ceiling', 'vegas-showroom-ceiling.jpg');
  ceil('ceiling-east', boxOf(4, H, 8, 8.2, -4, 4), 'casino-ceiling', 'vegas-casino-ceiling.jpg');
  // The hologram stage: raised platform at the west end, dark
  // (Q10 open — structure + graphic only, no performers).
  addProp('stage-platform', box(-10.87, 0.45, 0, 3.74, 0.9, 10), '#2a1a0c', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addProp('statue-base-n', box(-10.5, 0.75, -6.5, 1.5, 1.5, 1.5), '#8a7a5a', 'statue-base', 'vegas-statue-base.jpg');
  addProp('statue-base-s', box(-10.5, 0.75, 6.5, 1.5, 1.5, 1.5), '#8a7a5a', 'statue-base', 'vegas-statue-base.jpg');
  // Debris: the neglect is built, not painted — rubble (non-solid) +
  // two toppled columns (solid, the walker steps around them).
  for (const [id, b] of [
    ['debris-1', box(-2, 0.1, -6, 1, 0.2, 0.8)],
    ['debris-2', box(3, 0.1, 2, 0.8, 0.2, 0.6)],
    ['debris-3', box(-7, 0.1, 3, 1.2, 0.2, 0.7)],
    ['debris-4', box(8, 0.1, -2, 0.9, 0.2, 0.9)],
  ]) {
    addProp(id, b, '#6a5a44', 'prop-debris', null, false);
  }
  addProp('column-toppled-1', box(-6, 0.4, -2, 3, 0.8, 0.8), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  addProp('column-toppled-2', box(2, 0.4, -7, 3, 0.8, 0.8), '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
  lights.push(
    { id: 'lobby-light-1', x: 6, y: 6, z: -5, color: '#ff9a3c', zone: 'lobby', intensity: 200 },
    { id: 'lobby-light-2', x: 6, y: 6, z: 5, color: '#ff9a3c', zone: 'lobby', intensity: 200 },
    { id: 'showroom-light', x: -6, y: 6, z: -5, color: '#ff8c1a', zone: 'showroom' },
    { id: 'stage-light', x: -11, y: 6, z: 0, color: '#ff8c1a', zone: 'showroom' },
  );

  // DECKARD'S ROOMS — north-west corner (x -H..-6, z -D..-5, y 0..4).
  // Partitions run to the showroom ceiling (y 8); the archway is in
  // the south wall (x -10..-7).
  rooms.push({ id: 'deckard-rooms', name: "Deckard's rooms", y0: 0, y1: 4 });
  meshes.push(mesh('deckard-ceiling', 'ceiling', boxOf(-H, -6, 4, 4.2, -D, -5), '#3a332a', 'casino-ceiling', 'vegas-casino-ceiling.jpg'));
  addWall('deckard-wall-e', box(-6, 4, (-D - 5) / 2, 0.2, 8, D - 5), '#7a6a4a', 'deckard-room-wall', 'vegas-deckard-room-wall.jpg');
  addWall('deckard-wall-s-w', box((-H - 10) / 2, 4, -5, H - 10, 8, 0.2), '#7a6a4a', 'deckard-room-wall', 'vegas-deckard-room-wall.jpg');
  addWall('deckard-wall-s-e', box(-6.5, 4, -5, 1, 8, 0.2), '#7a6a4a', 'deckard-room-wall', 'vegas-deckard-room-wall.jpg');
  // The dog, the beehives, the bed, the table — messy, yet livable.
  addProp('deckard-dog', box(-10, 0.25, -8, 0.8, 0.5, 0.5), '#5a4a3a', 'prop-dog', null);
  addProp('deckard-beehive-1', box(-12, 0.6, -9.5, 0.6, 1.2, 0.6), '#8a7a3a', 'prop-beehive', null);
  addProp('deckard-beehive-2', box(-12, 0.6, -6.5, 0.6, 1.2, 0.6), '#8a7a3a', 'prop-beehive', null);
  addProp('deckard-bed', box(-8, 0.25, -9, 2, 0.5, 1.2), '#3a3a3a', 'prop-bed', null);
  addProp('deckard-table', box(-7, 0.5, -6.5, 1, 1, 1), '#5a5a5a', 'prop-table', null);
  lights.push({ id: 'deckard-light', x: -9.5, y: 2.5, z: -7.5, color: '#ffb347', zone: 'deckard-rooms' });

  // THE DARK TRIPWIRED CORRIDORS — south strip (z 5..D, y 0..4).
  // Partition at z = 5 with archways (x -9..-6 and 6..9), running to
  // the showroom ceiling (y 8).
  rooms.push({ id: 'corridor', name: 'Tripwired corridors', y0: 0, y1: 4 });
  meshes.push(mesh('corridor-ceiling', 'ceiling', boxOf(-H, H, 4, 4.2, 5, D), '#3a332a', 'casino-ceiling', 'vegas-casino-ceiling.jpg'));
  addWall('corridor-wall-w', box((-H - 9) / 2, 4, 5, H - 9, 8, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  addWall('corridor-wall-m', box(0, 4, 5, 12, 8, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  addWall('corridor-wall-e', box((H + 9) / 2, 4, 5, H - 9, 8, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  // Tripwires at ankle height — look-only, non-solid.
  for (const wx of [-8, -2, 4, 9]) {
    addProp(`tripwire-${wx}`, box(wx, 0.35, (5 + D) / 2, 0.05, 0.05, D - 5), '#c0392b', 'prop-tripwire', null, false);
  }
  lights.push({ id: 'corridor-light', x: 0, y: 3, z: 7.5, color: '#ff8c1a', zone: 'corridor' });

  // OUTER LINERS, split by graphic zone (note (g)): lower (basement),
  // ground (the rooms), upper (amber). The south liner's ground band
  // wears the corridor wall and is split around the exit gap
  // (x -9.5..-6.5, y 0..4).
  const liner = (id, b, tint, surface, promptId) => addWall(id, b, tint, surface, promptId);
  liner('liner-north-low', box(0, -58, -(SD - 0.6), shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-north-deckard', box((-H - 6) / 2, 4, -(SD - 0.6), H - 6, 8, 0.2), '#7a6a4a', 'deckard-room-wall', 'vegas-deckard-room-wall.jpg');
  liner('liner-north-lobby', box((H - 6) / 2, 4, -(SD - 0.6), H + 6, 8, 0.2), '#8a7a5a', 'lobby-wall', 'vegas-lobby-wall.jpg');
  liner('liner-north-up', box(0, 62, -(SD - 0.6), shell.iw, 108, 0.2), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');
  liner('liner-south-low', box(0, -58, SD - 0.6, shell.iw, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-south-corr-w', box((-H - 9.5) / 2, 4, SD - 0.6, H - 9.5, 8, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  liner('liner-south-corr-e', box((H - 6.5) / 2, 4, SD - 0.6, H + 6.5, 8, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  liner('liner-south-corr-t', box(-8, 6, SD - 0.6, 3, 4, 0.2), '#6a5138', 'corridor-tripwire', 'vegas-corridor-tripwire.jpg');
  liner('liner-south-up', box(0, 62, SD - 0.6, shell.iw, 108, 0.2), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');
  liner('liner-east-low', box(SH - 0.6, -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-east-ground', box(SH - 0.6, 4, 0, 0.2, 8, shell.id), '#8a7a5a', 'lobby-wall', 'vegas-lobby-wall.jpg');
  liner('liner-east-up', box(SH - 0.6, 62, 0, 0.2, 108, shell.id), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');
  liner('liner-west-low', box(-(SH - 0.6), -58, 0, 0.2, 116, shell.id), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-west-stage', box(-(SH - 0.6), 4, 0, 0.2, 8, 10), '#2a1a0c', 'stage-hologram', 'vegas-stage-hologram.jpg');
  liner('liner-west-n', box(-(SH - 0.6), 4, (-D - 5) / 2, 0.2, 8, D - 5), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');
  liner('liner-west-s', box(-(SH - 0.6), 4, (D + 5) / 2, 0.2, 8, D - 5), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');
  liner('liner-west-up', box(-(SH - 0.6), 62, 0, 0.2, 108, shell.id), '#8a6a3a', 'amber-wall', 'vegas-amber-wall.jpg');

  // CORE — 8x8 at the centre, 59 stops (-116..116 step 4).
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -4, x1: 4, z0: -4, z1: 4 },
    stairShaft: { x0: -4, x1: -0.5, z0: -3.5, z1: 3.5 },
    liftShaft: { minX: 0.5, maxX: 4, minZ: -1.5, maxZ: 1.5 },
    car: { w: 2.4, d: 2.6, h: 2.6 },
    liftId: 'vegas-lift',
    wallSurface: 'amber-wall',
    wallPromptId: 'vegas-amber-wall.jpg',
    wallTint: '#8a6a3a',
    landingSurface: 'lobby-floor',
    landingPromptId: 'vegas-lobby-floor.jpg',
    landingTint: '#8a7a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });
  lights.push(
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: '#d9a441', zone: 'core', shaft: true },
  );

  // GENERIC FLOORS — open plates around the core hole. Up (y 12..116)
  // wear the lobby floor; down (y -116..-4) wear the kit basement
  // floor. The first up floor is 12, not 8: the lobby ceiling sits at
  // y 8, and a plate at 8 would sit inside it (the Wallace
  // chamber-ceiling pattern).
  const genericBands = (y) => [
    boxOf(-H, H, y - 0.2, y, -D, -4), boxOf(-H, H, y - 0.2, y, 4, D),
    boxOf(-H, -4, y - 0.2, y, -4, 4), boxOf(4, H, y - 0.2, y, -4, 4),
  ];
  for (let y = 12; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, '#8a7a5a', 'lobby-floor', 'vegas-lobby-floor.jpg');
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    genericBands(y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }
  // Generic light slots: every 4th floor (note (i) — lights sit at
  // floor + 2 m; the listed number names the floor).
  for (const y of [16, 32, 48, 64, 80, 96, 112]) {
    lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }
  for (const y of [-12, -28, -44, -60, -76, -92, -108]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: '#ffb347', zone: `level-${y}` });
  }

  return {
    buildingId: 'orange-city-b63',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('orange-city-b63'),
  };
}


// --- dispatcher -------------------------------------------------------------
// --- Ruin layout (Phase 4) ---------------------------------------------------
// One parametric layout for all 96 ruins, branching on ruin.type.
// Pocket 29 up + 29 down (y -116..116) for every ruin; the standing
// form governs the rooms, the break, the ceiling and the portal.
//   Tall box (tower + refinery): grand hall + side rooms where the
//     pocket fits, leaning-slab ceiling only for towers (refineries
//     are open sky), stair core + glass lift, 59 stops.
//   Low box (hull + scrap): same core, leaning-slab ceiling only for
//     hulls, the rest open sky.
//   Cone (mound + dune): same core, open-sky ceiling, freestanding
//     portal frame at the base (a cone has no face), no roof portal.
// The core scales to the pocket: core half = 4 m where the pocket
// fits, shrinking toward (pocket half - 1) on the smallest ruins —
// the smallest pocket is 6.07 m across (rubble-mound ruin-4), so the
// smallest core is ~4 m square. Flights still rise 4 m per flight;
// the lift car scales to its shaft.
// Breaks (design §5): one declared break per ruin, on the local +x
// wall — the side that broke. The break is SEE-THROUGH but BLOCKED by
// default: an invisible rubble collision box fills it (Q13 open —
// Merlin decides whether the walker may step out through a break).
// The seal gate skips samples inside a declared break; the probe
// asserts the break shows the real outside world, not a void.
// Open top (71 ruins — every type except towers + hulls): no ceiling
// mesh at the pocket top (y = 116); the walker sees the real sky.
// Look-only first (PLAN §16): the interactable spots are named and
// reserved in `spots` (salvage spot, shelter nook, lookout at the
// break, archways) without building interaction logic.
// --- Ana Stelline's lab / THE MEMORY VAULT layout ---------------------------
// Shell: plan slug 'ana-stelline-lab' — NO seeded building (the filled
// map carries TBD-stelline-lab; like wallace-hq, a plan slug, not a
// seeded id). The Vault door stands freestanding on the Gold City
// plaza at (650, 470), face +z (south), measured open ground (see
// ANA_STELLINE_LAB). The interior is a single-level sealed pocket,
// 23 x 15 m, 6 m tall: the maker station (east wall), the terminal
// (west wall), and 4 glass cabinets on the north wall flanking the
// exit lane (2 shelves x 3 indents each = 24 orbs). No stairs, no
// lift — one floor. The cabinet carcasses are open-fronted frame
// pieces (the orbs + glass fronts render in the scene's VaultRoom,
// not the layout, so the orbs are never embedded in a solid box).
// Liners run the full pocket (y -116..116) for the seal gate; the
// north liner splits around the exit gap (x -1.5..1.5, y 0..4).
// Entry on the +z face (through the Vault door); exit on the -z wall.
// Graphics: plain tints — the cabinet/terminal/maker/lab wraps are
// still awaited from the Graphics Muse (VAULT_GRAPHICS_AWAITED).
export function vaultLayout() {
  const shell = measureInteriorShell('ana-stelline-lab');
  const H = shell.iw / 2; // 11.5
  const HD = shell.id / 2; // 7.5
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };

  rooms.push({ id: 'vault', name: "Ana Stelline's memory lab", y0: 0, y1: 6, grand: true });

  // Floor + ceiling (the room's own, y 0..6).
  addFloor('vault-floor', boxOf(-H, H, -0.2, 0, -HD, HD), '#4a4038', 'lab-floor', 'vault-lab-floor.jpg');
  addProp('vault-ceiling', box(0, 6.1, 0, 23, 0.2, 15), '#3a332a', 'lab-ceiling', 'vault-lab-ceiling.jpg');

  // OUTER LINERS, full pocket height (the seal gate samples y -116..116).
  // Lower bands wear the kit basement concrete; upper bands the lab wall.
  const liner = (id, b, tint, surface, promptId) => addWall(id, b, tint, surface, promptId);
  // North (exit wall, z -7.4): split around the exit gap (x -1.5..1.5, y 0..4).
  liner('liner-north-low', box(0, -58, -7.4, 23, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-north-arch-w', box(-6.5, 3, -7.4, 10, 6, 0.2), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  liner('liner-north-arch-e', box(6.5, 3, -7.4, 10, 6, 0.2), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  liner('liner-north-arch-t', box(0, 5, -7.4, 3, 2, 0.2), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  liner('liner-north-up', box(0, 61, -7.4, 23, 110, 0.2), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  // South (entry wall, z +7.4): solid — the walker is placed inside on entry.
  liner('liner-south-low', box(0, -58, 7.4, 23, 116, 0.2), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-south-up', box(0, 58, 7.4, 23, 116, 0.2), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  // East / west (x +/-11.4): solid.
  liner('liner-east-low', box(11.4, -58, 0, 0.2, 116, 15), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-east-up', box(11.4, 58, 0, 0.2, 116, 15), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');
  liner('liner-west-low', box(-11.4, -58, 0, 0.2, 116, 15), '#3a332a', 'basement-wall', 'kit-basement-wall-damp-concrete.jpg');
  liner('liner-west-up', box(-11.4, 58, 0, 0.2, 116, 15), '#5a4a3a', 'lab-wall', 'vault-lab-wall.jpg');

  // CABINETS — 4 open-fronted carcasses on the north wall, flanking
  // the exit lane (x -1.5..1.5 stays clear). Each: back panel, top,
  // base, sides, and the two shelf boards the orbs rest on
  // (board tops y 0.88 / 1.63 — see VAULT_SHELF_BOARD_Y).
  for (let c = 1; c <= 4; c += 1) {
    const cx = VAULT_CABINET_X[c];
    const cz = VAULT_CABINET_Z;
    addProp(`cabinet-${c}-back`, box(cx, 1.1, -7.275, 2.4, 2.2, 0.05), '#2a2f38', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-top`, box(cx, 2.175, cz, 2.4, 0.05, 0.5), '#2a2f38', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-base`, box(cx, 0.025, cz, 2.4, 0.05, 0.5), '#2a2f38', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-side-w`, box(cx - 1.175, 1.1, cz, 0.05, 2.2, 0.5), '#2a2f38', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-side-e`, box(cx + 1.175, 1.1, cz, 0.05, 2.2, 0.5), '#2a2f38', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-shelf-1`, box(cx, 0.855, cz, 2.3, 0.05, 0.45), '#241f1a', 'cabinet-frame', 'vault-cabinet-frame.jpg');
    addProp(`cabinet-${c}-shelf-2`, box(cx, 1.605, cz, 2.3, 0.05, 0.45), '#241f1a', 'cabinet-frame', 'vault-cabinet-frame.jpg');
  }

  // MAKER STATION — the creation orb station (east wall). The forming
  // orb rests on its top (y 1.2); the scene renders it from the
  // forming progress.
  addProp('maker-pedestal', box(10.4, 0.6, 0, 1.2, 1.2, 2.0), '#3a332a', 'maker-station', 'vault-maker-station.jpg');
  // TERMINAL — the viewport console (west wall). The screen itself
  // renders in the scene (glow when a copy is slotted); the body is
  // plain until its graphic arrives.
  addProp('terminal-console', box(-10.6, 1.1, 0, 1.0, 2.2, 2.4), '#14161c', 'terminal', null);

  // Lights (4 of the 6-slot budget, zone-gated like the other rooms).
  lights.push(
    { id: 'vault-room-light', x: 0, y: 4.5, z: 0, color: '#ffd27a', zone: 'vault', intensity: 200 },
    { id: 'vault-cabinet-light', x: 0, y: 3, z: -5, color: '#d9a441', zone: 'vault', intensity: 120 },
    { id: 'vault-maker-light', x: 9, y: 3, z: 0, color: '#ffb347', zone: 'vault', intensity: 100 },
    { id: 'vault-terminal-light', x: -9, y: 3, z: 0, color: '#9fc8d8', zone: 'vault', intensity: 100 },
  );

  return {
    buildingId: 'ana-stelline-lab',
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exitPortalFor('ana-stelline-lab'),
  };
}

export function ruinLayout(ruin) {
  const shell = measureInteriorShell(ruin.id);
  const meta = RUIN_TYPE_META[ruin.type];
  const G = meta.grand; // grand-space height
  const hw = shell.iw / 2; // pocket half-width (exact shell dims)
  const hd = shell.id / 2; // pocket half-depth
  const openTop = meta.ceiling === null;
  const exit = exitPortalFor(ruin.id);
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, '#5a4a3a', 'wall', `${meta.wall}.jpg`);

  // THE BREAK — one declared hole on the local +x wall (design §5).
  const breakY1 = meta.breakY1 === 'half-h' ? ruin.h / 2 : meta.breakY1;
  const bw = meta.breakWidth;
  // The break slides along the wall when the exit shares it, so the
  // two holes do not sit on top of each other — as far as the wall
  // allows. On the smallest pockets they still overlap, and the exit
  // gap then sits inside the break: the walker leaves through the
  // break, which is thematically right for a ruin, and the seal gate
  // still passes.
  let bc = 0; // break along-centre (local z on the +x wall)
  if (exit.axis === 'x' && exit.localX > 0) {
    bc = Math.min(hd - bw / 2 - 0.3, bw / 2 + 2);
  }
  const breaks = [{
    axis: 'x', side: 1, y0: 0, y1: breakY1,
    along0: bc - bw / 2, along1: bc + bw / 2, blocked: true,
  }];

  // THE GRAND SPACE — the ruin's hollow core, y 0..G, around the core.
  rooms.push({ id: 'grand', name: meta.grandName, y0: 0, y1: G, grand: true });

  // THE CORE — square, scaled to the pocket, 59 stops (-116..116).
  // Stair west, glass lift east, same buildCore as the buildings
  // (openings start 0.15 m below each floor — the Phase 2 fix — so
  // upper levels can be exited on foot; the lift is the way down).
  const ch = shell.coreHalf; // core half-extent, scaled to the pocket (note (x))
  // The shaft stops 0.5 m short of the core walls (the LAPD pattern):
  // a shaft running right up to the wall face puts the expanded wall
  // plane 0.4 m before the flight's top, where the walker is still
  // 0.28 m below the floor — below the opening's 0.15 m extension —
  // and the climb dead-ends. 0.5 m short, the face sits 0.05 m before
  // the flight end and the walker is already at floor height.
  const stairShaft = { x0: -ch, x1: -ch * 0.35, z0: -ch + 0.5, z1: ch - 0.5 };
  const liftGap = Math.min(1, 0.25 * ch);
  const liftShaft = {
    minX: stairShaft.x1 + liftGap, maxX: ch - 0.15,
    minZ: -ch + 0.4, maxZ: ch - 0.4,
  };
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -ch, x1: ch, z0: -ch, z1: ch },
    stairShaft,
    liftShaft,
    car: {
      w: Math.min(2.4, (liftShaft.maxX - liftShaft.minX) - 0.2),
      d: Math.min(2.6, (liftShaft.maxZ - liftShaft.minZ) - 0.2),
      h: 2.6,
    },
    liftId: `${ruin.id}-lift`,
    wallSurface: 'wall',
    wallPromptId: `${meta.wall}.jpg`,
    wallTint: '#5a4a3a',
    landingSurface: ruin.type === 'collapsed-tower' ? 'stair' : 'floor',
    landingPromptId: ruin.type === 'collapsed-tower' ? 'ruin-stair-collapsed.jpg' : `${meta.floor}.jpg`,
    landingTint: '#5a4a3a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });

  // FLOOR BANDS around the core (ground, ceiling, generic plates).
  // Bands are 1 m+ wide by construction (ch <= pocket half - 1).
  const floorBands = (y0, y1) => [
    boxOf(-hw, hw, y0, y1, -hd, -ch),
    boxOf(-hw, hw, y0, y1, ch, hd),
    boxOf(-hw, -ch, y0, y1, -ch, ch),
    boxOf(ch, hw, y0, y1, -ch, ch),
  ];
  floorBands(-0.2, 0).forEach((b, i) => {
    addFloor(`grand-floor-${i}`, b, '#6a5a48', 'floor', `${meta.floor}.jpg`);
  });
  // Ceiling (towers + hulls only): leaning slab over the grand space.
  // Open-sky types (71 ruins) get NO ceiling mesh here — and none at
  // the pocket top either: the walker sees the real sky.
  if (meta.ceiling) {
    floorBands(G, G + 0.2).forEach((b, i) => {
      meshes.push(mesh(`grand-ceiling-${i}`, 'ceiling', b, '#3a332a', 'ceiling', `${meta.ceiling}.jpg`));
    });
  }
  // Generic floors: open plates around the core hole. The first up
  // plate is the first stop STRICTLY above the grand ceiling (a plate
  // at the ceiling's level would sit inside it — the LAPD pattern);
  // down plates run every stop to -116.
  const firstUp = (Math.floor(G / 4) + 1) * 4;
  for (let y = firstUp; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    floorBands(y - 0.2, y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, '#6a5a48', 'floor', `${meta.floor}.jpg`);
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    floorBands(y - 0.2, y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }

  // OUTER LINERS — split into zone bands (low / ground / up) and,
  // inside each band, around the holes (exit gap + break), so the
  // liner is solid everywhere except the two declared openings.
  // `plane` is the liner-centre coordinate on the wall's axis;
  // `half` is the wall's half-length. Liner centre sits at pocket
  // half - 0.1, so its outer face lands exactly on the seal margin.
  const exitHole = { a0: -PORTAL_WIDTH / 2, a1: PORTAL_WIDTH / 2, y0: 0, y1: PORTAL_HEIGHT };
  const exitWall = exit.axis === 'x'
    ? (exit.localX > 0 ? 'east' : 'west')
    : (exit.localZ > 0 ? 'south' : 'north');
  const holesFor = (wall) => {
    const holes = [];
    if (wall === 'east') holes.push({ a0: bc - bw / 2, a1: bc + bw / 2, y0: 0, y1: breakY1 });
    if (wall === exitWall) holes.push(exitHole);
    return holes;
  };
  let linerN = 0;
  const wallPanels = (wall, plane, half) => {
    const bands = [
      { y0: POCKET_Y_MIN, y1: 0, surface: 'basement', promptId: 'ruin-basement-flooded.jpg' },
      { y0: 0, y1: G, surface: 'wall', promptId: `${meta.wall}.jpg` },
      { y0: G, y1: POCKET_Y_MAX, surface: 'wall', promptId: `${meta.wall}.jpg` },
    ];
    const holes = holesFor(wall);
    for (const band of bands) {
      // Split the band in y at every hole edge, then split each
      // y-slice along the axis around the holes covering that slice:
      // a hole occupying y 0..4 of the 0..12 ground band leaves the
      // y 4..12 strip above it SOLID (the old along-only split
      // dropped the whole along-range for the entire band, and the
      // seal gate read the strip above every gap as a hole).
      const yCuts = new Set([band.y0, band.y1]);
      for (const h of holes) {
        const hy0 = Math.max(h.y0, band.y0);
        const hy1 = Math.min(h.y1, band.y1);
        if (hy1 > hy0 + FIT_EPS) {
          yCuts.add(hy0);
          yCuts.add(hy1);
        }
      }
      const ys = [...yCuts].sort((a, b) => a - b);
      for (let yi = 0; yi < ys.length - 1; yi++) {
        const y0 = ys[yi];
        const y1 = ys[yi + 1];
        if (y1 - y0 < FIT_EPS) continue;
        const ymid = (y0 + y1) / 2;
        const covering = holes.filter((h) => h.y0 <= ymid + FIT_EPS && h.y1 >= ymid - FIT_EPS);
        let cur = -half;
        const segs = [];
        for (const h of [...covering].sort((a, b) => a.a0 - b.a0)) {
          if (h.a0 > cur + FIT_EPS) segs.push([cur, Math.min(h.a0, half)]);
          cur = Math.max(cur, h.a1);
        }
        if (cur < half - FIT_EPS) segs.push([cur, half]);
        for (const [a0, a1] of segs) {
          if (a1 - a0 < FIT_EPS) continue;
          const amid = (a0 + a1) / 2;
          const alen = a1 - a0;
          const b = wall === 'east' || wall === 'west'
            ? box(plane, (y0 + y1) / 2, amid, 0.2, y1 - y0, alen)
            : box(amid, (y0 + y1) / 2, plane, alen, y1 - y0, 0.2);
          addWall(`liner-${wall}-${linerN++}`, b, '#5a4a3a', band.surface, band.promptId);
        }
      }
    }
  };
  wallPanels('north', -(hd - 0.1), hw);
  wallPanels('south', hd - 0.1, hw);
  wallPanels('east', hw - 0.1, hd);
  wallPanels('west', -(hw - 0.1), hd);

  // THE BREAK, BLOCKED (Q13 open): rubble fills the hole — collision
  // only, no mesh, so the break stays see-through to the real outside
  // world. When the exit shares the +x wall, the blocker leaves the
  // exit gap open.
  const bx0 = hw - 0.2;
  const bx1 = hw;
  if (exitWall === 'east') {
    if (bc - bw / 2 < -PORTAL_WIDTH / 2) {
      addCollision(boxOf(bx0, bx1, 0, Math.min(breakY1, PORTAL_HEIGHT), bc - bw / 2, -PORTAL_WIDTH / 2));
    }
    if (bc + bw / 2 > PORTAL_WIDTH / 2) {
      addCollision(boxOf(bx0, bx1, 0, Math.min(breakY1, PORTAL_HEIGHT), PORTAL_WIDTH / 2, bc + bw / 2));
    }
    if (breakY1 > PORTAL_HEIGHT) {
      addCollision(boxOf(bx0, bx1, PORTAL_HEIGHT, breakY1, bc - bw / 2, bc + bw / 2));
    }
  } else {
    addCollision(boxOf(bx0, bx1, 0, breakY1, bc - bw / 2, bc + bw / 2));
  }

  // SIDE ROOMS — ring the grand space off open archways (no doors),
  // on the axis PERPENDICULAR to the entry axis, so the entry band
  // stays clear. Partitions run y 0..G with a full-height 3 m
  // archway at the centre (the Phase 1 pattern — no lintel).
  // Only where the pocket fits a partition clear of the liner.
  const entryAxis = shell.face === 0 || shell.face === 1 ? 'z' : 'x';
  const sideHalf = entryAxis === 'z' ? hw : hd;
  const crossHalf = entryAxis === 'z' ? hd : hw;
  const pc = ch + 2;
  const archways = [];
  if (sideHalf >= 6 && crossHalf >= 6 && pc < sideHalf - 0.5) {
    const names = entryAxis === 'z'
      ? [['west-room', 'West room', -1], ['east-room', 'East room', 1]]
      : [['north-room', 'North room', -1], ['south-room', 'South room', 1]];
    for (const [roomId, roomName, sign] of names) {
      rooms.push({ id: roomId, name: roomName, y0: 0, y1: G });
      for (const [c0, c1] of [[-crossHalf, -1.5], [1.5, crossHalf]]) {
        const cmid = (c0 + c1) / 2;
        const clen = c1 - c0;
        const b = entryAxis === 'z'
          ? box(sign * pc, G / 2, cmid, 0.2, G, clen)
          : box(cmid, G / 2, sign * pc, clen, G, 0.2);
        addWall(`partition-${roomId}-${c0 < 0 ? 'n' : 's'}`, b, '#5a4a3a', 'wall', `${meta.wall}.jpg`);
      }
      archways.push(entryAxis === 'z' ? { x: sign * pc, z: 0, room: roomId } : { x: 0, z: sign * pc, room: roomId });
      // A cache prop in each side room, clear of the archway line —
      // sized to its strip: the strip can be 1.28 m wide, and a fixed
      // 1.5 m prop overshoots the pocket. Skipped on strips too
      // narrow to hold one.
      const stripHalf = Math.min(0.75, (sideHalf - pc) / 2 - 0.15);
      if (stripHalf >= 0.2) {
        const alongC = (pc + sideHalf) / 2;
        const crossC = Math.min((ch + crossHalf) / 2, crossHalf - 0.85);
        const px = entryAxis === 'z' ? sign * alongC : -crossC;
        const pz = entryAxis === 'z' ? -crossC : sign * alongC;
        const sx = entryAxis === 'z' ? stripHalf * 2 : 1.5;
        const sz = entryAxis === 'z' ? 1.5 : stripHalf * 2;
        addProp(`side-cache-${roomId}`, box(px, 0.5, pz, sx, 1, sz), '#5a4a3a', 'special', `${meta.special}.jpg`);
      }
    }
  }

  // RESERVED SPOTS (PLAN §16 — look-only first): flat markers on the
  // entry band, clear of the core and the liners. The salvage spot
  // and the shelter nook sit either side of the entry line; the
  // lookout stands at the break, inside the rubble line.
  const entryHalf = entryAxis === 'z' ? hd : hw;
  const bandPos = (ch + entryHalf) / 2;
  const crossPos = Math.min(ch + 0.8, (entryAxis === 'z' ? hw : hd) - 0.5);
  const spotAt = (along, cross) => (entryAxis === 'z'
    ? { x: cross, z: along }
    : { x: along, z: cross });
  const entrySign = shell.face === 0 || shell.face === 2 ? -1 : 1;
  const salv = spotAt(entrySign * bandPos, -crossPos);
  const shel = spotAt(entrySign * bandPos, crossPos);
  addProp('spot-salvage', box(salv.x, 0.05, salv.z, 0.8, 0.1, 0.8), '#6a5a48', 'special', `${meta.special}.jpg`, false);
  addProp('spot-shelter', box(shel.x, 0.05, shel.z, 0.8, 0.1, 0.8), '#6a5a48', 'floor', `${meta.floor}.jpg`, false);
  addProp('spot-lookout', box(hw - 0.6, 0.05, bc, 0.8, 0.1, 0.8), '#6a5a48', 'glow-emissive', 'ruin-glow-emissive.jpg', false);
  // The glow strip: ruin-glow-emissive, high on the west liner
  // (above the exit gap, whichever wall the exit sits on), non-solid.
  addProp('glow-strip', box(-(hw - 0.35), 6, 0, 0.1, 3, 0.6), '#3a332a', 'glow-emissive', 'ruin-glow-emissive.jpg', false);

  // LIGHT (§14): the ruin-glow-emissive graphic is emissive, the
  // portal frame glows (scene-side neon), and the interior carries
  // the standard budget — ≤6 active point lights, distance-gated,
  // emissive doing the rest. Grand lights + core shaft lights +
  // one generic slot every 4th floor (at floor + 2 m).
  lights.push(
    { id: 'grand-glow', x: 0, y: G - 1, z: 0, color: meta.light, zone: 'grand' },
    { id: 'grand-glow-2', x: salv.x, y: 2, z: salv.z, color: meta.light, zone: 'grand' },
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: meta.light, zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: meta.light, zone: 'core', shaft: true },
  );
  for (const y of [20, 36, 52, 68, 84, 100, 116]) {
    if (y >= firstUp) lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: meta.light, zone: `level-${y}` });
  }
  for (const y of [-20, -36, -52, -68, -84, -100, -116]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: meta.light, zone: `level-${y}` });
  }

  return {
    buildingId: ruin.id,
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exit,
    breaks,
    openTop,
    light: {
      color: meta.light,
      reach: INTERIOR_LIGHT_REACH_M,
      source: 'ruin-glow-emissive (emissive) + portal neon + ≤6 distance-gated point lights',
    },
    spots: {
      salvage: { x: salv.x, z: salv.z, name: 'Salvage spot' },
      shelter: { x: shel.x, z: shel.z, name: 'Shelter nook' },
      lookout: { x: hw - 0.6, z: bc, name: 'Lookout at the break' },
      archways,
    },
    grandHeight: G,
    coreHalf: ch,
  };
}

// --- Phase 4 named-building layout (parametric, Dec 12, 2026) -------------
// One layout branches on NAMED_PHASE4 — the ruin pattern. Sealed pocket
// 29 up + 29 down, core 8x8 (stairs west, glass lift east, 59 stops),
// grand space at ground (grandH of consecutive 4 m floors, big spaces
// first), two named side rooms off it through full-height archways,
// generic plates above the grand ceiling and below ground, liners
// solid except the single exit gap opposite the entry. Every
// registered graphic for the building is worn by a mesh (wall / floor /
// ceiling / feature). Windows: an outlook panel wearing its delivered
// graphic with a real see-through glass pane in front; the liner
// behind stays solid, so the seal holds (§2 — no street-facing glass;
// the app full-switch is what flips portals see-through, later).
// Reserved interactable spots (§16) are flat markers, kept clear of
// props; look-only first, no interaction logic.
export function namedLayout(buildingId) {
  const spec = NAMED_PHASE4[buildingId];
  if (!spec) return null;
  const shell = measureInteriorShell(buildingId);
  const G = spec.grandH;
  const hw = shell.iw / 2;
  const hd = shell.id / 2;
  const exit = exitPortalFor(buildingId);
  const meshes = [];
  const rooms = [];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const addCoreWall = (id, b) => addWall(id, b, spec.tint, spec.wallSurface, spec.wall);

  rooms.push({ id: 'grand', name: spec.grand, y0: 0, y1: G, grand: true });

  // CORE — 8x8 at the centre, 59 stops. The stair shaft stops 0.5 m
  // short of the core walls (the LAPD/ruin pattern).
  const ch = 4;
  const stairShaft = { x0: -ch, x1: -1.4, z0: -ch + 0.5, z1: ch - 0.5 };
  const liftShaft = { minX: -0.4, maxX: ch - 0.15, minZ: -ch + 0.4, maxZ: ch - 0.4 };
  const stops = [];
  for (let y = POCKET_Y_MIN; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  buildCore({
    stops,
    core: { x0: -ch, x1: ch, z0: -ch, z1: ch },
    stairShaft,
    liftShaft,
    car: { w: 2.4, d: 2.6, h: 2.6 },
    liftId: `${buildingId}-lift`,
    wallSurface: spec.wallSurface,
    wallPromptId: spec.wall,
    wallTint: spec.tint,
    landingSurface: 'stair-iron',
    landingPromptId: 'kit-stair-iron-worn.jpg',
    landingTint: '#5a5a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });

  // FLOOR BANDS around the core (ground, grand ceiling, generic plates).
  const floorBands = (y0, y1) => [
    boxOf(-hw, hw, y0, y1, -hd, -ch),
    boxOf(-hw, hw, y0, y1, ch, hd),
    boxOf(-hw, -ch, y0, y1, -ch, ch),
    boxOf(ch, hw, y0, y1, -ch, ch),
  ];
  floorBands(-0.2, 0).forEach((b, i) => {
    addFloor(`grand-floor-${i}`, b, spec.tint, spec.floorSurface, spec.floor);
  });
  floorBands(G, G + 0.2).forEach((b, i) => {
    meshes.push(mesh(`grand-ceiling-${i}`, 'ceiling', b, spec.tint, spec.ceilingSurface, spec.ceiling));
  });
  const firstUp = G + INTERIOR_FLOOR_HEIGHT;
  for (let y = firstUp; y <= POCKET_Y_MAX; y += INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    floorBands(y - 0.2, y).forEach((b, i) => {
      addFloor(`generic-up-${y}-${i}`, b, spec.tint, spec.floorSurface, spec.floor);
    });
  }
  for (let y = -4; y >= POCKET_Y_MIN; y -= INTERIOR_FLOOR_HEIGHT) {
    rooms.push({ id: `level-${y}`, name: `Level ${y}`, y0: y, y1: y + 4 });
    floorBands(y - 0.2, y).forEach((b, i) => {
      addFloor(`generic-down-${y}-${i}`, b, '#3a332a', 'basement-floor', 'kit-basement-floor.jpg');
    });
  }

  // OUTER LINERS — zone bands (basement / grand / up), split around the
  // single exit gap (the ruin liner machinery, one hole).
  const exitWall = exit.axis === 'x'
    ? (exit.localX > 0 ? 'east' : 'west')
    : (exit.localZ > 0 ? 'south' : 'north');
  let linerN = 0;
  const wallPanels = (wall, plane, half) => {
    const bands = [
      { y0: POCKET_Y_MIN, y1: 0, surface: 'basement-wall', promptId: 'kit-basement-wall-damp-concrete.jpg' },
      { y0: 0, y1: G, surface: spec.wallSurface, promptId: spec.wall },
      { y0: G, y1: POCKET_Y_MAX, surface: spec.wallSurface, promptId: spec.wall },
    ];
    const holes = wall === exitWall
      ? [{ a0: -PORTAL_WIDTH / 2, a1: PORTAL_WIDTH / 2, y0: 0, y1: PORTAL_HEIGHT }]
      : [];
    for (const band of bands) {
      const yCuts = new Set([band.y0, band.y1]);
      for (const h of holes) {
        const hy0 = Math.max(h.y0, band.y0);
        const hy1 = Math.min(h.y1, band.y1);
        if (hy1 > hy0 + FIT_EPS) { yCuts.add(hy0); yCuts.add(hy1); }
      }
      const ys = [...yCuts].sort((a, b) => a - b);
      for (let yi = 0; yi < ys.length - 1; yi++) {
        const y0 = ys[yi];
        const y1 = ys[yi + 1];
        if (y1 - y0 < FIT_EPS) continue;
        const ymid = (y0 + y1) / 2;
        const covering = holes.filter((h) => h.y0 <= ymid + FIT_EPS && h.y1 >= ymid - FIT_EPS);
        let cur = -half;
        const segs = [];
        for (const h of [...covering].sort((a, b) => a.a0 - b.a0)) {
          if (h.a0 > cur + FIT_EPS) segs.push([cur, Math.min(h.a0, half)]);
          cur = Math.max(cur, h.a1);
        }
        if (cur < half - FIT_EPS) segs.push([cur, half]);
        for (const [a0, a1] of segs) {
          if (a1 - a0 < FIT_EPS) continue;
          const amid = (a0 + a1) / 2;
          const alen = a1 - a0;
          const b = wall === 'east' || wall === 'west'
            ? box(plane, (y0 + y1) / 2, amid, 0.2, y1 - y0, alen)
            : box(amid, (y0 + y1) / 2, plane, alen, y1 - y0, 0.2);
          addWall(`liner-${wall}-${linerN++}`, b, spec.tint, band.surface, band.promptId);
        }
      }
    }
  };
  wallPanels('north', -(hd - 0.1), hw);
  wallPanels('south', hd - 0.1, hw);
  wallPanels('east', hw - 0.1, hd);
  wallPanels('west', -(hw - 0.1), hd);

  // SIDE ROOMS — ring the grand space off open archways (no doors), on
  // the axis PERPENDICULAR to the entry axis, so the entry band and
  // the exit gap stay clear. Partitions run y 0..G with a full-height
  // 3 m archway at the centre (the Phase 1 pattern — no lintel).
  const entryAxis = shell.face === 0 || shell.face === 1 ? 'z' : 'x';
  const sideHalf = entryAxis === 'z' ? hw : hd;
  const crossHalf = entryAxis === 'z' ? hd : hw;
  const pc = ch + 2; // partition coordinate on the side axis
  const strip = sideHalf - pc; // side-room depth
  const archways = [];
  const sideRooms = entryAxis === 'z'
    ? [['side-a', spec.sideA, 1], ['side-b', spec.sideB, -1]]
    : [['side-a', spec.sideA, 1], ['side-b', spec.sideB, -1]];
  for (const [roomId, roomName, sign] of sideRooms) {
    rooms.push({ id: roomId, name: roomName, y0: 0, y1: G });
    for (const [c0, c1] of [[-crossHalf, -1.5], [1.5, crossHalf]]) {
      const cmid = (c0 + c1) / 2;
      const clen = c1 - c0;
      const b = entryAxis === 'z'
        ? box(sign * pc, G / 2, cmid, 0.2, G, clen)
        : box(cmid, G / 2, sign * pc, clen, G, 0.2);
      addWall(`partition-${roomId}-${c0 < 0 ? 'n' : 's'}`, b, spec.tint, spec.wallSurface, spec.wall);
    }
    archways.push(entryAxis === 'z' ? { x: sign * pc, z: 0, room: roomId } : { x: 0, z: sign * pc, room: roomId });
  }

  // FEATURES + RESERVED SPOTS. Slots are (side, cross) coordinates:
  // side = perpendicular to entry, cross = along the entry axis.
  const at = (side, cross) => (entryAxis === 'z' ? { x: side, z: cross } : { x: cross, z: side });
  const sizeAt = (crossLen, height, sideDepth) => (entryAxis === 'z'
    ? { sx: sideDepth, sy: height, sz: crossLen }
    : { sx: crossLen, sy: height, sz: sideDepth });
  const roomCentre = pc + strip / 2;
  const slotPos = {
    a1: [roomCentre, -crossHalf * 0.55],
    a2: [roomCentre, crossHalf * 0.55],
    b1: [-roomCentre, -crossHalf * 0.55],
    b2: [-roomCentre, crossHalf * 0.55],
    g1: [pc - 1.6, -crossHalf + 1.6],
    g2: [-(pc - 1.6), -crossHalf + 1.6],
    g3: [pc - 1.6, crossHalf - 1.6],
    g4: [-(pc - 1.6), crossHalf - 1.6],
  };
  const panelPos = {
    'pa+': [roomCentre, crossHalf - 0.32],
    'pa-': [roomCentre, -(crossHalf - 0.32)],
    'pb+': [-roomCentre, crossHalf - 0.32],
    'pb-': [-roomCentre, -(crossHalf - 0.32)],
    'pg+': [3.4, crossHalf - 0.32],
    'pg-': [-3.4, -(crossHalf - 0.32)],
    win: [roomCentre, -(crossHalf - 0.32)],
  };
  for (const [fid, surface, promptId, slot, crossLen, height, sideDepth] of spec.features) {
    if (slotPos[slot]) {
      const [side, cross] = slotPos[slot];
      const p = at(side, cross);
      const depth = Math.min(sideDepth, Math.max(0.5, strip - 0.4));
      const len = slot.startsWith('g')
        ? Math.min(crossLen, 3.0)
        : Math.min(crossLen, crossHalf * 0.9 - 0.4);
      const s = sizeAt(len, height, slot.startsWith('g') ? sideDepth : depth);
      addProp(fid, box(p.x, height / 2, p.z, s.sx, s.sy, s.sz), spec.tint, surface, promptId);
    } else if (panelPos[slot]) {
      const [side, cross] = panelPos[slot];
      const p = at(side, cross);
      const len = Math.min(crossLen, slot.startsWith('pg') ? crossLen : Math.max(1.0, strip - 0.2));
      const s = sizeAt(0.12, height, len);
      addProp(fid, box(p.x, height / 2 + 0.4, p.z, s.sx, s.sy, s.sz), spec.tint, surface, promptId, false);
      if (slot === 'win') {
        // Real see-through glass in front of the outlook panel, bare
        // (no wrap — PLAN §18); solid to the walker like the lift glass.
        const gp = at(side, cross + (cross > 0 ? -0.18 : 0.18));
        const gs = sizeAt(0.06, height, len);
        const gb = box(gp.x, height / 2 + 0.4, gp.z, gs.sx, gs.sy, gs.sz);
        meshes.push(mesh(`${fid}-glass`, 'glass', gb, '#9fc8d8', 'window-pane', null));
        addCollision(gb);
      }
    } else if (slot === 'hang') {
      const s = sizeAt(crossLen, height, sideDepth);
      addProp(fid, box(0, G - height / 2 - 0.6, 0, s.sx, s.sy, s.sz), spec.tint, surface, promptId, false);
    } else if (slot === 'stage') {
      const p = at(roomCentre, 0);
      const s = sizeAt(Math.min(crossLen, crossHalf * 1.2), height, Math.min(sideDepth, strip - 0.3));
      const b = box(p.x, height / 2, p.z, s.sx, s.sy, s.sz);
      addFloor(fid, b, spec.tint, surface, promptId);
      addCollision(b);
    } else if (slot === 'gantry') {
      const p = at(roomCentre, 0);
      const s = sizeAt(Math.min(crossLen, crossHalf * 1.4), height, Math.min(sideDepth, strip - 0.3));
      addProp(fid, box(p.x, 4.2, p.z, s.sx, s.sy, s.sz), spec.tint, surface, promptId, false);
      for (const dc of [-crossHalf * 0.6, crossHalf * 0.6]) {
        const lp = at(roomCentre, dc);
        addProp(`${fid}-leg-${dc < 0 ? 'n' : 's'}`, box(lp.x, 2.1, lp.z, 0.25, 4.2, 0.25), spec.tint, surface, promptId);
      }
    }
  }
  const spots = {};
  for (const [spotId, spotName, slot] of spec.reserved) {
    const [side, cross] = slotPos[slot];
    const p = at(side, cross);
    addProp(`spot-${spotId}`, box(p.x, 0.05, p.z, 0.8, 0.1, 0.8), spec.tint, spec.floorSurface, spec.floor, false);
    spots[spotId] = { x: p.x, z: p.z, name: spotName };
  }

  // LIGHT (§14): emissive portal frame (scene-side neon) + the standard
  // budget — <=6 active point lights, distance-gated, ambient floor in
  // the scene so nothing reads fully dark.
  const sideLightA = at(roomCentre, 0);
  const sideLightB = at(-roomCentre, 0);
  lights.push(
    { id: 'grand-light', x: 0, y: G - 1, z: 0, color: spec.light, zone: 'grand', intensity: 160 },
    { id: 'grand-light-2', x: 0, y: 2.5, z: 0, color: spec.light, zone: 'grand' },
    { id: 'side-a-light', x: sideLightA.x, y: Math.min(G - 1, 3), z: sideLightA.z, color: spec.light, zone: 'side-a' },
    { id: 'side-b-light', x: sideLightB.x, y: Math.min(G - 1, 3), z: sideLightB.z, color: spec.light, zone: 'side-b' },
    { id: 'core-light-up', x: 0, y: 58, z: 0, color: spec.light, zone: 'core', shaft: true },
    { id: 'core-light-down', x: 0, y: -58, z: 0, color: spec.light, zone: 'core', shaft: true },
  );
  for (const y of [20, 36, 52, 68, 84, 100, 116]) {
    if (y >= firstUp) lights.push({ id: `generic-up-${y}`, x: 0, y: y + 2, z: 0, color: spec.light, zone: `level-${y}` });
  }
  for (const y of [-20, -36, -52, -68, -84, -100, -116]) {
    lights.push({ id: `generic-down-${y}`, x: 0, y: y + 2, z: 0, color: spec.light, zone: `level-${y}` });
  }

  return {
    buildingId,
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exit,
    spots: { ...spots, archways },
    grandHeight: G,
    coreHalf: ch,
  };
}

// --- Umbrella Corp layout (zombies trigger) --------------------------------
// Lobby at ground, glass lift + stair core serving EVERY floor
// (Merlin Dec 28 2026: "The elevators should show all floors" —
// the old express G/1-only picker hid the tower). Stops every
// INTERIOR_FLOOR_HEIGHT (4 m) from G to the top floor at y 84
// (inside the crown), each with a real floor plate + room, with the
// executive desk and the BIG RED BUTTON. Local +z = street door.
// Surfaces reuse the delivered brz lobby/lab wraps as prompt ids;
// tint carries the read until/unless catalog rows land.
export function umbrellaLayout(buildingId) {
  const cityKey = cityForUmbrellaInterior(buildingId);
  if (!cityKey) return null;
  const shell = measureInteriorShell(buildingId);
  const hw = shell.iw / 2; // 13.5
  const hd = shell.id / 2;
  const topY = UMBRELLA_TOP_FLOOR_Y;
  const ceilY = topY + 4; // top-floor ceiling, inside the crown
  const exit = exitPortalFor(buildingId);
  const meshes = [];
  const stops = [];
  for (let y = 0; y <= topY; y += INTERIOR_FLOOR_HEIGHT) stops.push(y);
  const rooms = [
    { id: 'lobby', name: 'Umbrella lobby', y0: 0, y1: INTERIOR_FLOOR_HEIGHT, grand: true },
    ...stops.slice(1, -1).map((y, i) => ({
      id: `level-${y}`, name: `Umbrella floor ${i + 1}`, y0: y, y1: y + INTERIOR_FLOOR_HEIGHT,
    })),
    { id: 'top-floor', name: 'Top floor — executive office', y0: topY, y1: ceilY },
  ];
  const collisionBoxes = [];
  const groundSurfaces = [];
  const flights = [];
  const lights = [];
  const lifts = [];
  const addCollision = (b) => collisionBoxes.push({ ...b });
  const addFloor = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'floor', b, tint, surface, promptId));
    groundSurfaces.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, y: b.maxY });
  };
  const addWall = (id, b, tint, surface, promptId) => {
    meshes.push(mesh(id, 'wall', b, tint, surface, promptId));
    addCollision(b);
  };
  const addProp = (id, b, tint, surface, promptId, solid = true) => {
    meshes.push(mesh(id, 'prop', b, tint, surface, promptId));
    if (solid) addCollision(b);
  };
  const WALL_TINT = '#3a3f46';
  const addCoreWall = (id, b) => addWall(id, b, WALL_TINT, 'lobby-walls', 'brz-building-lobby-walls');

  // CORE — 8x8 centre, lift + stairs serving every floor G..top.
  const ch = 4;
  buildCore({
    stops,
    core: { x0: -ch, x1: ch, z0: -ch, z1: ch },
    stairShaft: { x0: -ch, x1: -1.4, z0: -ch + 0.5, z1: ch - 0.5 },
    liftShaft: { minX: -0.4, maxX: ch - 0.15, minZ: -ch + 0.4, maxZ: ch - 0.4 },
    car: { w: 2.4, d: 2.6, h: 2.6 },
    liftId: `${buildingId}-lift`,
    wallSurface: 'lobby-walls',
    wallPromptId: 'brz-building-lobby-walls',
    wallTint: WALL_TINT,
    landingSurface: 'stair-iron',
    landingPromptId: 'kit-stair-iron-worn.jpg',
    landingTint: '#5a5a5a',
  }, { meshes, collisionBoxes, groundSurfaces, flights, lifts, addCoreWall, addFloor });

  // FLOORS around the core: lobby, top floor; ceilings over both.
  const floorBands = (y0, y1) => [
    boxOf(-hw, hw, y0, y1, -hd, -ch),
    boxOf(-hw, hw, y0, y1, ch, hd),
    boxOf(-hw, -ch, y0, y1, -ch, ch),
    boxOf(ch, hw, y0, y1, -ch, ch),
  ];
  floorBands(-0.2, 0).forEach((b, i) => {
    addFloor(`lobby-floor-${i}`, b, '#2c2f36', 'lobby-floor', 'brz-building-lobby-floor');
  });
  // Every intermediate floor: a real plate around the core (its
  // underside is the ceiling of the floor below).
  for (const y of stops.slice(1, -1)) {
    floorBands(y - 0.2, y).forEach((b, i) => {
      addFloor(`level-floor-${y}-${i}`, b, '#2e3138', 'lab-floor', 'brz-building-lab-floor');
    });
    // Lab benches alternating sides so no floor reads as empty mass.
    const side = (y / INTERIOR_FLOOR_HEIGHT) % 2 === 0 ? -1 : 1;
    addProp(`level-bench-${y}-a`, box(side * 9.5, y + 0.5, -8.5, 4.6, 1, 1.5), '#454a52', 'lab-walls', 'brz-building-lab-walls');
    addProp(`level-bench-${y}-b`, box(-side * 9.5, y + 0.5, 8.5, 4.6, 1, 1.5), '#454a52', 'lab-walls', 'brz-building-lab-walls');
  }
  floorBands(topY - 0.2, topY).forEach((b, i) => {
    addFloor(`top-floor-${i}`, b, '#33302c', 'lab-floor', 'brz-building-lab-floor');
  });
  floorBands(ceilY, ceilY + 0.2).forEach((b, i) => {
    meshes.push(mesh(`top-ceiling-${i}`, 'ceiling', b, '#24272e', 'lab-walls', 'brz-building-lab-walls'));
  });

  // OUTER LINERS full height; south (+z, street door) split around
  // the exit gap (the way in and the escape out).
  const linerY = ceilY + 0.2;
  addWall('liner-north', box(0, linerY / 2, -(hd - 0.1), hw * 2, linerY, 0.2),
    WALL_TINT, 'lobby-walls', 'brz-building-lobby-walls');
  addWall('liner-east', box(hw - 0.1, linerY / 2, 0, 0.2, linerY, hd * 2),
    WALL_TINT, 'lab-walls', 'brz-building-lab-walls');
  addWall('liner-west', box(-(hw - 0.1), linerY / 2, 0, 0.2, linerY, hd * 2),
    WALL_TINT, 'lab-walls', 'brz-building-lab-walls');
  const gapHalf = PORTAL_WIDTH / 2;
  addWall('liner-south-w', box(-(gapHalf + (hw - gapHalf) / 2), linerY / 2, hd - 0.1,
    hw - gapHalf, linerY, 0.2), WALL_TINT, 'lobby-walls', 'brz-building-lobby-walls');
  addWall('liner-south-e', box(gapHalf + (hw - gapHalf) / 2, linerY / 2, hd - 0.1,
    hw - gapHalf, linerY, 0.2), WALL_TINT, 'lobby-walls', 'brz-building-lobby-walls');
  addWall('liner-south-lintel', box(0, (PORTAL_HEIGHT + linerY) / 2, hd - 0.1,
    PORTAL_WIDTH, linerY - PORTAL_HEIGHT, 0.2),
    WALL_TINT, 'lobby-walls', 'brz-building-lobby-walls');

  // LOBBY dressing: security desk + benches + the mark on the far wall.
  addProp('security-desk', box(8.5, 0.55, 8.5, 4.2, 1.1, 1.4), '#4a4238', 'lobby-walls', 'brz-building-lobby-walls');
  addProp('lobby-bench-w', box(-9.5, 0.35, 6, 3.4, 0.7, 1.1), '#3c4048', 'lobby-walls', 'brz-building-lobby-walls');
  addProp('lobby-bench-e', box(9.5, 0.35, -6, 3.4, 0.7, 1.1), '#3c4048', 'lobby-walls', 'brz-building-lobby-walls');
  addProp('lobby-mark', box(0, 2, -(hd - 0.35), 3.2, 3.2, 0.12), '#8e1f26',
    'umbrella-mark', 'brz-building-umbrella-mark', false);
  addProp('lab-bench-w', box(-9.5, 0.5, -8.5, 4.6, 1, 1.5), '#454a52', 'lab-walls', 'brz-building-lab-walls');
  addProp('lab-bench-e', box(9.5, 0.5, 8.5, 4.6, 1, 1.5), '#454a52', 'lab-walls', 'brz-building-lab-walls');

  // TOP FLOOR: the executive desk against the far wall, the BIG RED
  // BUTTON on it, chair behind, mark above, side cabinets.
  addProp('executive-desk', box(UMBRELLA_DESK.x, topY + 0.55, UMBRELLA_DESK.z, 4.6, 1.1, 1.9),
    '#2e2620', 'lab-walls', 'brz-building-lab-walls');
  addProp('red-button-base', box(UMBRELLA_DESK.x, topY + 1.16, UMBRELLA_DESK.z, 1.05, 0.12, 1.05),
    '#1c1c20', 'spawn-dark', 'brz-building-spawn-dark', false);
  addProp('big-red-button', box(UMBRELLA_DESK.x, topY + 1.34, UMBRELLA_DESK.z, 0.78, 0.24, 0.78),
    '#ff2a1e', 'umbrella-mark', 'brz-building-umbrella-mark', false);
  addProp('executive-chair', box(0, topY + 0.55, UMBRELLA_DESK.z - 1.9, 1.1, 1.1, 1),
    '#26262c', 'lab-walls', 'brz-building-lab-walls');
  addProp('top-mark', box(0, topY + 2.9, -(hd - 0.35), 4.4, 4.4, 0.12), '#8e1f26',
    'umbrella-mark', 'brz-building-umbrella-mark', false);
  addProp('cabinet-w', box(-10.5, topY + 1.1, -6, 2.2, 2.2, 5), '#3c4048', 'lab-walls', 'brz-building-lab-walls');
  addProp('cabinet-e', box(10.5, topY + 1.1, -6, 2.2, 2.2, 5), '#3c4048', 'lab-walls', 'brz-building-lab-walls');
  addProp('top-bench-w', box(-9, topY + 0.35, 8, 3.6, 0.7, 1.1), '#3c4048', 'lab-walls', 'brz-building-lab-walls');
  addProp('top-bench-e', box(9, topY + 0.35, 8, 3.6, 0.7, 1.1), '#3c4048', 'lab-walls', 'brz-building-lab-walls');

  lights.push(
    { id: 'lobby-light', x: 0, y: 7, z: 7, color: '#ffd9d9', zone: 'lobby', intensity: 160 },
    { id: 'lobby-light-2', x: 0, y: 3, z: -8, color: '#ffb3ab', zone: 'lobby' },
    { id: 'top-light', x: 0, y: topY + 3.4, z: -4, color: '#ffd9d9', zone: 'top-floor', intensity: 160 },
    { id: 'top-light-2', x: 0, y: topY + 2.5, z: 8, color: '#ffb3ab', zone: 'top-floor' },
    { id: 'core-light', x: 0, y: topY / 2, z: 0, color: '#c9d4e8', zone: 'core', shaft: true },
    ...stops.slice(1, -1).map((y) => ({
      id: `level-light-${y}`, x: 0, y: y + 3, z: 8, color: '#ffd9d9', zone: `level-${y}`,
    })),
  );

  return {
    buildingId,
    shell,
    rooms,
    meshes,
    flights,
    lifts,
    lights,
    collisionBoxes,
    groundSurfaces,
    exitPortal: exit,
    spots: {
      desk: { x: UMBRELLA_DESK.x, z: UMBRELLA_DESK.z, y: topY, name: 'Executive desk — big red button' },
      archways: [],
    },
    grandHeight: INTERIOR_FLOOR_HEIGHT,
    coreHalf: ch,
    umbrella: { city: cityKey, topFloorY: topY, desk: { ...UMBRELLA_DESK } },
  };
}

export function interiorLayout(buildingId) {
  let layout = null;
  if (buildingId === 'tyrell-hq') layout = tyrellLayout();
  else if (buildingId === 'teal-city-b100') layout = bradburyLayout();
  else if (buildingId === 'wallace-hq') layout = wallaceLayout();
  else if (buildingId === 'gold-city-b99') layout = kLayout();
  else if (buildingId === 'gold-city-b49') layout = lapdLayout();
  else if (buildingId === 'orange-city-b63') layout = vegasLayout();
  else if (buildingId === 'ana-stelline-lab') layout = vaultLayout();
  else if (cityForUmbrellaInterior(buildingId)) layout = umbrellaLayout(buildingId);
  else if (NAMED_PHASE4[buildingId]) layout = namedLayout(buildingId);
  else if (buildingId.startsWith('ruin-')) {
    const ruin = ruinById(buildingId);
    if (ruin) layout = ruinLayout(ruin);
  }
  else return null;
  // Delivered graphics light up: each mesh wears its plan row's
  // catalogId (matched on promptId, exact — a surface name alone is
  // ambiguous: 'stair' is bespoke for the Bradbury, kit for the
  // generic stair). The scene textures a mesh only when catalogId is
  // set; pending surfaces keep their plain tint (no placeholder wraps).
  const planRows = [
    ...(WRAP_PLAN[buildingId] || []),
    // The creche is a room inside Wallace HQ; its wrap plan rows live
    // under its designation key (wallace-hq-creche), so Wallace's
    // layout resolves them too.
    ...(buildingId === 'wallace-hq' ? (WRAP_PLAN['wallace-hq-creche'] || []) : []),
    ...SHARED_KIT_PLAN,
  ];
  const byPrompt = new Map(planRows.filter((r) => r.catalogId).map((r) => [r.promptId, r.catalogId]));
  for (const m of layout.meshes) {
    if (m.promptId && byPrompt.has(m.promptId)) m.catalogId = byPrompt.get(m.promptId);
  }
  // Every wall/column mesh is solid to the walker (outer liners included
  // — the walker stops at the liner's inner face, never inside the wall).
  const seen = new Set(layout.collisionBoxes.map((b) => JSON.stringify(b)));
  for (const m of layout.meshes) {
    if (m.kind !== 'wall' && m.kind !== 'column') continue;
    const key = JSON.stringify(m.box);
    if (!seen.has(key)) {
      seen.add(key);
      layout.collisionBoxes.push({ ...m.box });
    }
  }
  return layout;
}

// --- interior movement (pure) -----------------------------------------------
// Ground height at (x, z) for a walker whose feet are at y: the highest
// walkable surface (slab, stair flight, or lift car floor) within
// 0.6 m below / 0.3 m above the feet. Returns null over a void (fall).
export function groundYAt(x, z, y, layout, dynamic = {}) {
  let best = null;
  for (const s of layout.groundSurfaces) {
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      if (s.y <= y + 0.3 && s.y >= y - 0.6) {
        if (best === null || s.y > best) best = s.y;
      }
    }
  }
  for (const f of layout.flights) {
    const inX = x >= Math.min(f.x0, f.x1) && x <= Math.max(f.x0, f.x1);
    const inZ = z >= Math.min(f.z0, f.z1) && z <= Math.max(f.z0, f.z1);
    if (!inX || !inZ) continue;
    let t = 0;
    if (f.axis === 'z') {
      const span = f.z1 - f.z0;
      t = span === 0 ? 0 : (z - f.z0) / span;
    } else {
      const span = f.x1 - f.x0;
      t = span === 0 ? 0 : (x - f.x0) / span;
    }
    if (t < 0 || t > 1) continue;
    const fy = f.y0 + (f.y1 - f.y0) * t;
    if (fy <= y + 0.3 && fy >= y - 0.6) {
      if (best === null || fy > best) best = fy;
    }
  }
  for (const car of dynamic.liftCars || []) {
    if (x >= car.minX && x <= car.maxX && z >= car.minZ && z <= car.maxZ) {
      // Wider window than static floors: a riding car moves up to
      // ~0.35 m/frame at peak ride speed — the static +0.3 snap
      // dropped the rider mid-ride (top floor never showed).
      if (car.y <= y + 1.2 && car.y >= y - 1.2) {
        if (best === null || car.y > best) best = car.y;
      }
    }
  }
  return best;
}

// 2D push-out against interior wall boxes whose y-range contains the walker.
export function collideInteriorBoxes(x, z, y, boxes, bodyR = 0.4) {
  let px = x;
  let pz = z;
  for (const b of boxes) {
    // A wall whose top is exactly at the walker's feet (or whose bottom is
    // exactly at their head) does not overlap the body — touching is not
    // colliding, so a core-wall band ending at y=0 never blocks feet at y=0.
    // The 0.002 EPS covers float noise when the walker stands exactly on a
    // level that is also a wall top (e.g. the L2 room wall top at y=12
    // under the L3 walkway).
    if (y + 1.7 <= b.minY + 0.002 || y >= b.maxY - 0.002) continue;
    const cx = (b.minX + b.maxX) / 2;
    const cz = (b.minZ + b.maxZ) / 2;
    const hx = (b.maxX - b.minX) / 2 + bodyR;
    const hz = (b.maxZ - b.minZ) / 2 + bodyR;
    const dx = px - cx;
    const dz = pz - cz;
    if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
      const ox = hx - Math.abs(dx);
      const oz = hz - Math.abs(dz);
      if (ox < oz) px = cx + Math.sign(dx || 1) * hx;
      else pz = cz + Math.sign(dz || 1) * hz;
    }
  }
  return { x: px, z: pz };
}

// One interior step: move in local-frame XZ, resolve walls, resolve ground.
// pos: {x, z, y, vy}; move: {fx, fz} unit-ish direction * speed already
// applied by the caller (dx, dz in metres). Returns the new pos.
// Falls when there is no ground (no barriers — a balcony edge is a drop).
export function stepInterior(pos, dx, dz, layout, dynamic = {}) {
  const shell = layout.shell;
  // Sealed-pocket interiors (Phase 2+) clamp to the pocket, not the
  // shell: a cone ruin's shell half is its base radius, but the
  // walkable pocket is the inscribed square.
  const halfX = shell.pocket
    ? shell.iw / 2
    : (shell.kind === 'tiers' ? shell.tiers[0].w : shell.w) / 2 - INTERIOR_FIT_MARGIN;
  const halfZ = shell.pocket
    ? shell.id / 2
    : (shell.kind === 'tiers' ? shell.tiers[0].d : shell.d) / 2 - INTERIOR_FIT_MARGIN;
  let nx = pos.x + dx;
  let nz = pos.z + dz;
  // Hard clamp to the shell (backstop — walls normally catch the walker).
  nx = Math.max(-halfX, Math.min(halfX, nx));
  nz = Math.max(-halfZ, Math.min(halfZ, nz));
  // Lift doors (dynamic): a cage/lift gate is solid whenever its car is
  // not at that stop — the walker cannot step into an empty shaft.
  const boxes = dynamic.liftDoors
    ? [...layout.collisionBoxes, ...dynamic.liftDoors]
    : layout.collisionBoxes;
  const resolved = collideInteriorBoxes(nx, nz, pos.y, boxes);
  nx = resolved.x;
  nz = resolved.z;
  const ground = groundYAt(nx, nz, pos.y, layout, dynamic);
  let ny = pos.y;
  let vy = pos.vy || 0;
  let grounded = false;
  if (ground !== null) {
    ny = ground;
    vy = 0;
    grounded = true;
  } else {
    vy -= 22 * 0.016;
    ny = pos.y + vy * 0.016;
    // Never fall below the deepest built floor.
    const floor = Math.min(...layout.groundSurfaces.map((s) => s.y));
    if (ny < floor) { ny = floor; vy = 0; grounded = true; }
  }
  return { x: nx, z: nz, y: ny, vy, grounded };
}

// --- fit gate (PLAN §2) -----------------------------------------------------
// A mesh fits when (a) its y-range lies inside the shell's full height
// with INTERIOR_FIT_MARGIN at the true outer faces (pyramid top, bottom
// of the sub-terrain) and (b) for every y-slice of it (split at tier
// boundaries), its XZ footprint lies inside that tier's cross-section
// with the margin. The y=0 ground plane is an interior seam between the
// above-ground box and the sub-terrain box, not an outer wall — a floor
// slab straddling it is inside the union, and the slice test proves it.
const FIT_EPS = 1e-9;

function splitBoxAt(b, cuts) {
  let pieces = [b];
  for (const c of cuts) {
    const next = [];
    for (const p of pieces) {
      if (c.axis === 'y' && p.minY < c.at - FIT_EPS && p.maxY > c.at + FIT_EPS) {
        next.push({ ...p, maxY: c.at });
        next.push({ ...p, minY: c.at });
      } else {
        next.push(p);
      }
    }
    pieces = next;
  }
  return pieces;
}

export function fitCheck(buildingId) {
  const layout = interiorLayout(buildingId);
  if (!layout) return { ok: false, violations: [{ mesh: null, reason: 'no layout' }] };
  const boxes = interiorShellBoxes(buildingId);
  const yMin = Math.min(...boxes.map((b) => b.minY)) + INTERIOR_FIT_MARGIN;
  const yMax = Math.max(...boxes.map((b) => b.maxY)) - INTERIOR_FIT_MARGIN;
  const cuts = [...new Set(boxes.flatMap((b) => [b.minY, b.maxY]))].map((at) => ({ axis: 'y', at }));
  const items = layout.meshes.map((m) => ({ id: m.id, box: m.box }));
  layout.flights.forEach((f, i) => {
    items.push({
      id: `flight-${i}`,
      box: boxOf(
        Math.min(f.x0, f.x1), Math.max(f.x0, f.x1),
        Math.min(f.y0, f.y1), Math.max(f.y0, f.y1),
        Math.min(f.z0, f.z1), Math.max(f.z0, f.z1),
      ),
    });
  });
  const violations = [];
  for (const item of items) {
    if (item.box.minY < yMin - FIT_EPS || item.box.maxY > yMax + FIT_EPS) {
      violations.push({ mesh: item.id, box: item.box, reason: 'y-range outside shell' });
      continue;
    }
    const pieces = splitBoxAt(item.box, cuts);
    for (const piece of pieces) {
      const fits = boxes.some((sb) => (
        piece.minY >= sb.minY - FIT_EPS && piece.maxY <= sb.maxY + FIT_EPS
        && piece.minX >= sb.minX + INTERIOR_FIT_MARGIN - FIT_EPS
        && piece.maxX <= sb.maxX - INTERIOR_FIT_MARGIN + FIT_EPS
        && piece.minZ >= sb.minZ + INTERIOR_FIT_MARGIN - FIT_EPS
        && piece.maxZ <= sb.maxZ - INTERIOR_FIT_MARGIN + FIT_EPS
      ));
      if (!fits) violations.push({ mesh: item.id, box: piece });
    }
  }
  return { ok: violations.length === 0, violations };
}

// --- seal gate (PLAN §2, Phase 2/3) ------------------------------------------------
// Replaces the fit gate for Phase 2 buildings: the pocket is bigger than
// the shell (K's: 232 m of interior in a 38 m shell), so "inside the
// shell" cannot pass by design. The seal asserts instead:
//   (a) every mesh + flight lies inside the sealed pocket (interior
//       width/depth with 0.5 m margin on the pocket walls, y within the
//       pocket plus one slab thickness at the caps);
//   (b) no street-facing glass: Phase 2 interiors have NO windows at
//       all (no glass surface) — the live street can never show through
//       one. Lift glass (surface 'elevator') is inside the core, not a
//       window.
//   (c) the outer liners are solid except the single exit-portal gap:
//       sampled on a 1 m grid over each outer wall plane (at the liner
//       centre), every sample must be covered by a wall mesh — except
//       samples inside the exit gap rectangle, which must be UNCOVERED
//       (the way out). The entry liner is solid too (no gap): the walker
//       is placed inside on entry, so the entry wall needs no opening.
// A seal failure is a test failure, and a test failure blocks the push.
export function sealCheck(buildingId) {
  const layout = interiorLayout(buildingId);
  if (!layout) return { ok: false, violations: [{ mesh: null, reason: 'no layout' }], total: 1 };
  const shell = layout.shell;
  const pocket = shell.pocket;
  if (!pocket) return { ok: false, violations: [{ mesh: null, reason: 'no sealed pocket (Phase 1 building — use fitCheck)' }], total: 1 };
  const violations = [];
  let total = 0;
  const hw = shell.iw / 2;
  const hd = shell.id / 2;
  // (a) pocket containment.
  const items = layout.meshes.map((m) => ({ id: m.id, box: m.box }));
  layout.flights.forEach((f, i) => {
    items.push({
      id: `flight-${i}`,
      box: boxOf(
        Math.min(f.x0, f.x1), Math.max(f.x0, f.x1),
        Math.min(f.y0, f.y1), Math.max(f.y0, f.y1),
        Math.min(f.z0, f.z1), Math.max(f.z0, f.z1),
      ),
    });
  });
  for (const item of items) {
    const b = item.box;
    if (
      b.minX < -hw - FIT_EPS || b.maxX > hw + FIT_EPS
      || b.minZ < -hd - FIT_EPS || b.maxZ > hd + FIT_EPS
      || b.minY < pocket.yMin - 0.2 - FIT_EPS || b.maxY > pocket.yMax + 0.2 + FIT_EPS
    ) {
      total += 1;
      if (violations.length < 20) violations.push({ mesh: item.id, box: b, reason: 'outside the sealed pocket' });
    }
  }
  // (b) no street-facing glass.
  const streetGlass = layout.meshes.filter((m) => m.kind === 'glass' && m.surface === 'glass');
  for (const m of streetGlass) {
    total += 1;
    if (violations.length < 20) violations.push({ mesh: m.id, reason: 'street-facing glass in a sealed interior' });
  }
  // (c) liner coverage, sampled on a 1 m grid at the liner centre plane.
  // The exit gap is the only allowed hole: 3 m wide, gapHeight tall,
  // centred on the exit portal.
  const exit = layout.exitPortal;
  // Ruin breaks (Phase 4, design §5): a declared hole in the liner
  // where the structure failed. Samples inside a break are skipped —
  // the break is open by design, and the probe asserts it shows the
  // real outside world, not a void. The break is still BLOCKED to the
  // walker (rubble collision in the layout, Q13 open).
  const breaks = layout.breaks || [];
  const inBreak = (x, y, z) => breaks.some((br) => {
    if (y < br.y0 || y > br.y1) return false;
    if (br.axis === 'x') {
      return Math.sign(x) === br.side && Math.abs(Math.abs(x) - hw) < 1
        && z >= br.along0 && z <= br.along1;
    }
    return Math.sign(z) === br.side && Math.abs(Math.abs(z) - hd) < 1
      && x >= br.along0 && x <= br.along1;
  });
  const walls = layout.meshes.filter((m) => m.kind === 'wall');
  const covered = (x, y, z) => walls.some((m) => (
    x >= m.box.minX - FIT_EPS && x <= m.box.maxX + FIT_EPS
    && y >= m.box.minY - FIT_EPS && y <= m.box.maxY + FIT_EPS
    && z >= m.box.minZ - FIT_EPS && z <= m.box.maxZ + FIT_EPS
  ));
  const inExitGap = (x, y, z) => {
    if (!exit) return false;
    const gapH = exit.gapHeight || PORTAL_HEIGHT;
    if (y < exit.localY || y > exit.localY + gapH) return false;
    if (exit.axis === 'x') {
      // The gap is on ONE side only (the exit wall) — the opposite wall
      // at the same |x| is solid and must stay covered.
      return Math.sign(x) === Math.sign(exit.localX)
        && Math.abs(z - exit.localZ) <= PORTAL_WIDTH / 2
        && Math.abs(Math.abs(x) - hw) < 1;
    }
    return Math.sign(z) === Math.sign(exit.localZ)
      && Math.abs(x - exit.localX) <= PORTAL_WIDTH / 2
      && Math.abs(Math.abs(z) - hd) < 1;
  };
  const step = 1.0;
  outer: for (let y = pocket.yMin + 0.25; y <= pocket.yMax - 0.25; y += step) {
    for (let a = -hw + 0.25; a <= hw - 0.25; a += step) {
      // North/south walls (z = +/-(hd - 0.1)); east/west walls (x = +/-(hw - 0.1)).
      // The a-range runs on the wider axis; on the narrow axis the
      // samples past the wall end still land on the liner plane only
      // when inside the wall — the liner spans the full width, so a
      // sample past a short wall's end is still a liner sample.
      for (const [x, z] of [[a, -(hd - 0.1)], [a, hd - 0.1], [-(hw - 0.1), a], [hw - 0.1, a]]) {
        if (Math.abs(x) > hw + 0.01 || Math.abs(z) > hd + 0.01) continue;
        if (inBreak(x, y, z)) continue; // a declared ruin break: open by design (§5)
        if (inExitGap(x, y, z)) {
          if (covered(x, y, z)) {
            total += 1;
            if (violations.length < 20) violations.push({ mesh: null, reason: `exit gap covered at (${x}, ${y}, ${z})` });
          }
        } else if (!covered(x, y, z)) {
          total += 1;
          if (violations.length < 20) violations.push({ mesh: null, reason: `liner hole at (${x}, ${y}, ${z})` });
        }
        if (total > 1000) break outer; // decisively failed; no need to count the flood
      }
    }
  }
  return { ok: total === 0, violations, total };
}

// --- lights (PLAN §6/§7, §14) -----------------------------------------------
// Zone-gated: only slots within INTERIOR_LIGHT_REACH_M of the walker stay
// on, capped at INTERIOR_MAX_POINT_LIGHTS. Emissive materials do the rest.
// A light under the walker's feet never counts: the floor is solid, so
// it can never light the walker — but by distance alone it used to
// outrank the walker's own room lights (the vault light sat d1.5 under
// the hall centre while the hall gold sat d23+, and the hall read black).
// Exception: a shaft light (an open vertical space — the Tyrell core)
// serves the whole shaft, above and below.
export function activeInteriorLights(layout, walker, maxLights = INTERIOR_MAX_POINT_LIGHTS) {
  const scored = layout.lights
    .map((l) => ({ ...l, d: Math.hypot(l.x - walker.x, l.y - walker.y, l.z - walker.z) }))
    .filter((l) => l.shaft || l.y >= (walker.y ?? 0) - 0.5)
    .filter((l) => l.d <= INTERIOR_LIGHT_REACH_M)
    .sort((a, b) => a.d - b.d);
  return scored.slice(0, maxLights);
}

// --- wrap plan (graphics-plan.md) -------------------------------------------
// Every surface names its prompt id (from the prompt pack PDF — reused,
// not rewritten) and its catalog id (null until the graphic arrives).
// status: 'catalog' (wears the catalog graphic now) | 'pending' (the
// other Muse still owes it; the surface wears its plain tint meanwhile).
export const WRAP_PLAN = {
  'tyrell-hq': [
    { surface: 'hall-wall', promptId: 'tyrell-hall-wall-black-marble.jpg', catalogId: 'tyrell-hall-wall-black-marble', status: 'delivered' },
    { surface: 'hall-floor', promptId: 'tyrell-hall-floor-black-marble.jpg', catalogId: 'tyrell-hall-floor-black-marble', status: 'delivered' },
    { surface: 'hall-ceiling', promptId: 'tyrell-hall-ceiling.jpg', catalogId: 'tyrell-hall-ceiling', status: 'delivered' },
    { surface: 'column', promptId: 'tyrell-column-wrap.jpg', catalogId: 'tyrell-column-wrap', status: 'delivered' },
    { surface: 'chamber-wall', promptId: 'tyrell-chamber-wall.jpg', catalogId: 'tyrell-chamber-wall', status: 'delivered' },
    { surface: 'chamber-floor', promptId: 'tyrell-chamber-floor.jpg', catalogId: 'tyrell-chamber-floor', status: 'delivered' },
    { surface: 'corridor-wall', promptId: 'tyrell-corridor-wall.jpg', catalogId: 'tyrell-corridor-wall', status: 'delivered' },
    { surface: 'bedchamber-wall', promptId: 'tyrell-bedchamber-wall.jpg', catalogId: 'tyrell-bedchamber-wall', status: 'delivered' },
    { surface: 'bedchamber-floor', promptId: 'tyrell-bedchamber-floor.jpg', catalogId: 'tyrell-bedchamber-floor', status: 'delivered' },
  ],
  'teal-city-b100': [
    { surface: 'court-floor', promptId: 'bradbury-court-floor-tile.jpg', catalogId: 'bradbury-court-floor-tile', status: 'delivered' },
    { surface: 'court-wall', promptId: 'bradbury-court-wall-glazed-brick.jpg', catalogId: 'bradbury-court-wall-glazed-brick', status: 'delivered' },
    { surface: 'stair', promptId: 'bradbury-stair-marble.jpg', catalogId: 'bradbury-stair-marble', status: 'delivered' },
    { surface: 'ironwork', promptId: 'bradbury-ironwork.jpg', catalogId: 'bradbury-ironwork', status: 'delivered' },
    { surface: 'balcony', promptId: 'bradbury-balcony-iron.jpg', catalogId: 'bradbury-balcony-iron', status: 'delivered' },
    { surface: 'sebastian-wall', promptId: 'bradbury-sebastian-wall.jpg', catalogId: 'bradbury-sebastian-wall', status: 'delivered' },
    { surface: 'sebastian-floor', promptId: 'bradbury-sebastian-floor.jpg', catalogId: 'bradbury-sebastian-floor', status: 'delivered' },
    { surface: 'lift-cage', promptId: 'bradbury-lift-cage.jpg', catalogId: 'bradbury-lift-cage', status: 'delivered' },
    { surface: 'oak', promptId: 'bradbury-oak.jpg', catalogId: 'bradbury-oak', status: 'delivered' },
  ],
  // Phase 2 (Dec 7, 2026): Wallace HQ + K's apartment. All 16 graphics
  // delivered + registered in the 55 round (catalog 322) — no pending rows.
  'wallace-hq': [
    { surface: 'chamber-wall', promptId: 'wallace-chamber-wall-wood.jpg', catalogId: 'wallace-chamber-wall-wood', status: 'delivered' },
    { surface: 'chamber-floor', promptId: 'wallace-chamber-floor-stone.jpg', catalogId: 'wallace-chamber-floor-stone', status: 'delivered' },
    { surface: 'chamber-ceiling', promptId: 'wallace-chamber-ceiling.jpg', catalogId: 'wallace-chamber-ceiling', status: 'delivered' },
    { surface: 'nightingale-floor', promptId: 'wallace-nightingale-floor.jpg', catalogId: 'wallace-nightingale-floor', status: 'delivered' },
    { surface: 'pool', promptId: 'wallace-pool-water.jpg', catalogId: 'wallace-pool-water', status: 'delivered' },
    { surface: 'archive-wall', promptId: 'wallace-archive-cabinet-wall.jpg', catalogId: 'wallace-archive-cabinet-wall', status: 'delivered' },
    { surface: 'luv-office-wall', promptId: 'wallace-luv-office-wall.jpg', catalogId: 'wallace-luv-office-wall', status: 'delivered' },
    { surface: 'reception-wall', promptId: 'wallace-reception-wall.jpg', catalogId: 'wallace-reception-wall', status: 'delivered' },
  ],
  'gold-city-b99': [
    { surface: 'flat-wall', promptId: 'k-flat-wall-prefab.jpg', catalogId: 'k-flat-wall-prefab', status: 'delivered' },
    { surface: 'flat-floor', promptId: 'k-flat-floor-prefab.jpg', catalogId: 'k-flat-floor-prefab', status: 'delivered' },
    { surface: 'flat-ceiling', promptId: 'k-flat-ceiling.jpg', catalogId: 'k-flat-ceiling', status: 'delivered' },
    { surface: 'flat-tile-falling', promptId: 'k-flat-tile-falling.jpg', catalogId: 'k-flat-tile-falling', status: 'delivered' },
    { surface: 'kitchen-wall-ennis', promptId: 'k-kitchen-wall-ennis.jpg', catalogId: 'k-kitchen-wall-ennis', status: 'delivered' },
    { surface: 'ceiling-joi-projector', promptId: 'k-ceiling-joi-projector.jpg', catalogId: 'k-ceiling-joi-projector', status: 'delivered' },
    { surface: 'bed-area', promptId: 'k-bed-area.jpg', catalogId: 'k-bed-area', status: 'delivered' },
    { surface: 'bathroom-tile', promptId: 'k-bathroom-tile.jpg', catalogId: 'k-bathroom-tile', status: 'delivered' },
  ],
  // Phase 3 (Dec 8, 2026): LAPD HQ 2099 + Las Vegas casino hotel. All
  // 20 graphics delivered + registered in the 55 round (catalog 322) —
  // no pending rows.
  'gold-city-b49': [
    { surface: 'cabinet-wall', promptId: 'lapd2099-cabinet-wall.jpg', catalogId: 'lapd2099-cabinet-wall', status: 'delivered' },
    { surface: 'intake-wall', promptId: 'lapd2099-intake-wall.jpg', catalogId: 'lapd2099-intake-wall', status: 'delivered' },
    { surface: 'testroom-wall', promptId: 'lapd2099-testroom-wall.jpg', catalogId: 'lapd2099-testroom-wall', status: 'delivered' },
    { surface: 'comms-wall', promptId: 'lapd2099-comms-wall.jpg', catalogId: 'lapd2099-comms-wall', status: 'delivered' },
    { surface: 'corridor-wall', promptId: 'lapd2099-corridor-wall.jpg', catalogId: 'lapd2099-corridor-wall', status: 'delivered' },
    { surface: 'cabinet-floor', promptId: 'lapd2099-cabinet-floor.jpg', catalogId: 'lapd2099-cabinet-floor', status: 'delivered' },
    { surface: 'platform', promptId: 'lapd2099-platform.jpg', catalogId: 'lapd2099-platform', status: 'delivered' },
    { surface: 'bullpen-floor', promptId: 'lapd2099-bullpen-floor.jpg', catalogId: 'lapd2099-bullpen-floor', status: 'delivered' },
    { surface: 'ceiling-grate', promptId: 'lapd2099-ceiling-grate.jpg', catalogId: 'lapd2099-ceiling-grate', status: 'delivered' },
    { surface: 'desk-gadget', promptId: 'lapd2099-desk-gadget.jpg', catalogId: 'lapd2099-desk-gadget', status: 'delivered' },
  ],
  'orange-city-b63': [
    { surface: 'lobby-wall', promptId: 'vegas-lobby-wall.jpg', catalogId: 'vegas-lobby-wall', status: 'delivered' },
    { surface: 'deckard-room-wall', promptId: 'vegas-deckard-room-wall.jpg', catalogId: 'vegas-deckard-room-wall', status: 'delivered' },
    { surface: 'corridor-tripwire', promptId: 'vegas-corridor-tripwire.jpg', catalogId: 'vegas-corridor-tripwire', status: 'delivered' },
    { surface: 'amber-wall', promptId: 'vegas-amber-wall.jpg', catalogId: 'vegas-amber-wall', status: 'delivered' },
    { surface: 'lobby-floor', promptId: 'vegas-lobby-floor.jpg', catalogId: 'vegas-lobby-floor', status: 'delivered' },
    { surface: 'deckard-room-floor', promptId: 'vegas-deckard-room-floor.jpg', catalogId: 'vegas-deckard-room-floor', status: 'delivered' },
    { surface: 'showroom-ceiling', promptId: 'vegas-showroom-ceiling.jpg', catalogId: 'vegas-showroom-ceiling', status: 'delivered' },
    { surface: 'casino-ceiling', promptId: 'vegas-casino-ceiling.jpg', catalogId: 'vegas-casino-ceiling', status: 'delivered' },
    { surface: 'stage-hologram', promptId: 'vegas-stage-hologram.jpg', catalogId: 'vegas-stage-hologram', status: 'delivered' },
    { surface: 'statue-base', promptId: 'vegas-statue-base.jpg', catalogId: 'vegas-statue-base', status: 'delivered' },
  ],
  // Phase 4 (Dec 9, 2026): the 11 named buildings. All 89 graphics
  // delivered + registered in this round (catalog 634) — no pending rows.
  // Surface names are the graphic id minus the building prefix; the
  // layout builder matches meshes to rows by promptId (exact), so the
  // surface name is the slot label, not the match key.
  // Deckard's Ennis apartment (teal-city-b47) — 8 graphics, teal-city-b47/
  'teal-city-b47': [
    { surface: 'ceiling-block', promptId: 'ennis-ceiling-block.jpg', catalogId: 'ennis-ceiling-block', status: 'delivered' },
    { surface: 'floor-dark-stone', promptId: 'ennis-floor-dark-stone.jpg', catalogId: 'ennis-floor-dark-stone', status: 'delivered' },
    { surface: 'piano', promptId: 'ennis-piano.jpg', catalogId: 'ennis-piano', status: 'delivered' },
    { surface: 'photographs-wall', promptId: 'ennis-photographs-wall.jpg', catalogId: 'ennis-photographs-wall', status: 'delivered' },
    { surface: 'balcony-street', promptId: 'ennis-balcony-street.jpg', catalogId: 'ennis-balcony-street', status: 'delivered' },
    { surface: 'gadgets-shelf', promptId: 'ennis-gadgets-shelf.jpg', catalogId: 'ennis-gadgets-shelf', status: 'delivered' },
    { surface: 'vintage-furniture', promptId: 'ennis-vintage-furniture.jpg', catalogId: 'ennis-vintage-furniture', status: 'delivered' },
    { surface: 'window-rain', promptId: 'ennis-window-rain.jpg', catalogId: 'ennis-window-rain', status: 'delivered' },
  ],
  // LAPD HQ 1982 (teal-city-b89) — 9 graphics, teal-city-b89/
  'teal-city-b89': [
    { surface: 'hall-wall-marble', promptId: 'lapd1982-hall-wall-marble.jpg', catalogId: 'lapd1982-hall-wall-marble', status: 'delivered' },
    { surface: 'hall-floor-marble', promptId: 'lapd1982-hall-floor-marble.jpg', catalogId: 'lapd1982-hall-floor-marble', status: 'delivered' },
    { surface: 'hall-ceiling-tile', promptId: 'lapd1982-hall-ceiling-tile.jpg', catalogId: 'lapd1982-hall-ceiling-tile', status: 'delivered' },
    { surface: 'chandelier', promptId: 'lapd1982-chandelier.jpg', catalogId: 'lapd1982-chandelier', status: 'delivered' },
    { surface: 'bryant-office', promptId: 'lapd1982-bryant-office.jpg', catalogId: 'lapd1982-bryant-office', status: 'delivered' },
    { surface: 'desk-row', promptId: 'lapd1982-desk-row.jpg', catalogId: 'lapd1982-desk-row', status: 'delivered' },
    { surface: 'arch-window', promptId: 'lapd1982-arch-window.jpg', catalogId: 'lapd1982-arch-window', status: 'delivered' },
    { surface: 'benches', promptId: 'lapd1982-benches.jpg', catalogId: 'lapd1982-benches', status: 'delivered' },
    { surface: 'grille', promptId: 'lapd1982-grille.jpg', catalogId: 'lapd1982-grille', status: 'delivered' },
  ],
  // LAPD HQ 2049 (gold-city-b87) — 9 graphics, gold-city-b87/
  'gold-city-b87': [
    { surface: 'joshi-office-wall', promptId: 'lapd2049-joshi-office-wall.jpg', catalogId: 'lapd2049-joshi-office-wall', status: 'delivered' },
    { surface: 'joshi-office-floor', promptId: 'lapd2049-joshi-office-floor.jpg', catalogId: 'lapd2049-joshi-office-floor', status: 'delivered' },
    { surface: 'morgue-wall', promptId: 'lapd2049-morgue-wall.jpg', catalogId: 'lapd2049-morgue-wall', status: 'delivered' },
    { surface: 'morgue-table', promptId: 'lapd2049-morgue-table.jpg', catalogId: 'lapd2049-morgue-table', status: 'delivered' },
    { surface: 'dna-bank', promptId: 'lapd2049-dna-bank.jpg', catalogId: 'lapd2049-dna-bank', status: 'delivered' },
    { surface: 'baseline-room', promptId: 'lapd2049-baseline-room.jpg', catalogId: 'lapd2049-baseline-room', status: 'delivered' },
    { surface: 'corridor-fluorescent', promptId: 'lapd2049-corridor-fluorescent.jpg', catalogId: 'lapd2049-corridor-fluorescent', status: 'delivered' },
    { surface: 'ceiling-fluorescent', promptId: 'lapd2049-ceiling-fluorescent.jpg', catalogId: 'lapd2049-ceiling-fluorescent', status: 'delivered' },
    { surface: 'office-desks', promptId: 'lapd2049-office-desks.jpg', catalogId: 'lapd2049-office-desks', status: 'delivered' },
  ],
  // The Orphanage (gold-city-b118) — 10 graphics, gold-city-b118/
  'gold-city-b118': [
    { surface: 'workhall-wall', promptId: 'orphanage-workhall-wall.jpg', catalogId: 'orphanage-workhall-wall', status: 'delivered' },
    { surface: 'workhall-floor', promptId: 'orphanage-workhall-floor.jpg', catalogId: 'orphanage-workhall-floor', status: 'delivered' },
    { surface: 'sorting-tables', promptId: 'orphanage-sorting-tables.jpg', catalogId: 'orphanage-sorting-tables', status: 'delivered' },
    { surface: 'ewaste-mountain', promptId: 'orphanage-ewaste-mountain.jpg', catalogId: 'orphanage-ewaste-mountain', status: 'delivered' },
    { surface: 'gantry', promptId: 'orphanage-gantry.jpg', catalogId: 'orphanage-gantry', status: 'delivered' },
    { surface: 'furnace-room', promptId: 'orphanage-furnace-room.jpg', catalogId: 'orphanage-furnace-room', status: 'delivered' },
    { surface: 'wooden-horse', promptId: 'orphanage-wooden-horse.jpg', catalogId: 'orphanage-wooden-horse', status: 'delivered' },
    { surface: 'ceiling-industrial', promptId: 'orphanage-ceiling-industrial.jpg', catalogId: 'orphanage-ceiling-industrial', status: 'delivered' },
    { surface: 'dormitory', promptId: 'orphanage-dormitory.jpg', catalogId: 'orphanage-dormitory', status: 'delivered' },
    { surface: 'window-grime', promptId: 'orphanage-window-grime.jpg', catalogId: 'orphanage-window-grime', status: 'delivered' },
  ],
  // Sapper's protein farm (gold-city-b7) — 8 graphics, gold-city-b7/
  'gold-city-b7': [
    { surface: 'farmhouse-wall', promptId: 'sapper-farmhouse-wall.jpg', catalogId: 'sapper-farmhouse-wall', status: 'delivered' },
    { surface: 'farmhouse-floor', promptId: 'sapper-farmhouse-floor.jpg', catalogId: 'sapper-farmhouse-floor', status: 'delivered' },
    { surface: 'stove', promptId: 'sapper-stove.jpg', catalogId: 'sapper-stove', status: 'delivered' },
    { surface: 'piano', promptId: 'sapper-piano.jpg', catalogId: 'sapper-piano', status: 'delivered' },
    { surface: 'sofa', promptId: 'sapper-sofa.jpg', catalogId: 'sapper-sofa', status: 'delivered' },
    { surface: 'greenhouse', promptId: 'sapper-greenhouse.jpg', catalogId: 'sapper-greenhouse', status: 'delivered' },
    { surface: 'garlic-flowers', promptId: 'sapper-garlic-flowers.jpg', catalogId: 'sapper-garlic-flowers', status: 'delivered' },
    { surface: 'ceiling-low', promptId: 'sapper-ceiling-low.jpg', catalogId: 'sapper-ceiling-low', status: 'delivered' },
  ],
  // Ana Stelline's memory lab (gold-city-b10) — 8 graphics, gold-city-b10/
  'gold-city-b10': [
    { surface: 'lab-wall', promptId: 'stelline-lab-wall.jpg', catalogId: 'stelline-lab-wall', status: 'delivered' },
    { surface: 'lab-floor', promptId: 'stelline-lab-floor.jpg', catalogId: 'stelline-lab-floor', status: 'delivered' },
    { surface: 'lab-ceiling', promptId: 'stelline-lab-ceiling.jpg', catalogId: 'stelline-lab-ceiling', status: 'delivered' },
    { surface: 'memory-machine', promptId: 'stelline-memory-machine.jpg', catalogId: 'stelline-memory-machine', status: 'delivered' },
    { surface: 'memory-orbs', promptId: 'stelline-memory-orbs.jpg', catalogId: 'stelline-memory-orbs', status: 'delivered' },
    { surface: 'ocean-window', promptId: 'stelline-ocean-window.jpg', catalogId: 'stelline-ocean-window', status: 'delivered' },
    { surface: 'workbench', promptId: 'stelline-workbench.jpg', catalogId: 'stelline-workbench', status: 'delivered' },
    { surface: 'corridor-sterile', promptId: 'stelline-corridor-sterile.jpg', catalogId: 'stelline-corridor-sterile', status: 'delivered' },
  ],
  // Wallace creche (wallace-hq-creche) — 5 graphics, wallace-hq/
  'wallace-hq-creche': [
    { surface: 'wall', promptId: 'wallace-creche-wall.jpg', catalogId: 'wallace-creche-wall', status: 'delivered' },
    { surface: 'floor', promptId: 'wallace-creche-floor.jpg', catalogId: 'wallace-creche-floor', status: 'delivered' },
    { surface: 'ceiling', promptId: 'wallace-creche-ceiling.jpg', catalogId: 'wallace-creche-ceiling', status: 'delivered' },
    { surface: 'birthing-table', promptId: 'wallace-creche-birthing-table.jpg', catalogId: 'wallace-creche-birthing-table', status: 'delivered' },
    { surface: 'lamp', promptId: 'wallace-creche-lamp.jpg', catalogId: 'wallace-creche-lamp', status: 'delivered' },
    { surface: 'glass', promptId: 'wallace-creche-glass.jpg', catalogId: 'wallace-creche-glass', status: 'delivered' },
    { surface: 'instruments', promptId: 'wallace-creche-instruments.jpg', catalogId: 'wallace-creche-instruments', status: 'delivered' },
  ],
  // Bebeto's apartment (gold-city-b63) — 8 graphics, gold-city-b63/
  'gold-city-b63': [
    { surface: 'wall-caribbean', promptId: 'bebeto-wall-caribbean.jpg', catalogId: 'bebeto-wall-caribbean', status: 'delivered' },
    { surface: 'floor', promptId: 'bebeto-floor.jpg', catalogId: 'bebeto-floor', status: 'delivered' },
    { surface: 'ceiling-dental', promptId: 'bebeto-ceiling-dental.jpg', catalogId: 'bebeto-ceiling-dental', status: 'delivered' },
    { surface: 'lamp-scarpa', promptId: 'bebeto-lamp-scarpa.jpg', catalogId: 'bebeto-lamp-scarpa', status: 'delivered' },
    { surface: 'window-glass', promptId: 'bebeto-window-glass.jpg', catalogId: 'bebeto-window-glass', status: 'delivered' },
    { surface: 'trinkets-wall', promptId: 'bebeto-trinkets-wall.jpg', catalogId: 'bebeto-trinkets-wall', status: 'delivered' },
    { surface: 'safehouse', promptId: 'bebeto-safehouse.jpg', catalogId: 'bebeto-safehouse', status: 'delivered' },
    { surface: 'kitchen', promptId: 'bebeto-kitchen.jpg', catalogId: 'bebeto-kitchen', status: 'delivered' },
  ],
  // Olwen's communal home (gold-city-b36) — 7 graphics, gold-city-b36/
  'gold-city-b36': [
    { surface: 'wall', promptId: 'olwen-wall.jpg', catalogId: 'olwen-wall', status: 'delivered' },
    { surface: 'floor', promptId: 'olwen-floor.jpg', catalogId: 'olwen-floor', status: 'delivered' },
    { surface: 'ceiling', promptId: 'olwen-ceiling.jpg', catalogId: 'olwen-ceiling', status: 'delivered' },
    { surface: 'kitchen', promptId: 'olwen-kitchen.jpg', catalogId: 'olwen-kitchen', status: 'delivered' },
    { surface: 'window', promptId: 'olwen-window.jpg', catalogId: 'olwen-window', status: 'delivered' },
    { surface: 'personal-shelves', promptId: 'olwen-personal-shelves.jpg', catalogId: 'olwen-personal-shelves', status: 'delivered' },
    { surface: 'entrance', promptId: 'olwen-entrance.jpg', catalogId: 'olwen-entrance', status: 'delivered' },
  ],
  // Taffey Lewis's Snake Pit (teal-city-b85) — 9 graphics, teal-city-b85/
  'teal-city-b85': [
    { surface: 'club-wall', promptId: 'snakepit-club-wall.jpg', catalogId: 'snakepit-club-wall', status: 'delivered' },
    { surface: 'club-floor', promptId: 'snakepit-club-floor.jpg', catalogId: 'snakepit-club-floor', status: 'delivered' },
    { surface: 'stage', promptId: 'snakepit-stage.jpg', catalogId: 'snakepit-stage', status: 'delivered' },
    { surface: 'dressing-room', promptId: 'snakepit-dressing-room.jpg', catalogId: 'snakepit-dressing-room', status: 'delivered' },
    { surface: 'arcade', promptId: 'snakepit-arcade.jpg', catalogId: 'snakepit-arcade', status: 'delivered' },
    { surface: 'shop-windows', promptId: 'snakepit-shop-windows.jpg', catalogId: 'snakepit-shop-windows', status: 'delivered' },
    { surface: 'bar', promptId: 'snakepit-bar.jpg', catalogId: 'snakepit-bar', status: 'delivered' },
    { surface: 'ceiling', promptId: 'snakepit-ceiling.jpg', catalogId: 'snakepit-ceiling', status: 'delivered' },
    { surface: 'booths', promptId: 'snakepit-booths.jpg', catalogId: 'snakepit-booths', status: 'delivered' },
  ],
  // Yukon Hotel room (teal-city-b87) — 8 graphics, teal-city-b87/
  'teal-city-b87': [
    { surface: 'room-wall', promptId: 'yukon-room-wall.jpg', catalogId: 'yukon-room-wall', status: 'delivered' },
    { surface: 'room-floor', promptId: 'yukon-room-floor.jpg', catalogId: 'yukon-room-floor', status: 'delivered' },
    { surface: 'bathtub', promptId: 'yukon-bathtub.jpg', catalogId: 'yukon-bathtub', status: 'delivered' },
    { surface: 'photographs', promptId: 'yukon-photographs.jpg', catalogId: 'yukon-photographs', status: 'delivered' },
    { surface: 'esper', promptId: 'yukon-esper.jpg', catalogId: 'yukon-esper', status: 'delivered' },
    { surface: 'bed', promptId: 'yukon-bed.jpg', catalogId: 'yukon-bed', status: 'delivered' },
    { surface: 'ceiling', promptId: 'yukon-ceiling.jpg', catalogId: 'yukon-ceiling', status: 'delivered' },
    { surface: 'window', promptId: 'yukon-window.jpg', catalogId: 'yukon-window', status: 'delivered' },
  ],
};

// Phase 4 (Dec 8, 2026): one WRAP_PLAN entry per ruin — rows from the
// design doc §3 table, all delivered (all 15 ruin graphics registered
// in catalog 322; no new graphics, no graphics Muse round).
for (const ruin of allRuins()) {
  const g = RUIN_TYPE_META[ruin.type];
  WRAP_PLAN[ruin.id] = [
    { surface: 'wall', promptId: `${g.wall}.jpg`, catalogId: g.wall, status: 'delivered' },
    { surface: 'floor', promptId: `${g.floor}.jpg`, catalogId: g.floor, status: 'delivered' },
    ...(g.ceiling ? [{ surface: 'ceiling', promptId: `${g.ceiling}.jpg`, catalogId: g.ceiling, status: 'delivered' }] : []),
    ...(g.stair ? [{ surface: 'stair', promptId: `${g.stair}.jpg`, catalogId: g.stair, status: 'delivered' }] : []),
    { surface: 'portal', promptId: 'ruin-portal-frame.jpg', catalogId: 'ruin-portal-frame', status: 'delivered' },
    { surface: 'basement', promptId: 'ruin-basement-flooded.jpg', catalogId: 'ruin-basement-flooded', status: 'delivered' },
    { surface: 'glow-emissive', promptId: 'ruin-glow-emissive.jpg', catalogId: 'ruin-glow-emissive', status: 'delivered' },
    { surface: 'special', promptId: `${g.special}.jpg`, catalogId: g.special, status: 'delivered' },
  ];
}

// Shared-kit surfaces used by Phase 1 (prompt pack §5, 40 prompts).
export const SHARED_KIT_PLAN = [
  { surface: 'portal-frame', promptId: 'kit-portal-frame-neon.jpg', catalogId: 'kit-portal-frame-neon', status: 'delivered' },
  { surface: 'portal-glow', promptId: 'kit-portal-glow-face.jpg', catalogId: 'kit-portal-glow-face', status: 'delivered' },
  { surface: 'stair', promptId: 'kit-stair-marble.jpg', catalogId: 'kit-stair-marble', status: 'delivered' },
  // K's stairs wear iron-worn (Phase 2 map row); Wallace keeps marble.
  { surface: 'stair-iron', promptId: 'kit-stair-iron-worn.jpg', catalogId: 'kit-stair-iron-worn', status: 'delivered' },
  { surface: 'elevator', promptId: 'kit-elevator-car-glass.jpg', catalogId: 'kit-elevator-car-glass', status: 'delivered' },
  { surface: 'elevator-shaft', promptId: 'kit-elevator-shaft.jpg', catalogId: 'kit-elevator-shaft', status: 'delivered' },
  { surface: 'basement-wall', promptId: 'kit-basement-wall-damp-concrete.jpg', catalogId: 'kit-basement-wall-damp-concrete', status: 'delivered' },
  { surface: 'basement-floor', promptId: 'kit-basement-floor.jpg', catalogId: 'kit-basement-floor', status: 'delivered' },
  { surface: 'basement-ceiling', promptId: 'kit-basement-ceiling-pipes.jpg', catalogId: 'kit-basement-ceiling-pipes', status: 'delivered' },
  { surface: 'archway', promptId: 'kit-archway-open.jpg', catalogId: 'kit-archway-open', status: 'delivered' },
  // Ennis textile block (kit, already in the catalog) — Deckard's
  // walls; rhymes with K's kitchen wall. Not re-prompted Dec 9.
  { surface: 'ennis-block-wall', promptId: 'kit-tiles-wall-ennis-block.jpg', catalogId: 'kit-tiles-wall-ennis-block', status: 'delivered' },
];

export function missingGraphics() {
  const list = [];
  for (const [buildingId, rows] of Object.entries(WRAP_PLAN)) {
    for (const r of rows) {
      if (r.status === 'pending') {
        list.push({ building: buildingId, surface: r.surface, promptId: r.promptId });
      }
    }
  }
  for (const r of SHARED_KIT_PLAN) {
    if (r.status === 'pending') {
      list.push({ building: 'shared-kit', surface: r.surface, promptId: r.promptId });
    }
  }
  return list;
}
