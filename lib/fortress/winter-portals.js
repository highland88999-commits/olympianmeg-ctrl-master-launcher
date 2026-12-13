// lib/fortress/winter-portals.js — Fortress of Solitude winter portals
// (Merlin, Dec 1, 2026; expanded ~23:15 to thirteen portals).
//
// Thirteen walk-through portals on the mountain faces of the Fortress
// world, nearest to furthest from the crystal floor, plus the Christmas
// snow and the frost. Pure: no DOM, no React, no three.js — node tests
// drive this module directly (tests/fortress-winter-portals.test.mjs).
//
//   · The portals stand at the bottom of the thirteen NEAREST ice
//     spires, vertically flush with the mountain face, on the ice
//     plain, facing the centre — so the walker sees them coming from
//     the crystal floor and walks straight through.
//   · 1 FORTRESS → the centre of the fortress, in the middle of the
//     crystals (an in-world teleport, no route). 2 SNOW GLOBE → the
//     snow-globe hall. 3 KRAMPUS → /krampus. 4 ICE DRAGON →
//     /ice-dragon. 5 MALL → /hermes. 6 SANTA'S WORKSHOP, 7 ICE RINK,
//     8 SNOWMAN VILLAGE, 9 NORTHERN LIGHTS, 10 CHRISTMAS MARKET,
//     11 SLEIGH RIDE, 12 CANDY CANE VILLAGE, 13 LIGHT DRIVE → their
//     own new CGI realms (built this round, see STATE.md).
//   · The snow-globe hall IS the Krampus hall (Merlin's words), and
//     its route is /krampus — so both the SNOW GLOBE and KRAMPUS
//     portals preload /krampus (two doors into one hall, the Elysium
//     precedent). If the hall lands on a different route, re-point
//     the snow-globe portal — see STATE.md, open question.
//   · A portal whose route does not exist yet NEVER dumps the walker
//     on a 404: routeReady() checks the route live (HEAD, cached per
//     route once it answers ready) and the page says so plainly
//     instead of travelling. The day /krampus lands, both portals
//     start working with no code change.
//   · VIDEO FACES (Merlin, Dec 1 ~23:16): the video on each face is
//     the SAME video the portal menu uses for that program —
//     /videos/portals/<program-key>.mp4 (the Concourse pattern,
//     verified in components/portal/PortalCard.jsx). Of the thirteen,
//     ice-dragon, fortress-of-solitude, hermes and krampus have their
//     videos (krampus wired Dec 12, 2026). The other nine wear a
//     procedural CGI face in their own hue until their videos are
//     made (video round) — a face with no video yet keeps a living
//     face, never a broken frame. `video` below is the file that
//     exists; WINTER_PORTAL_VIDEOS_OWED names the nine owed.
//     programKey is the program's portal-menu key (the mall's is
//     `hermes`, not `mall`).

import { ICE_Y, plutoLayout } from './pluto.js';

/** The walk-through trigger: within this of the portal seat, travel fires. */
export const WINTER_PORTAL_TRIGGER_R_M = 1.5;
/** Re-fire guard after a travel (the Hollow Earth portal's backstop). */
export const WINTER_PORTAL_COOLDOWN_S = 5;
/** Arch torus radius — a walker passes under it standing (sanctuary size). */
export const WINTER_PORTAL_ARCH_R_M = 2.2;
/** Glow disc radius, filling the arch. */
export const WINTER_PORTAL_DISC_R_M = 2.0;
/** Gold foot-ring radius on the ground. */
export const WINTER_PORTAL_GROUND_RING_R_M = 2.6;
/** How far outside a spire's base the portal face stands (m). */
export const WINTER_PORTAL_FACE_STANDOFF_M = 0.3;

/**
 * The thirteen portals, nearest first. kind 'center' teleports
 * in-world; kind 'route' travels to an app route (checked live first).
 * video is the portal-menu video file that EXISTS today, or null —
 * never a substitute, never invented (see WINTER_PORTAL_VIDEOS_OWED).
 */
export const WINTER_PORTALS = [
  { key: 'fortress', programKey: 'fortress-of-solitude', label: 'FORTRESS', kind: 'center', route: null, video: '/videos/portals/fortress-of-solitude.mp4', hue: '#00f2ff' },
  { key: 'snow-globe', programKey: 'snow-globe', label: 'SNOW GLOBE', kind: 'route', route: '/krampus', video: null, hue: '#eaf7ff' },
  { key: 'krampus', programKey: 'krampus', label: 'KRAMPUS', kind: 'route', route: '/krampus', video: '/videos/portals/krampus.mp4', hue: '#ff5a5a' },
  { key: 'ice-dragon', programKey: 'ice-dragon', label: 'ICE DRAGON', kind: 'route', route: '/ice-dragon', video: '/videos/portals/ice-dragon.mp4', hue: '#7fd4ff' },
  { key: 'mall', programKey: 'hermes', label: 'MALL', kind: 'route', route: '/hermes', video: '/videos/portals/hermes.mp4', hue: '#f5c542' },
  { key: 'santas-workshop', programKey: 'santas-workshop', label: "SANTA'S WORKSHOP", kind: 'route', route: '/santas-workshop', video: null, hue: '#ff6b5e' },
  { key: 'ice-skating-rink', programKey: 'ice-skating-rink', label: 'ICE RINK', kind: 'route', route: '/ice-skating-rink', video: null, hue: '#bfefff' },
  { key: 'snowman-village', programKey: 'snowman-village', label: 'SNOWMAN VILLAGE', kind: 'route', route: '/snowman-village', video: null, hue: '#ffffff' },
  { key: 'northern-lights', programKey: 'northern-lights', label: 'NORTHERN LIGHTS', kind: 'route', route: '/northern-lights', video: null, hue: '#4dff88' },
  { key: 'christmas-market', programKey: 'christmas-market', label: 'CHRISTMAS MARKET', kind: 'route', route: '/christmas-market', video: null, hue: '#ffb347' },
  { key: 'sleigh-ride', programKey: 'sleigh-ride', label: 'SLEIGH RIDE', kind: 'route', route: '/sleigh-ride', video: null, hue: '#c9a7ff' },
  { key: 'candy-cane-village', programKey: 'candy-cane-village', label: 'CANDY CANE VILLAGE', kind: 'route', route: '/candy-cane-village', video: null, hue: '#ff5e8a' },
  { key: 'christmas-light-drive', programKey: 'christmas-light-drive', label: 'LIGHT DRIVE', kind: 'route', route: '/christmas-light-drive', video: null, hue: '#ffe066' },
];

/** Portal-menu videos owed (no file exists yet) — the next video batch.
 * One entry per portal without a video, by program key. */
export const WINTER_PORTAL_VIDEOS_OWED = [
  'snow-globe',
  'santas-workshop', 'ice-skating-rink', 'snowman-village',
  'northern-lights', 'christmas-market', 'sleigh-ride',
  'candy-cane-village', 'christmas-light-drive',
];

/** The portal-menu video URL for a program key, or null when it has none yet. */
export function faceVideoForProgram(programKey) {
  const portal = WINTER_PORTALS.find((p) => p.programKey === programKey);
  return portal ? portal.video : null;
}

/** One portal by key, or null. */
export function winterPortalByKey(key) {
  return WINTER_PORTALS.find((p) => p.key === key) || null;
}

// ---------------------------------------------------------------------------
// Snow: Christmas Eve + Christmas Day only, local date.
// ---------------------------------------------------------------------------

/** True on Dec 24 or Dec 25, local time — Christmas Eve + Christmas Day. */
export function isFortressSnowDay(date = new Date()) {
  return date.getMonth() === 11 && (date.getDate() === 24 || date.getDate() === 25);
}

/** Snowfall field: flakes, box size (world units), fall band. */
export const FORTRESS_SNOW_COUNT = 900;
export const FORTRESS_SNOW_BOX = Object.freeze({ w: 440, h: 90, d: 440 });
export const FORTRESS_SNOW_TOP_Y = 90;
export const FORTRESS_SNOW_BOTTOM_Y = -10;

// ---------------------------------------------------------------------------
// Seats: the thirteen nearest spires, nearest first.
// ---------------------------------------------------------------------------

/**
 * The thirteen portal seats, nearest first: [{ key, programKey, label,
 * kind, route, video, hue, spireIndex, spireDist, spireR, spireH,
 * spireX, spireZ, x, y, z, yaw }]. The seat stands on the ice plain
 * just outside its spire's base radius, on the radial line to the
 * centre; yaw faces the centre (the arch's +Z normal points at the
 * world centre after rotation.y = yaw).
 */
export function winterPortalSeats() {
  const { spires } = plutoLayout();
  const order = [...spires].sort((a, b) => a.dist - b.dist);
  return WINTER_PORTALS.map((portal, i) => {
    const spire = order[i];
    const seatDist = spire.dist - spire.r - WINTER_PORTAL_FACE_STANDOFF_M;
    const x = (spire.x / spire.dist) * seatDist;
    const z = (spire.z / spire.dist) * seatDist;
    return {
      ...portal,
      spireIndex: spire.i,
      spireDist: spire.dist,
      spireR: spire.r,
      spireH: spire.h,
      spireX: spire.x,
      spireZ: spire.z,
      x,
      y: ICE_Y,
      z,
      yaw: Math.atan2(-x, -z),
    };
  });
}

/**
 * The eight spires that are NOT portal mountains (every spire except
 * the thirteen nearest). They used to wear the full snow shells; since
 * Dec 2 ~03:17 every spire wears a snow peak cap instead (the caps
 * start 55% up, so the portal faces stay clear), and this partition
 * is kept for the layout tests + any future work that needs the
 * non-portal set on its own.
 */
export function winterFrostSpires() {
  const { spires } = plutoLayout();
  const portalSpires = new Set(winterPortalSeats().map((s) => s.spireIndex));
  return spires.filter((s) => !portalSpires.has(s.i));
}

/** The six near shards, which also wear frost. */
export function winterFrostShards() {
  return plutoLayout().shards;
}

// ---------------------------------------------------------------------------
// Travel.
// ---------------------------------------------------------------------------

/**
 * The yaw a walker landing in the middle of the crystals faces: toward
 * the mountain portal just used, so the way back stays in view. Walker
 * forward is (-sin yaw, -cos yaw).
 */
export function centerLandingYaw(seat) {
  return Math.atan2(-seat.x, -seat.z);
}

// ---------------------------------------------------------------------------
// The beam exit: the light column at the centre is the way back out.
// ---------------------------------------------------------------------------

/** Walk within this of the beacon axis and the trip reverses. */
export const BEAM_EXIT_R_M = 1.5;
/** The centre landing stands this far from the beam axis — outside the exit trigger. */
export const CENTER_LANDING_DIST_M = 4;
/** No beam exit this soon after a centre arrival (the landing must settle first). */
export const BEAM_EXIT_ARM_S = 3;
/** How far outside the mountain portal the beam exit lands (toward the centre). */
export const BEAM_EXIT_LANDING_STANDOFF_M = 3.5;

/**
 * Where a walker landing in the middle of the crystals stands: on the
 * radial line to the mountain portal just used, CENTER_LANDING_DIST_M
 * out from the beam axis, facing the beam — the beam is the way back
 * out, so it fills the view on arrival. Walker forward is
 * (-sin yaw, -cos yaw); facing the origin from (x, z) is yaw atan2(x, z).
 */
export function centerLandingSpot(seat) {
  const dist = Math.hypot(seat.x, seat.z);
  const x = (seat.x / dist) * CENTER_LANDING_DIST_M;
  const z = (seat.z / dist) * CENTER_LANDING_DIST_M;
  return { x, z, yaw: Math.atan2(x, z) };
}

/**
 * Wrap a yaw into (-π, π] so a π flip never drifts past the branch cut.
 * Used by the beam exit (Dec 3): the exit yaw is the seat yaw + π.
 */
export function normalizeYaw(yaw) {
  const twoPi = Math.PI * 2;
  let y = yaw % twoPi;
  if (y <= -Math.PI) y += twoPi;
  if (y > Math.PI) y -= twoPi;
  return y;
}

/**
 * Where the beam exit lands the walker: outside at the mountain portal
 * just used, BEAM_EXIT_LANDING_STANDOFF_M in front of the portal face
 * (toward the centre — clear of the 1.5 m portal trigger and clear of
 * the spire), facing 180° AWAY from the portal — out across the ice
 * toward the far mountains and the sea. Merlin, Dec 3: the exit used
 * to face the ring just stepped out of; now it faces away, so walking
 * forward leaves the portal behind. The landing spot is unchanged.
 * Walker forward is (-sin yaw, -cos yaw); facing away from the seat
 * from the landing is the seat's own yaw + π.
 */
export function fortressExitLanding(seat) {
  const dist = Math.hypot(seat.x, seat.z);
  const ux = seat.x / dist;
  const uz = seat.z / dist;
  return {
    x: seat.x - ux * BEAM_EXIT_LANDING_STANDOFF_M,
    z: seat.z - uz * BEAM_EXIT_LANDING_STANDOFF_M,
    yaw: normalizeYaw(seat.yaw + Math.PI),
  };
}

/** True while the walker stands close enough to the beam axis to exit. */
export function isWithinBeamExit(walkerX, walkerZ, radius = BEAM_EXIT_R_M) {
  return Math.hypot(walkerX, walkerZ) <= radius;
}

/** True while the walker stands close enough to a portal seat to travel. */
export function isWithinPortalTrigger(walkerX, walkerZ, seat, radius = WINTER_PORTAL_TRIGGER_R_M) {
  return Math.hypot(walkerX - seat.x, walkerZ - seat.z) <= radius;
}

// ---------------------------------------------------------------------------
// Route readiness: a portal whose route does not exist yet says so
// instead of travelling. Success sticks for the session; a miss is
// re-checked on the next approach, so a route that lands mid-session
// starts working with no code change.
// ---------------------------------------------------------------------------

const routeReadyCache = new Map();

/** Forget cached readiness (tests; a fresh session starts empty anyway). */
export function clearRouteReadyCache() {
  routeReadyCache.clear();
}

/**
 * True when `route` answers HEAD with 2xx. fetchFn is injectable for
 * tests; defaults to the global fetch. A timeout or a thrown fetch is
 * not ready — never a blind jump.
 */
export async function routeReady(route, fetchFn, timeoutMs = 2500) {
  if (routeReadyCache.get(route) === true) return true;
  const doFetch = fetchFn || (typeof fetch !== 'undefined' ? fetch : null);
  if (!doFetch) return false;
  try {
    let signal;
    let timer = null;
    if (typeof AbortController !== 'undefined') {
      const ctrl = new AbortController();
      signal = ctrl.signal;
      timer = setTimeout(() => ctrl.abort(), timeoutMs);
    }
    const res = await doFetch(route, { method: 'HEAD', signal });
    if (timer) clearTimeout(timer);
    const ok = !!res && !!res.ok;
    if (ok) routeReadyCache.set(route, true);
    return ok;
  } catch {
    return false;
  }
}
