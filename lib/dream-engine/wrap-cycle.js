// lib/dream-engine/wrap-cycle.js — dream object wrap cycling
// (Merlin, 2026-12-17): 3-4 wraps per object part, blending/fading
// to the next wrap on a dream-flow timer synced to a breathing rhythm.
//
// Parts are the material roles every archetype is built from:
// main (body), soft (lightened), dark (deepened), glow (emissive).
// Each part has 4 wrap variants. Procedural variants render NOW
// (canvas pattern + colour transform in DreamScene); the graphics
// package rows below are the painted versions Graphics Muse returns,
// dropping in at the planned paths with no code change.
//
// Honest count: 52 archetypes x 4 parts x 4 variants = 832 rows.

export const WRAP_PARTS = ['main', 'soft', 'dark', 'glow'];
export const WRAP_VARIANTS = [
  { id: 'a', name: 'original', pattern: 'plain', hueShift: 0, lightMul: 1, emissiveMul: 1 },
  { id: 'b', name: 'deep', pattern: 'veined', hueShift: 0.06, lightMul: 0.72, emissiveMul: 0.8 },
  { id: 'c', name: 'luminous', pattern: 'starlit', hueShift: -0.05, lightMul: 1.22, emissiveMul: 1.6 },
  { id: 'd', name: 'iridescent', pattern: 'spectrum', hueShift: 0.14, lightMul: 1.05, emissiveMul: 1.25 },
];
// Dream-flow breathing: one full breath, crossfade in its last stretch.
export const DREAM_FLOW_PERIOD_S = 9;
export const DREAM_FLOW_FADE_S = 2.5;

// Where are we in the cycle at time t (seconds), for a part whose
// phase offset staggers it inside the shared breath?
// Returns { from, to, blend } — variant indexes and 0..1 crossfade.
export function wrapCycleAt(t, phaseOffset = 0) {
  const period = DREAM_FLOW_PERIOD_S;
  const local = ((t + phaseOffset) % (period * WRAP_VARIANTS.length)
    + period * WRAP_VARIANTS.length) % (period * WRAP_VARIANTS.length);
  const step = Math.floor(local / period);
  const inStep = local - step * period;
  const fadeStart = period - DREAM_FLOW_FADE_S;
  let blend = 0;
  if (inStep > fadeStart) {
    const x = (inStep - fadeStart) / DREAM_FLOW_FADE_S;
    // Smoothstep eased like a breath out, never a snap.
    blend = x * x * (3 - 2 * x);
  }
  return { from: step % WRAP_VARIANTS.length, to: (step + 1) % WRAP_VARIANTS.length, blend };
}
// Breathing swell 0..1 synced to the same timer (scale/emissive life).
export function dreamBreathAt(t, phaseOffset = 0) {
  const x = ((t + phaseOffset) % DREAM_FLOW_PERIOD_S) / DREAM_FLOW_PERIOD_S;
  return 0.5 - 0.5 * Math.cos(x * Math.PI * 2);
}
// Stagger per object + part so a scene ripples instead of snapping,
// while every part stays locked to the one dream-flow clock.
export function wrapPhaseFor(objectIndex, part) {
  const partIndex = Math.max(0, WRAP_PARTS.indexOf(part));
  return (objectIndex * 1.37 + partIndex * 0.9) % DREAM_FLOW_PERIOD_S;
}

// Graphics package rows: one per archetype x part x variant.
export function dreamWrapRows(archetypes) {
  const rows = [];
  for (const arch of archetypes) {
    for (const part of WRAP_PARTS) {
      for (const v of WRAP_VARIANTS) {
        rows.push({
          id: `dream-${arch}-${part}-${v.id}`,
          surface: `${arch} ${part} part wrap ${v.name}`,
          path: `public/textures/dream-engine/parts/${arch}-${part}-${v.id}.webp`,
          size: '1024x1024',
          prompt: `${v.name} ${v.pattern} dream wrap texture for the ${part} part of a ${arch}, seamless tile, ${part === 'glow' ? 'softly luminous' : 'calm dreamlike finish'}, original art only, no text/logos/watermarks, no magenta`,
        });
      }
    }
  }
  return rows;
}
export const DREAM_WRAP_ROW_COUNT = (archetypeCount) =>
  archetypeCount * WRAP_PARTS.length * WRAP_VARIANTS.length;
