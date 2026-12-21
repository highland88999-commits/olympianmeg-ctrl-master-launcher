// lib/vyraj/world.js
// VYRAJ world layout — pure data + movement math, no three.js.
//
// The Slavic paradise garden — birds, blossom, and endless spring. The user spawns at the The Bird Gate in the south,
// walks north through The Garden Gates, crosses The Bright River on the stone bridge,
// and reaches The Great Oak. Three regions fill the corners. Five standing
// stone arches ring the plaza; walking through one rides the vortex to
// that realm. A bright higher realm: light, not fire — the "torches"
// are glow-lanterns (same Earth 2 light mapping, intensity 10,
// distance 14) with a soft shimmer instead of flame.
//
// Everything here is deterministic (seeded mulberry32) so node tests
// can assert the layout without a browser or WebGL. Mirrors
// lib/nether-realm/world.js (Hades) file-for-file.

// WORLD_RADIUS is the HOME-REGION radius: spawn, the portal, the
// Gates, the palace, the regions and the arches all live inside
// it. The world itself is endless (Merlin, Nov 18, 2026) — no
// clamp, no wall, no turn-back; the ground streams past it.
export const WORLD_RADIUS = 380;

// Spawn: 14m south of the entry portal, facing north (yaw 0 =
// facing -Z) — the player arrives through the portal and walks north.
// Far enough back that the portal reads as a doorway ahead, not a
// wash of color filling the whole view.
export const SPAWN = { x: 0, z: 160, yaw: 0 };

// The entry portal — a real, persistent portal object, not just a
// spawn point. This higher realm is slavic heaven (Merlin, Nov 12);
// the portal system hangs off this anchor next round. The portal is
// the anchor: id 'bird-gate', mythos 'slavic'. Do NOT build the
// mythos menu, the portal gun, or the higher-realms portal in this
// round — see the plan file (~/workspace/your_files/underworld-plan.md,
// "THE PORTAL SYSTEM").
export const ENTRY_PORTAL = {
  id: 'bird-gate',
  key: 'entry',
  name: 'The Bird Gate',
  mythos: 'slavic',
  x: 0,
  z: 146,
  radius: 4,
};

// The Bright River: a bright water band across the whole world. The stone
// bridge is the only crossing — The Garden Gates stand at its south end.
export const RIVER = { zMin: -18, zMax: 18, bridgeHalf: 9 };

// The Garden Gates stand guard at the bridge's south end.
export const GATES = { x: 0, z: 70 };

// The Great Oak: the heart of the realm, on the far bank.
export const GREAT_OAK = { x: 0, z: -130 };

// The three regions.
export const REGIONS = [
  { key: 'bird-fields', name: 'The Bird Fields', x: -160, z: -70, r: 70,
    line: 'Every bird that ever flew home rests here.' },
  { key: 'blossom-meadow', name: 'The Blossom Meadow', x: 160, z: -70, r: 70,
    line: 'Apple blossom falls like snow, all year long.' },
  { key: 'far-shore', name: 'The Far Shore', x: 0, z: -230, r: 80,
    line: 'The edge of the garden, where the sea begins.' }
];

// The five portal arches, west to east along an arc around the plaza
// (radius 55 from the centre). Each walks the user to a live realm.
export const PORTALS = [
  { key: 'nav', label: "Nav", route: '/nav', x: -47.6, z: -102.5 },
  { key: 'helheim', label: "Helheim", route: '/helheim', x: -27.5, z: -82.4 },
  { key: 'nether-realm', label: "Hades", route: '/nether-realm', x: 0.0, z: -75.0 },
  { key: 'styx', label: "The Styx", route: '/styx', x: 27.5, z: -82.4 },
  { key: 'persephone', label: "Persephone's Hall", route: '/persephone', x: 47.6, z: -102.5 }
];

export const PORTAL_TRIGGER_RADIUS = 4.5;

export const WALK_SPEED = 16;
export const RUN_SPEED = 28;

// LIGHT (Merlin, 2026-11-12): real light, Earth 2 torch style.
// The mapping follows lib/building/piece-render.js LIGHT_SPECS exactly
// for the torch-post: intensity 10, distance 14, the light riding at
// the glow. In this bright realm the "flame" is a glow-orb, not fire —
// the two hues mark two kinds of place: blossom for the soft, green
// places; green for the warm, golden ones.
export const TORCH_LIGHT = { intensity: 10, distance: 14 };
export const TORCH_COLORS = {
  blossom: { light: 0xff9ecf, flame: '#ffb3d9', core: '#ffe4f1' },
  green: { light: 0x7dff9a, flame: '#8dffb0', core: '#e2ffe9' },
};

// Mobile light budget: a real point light on every glow would kill a
// phone, so only the route-marking lights carry one (8). Every post
// still shows its glow-orb (no light). With the 4 region lights the
// scene totals 12 point lights. `lit` posts are the pools of light a
// player walks through from the entry to the centre.
export const TORCH_LIGHT_BUDGET = 8;

/**
 * Every glow-post in the world: { id, x, z, hue, lit, place }.
 * Strategic, not scattered — the lights mark the route and guide the
 * eye to the important places: the entry path is lined blossom, the
 * gates and the centre approach glow green, the river crossing and
 * the far bank are lit, every portal arch is flanked, the far region
 * glows heaviest.
 */
export function makeTorches() {
  const torches = [];
  const add = (x, z, hue, lit, place) => {
    torches.push({ id: torches.length, x, z, hue, lit, place });
  };

  // The entry path, lined blossom: stations from the spawn (0,150) to
  // the gates (0,70), both sides of the way in.
  for (const z of [140, 125, 110, 95, 80]) {
    add(-4, z, 'blossom', z === 140, 'entry');
    add(4, z, 'blossom', z === 110, 'entry');
  }
  // The gates, ringed green: flanks at the approach, the pillars,
  // and the gates themselves.
  for (const z of [84, 70, 56]) {
    add(-9, z, 'green', false, 'gates');
    add(9, z, 'green', z === 70, 'gates');
  }
  // The river crossing, blossom: both banks, flanking the bridge ends.
  add(-11, 22, 'blossom', true, 'river');
  add(11, 22, 'blossom', false, 'river');
  add(-11, -22, 'blossom', false, 'river');
  add(11, -22, 'blossom', false, 'river');
  // The far-bank approach to the centre, green: bridge to plaza.
  for (const z of [-30, -45, -60]) {
    add(-4, z, 'green', z === -30, 'approach');
    add(4, z, 'green', z === -60, 'approach');
  }
  // Every portal arch, flanked green — just outside the 4.5m trigger
  // so the glow never trips the travel.
  for (const p of PORTALS) {
    add(p.x - 4.5, p.z + 2, 'green', false, 'arch');
    add(p.x + 4.5, p.z + 2, 'green', p.key === 'nether-realm', 'arch');
  }
  // The far region, heaviest light: a ring of green around the rim.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    add(Math.cos(a) * 60, -230 + Math.sin(a) * 60, 'green', i === 0, 'far-region');
  }
  // The west region's edges, blossom: a soft rim around the field.
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    add(-160 + Math.cos(a) * 55, -70 + Math.sin(a) * 55, 'blossom', false, 'west-region');
  }

  return torches;
}

/** Seeded RNG (mulberry32) — same generator the rest of the repo inlines. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dist2(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

/**
 * Forward vector for a camera yaw (three.js convention: camera looks
 * down -Z at yaw 0, rotation.y = yaw). yaw 0 faces north (-Z).
 */
export function forward(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Right vector for a camera yaw. */
export function right(yaw) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

/**
 * Is a step from (x0, z0) to (x1, z1) blocked by The Bright River?
 * The river bars every crossing except the stone bridge (|x| <= 9),
 * and you cannot step into the water itself outside the bridge.
 */
export function stepBlockedByRiver(x0, z0, x1, z1) {
  // Destination inside the water, off the bridge: blocked.
  if (z1 > RIVER.zMin && z1 < RIVER.zMax && Math.abs(x1) > RIVER.bridgeHalf) return true;
  // Segment straddles the band: find where it meets z = 0.
  const crosses = (z0 > RIVER.zMax && z1 < RIVER.zMin) || (z0 < RIVER.zMin && z1 > RIVER.zMax);
  if (!crosses) return false;
  const t = (0 - z0) / (z1 - z0);
  const xCross = x0 + t * (x1 - x0);
  return Math.abs(xCross) > RIVER.bridgeHalf;
}

/**
 * One movement step: apply the delta, then enforce the river. The
 * world has no edge any more (Merlin, Nov 18, 2026 — endless), so
 * there is nothing else to enforce: a step past the old 380 m rim
 * lands where it lands. Returns { x, z, blocked } — blocked is
 * true when the river stopped the step (the player stays where
 * they were).
 */
export function stepPosition(x0, z0, dx, dz) {
  const x1 = x0 + dx;
  const z1 = z0 + dz;
  if (stepBlockedByRiver(x0, z0, x1, z1)) return { x: x0, z: z0, blocked: true };
  return { x: x1, z: z1, blocked: false };
}

/** Plain-English name of the place at (x, z). */
export function regionAt(x, z) {
  for (const r of REGIONS) {
    if (dist2(x, z, r.x, r.z) < r.r) return r.name;
  }
  if (dist2(x, z, GREAT_OAK.x, GREAT_OAK.z) < 40) return 'The Great Oak';
  if (dist2(x, z, GATES.x, GATES.z) < 25) return 'The Garden Gates';
  if (z > RIVER.zMin && z < RIVER.zMax) return 'The Bright River';
  if (dist2(x, z, SPAWN.x, SPAWN.z) < 25) return 'The Bird Gate';
  return 'Vyraj';
}

/** The portal arch within trigger range of (x, z), or null. */
export function nearestPortal(x, z, maxDist = PORTAL_TRIGGER_RADIUS) {
  let best = null;
  let bestD = maxDist;
  for (const p of PORTALS) {
    const d = dist2(x, z, p.x, p.z);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

/**
 * Deterministic set dressing: bright pools, standing stones, pillars,
 * and drifting light. All positions avoid the river band, the plaza,
 * the portal arc, and the spawn.
 */
export function makeWorld(seed = 1337) {
  const rand = mulberry32(seed);
  const farFrom = (x, z) =>
    Math.abs(z) > 30 &&
    dist2(x, z, GREAT_OAK.x, GREAT_OAK.z) > 75 &&
    dist2(x, z, SPAWN.x, SPAWN.z) > 40 &&
    !PORTALS.some((p) => dist2(x, z, p.x, p.z) < 15);

  const scatter = (count, minR, maxR) => {
    const out = [];
    let guard = 0;
    while (out.length < count && guard < count * 60) {
      guard += 1;
      const a = rand() * Math.PI * 2;
      const r = minR + rand() * (maxR - minR);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (farFrom(x, z)) out.push({ x, z });
    }
    return out;
  };

  const inDisc = (cx, cz, r, count) => {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (r - 8);
      out.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr });
    }
    return out;
  };

  const pools = scatter(5, 60, 320).map((p, i) => ({ ...p, r: 6 + rand() * 8, id: i }));
  const westStones = inDisc(-160, -70, 70, 10).map((p, i) => ({ ...p, h: 3 + rand() * 5, id: i }));
  const eastPillars = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    eastPillars.push({ x: 160 + Math.cos(a) * 34, z: -70 + Math.sin(a) * 34, h: 7 + rand() * 2, id: i });
  }
  const northPits = inDisc(0, -230, 80, 5).map((p, i) => ({ ...p, r: 4 + rand() * 3, id: i }));
    // POPULATION RULE (Merlin, Nov 14 ~22:57): more than one copy of
  // every creature, spread out across maps — 18 copies across all
  // three region discs (8 + 6 + 4), never a single cluster. The cap
  // stays 18; only the distribution changed.
const drifters = [
    ...inDisc(-160, -70, 70, 8).map((p, i) => ({ ...p, id: `w${i}`, slow: 0.3 + rand() * 0.4 })),
    ...inDisc(0, -230, 80, 6).map((p, i) => ({ ...p, id: `n${i}`, slow: 0.3 + rand() * 0.4 })),
    ...inDisc(160, -70, 70, 4).map((p, i) => ({ ...p, id: `e${i}`, slow: 0.3 + rand() * 0.4 })),
  ];

  return { pools, westStones, eastPillars, northPits, drifters };
}
