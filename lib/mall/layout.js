// lib/mall/layout.js — pure layout law for the 3D Hermes mall.
//
// The mall rebuilds /hermes in place (Merlin, Nov 28 ~02:55): a
// walkable 3D space designed after West Edmonton Mall, only
// INFINITE. One concourse spine along Z, storefronts on both
// sides, extending without end — no edge, no wall, no turn-back
// (the no-barriers law holds: the spine streams, it never ends).
//
// Pure module: no DOM, no three.js, no React — headless-testable
// in node. The scene builder (components/mall/MallWorld.jsx) turns
// these seats into meshes; the page (components/hermes/
// MallExperience.jsx) turns the triggers into travel.
//
// THE SEAT LAW
//   Slots enumerate nearest-first from the spawn: block k holds
//   four slots — the pair ahead (-Z) then the pair behind (+Z),
//   right side then left side inside each pair. Slot n:
//     k = floor(n / 4)
//     p = n % 4: 0 → (-Z, right), 1 → (-Z, left),
//               2 → (+Z, right), 3 → (+Z, left)
//   z = dir * (SPAWN_CLEAR_M + k * SLOT_SPACING_M),
//   x = side * STORE_FRONT_X_M.
//   Deterministic and invertible (slotIndex reverses slotSeat),
//   so the streamer can ask for seats by window, never by list.
//
// LISTINGS → SLOTS
//   Paid listings (server order — name order) fill the nearest
//   slots first, n = 0, 1, 2, ... Every slot past the listings
//   is a 'Your store here' placeholder. NO invented tenants:
//   a slot is either a real paid listing or a placeholder.
//
// THE DOORWAY (sanctuary-portal pattern)
//   Each storefront's frontage carries a doorway arch with a
//   glow disc. Walking within PORTAL_TRIGGER_R_M of the doorway
//   mouth enters the business's CGI interior — NOT an iframe,
//   NOT a new tab. The travel has the sanctuary 5 s re-fire
//   guard (PORTAL_COOLDOWN_S): on return the walker stands in
//   the concourse facing the storefront, and the doorway is
//   blocked by its own collider until the guard clears, so the
//   walker is never sucked straight back in.
//
// THE COLLIDERS (the sanctuary seat problem, same answer)
//   A storefront front is solid except its doorway: two flank
//   circles cover the frontage either side of the doorway gap,
//   sized so their edges meet exactly at the doorway edges —
//   no sliver to squeeze through, and the trigger mouth sits
//   outside both circles, so the walker can always reach it.
//   While a doorway is on cooldown its blocker circle (r =
//   DOOR_W_M / 2, centred on the frontage) holds the walker out.
//
// THE INTERIOR CELL
//   One shared CGI showroom cell stands far off-axis
//   (INTERIOR_CELL) and is re-skinned per entry with the
//   business's name, category and link — or, for a placeholder,
//   the claim panel. Walking through its return arch brings
//   the walker back to the storefront they came from.
//
// THE BACK-WALL PORTAL (Merlin, Nov 28 ~16:04)
//   A claimed listing's showroom carries a portal on its BACK
//   wall (the feature wall, -Z): a glowing magenta ring with
//   the business's domain above it. Walk into the ring and the
//   listing's injected link opens in a new tab — that link is
//   where walking through a store takes you. The portal is the
//   way out to the site; the showroom stays, and the Visit-site
//   button + wall tap stay as the fallback way to reach the
//   same link. Placeholders get NO portal — their claim panel
//   stays as built. One walk-through opens exactly one tab:
//   the trigger is a pure state machine (portalFireState) —
//   it fires once per entry into the ring, re-arms only when
//   the walker steps back out of it, and the 5 s re-fire guard
//   (PORTAL_COOLDOWN_S) still applies, so standing in the
//   ring or pacing back and forth cannot spray tabs.

import { MAX_NAME_LENGTH } from '../hermes/listings.js';

/** Magenta — the neon frame every storefront wears. */
export const MALL_MAGENTA = '#ff00ff';
/** The ceiling sky video (house store-space background: a dark
 * nebula with stars — checked on disk, 720x1280, 10 s loop). */
export const MALL_CEILING_VIDEO = '/videos/store-space-background.mp4';
export const MALL_CEILING_POSTER = '/videos/store-space-background-poster.jpg';
/** Concourse half-width (walkable floor spans -14..+14). */
export const CONCOURSE_HALF_W_M = 14;
/** Storefront frontage plane (|x|). */
export const STORE_FRONT_X_M = 20;
/** Storefront depth behind its frontage. */
export const STORE_DEPTH_M = 10;
/** Storefront frontage width along the spine. */
export const STORE_FRONT_W_M = 18;
/** Storefront height. */
export const STORE_HEIGHT_M = 7;
/** Doorway width in the frontage. */
export const DOOR_W_M = 3.6;
/** Doorway height. */
export const DOOR_H_M = 4.2;
/** Pitch between storefront rows along the spine. */
export const SLOT_SPACING_M = 26;
/** No storefront within this of the spawn, either direction. */
export const SPAWN_CLEAR_M = 26;
/** Streamed rows each side of the walker's row (window =
 * (2 * WINDOW_ROWS + 1) rows deep along the spine). */
export const WINDOW_ROWS = 6;
/** Half-length of the streamed window along the spine. */
export const WINDOW_M = (WINDOW_ROWS + 1) * SLOT_SPACING_M;
/** Walk-through trigger radius at a doorway mouth (sanctuary
 * pattern: PORTAL_TRIGGER_R_M there is 1.5 m; a storefront
 * doorway is wider, so 2.0 m). */
export const PORTAL_TRIGGER_R_M = 2.0;
/** Re-fire guard after a travel (sanctuary pattern). */
export const PORTAL_COOLDOWN_S = 5;
/** The shared CGI showroom cell — far off-axis so it never
 * collides with the streamed concourse. */
export const INTERIOR_CELL = Object.freeze({ x: 2000, z: 0 });
/** Interior room half-extents (x/z) around the cell centre. */
export const INTERIOR_HALF_W_M = 8;
export const INTERIOR_HALF_D_M = 6;
/** Interior room height. */
export const INTERIOR_HEIGHT_M = 6;
/** Ceiling height above the concourse floor. */
export const CEILING_Y_M = 12;
/** One floor-stream segment along the spine. */
export const FLOOR_SEG_M = 52;
/** Spawn: on the concourse centre, facing -Z down the mall. */
export const MALL_SPAWN = Object.freeze({ x: 0, z: 10, yaw: 0 });
/** Sign text for an unclaimed storefront. */
export const PLACEHOLDER_NAME = 'YOUR STORE HERE';
/** Accent palette for storefront signs/interiors — magenta is
 * reserved for the neon frames, so no accent is magenta. */
export const MALL_ACCENTS = Object.freeze([
  '#00e5ff', '#ff9f1c', '#7cfc00', '#ff5fa2', '#b388ff', '#ffd60a',
]);

/** Deterministic pseudo-random (house mulberry32 pattern). */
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

/**
 * The seat of slot n: { n, k, dir (-1 ahead / +1 behind),
 * side (+1 right / -1 left), x, z }. Nearest-first from the
 * spawn: the pair ahead, then the pair behind, then the next
 * row out — right side before left inside each pair.
 */
export function slotSeat(n) {
  const k = Math.floor(n / 4);
  const p = n % 4;
  const dir = p < 2 ? -1 : 1;
  const side = p % 2 === 0 ? 1 : -1;
  return {
    n,
    k,
    dir,
    side,
    x: side * STORE_FRONT_X_M,
    z: dir * (SPAWN_CLEAR_M + k * SLOT_SPACING_M),
  };
}

/** Inverse of slotSeat: the slot number for (k, dir, side). */
export function slotIndex(k, dir, side) {
  const p = (dir < 0 ? 0 : 2) + (side > 0 ? 0 : 1);
  return k * 4 + p;
}

// ---------------------------------------------------------------------------
// Wall textures: the alternating cycle (Merlin, Dec 3).
// ---------------------------------------------------------------------------

/** How many textures the wall cycle runs through. */
export const MALL_WALL_TEXTURE_COUNT = 4;

/**
 * The wall-texture index for storefront slot n: (k + p) % 4, where
 * n = 4k + p (k = row, p = position in the block). Neighbours never
 * share a texture: same-side adjacent rows (n, n+4) differ by 1,
 * opposite sides of the same row (n, n+1 / n+2, n+3) differ by 1,
 * and diagonals differ too — so the street reads varied, never
 * wallpapered, and the sequence never repeats twice in a row.
 * The index is resolved to a catalog id by lib/mall/wraps.js.
 */
export function storefrontTextureIndex(n) {
  const k = Math.floor(n / 4);
  const p = n % 4;
  return (k + p) % MALL_WALL_TEXTURE_COUNT;
}

/**
 * The wall-texture index for the in-fill building in the gap between
 * storefront rows k and k+1 on the given side: (k + p + 2) % 4, with
 * p from (dir, side) as in slotIndex. The +2 puts it two steps away
 * from the storefront below the gap and one step from the one above,
 * so it differs from BOTH neighbours on its side — and from the
 * in-fill across the concourse and the in-fills in the next gaps.
 */
export function infillTextureIndex(k, dir, side) {
  const p = (dir < 0 ? 0 : 2) + (side > 0 ? 0 : 1);
  return (k + p + 2) % MALL_WALL_TEXTURE_COUNT;
}

/**
 * The slot seats live around a walker z: every seat whose z is
 * within WINDOW_M of the walker, centre-first (nearest row
 * first, so the nearest storefronts build first when the
 * walker crosses a row boundary). Infinite in both directions
 * — the list is bounded only by the window, never by a wall.
 */
export function slotsInWindow(walkerZ) {
  const out = [];
  const kMax = Math.max(0, Math.ceil((Math.abs(walkerZ) + WINDOW_M - SPAWN_CLEAR_M) / SLOT_SPACING_M));
  for (let k = 0; k <= kMax; k++) {
    for (const dir of [-1, 1]) {
      for (const side of [1, -1]) {
        const seat = slotSeat(slotIndex(k, dir, side));
        if (Math.abs(seat.z - walkerZ) <= WINDOW_M) out.push(seat);
      }
    }
  }
  // Centre-first: nearest row first, ahead (-Z) before behind.
  out.sort((a, b) => {
    const da = Math.abs(a.z - walkerZ);
    const db = Math.abs(b.z - walkerZ);
    if (da !== db) return da - db;
    return a.z - b.z;
  });
  return out;
}

/**
 * The seat of the in-fill building in the gap between storefront
 * rows k and k+1 on the given side: { id, k, dir, side, x, z }.
 * The gap is 8 m wide (frontage 18 m, spacing 26 m); the in-fill
 * front sits flush with the storefront fronts at |x| = 20 m, its
 * centre halfway between the two rows. Facade-only: no doorway,
 * no sign, no interior — a doorway would need a listing, and no
 * tenants are invented.
 */
export function infillSeat(k, dir, side) {
  return {
    id: `infill:${k}:${dir}:${side}`,
    k,
    dir,
    side,
    x: side * STORE_FRONT_X_M,
    z: dir * (SPAWN_CLEAR_M + k * SLOT_SPACING_M + SLOT_SPACING_M / 2),
  };
}

/**
 * The in-fill seats live around a walker z: the same window as
 * slotsInWindow (WINDOW_M), centre-first, infinite in both
 * directions — the in-fills stream with the storefronts, one per
 * gap per side.
 */
export function infillsInWindow(walkerZ) {
  const out = [];
  const kMax = Math.max(0, Math.ceil((Math.abs(walkerZ) + WINDOW_M - SPAWN_CLEAR_M) / SLOT_SPACING_M));
  for (let k = 0; k <= kMax; k++) {
    for (const dir of [-1, 1]) {
      for (const side of [1, -1]) {
        const seat = infillSeat(k, dir, side);
        if (Math.abs(seat.z - walkerZ) <= WINDOW_M) out.push(seat);
      }
    }
  }
  out.sort((a, b) => {
    const da = Math.abs(a.z - walkerZ);
    const db = Math.abs(b.z - walkerZ);
    if (da !== db) return da - db;
    return a.z - b.z;
  });
  return out;
}

/** Diff two in-fill seat lists (by id): { add, drop }. */
export function infillSetDiff(oldSeats, newSeats) {
  const oldMap = new Map(oldSeats.map((s) => [s.id, s]));
  const newMap = new Map(newSeats.map((s) => [s.id, s]));
  return {
    add: newSeats.filter((s) => !oldMap.has(s.id)),
    drop: oldSeats.filter((s) => !newMap.has(s.id)),
  };
}

/**
 * Assign paid listings to the nearest slots first, in server
 * order. Returns a Map: slot n -> listing. Slots past the
 * listings are placeholders (absent from the map).
 */
export function assignListings(listings) {
  const map = new Map();
  const list = Array.isArray(listings) ? listings : [];
  list.forEach((listing, i) => {
    if (listing && typeof listing === 'object') map.set(i, listing);
  });
  return map;
}

/** Deterministic accent colour for a slot (seeded by n). */
export function accentForSlot(n) {
  const rand = mulberry32(n + 1);
  return MALL_ACCENTS[Math.floor(rand() * MALL_ACCENTS.length)];
}

/** Sign text for a storefront: the listing name (40 chars max,
 * the Hermes limit) or the placeholder line. */
export function signTextFor(storefront) {
  if (!storefront || !storefront.listing) return PLACEHOLDER_NAME;
  const name = String(storefront.listing.name || '').trim();
  return name ? name.slice(0, MAX_NAME_LENGTH) : PLACEHOLDER_NAME;
}

/** True when the slot holds a real paid listing. */
export function isClaimed(storefront) {
  return !!(storefront && storefront.listing);
}

/**
 * The link the back-wall portal opens: the listing's injected
 * URL, passed through unchanged — or null when there is no link
 * to open (placeholder, or a claimed listing with no URL).
 */
export function portalUrlFor(storefront) {
  if (!storefront || storefront.placeholder) return null;
  const listing = storefront.listing;
  if (!listing || typeof listing !== 'object') return null;
  const url = typeof listing.url === 'string' ? listing.url.trim() : '';
  return url || null;
}

/** True when the showroom carries a back-wall portal: a claimed
 * listing with a URL to open. Placeholders never get one. */
export function hasPortal(storefront) {
  return portalUrlFor(storefront) !== null;
}

/**
 * The full storefront record for slot n: seat + listing (or
 * null) + derived display values. The scene builder and the
 * page both read this one shape.
 */
export function storefrontAt(n, listingsBySlot) {
  const seat = slotSeat(n);
  const listing = (listingsBySlot instanceof Map ? listingsBySlot.get(n) : null) || null;
  const storefront = { ...seat, listing, accent: accentForSlot(n) };
  storefront.name = signTextFor(storefront);
  storefront.placeholder = !listing;
  return storefront;
}

/**
 * The doorway mouth: the walk-through trigger seat, standing
 * just inside the concourse from the frontage plane so the
 * walker can reach it. The arch itself stands on the frontage
 * plane behind the mouth.
 */
export function doorwayFor(storefront) {
  return {
    x: storefront.side * (STORE_FRONT_X_M - 1.2),
    z: storefront.z,
    r: PORTAL_TRIGGER_R_M,
  };
}

/**
 * Solid colliders for a storefront ({ x, z, r } circles, the
 * walk-controls shape). The frontage is solid except its
 * doorway: two flank circles cover it either side of the gap,
 * sized so their edges meet exactly at the doorway edges — no
 * sliver to squeeze through — and the doorway mouth sits
 * outside both circles, so the trigger is always reachable.
 * The side walls and the back wall are solid too (one circle
 * each, sized to cover the wall line with the front corners
 * closed), so the walker can never pass through the building
 * — the house solid-geometry rule. While the doorway is on
 * cooldown (doorwayOpen false) a blocker circle stands in the
 * doorway itself, holding the walker out until the re-fire
 * guard clears.
 */
export function storefrontColliders(storefront, doorwayOpen = true) {
  const { side, z } = storefront;
  const frontX = side * STORE_FRONT_X_M;
  const halfFront = STORE_FRONT_W_M / 2;
  const halfDoor = DOOR_W_M / 2;
  const segHalf = (halfFront - halfDoor) / 2;
  const segCentre = (halfFront + halfDoor) / 2;
  const out = [
    { x: frontX, z: z - segCentre, r: segHalf },
    { x: frontX, z: z + segCentre, r: segHalf },
    // Side walls: one circle each, centred mid-wall, sized to
    // cover the wall line (frontX .. frontX + side*DEPTH) with
    // the front corners closed against the flank circles.
    { x: side * (STORE_FRONT_X_M + STORE_DEPTH_M / 2), z: z - halfFront, r: 5.2 },
    { x: side * (STORE_FRONT_X_M + STORE_DEPTH_M / 2), z: z + halfFront, r: 5.2 },
    // Back wall: one circle centred on it, covering its line.
    { x: side * (STORE_FRONT_X_M + STORE_DEPTH_M), z, r: 9.2 },
  ];
  if (!doorwayOpen) {
    out.push({ x: frontX, z, r: halfDoor });
  }
  return out;
}

/** Colliders for one in-fill building: a single front circle covering
 * the full 8 m gap (r = half the gap, centred on the front line — it
 * bulges to |x| = 16, outside the 14 m walkway, so it never blocks
 * the concourse). The sides are boxed in by the neighbouring
 * storefronts' side-wall circles (each covers x 19.8–30.2 at the
 * shared edge) and the back is unreachable behind them, so no
 * side/back circles are needed. */
export function infillColliders(infill) {
  return [{ x: infill.x, z: infill.z, r: (SLOT_SPACING_M - STORE_FRONT_W_M) / 2 }];
}

/**
 * The return pose after leaving a business's interior: in the
 * concourse 4 m clear of the doorway mouth, facing the
 * storefront. Forward at yaw is (-sin yaw, -cos yaw), so
 * facing +x is yaw -PI/2 and facing -x is yaw +PI/2.
 */
export function returnPoseFor(storefront) {
  return {
    x: storefront.side * (STORE_FRONT_X_M - 1.2 - 4),
    z: storefront.z,
    yaw: storefront.side > 0 ? -Math.PI / 2 : Math.PI / 2,
  };
}

/** The entry pose inside the shared showroom cell: mid-room,
 * facing the feature wall (-Z). It stands 3.9 m clear of the
 * return arch, so entry never trips the return trigger — and
 * the page still holds the 5 s re-fire guard after entry. */
export function interiorEntryPose() {
  return { x: INTERIOR_CELL.x, z: INTERIOR_CELL.z + 1.5, yaw: 0 };
}

/** The return arch seat inside the showroom cell (south wall). */
export function interiorReturnArch() {
  return { x: INTERIOR_CELL.x, z: INTERIOR_CELL.z + INTERIOR_HALF_D_M - 0.6, r: PORTAL_TRIGGER_R_M };
}

/**
 * The back-wall portal seat inside the showroom cell (north
 * wall, the feature wall): the walk-through trigger mouth,
 * centred on the wall, standing 0.8 m clear of it so the
 * walker can stand in the ring. Same radius as every other
 * walk-through trigger (PORTAL_TRIGGER_R_M).
 */
export function interiorPortal() {
  return { x: INTERIOR_CELL.x, z: INTERIOR_CELL.z - INTERIOR_HALF_D_M + 0.8, r: PORTAL_TRIGGER_R_M };
}

/**
 * The portal's fire guard, as a pure state machine — the page
 * feeds it the walker's zone state once per frame and fires
 * only when it says so. Rules (one tab per visit, no spray):
 *   · outside the ring → re-armed (ready to fire on entry);
 *   · inside, armed, and the re-fire guard clear → FIRE once,
 *     and disarm until the walker steps back out;
 *   · inside but unarmed → no fire (standing in the ring
 *     after a fire never opens a second tab);
 *   · inside, armed, but inside the re-fire guard → no fire,
 *     stays armed (a quick re-entry still opens the link once
 *     the guard clears, if the walker is still in the ring).
 * Returns { fire, armed } — the caller stores `armed` and, on
 * fire, stores `now` as lastFiredAt.
 */
export function portalFireState({ armed, lastFiredAt, now, inside }) {
  if (!inside) return { fire: false, armed: true };
  if (!armed) return { fire: false, armed: false };
  if (now - lastFiredAt <= PORTAL_COOLDOWN_S * 1000) return { fire: false, armed: true };
  return { fire: true, armed: false };
}

/**
 * Floor-stream segments live around a walker z: segment k
 * covers [k * FLOOR_SEG_M, (k + 1) * FLOOR_SEG_M). Returns the
 * segment indices covering the window, ascending.
 */
export function floorSegmentsInWindow(walkerZ) {
  const lo = Math.floor((walkerZ - WINDOW_M) / FLOOR_SEG_M);
  const hi = Math.floor((walkerZ + WINDOW_M) / FLOOR_SEG_M);
  const out = [];
  for (let k = lo; k <= hi; k++) out.push(k);
  return out;
}

/** Set difference for the streamer: which slots to build, which
 * to drop, when the window moves. Both lists stay in
 * centre-first order. */
export function slotSetDiff(oldSlots, newSlots) {
  const oldSet = new Set(oldSlots.map((s) => s.n));
  const newSet = new Set(newSlots.map((s) => s.n));
  return {
    build: newSlots.filter((s) => !oldSet.has(s.n)),
    drop: oldSlots.filter((s) => !newSet.has(s.n)),
  };
}
