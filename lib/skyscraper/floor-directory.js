// lib/skyscraper/floor-directory.js — main elevator law
// (Merlin Dec 25 2026): the planets are the floors. The
// FLOOR DIRECTORY shows exactly ONE god planet centred in
// a vertical carousel, god name below, the 9 sun-type
// graphics dissolve-fading behind it tinted with the god
// accent. Tapping the centred planet rides the elevator
// to that planet, arriving centre of its platform. On
// each tower floor the 24 god planets form an OMEGA along
// the front-wall edges seen exiting the elevator, with
// exactly ONE portal — to the directory-chosen planet —
// and no portal on the lobby side of the elevator.
//
// Pure + headless-testable; rendering lives in
// app/skyscraper/components/FloorDirectory.jsx (carousel)
// and TowerHall.jsx (omega + single portal).
import { GOD_SECTIONS, godSection, realmFloorByFloor } from './realm-floors.js';
import { sunForGodSection } from './realm-floor-graphics.js';
import { DIRECTORY, searchDirectory } from './tower-directory.js';
import {
  PLANET_PORTALS, planetDisplayName, planetHoldingRoute,
  planetPortalsForGod,
} from '../god-realms/planet-portals.js';

// One directory entry per god planet, hub order = god
// section order. `planet` is the exact surface the /hub
// hull wears (godPlanetSurface in lib/hub/wraps.js ->
// god-planet-<god>.jpg); `accent` is the god section
// accent; `sun` is that god's one of the 9 sun types.
export const DIRECTORY_PLANETS = Object.freeze(GOD_SECTIONS.map((s, index) => {
  const register = planetPortalsForGod(s.god);
  return Object.freeze({
    index,
    god: s.god,
    name: planetDisplayName(s.god),
    slug: s.god.toLowerCase(),
    accent: s.accent,
    domain: s.domain,
    planet: `/textures/god-planets/god-planet-${s.god.toLowerCase()}.jpg`,
    sun: sunForGodSection(s.god),
    realmRoute: register ? register.realmRoute : `/god-realm/${s.god.toLowerCase()}`,
    portalCount: register ? register.portals.length : 0,
  });
}));

export const DIRECTORY_PLANET_COUNT = DIRECTORY_PLANETS.length;

// Special destinations kept beside the 24 planet floors.
export const DIRECTORY_SPECIALS = Object.freeze([
  Object.freeze({ floor: 0, name: 'Ground', label: 'Arrival Plaza & Lobby' }),
  Object.freeze({ floor: 99, name: 'Eternal Flame', label: 'Eternal Flame · Floor 99' }),
  Object.freeze({ floor: 100, name: "Miles' Planet", label: "Miles' Planet · Floor 100" }),
]);

/** Roll the carousel by dir, wrapping last <-> first. */
export function rollCarousel(index, dir, count = DIRECTORY_PLANET_COUNT) {
  const n = Math.max(1, count);
  return (((index + dir) % n) + n) % n;
}

/** Carousel index for a god name (any case), or 0. */
export function carouselIndexForGod(god) {
  const i = DIRECTORY_PLANETS.findIndex(
    (p) => p.god.toLowerCase() === String(god || '').toLowerCase());
  return i >= 0 ? i : 0;
}

// A swipe is a roll, never a selection: a gesture that
// moved past the threshold rolls; only a near-still tap
// selects the centred planet.
export const SWIPE_THRESHOLD_PX = 42;
export function classifyGesture(dx, dy) {
  const adx = Math.abs(dx || 0);
  const ady = Math.abs(dy || 0);
  if (ady >= SWIPE_THRESHOLD_PX && ady >= adx) {
    return { kind: 'roll', dir: dy < 0 ? 1 : -1 };
  }
  if (adx >= SWIPE_THRESHOLD_PX) return { kind: 'roll', dir: dx < 0 ? 1 : -1 };
  return { kind: 'tap', dir: 0 };
}

/** Search every directory program. Each hit names the god
 *  planet holding it (Merlin's placements) so the carousel
 *  can roll there; unplaced programs stay directly
 *  reachable by GO — nothing becomes unreachable. */
export function searchPrograms(query, limit = 40) {
  const q = String(query || '').trim();
  if (!q) return [];
  const seen = new Set();
  const out = [];
  for (const entry of searchDirectory(q, 200)) {
    if (seen.has(entry.route)) continue;
    seen.add(entry.route);
    const holder = planetHoldingRoute(entry.route);
    out.push({
      name: entry.name,
      route: entry.route,
      type: entry.type || 'Program',
      god: holder ? holder.god : null,
      godName: holder ? holder.name : null,
      carouselIndex: holder ? carouselIndexForGod(holder.god) : null,
    });
    if (out.length >= limit) break;
  }
  // God-name search rolls straight to that planet.
  const godHit = DIRECTORY_PLANETS.find(
    (p) => p.god.toLowerCase().includes(q.toLowerCase())
      || p.name.toLowerCase().includes(q.toLowerCase()));
  if (godHit && !out.some((r) => r.god === godHit.god)) {
    out.unshift({
      name: `${godHit.name} planet`, route: godHit.realmRoute,
      type: 'God planet', god: godHit.god, godName: godHit.name,
      carouselIndex: godHit.index,
    });
  }
  return out;
}

export const DIRECTORY_PROGRAM_COUNT = DIRECTORY.length;

// ── Omega floors ─────────────────────────────────────────
// Front wall of a tower hall: z = -30 plane, x in
// [-32, 32], signage centred. The 24 god planets trace an
// omega (Ω) along the front-wall edges: two feet at the
// bottom corners, legs rising at the sides, crown arc
// across the top — circles aligning the wall edges, clear
// of the centred signage and of each other.
export const OMEGA_WALL = Object.freeze({ z: -28.6, halfWidth: 29, baseY: 2.2, topY: 24.5 });
export const OMEGA_PLANET_RADIUS = 1.55;
// Hub ratios (GodOrbitRings: SAT_RADIUS 135, accent ring
// 135+28.38, glow shell scale 1.04) — same planet, scaled.
export const OMEGA_RING_RATIO = (135 + 28.38) / 135;
export const OMEGA_GLOW_SCALE = 1.04;

/** Omega position for planet i of 24 on the front wall.
 *  Parametric omega: feet (t in [0,.12] and [.88,1]) sweep
 *  inward along the base, the rest traces the crown arc. */
export function omegaPoint(i, count = DIRECTORY_PLANET_COUNT) {
  const t = count <= 1 ? 0.5 : i / (count - 1);
  const { halfWidth, baseY, topY } = OMEGA_WALL;
  let x;
  let y;
  if (t < 0.12) {
    // Left foot: outer corner sweeping inward along base.
    const u = t / 0.12;
    x = -halfWidth + u * halfWidth * 0.34;
    y = baseY;
  } else if (t > 0.88) {
    // Right foot: inward point sweeping to outer corner.
    const u = (t - 0.88) / 0.12;
    x = halfWidth * 0.66 + u * halfWidth * 0.34;
    y = baseY;
  } else {
    // Crown: arc from left leg over the top to right leg.
    const u = (t - 0.12) / 0.76;
    const angle = Math.PI * (1 - u); // pi -> 0
    x = Math.cos(angle) * halfWidth * 0.86;
    y = baseY + 2.4 + Math.sin(angle) * (topY - baseY - 2.4);
  }
  return { x, y, z: OMEGA_WALL.z };
}

export function omegaLayout() {
  return DIRECTORY_PLANETS.map((p) => ({ ...p, ...omegaPoint(p.index) }));
}

// Exactly ONE portal on a floor, facing the elevator exit
// (arrival pose steps out at z=-8 facing -z): centred
// ahead at z=-20, never on the lobby side (+z).
export const CHOSEN_PORTAL_POS = Object.freeze({ x: 0, y: 3.6, z: -20 });

/** The single chosen-planet portal for a floor. When the
 *  directory choice is unknown (direct floor arrival) it
 *  defaults to the floor's own god section. */
export function chosenPlanetPortal(chosenGod, floorNum) {
  let god = chosenGod && planetPortalsForGod(chosenGod)
    ? planetPortalsForGod(chosenGod).god : null;
  if (!god) {
    const realm = realmFloorByFloor(floorNum);
    if (realm) god = realm.god;
    else if (floorNum >= 20 && floorNum <= 43) god = GOD_SECTIONS[floorNum - 20].god;
    else god = 'Orun';
  }
  const planet = DIRECTORY_PLANETS[carouselIndexForGod(god)];
  return {
    god: planet.god,
    accent: planet.accent,
    route: planet.realmRoute,
    label: `${planet.name.toUpperCase()} PLANET`,
    position: CHOSEN_PORTAL_POS,
    portalCount: planet.portalCount,
  };
}

export { PLANET_PORTALS, godSection };
