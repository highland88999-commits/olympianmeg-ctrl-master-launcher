// lib/characters/tame-materials.js — the Tripo black-model fix.
//
// Tripo GLBs ship NO metallic/roughness factors, so glTF's
// defaults load them as metalness 1 / roughness 1 — and a metal
// with no environment map to reflect renders PITCH BLACK under
// plain lights. That one authoring gap blacked out the whole
// Earth street layer (the "T-Rex" massif, the trees, the rocks)
// AND the traveler's own character — whose hands then hung in
// the sky as black claws (Merlin, 2026-10-20).
//
// These are textured diffuse models: tame them back to the world
// kit's law (lib/worlds/environment.js) — metalness low,
// roughness high, texture does the talking. Idempotent and safe
// to re-apply: only materials still carrying the metal default
// are touched, so a surface may call it per frame until a late-
// loading model appears, and authored metals (a hub statue's
// deliberate metalness under an env map) are a caller's choice —
// only call this on Tripo-sourced subtrees.
//
// BLACK-FIGURE AUDIT (Merlin, Dec 28 2026 footage): this fix
// existed but the CHARACTER path never called it —
// lib/kombat/glb-fighter.js mounted every roster GLB with its
// authored materials untouched, so the main character (and every
// peer/companion embodiment through character-glb.js) rendered
// as a black silhouette in any scene without an environment
// map, however bright the lights. It is now applied at load in
// glb-fighter (the one loader every embodiment shares). Second
// black cause covered here: a near-black material COLOR
// multiplied over a diffuse map (color x map = black whatever
// the texture holds) is reset to white so the texture speaks.

/** Tame every over-metal Tripo material under a root object. */
export function tameTripoMaterials(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || !m.isMeshStandardMaterial) continue;
      let touched = false;
      if (m.metalness > 0.5) {
        m.metalness = 0;
        m.roughness = Math.min(m.roughness, 0.92);
        touched = true;
      }
      // Black-on-texture: color multiplies the map, so a black
      // (or near-black) color erases a perfectly good diffuse.
      if (m.map && m.color
        && (m.color.r + m.color.g + m.color.b) / 3 < 0.04) {
        m.color.setRGB(1, 1, 1);
        touched = true;
      }
      if (touched) m.needsUpdate = true;
    }
  });
}
