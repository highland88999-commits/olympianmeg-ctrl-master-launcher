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
    const onDeck = Math.hypot(x, z) <= spec.radius;
    y = onDeck ? 0 : waterY + 0.4; // deck, or swimming at the surface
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
    ['Soil / forest', '300,000 m³ engineered soil, root-locking titanium honeycomb'],
    ['Aegis Dome', 'Polycarbonate-graphene, hermetic seal < 8 min, 360° roll survival'],
    ['Thrusters', '24 azimuth (360°), DPS station-keeping, AIS broadcast'],
  ];
}
