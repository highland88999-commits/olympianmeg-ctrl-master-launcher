// lib/skyscraper/streetlight-wrap.js
//
// Merlin Dec 28 2026: "wrap all street lights" + "street lights
// glow". The Skyscraper plaza lamps (StreetLights.jsx — pole,
// plinth base, bulb head) wear a graphic wrap on EVERY surface,
// pole and head both, mirrored in every edge (wrap law), with a
// blended emissive glow so the wrap reads in the dark city, and
// the head still reads as a LIGHT: high emissive + an additive
// cyan halo shell, distance-readable, never flat.
//
// Builder's graphic pick: the existing Olympus nebula wrap
// (photo-pole-nebula-wrap, already proven on the PHOTO sign pole
// Dec 27) — deep-space nebula over the whole lamp, no new asset.
// The wrap light flows UP (non-water wrap law) at a slow rate.
//
// Pure data + helpers only (no THREE) so node tests can pin the
// law; StreetLights.jsx builds the materials from these specs.

export const STREETLIGHT_WRAP_ID = 'photo-pole-nebula-wrap';
export const STREETLIGHT_WRAP_FILE = '/textures/skyscraper/photo-pole-nebula-wrap.jpg';

// Mirrored in every edge, both axes, every surface.
export const STREETLIGHT_WRAP_MODE = 'mirrored-repeat';

// Wrap light animates; non-water flows up.
export const STREETLIGHT_FLOW_DIRECTION = 'up';
export const STREETLIGHT_FLOW_SPEED = 0.03; // texture repeats / second

// Per-surface wrap spec. emissiveIntensity is the blended glow:
// pole/base glow gently through the nebula, the head burns bright
// enough to bloom and read as a lamp from down the plaza.
export const STREETLIGHT_SURFACES = {
  pole: {
    repeat: { x: 1, y: 3 }, // tall post: nebula stretched up its length
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.4,
  },
  base: {
    repeat: { x: 2, y: 1 }, // plinth: wrap runs around it
    emissiveIntensity: 0.7,
    roughness: 0.35,
    metalness: 0.4,
  },
  head: {
    repeat: { x: 2, y: 1 }, // bulb sphere: nebula around the globe
    emissiveIntensity: 2.2, // a light first, a wrap second
    roughness: 0.25,
    metalness: 0.1,
  },
};

// The glow halo around every head: an additive shell well proud of
// the bulb so the lamp reads at distance (fog far is 800 m), with
// a slow breathing pulse. No per-lamp point lights — ~1,280 lamps
// stay instanced; emissive + halo + bloom carry the glow.
export const STREETLIGHT_HALO = {
  color: '#00ffff',
  radiusScale: 2.6, // × bulb radius (0.55 m) ≈ 1.43 m shell
  opacity: 0.16,
  pulseAmplitude: 0.05, // opacity breathes 0.11–0.21
  pulseSpeed: 1.4, // rad/s
  blending: 'additive',
  depthWrite: false,
};

/** Halo opacity at time t (seconds): gentle breath, never off. */
export function streetlightHaloOpacityAt(t) {
  const { opacity, pulseAmplitude, pulseSpeed } = STREETLIGHT_HALO;
  return opacity + Math.sin(t * pulseSpeed) * pulseAmplitude;
}

/** Texture v-offset after `elapsed` seconds of upward flow.
 *  Increasing offset moves features DOWN a cylinder (v grows up),
 *  so upward flow decreases the offset; wrapped into [0, 1). */
export function streetlightFlowOffsetY(elapsed) {
  const raw = -elapsed * STREETLIGHT_FLOW_SPEED;
  return ((raw % 1) + 1) % 1;
}
