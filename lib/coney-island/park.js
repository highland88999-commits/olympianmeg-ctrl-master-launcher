// lib/coney-island/park.js — Coney Island amusement park, pure
// layout + ride registry (Merlin, Dec 16 2026). One walkable 3D
// park holding every core ride; the scene renders what this module
// says so layout, proximity and tests cannot disagree.
//
// Entry: Merlin's order is $2 LATER — no payment gate until the
// park is built and worth it. ENTRY.charging stays false and the
// gate sign says so honestly. Flipping charging on is a money
// decision for Merlin, not a code default.
//
// No-barrier law: the fence and ride rails are scenery with open
// gates; nothing here clamps movement. Boardwalk, beach and ocean
// beyond the gate are walkable too.
//
// Axes: x east, z south. Boardwalk + beach + ocean are south
// (+z), the park midway is north of the Luna Park gate arch.

export const ENTRY = Object.freeze({
  priceUsd: 2,
  charging: false, // foundation first — free while we build
  sign: 'Entry $2 — free until Merlin switches charging on',
});

export const SPAWN = Object.freeze({ x: 0, z: 68, yaw: 0 }); // boardwalk, facing the gate (-z)
export const GATE = Object.freeze({ x: 0, z: 52, name: 'Luna Park gate' });
export const BOARDWALK = Object.freeze({ minZ: 54, maxZ: 76, minX: -140, maxX: 140 });
export const BEACH = Object.freeze({ minZ: 76, maxZ: 106 });
export const OCEAN_Z = 106; // water from here south, endless

// Core park rides. radius = footprint circle for layout spacing
// and walk-up detection (RIDE orb appears inside radius + 6 m).
// legacyRoute = the old standalone program this ride replaces;
// those routes now redirect into the park.
export const RIDES = Object.freeze([
  { id: 'carousel', name: 'Carousel', x: -35, z: 12, radius: 13, legacyRoute: '/merry-go-round',
    blurb: 'Painted horses bobbing on brass poles under a striped canopy — bright boardwalk all around, no black void.' },
  { id: 'cyclone', name: 'Cyclone Coaster', x: 35, z: -42, radius: 34, legacyRoute: '/rollercoaster',
    blurb: 'Wooden coaster in the Cyclone spirit: lattice supports, steep first drop, train always running.' },
  { id: 'wonder-wheel', name: 'Wonder Wheel', x: -62, z: -38, radius: 20, legacyRoute: null,
    blurb: 'The 1920 eccentric wheel: gondolas swing as they circle over the boardwalk and ocean.' },
  { id: 'water-slide', name: 'Water Slides', x: 62, z: 8, radius: 22, legacyRoute: '/water-slide',
    blurb: 'Six world slides off one tower — jungle, Mars, Olympus gold, ice, neon, volcano — open U-flumes, real flowing water, splash pools.' },
  { id: 'hall-of-mirrors', name: 'Hall of Mirrors', x: -68, z: 22, radius: 14, legacyRoute: '/hall-of-mirrors',
    blurb: 'Funhouse facade; ride glides the mirror corridor inside.' },
  { id: 'bumper-cars', name: 'Bumper Cars', x: -2, z: 18, radius: 16, legacyRoute: null,
    blurb: 'Sparking ceiling grid, cars bumping around the arena.' },
  { id: 'drop-tower', name: 'Drop Tower', x: 28, z: 22, radius: 10, legacyRoute: null,
    blurb: 'Slow climb over the whole park, then the drop.' },
  { id: 'swing-ride', name: 'Swing Ride', x: -18, z: -30, radius: 15, legacyRoute: null,
    blurb: 'Chairs on chains fly out as the tower spins.' },
]);

export const rideById = (id) => RIDES.find((r) => r.id === id) || null;

// Nearest ride whose walk-up ring the player stands in, else null.
export function nearestRide(x, z, pad = 6) {
  let best = null;
  let bestD = Infinity;
  for (const r of RIDES) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d <= r.radius + pad && d < bestD) { best = r; bestD = d; }
  }
  return best;
}

// Layout proof: footprint circles must not overlap (midway paths
// stay walkable between rides).
export function overlappingRides() {
  const pairs = [];
  for (let i = 0; i < RIDES.length; i++) {
    for (let j = i + 1; j < RIDES.length; j++) {
      const a = RIDES[i];
      const b = RIDES[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius) pairs.push([a.id, b.id]);
    }
  }
  return pairs;
}

// Old standalone ride programs replaced by the park. Their routes
// redirect to /coney-island (bookmarks and menus keep working).
export const LEGACY_REDIRECTS = Object.freeze({
  '/merry-go-round': '/coney-island',
  '/rollercoaster': '/coney-island',
  '/water-slide': '/coney-island',
  '/hall-of-mirrors': '/coney-island',
});

// Games, not park rides — left standing as their own programs.
export const GAMES_LEFT_STANDING = Object.freeze([
  '/tidal-rush', '/trampoline', '/luge', '/omega-pinball',
]);

// NYC mirror link: the Wonder Wheel landmark already stands in
// Brooklyn in the NYC world (lib/nyc/geography.js); its gate is
// the portal into this park, and this park's gate portals back.
export const NYC_PORTAL = Object.freeze({
  route: '/new-york-city',
  landmarkId: 'coney-wonder-wheel',
  landmarkX: 780,
  landmarkZ: 1085,
  portalRadius: 60,
});
export const nearNycPortal = (x, z) =>
  Math.hypot(x - NYC_PORTAL.landmarkX, z - NYC_PORTAL.landmarkZ) <= NYC_PORTAL.portalRadius;
