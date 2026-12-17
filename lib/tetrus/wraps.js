// lib/tetrus/wraps.js — Tetrus graphic wraps (Merlin, Dec 16 2026).
// Registry + plain fallback: every surface builds in its procedural
// look first and the art drops in at public/textures/tetrus/ from the
// ONE Dec 16 evening bundle — a missing/failed load never leaves a
// hole. Mirrored in every edge (the wrap rule); glow rows set
// emissiveMap so the graphic itself is the light; tint rows keep the
// stone colour as tint over one carved face.

const ROWS = [
  { id: 'tetrus-letter-wrap', surface: 'TETRUS title letters', file: 'tetrus-letter-wrap.jpg', glow: true, tint: false, note: 'One matching wrap for all title letters: molten gold veined through black obsidian, mirrored tile, no text.' },
  { id: 'tetrus-backdrop-tartarus', surface: 'Page + stage backdrop', file: 'tetrus-backdrop-tartarus.jpg', glow: false, tint: false, note: 'Vast dark Tartarus cavern, distant bronze gates and ember glow far below, deep violet-black, cover fit.' },
  { id: 'tetrus-classic-well', surface: '2D classic well backdrop', file: 'tetrus-classic-well.jpg', glow: false, tint: false, note: 'Flat obsidian pit wall with faint bronze grid seams and ember cracks at the base, mirrored tile.' },
  { id: 'tetrus-pit-floor', surface: '3D pit floor', file: 'tetrus-pit-floor.jpg', glow: false, tint: false, note: 'Cracked black basalt slabs with bronze inlay seams, mirrored tile.' },
  { id: 'tetrus-well-glass', surface: '3D well glass walls', file: 'tetrus-well-glass.jpg', glow: false, tint: false, note: 'Smoked obsidian glass with faint vertical bronze streaks and trapped ember specks, mirrored tile.' },
  { id: 'tetrus-bronze-frame', surface: 'Well frame + corner pillars', file: 'tetrus-bronze-frame.jpg', glow: false, tint: false, note: 'Aged bronze bands with engraved Greek key pattern, no text, mirrored tile.' },
  { id: 'tetrus-lid-seal', surface: 'Sealing lid glow', file: 'tetrus-lid-seal.jpg', glow: true, tint: false, note: 'Radiant golden seal disc pattern, concentric rings and rays, the graphic is the light, cover fit.' },
  { id: 'tetrus-kronos-silhouette', surface: 'Kronos silhouette body', file: 'tetrus-kronos-silhouette.jpg', glow: false, tint: false, note: 'Near-black titan hide, cracked stone skin with faint ember veins, mirrored tile.' },
  { id: 'tetrus-chains', surface: 'Kronos chains', file: 'tetrus-chains.jpg', glow: false, tint: false, note: 'Heavy dark iron chain links with bronze rivets on black, mirrored tile.' },
  { id: 'tetrus-stone-face', surface: 'Stone faces (tinted per piece)', file: 'tetrus-stone-face.jpg', glow: true, tint: true, note: 'Carved pale stone block face, bevelled edge and chisel marks, tinted per stone colour, mirrored tile.' },
  { id: 'tetrus-child-light', surface: 'Freed children lights', file: 'tetrus-child-light.jpg', glow: true, tint: false, note: 'Soft golden soul-light orb with halo on black, the graphic is the light, cover fit.' },
  { id: 'tetrus-hud-panel', surface: 'HUD + panel surfaces', file: 'tetrus-hud-panel.jpg', glow: false, tint: false, note: 'Dark violet-black panel stone with thin gold edge wear, mirrored tile.' },
  { id: 'tetrus-orb-face', surface: 'Control orb faces', file: 'tetrus-orb-face.jpg', glow: false, tint: false, note: 'Round bronze-rimmed obsidian orb face, subtle radial glow centre, cover fit, no text.' },
  { id: 'tetrus-banner', surface: 'Story banner + overlay', file: 'tetrus-banner.jpg', glow: false, tint: false, note: 'Dark bronze-bound parchment tablet, blank centre, worn gold corners, no text, cover fit.' },
];

export const TETRUS_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, width: 1170, height: 1170, path: `/textures/tetrus/${w.file}`,
})));
const BY_ID = new Map(TETRUS_WRAPS.map((w) => [w.id, w]));
export function tetrusWrap(id) { return BY_ID.get(id) || null; }

/** Load a Tetrus wrap and apply it to a three.js material when it
 *  lands. Failure leaves the procedural fallback — never a hole. */
export function wireTetrusWrap(THREE, loader, material, id, track) {
  const row = tetrusWrap(id);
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
