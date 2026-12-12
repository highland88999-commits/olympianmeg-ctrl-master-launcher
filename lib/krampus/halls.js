// lib/krampus/halls.js — the snow-globe canyon arms of the Krampus world.
//
// Merlin's sketch (Dec 1 ~23:24, two photos): a W on top, three circles
// in a triangle below, "Endless" written twice with arrows pointing up
// along the outer lines of the W. The build follows it literally:
// the W is the three canyon arms fanning north from the central plaza
// (friends NE, third hall N, haters NW — SWAPPED Dec 2 ~00:50, Merlin:
// friends on the RIGHT as you walk in, foes on the LEFT); the three
// circles are the three floor pads in a triangle at the plaza;
// "Endless" is the friends and foes arms — they have no end wall and
// grow longer as globes arrive. The third arm is a held shell (its
// purpose is unnamed).
//
// The haters hall is the HALL OF FOES (Merlin, Dec 2 ~00:50 — the
// name is adopted everywhere a user can read it: archway titles,
// signs, labels). The DATA key stays 'haters' — the live SQL table
// (public.krampus_self_globes, RUN Dec 2 ~00:45) stores hall
// 'haters', the API routes validate it, and public/krampus/haters.json
// keeps the name. Renaming the stored value would need a migration
// and Merlin's word; the display name is Foes everywhere.
//
// INFINITE HALLS (Merlin, Dec 2 ~01:26): in each addable arm the
// populated globes come first (nearest the plaza), then the empty
// ones after them. Tapping an empty globe claims THAT globe for the
// user's photo — the claim row records its slot (hall + key) with
// the claiming user_id, and the unique index on (hall, slot) stops
// anyone else taking it. A claimed slot leaves the empty set and a
// fresh empty appears at the far end, so the hall always offers
// EMPTY_GLOBES_PER_ARM claimable spots and grows by one globe per
// claim, no cap, no end wall. Which hall(s) hold the claimable
// empties — FLAGGED READING (Dec 2 ~01:26, Merlin to correct):
// empties sit at the end of BOTH addable arms. A claimed globe in
// the friends hall is the user adding themself to the friends hall
// — the same thing the ADD orb's Friends choice already does, just
// by tapping a specific empty slot instead of the orb. If Merlin
// meant empties to stay foes-only, the friends arm's empties come
// out (one line in armEntriesFor).
//
// The globes sit on STONE SHELVES set into the canyon wall faces
// (Merlin, Dec 1 ~23:26): dark blue rock walls, stone shelf ledges,
// warm globe light against the dark blue rock.
//
// Pure: no DOM, no React, no three.js — node tests drive this module.
// The friends arm renders from the live name table
// (public/krampus/friends.json, synced from
// ~/workspace/krampus/name-tables/friends.json by sync_krampus_data.py)
// — never a hardcoded list — so the arm grows as photos arrive.
// The foes arm fills only from user uploads (Merlin, Dec 1 ~23:19).

// --- the globe (Merlin's spec: one picture per globe, name on the base,
// smaller globes spread through the hall) ------------------------------

/** Radius of the glass sphere (metres). */
export const GLOBE_R = 0.55;
/** Height of the globe's own base cylinder (metres). */
export const BASE_H = 0.22;
/** Along-shelf spacing between globes on one shelf run (metres).
 * 1.8 m leaves breathing space between globes (YouTube research,
 * Dec 1: globes touching reads as noise) — even the hero globes at
 * 1.35x (1.49 m across) keep a gap. */
export const SHELF_SPACING = 1.8;
/** The two shelf heights (metres above the canyon floor). */
export const SHELF_HEIGHTS = [1.0, 2.4];
/** How far the shelf ledge's centre sits from the arm centreline (m). */
export const SHELF_OFFSET = 4.6;
/** How far a shelf ledge sticks out from the canyon wall (metres). */
export const SHELF_DEPTH = 0.8;
/** Thickness of a stone shelf ledge (metres). */
export const SHELF_THICK = 0.25;
/** Half-width of a canyon arm, wall face to wall face (metres). */
export const CANYON_HALF_WIDTH = 5;
/** Height of the canyon walls (metres). */
export const CANYON_WALL_H = 8;
/** Clear floor between the plaza edge and the first globe (metres). */
export const HALL_MARGIN = 4;
/** Extra wall beyond the last globe on an endless arm (metres). */
export const ENDLESS_TAIL = 20;
/** Snowflakes floating inside each globe. */
export const GLOBE_FLAKES = 6;

/** Empty globes waiting at the end of each addable arm (Merlin,
 * Dec 1 ~23:19 for foes; Dec 2 ~01:26 — both arms). The hall always
 * offers this many claimable spots: a claimed slot is replaced by a
 * fresh empty at the far end. */
export const EMPTY_GLOBES_PER_ARM = 24;
/** Empty globes waiting in the foes arm (the original name — kept). */
export const FOES_EMPTY_GLOBES = EMPTY_GLOBES_PER_ARM;
/** Empty globes waiting in the friends arm (Dec 2 ~01:26). */
export const FRIENDS_EMPTY_GLOBES = EMPTY_GLOBES_PER_ARM;

// --- the arms -----------------------------------------------------------

/**
 * Arm specs in world coords. Each arm starts at the plaza edge
 * (r 12 from the centre) and extends outward; `across` is the
 * perpendicular, so shelves run along both walls. Friends NE, third
 * hall N, foes NW — the W of Merlin's sketch, opening north.
 * SWAPPED Dec 2 ~00:50 (Merlin): friends on the RIGHT (east) as
 * you walk in from the spawn, foes on the LEFT (west). Spawn still
 * faces north, so right = east. The globes nearest the plaza are
 * still the earliest in the table — the fill order is per arm, so
 * the swap moves the sides, not the order.
 */
export const HALLS = {
  friends: {
    key: 'friends',
    name: 'Friends',
    originX: 7.2,
    originZ: -9.6,
    dirX: 0.6,
    dirZ: -0.8,
    acrossX: 0.8,
    acrossZ: 0.6,
    endless: true,
  },
  haters: {
    key: 'haters',
    name: 'Foes',
    originX: -7.2,
    originZ: -9.6,
    dirX: -0.6,
    dirZ: -0.8,
    acrossX: -0.8,
    acrossZ: 0.6,
    endless: true,
  },
  third: {
    key: 'third',
    name: 'Third Hall',
    originX: 0,
    originZ: -12,
    dirX: 0,
    dirZ: -1,
    acrossX: 1,
    acrossZ: 0,
    endless: false,
  },
};

/**
 * The ice-archway title over each canyon entrance (Merlin,
 * Dec 2 ~00:50 — ornate ice archways with the title in glowing
 * ice-blue lettering). The held third arm has no title — its
 * purpose is unnamed. Keyed by the arm's data key ('haters'
 * is the stored value; the title reads FOES).
 */
export const ARCHWAY_TITLES = {
  friends: 'HALL OF FRIENDS',
  haters: 'HALL OF FOES',
};

/** The archway title for an arm key, or null when it has none. */
export function archwayTitle(hallKey) {
  if (typeof hallKey !== 'string') return null;
  return ARCHWAY_TITLES[hallKey] || null;
}

/**
 * Fit a hall title into its archway band (Merlin, Dec 2 ~16:51: both
 * hall titles were cut off — "reduce the size of both hall titles so
 * they fit cleanly"). The band canvas is 1024 px wide and the title
 * was drawn at a fixed 92 px Georgia bold with 6 px letter-spacing;
 * "HALL OF FRIENDS" measures ~980 px at that size, so it ran to the
 * canvas edge and its glow bled off. The caller measures the title
 * with its canvas context at basePx and passes that width in; this
 * returns the font size that keeps the text within maxWidth (80% of
 * the canvas — the glow + stroke need the margin), or basePx when it
 * already fits. Pure: no DOM, node tests drive it.
 */
export function fitTitleFontPx(measuredWidth, basePx, maxWidth) {
  if (!Number.isFinite(measuredWidth) || measuredWidth <= 0) return basePx;
  if (!Number.isFinite(basePx) || basePx <= 0) return basePx;
  if (!Number.isFinite(maxWidth) || maxWidth <= 0) return basePx;
  if (measuredWidth <= maxWidth) return basePx;
  return Math.max(1, Math.floor((basePx * maxWidth) / measuredWidth));
}

/** The two arms users can add a globe to (the third is held). */
export const ADDABLE_HALLS = ['friends', 'haters'];

/** True for an arm key a user may add a globe to. */
export function isAddableHall(hall) {
  return typeof hall === 'string' && ADDABLE_HALLS.includes(hall);
}

/**
 * The four shelf runs, in fill order: left-low, right-low, left-high,
 * right-high. The near end of every run fills first, so the globes
 * nearest the plaza are always the earliest in the table.
 */
export const SHELF_RUNS = [
  { side: -1, level: 0 },
  { side: 1, level: 0 },
  { side: -1, level: 1 },
  { side: 1, level: 1 },
];

// --- the claimable empty globes ----------------------------------------
// Merlin, Dec 2 ~01:26: infinite halls — populated globes first
// (nearest the plaza), then the empty ones after them. Tapping an
// empty globe claims THAT globe: the claim row records its slot
// (hall + key) with the claiming user_id, and the unique index on
// (hall, slot) stops anyone else taking it. A claimed slot leaves
// the empty set and a fresh empty appears at the far end, so the
// hall always offers EMPTY_GLOBES_PER_ARM claimable spots.
//
// The slot key is the empty globe's stable identity
// ('empty-haters:5', 'empty-friends:12'). It does NOT move when the
// globe is claimed: the claimed globe joins the populated block (so
// its shelf position moves nearer the plaza), but its slot key stays
// the same — that is what the claim row and the share link point at.

/** The stable key of an empty globe: `empty-<hall>:<index>`. */
export function emptySlotKey(hallKey, index) {
  if (!isAddableHall(hallKey)) return null;
  if (!Number.isInteger(index) || index < 0) return null;
  return `empty-${hallKey}:${index}`;
}

const SLOT_KEY_RE = /^empty-(friends|haters):([0-9]+)$/;

/**
 * Parse a slot key back into { hall, index }, or null when it is not
 * an empty globe's key (a photo key, a user id, garbage).
 */
export function parseSlotKey(slot) {
  if (typeof slot !== 'string') return null;
  const m = SLOT_KEY_RE.exec(slot);
  if (!m) return null;
  return { hall: m[1], index: Number(m[2]) };
}

/**
 * The empty slot keys waiting in an arm right now: the smallest
 * EMPTY_GLOBES_PER_ARM non-negative indices not already claimed.
 * `claimedSlots` is the arm's claimed slot keys (from the
 * krampus_self_globes rows). A claimed slot is gone from the set
 * and the next fresh index takes its place at the far end.
 */
export function emptySlotKeys(hallKey, claimedSlots) {
  if (!isAddableHall(hallKey)) return [];
  const claimed = new Set();
  if (Array.isArray(claimedSlots)) {
    for (const s of claimedSlots) {
      const p = parseSlotKey(s);
      if (p && p.hall === hallKey) claimed.add(p.index);
    }
  }
  const out = [];
  for (let i = 0; out.length < EMPTY_GLOBES_PER_ARM; i++) {
    if (!claimed.has(i)) out.push(emptySlotKey(hallKey, i));
  }
  return out;
}

/**
 * The globe entries for an arm, in placement order — populated first
 * (nearest the plaza), then the empty ones after them (Merlin,
 * Dec 2 ~01:26). `friends` is the parsed name table, `userGlobes`
 * the rows from /api/krampus/self-globe (each with name, photoUrl,
 * hall, slot, userId). A claimed globe is a user globe in the
 * populated block; its slot rides on the entry so the world can
 * point a pick target and a share link at it. The third arm has no
 * entries (it is not addable — the held hall).
 */
export function armEntriesFor(hallKey, friends, userGlobes) {
  if (!isAddableHall(hallKey)) return [];
  const users = (Array.isArray(userGlobes) ? userGlobes : [])
    .filter((g) => g && g.hall === hallKey);
  const claimed = users
    .map((g) => (typeof g.slot === 'string' ? g.slot : null))
    .filter(Boolean);
  const populated = hallKey === 'friends'
    ? (Array.isArray(friends) ? friends : []).map((f) => ({
        name: f.name, key: `friends:${f.file}`, file: f.file,
      }))
    : [];
  populated.push(...users.map((g) => ({
    name: g.name, key: `user:${g.photoUrl}`, photoUrl: g.photoUrl,
    slot: typeof g.slot === 'string' ? g.slot : null,
    userId: typeof g.userId === 'string' ? g.userId : null,
    // The globe's customization (parchment note, backdrop, video,
    // song — Greeting Globes folded into Krampus, Dec 2 ~02:00),
    // or null when the globe carries none. The world builder reads
    // it for the backdrop/video discs; the page reads it for the
    // parchment, the song and the customizer.
    custom: g.custom || null,
  })));
  const empties = emptySlotKeys(hallKey, claimed).map((slot) => ({
    name: '', key: slot, empty: true, slot,
  }));
  return [...populated, ...empties];
}

/**
 * The size tier of a globe by its placement index (YouTube research,
 * Dec 1: three size tiers — the largest hero globes at eye level and
 * aisle ends, small ones above). The first globe of each run sits at
 * the aisle end, nearest the plaza: hero (1.35x). The high shelf
 * (above eye level) carries small globes (0.85x). The low shelf
 * carries standard globes (1.0x). Returns { scale, kind }.
 */
export function globeTier(index) {
  if (index < SHELF_RUNS.length) return { scale: 1.35, kind: 'hero' };
  const level = SHELF_RUNS[index % SHELF_RUNS.length].level;
  if (level === 1) return { scale: 0.85, kind: 'small' };
  return { scale: 1.0, kind: 'standard' };
}

/**
 * The name as it appears on a globe's base plaque: big, high-contrast,
 * front-centre, same position and size on every globe (YouTube
 * research, Dec 1 — the Guam sea-turtle globe's raised-letter base is
 * the model). Truncated to fit the plaque.
 */
export function plaqueLabel(name) {
  const label = typeof name === 'string' ? name : '';
  return label.length > 18 ? `${label.slice(0, 17)}…` : label;
}

// --- entering a snow globe ---------------------------------------------
// Merlin, Dec 2 ~00:38: tap a snow globe to go INSIDE it (the
// person-inside-the-globe idea from the film ending), and an EXIT orb
// takes you back to the exact spot you were standing. Any globe can
// be entered — one with a photo or an empty one waiting to be filled.
// Inside, the camera sits just behind the globe's centre, looking at
// the photo disc: the photo fills the view, the inner snow swirls
// around it. The glass is one-sided (phone-cheap, as built), so the
// canyon shows faintly at the edges — looking out of the globe.
// Merlin, Dec 2 ~01:26: tapping an EMPTY globe does NOT enter it —
// it opens the claim flow for that globe instead (the page branches
// on the target's `empty` flag).

/**
 * A globe pick target: the sphere a tap ray is tested against.
 * { key, name, hall, cx, cy, cz, r, faceX, faceZ, empty, slot } —
 * centre + radius in world metres; face = the direction the photo
 * disc looks (toward the walkway). `name` is '' for an empty globe;
 * `empty` is true for a globe waiting to be claimed; `slot` is the
 * empty globe's key (or the claimed globe's slot, or null).
 */
export function pickGlobe(globes, ox, oy, oz, dx, dy, dz, maxDist = 60) {
  if (!Array.isArray(globes) || !globes.length) return null;
  const len = Math.hypot(dx, dy, dz);
  if (!(len > 0)) return null;
  const ux = dx / len;
  const uy = dy / len;
  const uz = dz / len;
  let best = null;
  let bestT = maxDist;
  for (const g of globes) {
    if (!g || typeof g.cx !== 'number' || typeof g.r !== 'number') continue;
    const ocx = g.cx - ox;
    const ocy = g.cy - oy;
    const ocz = g.cz - oz;
    const tca = ocx * ux + ocy * uy + ocz * uz;
    if (tca <= 0) continue; // behind the camera
    const d2 = ocx * ocx + ocy * ocy + ocz * ocz - tca * tca;
    const r2 = g.r * g.r;
    if (d2 > r2) continue; // the ray misses the sphere
    const t = tca - Math.sqrt(r2 - d2);
    if (t < 0 || t >= bestT) continue;
    bestT = t;
    best = g;
  }
  return best;
}

/**
 * The walker pose for standing INSIDE a globe: the camera sits 0.25 m
 * behind the globe's centre (away from the photo disc) at centre
 * height, looking straight at the disc. `eyeHeight` is the walker's
 * eye height above its pos.y (WALK_EYE). yaw follows the YXZ camera
 * convention (yaw 0 looks down -z): yaw = atan2(-faceX, -faceZ).
 */
export function globeInsidePose(globe, eyeHeight) {
  const back = 0.25;
  const cx = globe.cx - globe.faceX * back;
  const cz = globe.cz - globe.faceZ * back;
  const yaw = Math.atan2(-globe.faceX, -globe.faceZ);
  return {
    x: cx,
    y: globe.cy - eyeHeight,
    z: cz,
    yaw: yaw === 0 ? 0 : yaw, // atan2 can hand back -0; normalise it
    pitch: 0,
  };
}

/** Fresh enter/exit state: { inside: null | { key, name, hall, saved } }. */
export function createGlobeView() {
  return { inside: null };
}

/**
 * Step into a globe: remembers the walker's exact pose so EXIT can
 * put them back where they were. Entering while already inside is a
 * no-op (the current globe stays).
 */
export function enterGlobeView(view, globe, walkerPose) {
  if (!view || view.inside || !globe || !walkerPose) return view;
  return {
    inside: {
      key: globe.key,
      name: globe.name || '',
      hall: globe.hall,
      saved: {
        x: walkerPose.x,
        y: walkerPose.y,
        z: walkerPose.z,
        yaw: walkerPose.yaw,
        pitch: walkerPose.pitch,
      },
    },
  };
}

/**
 * Step out: returns { view, saved } — `saved` is the exact walker
 * pose from before entering, or null when not inside a globe.
 */
export function exitGlobeView(view) {
  if (!view || !view.inside) return { view: { inside: null }, saved: null };
  return { view: { inside: null }, saved: view.inside.saved };
}

// --- the share deep link -----------------------------------------------
// A globe's share link is /krampus?globe=<slot> for a claimed globe
// (the slot key), or /krampus?globe=user:<userId> for a globe added
// through the ADD orb (no slot). Opening the link lands the viewer
// standing in front of that globe, facing it (My Shelf, Dec 2 ~01:30).

/** The deep-link param for a globe the user owns. */
export function globeShareParam(globe) {
  if (!globe) return null;
  if (typeof globe.slot === 'string' && parseSlotKey(globe.slot)) return globe.slot;
  if (typeof globe.userId === 'string' && globe.userId) return `user:${globe.userId}`;
  return null;
}

/**
 * Find the pick target a deep link points at: a claimed globe by its
 * slot, else an unslotted globe by `user:<userId>`. Null when the
 * link names nothing in this world (the page spawns normally).
 */
export function findGlobeTarget(targets, param) {
  if (!Array.isArray(targets) || typeof param !== 'string' || !param) return null;
  const bySlot = targets.find((t) => t && t.slot === param);
  if (bySlot) return bySlot;
  if (param.startsWith('user:')) {
    return targets.find((t) => t && t.key === param) || null;
  }
  return null;
}

/**
 * The walker pose for standing in front of a globe, facing it: on
 * the ground `distance` metres out from the globe centre along its
 * face direction, looking at the photo disc (yaw follows the YXZ
 * convention, as in globeInsidePose; pitch stays level — the globe
 * is near eye level from 3 m and the user can drag-look up or down).
 */
export function globeLandingPose(globe, eyeHeight, distance = 3) {
  const d = typeof distance === 'number' && distance > 0 ? distance : 3;
  // face points from the globe toward the walkway, so the viewer
  // stands centre + face*d (in front of the photo disc, clear of
  // the shelf/wall behind it) and looks back along -face.
  const x = globe.cx + globe.faceX * d;
  const z = globe.cz + globe.faceZ * d;
  const yaw = Math.atan2(globe.faceX, globe.faceZ);
  return {
    x,
    y: 0,
    z,
    yaw: yaw === 0 ? 0 : yaw,
    pitch: 0,
  };
}

// --- the name table -----------------------------------------------------

/**
 * The friends entries worth a globe: status starting with "good".
 * The live table carries other statuses — "bad - 3x3 placeholder"
 * (Nyma Ali's 747-byte file) and "no file - ..." entries whose photo
 * lives on Merlin's phone, not on disk. Those get no globe from this
 * function; the page renders a placeholder disc for a "good" entry
 * whose picture file has not arrived yet.
 */
export function parseFriendsTable(table) {
  if (!table || !Array.isArray(table.entries)) return [];
  const out = [];
  for (const e of table.entries) {
    if (!e || typeof e.name !== 'string' || !e.name) continue;
    if (typeof e.file !== 'string' || !e.file) continue;
    if (!String(e.status || '').startsWith('good')) continue;
    out.push({ name: e.name, file: e.file, fbid: typeof e.fbid === 'string' ? e.fbid : null });
  }
  return out;
}

// --- the shelf-run layout ------------------------------------------------

/**
 * Arm length for a globe count. Four runs fill in parallel, so the
 * arm holds 4 globes per SHELF_SPACING of length. Endless arms carry
 * ENDLESS_TAIL of extra wall past the last globe; the held third arm
 * ends at its margin.
 */
export function armLength(hallKey, count) {
  const hall = HALLS[hallKey];
  if (!hall) return HALL_MARGIN * 2;
  const n = Math.max(0, Math.floor(count) || 0);
  const runs = Math.ceil(n / SHELF_RUNS.length);
  const len = HALL_MARGIN * 2 + Math.max(0, runs - 1) * SHELF_SPACING;
  return hall.endless ? len + ENDLESS_TAIL : len;
}

/**
 * Hall dimensions for a globe count. Returns { runs, cols, length,
 * width } in metres — `runs` is the shelf runs in use (always 4 once
 * there is anything to hold), `cols` the globe slots per run.
 */
export function hallDims(count) {
  const n = Math.max(0, Math.floor(count) || 0);
  if (n === 0) return { runs: 0, cols: 0, length: HALL_MARGIN * 2, width: CANYON_HALF_WIDTH * 2 };
  return {
    runs: SHELF_RUNS.length,
    cols: Math.ceil(n / SHELF_RUNS.length),
    length: armLength('friends', n) - ENDLESS_TAIL,
    width: CANYON_HALF_WIDTH * 2,
  };
}

/**
 * Globe positions for an arm, in world coords. `count` globes fill the
 * four shelf runs in table order — the first globes sit nearest the
 * plaza. Returns [{ x, y, z, run, level }] in placement order; y is
 * the shelf top the globe's base sits on.
 */
export function globePositions(hallKey, count) {
  const hall = HALLS[hallKey];
  if (!hall) return [];
  const n = Math.max(0, Math.floor(count) || 0);
  if (n === 0) return [];
  const out = [];
  for (let i = 0; i < n; i++) {
    const run = SHELF_RUNS[i % SHELF_RUNS.length];
    const along = HALL_MARGIN + Math.floor(i / SHELF_RUNS.length) * SHELF_SPACING;
    const y = SHELF_HEIGHTS[run.level] + SHELF_THICK;
    out.push({
      x: hall.originX + hall.dirX * along + hall.acrossX * run.side * SHELF_OFFSET,
      y,
      z: hall.originZ + hall.dirZ * along + hall.acrossZ * run.side * SHELF_OFFSET,
      run: i % SHELF_RUNS.length,
      level: run.level,
    });
  }
  return out;
}

/**
 * Shelf ledge spans for an arm: one ledge per wall per level, running
 * the globe length. Returns [{ x, y, z, length, angle }] — angle is
 * the ledge's yaw so the page can lay the box along the arm.
 */
export function shelfSpans(hallKey, count) {
  const hall = HALLS[hallKey];
  if (!hall) return [];
  const n = Math.max(0, Math.floor(count) || 0);
  if (n === 0) return [];
  const cols = Math.ceil(n / SHELF_RUNS.length);
  const spanLen = HALL_MARGIN + Math.max(0, cols - 1) * SHELF_SPACING + 1.2;
  const spans = [];
  for (const run of SHELF_RUNS) {
    const mid = HALL_MARGIN + spanLen / 2 - 0.6;
    spans.push({
      x: hall.originX + hall.dirX * mid + hall.acrossX * run.side * SHELF_OFFSET,
      y: SHELF_HEIGHTS[run.level],
      z: hall.originZ + hall.dirZ * mid + hall.acrossZ * run.side * SHELF_OFFSET,
      length: spanLen,
      angle: Math.atan2(hall.dirX, hall.dirZ),
      side: run.side,
      level: run.level,
    });
  }
  return spans;
}

/**
 * Wall colliders for an arm (circles the walker is pushed out of —
 * the solid-geometry rule, not a barrier: the plaza end stays open
 * and the endless arms stay open at their far end). The held third
 * arm gets an end wall; endless arms do not.
 */
export function hallWallColliders(hallKey, count) {
  const hall = HALLS[hallKey];
  if (!hall) return [];
  const length = armLength(hallKey, count);
  const colliders = hallWallColliderSpan(hallKey, 0, length);
  if (!hall.endless) {
    const endSteps = Math.max(1, Math.ceil((CANYON_HALF_WIDTH * 2) / 2.5));
    for (let s = 0; s <= endSteps; s++) {
      const across = -CANYON_HALF_WIDTH + (s / endSteps) * CANYON_HALF_WIDTH * 2;
      colliders.push({
        x: hall.originX + hall.dirX * length + hall.acrossX * across,
        z: hall.originZ + hall.dirZ * length + hall.acrossZ * across,
        r: 1.5,
      });
    }
  }
  return colliders;
}

/**
 * Side-wall colliders for one span of an arm, [fromAlong, toAlong]
 * along the arm axis — the circles the walker is pushed out of on
 * the two wall faces (r 1.5 every 2.5 m, the same sampling as
 * hallWallColliders). No end wall: a span is open at both ends, so
 * the world can lay spans end to end as an arm grows without ever
 * building a turn-back. hallWallColliders is this span over the
 * whole arm plus the held arm's end wall.
 */
export function hallWallColliderSpan(hallKey, fromAlong, toAlong) {
  const hall = HALLS[hallKey];
  if (!hall) return [];
  const a = Math.max(0, fromAlong);
  const b = Math.max(a, toAlong);
  const colliders = [];
  const steps = Math.max(1, Math.ceil((b - a) / 2.5));
  for (let s = 0; s <= steps; s++) {
    const along = a + (s / steps) * (b - a);
    for (const side of [-1, 1]) {
      colliders.push({
        x: hall.originX + hall.dirX * along + hall.acrossX * side * CANYON_HALF_WIDTH,
        z: hall.originZ + hall.dirZ * along + hall.acrossZ * side * CANYON_HALF_WIDTH,
        r: 1.5,
      });
    }
  }
  return colliders;
}

/**
 * The along-distance of the far end of an arm's shelf ledges for a
 * globe count — where a growth stretch's shelves butt-joint on.
 * The ledge runs 0.6 m before the first globe and HALL_MARGIN + 0.6
 * past the last one (the span length counts the margin twice, so
 * the shelf ends 4.6 m past the last globe — the shipped look, kept
 * as is). Null when the arm has no shelves (no globes).
 */
export function shelfEndAlong(hallKey, count) {
  const spans = shelfSpans(hallKey, count);
  if (!spans.length) return null;
  const hall = HALLS[hallKey];
  if (!hall) return null;
  const s = spans[0];
  const midAlong = (s.x - hall.originX) * hall.dirX + (s.z - hall.originZ) * hall.dirZ;
  return midAlong + s.length / 2;
}

/**
 * Project a world point onto an arm's axis: { along, across } in
 * metres from the arm origin, or null for an unknown arm. `along`
 * runs out along the canyon, `across` across it (0 is the
 * centreline, ±CANYON_HALF_WIDTH the wall faces). The world uses
 * it to tell how deep the walker is in an arm and whether they are
 * actually between its walls.
 */
export function armAlong(hallKey, x, z) {
  const hall = HALLS[hallKey];
  if (!hall) return null;
  const dx = x - hall.originX;
  const dz = z - hall.originZ;
  return {
    along: dx * hall.dirX + dz * hall.dirZ,
    across: dx * hall.acrossX + dz * hall.acrossZ,
  };
}

/**
 * Shelf ledge spans for one stretch of an arm, [fromAlong, toAlong]:
 * one ledge per wall per level, exactly covering the stretch (same
 * shape as shelfSpans). The world lays these end to end as an arm
 * grows, butt-jointed against the previous stretch's end, so the
 * shelves run unbroken down the canyon with no overlap and no gap.
 */
export function shelfSpansForRange(hallKey, fromAlong, toAlong) {
  const hall = HALLS[hallKey];
  if (!hall) return [];
  const a = Math.max(0, fromAlong);
  const b = Math.max(a, toAlong);
  if (b - a <= 0) return [];
  const mid = (a + b) / 2;
  const spans = [];
  for (const run of SHELF_RUNS) {
    spans.push({
      x: hall.originX + hall.dirX * mid + hall.acrossX * run.side * SHELF_OFFSET,
      y: SHELF_HEIGHTS[run.level],
      z: hall.originZ + hall.dirZ * mid + hall.acrossZ * run.side * SHELF_OFFSET,
      length: b - a,
      angle: Math.atan2(hall.dirX, hall.dirZ),
      side: run.side,
      level: run.level,
    });
  }
  return spans;
}

/**
 * The smallest globe count whose last globe sits at or past
 * `targetAlong` along the arm — whole columns of four, so the four
 * shelf runs stay filled in order as the arm grows.
 */
export function countForGlobeAlong(targetAlong) {
  const cols = Math.ceil((targetAlong - HALL_MARGIN) / SHELF_SPACING) + 1;
  return Math.max(0, cols) * SHELF_RUNS.length;
}

/**
 * The empty slot keys for an arm's GROWTH — the claimable empties
 * that appear as the walker goes deeper than the arm's initial
 * build. They continue the base empty set: the base empties are the
 * smallest EMPTY_GLOBES_PER_ARM unclaimed indices, so the growth
 * empties are the next smallest unclaimed indices after them, in
 * order. `start` counts how many growth empties are already built
 * (0 at the first extension). Returns `count` keys.
 */
export function growthEmptySlotKeys(hallKey, claimedSlots, start, count) {
  if (!isAddableHall(hallKey)) return [];
  const claimed = new Set();
  if (Array.isArray(claimedSlots)) {
    for (const s of claimedSlots) {
      const p = parseSlotKey(s);
      if (p && p.hall === hallKey) claimed.add(p.index);
    }
  }
  const skip = EMPTY_GLOBES_PER_ARM + Math.max(0, Math.floor(start) || 0);
  const want = Math.max(0, Math.floor(count) || 0);
  const out = [];
  let seen = 0;
  for (let i = 0; out.length < want; i++) {
    if (claimed.has(i)) continue;
    if (seen >= skip) out.push(emptySlotKey(hallKey, i));
    seen += 1;
  }
  return out;
}

/**
 * The globe entry for one empty slot key — a claimable empty globe
 * with no photo and no name. Returns null for a key that is not an
 * empty globe's slot.
 */
export function emptyGlobeEntry(slot) {
  const p = parseSlotKey(slot);
  if (!p) return null;
  return { name: '', key: slot, empty: true, slot };
}

// --- the self-add upload (shared by the API routes) ---------------------

/** One photo per user, image only — no bulk uploads (Merlin). */
export const SELF_GLOBE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
/** Photos stay at 12 MB (the keepsake limit). */
export const SELF_GLOBE_IMAGE_MAX_BYTES = 12 * 1024 * 1024;
export const SELF_GLOBE_EXT_BY_TYPE = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** True for an upload the routes accept: one image, in size. */
export function isValidSelfGlobeUpload(contentType, sizeBytes) {
  if (!SELF_GLOBE_IMAGE_TYPES.has(contentType)) return false;
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return false;
  return sizeBytes <= SELF_GLOBE_IMAGE_MAX_BYTES;
}
