// lib/sports/complex-wraps.js — Sports Complex (Omega Olympia's)
// wraps (Merlin, Dec 16, 2026). Registry + plain fallback: materials
// build in their procedural/fallback look first and the art drops in
// at public/textures/sports-complex/ from the ONE Dec 16 evening
// bundle — a missing/failed load never leaves a hole. Mirrored in
// every edge (the wrap rule); glow rows set emissiveMap so the
// graphic itself is the light; tint rows keep the colour as tint.

const ROWS = [
  { id: 'complex-gate-stone', surface: 'Gate arch pillars + lintel', file: 'complex-gate-stone.jpg', glow: false, tint: false, note: 'Carved volcanic stone arch blocks with gold inlay seams, mirrored tile.' },
  { id: 'complex-gate-banner', surface: 'Gate banner cloth (tinted)', file: 'complex-gate-banner.jpg', glow: true, tint: true, note: 'Blank championship banner cloth with gold fringe, tinted per banner, no text, mirrored tile.' },
  { id: 'complex-stand-front', surface: 'Crowd stand fronts', file: 'complex-stand-front.jpg', glow: false, tint: false, note: 'Tiered stadium stand front with seat rows and aisle steps, mirrored tile.' },
  { id: 'complex-track', surface: 'Running track ring', file: 'complex-track.jpg', glow: false, tint: false, note: 'Terracotta running track surface with lane wear, mirrored tile, no text.' },
  { id: 'complex-plaza-grass', surface: 'Grass plaza', file: 'complex-plaza-grass.jpg', glow: false, tint: false, note: 'Mown stadium grass with alternating light stripes, mirrored tile.' },
  { id: 'complex-lava-crust', surface: 'Eternal lava field', file: 'complex-lava-crust.jpg', glow: true, tint: false, note: 'Dark volcanic crust split by glowing orange lava cracks, the graphic is the light, mirrored tile.' },
  { id: 'complex-stone-path', surface: 'Stone path over the lava', file: 'complex-stone-path.jpg', glow: false, tint: false, note: 'Worn grey flagstone path slabs with warm edge glow in the joints, mirrored tile.' },
  { id: 'complex-podium-stone', surface: 'Podium tiers', file: 'complex-podium-stone.jpg', glow: false, tint: false, note: 'Polished dark podium stone with gold veining, mirrored tile.' },
  { id: 'complex-trophy-gold', surface: 'Golden trophy', file: 'complex-trophy-gold.jpg', glow: true, tint: false, note: 'Brushed championship gold with soft engraved swirls, no text, mirrored tile.' },
  { id: 'complex-portal-rim', surface: 'Portal rims (tinted per sport)', file: 'complex-portal-rim.jpg', glow: true, tint: true, note: 'Woven portal rim band with chevron stitching, tinted per portal colour, no text, mirrored tile.' },
  { id: 'complex-floodlight', surface: 'Floodlight heads', file: 'complex-floodlight.jpg', glow: true, tint: false, note: 'Bright stadium floodlight lens array glow, the graphic is the light, cover fit.' },
  { id: 'complex-letter-wrap', surface: 'Title letter wrap', file: 'complex-letter-wrap.jpg', glow: true, tint: false, note: 'One matching wrap for all title letters: molten gold over dark volcanic stone, mirrored tile, no text.' },
];

export const COMPLEX_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, width: 1170, height: 1170, path: `/textures/sports-complex/${w.file}`,
})));
const BY_ID = new Map(COMPLEX_WRAPS.map((w) => [w.id, w]));
export function complexWrap(id) { return BY_ID.get(id) || null; }

/** Load a complex wrap and apply it to a material when it lands.
 *  Failure leaves the procedural fallback — never a hole. */
export function wireComplexWrap(THREE, loader, material, id, track) {
  const row = complexWrap(id);
  if (!row || !material || !loader || typeof loader.load !== 'function') return;
  loader.load(row.path, (tex) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    material.map = tex;
    if (!row.tint && material.color && typeof material.color.set === 'function') {
      material.color.set(0xffffff);
    }
    if (row.glow && !material.isMeshBasicMaterial && material.emissive) {
      material.emissiveMap = tex;
      if (!row.tint && typeof material.emissive.set === 'function') {
        material.emissive.set(0xffffff);
        if (!material.emissiveIntensity) material.emissiveIntensity = 0.6;
      }
    }
    material.needsUpdate = true;
    if (typeof track === 'function') track(tex);
  }, undefined, () => { /* procedural fallback stays */ });
}
