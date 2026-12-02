// lib/fortress/pluto.js — Fortress of Solitude on Pluto: pure ground +
// levitation math. No DOM, no three.js, no React — headless-testable in
// node (tests/fortress-pluto.test.mjs).
//
// Merlin (Nov 28 ~03:00-03:01): the Fortress is a 3D space inside a
// frozen world (Pluto), CGI. Users LAND on the floor that holds the
// crystals. If they walk off the edge they LEVITATE — they hover, they
// do not fall and do not die. A gravity-off switch lets them rise again;
// switching gravity back on brings them back down.
//
// Geometry (all heights are feet Y; the disc top is y = 0):
//   - the crystal floor is a flat disc, radius DISC_FLAT_R, top y = 0.
//   - a gentle ice slope runs from DISC_FLAT_R out to DISC_RIM_R,
//     down to the Pluto ice plain at ICE_Y.
//   - the ice plain stretches unbounded (no barriers, no walls).
// The vertical state machine:
//   grounded -> (walk off the flat top, gravity on) -> levitating
//   levitating -> (drift back over the disc) -> grounded
//   grounded | levitating -> (gravity off) -> rising
//   rising -> (gravity on) -> descending -> (reach ground) -> grounded
// Levitation holds you at disc-top height; you never fall. Rising caps
// at MAX_RISE_Y so nobody gets lost above the world.

/** Radius of the flat crystal-floor top, in world units. */
export const DISC_FLAT_R = 13;
/** Radius where the ice slope meets the Pluto plain. */
export const DISC_RIM_R = 16;
/** Height of the flat crystal-floor top (feet Y). */
export const DISC_Y = 0;
/** Height of the Pluto ice plain (feet Y). */
export const ICE_Y = -1.2;
/** Rise speed with gravity off, world units per second. */
export const RISE_SPEED = 3;
/** Descent speed with gravity back on, world units per second. */
export const DESCEND_SPEED = 4;
/** Highest the gravity-off rise can take you (feet Y). */
export const MAX_RISE_Y = 30;
/** Horizontal speed while levitating (slow drift), world units/s. */
export const LEVITATE_SPEED = 3;
/** Horizontal speed while rising or descending, world units/s. */
export const AIR_SPEED = 4;
/** Normal walk speed on solid ground, world units/s. */
export const PLUTO_WALK_SPEED = 10;

/** Ground height (feet Y) at a horizontal position. */
export function plutoGroundHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r <= DISC_FLAT_R) return DISC_Y;
  if (r >= DISC_RIM_R) return ICE_Y;
  const t = (r - DISC_FLAT_R) / (DISC_RIM_R - DISC_FLAT_R);
  return DISC_Y + (ICE_Y - DISC_Y) * t;
}

/** True while standing over the flat crystal-floor top. */
export function isOnDisc(x, z) {
  return Math.hypot(x, z) <= DISC_FLAT_R;
}

/** Distance in world units from the flat disc edge (0 while on it). */
export function distanceToDisc(x, z) {
  return Math.max(0, Math.hypot(x, z) - DISC_FLAT_R);
}

/** Horizontal speed for a vertical mode. */
export function speedForMode(mode) {
  if (mode === 'levitating') return LEVITATE_SPEED;
  if (mode === 'rising' || mode === 'descending') return AIR_SPEED;
  return PLUTO_WALK_SPEED;
}

/**
 * Create the vertical state. x/z is the spawn (the landing point on
 * the crystal floor); y starts at the disc top, gravity on.
 */
export function createPlutoState({ x = 0, z = 12 } = {}) {
  return {
    mode: 'grounded',
    y: DISC_Y,
    gravityOn: true,
    onDisc: isOnDisc(x, z),
  };
}

/**
 * Advance the vertical state one frame. Mutates and returns state.
 * @param {object} state the Pluto vertical state (from createPlutoState)
 * @param {{ x: number, z: number, gravityOn: boolean, dt?: number }} input
 * current horizontal position, the gravity switch, seconds since last frame
 */
export function stepPluto(state, { x, z, gravityOn, dt = 0.016 } = {}) {
  const ground = plutoGroundHeight(x, z);
  const onDisc = isOnDisc(x, z);
  const wasOnDisc = state.onDisc;
  state.gravityOn = !!gravityOn;

  if (state.mode === 'grounded') {
    if (!gravityOn) {
      state.mode = 'rising';
    } else if (wasOnDisc && !onDisc) {
      // Walked off the flat top with gravity on: the crystal field
      // catches you — you levitate at disc-top height, you do not fall.
      state.mode = 'levitating';
      state.y = DISC_Y;
    } else {
      state.y = ground;
    }
  } else if (state.mode === 'levitating') {
    state.y = DISC_Y;
    if (!gravityOn) {
      state.mode = 'rising';
    } else if (onDisc) {
      // Drifted back over the floor: the floor takes you again.
      state.mode = 'grounded';
      state.y = DISC_Y;
    }
  } else if (state.mode === 'rising') {
    if (gravityOn) {
      state.mode = 'descending';
    } else {
      state.y = Math.min(MAX_RISE_Y, state.y + RISE_SPEED * dt);
    }
  } else if (state.mode === 'descending') {
    if (!gravityOn) {
      state.mode = 'rising';
    } else {
      state.y -= DESCEND_SPEED * dt;
      if (state.y <= ground) {
        state.y = ground;
        state.mode = 'grounded';
      }
    }
  }

  state.onDisc = onDisc;
  return state;
}

/**
 * Solid colliders for the crystal ring, from the vault matrix: one
 * circle per crystal at its ring position (radius 11, matching the
 * scene). The walker never passes through a crystal.
 */
export function crystalColliders(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) return [];
  return matrix.map((node, i) => {
    const angle = (i / matrix.length) * Math.PI * 2;
    return { x: Math.cos(angle) * 11, z: Math.sin(angle) * 11, r: 0.9 };
  });
}

// ---------------------------------------------------------------------------
// The mountains: deterministic ice spires + near shards (winter portals,
// Merlin Dec 1). The spire/shard layout is the world seed — the same
// mulberry32 sequence PlutoWorld.jsx always ran, now in one place so the
// world builder and the winter portals agree on where every mountain
// stands. The sequence is pinned by tests/fortress-winter-portals.test.mjs
// (positions computed from the original loop before this move) — if the
// replay drifts, the test fails instead of the mountains moving.
// ---------------------------------------------------------------------------

/** Deterministic pseudo-random so the spires sit in the same places
 * every visit (no reshuffle on reload). Moved verbatim from
 * components/fortress/PlutoWorld.jsx. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seed for the mountain layout (the spires, then the shards). */
export const PLUTO_MOUNTAIN_SEED = 20261128;

/** How many ice spires stand on the plain. */
export const PLUTO_SPIRE_COUNT = 12;
/** How many small shards stand near the platform. */
export const PLUTO_SHARD_COUNT = 6;

/**
 * The 12 ice spires, in build order. Consumes exactly 5 rand calls per
 * spire (angle, dist, height, radius, rotation) — the same calls, in the
 * same order, PlutoWorld.jsx always made. Returns [{ i, angle, dist, h,
 * r, rotY, x, y, z }] with (x, z) the cone centre on the ice plain.
 */
export function plutoSpires(rand) {
  const spires = [];
  for (let i = 0; i < PLUTO_SPIRE_COUNT; i++) {
    const angle = (i / PLUTO_SPIRE_COUNT) * Math.PI * 2 + rand() * 0.4;
    const dist = 70 + rand() * 150;
    const h = 14 + rand() * 28;
    const r = 3 + rand() * 6;
    const rotY = rand() * Math.PI;
    spires.push({
      i, angle, dist, h, r, rotY,
      x: Math.cos(angle) * dist,
      y: ICE_Y + h / 2,
      z: Math.sin(angle) * dist,
    });
  }
  return spires;
}

/**
 * The 6 small shards near the platform. Call with the SAME rand AFTER
 * plutoSpires(rand) — the shards continue the sequence (5 calls each:
 * angle, dist, height, radius, tilt), exactly as PlutoWorld.jsx always
 * did. Returns [{ i, angle, dist, h, r, rotZ, x, y, z }].
 */
export function plutoShards(rand) {
  const shards = [];
  for (let i = 0; i < PLUTO_SHARD_COUNT; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 20 + rand() * 18;
    const h = 3 + rand() * 4;
    const r = 1 + rand();
    const rotZ = (rand() - 0.5) * 0.3;
    shards.push({
      i, angle, dist, h, r, rotZ,
      x: Math.cos(angle) * dist,
      y: ICE_Y + h / 2,
      z: Math.sin(angle) * dist,
    });
  }
  return shards;
}

/** The whole mountain layout in one call: { spires, shards }. The
 * spires are the 12 seeded mountains PLUS the 9 fixed outer mountains
 * (below) — 21 in all. The seeded twelve never move: they come from
 * the untouched mulberry32 sequence, and the outer nine are fixed
 * data, never rand. */
export function plutoLayout() {
  const rand = mulberry32(PLUTO_MOUNTAIN_SEED);
  const seeded = plutoSpires(rand);
  const outer = PLUTO_OUTER_SPIRES.map((s, j) => {
    const angle = (s.angleDeg * Math.PI) / 180;
    return {
      i: PLUTO_SPIRE_COUNT + j,
      angle, dist: s.dist, h: s.h, r: s.r, rotY: s.rotY,
      x: Math.cos(angle) * s.dist,
      y: ICE_Y + s.h / 2,
      z: Math.sin(angle) * s.dist,
    };
  });
  return { spires: [...seeded, ...outer], shards: plutoShards(rand) };
}

// ---------------------------------------------------------------------------
// The outer mountains (winter portals, Merlin Dec 1): the Fortress
// world holds 13 mountain-face portals but only 12 seeded spires, and
// the frost order needs mountains WITHOUT portals. Nine fixed outer
// spires close the gap: the 13 portals take the 13 nearest spires
// (the 12 seeded + the nearest outer, 235 m) and the 8 furthest outer
// spires wear the frost. Fixed positions in the angular gaps of the
// seeded ring, 235–320 m out — the near skyline never changes, and
// the seeded sequence above is untouched, so the twelve mountains
// Merlin knows stay exactly where they are.
// ---------------------------------------------------------------------------

/** Fixed outer spires: { angleDeg, dist, h, r, rotY }. Indices 12–20. */
export const PLUTO_OUTER_SPIRES = Object.freeze([
  { angleDeg: 262, dist: 235, h: 30, r: 6, rotY: 0.3 },
  { angleDeg: 175, dist: 250, h: 38, r: 7, rotY: 1.1 },
  { angleDeg: 5, dist: 265, h: 26, r: 5.5, rotY: 2.0 },
  { angleDeg: 212, dist: 280, h: 42, r: 8, rotY: 0.7 },
  { angleDeg: 335, dist: 245, h: 22, r: 5, rotY: 1.6 },
  { angleDeg: 100, dist: 295, h: 34, r: 6.5, rotY: 2.5 },
  { angleDeg: 290, dist: 310, h: 28, r: 6, rotY: 0.9 },
  { angleDeg: 60, dist: 320, h: 36, r: 7.5, rotY: 1.9 },
  { angleDeg: 145, dist: 305, h: 24, r: 5, rotY: 2.8 },
]);
