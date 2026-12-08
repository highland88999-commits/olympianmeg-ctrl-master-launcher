// lib/ships/glow.js — SHIP + PORT GLOW, and ship interior lighting
// (Venus Port round, Merlin Dec 8, 2026 — "make the ship exteriors
// glow and the Venus port too, and make sure the interior has
// lighting as well").
//
// Pure, node-safe: the components and the tests share these
// numbers. No three.js here — only colours, intensities and
// distances.
//
// THE RULE (Merlin's brief): the wrap is the surface, the glow is
// the light. Exterior glow is EMISSIVE on the wrapped materials —
// emissiveMap is the wrap texture itself, so the wrap's own
// colours glow through the ship's tint, at a low intensity that
// never washes the graphic out. The ships' existing glow parts
// (Astraeus orange reactor + blue flame, Ixion blue track,
// Placeus warm jets + gold discs) are untouched — the hull glow
// sits with them, it does not replace them. Real point lights are
// NOT added per docked ship: each ship already carries two (its
// glow parts spill onto the dock), and the port carries its own
// two (gold beacon + cool blue platform light).
//
// INTERIORS follow the Blade Runner interiors rule: emissive
// materials where they read, limited real lights with distance
// gating. Each room already carries one warm point light (reach =
// room width + 8, so it never lights the next room); this round
// adds the two things that were dark — a dim warm ambient over
// the whole mounted scene (one light, lifts the black floor
// everywhere) and one small light per stair ramp (the ramps had
// no light of their own). Console glass screens stay clear until
// pressed: ShipConsole is untouched, nothing lights a screen as
// if it were on.
//
// HONEST COUNT (vs the Blade Runner ≤6 active point lights per
// interior): ship interiors carry one light per room, so Astraeus
// 7, Ixion 10, Placeus 6 — plus 0/1/3 stair lights. That is over
// 6 for Astraeus and Ixion. It stays because only ONE interior is
// ever mounted at a time, every light's reach is room-sized, and
// the pocket sits 3000 m from the hub (the hub's own pools gate
// off by walker distance while the walker is inside). A
// walker-gated light pool (≤6 active, by room) is the follow-up
// if the phone struggles — it is NOT built here.

import { shipInteriorRooms, shipInterior } from './interiors.js';

/** Exterior hull glow per ship: the tint the wrapped hull
 *  materials emit, and how hard. The tint suits the ship —
 *  Astraeus warm amber-orange (its reactor), Ixion track blue,
 *  Placeus warm gold (its discs and jets). */
export const SHIP_EXTERIOR_GLOW = Object.freeze({
  astraeus: Object.freeze({ emissive: '#ff8c42', emissiveIntensity: 0.3 }),
  ixion: Object.freeze({ emissive: '#5a8cff', emissiveIntensity: 0.3 }),
  placeus: Object.freeze({ emissive: '#ffc46b', emissiveIntensity: 0.3 }),
});

/** The Ixion ring-deck's gold trim line glows gold, not blue —
 *  the one surface that takes a different tint from its ship. */
export const IXION_RING_DECK_GLOW = Object.freeze({
  emissive: '#c9a227',
  emissiveIntensity: 0.3,
});

/** Venus Port glow: cool steel blue on the dark blue metallic
 *  wraps — it sits with the gold beacon (complementary), it does
 *  not fight it. The beacon stays gold and stays a light. */
export const PORT_GLOW = Object.freeze({
  emissive: '#3f6fb8',
  emissiveIntensity: 0.6,
});

/** The port's cool blue platform light: one light, above the pad,
 *  so a spawned ship and the platform read lit. Reach 80 covers
 *  the platform (r26) and the dock arm; it does not reach the
 *  dock row (the docked ships carry their own lights). */
export const PORT_PLATFORM_LIGHT = Object.freeze({
  color: '#7fb2ff',
  intensity: 1.0,
  distance: 80,
});

/** Ship interior lighting. */
export const INTERIOR_LIGHTING = Object.freeze({
  /** Dim warm ambient over the whole mounted scene — one light. */
  ambient: Object.freeze({ color: '#ffe8c8', intensity: 0.35 }),
  /** One warm light per room (already there; this round raises it
   *  from 0.4 so big-room corners read). Reach = room width + this. */
  room: Object.freeze({ color: '#ffd9a0', intensity: 0.6, distanceExtra: 8 }),
  /** One small warm light per stair ramp (new this round — the
   *  ramps had no light of their own). */
  stair: Object.freeze({ color: '#ffd9a0', intensity: 0.5, distance: 10 }),
});

/**
 * BOOSTER FLOW — the signature moving exterior graphics
 * (Venus Port round, Merlin Dec 8 ~05:59: just the most
 * important ones move). The pattern is the Fortress of
 * Solitude beacon (lib/fortress/blue-light.js): the graphic
 * IS the light (emissiveMap = the wrap), and its texture
 * offset scrolls along the flow axis at a steady rate,
 * wrapping mod 1, so the graphic travels WITH the light,
 * streaming outward from the nozzle — the way the Fortress
 * beam's streaks fall like power from the sky. The scroll is
 * dt-based (frame-rate independent) and runs in the ship
 * component's useFrame, like the mall floor drift
 * (lib/mall/wraps.js scrollTexture + MALL_FLOOR_DRIFT).
 *
 * SIGN — read off the geometry, not guessed:
 *  - Cone (exhaust, jet-glow): the tip points aft (+x after
 *    the -90 deg Z rotation); v=1 is the tip, v=0 the nozzle.
 *    Flame streams nozzle -> tip (toward HIGHER v), so
 *    offset.y FALLS (rate negative) — the same sign rule as
 *    the mall floor's negative drift (pattern moves toward
 *    +V when offset falls).
 *  - Cylinder (reactor core): v=1 is the forward end, v=0
 *    the aft end (the +90 deg Z rotation puts +Y forward).
 *    The core feeds the engines aft, toward LOWER v, so
 *    offset.y RISES (rate positive), a slow churn.
 *  - Torus (Ixion track): u runs around the ring the same
 *    way the pods orbit (POD_ORBIT_DIRECTION = -1, angle
 *    falling). The track must flow WITH the pods, toward
 *    LOWER u, so offset.x RISES (rate positive). The rate
 *    matches the pod orbit exactly (0.35 rad/s / 2PI = one
 *    pattern lap per pod orbit, ~18 s) — the graphic and the
 *    pods travel together, never against each other.
 *
 * Everything else stays STILL (the safe default): hull
 * plating, gold discs, pod/hall metal, ring-deck metal, the
 * bow ring — metal does not flow. The port wraps stay still
 * (dark blue metal, no flow graphic of its own).
 */
export const BOOSTER_FLOW = Object.freeze({
  'astraeus-exhaust': Object.freeze({ axis: 'y', rate: -0.5 }),
  'astraeus-reactor-core': Object.freeze({ axis: 'y', rate: 0.15 }),
  'ixion-track': Object.freeze({ axis: 'x', rate: 0.056 }),
  'placeus-jet-glow': Object.freeze({ axis: 'y', rate: -0.5 }),
});

/** Scroll one booster texture along its flow axis by rate *
 *  dt, wrapping mod 1 so the stream loops forever (the
 *  Fortress scrollBlueLight shape). `tex` is a THREE texture
 *  (or a { offset: { x, y } } stub in node tests). */
// True modulo into [0, 1): JS % keeps the sign, so a negative
// offset would stay negative instead of wrapping (a flame scrolling
// aft past 0 must come back at 1, not sink below 0).
function mod1(v) { return ((v % 1) + 1) % 1; }

export function scrollFlowTexture(tex, dt, flow) {
  if (!tex || !tex.offset || !flow || !dt) return;
  if (flow.axis === 'x') {
    tex.offset.x = mod1(tex.offset.x + flow.rate * dt);
  } else {
    tex.offset.y = mod1(tex.offset.y + flow.rate * dt);
  }
}

/** Point lights a mounted ship interior carries: one per room
 *  plus one per stair ramp (ambient is not a point light). */
export function shipInteriorPointLightCount(shipId) {
  const interior = shipInterior(shipId);
  if (!interior) return 0;
  return shipInteriorRooms(shipId).length + (interior.stairs || []).length;
}

/**
 * PLANET GLOW — every planet in the hub glows (Venus Port Glow
 * round, Merlin Dec 8 ~07:19–07:21: the port itself, then Venus,
 * then ALL the planets). Earth, Mars and the Sun already glow —
 * Earth has its blue atmosphere shell (components/NexusEarth.jsx),
 * Mars has its orange-red shell (components/HomeScene.jsx
 * MarsBackground), the Sun has its radial halo + light
 * (SunBackground) — so this section covers the nine PLANETS
 * entries (components/HomeScene.jsx PlanetBody) plus the
 * user-forged planets, which fall back to their seed colour.
 *
 * HOW IT WORKS: each planet wears an atmosphere shell — a sphere
 * scaled slightly larger than the planet (PLANET_GLOW_SHELL_SCALE),
 * BackSide, additive blending, transparent, depthWrite off — the
 * Mars atmosphere pattern (HomeScene.jsx MarsBackground). The
 * shell's colour is the planet's own glow tint (the `glow` field
 * on its PLANETS entry in lib/god-orbits.js); user-forged planets
 * fall back to their seed-derived `color`. The glow suits the
 * planet, it does not fight it — a soft halo, brighter at the
 * limb, never washing the surface out.
 *
 * COLOURS (one per planet, chosen to suit it — recorded here so
 * the tests can pin them; the PLANETS table in lib/god-orbits.js
 * carries the same values as the `glow` field):
 *  jupiter  #d8b98a — amber/cream bands
 *  saturn   #e8d8a8 — pale gold
 *  neptune  #4a7dd8 — deep blue
 *  uranus   #8fd8d8 — pale cyan
 *  venus    #e8c88a — warm cream/gold
 *  tempest  #8a7fd8 — storm violet (obsidian storm world)
 *  vesta    #a89888 — warm grey rock
 *  mercury  #9a8f85 — grey-brown rock
 *  miles-vault #3a8a92 — teal (surface is #14343a)
 */
export const PLANET_GLOW_SHELL_SCALE = 1.04;

/** The glow tint per hub planet (mirrors the `glow` field on the
 *  PLANETS entries in lib/god-orbits.js — single source is the
 *  table; this map exists so node tests can pin the colours
 *  without importing the whole orbit table). */
export const PLANET_GLOW = Object.freeze({
  jupiter: '#d8b98a',
  saturn: '#e8d8a8',
  neptune: '#4a7dd8',
  uranus: '#8fd8d8',
  venus: '#e8c88a',
  tempest: '#8a7fd8',
  vesta: '#a89888',
  mercury: '#9a8f85',
  'miles-vault': '#3a8a92',
});

/**
 * PLANET SURFACE EMISSIVE (Merlin Dec 8 ~08:38: make all planets
 * light sources so their textures can be seen from a distance):
 * the planet surface material emits its own texture (emissiveMap =
 * the texture, emissive white so the texture reads true) at this
 * intensity, so a planet never goes black far from the sun light.
 * Emissive, NOT a real light per planet — a dozen point lights
 * would blow the light budget and hurt his phone (the Blade
 * Runner <=6 real-light rule). Matches PORT_GLOW.emissiveIntensity
 * (0.6) — one number to tune, pinned by tests.
 */
export const PLANET_SURFACE_EMISSIVE_INTENSITY = 0.6;

/**
 * VENUS RAINBOW RING (Merlin Dec 8 ~07:19): a miniature rainbow
 * ring around Venus, like Saturn's rings but miniature and
 * rainbow. Thin and delicate (inner 44, outer 56 on a radius-34
 * planet — a 12-unit band, 1.29x to 1.65x the radius, vs Saturn's
 * 1.3x to 2.2x), subtle (opacity 0.65, a basic material so it
 * reads as light, not lit metal), and it never overwhelms the
 * planet or the port. The seven colours are the standard rainbow,
 * drawn as a smooth linear gradient on a canvas texture (the ring
 * geometry's UVs are already remapped so u runs radially — see
 * PlanetBody's ringGeo — so a horizontal gradient maps inner-red
 * to outer-violet across the band). Venus-only: no other planet
 * gets a rainbow ring.
 */
export const VENUS_RAINBOW_RING = Object.freeze({
  inner: 44,
  outer: 56,
  opacity: 0.65,
  colors: Object.freeze(['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#0000ff', '#4b0082', '#9400d3']),
});
