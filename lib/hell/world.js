// lib/hell/world.js
// HELL world layout — pure data + movement math, no three.js.
//
// Abandon all hope — the pit, the burning plain, and the frozen deep.
// The user spawns at the Descent in the south, walks north through the
// Gates, crosses The Phlegethon on the stone bridge, and reaches
// The Pit. The Burning Plain lies west, the Lake of Fire east, the Frozen Deep far north.
// Portal arches ring the plaza on the pit's south side, and one
// more stands on the pit's far (north) side — the Skyscraper Hub
// arch (Merlin, Dec 22, 2026), so Hell walks straight back to the
// hub. Walking through an arch rides the vortex to that realm. Base shell only — no game mechanics, no mythos menu,
// no portal gun, no higher-realms portal (see the plan file,
// ~/workspace/your_files/underworld-plan.md, "THE PORTAL SYSTEM").
//
// Everything here is deterministic (seeded mulberry32) so node tests
// can assert the layout without a browser or WebGL.

// WORLD_RADIUS is the HOME-REGION radius: spawn, the portal, the
// Gates, the palace, the regions and the arches all live inside
// it. The world itself is endless (Merlin, Nov 18, 2026) — no
// clamp, no wall, no turn-back; the ground streams past it.
export const WORLD_RADIUS = 380;

// Spawn: 14m south of the Descent portal, facing north (yaw 0 =
// facing -Z) — the player arrives through the portal and walks north.
export const SPAWN = { x: 0, z: 160, yaw: 0 };

// The Descent portal — a real, persistent portal object, not just a
// spawn point. This nether-realm is Christian hell (Merlin, Nov 12);
// other mythologies get their own nether-realms. Next round hangs the
// mythos-chooser menu off this portal. The portal is the anchor: id
// 'descent-portal', mythos 'christian'. Do NOT build the menu, the
// portal gun, or the higher-realms portal in this round.
export const DESCENT_PORTAL = {
  id: 'descent-portal',
  key: 'descent',
  name: 'The Descent',
  mythos: 'christian',
  x: 0,
  z: 146,
  radius: 4,
};

// The Phlegethon: Phlegethon, the river of boiling blood. The stone bridge is the only crossing
// — the Gates stand at its south end.
export const RIVER = { zMin: -18, zMax: 18, bridgeHalf: 9 };

// The Gates stand guard at the bridge's south end.
export const GATES = { x: 0, z: 70 };

// The Pit, on the far bank.
export const PIT = { x: 0, z: -130 };

// The three regions.
export const REGIONS = [
  { key: 'burning-plain', name: 'The Burning Plain', x: -160, z: -70, r: 70,
    line: 'Red sand burns underfoot. There is no shade here.' },
  { key: 'lake-of-fire', name: 'The Lake of Fire', x: 160, z: -70, r: 70,
    line: 'Fire that never goes out, burning on the water.' },
  { key: 'frozen-deep', name: 'The Frozen Deep', x: 0, z: -230, r: 80,
    line: 'The bottom of Hell is ice. The cold bites harder than the fire.' },
];

// The portal arches: five on an arc around the plaza (Styx arch deleted Dec 26 with its realm) (radius 55 from
// the landmark, south side of the pit), plus one more on the OTHER
// side of the pit (Merlin, Dec 22, 2026): the Skyscraper Hub arch
// at (0, -168), due north of The Pit (0, -130) — 38 m from the pit
// centre, clear of its 18 m crater disc and 14 m spike ring, on the
// Frozen Deep's southern ground (that disc, centre (0, -230) r 80,
// reaches z = -150, so the arch stands just inside its rim; the
// seeded frozen spikes and shades all land far from it, and the
// only movement bar in this world is the river, so it is walkable).
// Each arch walks the user to a live realm — the first realm,
// Hades (/nether-realm), plus existing hell realms, plus the Rider
// (Merlin, Dec 5 ~19:44: "If no portal yet, put the portal in
// /hell" — east end of the arc, leads to the
// Rider's world), plus the hub. Never a sibling nether-realm:
// those do not exist yet. An arch with no doorway graphic (the
// Skyscraper Hub included) shows the plain glow disc — unknown
// keys are simply absent from useArchTextures by design, and the
// scene renders every arch generically from this list, label and
// all; travel is the generic onPortal/nearestPortal path.
export const PORTALS = [
  { key: 'nether-realm', label: 'Hades', route: '/nether-realm', x: -53.1, z: -115.8 },
  { key: 'cerberus', label: 'Cerberus', route: '/cerberus', x: 0.0, z: -75.0 },
  { key: 'erebus', label: 'Erebus', route: '/erebus', x: 33.5, z: -86.4 },
  { key: 'zeus-v-hades', label: 'Zeus v Hades', route: '/zeus-v-hades', x: 53.1, z: -115.8 },
  { key: 'ghost-rider', label: 'The Rider', route: '/ghost-rider', x: 54.9, z: -133.6 },
  { key: 'skyscraper', label: 'Skyscraper Hub', route: '/skyscraper', x: 0, z: -168 },
];

export const PORTAL_TRIGGER_RADIUS = 4.5;

export const WALK_SPEED = 16;
export const RUN_SPEED = 28;

// FIRE (Merlin, 2026-11-12): real light, Earth 2 torch style.
// The mapping follows lib/building/piece-render.js LIGHT_SPECS exactly
// for the yellow torch-post: warm fire tone 0xff9a3c, intensity 10,
// distance 14, the light riding at the flame. ember is the same
// discipline in the other hue of this world. The two hues mark two
// kinds of place: ember for the cold, ghostly places (the Descent, the river banks, the Lake of Fire); yellow for the warm ones (the Gates, the plaza approach, the Frozen Deep rim).
export const TORCH_LIGHT = { intensity: 10, distance: 14 };
export const TORCH_COLORS = {
  ember: { light: 0xff3d00, flame: '#ff5a1a', core: '#ffd27a' },
  yellow: { light: 0xff9a3c, flame: '#ffb03a', core: '#ffe1a8' },
};

// Mobile light budget: a real point light on every flame would kill a
// phone, so only the route-marking fires carry one (8). Every torch
// still shows its flame (emissive cone, no light). With the 4 region
// lights the scene totals 12 point lights.
export const TORCH_LIGHT_BUDGET = 8;

/**
 * Every torch in the world: { id, x, z, hue, lit, place }.
 * Strategic, not scattered — the flames mark the route and guide the
 * eye to the important places: the Descent path is lined ember, the
 * Gates are ringed yellow, the river crossing and the far bank are
 * lit, every portal arch is flanked, the far region burns heaviest.
 */
export function makeTorches() {
  const torches = [];
  const add = (x, z, hue, lit, place) => {
    torches.push({ id: torches.length, x, z, hue, lit, place });
  };

  // The Descent path, lined ember: stations from the spawn (0,150) to
  // the Gates (0,70), both sides of the way down.
  for (const z of [140, 125, 110, 95, 80]) {
    add(-4, z, 'ember', z === 140, 'descent');
    add(4, z, 'ember', z === 110, 'descent');
  }
  // The Gates, ringed yellow: flanks at the approach and the pillars.
  for (const z of [84, 70, 56]) {
    add(-9, z, 'yellow', false, 'gates');
    add(9, z, 'yellow', z === 70, 'gates');
  }
  // The river crossing, ember: both banks, flanking the bridge ends.
  add(-11, 22, 'ember', true, 'river');
  add(11, 22, 'ember', false, 'river');
  add(-11, -22, 'ember', false, 'river');
  add(11, -22, 'ember', false, 'river');
  // The far-bank approach to The Pit, yellow: bridge to plaza.
  for (const z of [-30, -45, -60]) {
    add(-4, z, 'yellow', z === -30, 'landmark-approach');
    add(4, z, 'yellow', z === -60, 'landmark-approach');
  }
  // Every portal arch, flanked yellow — just outside the 4.5m trigger
  // so the flame never trips the travel.
  for (const p of PORTALS) {
    add(p.x - 4.5, p.z + 2, 'yellow', false, 'arch');
    add(p.x + 4.5, p.z + 2, 'yellow', p.key === 'nether-realm', 'arch');
  }
  // The far north region, heaviest fire: a ring of yellow around the rim.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    add(Math.cos(a) * 60, -230 + Math.sin(a) * 60, 'yellow', i === 0, 'north');
  }
  // The east region's edges, ember: a cold rim around it.
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    add(160 + Math.cos(a) * 55, -70 + Math.sin(a) * 55, 'ember', false, 'east');
  }
  // The landmark itself, ringed yellow.
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    add(Math.cos(a) * 24, -130 + Math.sin(a) * 24, 'yellow', false, 'landmark');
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
 * Is a step from (x0, z0) to (x1, z1) blocked by The Phlegethon?
 * The river bars every crossing except the stone bridge (|x| <= 9),
 * and you cannot step into the water itself outside the bridge.
 */
export function stepBlockedByRiver(x0, z0, x1, z1) {
  // NEVER TRAP (Merlin, Dec 27 2026): a walker already standing in
  // the water off the bridge — landed there by a respawn, a ferry,
  // or a restored pose — can always step out. Without this, every
  // destination inside the 36 m band was blocked and no single
  // step could leave it: movement died completely. Entering the
  // water from dry ground stays blocked below; escaping never is.
  if (z0 > RIVER.zMin && z0 < RIVER.zMax && Math.abs(x0) > RIVER.bridgeHalf) return false;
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
  if (dist2(x, z, PIT.x, PIT.z) < 40) return 'The Pit';
  if (dist2(x, z, GATES.x, GATES.z) < 25) return 'The Gates';
  if (z > RIVER.zMin && z < RIVER.zMax) return 'The Phlegethon';
  if (dist2(x, z, SPAWN.x, SPAWN.z) < 25) return 'The Descent';
  return 'Hell';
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
 * Deterministic set dressing: fire pools, standing stones/pillars,
 * region dressing, drifting shades. All positions avoid the river
 * band, the plaza, the portal arc, and the spawn.
 */
export function makeWorld(seed = 1338) {
  const rand = mulberry32(seed);
  const farFrom = (x, z) =>
    Math.abs(z) > 30 &&
    dist2(x, z, PIT.x, PIT.z) > 75 &&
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

  const lavaPools = scatter(5, 60, 320).map((p, i) => ({ ...p, r: 6 + rand() * 8, id: i }));
  const plainStones = inDisc(-160, -70, 70, 10).map((p, i) => ({ ...p, h: 3 + rand() * 5, id: i }));
  const lakeFlames = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    lakeFlames.push({ x: 160 + Math.cos(a) * 34, z: -70 + Math.sin(a) * 34, h: 7 + rand() * 2, id: i });
  }
  const frozenSpikes = inDisc(0, -230, 80, 5).map((p, i) => ({ ...p, r: 4 + rand() * 3, id: i }));
    // POPULATION RULE (Merlin, Nov 14 ~22:57): more than one copy of
  // every creature, spread out across maps — 18 copies across all
  // three region discs (8 + 6 + 4), never a single cluster. The cap
  // stays 18; only the distribution changed.
const shades = [
    ...inDisc(-160, -70, 70, 8).map((p, i) => ({ ...p, id: `a${i}`, slow: 0.3 + rand() * 0.4 })),
    ...inDisc(0, -230, 80, 6).map((p, i) => ({ ...p, id: `t${i}`, slow: 0.3 + rand() * 0.4 })),
    ...inDisc(160, -70, 70, 4).map((p, i) => ({ ...p, id: `e${i}`, slow: 0.3 + rand() * 0.4 })),
  ];

  return { lavaPools, plainStones, lakeFlames, frozenSpikes, shades };
}
