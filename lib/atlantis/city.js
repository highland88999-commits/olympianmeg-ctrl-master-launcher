// lib/atlantis/city.js — Atlantis / Olympus Anchor pure city logic.
// Merlin's specs, exact: 5 km diameter, 19.6 km2, 85 m draft,
// 500 Mt karbonite + titanium-basalt hull, Aegis Dome 360° roll
// survival, 500 housing units, engineered soil + forest on a
// titanium honeycomb grid, 24 azimuth thrusters, DPS + AIS.
// Two honest modes of the SAME world law: a SCALED PROTOTYPE you
// can walk across (island 1:20) and the LITERAL 5KM island.
// Pure + deterministic so node tests can prove every number.

export const ANCHOR = {
  diameterM: 5000,
  radiusM: 2500,
  areaKm2: 19.6, // prospectus figure; pi*2.5^2 = 19.635
  draftM: 85,
  massMt: 500,
  massKg: 500000000000,
  hull: 'Smelted karbonite core, 5-meter titanium-basalt matrix',
  housingUnits: 500,
  soilM3: 300000,
  thrusters: 24,
  domeSealMinutes: 8,
  freeboardM: 25, // deck above the waterline (design figure)
  domeHeightM: 400, // Aegis Dome apex over the deck (design figure)
};

export const DISTRICTS = [
  { id: 'aegis', name: 'Aegis Quarter', color: '#1d6f8e' },
  { id: 'karbonite', name: 'Karbonite Rows', color: '#5b4a8a' },
  { id: 'honeycomb', name: 'Honeycomb Gardens', color: '#1e7a4f' },
  { id: 'anchor', name: 'Anchor Market', color: '#8a5a1d' },
  { id: 'ballast', name: 'Ballast Terrace', color: '#14586e' },
  { id: 'gyro', name: 'Gyro Heights', color: '#7a2d5e' },
];

// Island geometry scales; people, housing and trees stay human
// scale in BOTH modes so the prototype is walkable, not a diorama
// of ants. That is stated on the label, never hidden.
export const MODES = {
  scaled: {
    id: 'scaled', label: 'SCALED PROTOTYPE', scale: 1 / 20, scaleText: '1:20',
    walkSpeed: 9, flySpeed: 55, dprCap: 2, far: 2600,
    treeCount: 1100, honeycombCells: 1600, fishCount: 90,
  },
  literal: {
    id: 'literal', label: 'LITERAL 5KM', scale: 1, scaleText: '1:1',
    walkSpeed: 9, flySpeed: 160, dprCap: 1.5, far: 14000,
    treeCount: 7000, honeycombCells: 5200, fishCount: 140,
  },
};

export function modeSpec(modeId) {
  const m = MODES[modeId] || MODES.scaled;
  const diameter = ANCHOR.diameterM * m.scale;
  return {
    ...m,
    diameter,
    radius: diameter / 2,
    draft: ANCHOR.draftM * m.scale,
    freeboard: ANCHOR.freeboardM * m.scale,
    domeHeight: ANCHOR.domeHeightM * m.scale,
    keelBelowDeck: (ANCHOR.draftM + ANCHOR.freeboardM) * m.scale,
    areaKm2: Math.PI * (diameter / 2000) ** 2,
    housing: ANCHOR.housingUnits,
    thrusters: ANCHOR.thrusters,
  };
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ring plan as fractions of the radius — identical law both modes:
// plaza core, inner housing ring, soil/forest honeycomb ring,
// outer housing ring, rim promenade where the thrusters hang.
export const RINGS = {
  plaza: [0, 0.09],
  innerHousing: [0.13, 0.42],
  forest: [0.46, 0.62],
  outerHousing: [0.66, 0.93],
  rim: [0.95, 1.0],
};
export const AVENUES = 6; // radial avenues, one per district seam

// PATH LAW (Merlin, Dec 22 2026): "between all buildings, there
// should be paths to walk through." One connected street grid in
// both modes: concentric ring streets through every band (housing
// + forest), radial lanes from the plaza to the rim promenade
// (the six avenues are the wide ones), and a frontage path from
// every housing unit's door to its street. Housing stands in rows
// FRONTING the ring streets — never on a path, never blocking
// one — with a walkable gap between neighbours and a back alley
// between facing rows. Scaled mode is a 1:20 model, so its
// buildings are model-size (500 human-size blocks + paths cannot
// physically fit a 250 m island); literal buildings stay human
// scale. Same fractions both modes, so it is the same city.
export const STREET_FRACS = [0.176, 0.272, 0.368, 0.464, 0.56, 0.688, 0.784, 0.88];

export function pathSpec(modeId) {
  const spec = modeSpec(modeId);
  const literal = modeId === 'literal';
  return {
    width: literal ? 6 : 2.2, // lane / ring-street width, metres
    spokes: literal ? 48 : 12, // radial lanes, avenues included
    avenueWidth: literal ? 22 : 3.4,
    pitch: literal ? 30 : 7.0, // slot pitch along a row (gap law)
    margin: literal ? 1.6 : 0.4, // building edge to path edge
    jitterArc: literal ? 1 : 0.3,
    jitterRad: literal ? 1 : 0.25,
    building: literal
      ? { w: [13, 22], d: [10, 16], h: [7, 18] }
      : { w: [3.4, 4.8], d: [2.8, 4.0], h: [3, 7.5] },
    streets: STREET_FRACS.map((f) => f * spec.radius),
    laneInner: RINGS.plaza[1] * spec.radius,
    laneOuter: RINGS.rim[0] * spec.radius,
  };
}

// Arc distance from an angle to the nearest radial lane, and
// whether that lane is one of the six wide avenues.
function laneDistance(angle, r, paths) {
  const step = (Math.PI * 2) / paths.spokes;
  const idx = Math.round(angle / step);
  const local = Math.abs(angle - idx * step);
  const avenue = ((idx % paths.spokes) + paths.spokes) % paths.spokes % (paths.spokes / AVENUES) === 0;
  return { dist: local * r, avenue };
}

function districtFor(angle) {
  const step = (Math.PI * 2) / DISTRICTS.length;
  const idx = Math.floor((((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / step);
  return DISTRICTS[idx % DISTRICTS.length];
}

/**
 * Deterministic city layout for a mode. Exactly 500 housing units
 * and 24 thrusters in both modes; positions in metres, deck y=0.
 */
export function layoutCity(modeId) {
  const spec = modeSpec(modeId);
  const R = spec.radius;
  const rng = mulberry32(20261221);
  const housing = [];
  // Split the 500 between the two housing rings by ring area.
  const innerArea = RINGS.innerHousing[1] ** 2 - RINGS.innerHousing[0] ** 2;
  const outerArea = RINGS.outerHousing[1] ** 2 - RINGS.outerHousing[0] ** 2;
  const innerCount = Math.round((ANCHOR.housingUnits * innerArea) / (innerArea + outerArea));
  const paths = pathSpec(modeId);
  const frontages = [];
  // Housing in rows fronting the ring streets (path law above):
  // slots along each street side at the pitch, slots crossing a
  // radial lane/avenue dropped, exact band counts stride-selected
  // evenly around every row so all districts fill.
  const bands = [
    { ring: RINGS.innerHousing, count: innerCount, streets: paths.streets.slice(0, 3), id: 'inner' },
    { ring: RINGS.outerHousing, count: ANCHOR.housingUnits - innerCount, streets: paths.streets.slice(5), id: 'outer' },
  ];
  const span = ([lo, hi]) => lo + rng() * (hi - lo);
  for (const band of bands) {
    const groups = [];
    band.streets.forEach((streetR, si) => {
      [-1, 1].forEach((side) => {
        // Slots centred in each sector between radial lanes, so
        // rows never block a lane and radial alleys line up.
        const slots = [];
        const step = (Math.PI * 2) / paths.spokes;
        const sectorArc = step * streetR;
        const perSector = Math.max(0, Math.floor((sectorArc - paths.width - 0.8) / paths.pitch));
        for (let sector = 0; sector < paths.spokes; sector += 1) {
          const start = (sectorArc - (perSector - 1) * paths.pitch) / 2;
          for (let i = 0; i < perSector; i += 1) {
            const angle = sector * step + (start + i * paths.pitch) / streetR
              + ((si * 0.37 + (side > 0 ? 0.5 : 0)) * 0.12) / streetR;
            const lane = laneDistance(angle, streetR, paths);
            const corridor = (lane.avenue ? paths.avenueWidth : paths.width) / 2;
            if (lane.dist < paths.building.w[1] / 2 + corridor + 0.4 + paths.jitterArc) continue;
            slots.push({ angle, streetR, side });
          }
        }
        groups.push(slots);
      });
    });
    const totalSlots = groups.reduce((a, g) => a + g.length, 0);
    // Largest-remainder allocation so the band count is exact.
    const alloc = groups.map((g) => Math.min(g.length,
      Math.floor((band.count * g.length) / totalSlots)));
    let left = band.count - alloc.reduce((a, v) => a + v, 0);
    const order = groups.map((g, i) => [((band.count * g.length) / totalSlots) - alloc[i], i])
      .sort((a, b) => b[0] - a[0]);
    // Redistribute, never exceeding a group's slots (no duplicates).
    for (let k = 0; left > 0 && k < order.length * 4; k += 1) {
      const gi = order[k % order.length][1];
      if (alloc[gi] < groups[gi].length) { alloc[gi] += 1; left -= 1; }
    }
    groups.forEach((slots, gi) => {
      for (let k = 0; k < alloc[gi]; k += 1) {
        const slot = slots[Math.floor(((k + 0.5) * slots.length) / alloc[gi])];
        const w = span(paths.building.w);
        const d = span(paths.building.d);
        const centreR = slot.streetR + slot.side * (paths.width / 2 + paths.margin + d / 2)
          + (rng() - 0.5) * 2 * paths.jitterRad;
        const angle = slot.angle + ((rng() - 0.5) * 2 * paths.jitterArc) / centreR;
        const dist = districtFor(angle);
        housing.push({
          x: Math.cos(angle) * centreR, z: Math.sin(angle) * centreR,
          rot: -angle + Math.PI / 2 + (rng() - 0.5) * 0.1,
          district: dist.id, ring: band.id,
          w, d, h: span(paths.building.h),
          hue: rng(), street: slot.streetR, side: slot.side,
        });
        // Frontage path: door edge -> street centreline.
        const len = paths.width / 2 + paths.margin;
        const midR = slot.streetR + slot.side * (len / 2);
        frontages.push({
          x: Math.cos(angle) * midR, z: Math.sin(angle) * midR,
          angle, length: len, width: paths.width * 0.8,
        });
      }
    });
  }
  const trees = [];
  const treeClear = paths.width / 2 + (modeId === 'literal' ? 4 : 1.4);
  for (let i = 0; i < spec.treeCount * 4 && trees.length < spec.treeCount; i += 1) {
    const angle = rng() * Math.PI * 2;
    // Forest ring mostly; a scatter through the housing rings.
    const inForest = rng() < 0.78;
    const ring = inForest ? RINGS.forest : [0.14, 0.92];
    const frac = Math.sqrt(ring[0] ** 2 + rng() * (ring[1] ** 2 - ring[0] ** 2));
    const r = frac * R;
    // Paths stay walkable: no tree on a ring street, a radial
    // lane/avenue, or inside a housing footprint.
    if (paths.streets.some((s) => Math.abs(r - s) < treeClear)) continue;
    const lane = laneDistance(angle, r, paths);
    if (lane.dist < (lane.avenue ? paths.avenueWidth / 2 : 0) + treeClear) continue;
    const tx = Math.cos(angle) * r; const tz = Math.sin(angle) * r;
    if (!inForest && housing.some((h) => Math.hypot(h.x - tx, h.z - tz)
      < Math.hypot(h.w, h.d) / 2 + 1)) continue;
    trees.push({
      x: Math.cos(angle) * r, z: Math.sin(angle) * r,
      h: 6 + rng() * 7, s: 0.8 + rng() * 0.7, hue: rng(),
      chunk: Math.floor((((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 6)),
    });
  }
  // Titanium honeycomb cells under the soil/forest ring.
  const honeycomb = [];
  const cellR = modeId === 'literal' ? 18 : 2.4;
  const [f0, f1] = RINGS.forest;
  for (let gx = -R; gx <= R && honeycomb.length < spec.honeycombCells; gx += cellR * 1.74) {
    for (let gz = -R; gz <= R && honeycomb.length < spec.honeycombCells; gz += cellR * 1.5) {
      const x = gx + ((Math.round(gz / (cellR * 1.5)) % 2) ? cellR * 0.87 : 0);
      const r = Math.hypot(x, gz);
      if (r < f0 * R || r > f1 * R) continue;
      honeycomb.push({ x, z: gz, r: cellR });
    }
  }
  const thrusters = [];
  for (let i = 0; i < ANCHOR.thrusters; i += 1) {
    const angle = (i / ANCHOR.thrusters) * Math.PI * 2;
    thrusters.push({
      i, angle,
      x: Math.cos(angle) * R * 0.985, z: Math.sin(angle) * R * 0.985,
      y: -spec.freeboard - spec.draft * 0.55,
      podR: modeId === 'literal' ? 16 : 2.6,
    });
  }
  return {
    spec, housing, trees, honeycomb, thrusters, districts: DISTRICTS,
    paths: { ...paths, frontages },
  };
}

// CENTRAL PENTAGON BENCHES (Merlin, Dec 22 2026): "between trees
// and buildings there should be a central area for users to sit
// in... 5 benches, each one holds up to five characters... the
// benches form a pentagon facing away from the center... click
// the bench, cut scene of character sitting down, then they can
// look around while sitting." Five benches are the five sides of
// a pentagon around the Anchor spire, backs to the centre, seats
// facing outward. Five seat slots per bench, 25 in all.
export const BENCH_COUNT = 5;
export const SEATS_PER_BENCH = 5;

export function benchLayout(modeId) {
  const literal = modeId === 'literal';
  // Pentagon vertex radius: clear of the spire base (4.6 scaled /
  // 30 literal) and inside the plaza ring (0.09R) in both modes.
  const radius = literal ? 42 : 7.2;
  const apothem = radius * Math.cos(Math.PI / 5);
  const side = 2 * radius * Math.sin(Math.PI / 5);
  const benchLength = side * 0.86;
  const seatDepth = 0.62;
  const seatHeight = 0.48;
  const benches = [];
  for (let i = 0; i < BENCH_COUNT; i += 1) {
    // Outward normal of this pentagon side; bench 0 faces +Z
    // (toward spawn) so the sitting area reads on arrival.
    const angle = Math.PI / 2 + (i / BENCH_COUNT) * Math.PI * 2;
    const nx = Math.cos(angle); const nz = Math.sin(angle);
    const tx = -nz; const tz = nx; // tangent along the bench
    const cx = nx * apothem; const cz = nz * apothem;
    const spacing = (benchLength * 0.8) / (SEATS_PER_BENCH - 1);
    const seats = [];
    for (let s = 0; s < SEATS_PER_BENCH; s += 1) {
      const off = (s - (SEATS_PER_BENCH - 1) / 2) * spacing;
      seats.push({
        bench: i, seat: s,
        x: cx + tx * off, z: cz + tz * off,
        y: seatHeight,
        // Character heading convention: forward = (sin h, cos h).
        heading: Math.atan2(nx, nz),
        standX: cx + tx * off + nx * 1.15,
        standZ: cz + tz * off + nz * 1.15,
      });
    }
    benches.push({
      i, angle, x: cx, z: cz, nx, nz, tx, tz,
      length: benchLength, depth: seatDepth, seatHeight, seats,
    });
  }
  const vertices = [];
  for (let i = 0; i < BENCH_COUNT; i += 1) {
    const a = Math.PI / 2 + ((i + 0.5) / BENCH_COUNT) * Math.PI * 2;
    vertices.push({ x: Math.cos(a) * radius, z: Math.sin(a) * radius });
  }
  return { radius, apothem, side, benchLength, seatDepth, seatHeight, benches, vertices };
}

// Nearest free seat slot to a point (local occupancy set of
// "bench:seat" keys; peers take slots the same way when hosted).
export function nearestSeat(modeId, x, z, occupied = new Set()) {
  let best = null;
  for (const bench of benchLayout(modeId).benches) {
    for (const seat of bench.seats) {
      if (occupied.has(`${seat.bench}:${seat.seat}`)) continue;
      const d = Math.hypot(seat.x - x, seat.z - z);
      if (!best || d < best.dist) best = { ...seat, dist: d };
    }
  }
  return best;
}

// SOLID BUILDINGS + TREES (Merlin, Dec 22 2026): "buildings
// should be solid, trees should be solid, user should be able to
// walk up to the edge of the island and see the ocean." Housing
// collides as its true oriented footprint, trees as trunks, the
// spire and benches too. Fly/swim above a roof or canopy passes
// over it; nothing here is a barrier wall — collision only ever
// pushes the player out of the solid they walked into, sliding
// along it.
export function buildColliders(city, modeId) {
  const literal = modeId === 'literal';
  const colliders = city.housing.map((h) => ({
    kind: 'box', x: h.x, z: h.z, w: h.w, d: h.d, rot: h.rot, h: h.h,
  }));
  for (const t of city.trees) {
    colliders.push({ kind: 'circle', x: t.x, z: t.z, r: 0.36 * t.s, h: t.h * 0.64 });
  }
  colliders.push({
    kind: 'circle', x: 0, z: 0, r: literal ? 30 : 4.6, h: literal ? 260 : 34,
  });
  for (const b of benchLayout(modeId).benches) {
    colliders.push({
      kind: 'box', x: b.x, z: b.z, w: b.length, d: b.depth + 0.25,
      rot: Math.atan2(b.nx, b.nz), h: 1.05, bench: b.i,
    });
  }
  return colliders;
}

export function resolveCollisions(state, colliders, playerRadius = 0.35) {
  let { x, z } = state;
  const y = state.y || 0;
  for (let pass = 0; pass < 2; pass += 1) {
    for (const c of colliders) {
      if (y >= c.h - 0.15) continue; // over the roof / canopy
      if (c.kind === 'circle') {
        const dx = x - c.x; const dz = z - c.z;
        const rr = c.r + playerRadius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-9) { x = c.x + rr; z = c.z; } // dead centre: leave east
        else { x = c.x + (dx / d) * rr; z = c.z + (dz / d) * rr; }
      } else {
        // World -> box local (three.js rotation.y = c.rot):
        // local +X maps to (cos, -sin), local +Z to (sin, cos).
        const dx = x - c.x; const dz = z - c.z;
        const cos = Math.cos(c.rot); const sin = Math.sin(c.rot);
        let lx = dx * cos - dz * sin;
        let lz = dx * sin + dz * cos;
        const hw = c.w / 2; const hd = c.d / 2;
        const qx = Math.max(-hw, Math.min(hw, lx));
        const qz = Math.max(-hd, Math.min(hd, lz));
        const ex = lx - qx; const ez = lz - qz;
        const d2 = ex * ex + ez * ez;
        if (d2 > playerRadius * playerRadius) continue;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          lx = qx + (ex / d) * playerRadius;
          lz = qz + (ez / d) * playerRadius;
        } else {
          // Centre inside the footprint: leave by the nearest face.
          const pushX = hw + playerRadius - Math.abs(lx);
          const pushZ = hd + playerRadius - Math.abs(lz);
          if (pushX < pushZ) lx = Math.sign(lx || 1) * (hw + playerRadius);
          else lz = Math.sign(lz || 1) * (hd + playerRadius);
        }
        x = c.x + lx * cos + lz * sin;
        z = c.z - lx * sin + lz * cos;
      }
    }
  }
  return { ...state, x, z };
}

// DOCK + SPEEDBOAT + PERFECT STORM PORTAL (Merlin, Dec 22 2026):
// "put a dock with a speed boat there. User can take the boat and
// go 200m out in any direction, a portal will appear in front of
// them to pass through, which brings them to the perfect storm."
// The dock runs east off the rim promenade, ramping from deck
// height down to the water; the boat moors beside its end.
export const BOAT_PORTAL_DISTANCE_M = 200;
export const PERFECT_STORM_ROUTE = '/perfect-storm';

export function dockSpec(modeId) {
  const spec = modeSpec(modeId);
  const literal = modeId === 'literal';
  const R = spec.radius;
  const dockStartR = R * 0.93;
  const dockEndR = R + (literal ? 34 : 16);
  const width = literal ? 7 : 4;
  const waterY = -spec.freeboard;
  return {
    angle: 0, // east, along the avenue seam
    dockStartR, dockEndR, width, waterY,
    endY: waterY + 0.7,
    boat: {
      x: dockEndR - 2, z: width / 2 + 2.4, y: waterY,
      heading: Math.atan2(1, 0), // bow east, out to sea
      length: 7.2, beam: 2.7,
    },
    boardX: dockEndR - 2, boardZ: 0,
  };
}

// Walkable dock surface height at a point, or null off the dock.
export function dockGroundY(x, z, modeId) {
  const dock = dockSpec(modeId);
  if (x < dock.dockStartR || x > dock.dockEndR) return null;
  if (Math.abs(z) > dock.width / 2) return null;
  const t = (x - dock.dockStartR) / (dock.dockEndR - dock.dockStartR);
  return dock.endY * Math.max(0, Math.min(1, t));
}

export const BOAT_MAX_SPEED = 30; // derived, Merlin to ratify
export function stepBoat(state, input, dt, modeId) {
  const spec = modeSpec(modeId);
  const throttle = Math.max(-1, Math.min(1, input.y || 0));
  const steer = Math.max(-1, Math.min(1, input.x || 0));
  let speed = state.speed || 0;
  speed += throttle * 9 * dt;
  speed -= speed * 0.35 * dt; // water drag
  speed = Math.max(-6, Math.min(BOAT_MAX_SPEED, speed));
  // Steerage way: the rudder bites with speed, either direction.
  const heading = state.heading
    + steer * dt * 0.85 * Math.max(-1, Math.min(1, speed / 10));
  const x = state.x + Math.sin(heading) * speed * dt;
  const z = state.z + Math.cos(heading) * speed * dt;
  const distanceOut = Math.max(0, Math.hypot(x, z) - spec.radius);
  return {
    ...state, x, z, heading, speed, distanceOut,
    portalReady: distanceOut >= BOAT_PORTAL_DISTANCE_M,
  };
}

// Portal appears in front of the boat once 200 m out.
export function portalSpawn(boat, aheadM = 32) {
  return {
    x: boat.x + Math.sin(boat.heading) * aheadM,
    z: boat.z + Math.cos(boat.heading) * aheadM,
    heading: boat.heading,
    route: PERFECT_STORM_ROUTE,
  };
}

export function portalPassed(boat, portal, radiusM = 8) {
  if (!portal) return false;
  return Math.hypot(boat.x - portal.x, boat.z - portal.z) <= radiusM;
}

// 360° roll: eased full turn, 0..1 -> radians. Slow in, slow out,
// the way a 500 Mt island would actually come over and right itself.
export function rollAngle(t01) {
  const t = Math.max(0, Math.min(1, t01));
  const eased = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
  return eased * Math.PI * 2;
}
export const ROLL_SECONDS = 36;

// DPS / AIS telemetry — deterministic in t so it is testable and
// never flickers randomly. Simulated readout, labelled as such.
export function dpsReadout(t, modeId, roll01 = 0) {
  const spec = modeSpec(modeId);
  const drift = 2.4 + Math.sin(t * 0.11) * 1.8 + Math.sin(t * 0.031) * 1.1;
  const heading = 128 + Math.sin(t * 0.02) * 2.5;
  const wind = 14 + Math.sin(t * 0.07 + 1) * 5;
  const current = 0.8 + Math.sin(t * 0.05 + 2) * 0.35;
  const load = Math.round(38 + Math.sin(t * 0.13) * 14 + Math.abs(Math.sin(t * 0.041)) * 18);
  const rolling = roll01 > 0 && roll01 < 1;
  return {
    mode: spec.label,
    diameterM: Math.round(spec.diameter),
    draftM: Math.round(spec.draft * 10) / 10,
    headingDeg: Math.round(heading * 10) / 10,
    driftM: Math.round(drift * 10) / 10,
    windKt: Math.round(wind),
    currentKt: Math.round(current * 10) / 10,
    thrusterLoadPct: load,
    thrustersOnline: ANCHOR.thrusters,
    dome: rolling ? 'AEGIS SEALED — ROLL PROTOCOL' : 'AEGIS OPEN — SEAL < 8 MIN',
    ais: rolling ? 'AIS: BROADCASTING ROLL WARNING' : 'AIS: BROADCASTING — KEEP CLEAR 1 NM',
    rollDeg: Math.round((rollAngle(roll01) * 180) / Math.PI),
  };
}

// Movement law (pure): joystick x=strafe, y=forward, both -1..1,
// relative to camera yaw — true directions. No barriers anywhere:
// you can walk off the rim, swim under the hull, fly over the dome.
// Ground is the deck inside the radius; outside it you are in the
// sea/air and walk mode holds you at swim height on the waterline.
export function stepPlayer(state, input, dt, modeId) {
  const spec = modeSpec(modeId);
  const fly = !!input.fly;
  const speed = fly ? spec.flySpeed : spec.walkSpeed;
  const sin = Math.sin(state.yaw); const cos = Math.cos(state.yaw);
  // Forward on screen is -Z rotated by yaw; right is +X rotated.
  const fx = -sin; const fz = -cos;
  const rx = cos; const rz = -sin;
  const mx = (fx * input.y + rx * input.x);
  const mz = (fz * input.y + rz * input.x);
  const len = Math.hypot(mx, mz);
  const mag = Math.min(1, Math.hypot(input.x, input.y));
  let { x, y, z } = state;
  if (len > 0.001) {
    x += (mx / len) * mag * speed * dt;
    z += (mz / len) * mag * speed * dt;
  }
  const waterY = -spec.freeboard;
  if (fly) {
    y += (input.up || 0) * speed * 0.62 * dt;
    const floor = waterY - spec.draft - 30;
    const ceil = spec.domeHeight + spec.radius * 0.9;
    y = Math.max(floor, Math.min(ceil, y));
  } else {
    const dockY = dockGroundY(x, z, modeId);
    const onDeck = Math.hypot(x, z) <= spec.radius;
    // Deck, the dock ramp down to the boat, or swimming.
    y = dockY !== null ? dockY : onDeck ? 0 : waterY + 0.4;
  }
  const heading = len > 0.001 ? Math.atan2(mx, mz) : state.heading;
  return { ...state, x, y, z, heading, moving: mag > 0.08 };
}

// LOD tiers for streamed chunks (literal mode especially): detail
// near, silhouette far, culled beyond. Housing (500 instanced)
// always draws; trees/honeycomb chunk-cull by distance.
export function lodTier(distanceM, modeId) {
  const spec = modeSpec(modeId);
  const near = spec.radius * 0.55;
  const far = spec.radius * 1.15;
  if (distanceM <= near) return 'full';
  if (distanceM <= far) return 'reduced';
  return 'culled';
}

export function specRows(modeId) {
  const s = modeSpec(modeId);
  return [
    ['Mode', `${s.label} (${s.scaleText})`],
    ['Diameter', modeId === 'literal' ? '5,000 m (5 km)' : `${Math.round(s.diameter)} m island at 1:20 — literal is 5,000 m`],
    ['Surface area', modeId === 'literal' ? '19.6 km²' : `${s.areaKm2.toFixed(3)} km² scaled — literal 19.6 km²`],
    ['Draft', modeId === 'literal' ? '85 m below the waterline' : `${s.draft} m scaled — literal 85 m`],
    ['Mass', '500,000,000,000 kg (500 Mt)'],
    ['Hull', ANCHOR.hull],
    ['Housing', '500 units, welded to the titanium sub-frame'],
    ['Paths', `${pathSpec(modeId).streets.length} ring streets + ${pathSpec(modeId).spokes} radial lanes between all buildings; every unit fronts a path`],
    ['Central pentagon', '5 benches facing outward, 5 seats each — click a bench to sit and look around'],
    ['Dock + speedboat', 'East rim dock; take the boat 200 m out any direction and a portal to Perfect Storm appears ahead'],
    ['Soil / forest', '300,000 m³ engineered soil, root-locking titanium honeycomb'],
    ['Aegis Dome', 'Polycarbonate-graphene, hermetic seal < 8 min, 360° roll survival'],
    ['Thrusters', '24 azimuth (360°), DPS station-keeping, AIS broadcast'],
  ];
}
