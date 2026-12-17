// lib/christmas-light-drive/wraps.js — Christmas light drive wraps
// for the Dec 16 upgrade (Merlin: lit houses, dressed trees — balls,
// tinsel, lights — driver seat/wheel/coat, speed orb; "wraps world
// + things"). Registry + procedural/plain fallback: every material
// builds in its fallback colour first and the art drops in at
// public/textures/christmas-light-drive/ from the ONE Dec 16 evening
// bundle — a missing/failed load never leaves a hole. The older
// surfaces (snow, road, bulbs, pine) keep their delivered hub wraps
// in lib/hub/wraps.js; this registry covers only the new things.
export const DRIVE_WRAP_DIR = '/textures/christmas-light-drive';
export const DRIVE_WRAPS = Object.freeze([
  { id: 'house-wall', surface: 'Lit house walls', file: 'house-wall.jpg', glow: true, tint: true, note: 'Warm cream cottage wall with soft window-light wash, mirrored tile, reads lit at night, nothing fully dark.' },
  { id: 'house-roof-snow', surface: 'House snowy roofs', file: 'house-roof-snow.jpg', glow: false, tint: false, note: 'Snow-covered shingles, blue-white drifts, mirrored tile.' },
  { id: 'house-window-lit', surface: 'House lit windows', file: 'house-window-lit.jpg', glow: true, tint: false, note: 'Golden window panes with curtains and a tiny tree silhouette glow, cover fit, the graphic is the light.' },
  { id: 'house-door-wreath', surface: 'House doors with wreaths', file: 'house-door-wreath.jpg', glow: true, tint: false, note: 'Deep red door, green wreath with red berries and gold bow, cover fit.' },
  { id: 'house-eave-lights', surface: 'House eave light strings', file: 'house-eave-lights.jpg', glow: true, tint: true, note: 'Multicolour bulb string glow on tinted dark, mirrored tile.' },
  { id: 'tree-bauble', surface: 'Christmas tree baubles (balls)', file: 'tree-bauble.jpg', glow: true, tint: true, note: 'Glossy ornament ball shine with snowflake glints; build tints it red/gold/blue, mirrored tile.' },
  { id: 'tree-tinsel-gold', surface: 'Gold tinsel garlands', file: 'tree-tinsel-gold.jpg', glow: true, tint: false, note: 'Sparkling gold tinsel strands, mirrored tile, light shimmers.' },
  { id: 'tree-tinsel-silver', surface: 'Silver tinsel garlands', file: 'tree-tinsel-silver.jpg', glow: true, tint: false, note: 'Sparkling silver tinsel strands, mirrored tile, light shimmers.' },
  { id: 'tree-star', surface: 'Tree-top stars', file: 'tree-star.jpg', glow: true, tint: false, note: 'Radiant gold star glow, cover fit, the graphic is the light.' },
  { id: 'arch-pole', surface: 'Light arch and string poles', file: 'arch-pole.jpg', glow: true, tint: false, note: 'Dark green metal pole wrapped in a spiral of warm fairy lights, mirrored tile.' },
  { id: 'road-dash', surface: 'Road centre dashes', file: 'road-dash.jpg', glow: true, tint: false, note: 'Pale reflective road paint with snow speckle, mirrored tile.' },
  { id: 'night-sky', surface: 'Night sky dome', file: 'night-sky.jpg', glow: false, tint: false, note: 'Deep blue Christmas night gradient with faint aurora and stars, mirrored tile, nothing fully dark.' },
  { id: 'driver-seat', surface: 'Driver seat', file: 'driver-seat.jpg', glow: false, tint: false, note: 'Deep red leather seat with cream stitching, mirrored tile.' },
  { id: 'steering-wheel', surface: 'Steering wheel', file: 'steering-wheel.jpg', glow: true, tint: false, note: 'Dark leather wheel with gold trim and holly sprig, mirrored tile.' },
  { id: 'driver-coat', surface: 'Driver Christmas coat', file: 'driver-coat.jpg', glow: false, tint: false, note: 'Santa-red coat with white fur trim and gold buttons, mirrored tile.' },
  { id: 'speed-orb', surface: 'Speed orb HUD', file: 'speed-orb.jpg', glow: true, tint: false, note: 'Round gold-rimmed bauble face, dark centre for white speed digits, cover fit, no text.' },
].map((w) => Object.freeze({ ...w, width: 512, height: 512, path: `${DRIVE_WRAP_DIR}/${w.file}` })));
const BY_ID = new Map(DRIVE_WRAPS.map((w) => [w.id, w]));
export function driveWrap(id) { return BY_ID.get(id) || null; }

/** Load a drive wrap and apply it to a material when it lands
 *  (mirrored in every edge — the wrap rule). Glow rows also set the
 *  emissiveMap so the graphic itself is the light; tint rows keep
 *  the material colour as the tint. Failure leaves the plain
 *  fallback colour — never a hole. */
export function wireDriveWrap(THREE, loader, material, id, track) {
  const row = driveWrap(id);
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
