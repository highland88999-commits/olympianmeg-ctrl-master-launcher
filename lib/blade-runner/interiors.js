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
//   §2 fit like a glove: interior derived from measureInteriorShell;
//      node test asserts every mesh box inside the shell with 0.5 m margin.
//   §3 grand spaces first; stairs AND glass-walled elevators in every
//      multi-floor interior.
//   §4 Phase 1 = Tyrell HQ + the Bradbury (Teal City).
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

import { cityByKey, makeCityBuildings } from './world.js';
import { facePoint } from './wraps.js';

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

export function tyrellTierY0(i) {
  let y = 0;
  for (let k = 0; k < i; k++) y += TYRELL_PYRAMID.tierHeights[k];
  return y;
}

export function tyrellTotalHeight() {
  return TYRELL_PYRAMID.tierHeights.reduce((a, b) => a + b, 0);
}

// --- registry (PLAN §6, §11) ----------------------------------------------
// Phase 1 only. A building lands here when its Phase 0 is done and its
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
};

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

  // Seeded building: resolve the record from the deterministic generator.
  const teal = cityByKey('teal-city');
  const buildings = makeCityBuildings(teal);
  const b = buildings.find((rec) => rec.id === buildingId);
  if (!b) return null;
  const idx = buildings.indexOf(b);
  return {
    buildingId,
    kind: 'box',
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
    hasBasement: idx % 10 === 0, // deterministic 1-in-10 (§2)
    seedIndex: idx,
    subLevels: 1 + (idx % 10 === 0 ? 1 : 0), // standard level + basement level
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
  return [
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
  ];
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
  const face = shell.face;
  const half = shell.kind === 'tiers'
    ? shell.tiers[0].w / 2
    : (face === 0 || face === 1 ? shell.d / 2 : shell.w / 2);
  const inside = half - 1.5;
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
  if (buildingId === 'tyrell-hq') {
    // Entry on +x; exit on the -x wall of the hall, centred, at ground.
    // The exit sits on the wall liner plane (shell half - 0.6).
    return {
      buildingId, name: entry.name, city: entry.city,
      localX: -(TYRELL_PYRAMID.tiers[0] / 2 - 0.6), localZ: 0, localY: 0,
      ry: Math.PI / 2, // frame faces +x (into the hall)
      streetName: 'TEAL CITY — LOS ANGELES',
      width: PORTAL_WIDTH, height: PORTAL_HEIGHT,
    };
  }
  // Bradbury: entry on -z (signFace 0); exit on the +z wall of the court.
  return {
    buildingId, name: entry.name, city: entry.city,
    localX: 0, localZ: shell.d / 2 - 0.6, localY: 0,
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
  // Along-face axis is perpendicular to the normal.
  const along = Math.abs(n.x) > 0 ? cz - portal.z : cx - portal.x;
  if (Math.abs(along) > PORTAL_WIDTH / 2) return null;
  return 'enter';
}

export function exitPortalCrossing(prevLocal, nextLocal, exitPortal, shellHalf) {
  // Local-frame crossing of the exit wall plane, walking OUT of the room.
  // prev/next are {x, z} in the building local frame; shellHalf is the
  // half-depth/width to the exit wall along the exit axis.
  const axis = exitPortal.localX !== 0 ? 'x' : 'z';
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
// rule); the scene scales each mesh's box UVs by its size so the tile
// repeats instead of stretching to fit.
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

// --- dispatcher -------------------------------------------------------------
export function interiorLayout(buildingId) {
  let layout = null;
  if (buildingId === 'tyrell-hq') layout = tyrellLayout();
  else if (buildingId === 'teal-city-b100') layout = bradburyLayout();
  else return null;
  // Delivered graphics light up: each mesh wears its plan row's
  // catalogId (matched on promptId, exact — a surface name alone is
  // ambiguous: 'stair' is bespoke for the Bradbury, kit for the
  // generic stair). The scene textures a mesh only when catalogId is
  // set; pending surfaces keep their plain tint (no placeholder wraps).
  const planRows = [
    ...(WRAP_PLAN[buildingId] || []),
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
      if (car.y <= y + 0.3 && car.y >= y - 0.6) {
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
  const halfX = (shell.kind === 'tiers' ? shell.tiers[0].w : shell.w) / 2 - INTERIOR_FIT_MARGIN;
  const halfZ = (shell.kind === 'tiers' ? shell.tiers[0].d : shell.d) / 2 - INTERIOR_FIT_MARGIN;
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
};

// Shared-kit surfaces used by Phase 1 (prompt pack §5, 40 prompts).
export const SHARED_KIT_PLAN = [
  { surface: 'portal-frame', promptId: 'kit-portal-frame-neon.jpg', catalogId: 'kit-portal-frame-neon', status: 'delivered' },
  { surface: 'portal-glow', promptId: 'kit-portal-glow-face.jpg', catalogId: 'kit-portal-glow-face', status: 'delivered' },
  { surface: 'stair', promptId: 'kit-stair-marble.jpg', catalogId: 'kit-stair-marble', status: 'delivered' },
  { surface: 'elevator', promptId: 'kit-elevator-car-glass.jpg', catalogId: 'kit-elevator-car-glass', status: 'delivered' },
  { surface: 'elevator-shaft', promptId: 'kit-elevator-shaft.jpg', catalogId: 'kit-elevator-shaft', status: 'delivered' },
  { surface: 'basement-wall', promptId: 'kit-basement-wall-damp-concrete.jpg', catalogId: 'kit-basement-wall-damp-concrete', status: 'delivered' },
  { surface: 'basement-floor', promptId: 'kit-basement-floor.jpg', catalogId: 'kit-basement-floor', status: 'delivered' },
  { surface: 'basement-ceiling', promptId: 'kit-basement-ceiling-pipes.jpg', catalogId: 'kit-basement-ceiling-pipes', status: 'delivered' },
  { surface: 'archway', promptId: 'kit-archway-open.jpg', catalogId: 'kit-archway-open', status: 'delivered' },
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
