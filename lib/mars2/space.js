// lib/mars2/space.js — MARS 2 SPACE (Merlin, Nov 17, 2026).
//
// "If the moon and sun in the mars sky are not 3d spaces, then
// make space around mars 2 and make it a 3d space comparable to
// the hub." Verified: Mars 2's sun is a DayNightRig visual (core
// disc + glow at sunVec×380) and its red moon is a sky object at
// moonVec×380 — neither is a space. So this module is the space
// layer: the atmosphere's edge, the sun and the red moon as real
// 3D bodies positioned on the live sun/moon directions,
// approachable and enterable, and the star field.
//
// The hub parallel, kept: the hub sun is a real body you tap or
// fly through into /sun-base (lib/sun-base.js — the 1.4 s pull,
// the trigger just outside the surface); the hub Moon is a real
// walkable world at /moon. Mars 2's sun IS the same Sun, so its
// entry leads to the existing /sun-base — a second Mars-only
// interior for the same star would be a duplicate world. The red
// moon gets its own walkable world, /mars-moon (lib/mars2/moon.js).
//
// Pure: no DOM, no React, no THREE — node tests drive this module
// directly, including a full simulated flight (summon → climb
// through the atmosphere → space → fly to a body → trigger).

import {
  dayNightFor,
  dateMsForSolarTime,
  getDayNightPlace,
  fieldStars,
  starVector,
  FIELD_STAR_COUNT,
} from '../day-night.js';
import { MARS_MOON_RADIUS, MARS_MOON_TRIGGER_RADIUS } from './moon.js';
import { planetSeedFor } from '../planets/planet-seeds.js';
import { generateTerrainSeed } from '../world-engine/terrain-seed.js';
import { generateBiomeSeed, BIOME_PALETTES } from '../world-engine/biome-seed.js';
import { generateLifeSeed, FAUNA_ARCHETYPES, LIFE_FAUNA } from '../world-engine/life-seed.js';
import { carnivoreNicheFor } from '../planets/profiles.js';

// ── the atmosphere's edge ────────────────────────────────────────
// The air thins between 60 m and 150 m above the dunes: below 60
// the sky, fog and dome stars read exactly as they do on the
// ground; above 150 the sky is black, the fog is gone and the
// space star field owns the sky. Between them everything fades
// on the same smoothstep, so climbing reads as leaving the air —
// the ground falling away, the stars coming out — not a cut.
export const SPACE_ATMO_FLOOR_M = 60;
export const SPACE_ATMO_TOP_M = 150;

/**
 * How far out of the atmosphere an altitude is: 0 on the ground
 * (and everywhere below the floor), 1 in space (and everywhere
 * above the top), a smoothstep between. Non-finite altitude reads
 * 0 — never NaN into a material opacity.
 */
export function spaceFactorForAltitude(altitudeM) {
  const a = Number.isFinite(altitudeM) ? altitudeM : 0;
  const t = (a - SPACE_ATMO_FLOOR_M) / (SPACE_ATMO_TOP_M - SPACE_ATMO_FLOOR_M);
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// ── the sun as a body ────────────────────────────────────────────
// The sun sits on the live sun direction, past the rig's sky disc
// (380) so the two never fight for the same depth: the disc stays
// the bright core in front, the body is the world behind it. At
// 520 out a 50 m radius reads about the size the hub sun reads
// from the hub (67.5 at 662.5) — a sun, not a lamp. The trigger
// is the sun-base law (radius + 4): pressing into the body enters,
// a fly-by more than ~4 m off the surface does not.
export const MARS_SUN_BODY_DISTANCE_M = 520;
export const MARS_SUN_BODY_RADIUS_M = 50;
export const MARS_SUN_TRIGGER_RADIUS_M = MARS_SUN_BODY_RADIUS_M + 4;
// The hub pull stops 18 short of the sun's centre (lib/sun-base.js)
// — deep inside the glare, the screen full gold when the base
// opens. Same stop here: the pull is the same motion.
export const MARS_SUN_PULL_STOP_M = 18;

// ── the red moon as a body ───────────────────────────────────────
// The moon sits on the live moon direction, past the sky moon
// (380): a 14 m body at 480 — the same radius as the hub Moon's
// walkable world, so the destination is the size the walker will
// stand on. The trigger is the moon law (radius + 4.5 = 18.5,
// lib/moon.js): pressing into the body lands, a fly-by does not.
// The pull stops 4 short of the centre — 10 m inside the surface,
// the screen full red when the moon opens.
export const MARS_MOON_BODY_DISTANCE_M = 480;
export const MARS_MOON_BODY_RADIUS_M = MARS_MOON_RADIUS; // 14
export const MARS_MOON_TRIGGER_RADIUS_M = MARS_MOON_TRIGGER_RADIUS; // 18.5
export const MARS_MOON_PULL_STOP_M = 4;

// ── the star field ───────────────────────────────────────────────
// The field IS the shared sky law (lib/earth2/sky.js via
// lib/day-night.js): the same 700 seeded field stars Earth 2
// plots, positioned by the same real-star math — rendered as a
// full sphere around the camera instead of a sky dome, so space
// has stars in every direction, including below. Radius 600:
// inside the scene's 3000 far plane with room for the bodies
// (480/520) and the planets (680–850) between the ship and the
// stars.
export const SPACE_STAR_RADIUS_M = 600;
export const SPACE_STAR_COUNT = FIELD_STAR_COUNT; // 700

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// ── live body positions ──────────────────────────────────────────
// Where the sun and the red moon bodies sit right now, on the
// shared day/night law for the world's time (the page's TIME
// slider drives the same law the rig drives, so the bodies hang
// where the sky's sun and moon already do — the slider moves
// them, it does not strand them). Visibility follows the same
// law as the sky visuals: the sun body fades with the sun's own
// intensity (gone at night, like the rig's disc), the moon body
// with the night × illumination × altitude law the sky moon
// already wears (gone by day and at new moon).
export function spaceBodyPositions(timeOfDay, nowMs = Date.now()) {
  const place = getDayNightPlace();
  const dateMs = Number.isFinite(timeOfDay)
    ? dateMsForSolarTime(timeOfDay, place.lat, place.lon, nowMs)
    : nowMs;
  const dn = dayNightFor(dateMs, place.lat, place.lon);
  const sunVis = clamp01(dn.palette.sunIntensity / 0.9);
  const moonVis = dn.palette.night
    * clamp01(dn.moon.illum)
    * clamp01(dn.moon.altDeg / 20);
  return {
    sunPos: {
      x: dn.sunVec.x * MARS_SUN_BODY_DISTANCE_M,
      y: dn.sunVec.y * MARS_SUN_BODY_DISTANCE_M,
      z: dn.sunVec.z * MARS_SUN_BODY_DISTANCE_M,
    },
    moonPos: {
      x: dn.moonVec.x * MARS_MOON_BODY_DISTANCE_M,
      y: dn.moonVec.y * MARS_MOON_BODY_DISTANCE_M,
      z: dn.moonVec.z * MARS_MOON_BODY_DISTANCE_M,
    },
    sunVis,
    moonVis,
    sunColor: dn.palette.sunColor,
  };
}

// ── triggers ─────────────────────────────────────────────────────
/** True when a point is close enough to a body centre to count as flying into it. */
export function isTriggerPoint(pos, center, radius) {
  if (!pos || !center) return false;
  const dx = pos.x - center.x;
  const dy = pos.y - center.y;
  const dz = pos.z - center.z;
  return dx * dx + dy * dy + dz * dz <= radius * radius;
}

/** True when a camera point is close enough to the Mars sun body to count as passing through it. */
export function isMarsSunTriggerPoint(pos, positions) {
  if (!positions) return false;
  return isTriggerPoint(pos, positions.sunPos, MARS_SUN_TRIGGER_RADIUS_M);
}

/** True when a camera point is close enough to the red moon body to count as flying into it. */
export function isMarsMoonTriggerPoint(pos, positions) {
  if (!positions) return false;
  return isTriggerPoint(pos, positions.moonPos, MARS_MOON_TRIGGER_RADIUS_M);
}

// ── the pull ─────────────────────────────────────────────────────
// The entry pull (the hub Sun Base motion, lib/sun-base.js):
// from the approach point, straight at the body centre, stopping
// stopShort metres short of it — inside the glare / inside the
// surface, so the screen is full light when the destination
// opens. A from-point on the centre itself falls back to -Z, so
// the pull never divides by zero.
export function pullTargetFor(bodyPos, fromPos, stopShortM) {
  let dx = fromPos.x - bodyPos.x;
  let dy = fromPos.y - bodyPos.y;
  let dz = fromPos.z - bodyPos.z;
  const len = Math.hypot(dx, dy, dz);
  if (!(len > 1e-9)) {
    dx = 0;
    dy = 0;
    dz = -1;
  } else {
    dx /= len;
    dy /= len;
    dz /= len;
  }
  return {
    x: bodyPos.x + dx * stopShortM,
    y: bodyPos.y + dy * stopShortM,
    z: bodyPos.z + dz * stopShortM,
  };
}

// ── the star field's directions ──────────────────────────────────
// The shared field stars as unit directions in the sky frame,
// with their magnitudes (dimmer stars read dimmer). Cached by
// the minute: the real sky turns slowly, and a per-frame
// recompute would be 700 celestial conversions for a motion no
// eye can see in a minute. Same input → same output, so the
// field is identical for every visitor at the same moment.
let _starCacheKey = -1;
let _starCache = null;
export function spaceStarDirections(dateMs = Date.now(), lat = null, lon = null) {
  const place = lat === null || lon === null ? getDayNightPlace() : { lat, lon };
  const key = Math.floor((Number(dateMs) || 0) / 60000);
  if (_starCache && key === _starCacheKey) return _starCache;
  const out = fieldStars().map((star) => {
    const v = starVector(star, dateMs, place.lat, place.lon);
    return { x: v.x, y: v.y, z: v.z, mag: star.mag };
  });
  _starCacheKey = key;
  _starCache = out;
  return out;
}

// ── the solar system ─────────────────────────────────────────────
// From the orb, the planets of our solar system (Merlin, Nov 17,
// 2026 — redesigned: "From there they can see and explore each
// planet from our solar system"). Fixed positions in the space
// layer, spread around the sky so the orb always has somewhere
// to fly to, 680–850 m out — past the sun/moon bodies (480/520),
// inside the scene's 3000 far plane even after a long flight
// away from them. North is -Z, as on the red moon's Mars.
//
// Which are full destinations and which are visible bodies:
//   DESTINATIONS (a world already exists, so flying into the
//   body carries you there): Earth → /earth-2, Jupiter →
//   /jupiter-2, the Moon → /moon. The Sun → /sun-base and the red
//   moon → /mars-moon are destinations too (above). Mars itself
//   is the ground below — no separate body for it.
//   VISIBLE BODIES (no world exists for them, so there is
//   nowhere to land — approach and look, that is the visit):
//   Mercury, Venus, Saturn, Uranus, Neptune. A tap on one, or
//   flying into it, pulls the orb to a hover just off its
//   surface (the visit pull — see SOLAR_PLANET_VISIT_CLEARANCE_M)
//   instead of opening a world. Their spheres wear the shared
//   procedural planet textures (lib/planet-cgi/textures.js)
//   tinted to their colour, so they read as the planet even from
//   far off; Saturn carries its rings.
// Textures are by family + tint (the moon alone wears the photo):
// gasGiant bands for the giants, lunarRegolith craters for
// Mercury, earthLike for Earth. bandSoftness (0–1, gas giants
// only) pulls the bands toward their mean colour: Jupiter keeps
// its hard striping (0); Venus is a soft cream deck (0.85) and
// Uranus nearly featureless cyan (0.9); Neptune keeps soft
// bands (0.55); Saturn's gold bands soften a little (0.35).
export const SOLAR_PLANETS = [
  { key: 'earth', name: 'Earth', azDeg: 40, elDeg: 18, distanceM: 750, radiusM: 22, family: 'earthLike', tint: '#ffffff', photo: false, route: '/earth-2', rings: false },
  { key: 'moon', name: 'Moon', azDeg: 55, elDeg: 24, distanceM: 720, radiusM: 8, family: null, tint: '#ffffff', photo: true, route: '/moon', rings: false },
  { key: 'jupiter', name: 'Jupiter', azDeg: 140, elDeg: 25, distanceM: 850, radiusM: 45, family: 'gasGiant', tint: '#e8c9a0', photo: false, route: '/jupiter-2', rings: false },
  { key: 'venus', name: 'Venus', azDeg: 220, elDeg: 12, distanceM: 700, radiusM: 16, family: 'gasGiant', tint: '#e8d5a0', photo: false, route: null, rings: false, bandSoftness: 0.85 },
  { key: 'mercury', name: 'Mercury', azDeg: 280, elDeg: 10, distanceM: 680, radiusM: 10, family: 'lunarRegolith', tint: '#9a8d80', photo: false, route: null, rings: false },
  { key: 'saturn', name: 'Saturn', azDeg: 320, elDeg: 30, distanceM: 850, radiusM: 38, family: 'gasGiant', tint: '#e8d8a8', photo: false, route: null, rings: true, bandSoftness: 0.35 },
  { key: 'uranus', name: 'Uranus', azDeg: 180, elDeg: 35, distanceM: 800, radiusM: 20, family: 'gasGiant', tint: '#a8d8d8', photo: false, route: null, rings: false, bandSoftness: 0.9 },
  { key: 'neptune', name: 'Neptune', azDeg: 90, elDeg: 8, distanceM: 820, radiusM: 19, family: 'gasGiant', tint: '#5a7de8', photo: false, route: null, rings: false, bandSoftness: 0.55 },
];

/** A planet's position in the space layer, from its azimuth / elevation / distance. */
export function solarPlanetPosition(planet) {
  const az = (planet.azDeg * Math.PI) / 180;
  const el = (planet.elDeg * Math.PI) / 180;
  const d = planet.distanceM;
  return {
    x: d * Math.cos(el) * Math.sin(az),
    y: d * Math.sin(el),
    z: -d * Math.cos(el) * Math.cos(az),
  };
}

/** Every solar-system planet with its computed position. */
export function solarPlanetPositions() {
  return SOLAR_PLANETS.map((p) => ({
    ...p,
    pos: solarPlanetPosition(p),
  }));
}

/** Fly-into trigger for a destination planet: radius + 4 — the sun law. */
export function solarPlanetTriggerRadiusM(planet) {
  return planet.radiusM + 4;
}

/** True when a point is close enough to a destination planet to count as flying into it. */
export function isSolarPlanetTriggerPoint(pos, planet) {
  if (!pos || !planet) return false;
  return isTriggerPoint(pos, solarPlanetPosition(planet), solarPlanetTriggerRadiusM(planet));
}

/** The pull stops 4 short of a planet's centre — inside the surface, the screen full planet when the destination opens. */
export const SOLAR_PLANET_PULL_STOP_M = 4;

/**
 * A visit pull (tap / fly into a world-less planet) stops this
 * far past the planet's surface — radius + clearance — so the
 * orb hovers just off the surface facing it, outside the
 * fly-into trigger (radius + 4), so the hover does not
 * immediately re-fire the pull.
 */
export const SOLAR_PLANET_VISIT_CLEARANCE_M = 8;

/**
 * Keep the orb out of a visible-only planet: if a point is inside
 * the planet (plus a margin for the orb's own radius), push it
 * back out to the surface along the radial. A collider, not a
 * wall — the orb slides around the body and keeps flying; it
 * only ever stops the camera clipping through a solid planet.
 * Destination planets never need this: their pull fires first.
 */
export function planetPushOut(pos, planet, marginM = 2.5) {
  const c = solarPlanetPosition(planet);
  const dx = pos.x - c.x;
  const dy = pos.y - c.y;
  const dz = pos.z - c.z;
  const min = planet.radiusM + marginM;
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-9) {
    // Dead centre: no radial to follow — step out along +X.
    return { x: c.x + min, y: c.y, z: c.z };
  }
  if (len >= min) return { x: pos.x, y: pos.y, z: pos.z };
  const s = min / len;
  return { x: c.x + dx * s, y: c.y + dy * s, z: c.z + dz * s };
}

// ── the hostile / peaceful split ────────────────────────────────────
// HOSTILE archetypes approach/attack; PEACEFUL ones flee/graze/wander.
// The split is the life-seed vocabulary, not a new taxonomy: stalker
// is the predator, mimic the camouflaged ambusher, leviathan the
// massive slow titan. No dinosaurs anywhere — the life-seed fauna
// archetypes contain none, and this mapping adds none.
export const HOSTILE_FAUNA_ARCHETYPES = ['stalker', 'mimic', 'leviathan'];
export const PEACEFUL_FAUNA_ARCHETYPES = ['grazer', 'flyer', 'swarmer', 'burrower', 'drifter', 'darter', 'weaver'];

/** True when a fauna archetype is a hostile one (approach/attack). */
export function isHostileArchetype(archetype) {
  return HOSTILE_FAUNA_ARCHETYPES.includes(archetype);
}

/** True when a fauna archetype is a peaceful one (flee/graze/wander). */
export function isPeacefulArchetype(archetype) {
  return PEACEFUL_FAUNA_ARCHETYPES.includes(archetype);
}

// ── seeded planets (Part 3) ────────────────────────────────────────
/**
 * One solar-system planet with its seed-grown fields attached: the
 * registry seed + lifeType, and the terrain, biome and life seeds
 * derived from it by the world-engine generators. A planet with no
 * registry entry (the Moon) carries seed: null and NO derived fields.
 * Deterministic: the same seed always grows the same fields.
 */
export function seededSolarPlanet(planet) {
  const entry = planetSeedFor(planet.key);
  if (!entry) return { ...planet, seed: null };
  return {
    ...planet,
    seed: entry.seed,
    lifeType: entry.lifeType,
    terrainSeed: generateTerrainSeed(entry.seed),
    biomeSeed: generateBiomeSeed(entry.seed),
    lifeSeed: generateLifeSeed(entry.seed, entry.lifeType),
  };
}

/** Every solar-system planet with its seed-grown fields attached. */
export function seededSolarPlanets() {
  return SOLAR_PLANETS.map(seededSolarPlanet);
}

// ── deterministic value noise (Part 3) ─────────────────────────────
// Local copies of the house seed hashing (xmur3 + mulberry32) and the
// value-noise field lib/world-engine/world-builder.js renders with —
// the same math, so the orb planets wear the same terrain language
// the world engine grows. Kept local so this module stays
// dependency-free apart from the seed generators above.
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 + u * (c100 - c000), x10 = c010 + u * (c110 - c010);
  const x01 = c001 + u * (c101 - c001), x11 = c011 + u * (c111 - c011);
  const y0 = x00 + v * (x10 - x00), y1 = x01 + v * (x11 - x01);
  return y0 + w * (y1 - y0); // 0..1
}

function fbm(x, y, z, w = [0.6, 0.28, 0.12]) {
  return noise3(x, y, z) * w[0] + noise3(x * 2.1, y * 2.1, z * 2.1) * w[1] + noise3(x * 4.3, y * 4.3, z * 4.3) * w[2];
}

/** A lat/lon on a sphere as a unit direction (world-builder's law). */
export function latLonToVec(lat, lon) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = (lon * Math.PI) / 180;
  return {
    x: Math.sin(phi) * Math.cos(theta),
    y: Math.cos(phi),
    z: Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * The seeded terrain relief at a unit direction, in metres: the
 * terrainSeed's fbm field (offsets/freq/weights/ridgeMix) evaluated
 * at the direction, centred on zero and scaled to a small fraction
 * of the planet's radius (±5%) so the silhouette stays the planet.
 * Same seed + same direction → same offset, always.
 */
export function planetVertexDisplacement(noise, dir, radiusM) {
  if (!noise || !dir || !Number.isFinite(radiusM)) return 0;
  const h = fbm(
    dir.x * noise.freq + noise.offsetX,
    dir.y * noise.freq + noise.offsetY,
    dir.z * noise.freq + noise.offsetZ,
    [noise.weightLow, noise.weightMid, noise.weightHigh],
  );
  const ridged = 1 - Math.abs(2 * h - 1);
  const v = h * (1 - noise.ridgeMix) + ridged * noise.ridgeMix; // 0..1
  return (v - 0.5) * 2 * radiusM * 0.05;
}

// A biome zone's weight at a surface direction: 1 inside the zone's
// heart, fading smoothly to 0 at its rim (world-builder's law —
// inner 0.35r → outer r, never a hard line).
export function biomeZoneWeight(dir, center, radiusRad) {
  const cos = Math.max(-1, Math.min(1, dir.x * center.x + dir.y * center.y + dir.z * center.z));
  const theta = Math.acos(cos);
  const inner = radiusRad * 0.35;
  const outer = radiusRad;
  if (theta <= inner) return 1;
  if (theta >= outer) return 0;
  const t = (theta - inner) / (outer - inner);
  return 1 - t * t * (3 - 2 * t);
}

function hexToRgb(hex) {
  const h = String(hex || '#ffffff').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [255, 255, 255];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb) {
  const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`;
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const lig = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) { r = c; g = x; } else if (hue < 120) { r = x; g = c; }
  else if (hue < 180) { g = c; b = x; } else if (hue < 240) { g = x; b = c; }
  else if (hue < 300) { r = x; b = c; } else { r = c; b = x; }
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/**
 * The biome-tinted ground colour at a unit direction: the planet's
 * base tint blended toward each overlapping zone's fixed ground
 * palette colour by that zone's smooth weight × density. Unseeded
 * (no biomeSeed) returns the base tint untouched — the Moon's photo
 * is never tinted this way.
 */
export function planetBiomeColor(biomeSeed, dir, baseHex) {
  if (!biomeSeed || !Array.isArray(biomeSeed.zones) || !dir) return baseHex;
  let rgb = hexToRgb(baseHex);
  for (const zone of biomeSeed.zones) {
    const palette = BIOME_PALETTES[zone.kind];
    if (!palette) continue;
    if (!Number.isFinite(zone.lat) || !Number.isFinite(zone.lon)
      || !Number.isFinite(zone.radiusDeg) || !Number.isFinite(zone.density)) continue;
    const center = latLonToVec(zone.lat, zone.lon);
    const w = biomeZoneWeight(dir, center, (zone.radiusDeg * Math.PI) / 180) * zone.density;
    if (w <= 0) continue;
    const ground = hexToRgb(palette.ground);
    const k = Math.min(1, w * 0.85);
    rgb = rgb.map((c, i) => c + (ground[i] - c) * k);
  }
  return rgbToHex(rgb);
}

/**
 * A seed feature's point on a seeded planet's displaced surface, in
 * planet-local metres: the feature's lat/lon direction at
 * radiusM + the seeded relief there. Unseeded planets have no
 * features — returns the plain surface point.
 */
export function featureSurfacePoint(planet, feature) {
  const dir = latLonToVec(feature.lat, feature.lon);
  const r = planet.radiusM
    + (planet.terrainSeed ? planetVertexDisplacement(planet.terrainSeed.noise, dir, planet.radiusM) : 0);
  return { x: dir.x * r, y: dir.y * r, z: dir.z * r };
}

// ── creatures (Part 4) ─────────────────────────────────────────────
// One creature per life-seed fauna archetype on each seeded planet,
// placed at a seeded lat/lon from the planet's OWN stream
// (`creatures:<seed>`) so positions are stable per planet and never
// disturb the terrain/biome/life streams. Every seeded planet ends
// up with at least one hostile AND at least one peaceful creature:
// if the life-seed draw yields only one side, the missing side is
// filled from the life type's full LIFE_FAUNA pool (still
// seed-derived, still that planet's life type); if the pool itself
// has no hostile archetype (Jupiter's aerial-plankton pool is all
// peaceful), the hostile comes from the planet profile's carnivore
// niche — "Apex Storm Hunter" on Jupiter — still planet-specific.
// Unknown archetypes are filtered out, never rendered: Mercury's
// life seed can grow a 'glow-moss' fauna entry, which is a FLORA
// kind that strayed into LIFE_FAUNA['radiotroph'] (a pre-existing
// life-seed.js quirk; life-seed.js is read-only in this round).

function archetypeLabel(archetype) {
  return String(archetype).charAt(0).toUpperCase() + String(archetype).slice(1);
}

/**
 * The creatures on a planet, by planet key: [{ archetype, hostile,
 * name, lat, lon, size, color, accent, speed, social, count,
 * source }]. source is 'life-seed' for the drawn fauna,
 * 'pool-fallback' for a missing side filled from the life type's
 * full pool, or 'carnivore-niche' for Jupiter's profile-named
 * hostile. Unseeded planets (the Moon) have no creatures: [].
 */
export function planetCreatures(planetKey) {
  const base = SOLAR_PLANETS.find((p) => p.key === planetKey);
  if (!base) return [];
  const planet = seededSolarPlanet(base);
  if (!planet.seed || !planet.lifeSeed) return [];
  const rng = mulberry32(xmur3(`creatures:${planet.seed}`)());
  const range = (min, max) => min + rng() * (max - min);
  const int = (min, max) => Math.floor(range(min, max + 1));
  const round2 = (n) => Math.round(n * 100) / 100;
  const place = () => ({
    lat: round2(-65 + rng() * 130),
    lon: round2(-180 + rng() * 360),
  });
  const creatures = [];
  for (const f of planet.lifeSeed.fauna) {
    if (!FAUNA_ARCHETYPES.includes(f.archetype)) continue;
    creatures.push({
      archetype: f.archetype,
      hostile: isHostileArchetype(f.archetype),
      name: archetypeLabel(f.archetype),
      ...place(),
      size: f.size,
      color: f.color,
      accent: f.accent,
      speed: f.speed,
      social: f.social,
      count: f.count,
      source: 'life-seed',
    });
  }
  const pool = LIFE_FAUNA[planet.lifeType] || LIFE_FAUNA['terran-biosphere'];
  const ensureSide = (wantHostile) => {
    if (wantHostile ? creatures.some((c) => c.hostile) : creatures.some((c) => !c.hostile)) return;
    const side = pool.filter((a) => FAUNA_ARCHETYPES.includes(a)
      && (wantHostile ? isHostileArchetype(a) : isPeacefulArchetype(a)));
    const archetype = side.find((a) => !creatures.some((c) => c.archetype === a)) || side[0];
    if (archetype) {
      creatures.push({
        archetype,
        hostile: wantHostile,
        name: archetypeLabel(archetype),
        ...place(),
        size: round2(range(0.8, 1.8)),
        color: hslToHex(range(0, 360), range(50, 85), range(35, 60)),
        accent: hslToHex(range(0, 360), 80, 60),
        speed: round2(range(0.2, 2.0)),
        social: 'solitary',
        count: int(4, 12),
        source: 'pool-fallback',
      });
      return;
    }
    // No hostile archetype in this life type's pool at all: the
    // hostile comes from the planet profile's carnivore niche.
    if (wantHostile) {
      creatures.push({
        archetype: 'stalker',
        hostile: true,
        name: carnivoreNicheFor(planet.lifeType),
        ...place(),
        size: round2(range(1.2, 2.0)),
        color: hslToHex(range(0, 360), range(50, 85), range(35, 60)),
        accent: '#ff5a1f',
        speed: round2(range(0.8, 2.0)),
        social: 'solitary',
        count: int(4, 8),
        source: 'carnivore-niche',
      });
    }
  };
  ensureSide(true);
  ensureSide(false);
  return creatures;
}
