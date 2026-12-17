// lib/sports/racket-wraps.js — tennis + table-tennis wraps (Merlin,
// Dec 16: seated crowds for both, no missed packages). Registry +
// plain fallback: materials build in their fallback colour first and
// the art drops in at public/textures/tennis/ and
// public/textures/table-tennis/ from the ONE Dec 16 evening bundle —
// a missing/failed load never leaves a hole. Mirrored in every edge
// (the wrap rule); glow rows set emissiveMap so the graphic itself
// is the light; tint rows keep the material colour as the tint.

const ROWS = [
  // Tennis (8)
  { id: 'tennis-seat-back', dir: 'tennis', surface: 'Seated crowd seat shells', file: 'tennis-seat-back.jpg', glow: false, tint: false, note: 'Moulded blue stadium seat shell, scuffed plastic, mirrored tile.' },
  { id: 'tennis-bleacher-front', dir: 'tennis', surface: 'Bleacher step fronts', file: 'tennis-bleacher-front.jpg', glow: false, tint: false, note: 'Weathered concrete bleacher steps with painted row stripes, mirrored tile.' },
  { id: 'tennis-net-tape', dir: 'tennis', surface: 'Net top tape', file: 'tennis-net-tape.jpg', glow: false, tint: false, note: 'White canvas net tape with stitching, mirrored tile, no text.' },
  { id: 'tennis-surround-hedge', dir: 'tennis', surface: 'Court surround hedge', file: 'tennis-surround-hedge.jpg', glow: false, tint: false, note: 'Dense green privet hedge leaves, mirrored tile.' },
  { id: 'tennis-floodlight-glow', dir: 'tennis', surface: 'Floodlight glow panels', file: 'tennis-floodlight-glow.jpg', glow: true, tint: false, note: 'Bright floodlight lens array glow, the graphic is the light, cover fit.' },
  { id: 'tennis-racket-strings', dir: 'tennis', surface: 'Racket string bed', file: 'tennis-racket-strings.jpg', glow: false, tint: false, note: 'Tight white tennis string grid with soft shadow, mirrored tile.' },
  { id: 'tennis-ball-felt', dir: 'tennis', surface: 'Ball felt', file: 'tennis-ball-felt.jpg', glow: false, tint: false, note: 'Optic yellow tennis felt with curved white seam, mirrored tile.' },
  { id: 'tennis-letter-wrap', dir: 'tennis', surface: 'Title letter wrap', file: 'tennis-letter-wrap.jpg', glow: true, tint: false, note: 'One matching wrap for all title letters: hardcourt blue-green with gold felt flecks, mirrored tile, no text.' },
  // Table tennis (8)
  { id: 'table-seat-back', dir: 'table-tennis', surface: 'Seated crowd seat shells', file: 'table-seat-back.jpg', glow: false, tint: false, note: 'Moulded red arena seat shell, scuffed plastic, mirrored tile.' },
  { id: 'table-bleacher-front', dir: 'table-tennis', surface: 'Bleacher step fronts', file: 'table-bleacher-front.jpg', glow: false, tint: false, note: 'Dark arena bleacher steps with amber row lights, mirrored tile.' },
  { id: 'table-banner', dir: 'table-tennis', surface: 'Hall banners (tinted per colour)', file: 'table-banner.jpg', glow: true, tint: true, note: 'Blank championship banner cloth with gold fringe, tinted per banner, no text, mirrored tile.' },
  { id: 'table-net-tape', dir: 'table-tennis', surface: 'Net top tape', file: 'table-net-tape.jpg', glow: false, tint: false, note: 'White table-tennis net cord tape with stitching, mirrored tile, no text.' },
  { id: 'table-light-strip', dir: 'table-tennis', surface: 'Ceiling light strips', file: 'table-light-strip.jpg', glow: true, tint: false, note: 'Bright arena light strip glow, the graphic is the light, mirrored tile.' },
  { id: 'table-edge-trim', dir: 'table-tennis', surface: 'Table edge trim', file: 'table-edge-trim.jpg', glow: false, tint: false, note: 'Competition blue table edge with white line paint, mirrored tile.' },
  { id: 'table-paddle-rubber', dir: 'table-tennis', surface: 'Paddle rubber faces', file: 'table-paddle-rubber.jpg', glow: false, tint: true, note: 'Pimpled paddle rubber texture, tinted red/black per player, mirrored tile.' },
  { id: 'table-letter-wrap', dir: 'table-tennis', surface: 'Title letter wrap', file: 'table-letter-wrap.jpg', glow: true, tint: false, note: 'One matching wrap for all title letters: competition blue with white ball arcs, mirrored tile, no text.' },
];

export const RACKET_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, width: 1170, height: 1170, path: `/textures/${w.dir}/${w.file}`,
})));
const BY_ID = new Map(RACKET_WRAPS.map((w) => [w.id, w]));
export function racketWrap(id) { return BY_ID.get(id) || null; }

/** Load a racket wrap and apply it to a material when it lands.
 *  Failure leaves the plain fallback colour — never a hole. */
export function wireRacketWrap(THREE, loader, material, id, track) {
  const row = racketWrap(id);
  if (!row || !material || !loader || typeof loader.load !== 'function') return;
  loader.load(row.path, (tex) => {
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    material.map = tex;
    if (!row.tint && material.color && typeof material.color.set === 'function') {
      material.color.set(0xffffff);
    }
    if (row.glow && !material.isMeshBasicMaterial) {
      material.emissiveMap = tex;
      if (!row.tint && material.emissive && typeof material.emissive.set === 'function') {
        material.emissive.set(0xffffff);
        if (!material.emissiveIntensity) material.emissiveIntensity = 0.6;
      }
    }
    material.needsUpdate = true;
    if (typeof track === 'function') track(tex);
  }, undefined, () => { /* plain fallback stays */ });
}
