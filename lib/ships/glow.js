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
  emissiveIntensity: 0.35,
});

/** The port's cool blue platform light: one light, above the pad,
 *  so a spawned ship and the platform read lit. Reach 80 covers
 *  the platform (r26) and the dock arm; it does not reach the
 *  dock row (the docked ships carry their own lights). */
export const PORT_PLATFORM_LIGHT = Object.freeze({
  color: '#7fb2ff',
  intensity: 0.7,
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
