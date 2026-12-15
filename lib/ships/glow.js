// lib/ships/glow.js — SHIP + PORT GLOW, and ship interior lighting
// (Venus Port round, Merlin Dec 8, 2026 — "make the ship exteriors
// glow and the Venus port too, and make sure the interior has
// lighting as well").
//
// Pure, node-safe: the components and the tests share these
// numbers. No three.js here — only colours, intensities and
// distances.
//
// VISUAL BOOST (Dec 15, 2026, staged, no push): the root causes
// were fog eating the emissive after the ramp (god planets got
// fog:false Dec 9, ships/ports/airlocks never did), physical
// point lights at intensity 0.5-1.6 (nothing at 10 m with
// decay 2), saturated hull emissive tints colour-filtering the
// wraps darker, and metalness 0.6-0.8 with no env map reading
// near-black. This round: fog:false on every exterior
// ship/port/beacon/airlock material (components), hull/port
// emissive tints near-white so the wrap reads true (saturated
// colour stays only on true accents — reactor, exhaust, track,
// gold discs/trim, beacon), metalness down to 0.2-0.35 (gold
// 0.4), real point lights at physical intensities gated by
// distance with a nearest-only cap, per-room interior light
// colours with a <=6 nearest-room pool, instanced running
// lights, far halo sprites and additive engine cores
// (components/ships/ShipGlowFx.jsx).
//
// GLOW LAW: nothing here silently exceeds the unified
// 0.6 -> 1.0 distance ramp (lib/glow-distance.js). Hull/port
// emissive still rides that ramp. The running lights, porthole
// discs, ceiling strips and additive cores are basic materials
// with toneMapped:false — brighter than a tone-mapped 1.0
// emissive at the same colour. That is FLAGGED for Merlin
// (plan section C), not a silent break of matching brightness;
// their colours stay <= 1 and halo opacity caps at 0.35.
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
// HONEST COUNT: interiors carry one light per room (Astraeus 7,
// Ixion 10, Placeus 6) plus 0/1/3 stair lights, but since the
// Dec 15 boost only the <=6 nearest rooms' lights are on
// (INTERIOR_LIGHTING.poolMax, enforced in ShipInteriorScene's
// useFrame on top of section visibility). Only ONE interior is
// ever mounted at a time and the pocket sits 3000 m from the
// hub, so the exterior gate above switches every ship/port/
// airlock light off while the walker is inside.

import { shipInteriorRooms, shipInterior } from './interiors.js';

/** Exterior hull glow per ship: the tint the wrapped hull
 *  materials emit, and how hard. NEAR-WHITE since the Dec 15
 *  boost (warm for Astraeus/Placeus, cool for Ixion) so the
 *  wrap graphic reads true like the god planets; the ship's
 *  saturated identity colour survives as `halo` (the far halo
 *  sprite tint) and on its accent parts. */
export const SHIP_EXTERIOR_GLOW = Object.freeze({
  astraeus: Object.freeze({ emissive: '#fff1e0', emissiveIntensity: 0.3, halo: '#ff8c42' }),
  ixion: Object.freeze({ emissive: '#e8f0ff', emissiveIntensity: 0.3, halo: '#5a8cff' }),
  placeus: Object.freeze({ emissive: '#fff6e0', emissiveIntensity: 0.3, halo: '#ffc46b' }),
});

/** The Ixion ring-deck's gold trim line glows gold, not blue —
 *  the one surface that takes a different tint from its ship. */
export const IXION_RING_DECK_GLOW = Object.freeze({
  emissive: '#c9a227',
  emissiveIntensity: 0.3,
});

/** Venus Port glow: near-white cool tint since the Dec 15
 *  boost, so the dark blue metallic wrap reads true instead of
 *  being filtered darker by a saturated blue. `halo` keeps the
 *  cool blue identity for the far halo sprite. The beacon
 *  stays gold and stays a light. NOTE: lib/solar/render.js
 *  imports PORT_GLOW / PORT_PLATFORM_LIGHT for its own port —
 *  it inherits these values (flagged to the parent round). */
export const PORT_GLOW = Object.freeze({
  emissive: '#dfeaff',
  emissiveIntensity: 0.6,
  halo: '#7fb2ff',
});

/** The port's cool blue platform light: one light, above the pad,
 *  so a spawned ship and the platform read lit. Physical
 *  intensity since the Dec 15 boost (was 1.0/distance 80). */
export const PORT_PLATFORM_LIGHT = Object.freeze({
  color: '#7fb2ff',
  intensity: 300,
  distance: 110,
});

/** The port's gold beacon light (physical intensity, Dec 15
 *  boost — was 0.6/distance 60, ~nothing at 10 m). */
export const PORT_BEACON_LIGHT = Object.freeze({
  color: '#ffd76a',
  intensity: 200,
  distance: 130,
});

/** Real exterior point lights per ship (physical intensities,
 *  decay 2 — Dec 15 boost; was 0.5-1.6, negligible). Colours
 *  stay on the components (they own the accent colour
 *  constants); intensity + reach live here so tests pin them.
 *  Ixion cockpit reach 50 is derived (not in the brief). */
export const SHIP_POINT_LIGHTS = Object.freeze({
  astraeus: Object.freeze({
    reactor: Object.freeze({ intensity: 300, distance: 90 }),
    exhaust: Object.freeze({ intensity: 500, distance: 110 }),
  }),
  placeus: Object.freeze({
    centre: Object.freeze({ intensity: 100, distance: 55 }),
    jets: Object.freeze({ intensity: 150, distance: 60 }),
  }),
  ixion: Object.freeze({
    cockpit: Object.freeze({ intensity: 80, distance: 50 }),
    track: Object.freeze({ intensity: 120, distance: 70 }),
  }),
});

/** The gold airlock frame light — nearest frame only (the
 *  exterior gate below enforces it). */
export const AIRLOCK_LIGHT = Object.freeze({
  color: '#c9a227',
  intensity: 40,
  distance: 25,
});

/**
 * EXTERIOR LIGHT GATE + CAP (Dec 15 boost). Physical lights are
 * only worth their shader cost near the walker: every exterior
 * ship/port/airlock light group registers here, and
 * updateExteriorLightGate(cameraPosition) leaves ON only the
 * nearest ship's lights, the nearest port's lights and the
 * nearest airlock's light — and only within
 * EXTERIOR_LIGHT_GATE_M of the camera. Everything else gets
 * visible=false (out of the draw and the shader light count).
 * Cap: 2 (ship) + 2 (port) + 1 (airlock) = 5 active exterior
 * points, however many ships are docked / ports mounted.
 * Toggling visible recompiles programs once per boundary
 * crossing — the same trade the interior sections already make.
 *
 * Duck-typed, no three.js: anchors need getWorldPosition(target)
 * (target gets setFromMatrixPosition), lights need a settable
 * `visible`. Components call the update from their existing
 * useFrame; it is idempotent and skips work while the camera
 * has barely moved and the registry is unchanged.
 */
export const EXTERIOR_LIGHT_GATE_M = 300;

const exteriorLightGroups = new Map();
let exteriorRegistryVersion = 0;
let exteriorGateVersion = -1;
let exteriorGateCam = null;
const exteriorTmp = {
  x: 0, y: 0, z: 0,
  setFromMatrixPosition(m) {
    this.x = m.elements[12]; this.y = m.elements[13]; this.z = m.elements[14];
    return this;
  },
};

/** Register one ship/port/airlock's exterior lights under a
 *  unique id. Returns the unregister function. */
export function registerExteriorLights(id, kind, anchor, lights) {
  exteriorLightGroups.set(id, { kind, anchor, lights: lights || [] });
  exteriorRegistryVersion += 1;
  return () => {
    if (exteriorLightGroups.delete(id)) exteriorRegistryVersion += 1;
  };
}

/** Leave on only the nearest ship + nearest port + nearest
 *  airlock lights within the gate; visible=false for the rest. */
export function updateExteriorLightGate(cameraPosition) {
  if (!cameraPosition) return;
  if (exteriorGateCam && exteriorGateVersion === exteriorRegistryVersion) {
    const dx = cameraPosition.x - exteriorGateCam.x;
    const dy = cameraPosition.y - exteriorGateCam.y;
    const dz = cameraPosition.z - exteriorGateCam.z;
    if (dx * dx + dy * dy + dz * dz < 0.25) return;
  }
  exteriorGateCam = { x: cameraPosition.x, y: cameraPosition.y, z: cameraPosition.z };
  exteriorGateVersion = exteriorRegistryVersion;
  const nearest = { ship: null, port: null, airlock: null };
  for (const group of exteriorLightGroups.values()) {
    if (!group.anchor || typeof group.anchor.getWorldPosition !== 'function') continue;
    group.anchor.getWorldPosition(exteriorTmp);
    const dx = exteriorTmp.x - cameraPosition.x;
    const dy = exteriorTmp.y - cameraPosition.y;
    const dz = exteriorTmp.z - cameraPosition.z;
    group.distSq = dx * dx + dy * dy + dz * dz;
    const cur = nearest[group.kind];
    if (!cur || group.distSq < cur.distSq) nearest[group.kind] = group;
  }
  const gateSq = EXTERIOR_LIGHT_GATE_M * EXTERIOR_LIGHT_GATE_M;
  for (const group of exteriorLightGroups.values()) {
    const on = nearest[group.kind] === group && group.distSq <= gateSq;
    for (const light of group.lights) {
      if (light) light.visible = on;
    }
  }
}

/** Ship interior lighting. */
export const INTERIOR_LIGHTING = Object.freeze({
  /** Dim warm ambient over the whole mounted scene — one light. */
  ambient: Object.freeze({ color: '#ffe8c8', intensity: 0.35 }),
  /** One light per room at physical intensity (Dec 15 boost —
   *  was 0.6, ~nothing across a room). Reach = room width +
   *  distanceExtra. Colour/intensity per room from `rooms`
   *  below; this is the fallback. */
  room: Object.freeze({ color: '#ffd9a0', intensity: 20, decay: 2, distanceExtra: 8 }),
  /** Per-room light colour (Dec 15 boost): farm grow-white/
   *  green, food warm, med cool white, cockpit dim blue,
   *  reactor/drive/engine orange, halls neutral warm. The
   *  ceiling light strips wear the same colour. Cockpit
   *  intensity 10 (dim) is derived; the rest ride the room
   *  intensity. */
  rooms: Object.freeze({
    farm: Object.freeze({ color: '#e8ffd8' }),
    'food-court': Object.freeze({ color: '#ffd9a0' }),
    'med-bay': Object.freeze({ color: '#eaf4ff' }),
    cockpit: Object.freeze({ color: '#7fa8ff', intensity: 10 }),
    bridge: Object.freeze({ color: '#9fc4ff', intensity: 12 }),
    dome: Object.freeze({ color: '#ffe3c0' }),
    reactor: Object.freeze({ color: '#ff9a4a' }),
    engineering: Object.freeze({ color: '#ff9a4a' }),
    'engine-room': Object.freeze({ color: '#ff9a4a' }),
    'drive-room': Object.freeze({ color: '#ff9a4a' }),
    spine: Object.freeze({ color: '#ffe3c0' }),
    hub: Object.freeze({ color: '#ffe3c0' }),
    ring: Object.freeze({ color: '#ffe3c0' }),
    'ring-east': Object.freeze({ color: '#ffe3c0' }),
    'ring-west': Object.freeze({ color: '#ffe3c0' }),
    'ring-north': Object.freeze({ color: '#ffe3c0' }),
    'pod-room': Object.freeze({ color: '#ffe3c0' }),
    'hall-east': Object.freeze({ color: '#ffe3c0' }),
    'hall-west': Object.freeze({ color: '#ffe3c0' }),
    'hall-north': Object.freeze({ color: '#ffe3c0' }),
    'hall-south': Object.freeze({ color: '#ffe3c0' }),
  }),
  /** Pool cap: at most this many room lights on at once — the
   *  nearest rooms to the walker (section visibility already
   *  gates the rest; this caps the shader count inside big
   *  sections too). Stair lights are section-gated on top. */
  poolMax: 6,
  /** One small warm light per stair ramp, physical intensity
   *  (Dec 15 boost — was 0.5/distance 10). */
  stair: Object.freeze({ color: '#ffd9a0', intensity: 6, decay: 2, distance: 12 }),
  /** Interior wraps emit their own graphic at this dark colour
   *  (emissiveMap = the same tiled clone as the map) — a lift
   *  so corners never read pitch black. The distance-glow
   *  driver ramps the intensity to its 0.6 near floor, so the
   *  effective lift inside is ~0.6x this colour. */
  wrapEmissive: '#2a2622',
});

/** The light spec for one interior room: its table colour (and
 *  intensity override where set), else the warm fallback. */
export function interiorRoomLight(roomId) {
  const entry = INTERIOR_LIGHTING.rooms[roomId] || {};
  return {
    color: entry.color || INTERIOR_LIGHTING.room.color,
    intensity: entry.intensity || INTERIOR_LIGHTING.room.intensity,
  };
}

/**
 * RUNNING LIGHTS + FAR HALO (Dec 15 boost, procedural — no art).
 * One InstancedMesh per ship/port, basic material,
 * toneMapped:false, fog:false; blink runs through instanceColor
 * (port red / starboard green steady with a slow pulse, white
 * strobe double-flash, gold strip steady). House convention
 * from the Placeus spec: port side is -Z, starboard +Z.
 * FLAGGED: toneMapped:false reads brighter than the unified
 * 1.0 emissive max at the same colour — Merlin's call.
 */
export const RUNNING_LIGHT_COLORS = Object.freeze({
  port: '#ff2a2a',
  starboard: '#2aff5a',
  strobe: '#ffffff',
  gold: '#ffc46b',
});

/** Blink brightness 0..1 for a running-light kind at time t
 *  (seconds). Strobe double-flashes each second; nav lights
 *  pulse slowly and never go fully dark; gold strip steady. */
export function runningLightBrightness(kind, t) {
  const time = Number(t) || 0;
  if (kind === 'strobe') {
    const phase = ((time % 1) + 1) % 1;
    return (phase < 0.06 || (phase > 0.14 && phase < 0.2)) ? 1 : 0.04;
  }
  if (kind === 'gold') return 0.9;
  return 0.75 + 0.25 * Math.sin(time * 2.2);
}

/**
 * FAR HALO: an additive sprite, ship-tinted, fog:false, so a
 * ship/port reads as a glowing body from across the hub like
 * the god planets. Opacity ramps in with distance (invisible
 * up close, where the ship itself carries the look) and caps
 * at maxOpacity — inside the glow law. Scale holds a minimum
 * screen size: max(2.6R, 0.03 x distance), capped at 8R (the
 * planet-beacon pattern, plan section B).
 */
export const FAR_HALO = Object.freeze({
  nearM: 120,
  farM: 600,
  maxOpacity: 0.35,
  minScreenFactor: 0.03,
  baseScaleMult: 2.6,
  capScaleMult: 8,
});

/** Halo opacity at a camera distance (smoothstep ramp in). */
export function haloOpacity(distanceM) {
  const d = Number(distanceM);
  if (!Number.isFinite(d) || d <= FAR_HALO.nearM) return 0;
  if (d >= FAR_HALO.farM) return FAR_HALO.maxOpacity;
  const t = (d - FAR_HALO.nearM) / (FAR_HALO.farM - FAR_HALO.nearM);
  return FAR_HALO.maxOpacity * t * t * (3 - 2 * t);
}

/** Halo world size at a distance for a body of radius R. */
export function haloWorldSize(radius, distanceM) {
  const r = Math.max(0, Number(radius) || 0);
  const d = Math.max(0, Number(distanceM) || 0);
  return Math.min(
    FAR_HALO.capScaleMult * r,
    Math.max(FAR_HALO.baseScaleMult * r, FAR_HALO.minScreenFactor * d),
  );
}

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
