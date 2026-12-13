// lib/solar/bases.js
// PER-SYSTEM VENUS PORT + STAR BASES + STAR HELIUM COLLECTION
// (Solar Suite Round 4, Merlin "Continue?" Dec 13, 2026; plan
// §8 star bases/helium, §11 per-system port + star bases +
// helium collection, §13 Round 4).
//
// Every system a user creates automatically spawns its own Venus
// port — the hub port's shape (arm, dome, two hab modules,
// platform, beacon) in the four dark blue metallic wraps, scaled
// to the system. The OWNER parks at the port; visitors park at
// the edge (Round 3 share landing — unchanged). Every created
// star gets a base: a station structure beside the star with a
// neon-edged walk-in portal (the Mars outpost / Blade Runner
// interior pattern — no tap door, no loading door) into the
// interior the user picked at birth.
//
// BASE INTERIOR MAPPING (plan §14 call 14 OPEN — PROPOSED,
// reversible, Merlin to correct): the 6 starter names now map to
// real built interiors. Five map to real ship-interior rooms
// (lib/ships/interiors.js — the room's own floor/wall wraps dress
// the base room; tests verify the room exists and its wraps are
// current catalog wraps). Mars Outpost maps to the Mars 2
// outpost habitat domes (a real built place with a walk-in
// portal); its dome-fabric surfaces are procedural
// (lib/mars2/textures.js), not catalog wraps, so the base room
// wears the Jupiter 1 crew-deck habitat set as a flagged
// stand-in. The mapping is data in one table — correcting it is
// a one-line change per interior, and saved systems keep the
// starter name they were born with.
//
// PORT ANCHOR (derived, flagged): the plan says the port sticks
// out of the system's Venus, but a user system has no Venus —
// the 9 archetypes carry no Venus, and planets orbit, so a port
// bolted to a planet would travel with it. Derived anchor: the
// port stands over the innermost ring at straight-ahead (-Z,
// the hub reference port's direction), raised above the planet
// plane so orbiting planets, ring bands and the star bases can
// never overlap it, arm pointing up, platform on top. If Merlin
// wants it on a planet, only portLayout() changes.
//
// STAR HELIUM COLLECTION (plan §14 call 15 OPEN — PROPOSED
// shape, reversible): a collector at each star's base. The star
// generates at STAR_HELIUM_PER_MIN (provisional numbers,
// UNCHANGED this round — plan §14 call 2). The collector mirrors
// the Jupiter 1 helium mines exactly: while the owner is away
// it accrues at 1/8th speed (lib/economy/offline-mining.js,
// the one offline law), while the owner is in the system view
// it accrues live at full rate, it never holds past its cap,
// and collecting banks whole helium into the backpack
// (materialItemFor('helium', …) — the Jupiter banking pattern),
// keeping the fractional remainder. Cap is DERIVED (flagged):
// one hour of the star's own live rate (60/60/120/120/240/300),
// the same shape as a mine's tier cap. Collection is OWNER-ONLY
// (derived, flagged): a visitor sees the port and bases and may
// enter a base interior, but cannot park at the port and cannot
// drain the owner's star. Accrual starts when the collector is
// built — at birth for new systems, at first load after this
// round for systems born earlier (ensureSystemStructures).
//
// Data model: backwards compatible, definition JSON only, no
// schema change. system.port and per-star star.base /
// star.helium are added by ensureSystemStructures() at birth
// and on every load (sanitizeSystems), so device and server
// systems born before Round 4 gain port + bases with no data
// loss. Pure, node-safe.

import { starById } from './stars.js';
import { RING_RADII } from './planets.js';
import { heliumFromStar } from '../ships/helium.js';
import { offlineAccrual } from '../economy/offline-mining.js';

/** Blueprint ids for the two house structures (proofed §7B). */
export const PORT_BLUEPRINT_ID = 'structure-venus-port';
export const BASE_BLUEPRINT_ID = 'structure-star-base';

/**
 * The port's four dark blue metallic wraps — the hub port's own
 * wrap plan (lib/ships/venus-port.js VENUS_PORT_WRAP_PLAN),
 * repeated as literals so the system scene stays light; tests
 * pin this list to the hub plan so the two can never drift.
 */
export const PORT_SURFACES = Object.freeze({
  arm: 'venus-port-arm',
  dome: 'venus-port-dome',
  hab: 'venus-port-hab',
  platform: 'venus-port-platform',
});

/** The neon portal frame every base wears (Blade Runner kit). */
export const BASE_PORTAL_WRAP = 'kit-portal-frame-neon';
/** The glowing portal face inside the frame (Blade Runner kit). */
export const BASE_PORTAL_FACE_WRAP = 'kit-portal-glow-face';

/**
 * The 6 starter interior names mapped to real interiors
 * (call 14 PROPOSED). `shipId`/`roomId` name the real
 * ship-interior room whose wraps dress the base; `source` is
 * the plain-words provenance shown to the user. Surfaces are
 * current catalog wraps (tests verify).
 */
export const BASE_INTERIOR_MAP = Object.freeze({
  'mars-outpost': Object.freeze({
    label: 'Mars Outpost',
    source: 'The Mars 2 outpost habitat domes',
    shipId: null, roomId: null, standIn: true,
    surfaces: Object.freeze({
      wall: 'jupiter1-crewdeck-hab',
      floor: 'jupiter1-station-deck',
      ceiling: 'jupiter1-crewdeck-roof',
    }),
  }),
  'earth-habitat': Object.freeze({
    label: 'Earth Habitat',
    source: 'Astraeus habitat ring — living quarters',
    shipId: 'astraeus', roomId: 'ring', standIn: false,
    surfaces: Object.freeze({
      wall: 'astraeus-ring-wall',
      floor: 'astraeus-ring-floor',
      ceiling: 'astraeus-ring-wall',
    }),
  }),
  observatory: Object.freeze({
    label: 'Observatory',
    source: 'Astraeus bow dome — observation deck',
    shipId: 'astraeus', roomId: 'dome', standIn: false,
    surfaces: Object.freeze({
      wall: 'astraeus-dome-wall',
      floor: 'astraeus-dome-floor',
      ceiling: 'astraeus-dome-wall',
    }),
  }),
  'command-deck': Object.freeze({
    label: 'Command Deck',
    source: 'Astraeus bridge',
    shipId: 'astraeus', roomId: 'bridge', standIn: false,
    surfaces: Object.freeze({
      wall: 'astraeus-bridge-wall',
      floor: 'astraeus-bridge-floor',
      ceiling: 'astraeus-bridge-wall',
    }),
  }),
  greenhouse: Object.freeze({
    label: 'Greenhouse',
    source: 'Placeus farm & botany deck',
    shipId: 'placeus', roomId: 'farm', standIn: false,
    surfaces: Object.freeze({
      wall: 'placeus-farm-wall',
      floor: 'placeus-farm-floor',
      ceiling: 'placeus-farm-wall',
    }),
  }),
  'hangar-bay': Object.freeze({
    label: 'Hangar Bay',
    source: 'Astraeus engineering + stores',
    shipId: 'astraeus', roomId: 'engineering', standIn: false,
    surfaces: Object.freeze({
      wall: 'astraeus-reactor-wall',
      floor: 'astraeus-engine-floor',
      ceiling: 'astraeus-reactor-wall',
    }),
  }),
});

/** The mapped interior for a starter name (falls back to Mars Outpost). */
export function baseInteriorFor(interiorId) {
  return BASE_INTERIOR_MAP[interiorId] || BASE_INTERIOR_MAP['mars-outpost'];
}

// ── Layout (derived positions, flagged in the header) ───────────

/** Port scale against the hub port's shape (derived). */
export const PORT_SCALE = 0.65;
/** Hub port local platform top (arm 70 + centre 2 + half 1.5). */
export const PORT_PLATFORM_TOP_LOCAL = 73.5;
/** Hub port platform radius, local units. */
export const PORT_PLATFORM_RADIUS_LOCAL = 26;
/** Base station footprint radius, scene units (derived). */
export const BASE_RADIUS = 16;
/** Base centre height above the planet plane (derived). */
export const BASE_HEIGHT = 48;
/** Clear gap between star surface and base centre line (derived). */
export const BASE_STAR_GAP = 30;

function starRadiusOf(star) {
  const def = starById(star && star.type) || starById('yellow');
  return def.radius;
}

/** The largest star radius in a system (30 when unknown). */
export function maxStarRadius(system) {
  const stars = (system && system.stars) || [];
  if (stars.length === 0) return 30;
  return Math.max(...stars.map(starRadiusOf));
}

/**
 * Where the per-system Venus port stands: over the innermost
 * ring at straight-ahead (-Z), raised above the planet plane by
 * the largest star's radius + 42 (derived), arm up, platform on
 * top. parkPosition is the owner's park spot on the platform.
 */
export function portLayout(system) {
  const anchor = {
    x: 0,
    y: maxStarRadius(system) + 42,
    z: -RING_RADII[0],
  };
  const platformTopY = anchor.y + PORT_PLATFORM_TOP_LOCAL * PORT_SCALE;
  return {
    anchor,
    scale: PORT_SCALE,
    platformRadius: PORT_PLATFORM_RADIUS_LOCAL * PORT_SCALE,
    platformTopY,
    parkPosition: { x: anchor.x, y: platformTopY + 6, z: anchor.z },
    lowestY: anchor.y,
  };
}

/**
 * Where one star's base stands: beside its star, outward from
 * the system centre (straight +Z for a single central star),
 * centre BASE_HEIGHT above the planet plane so planets and ring
 * bands pass underneath, never inside the star. The portal
 * faces outward; the collector spire rises from the dome.
 */
export function baseLayout(system, starIndex = 0) {
  const stars = (system && system.stars) || [];
  const star = stars[starIndex] || stars[0] || { type: 'yellow', offset: { x: 0, y: 0, z: 0 } };
  const offset = star.offset || { x: 0, y: 0, z: 0 };
  const len = Math.hypot(offset.x || 0, offset.z || 0);
  const dir = len > 0.001
    ? { x: (offset.x || 0) / len, z: (offset.z || 0) / len }
    : { x: 0, z: 1 };
  const reach = starRadiusOf(star) + BASE_STAR_GAP;
  const centre = {
    x: (offset.x || 0) + dir.x * reach,
    y: BASE_HEIGHT,
    z: (offset.z || 0) + dir.z * reach,
  };
  return {
    centre,
    dir,
    radius: BASE_RADIUS,
    lowestY: centre.y - 1.5,
    portalPosition: {
      x: centre.x + dir.x * BASE_RADIUS,
      y: centre.y + 4,
      z: centre.z + dir.z * BASE_RADIUS,
    },
    portalNormal: { x: dir.x, z: dir.z },
    collectorPosition: { x: centre.x, y: centre.y + 20, z: centre.z },
  };
}

/**
 * Clearance proof for the structures in one system: the port
 * and every base clear every star's surface, sit above the
 * planet plane's highest sphere + atmosphere shell, and clear
 * each other. Returns { ok, problems } in plain words — the
 * §7B proofing gate reads this.
 */
export function structureClearance(system) {
  const problems = [];
  const stars = (system && system.stars) || [];
  const planets = (system && system.planets) || [];
  const planetTop = planets.length
    ? Math.max(...planets.map((p) => (Number(p.radius) || 0) * 1.06))
    : 0;
  const port = portLayout(system);
  if (port.lowestY <= planetTop) {
    problems.push('The port hangs into the planet plane.');
  }
  const bases = stars.map((_, i) => baseLayout(system, i));
  bases.forEach((base, i) => {
    if (base.lowestY <= planetTop) {
      problems.push(`Base ${i + 1} hangs into the planet plane.`);
    }
  });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  stars.forEach((star, i) => {
    const centre = star.offset || { x: 0, y: 0, z: 0 };
    const r = starRadiusOf(star);
    if (dist(port.anchor, centre) <= r + 10) {
      problems.push(`The port touches star ${i + 1}.`);
    }
    bases.forEach((base, j) => {
      if (dist(base.centre, centre) <= r + BASE_RADIUS) {
        problems.push(`Base ${j + 1} touches star ${i + 1}.`);
      }
    });
  });
  bases.forEach((base, i) => {
    if (dist(base.centre, port.anchor) <= BASE_RADIUS + port.platformRadius) {
      problems.push(`Base ${i + 1} touches the port.`);
    }
    bases.forEach((other, j) => {
      if (j > i && dist(base.centre, other.centre) <= BASE_RADIUS * 2) {
        problems.push(`Base ${i + 1} touches base ${j + 1}.`);
      }
    });
  });
  return { ok: problems.length === 0, problems };
}

// ── Ensuring structures exist (backwards compatible) ────────────

/**
 * A system with its port and star bases guaranteed: systems
 * born before Round 4 (no port/base fields, device or server)
 * gain them here with no data loss; systems that already have
 * them pass through untouched (same object when nothing was
 * added, so load/merge identity is stable). Helium accrual
 * stamps start at nowMs — the collector is built when it first
 * appears.
 */
export function ensureSystemStructures(system, nowMs = Date.now()) {
  if (!system || typeof system !== 'object' || !Array.isArray(system.stars)) {
    return system;
  }
  let changed = false;
  let next = system;
  if (!next.port || typeof next.port !== 'object') {
    next = {
      ...next,
      port: { blueprintId: PORT_BLUEPRINT_ID, builtAtMs: nowMs },
    };
    changed = true;
  }
  const stars = next.stars.map((star) => {
    if (!star || typeof star !== 'object') return star;
    let s = star;
    if (!s.base || typeof s.base !== 'object') {
      s = {
        ...s,
        base: {
          blueprintId: BASE_BLUEPRINT_ID,
          interiorId: s.baseInterior || 'mars-outpost',
          builtAtMs: nowMs,
        },
      };
      changed = true;
    }
    if (!s.helium || typeof s.helium !== 'object'
      || !Number.isFinite(Number(s.helium.lastSeenMs))) {
      s = {
        ...s,
        helium: {
          accrued: Math.max(0, Number(s.helium && s.helium.accrued) || 0),
          lastSeenMs: nowMs,
        },
      };
      changed = true;
    }
    return s;
  });
  if (changed) next = { ...next, stars };
  return changed ? next : system;
}

// ── Star helium collection (call 15 PROPOSED shape) ─────────────

/** Collector cap: one hour of the star's live rate (DERIVED). */
export function starHeliumCap(starType) {
  return heliumFromStar(starType) * 60;
}

function starCollector(system, starIndex) {
  const stars = (system && system.stars) || [];
  const star = stars[starIndex];
  if (!star) return null;
  const rate = heliumFromStar(star.type);
  const cap = starHeliumCap(star.type);
  const held = star.helium && typeof star.helium === 'object' ? star.helium : {};
  return {
    star,
    rate,
    cap,
    accrued: Math.max(0, Number(held.accrued) || 0),
    lastSeenMs: Number.isFinite(Number(held.lastSeenMs)) ? Number(held.lastSeenMs) : null,
  };
}

/**
 * What one star's collector holds at nowMs, away-accrual
 * credited in the reading (1/8th speed, capped — the offline
 * law). Pure reading: nothing is stamped until credit/collect.
 * Returns { rate, cap, accrued, waiting } — waiting is the
 * whole helium a collect would bank right now.
 */
export function collectorState(system, starIndex = 0, nowMs = Date.now()) {
  const c = starCollector(system, starIndex);
  if (!c) return { rate: 0, cap: 0, accrued: 0, waiting: 0 };
  const credited = offlineAccrual({
    ratePerMin: c.rate,
    cap: c.cap,
    accrued: c.accrued,
    lastSeenMs: c.lastSeenMs === null ? nowMs : c.lastSeenMs,
    nowMs,
  });
  return {
    rate: c.rate,
    cap: c.cap,
    accrued: credited.accrued,
    waiting: Math.floor(credited.accrued),
  };
}

/** Whole helium waiting across every star in a system. */
export function systemHeliumWaiting(system, nowMs = Date.now()) {
  const stars = (system && system.stars) || [];
  return stars.reduce(
    (sum, _, i) => sum + collectorState(system, i, nowMs).waiting, 0,
  );
}

function mapStars(system, fn) {
  return { ...system, stars: system.stars.map(fn) };
}

/**
 * Credit away-accrual into the stored collectors and restart
 * their clocks at nowMs (the reopen stamp — the same span can
 * never pay twice). Returns a new system; the caller saves it.
 */
export function creditStarHelium(system, nowMs = Date.now()) {
  if (!system || !Array.isArray(system.stars)) return system;
  return mapStars(system, (star, i) => {
    const state = collectorState(system, i, nowMs);
    return {
      ...star,
      helium: { accrued: state.accrued, lastSeenMs: nowMs },
    };
  });
}

/**
 * Credit live accrual for time the owner spent in the system
 * view (full rate, capped) and restart the clocks. The view
 * calls this on collect and on close, never per frame.
 */
export function creditLiveHelium(system, elapsedMs, nowMs = Date.now()) {
  if (!system || !Array.isArray(system.stars)) return system;
  const minutes = Math.max(0, Number(elapsedMs) || 0) / 60000;
  return mapStars(system, (star, i) => {
    const c = starCollector(system, i);
    if (!c) return star;
    return {
      ...star,
      helium: {
        accrued: Math.min(c.cap, c.accrued + c.rate * minutes),
        lastSeenMs: nowMs,
      },
    };
  });
}

/**
 * Collect whole helium from one star's collector (starIndex)
 * or every star ('all'). Away-accrual is credited first; the
 * fractional remainder stays in the collector. Returns
 * { system, collected } — the caller banks `collected` into
 * the backpack and saves the system. Owner-only is enforced by
 * the caller (isSystemOwner); this stays pure arithmetic.
 */
export function collectStarHelium(system, starIndex = 'all', nowMs = Date.now()) {
  if (!system || !Array.isArray(system.stars)) {
    return { system, collected: 0 };
  }
  const credited = creditStarHelium(system, nowMs);
  let collected = 0;
  const next = mapStars(credited, (star, i) => {
    if (starIndex !== 'all' && i !== starIndex) return star;
    const held = Math.max(0, Number(star.helium.accrued) || 0);
    const whole = Math.floor(held);
    collected += whole;
    return {
      ...star,
      helium: { accrued: held - whole, lastSeenMs: nowMs },
    };
  });
  return { system: next, collected };
}

// ── Ownership ───────────────────────────────────────────────────

/**
 * True when the viewer owns this system: their callsign matches
 * the system's ownerId (birth stamps the callsign), or the
 * system sits in their own device store (device-born systems
 * and the account copy sync pulls down are the owner's).
 * Everyone else is a visitor: edge parking, no port park, no
 * helium collection (derived, flagged in the header).
 */
export function isSystemOwner(system, { callsign = null, deviceSystemIds = [] } = {}) {
  if (!system) return false;
  if (callsign && system.ownerId && system.ownerId === callsign) return true;
  return Array.isArray(deviceSystemIds) && deviceSystemIds.includes(system.id);
}
