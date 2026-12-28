// lib/blade-runner/world.js — Blade Runner world layout (Merlin, Dec 6, 2026).
//
// The world: three cities in a triangle, each one 2049 temperature —
// TEAL (Los Angeles), GOLD (Tyrell Reach), ORANGE (Las Vegas dust) —
// so colour is the map. Street level in every city is 1982-dense
// (crowded room: narrow canyons, neon, steam, stalls, crowd
// silhouettes); the wasteland between cities is 2049-empty (visual-only
// wrecks, no creatures, no settlements in v1). Never mix densities.
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only seeded data + movement math. Deterministic
// per seed (mulberry32), so node tests can assert the layout without
// a browser or WebGL. Mirrors lib/annwn/world.js and lib/mars2/world.js.

export const BLADE_RUNNER_ROUTE_KEY = 'blade-runner';
export const BLADE_RUNNER_ROUTE_PATH = '/blade-runner';
export const BLADE_RUNNER_SEED = 'BLADE-RUNNER-2049';
export const BLADE_RUNNER_WORLD_NAME = 'Blade Runner [2049]';

// WORLD_RADIUS is the HOME-REGION radius: the three cities, the
// stations and the ruin fields all live inside it. The world itself
// is endless (Merlin, Nov 18, 2026) — no clamp, no wall, no
// turn-back; the ground streams past it.
export const WORLD_RADIUS = 1150;
export const EYE_HEIGHT = 1.7;
export const WALK_SPEED = 8;
export const RUN_SPEED = 16;

// --- seeded RNG ------------------------------------------------------------

export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- the three cities ------------------------------------------------------
// Distinct 2049 temperatures (coordinator default, flagged for Merlin):
// teal / gold / orange, so you always know where you are and what that
// place means. Tinted blacks throughout — never pure black (the style
// guide's checklist item 10); the darkest ground/fog colours below are
// tinted blue-blacks, never black.

export const CITIES = [
  {
    key: 'teal-city',
    name: 'Teal City',
    fullName: 'Teal City — Los Angeles',
    temp: 'teal',
    cx: -650,
    cz: 420,
    radius: 260,
    fog: '#2f5f6b',
    fogTint: '#19290e',
    ground: '#0b1016',
    neon: ['#ff2e88', '#00e5ff', '#ffe14d', '#ff3b30'],
    holo: '#c2389b',
    holoLabel: 'OFF-WORLD',
    holo2: 'COLONIES',
    market: true,
    megastructure: 'tyrell',
    blurb: 'Rain, neon and the Tyrell pyramids glowing gold above the blue street.',
  },
  {
    key: 'gold-city',
    name: 'Gold City',
    fullName: 'Gold City — Tyrell Reach',
    temp: 'gold',
    cx: 650,
    cz: 420,
    radius: 260,
    fog: '#d9a441',
    fogTint: '#3a2c10',
    ground: '#141009',
    neon: ['#ffd27a', '#ffb347', '#fff3c4', '#ff8c1a'],
    holo: '#d9a441',
    holoLabel: 'WALLACE',
    holo2: 'REPLICANTS',
    market: true,
    megastructure: 'wallace-tower',
    blurb: 'Brutalist gold — the Wallace tower and water-light over bare concrete.',
  },
  {
    key: 'orange-city',
    name: 'Orange City',
    fullName: 'Orange City — Las Vegas Dust',
    temp: 'orange',
    cx: 0,
    cz: -680,
    radius: 260,
    fog: '#e07b39',
    fogTint: '#3d1e0c',
    ground: '#171009',
    neon: ['#ff7a1a', '#ffc46b', '#ff4d00', '#ffe9a8'],
    holo: '#e07b39',
    holoLabel: 'ELVIS LIVES',
    holo2: 'SINATRA',
    market: false,
    megastructure: 'vegas-statue',
    blurb: 'Abandoned orange dust — ruined casinos and a colossal statue in the haze.',
  },
];

export function cityByKey(key) {
  return CITIES.find((c) => c.key === key) || null;
}

// Spawn: Teal City street level, at the station plaza, facing the
// Tyrell pyramids (north-west of the plaza) so the gold megastructure
// reads on arrival.
export const SPAWN = { x: -650 + 305, z: 420, yaw: Math.PI / 2 };

// Rig modes — the only three the camera rig understands. resolveRigMode
// is the guard against a bad mode freezing the world: anything that is
// not one of these strings falls back to 'walk', so the walker always
// moves and the camera always follows. (Dec 6, 2026: modeRef was
// initialised to the OBJECT { current: 'walk' } instead of the string,
// so no rig branch ran — frozen walker, frozen camera, no FLY orb,
// empty mode label.)
export const RIG_MODES = ['walk', 'train', 'fly'];
export function resolveRigMode(raw) {
  return typeof raw === 'string' && RIG_MODES.includes(raw) ? raw : 'walk';
}

// --- buildings -------------------------------------------------------------
// 1982-dense street canyons: a tight jittered grid inside each city,
// tall (30–170 m), narrow streets between them. The centre plaza
// (r < 48) stays open for the megastructure + station crowd.

export const BUILDING_GRID_SPACING = 34;
export const BUILDING_MIN_H = 30;
export const BUILDING_MAX_H = 170;
export const PLAZA_RADIUS = 48;

export function makeCityBuildings(city, seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-${city.key}-BUILDINGS`));
  const buildings = [];
  const half = Math.ceil((city.radius - 20) / BUILDING_GRID_SPACING);
  for (let gx = -half; gx <= half; gx++) {
    for (let gz = -half; gz <= half; gz++) {
      const x = city.cx + gx * BUILDING_GRID_SPACING + (rng() - 0.5) * 10;
      const z = city.cz + gz * BUILDING_GRID_SPACING + (rng() - 0.5) * 10;
      const d = Math.hypot(x - city.cx, z - city.cz);
      if (d > city.radius - 18 || d < PLAZA_RADIUS) continue;
      const w = 14 + rng() * 14;
      const depth = 14 + rng() * 14;
      // Tall cityscapes: height skews tall, tallest near the centre.
      const centreBoost = 1 - d / city.radius;
      const h = BUILDING_MIN_H + Math.pow(rng(), 1.6) * (BUILDING_MAX_H - BUILDING_MIN_H) * (0.55 + 0.45 * centreBoost);
      buildings.push({
        id: `${city.key}-b${buildings.length}`,
        city: city.key,
        x,
        z,
        w,
        d: depth,
        h: Math.round(h),
        neon: city.neon[Math.floor(rng() * city.neon.length)],
        signFace: Math.floor(rng() * 4),
        rot: (rng() - 0.5) * 0.12,
      });
    }
  }
  return buildings;
}

export function tallestBuilding(buildings) {
  let best = null;
  for (const b of buildings) {
    if (!best || b.h > best.h) best = b;
  }
  return best;
}

export function secondTallestBuilding(buildings) {
  let best = null;
  let second = null;
  for (const b of buildings) {
    if (!best || b.h > best.h) {
      second = best;
      best = b;
    } else if (!second || b.h > second.h) {
      second = b;
    }
  }
  return second;
}

// --- train -----------------------------------------------------------------
// A continuous loop around EACH city perimeter (coordinator default,
// flagged for Merlin): no stops, ride to view the cities. Elevated
// rail on pylons at 12 m. Boarding points at each city's station ring
// (angle 0, due east of the city centre).

export const TRAIN_RAIL_HEIGHT = 12;
export const TRAIN_LOOP_OFFSET = 45;
export const TRAIN_SPEED_MPS = 14;
export const TRAIN_CARS = 3;
export const TRAIN_CAR_LENGTH = 11;

export function trainLoop(city) {
  return { city: city.key, cx: city.cx, cz: city.cz, r: city.radius + TRAIN_LOOP_OFFSET, y: TRAIN_RAIL_HEIGHT };
}

export function trainLoopCircumference(city) {
  return 2 * Math.PI * trainLoop(city).r;
}

/** Point on the loop at t (0..1 around the circle), with heading. */
export function trainPointAt(city, t) {
  const loop = trainLoop(city);
  const a = ((t % 1) + 1) % 1 * Math.PI * 2;
  return {
    x: loop.cx + Math.cos(a) * loop.r,
    y: loop.y,
    z: loop.cz + Math.sin(a) * loop.r,
    angle: a,
    // Heading is tangent to the circle (direction of travel).
    heading: a + Math.PI / 2,
  };
}

/** True when the loop is closed: t=0 and t=1 land on the same point. */
export function trainLoopClosed(city) {
  const a = trainPointAt(city, 0);
  const b = trainPointAt(city, 1);
  return Math.hypot(a.x - b.x, a.z - b.z) < 1e-9 && Math.abs(a.y - b.y) < 1e-9;
}

/** Advance a loop parameter t by dt seconds at train speed. */
export function trainAdvanceT(city, t, dt) {
  return (((t + (TRAIN_SPEED_MPS * dt) / trainLoopCircumference(city)) % 1) + 1) % 1;
}

export const STATIONS = CITIES.map((city) => {
  const p = trainPointAt(city, 0);
  return {
    key: `${city.key}-station`,
    city: city.key,
    cityName: city.name,
    x: p.x,
    y: 0,
    z: p.z,
    angle: 0,
    boardRadius: 14,
  };
});

export function nearestStation(x, z) {
  let best = null;
  let bestD = Infinity;
  for (const s of STATIONS) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { station: best, dist: bestD };
}

// --- ruins / nuclear wastelands --------------------------------------------
// Between cities is a nuclear wasteland, not empty land (Merlin,
// Dec 6 ~03:53). Visual-only wrecks (coordinator default, flagged):
// collapsed towers, burnt hulls, rubble mounds, dead refineries.
// No creatures, no settlements in v1. Every wreck sits outside all
// city perimeters (+80 m clear) and inside the home region.

export const RUIN_COUNT = 96;
export const RUIN_TYPES = ['collapsed-tower', 'burnt-hull', 'rubble-mound', 'dead-refinery', 'ash-dune', 'scrap-pile'];

// Weighted wreck table: the wasteland reads mostly dead refineries,
// ash dunes and rubble — the collapsed towers are the rare giants.
export const RUIN_TYPE_TABLE = [
  'collapsed-tower', 'collapsed-tower',
  'burnt-hull', 'burnt-hull',
  'rubble-mound', 'rubble-mound', 'rubble-mound',
  'dead-refinery', 'dead-refinery', 'dead-refinery',
  'ash-dune', 'ash-dune', 'ash-dune',
  'scrap-pile', 'scrap-pile',
];

export function makeRuins(seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-RUINS`));
  const ruins = [];
  let guard = 0;
  while (ruins.length < RUIN_COUNT && guard < RUIN_COUNT * 40) {
    guard++;
    const x = (rng() * 2 - 1) * (WORLD_RADIUS - 60);
    const z = (rng() * 2 - 1) * (WORLD_RADIUS - 60);
    if (Math.hypot(x, z) > WORLD_RADIUS) continue;
    const insideCity = CITIES.some((c) => Math.hypot(x - c.cx, z - c.cz) < c.radius + 80);
    if (insideCity) continue;
    const type = RUIN_TYPE_TABLE[Math.floor(rng() * RUIN_TYPE_TABLE.length)];
    const h = type === 'collapsed-tower' ? 20 + rng() * 45
      : type === 'dead-refinery' ? 14 + rng() * 22
      : type === 'burnt-hull' ? 6 + rng() * 10
      : type === 'ash-dune' ? 2 + rng() * 3
      : type === 'scrap-pile' ? 3 + rng() * 6
      : 4 + rng() * 9;
    // Ash dunes are wide and low — pale drifts, not towers.
    const w = type === 'ash-dune' ? 20 + rng() * 24 : 8 + rng() * 22;
    ruins.push({
      id: `ruin-${ruins.length}`,
      type,
      x,
      z,
      w: Math.round(w),
      h: Math.round(h),
      tilt: type === 'collapsed-tower' ? 0.25 + rng() * 0.5 : (rng() - 0.5) * 0.2,
      rot: rng() * Math.PI * 2,
    });
  }
  return ruins;
}

// --- crowd silhouettes -----------------------------------------------------
// 1982 street level is a crowded room: muted-clothing silhouettes
// with umbrellas, kept dark so the neon reads. One crowd per city,
// on the plaza ring and the street grid (never inside buildings —
// positions are seeded on the plaza ring + ring streets).

export const CROWD_PER_CITY = 80;

export function makeCrowd(city, seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-${city.key}-CROWD`));
  const crowd = [];
  for (let i = 0; i < CROWD_PER_CITY; i++) {
    const ring = rng();
    let x;
    let z;
    if (ring < 0.5) {
      // Plaza ring: milling around the megastructure.
      const a = rng() * Math.PI * 2;
      const r = PLAZA_RADIUS + 4 + rng() * 26;
      x = city.cx + Math.cos(a) * r;
      z = city.cz + Math.sin(a) * r;
    } else {
      // A street: pick a grid line and a spot along it.
      const along = (rng() * 2 - 1) * (city.radius - 40);
      const lane = Math.floor((rng() * 2 - 1) * 6) * BUILDING_GRID_SPACING;
      if (rng() < 0.5) {
        x = city.cx + along;
        z = city.cz + lane;
      } else {
        x = city.cx + lane;
        z = city.cz + along;
      }
    }
    crowd.push({
      id: `${city.key}-c${i}`,
      // Clamp to the streets: the plaza ring and the street grid never
      // spill past the city edge.
      x: city.cx + (x - city.cx) * Math.min(1, (city.radius - 20) / Math.max(1, Math.hypot(x - city.cx, z - city.cz))),
      z: city.cz + (z - city.cz) * Math.min(1, (city.radius - 20) / Math.max(1, Math.hypot(x - city.cx, z - city.cz))),
      h: 1.6 + rng() * 0.35,
      umbrella: rng() < 0.7,
      shade: 0.08 + rng() * 0.12,
      rot: rng() * Math.PI * 2,
    });
  }
  return crowd;
}

// --- weather: rain + haze --------------------------------------------------
// Night, always raining (the style guide: "the sun never shines…
// always raining"). Rain falls in a box around the camera; the fog
// tint follows the nearest city, so colour is the map even in the air.

export const RAIN_DROPS = 1400;
export const RAIN_BOX = 70;
export const RAIN_FALL_SPEED = 26;
export const FOG_DENSITY = 0.0016;

export function nearestCity(x, z) {
  let best = CITIES[0];
  let bestD = Math.hypot(x - CITIES[0].cx, z - CITIES[0].cz);
  for (const c of CITIES.slice(1)) {
    const d = Math.hypot(x - c.cx, z - c.cz);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return { city: best, dist: bestD };
}

// --- movement --------------------------------------------------------------

export function forward(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function right(yaw) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

// Solid buildings (Dec 28 2026 rework): every building resolves in
// its own rotated frame (seeded rot up to +-0.06 rad — corners
// protrude past the unrotated AABB and the old |rot|<=0.2 shortcut
// let the walker clip them; Umbrella faces its city centre). When
// the point is inside one or more overlapping buildings, the exit
// is the NEAREST face point that lands outside ALL of them — a
// naive per-building push-out oscillates between overlapping
// neighbours and can leave the walker inside one.
const solidBox = (b) => b && Number.isFinite(b.x) && Number.isFinite(b.z)
  && Number.isFinite(b.w) && Number.isFinite(b.d) && b.w > 0 && b.d > 0;

function boxLocal(px, pz, b) {
  const rot = b.rot || 0;
  const dx = px - b.x;
  const dz = pz - b.z;
  if (!rot) return { lx: dx, lz: dz, cos: 1, sin: 0 };
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  return { lx: dx * cos - dz * sin, lz: dx * sin + dz * cos, cos, sin };
}

function insideBox(px, pz, b, bodyR) {
  const { lx, lz } = boxLocal(px, pz, b);
  return Math.abs(lx) < b.w / 2 + bodyR && Math.abs(lz) < b.d / 2 + bodyR;
}

function resolveSolid(x, z, buildings, bodyR, yBottom) {
  let px = Number.isFinite(x) ? x : 0;
  let pz = Number.isFinite(z) ? z : 0;
  const boxes = (buildings || []).filter(
    (b) => solidBox(b) && (yBottom === null || yBottom < b.h),
  );
  for (let pass = 0; pass < 4; pass++) {
    const hit = boxes.filter((b) => insideBox(px, pz, b, bodyR));
    if (!hit.length) break;
    let best = null;
    let bestD = Infinity;
    for (const b of hit) {
      const { lx, lz, cos, sin } = boxLocal(px, pz, b);
      const hx = b.w / 2 + bodyR;
      const hz = b.d / 2 + bodyR;
      // +z first: exact centre ties exit +z, as the old push-out did.
      const faces = [
        { lx, lz: hz }, { lx, lz: -hz }, { lx: hx, lz }, { lx: -hx, lz },
      ];
      for (const f of faces) {
        const cx = b.x + f.lx * cos + f.lz * sin;
        const cz = b.z - f.lx * sin + f.lz * cos;
        if (boxes.some((o) => insideBox(cx, cz, o, bodyR - 1e-6))) continue;
        const d = Math.hypot(cx - px, cz - pz);
        if (d < bestD) { bestD = d; best = { x: cx, z: cz }; }
      }
    }
    if (!best) {
      // Fully enclosed by overlapping boxes: take the nearest face
      // of the first hit anyway; the next pass re-resolves.
      const b = hit[0];
      const { lx, lz, cos, sin } = boxLocal(px, pz, b);
      const hx = b.w / 2 + bodyR;
      const hz = b.d / 2 + bodyR;
      const nlx = (hx - Math.abs(lx)) < (hz - Math.abs(lz)) ? Math.sign(lx || 1) * hx : lx;
      const nlz = nlx === lx ? Math.sign(lz || 1) * hz : lz;
      px = b.x + nlx * cos + nlz * sin;
      pz = b.z - nlx * sin + nlz * cos;
    } else {
      px = best.x;
      pz = best.z;
    }
  }
  return { x: px, z: pz };
}

export function collideBuildings(x, z, buildings, bodyR = 0.4) {
  return resolveSolid(x, z, buildings, bodyR, null);
}

// --- roofs (Dec 7, 2026 — roofs round) ------------------------------------
// Roofs are solid, landable surfaces: the spinner LANDs on a roof and
// rests on it, and the walker steps out onto it and walks on it.
// Megastructure tiers are measured in app/blade-runner/world3d.js
// (TyrellPyramids / WallaceTower) and in lib/blade-runner/interiors.js
// (TYRELL_PYRAMID) — the numbers below are the same measurements,
// kept here so the pure math (roof height + collision) can share them
// without importing the scene. The Vegas statue is not a building:
// it has no roof surface.
export const TYRELL_PYRAMID_TIERS = {
  // Twin pyramids at (cx +/- 70, cz - 40); tier widths/heights, base up.
  offsets: [-70, 70],
  dz: -40,
  widths: [86, 70, 54, 40, 28, 18],
  heights: [26, 24, 22, 20, 18, 16],
  // Summit landing pad: 20x20, 0.8 m thick, sitting on the top tier.
  padW: 20,
  padH: 0.8,
};
export const WALLACE_TOWER_BOX = {
  w: 58, d: 58, h: 140, // brutalist slab
  capW: 66, capH: 4, capY0: 142, // roof cap (66x4x66 at y 142..146)
};
export const VEGAS_STATUE_BOX = {
  w: 26, d: 16, h: 44, // torso box (the head sphere above it is not a roof)
};

// Cumulative tier tops for the Tyrell pyramids: tier i spans
// y [top(i-1), top(i)].
export function tyrellTierTops() {
  const tops = [];
  let y = 0;
  for (const h of TYRELL_PYRAMID_TIERS.heights) {
    y += h;
    tops.push(y);
  }
  return tops;
}

// Solid collision boxes for the megastructures — the seeded building
// list does not include them, so without these the spinner and the
// walker pass straight through a pyramid tier or the Wallace slab.
// Each box is { x, z, w, d, h } (h = the box top); collideBuildings3D
// reads exactly that shape. The Tyrell tiers are stepped boxes: the
// top of tier i is the roof a walker/spinner stands on at that x/z.
export function megastructureCollisionBoxes() {
  const boxes = [];
  const teal = CITIES.find((c) => c.key === 'teal-city');
  const gold = CITIES.find((c) => c.key === 'gold-city');
  const orange = CITIES.find((c) => c.key === 'orange-city');
  const tops = tyrellTierTops();
  for (const ox of TYRELL_PYRAMID_TIERS.offsets) {
    TYRELL_PYRAMID_TIERS.widths.forEach((w, i) => {
      boxes.push({ x: teal.cx + ox, z: teal.cz + TYRELL_PYRAMID_TIERS.dz, w, d: w, h: tops[i] });
    });
  }
  boxes.push({ x: gold.cx, z: gold.cz, w: WALLACE_TOWER_BOX.w, d: WALLACE_TOWER_BOX.d, h: WALLACE_TOWER_BOX.h });
  // No box for the roof cap: it overhangs the slab by 4 m a side at
  // y 142..146, and a 0..h box would wrongly block the street under
  // the overhang. The cap top is still a landing surface (roofHeightAt);
  // a craft flying horizontally through the thin overhang is the
  // accepted gap, not a street-level block.
  boxes.push({ x: orange.cx, z: orange.cz, w: VEGAS_STATUE_BOX.w, d: VEGAS_STATUE_BOX.d, h: VEGAS_STATUE_BOX.h });
  return boxes;
}

// Ground height at (x, z): the top of the highest roof over the point,
// or 0 on the street. Seeded buildings read their (unrotated) footprint
// — rot is at most +-0.06 rad, so the edge error is under 1 m. The
// Tyrell tiers are stepped: the highest tier containing the point wins
// (its top is the roof there); the summit pad tops the stack at 126.8 m.
// The Wallace slab tops at 140 m, its roof cap at 146 m.
//
// A roof only counts when its top is at or just above the given feet y
// (default: every roof counts) — the Wallace cap overhangs its slab by
// 4 m a side, so a walker on the 140 m slab roof walking past the slab
// edge must fall, not float under the cap; a spinner descending onto
// the cap from above still lands on its 146 m top.
export function roofHeightAt(x, z, buildings, y = Infinity) {
  const step = 0.3;
  let best = 0;
  for (const b of buildings || []) {
    let inside;
    if (b.rot) {
      const cos = Math.cos(b.rot);
      const sin = Math.sin(b.rot);
      const dx = x - b.x;
      const dz = z - b.z;
      inside = Math.abs(dx * cos - dz * sin) < b.w / 2
        && Math.abs(dx * sin + dz * cos) < b.d / 2;
    } else {
      inside = Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2;
    }
    if (inside && b.h <= y + step && b.h > best) best = b.h;
  }
  const teal = CITIES.find((c) => c.key === 'teal-city');
  const gold = CITIES.find((c) => c.key === 'gold-city');
  const tops = tyrellTierTops();
  for (const ox of TYRELL_PYRAMID_TIERS.offsets) {
    const px = teal.cx + ox;
    const pz = teal.cz + TYRELL_PYRAMID_TIERS.dz;
    const dx = Math.abs(x - px);
    const dz = Math.abs(z - pz);
    // Every tier containing the point is a candidate roof; the ground
    // is the highest top at or below the feet. Do NOT stop at the
    // innermost tier: its top may sit above the feet (a walker on the
    // base ring under a higher tier), in which case a lower tier top
    // is the ground there.
    for (let i = TYRELL_PYRAMID_TIERS.widths.length - 1; i >= 0; i--) {
      const half = TYRELL_PYRAMID_TIERS.widths[i] / 2;
      if (dx < half && dz < half) {
        let top = tops[i];
        if (i === TYRELL_PYRAMID_TIERS.widths.length - 1
          && dx < TYRELL_PYRAMID_TIERS.padW / 2 && dz < TYRELL_PYRAMID_TIERS.padW / 2) {
          top += TYRELL_PYRAMID_TIERS.padH;
        }
        if (top <= y + step && top > best) best = top;
      }
    }
  }
  const wallaceDx = Math.abs(x - gold.cx);
  const wallaceDz = Math.abs(z - gold.cz);
  const capTop = WALLACE_TOWER_BOX.capY0 + WALLACE_TOWER_BOX.capH;
  if (wallaceDx < WALLACE_TOWER_BOX.capW / 2 && wallaceDz < WALLACE_TOWER_BOX.capW / 2) {
    if (capTop <= y + step && capTop > best) best = capTop;
  }
  if (wallaceDx < WALLACE_TOWER_BOX.w / 2 && wallaceDz < WALLACE_TOWER_BOX.d / 2) {
    if (WALLACE_TOWER_BOX.h <= y + step && WALLACE_TOWER_BOX.h > best) best = WALLACE_TOWER_BOX.h;
  }
  return best;
}

// Heading in degrees clockwise from north (-Z), from a rig yaw.
// Forward is (-sin yaw, -cos yaw); bearing = atan2(dx, -dz) = -yaw.
// Pure, node-safe — the compass strip reads this.
export function yawToHeadingDeg(yaw) {
  const deg = (-(Number.isFinite(yaw) ? yaw : 0) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

// 3D-aware building collision: the 2D AABB push-out, but only when
// the craft's BOTTOM is below the building's roof — above the roof
// the craft flies free. yBottom is the lowest point of the craft
// (spinner: y + 0.5; orb: y - ORB_RADIUS_M; a camera point: its own
// y). Returns the resolved { x, z }; y is unchanged (the caller
// owns altitude — this only ever pushes sideways, never lifts).
export function collideBuildings3D(x, yBottom, z, buildings, bodyR = 0.4) {
  return resolveSolid(x, z, buildings, bodyR, Number.isFinite(yBottom) ? yBottom : 0);
}

export function stepPosition(x, z, yaw, fwd, strafe, dt, buildings, speed = WALK_SPEED) {
  const f = forward(yaw);
  const r = right(yaw);
  const nx = x + (f.x * fwd + r.x * strafe) * speed * dt;
  const nz = z + (f.z * fwd + r.z * strafe) * speed * dt;
  return collideBuildings(nx, nz, buildings);
}

export function regionAt(x, z) {
  for (const c of CITIES) {
    if (Math.hypot(x - c.cx, z - c.cz) <= c.radius) {
      return { kind: 'city', city: c.key, name: c.name };
    }
  }
  const near = nearestCity(x, z);
  if (near.dist <= near.city.radius + 120) {
    return { kind: 'city-edge', city: near.city.key, name: `${near.city.name} edge` };
  }
  return { kind: 'wasteland', city: null, name: 'The Wasteland' };
}

// --- the whole world, deterministic ----------------------------------------

export function makeWorld(seed = BLADE_RUNNER_SEED) {
  const cities = CITIES.map((city) => {
    const buildings = makeCityBuildings(city, seed);
    return {
      ...city,
      buildings,
      tallest: tallestBuilding(buildings),
      secondTallest: secondTallestBuilding(buildings),
      crowd: makeCrowd(city, seed),
      loop: trainLoop(city),
    };
  });
  return {
    seed,
    cities,
    stations: STATIONS,
    ruins: makeRuins(seed),
    spawn: SPAWN,
  };
}

// --- the style guide's 10-point instant-read checklist --------------------
// The QA bar for this build (research report §7). Each item names
// where it lives in the code, so the test can assert presence.

export const INSTANT_READ_CHECKLIST = [
  { id: 'night-rain-wet', label: 'Night + rain + wet ground with coloured reflections', where: 'world3d.js: Rain points + wet ground (roughness 0.22, metalness 0.55) + neon point lights' },
  { id: 'giant-holo', label: 'A giant animated ad / hologram dominating a façade, with a second smaller holo on the next-tallest tower', where: 'world3d.js: HoloAd per city on its tallest + second-tallest buildings (canvas textures, pulsing, flicker)' },
  { id: 'verticality', label: 'Verticality — street canyon, towers vanishing into haze', where: 'world.js: buildings 30–170 m; world3d.js: fog density 0.0016' },
  { id: 'haze-shafts', label: 'Smoke / haze making light visible as shafts', where: 'world3d.js: Steam vents + SearchlightBeams (additive cones) + fog' },
  { id: 'crowd-umbrellas', label: 'Crowd silhouettes, muted clothing, umbrellas', where: 'world.js: makeCrowd (80 per city); world3d.js: Crowd instanced silhouettes + umbrella discs, slow milling drift, a few glowing umbrellas' },
  { id: 'retrofit-clutter', label: 'Retrofit clutter — pipes, ducts, wiring, signs layered on old buildings', where: 'world3d.js: NeonSigns + flickering vertical sign columns + rooftop clutter boxes on buildings' },
  { id: 'gold-megastructure', label: 'A corporate megastructure glowing gold above the blue street', where: 'world3d.js: TyrellPyramids (gold emissive windows) in Teal City' },
  { id: 'spinner-beacon', label: 'A spinner with a spinning beacon crossing the frame', where: 'world3d.js: Spinner craft + rotating beacon beam; lib/blade-runner/spinner.js' },
  { id: 'searchlights', label: 'Searchlight beams sweeping', where: 'world3d.js: SearchlightBeams rotating over each city' },
  { id: 'tinted-blacks', label: 'Tinted blacks, never pure black; low-key lighting with hard backlight', where: 'world.js: ground/fog colours are tinted (#0b1016 etc.); world3d.js: no pure-black hex' },
];
