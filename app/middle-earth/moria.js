/* MORIA — THE DWARVEN UNDERGROUND CITY (Merlin, Nov 28 ~16:45).
 *
 * Walkable 3D CGI Moria, following the Gondor pattern: interiors
 * at far coordinates in the Rivendell pod's endless space (the
 * West-gate is east of Rivendell, the lore-nearest host), reached
 * by walking through doors (teleports, no locked doors, no
 * barriers). The user IS the light in the dark tunnels — but only
 * as a faint fill (Merlin, Nov 28 ~16:54): the lighting is FIRE
 * TORCHES (warm flickering flame, the everyday light) and
 * ARKENSTONE LIGHTS (great white jewels with cold white radiance,
 * the centrepieces of the great spaces).
 *
 * THE FIVE RINGS (Merlin, Nov 28 ~16:44): Hoard → treasure vault;
 * Oresight → deep mine; Anvil → forge hall; Emberstep → the great
 * causeway; Stoneward → the East Gate. Each ring sits in its own
 * chest in its own alcove — and each alcove sits behind a MINEABLE
 * ROCK WALL (Merlin, Nov 28 ~16:53): the chest is not visible and
 * not reachable until the wall is mined open with the pickaxe
 * (the reward for building your first mine in Mars 2). A wall is
 * a gate that opens, never a permanent barrier — once mined it
 * stays open for that user (campaign record, no new SQL).
 *
 * WALL MECHANICS (Merlin, Nov 28 ~16:58):
 *  - PROXIMITY OUTLINE: within MORIA_WALL_OUTLINE_M (6 m) the
 *    wall shows a visible glowing outline marking it mineable;
 *    outside the radius there is no outline.
 *  - STRIKES: each wall opens after a RANDOM 10–20 pickaxe
 *    strikes, rolled once per wall per user on the first swing
 *    and persisted in the campaign record (never re-rolled on
 *    reload). Cracks deepen and chunks fall as strikes land.
 * The other twelve chests stand in the open — walls are Moria
 * only.
 *
 * Rooms (all in the Rivendell pod, far coordinates):
 *  causeway 70×8, central hall 36×26, forge 24×18, vault 20×16,
 *  mine 24×18, eastgate 20×14 — plus five chest alcoves.
 * Entrance: the moria-door landmark at (220, 40) in the Rivendell
 * home region — the West-gate. */

export const MORIA_WALL_MIN_STRIKES = 10;
export const MORIA_WALL_MAX_STRIKES = 20;
/** The glowing mineable outline appears within this of a wall. */
export const MORIA_WALL_OUTLINE_M = 6;
/** One swing per MINE tap. (The count is the roll, 10–20.) */

export const MORIA_WALL_IDS = [
  'moria-wall-emberstep',
  'moria-wall-anvil',
  'moria-wall-hoard',
  'moria-wall-oresight',
  'moria-wall-stoneward',
];

/* The rooms: rects in the Rivendell pod's far space. */
export const MORIA_ROOMS = {
  causeway: { name: 'moria-causeway', x0: -1835, x1: -1765, z0: -1804, z1: -1796, h: 5 },
  central: { name: 'moria-central', x0: -1765, x1: -1729, z0: -1813, z1: -1787, h: 9 },
  forge: { name: 'moria-forge', x0: -1765, x1: -1741, z0: -1831, z1: -1813, h: 6 },
  vault: { name: 'moria-vault', x0: -1729, x1: -1709, z0: -1808, z1: -1792, h: 6 },
  mine: { name: 'moria-mine', x0: -1765, x1: -1741, z0: -1787, z1: -1769, h: 6 },
  eastgate: { name: 'moria-eastgate', x0: -1763, x1: -1743, z0: -1845, z1: -1831, h: 6 },
};

/* The five chest alcoves, each sealed by its mineable wall. */
export const MORIA_ALCOVES = {
  emberstep: { name: 'moria-alcove-emberstep', x0: -1772, x1: -1768, z0: -1807, z1: -1804, h: 4, mouth: 'south', wallId: 'moria-wall-emberstep', wall: { x: -1770, z: -1804, along: 'x' }, chest: { x: -1770, z: -1805.5 } },
  anvil: { name: 'moria-alcove-anvil', x0: -1741, x1: -1737, z0: -1826, z1: -1820, h: 4, mouth: 'west', wallId: 'moria-wall-anvil', wall: { x: -1741, z: -1823, along: 'z' }, chest: { x: -1739, z: -1823 } },
  hoard: { name: 'moria-alcove-hoard', x0: -1722, x1: -1716, z0: -1811, z1: -1808, h: 4, mouth: 'south', wallId: 'moria-wall-hoard', wall: { x: -1719, z: -1808, along: 'x' }, chest: { x: -1719, z: -1809.5 } },
  oresight: { name: 'moria-alcove-oresight', x0: -1756, x1: -1750, z0: -1769, z1: -1766, h: 4, mouth: 'north', wallId: 'moria-wall-oresight', wall: { x: -1753, z: -1769, along: 'x' }, chest: { x: -1753, z: -1767.5 } },
  stoneward: { name: 'moria-alcove-stoneward', x0: -1743, x1: -1740, z0: -1842, z1: -1836, h: 4, mouth: 'west', wallId: 'moria-wall-stoneward', wall: { x: -1743, z: -1839, along: 'z' }, chest: { x: -1741.5, z: -1839 } },
};

/** The five Dwarven ring chests, one per alcove, behind one wall each. */
export const MORIA_CHEST_SPOTS = [
  { ringId: 'dwarven-ring-6', pod: 'rivendell', x: -1770, z: -1805.5, place: 'Causeway end alcove, Moria', wallId: 'moria-wall-emberstep', builtIn: 'moria' },
  { ringId: 'dwarven-ring-5', pod: 'rivendell', x: -1739, z: -1823, place: 'Forge hall alcove, Moria', wallId: 'moria-wall-anvil', builtIn: 'moria' },
  { ringId: 'dwarven-ring-3', pod: 'rivendell', x: -1719, z: -1809.5, place: 'Treasure vault alcove, Moria', wallId: 'moria-wall-hoard', builtIn: 'moria' },
  { ringId: 'dwarven-ring-4', pod: 'rivendell', x: -1753, z: -1767.5, place: 'Deep mine alcove, Moria', wallId: 'moria-wall-oresight', builtIn: 'moria' },
  { ringId: 'dwarven-ring-7', pod: 'rivendell', x: -1741.5, z: -1839, place: 'East Gate alcove, Moria', wallId: 'moria-wall-stoneward', builtIn: 'moria' },
];

/* ---------------- the wall record (pure) ----------------
 * campaign.moriaWalls: { [wallId]: { strikes, needed } }.
 * needed is rolled once, on the first swing, and never re-rolled.
 * A wall is mined open when strikes >= needed. */

export function rollWallNeeded(rand) {
  const r = typeof rand === 'function' ? rand() : Math.random();
  const x = Number.isFinite(r) ? Math.max(0, Math.min(0.999999, r)) : 0;
  return MORIA_WALL_MIN_STRIKES + Math.floor(x * (MORIA_WALL_MAX_STRIKES - MORIA_WALL_MIN_STRIKES + 1));
}

export function sanitizeMoriaWallState(walls) {
  const out = {};
  if (!walls || typeof walls !== 'object') return out;
  for (const id of MORIA_WALL_IDS) {
    const w = walls[id];
    if (!w || typeof w !== 'object') continue;
    const strikes = Math.floor(Number(w.strikes));
    const needed = Math.floor(Number(w.needed));
    if (!Number.isFinite(strikes) || strikes < 0) continue;
    if (!Number.isFinite(needed) || needed < MORIA_WALL_MIN_STRIKES || needed > MORIA_WALL_MAX_STRIKES) continue;
    out[id] = { strikes: Math.min(strikes, needed), needed };
  }
  return out;
}

/**
 * Record one pickaxe strike on a wall. Pure: map in, new map out.
 * The first strike rolls the wall's needed count (10–20); later
 * strikes only count up, never re-roll, never over-count.
 */
export function recordMoriaWallStrike(walls, wallId, rand) {
  if (!MORIA_WALL_IDS.includes(wallId)) return walls && typeof walls === 'object' ? { ...walls } : {};
  const base = sanitizeMoriaWallState(walls);
  const prev = base[wallId];
  if (!prev) {
    const needed = rollWallNeeded(rand);
    return { ...base, [wallId]: { strikes: 1, needed } };
  }
  if (prev.strikes >= prev.needed) return base;
  return { ...base, [wallId]: { strikes: prev.strikes + 1, needed: prev.needed } };
}

/** Whether a wall stands mined open for this user. */
export function moriaWallMined(walls, wallId) {
  const w = walls && typeof walls === 'object' ? walls[wallId] : null;
  return !!w && typeof w.strikes === 'number' && typeof w.needed === 'number' && w.strikes >= w.needed;
}

/** How many of the five walls this user has mined open. */
export function moriaWallsMinedCount(walls) {
  return MORIA_WALL_IDS.filter((id) => moriaWallMined(walls, id)).length;
}

/* ---------------- 3D helpers (Gondor pattern: builders take R) ---------------- */

function mat(R, color, opts) {
  return new R.MeshStandardMaterial({ color, roughness: 1, metalness: 0, ...(opts || {}) });
}
function box(R, w, h, d, material, x, y, z) {
  const m = new R.Mesh(new R.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
function cyl(R, rt, rb, h, seg, material, x, y, z) {
  const m = new R.Mesh(new R.CylinderGeometry(rt, rb, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = false;
  return m;
}
/** A run of small circle colliders along a straight wall. */
function wallRun(colliders, ax, az, bx, bz, step, r) {
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / (step || 2.4)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    colliders.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, r: r || 1.5 });
  }
}
/** The flame (Gondor pattern): an emissive cone that pulses. */
function flame(R, x, y, z, s) {
  const s2 = s || 1;
  const f = new R.Mesh(
    new R.ConeGeometry(0.16 * s2, 0.55 * s2, 6),
    new R.MeshBasicMaterial({ color: 0xff8c2a, transparent: true }),
  );
  f.position.set(x, y, z);
  f.userData.pulse = true;
  return f;
}
/** Deterministic jitter from a string (crack placement, no Math.random in the build). */
function hash01(str, salt) {
  let h = 2166136261;
  const s = `${str}:${salt}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
}

/* ---------------- torches + arkenstones (the lighting) ----------------
 * Torches are the everyday light: a wall bracket with a living
 * flame. Most burn emissive-only; a few carry a real warm point
 * light (lit: true) so the halls read warm without flooding the
 * renderer — 6 lit torches across all of Moria. Arkenstones are
 * the great lights: a faceted white jewel, hanging on a chain,
 * with a cold white point light. They read as jewels, not lamps. */

/** A fire torch. Returns { group, updaters } — updaters flicker a lit torch's light. */
export function buildMoriaTorch(R, opts) {
  const o = opts || {};
  const g = new R.Group();
  const iron = mat(R, 0x2a2a2e, { roughness: 0.6, metalness: 0.6 });
  const updaters = [];
  // bracket: a short arm out of the wall + a cup
  g.add(cyl(R, 0.05, 0.05, 0.5, 6, iron, 0, 0, 0));
  g.add(cyl(R, 0.16, 0.09, 0.18, 8, iron, 0, 0.3, 0));
  g.add(flame(R, 0, 0.62, 0, o.s || 1));
  let light = null;
  if (o.lit) {
    light = new R.PointLight(0xff7733, 6, 14, 1.8);
    light.position.set(0, 0.7, 0);
    g.add(light);
    const ph = (o.x || 0) * 1.3 + (o.z || 0);
    updaters.push(function (t) {
      if (light) light.intensity = 6 * (0.85 + 0.15 * Math.sin(t * 7 + ph) * Math.sin(t * 3.1 + ph * 2));
    });
  }
  g.position.set(o.x || 0, o.y || 0, o.z || 0);
  return { group: g, updaters };
}

/** An arkenstone: a great white jewel on a chain, cold white radiance. */
export function buildArkenstone(R, opts) {
  const o = opts || {};
  const s = o.s || 1;
  const g = new R.Group();
  const updaters = [];
  const iron = mat(R, 0x2a2a2e, { roughness: 0.6, metalness: 0.6 });
  // chain down from the ceiling
  const topY = o.topY != null ? o.topY : 8;
  const jewelY = o.y || 6;
  g.add(cyl(R, 0.04, 0.04, Math.max(0.5, topY - jewelY - 0.4), 6, iron, 0, (topY + jewelY) / 2, 0));
  // setting: a thin gold ring holding the jewel
  const setting = new R.Mesh(
    new R.TorusGeometry(0.42 * s, 0.05 * s, 8, 20),
    new R.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.8, roughness: 0.35 }),
  );
  setting.rotation.x = Math.PI / 2;
  setting.position.set(0, jewelY, 0);
  g.add(setting);
  // the jewel itself: faceted, white, shining with its own light
  const jewel = new R.Mesh(
    new R.OctahedronGeometry(0.5 * s),
    new R.MeshStandardMaterial({ color: 0xf5f8ff, emissive: 0xffffff, emissiveIntensity: 2.4, roughness: 0.1, metalness: 0.1 }),
  );
  jewel.position.set(0, jewelY, 0);
  g.add(jewel);
  const light = new R.PointLight(0xdfeaff, 8, 26, 1.6);
  light.position.set(0, jewelY, 0);
  g.add(light);
  updaters.push(function (t) {
    jewel.rotation.y = t * 0.25;
    light.intensity = 8 * (0.94 + 0.06 * Math.sin(t * 1.3));
  });
  g.position.set(o.x || 0, 0, o.z || 0);
  return { group: g, updaters };
}

/* ---------------- the mineable wall ----------------
 * A rock face sealing an alcove mouth. The chest behind it is not
 * visible and not reachable until the wall is mined open.
 * API: applyState({ strikes, needed } | null) renders a persisted
 * state (cracks by progress; hidden when mined); swing() plays the
 * dust + chunk feedback for one pickaxe strike; update(dt) settles
 * falling chunks; setOutlineVisible(v) toggles the glowing
 * mineable outline (the zone drives it by proximity). */

export function buildMineableWall(R, opts) {
  const o = opts || {};
  const id = o.id || 'moria-wall';
  const along = o.along || 'x';
  const w = o.width || 2.6;
  const h = o.height || 3;
  const g = new R.Group();
  const colliders = [{ x: o.x || 0, z: o.z || 0, r: w / 2 + 0.3 }];
  const rock = mat(R, 0x4a4238, { roughness: 1 });
  const dark = mat(R, 0x2e2820, { roughness: 1 });
  // the rock face: a thick slab filling the mouth (local frame
  // always runs along X; the group rotation orients a north-south
  // mouth — see the rotation at the bottom).
  const face = box(R, w, h, 0.7, rock, 0, h / 2, 0);
  g.add(face);
  // cracks: five dark seams that appear as strikes land
  const cracks = [];
  for (let i = 0; i < 5; i++) {
    const cx = (hash01(id, `cx${i}`) - 0.5) * (w - 0.6);
    const cy = 0.5 + hash01(id, `cy${i}`) * (h - 1);
    const c = box(R, 0.06, 0.5 + hash01(id, `cl${i}`) * 0.9, 0.05, dark, cx, cy, 0.38);
    c.rotation.z = (hash01(id, `cr${i}`) - 0.5) * 0.9;
    c.visible = false;
    g.add(c);
    cracks.push(c);
  }
  // the proximity outline: a glowing frame on the face, shown only
  // while the walker is near (the zone toggles it).
  const outlineMat = new R.MeshBasicMaterial({ color: 0xffd977 });
  const outline = new R.Group();
  const ow = w + 0.15;
  const oh = h + 0.15;
  outline.add(box(R, ow, 0.09, 0.06, outlineMat, 0, oh / 2, 0.4));
  outline.add(box(R, ow, 0.09, 0.06, outlineMat, 0, -oh / 2 + h, 0.4));
  outline.add(box(R, 0.09, oh, 0.06, outlineMat, -ow / 2, h / 2, 0.4));
  outline.add(box(R, 0.09, oh, 0.06, outlineMat, ow / 2, h / 2, 0.4));
  if (along === 'z') outline.rotation.y = Math.PI / 2;
  outline.visible = false;
  g.add(outline);
  // falling chunks (spawned per swing, settled in update)
  const chunks = [];
  function spawnChunk(big) {
    const s = big ? 0.35 + hash01(id, `cs${chunks.length}${Date.now() % 997}`) * 0.25 : 0.12 + hash01(id, `cs${chunks.length}`) * 0.12;
    const c = box(R, s, s * 0.7, s, rock, (hash01(id, `cpx${chunks.length}`) - 0.5) * (w - 0.4), h * (0.3 + hash01(id, `cpy${chunks.length}`) * 0.6), 0.6);
    c.userData.vy = 0;
    c.userData.life = 1.6;
    g.add(c);
    chunks.push(c);
  }
  let state = null;
  function applyState(next) {
    state = next && typeof next === 'object' ? next : null;
    const mined = !!state && state.strikes >= state.needed;
    g.visible = !mined;
    outline.visible = false;
    if (!state || !state.needed) {
      for (const c of cracks) c.visible = false;
    } else {
      const shown = Math.min(5, Math.floor(5 * (state.strikes / state.needed)));
      cracks.forEach((c, i) => { c.visible = i < shown; });
      // the rock darkens with wear
      rock.color.setHex(0x4a4238 - Math.floor(0x0a0806 * (state.strikes / state.needed)));
    }
    return mined;
  }
  function swing() {
    if (g.visible === false) return;
    for (let i = 0; i < 2; i++) spawnChunk(false);
  }
  function burst() {
    for (let i = 0; i < 6; i++) spawnChunk(true);
  }
  function update(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i];
      c.userData.vy -= 9.8 * dt;
      c.position.y += c.userData.vy * dt;
      c.userData.life -= dt;
      if (c.position.y < 0.1) { c.position.y = 0.1; c.userData.vy = 0; }
      if (c.userData.life <= 0) {
        g.remove(c);
        chunks.splice(i, 1);
      }
    }
  }
  g.position.set(o.x || 0, 0, o.z || 0);
  if (along === 'z') {
    // the face/cracks/outline are built along x; rotate the group
    // for a north-south mouth. Positions above are group-local.
    g.rotation.y = Math.PI / 2;
  }
  return {
    group: g, colliders,
    get broken() { return !!state && state.strikes >= state.needed; },
    get progress() { return state && state.needed ? Math.min(1, state.strikes / state.needed) : 0; },
    get state() { return state; },
    applyState, swing, burst, update,
    setOutlineVisible(v) { outline.visible = !!v && g.visible; },
  };
}

/* ---------------- rooms ----------------
 * A room is a stone shell: ceiling + four walls (3 m skirt below
 * the floor, Gondor pattern), with full-height gaps where doors
 * mouths are. The floor itself is built by the zone's
 * placeInterior. Gaps: { wall: 'north'|'south'|'east'|'west',
 * at (centre along the wall), half (half-width) }. */

function roomShell(R, rect, gaps, floorSlabs) {
  const g = new R.Group();
  const colliders = [];
  const updaters = [];
  const stone = mat(R, 0x5a544a, { roughness: 1 });
  const darkStone = mat(R, 0x453f36, { roughness: 1 });
  const { x0, x1, z0, z1, h } = rect;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const w = x1 - x0, d = z1 - z0;
  // floor slab(s): top at local y 0. The causeway splits its floor
  // around the chasm (the bridge deck fills the gap, flush).
  const slabs = floorSlabs && floorSlabs.length ? floorSlabs : [{ x0, x1, z0, z1 }];
  for (const s of slabs) {
    const sw = s.x1 - s.x0, sd = s.z1 - s.z0;
    g.add(box(R, sw, 0.4, sd, darkStone, (s.x0 + s.x1) / 2, -0.2, (s.z0 + s.z1) / 2));
  }
  // ceiling
  g.add(box(R, w, 0.4, d, darkStone, cx, h + 0.2, cz));
  // walls: each side built as segments around its gaps
  function sideWall(kind, fixed, len, gapsFor) {
    const segs = [];
    let cur = -len / 2;
    const sorted = (gapsFor || []).slice().sort((p, q) => p.at - q.at);
    for (const gp of sorted) {
      const gs = gp.at - gp.half, ge = gp.at + gp.half;
      if (gs > cur) segs.push([cur, Math.min(gs, len / 2)]);
      cur = Math.max(cur, ge);
    }
    if (cur < len / 2) segs.push([cur, len / 2]);
    for (const [a, b] of segs.filter(([s, e]) => e - s > 0.05)) {
      const mid = (a + b) / 2, segLen = b - a;
      if (kind === 'north' || kind === 'south') {
        g.add(box(R, segLen, h + 3, 0.6, stone, cx + mid, (h - 3) / 2, fixed));
        wallRun(colliders, cx + a, fixed, cx + b, fixed, 2.4, 1.2);
      } else {
        g.add(box(R, 0.6, h + 3, segLen, stone, fixed, (h - 3) / 2, cz + mid));
        wallRun(colliders, fixed, cz + a, fixed, cz + b, 2.4, 1.2);
      }
    }
  }
  const northGaps = (gaps || []).filter((gp) => gp.wall === 'north').map((gp) => ({ at: gp.at - cx, half: gp.half }));
  const southGaps = (gaps || []).filter((gp) => gp.wall === 'south').map((gp) => ({ at: gp.at - cx, half: gp.half }));
  const westGaps = (gaps || []).filter((gp) => gp.wall === 'west').map((gp) => ({ at: gp.at - cz, half: gp.half }));
  const eastGaps = (gaps || []).filter((gp) => gp.wall === 'east').map((gp) => ({ at: gp.at - cz, half: gp.half }));
  sideWall('north', z0, w, northGaps);
  sideWall('south', z1, w, southGaps);
  sideWall('west', x0, d, westGaps);
  sideWall('east', x1, d, eastGaps);
  return { group: g, colliders, updaters };
}

/** Torches along a wall: positions are world coords; lit flags the ones carrying real light. */
function addTorches(R, shell, list) {
  for (const t of list) {
    const built = buildMoriaTorch(R, t);
    shell.group.add(built.group);
    for (const u of built.updaters) shell.updaters.push(u);
  }
}

/** The great causeway: a long run east, torches alternating sides, the bridge over the chasm at mid. */
export function buildMoriaCauseway(R) {
  const rect = MORIA_ROOMS.causeway;
  const shell = roomShell(R, rect, [
    { wall: 'west', at: -1800, half: 1.5 },
    { wall: 'east', at: -1800, half: 1.5 },
    { wall: 'north', at: -1770, half: 1.5 },
  ], [
    // the floor splits around the chasm (x -1803..-1797); the
    // bridge deck fills the gap flush, and the chasm reads below.
    { x0: -1835, x1: -1803, z0: -1804, z1: -1796 },
    { x0: -1797, x1: -1765, z0: -1804, z1: -1796 },
  ]);
  const { x0, x1, z0, z1 } = rect;
  const cz = (z0 + z1) / 2;
  addTorches(R, shell, [
    { x: -1828, y: 2.4, z: z0 + 0.4, lit: true },
    { x: -1818, y: 2.4, z: z1 - 0.4 },
    { x: -1808, y: 2.4, z: z0 + 0.4 },
    { x: -1798, y: 2.4, z: z1 - 0.4 },
    { x: -1788, y: 2.4, z: z0 + 0.4 },
    { x: -1778, y: 2.4, z: z1 - 0.4 },
    { x: -1769, y: 2.4, z: z0 + 0.4, lit: true },
  ]);
  // the bridge's own arkenstone hangs over the chasm
  const ark = buildArkenstone(R, { x: -1800, y: 3.6, z: cz, topY: 5, s: 0.8 });
  shell.group.add(ark.group);
  for (const u of ark.updaters) shell.updaters.push(u);
  void x0; void x1;
  return shell;
}

/** The bridge over the chasm: the landmark deck, sunk so its top is flush with the floor, with side rails. */
export function buildMoriaBridge(R, T, buildLandmark) {
  const built = buildLandmark('moria-bridge', R, T);
  const inner = new R.Group();
  inner.add(built.group);
  inner.position.y = -0.8;
  // side rails over the gap only, so the walker stays on the deck
  const rail = mat(R, 0x6a675e, { roughness: 1 });
  inner.add(box(R, 6.4, 0.5, 0.18, rail, 0, 1.05, 1.15));
  inner.add(box(R, 6.4, 0.5, 0.18, rail, 0, 1.05, -1.15));
  const g = new R.Group();
  g.add(inner);
  const colliders = [];
  wallRun(colliders, -1803, -1798.85, -1797, -1798.85, 2, 0.8);
  wallRun(colliders, -1803, -1801.15, -1797, -1801.15, 2, 0.8);
  return { group: g, colliders, updaters: [] };
}

/** The central hall (Dwarrowdelf): columns, braziers, banners, the great arkenstone. */
export function buildMoriaCentral(R) {
  const rect = MORIA_ROOMS.central;
  const shell = roomShell(R, rect, [
    { wall: 'west', at: -1800, half: 1.5 },
    { wall: 'east', at: -1800, half: 1.5 },
    { wall: 'north', at: -1753, half: 1.5 },
    { wall: 'south', at: -1753, half: 1.5 },
  ]);
  const stone = mat(R, 0x5a544a, { roughness: 1 });
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  // eight columns
  for (const [px, pz] of [[-1759, -1807], [-1759, -1793], [-1747, -1807], [-1747, -1793], [-1735, -1807], [-1735, -1793], [-1753, -1807], [-1753, -1793]]) {
    shell.group.add(cyl(R, 0.7, 0.9, 9, 8, stone, px, 4.5, pz));
    shell.colliders.push({ x: px, z: pz, r: 1.1 });
  }
  // braziers: stone bowls with a living flame
  for (const [bx, bz] of [[-1759, -1800], [-1735, -1800], [-1747, -1808], [-1747, -1792]]) {
    shell.group.add(cyl(R, 0.55, 0.35, 0.9, 8, stone, bx, 0.45, bz));
    shell.group.add(flame(R, bx, 1.25, bz, 1.4));
    shell.colliders.push({ x: bx, z: bz, r: 0.8 });
  }
  // banners: dark red cloth on the walls
  const banner = mat(R, 0x6e1423, { roughness: 1 });
  for (const [bx, bz, ry] of [[-1764.6, -1806, Math.PI / 2], [-1764.6, -1794, Math.PI / 2], [-1729.4, -1806, -Math.PI / 2], [-1729.4, -1794, -Math.PI / 2]]) {
    const b = box(R, 1.6, 4, 0.08, banner, bx, 5, bz);
    b.rotation.y = ry;
    shell.group.add(b);
  }
  // the great arkenstone hangs over the hall's heart
  const ark = buildArkenstone(R, { x: -1747, y: 6.5, z: -1800, topY: 9, s: 1.4 });
  shell.group.add(ark.group);
  for (const u of ark.updaters) shell.updaters.push(u);
  // one lit torch by the west mouth, one by the east
  addTorches(R, shell, [
    { x: -1764, y: 2.6, z: -1804, lit: true },
    { x: -1730, y: 2.6, z: -1796 },
    { x: -1753, y: 2.6, z: -1812 },
    { x: -1753, y: 2.6, z: -1788 },
  ]);
  void gold;
  return shell;
}

/** The forge hall: the forge mouth, anvils, chimney, coal. */
export function buildMoriaForge(R) {
  const rect = MORIA_ROOMS.forge;
  const shell = roomShell(R, rect, [
    { wall: 'south', at: -1753, half: 1.5 },
    { wall: 'north', at: -1753, half: 1.5 },
    { wall: 'east', at: -1823, half: 1.5 },
  ]);
  const stone = mat(R, 0x5a544a, { roughness: 1 });
  const iron = mat(R, 0x2a2a2e, { roughness: 0.6, metalness: 0.6 });
  // the forge mouth on the north wall: glowing fire + chimney
  shell.group.add(box(R, 4, 2.2, 1, stone, -1753, 1.1, -1830.4));
  const mouth = new R.Mesh(
    new R.BoxGeometry(2.6, 1.4, 0.2),
    new R.MeshBasicMaterial({ color: 0xff7a1a }),
  );
  mouth.position.set(-1753, 1, -1829.8);
  mouth.userData.pulse = true;
  shell.group.add(mouth);
  shell.group.add(flame(R, -1753, 1.6, -1829.6, 2));
  shell.group.add(cyl(R, 0.7, 0.9, 6, 8, stone, -1753, 3, -1830.4));
  // anvils
  for (const [ax, az] of [[-1757, -1820], [-1749, -1820]]) {
    shell.group.add(box(R, 1.1, 0.5, 0.5, iron, ax, 0.55, az));
    shell.group.add(box(R, 0.5, 0.5, 0.5, iron, ax, 0.25, az));
    shell.colliders.push({ x: ax, z: az, r: 0.8 });
  }
  // coal piles
  const coal = mat(R, 0x141210, { roughness: 1 });
  for (const [px, pz] of [[-1762, -1828], [-1744, -1828], [-1762, -1816]]) {
    const pile = new R.Mesh(new R.ConeGeometry(0.9, 0.8, 8), coal);
    pile.position.set(px, 0.4, pz);
    shell.group.add(pile);
    shell.colliders.push({ x: px, z: pz, r: 1 });
  }
  addTorches(R, shell, [
    { x: -1764, y: 2.4, z: -1814, lit: true },
    { x: -1742, y: 2.4, z: -1830 },
    { x: -1764, y: 2.4, z: -1830 },
    { x: -1742, y: 2.4, z: -1814 },
  ]);
  return shell;
}

/** The treasure vault: gold piles, gem boxes, the hoard's arkenstone. */
export function buildMoriaVault(R) {
  const rect = MORIA_ROOMS.vault;
  const shell = roomShell(R, rect, [
    { wall: 'west', at: -1800, half: 1.5 },
    { wall: 'north', at: -1719, half: 1.5 },
  ]);
  const gold = mat(R, 0xc9a227, { metalness: 0.8, roughness: 0.35 });
  const stone = mat(R, 0x5a544a, { roughness: 1 });
  for (const [px, pz, pr] of [[-1725, -1804, 1.4], [-1713, -1796, 1.1], [-1724, -1795, 0.9], [-1714, -1805, 1.2]]) {
    const pile = new R.Mesh(new R.ConeGeometry(pr, pr * 0.7, 8), gold);
    pile.position.set(px, pr * 0.35, pz);
    shell.group.add(pile);
    shell.colliders.push({ x: px, z: pz, r: pr + 0.2 });
  }
  // gem boxes: small coloured chests along the south wall
  const gemColors = [0x2dd4ff, 0xff3b30, 0x7ef0c8, 0xc084fc];
  gemColors.forEach((c, i) => {
    const bx = -1726 + i * 4.5;
    shell.group.add(box(R, 1.4, 0.8, 1, new R.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.4 }), bx, 0.4, -1793));
    shell.colliders.push({ x: bx, z: -1793, r: 0.9 });
  });
  // counting table
  shell.group.add(box(R, 2.4, 0.15, 1.2, stone, -1719, 0.9, -1800));
  shell.group.add(box(R, 0.15, 0.9, 0.15, stone, -1720, 0.45, -1800));
  shell.group.add(box(R, 0.15, 0.9, 0.15, stone, -1718, 0.45, -1800));
  // the hoard's arkenstone hangs over the gold
  const ark = buildArkenstone(R, { x: -1719, y: 4.5, z: -1800, topY: 6, s: 1.2 });
  shell.group.add(ark.group);
  for (const u of ark.updaters) shell.updaters.push(u);
  addTorches(R, shell, [
    { x: -1728, y: 2.4, z: -1807 },
    { x: -1710, y: 2.4, z: -1793 },
    { x: -1728, y: 2.4, z: -1793 },
    { x: -1710, y: 2.4, z: -1807 },
  ]);
  return shell;
}

/** The deep mine: ore veins, timbers, a cart, crystals. */
export function buildMoriaMine(R) {
  const rect = MORIA_ROOMS.mine;
  const shell = roomShell(R, rect, [
    { wall: 'north', at: -1753, half: 1.5 },
    { wall: 'south', at: -1753, half: 1.5 },
  ]);
  const timber = mat(R, 0x4a3018, { roughness: 1 });
  // support timbers: posts + crossbeams
  for (const px of [-1761, -1753, -1745]) {
    shell.group.add(box(R, 0.35, 6, 0.35, timber, px, 3, -1784));
    shell.group.add(box(R, 0.35, 6, 0.35, timber, px, 3, -1772));
    shell.group.add(box(R, 0.35, 0.35, 12.7, timber, px, 5.6, -1778));
    shell.colliders.push({ x: px, z: -1784, r: 0.5 });
    shell.colliders.push({ x: px, z: -1772, r: 0.5 });
  }
  // ore veins: bright flecks on the walls
  const veinColors = [0xff8c2a, 0x9fd4e8, 0xc9a227];
  for (let i = 0; i < 9; i++) {
    const side = i % 2 === 0 ? 'west' : 'east';
    const vx = side === 'west' ? -1764.6 : -1741.4;
    const vz = -1785 + i * 1.6;
    const vy = 1 + hash01('mine-vein', i) * 3;
    const vein = box(R, 0.1, 0.5 + hash01('mine-vein', `h${i}`) * 0.8, 0.4, new R.MeshStandardMaterial({ color: veinColors[i % 3], emissive: veinColors[i % 3], emissiveIntensity: 0.9, roughness: 0.4 }), vx, vy, vz);
    shell.group.add(vein);
  }
  // mine cart
  const iron = mat(R, 0x2a2a2e, { roughness: 0.6, metalness: 0.6 });
  shell.group.add(box(R, 1.6, 0.7, 1, iron, -1757, 0.55, -1776));
  shell.colliders.push({ x: -1757, z: -1776, r: 1 });
  // crystals: small glowing octahedrons on the floor
  for (const [cx, cz, cc] of [[-1749, -1782, 0x2dd4ff], [-1759, -1774, 0x7ef0c8], [-1746, -1774, 0xc084fc]]) {
    const cr = new R.Mesh(
      new R.OctahedronGeometry(0.35),
      new R.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 1.2, roughness: 0.2 }),
    );
    cr.position.set(cx, 0.4, cz);
    shell.group.add(cr);
    shell.colliders.push({ x: cx, z: cz, r: 0.5 });
  }
  addTorches(R, shell, [
    { x: -1764, y: 2.4, z: -1786, lit: true },
    { x: -1742, y: 2.4, z: -1770 },
    { x: -1764, y: 2.4, z: -1770 },
    { x: -1742, y: 2.4, z: -1786 },
  ]);
  return shell;
}

/** The East Gate hall: the great gate on the north wall, guard statues, torches. */
export function buildMoriaEastGate(R, T, buildLandmark) {
  const rect = MORIA_ROOMS.eastgate;
  const shell = roomShell(R, rect, [
    { wall: 'south', at: -1753, half: 1.5 },
    { wall: 'east', at: -1839, half: 1.5 },
    { wall: 'north', at: -1753, half: 1.5 },
  ]);
  const stone = mat(R, 0x5a544a, { roughness: 1 });
  // the great gate: the moria-door builder on the north wall, visual
  // only (no colliders — the wall gap shapes the passage, and the
  // exit trigger sits in the mouth).
  const gate = buildLandmark('moria-door', R, T);
  gate.group.position.set(-1753, 0, -1845);
  gate.group.rotation.y = Math.PI;
  shell.group.add(gate.group);
  // guard statues flanking the gate
  for (const [sx, sz] of [[-1758, -1843], [-1748, -1843]]) {
    shell.group.add(box(R, 1, 2.6, 1, stone, sx, 1.3, sz));
    shell.group.add(box(R, 1.4, 0.5, 1.4, stone, sx, 0.25, sz));
    shell.colliders.push({ x: sx, z: sz, r: 0.9 });
  }
  addTorches(R, shell, [
    { x: -1762, y: 2.4, z: -1832, lit: true },
    { x: -1744, y: 2.4, z: -1832 },
    { x: -1762, y: 2.4, z: -1844 },
    { x: -1744, y: 2.4, z: -1844 },
  ]);
  return shell;
}

/** A chest alcove: three walls + ceiling; the mouth stays open — the mineable wall seals it. */
export function buildMoriaAlcove(R, alcove) {
  const { x0, x1, z0, z1, h, mouth } = alcove;
  const gaps = [];
  if (mouth === 'south') gaps.push({ wall: 'south', at: (x0 + x1) / 2, half: (x1 - x0) / 2 });
  if (mouth === 'north') gaps.push({ wall: 'north', at: (x0 + x1) / 2, half: (x1 - x0) / 2 });
  if (mouth === 'west') gaps.push({ wall: 'west', at: (z0 + z1) / 2, half: (z1 - z0) / 2 });
  if (mouth === 'east') gaps.push({ wall: 'east', at: (z0 + z1) / 2, half: (z1 - z0) / 2 });
  const shell = roomShell(R, { x0, x1, z0, z1, h }, gaps);
  // one torch inside each alcove, so the chest is never in the dark
  addTorches(R, shell, [{ x: (x0 + x1) / 2, y: 2.2, z: mouth === 'south' ? z0 + 0.4 : mouth === 'north' ? z1 - 0.4 : (z0 + z1) / 2 }]);
  return shell;
}
